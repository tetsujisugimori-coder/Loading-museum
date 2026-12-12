const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const { readFileSync, writeFileSync } = require("node:fs");
const { createServer } = require("node:http");
const { join } = require("node:path");
const { chromium, webkit } = require("playwright");

const startedAt = new Date().toISOString();
const engines = process.argv.slice(2);
const fixture = (synthetic = false) => {
  const read = (ext) => readFileSync(join(__dirname, `storage.${ext}`), "utf8");
  return `<!doctype html><html lang="ja"${synthetic ? ' data-storage-mode="synthetic"' : ''}><meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${read("css")}</style>${read("html")}<script>${read("js")}</script>`;
};

const server = createServer((req, res) => {
  res.setHeader("content-type", "text/html; charset=utf-8");
  res.end(fixture(req.url === "/synthetic"));
});

function addPageListeners(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  page.on("dialog", (dialog) => dialog.accept());
  return errors;
}

function snap(page) {
  return page.locator("#storage").evaluate((root) => root.storageSnapshot());
}

async function phase(page, state) {
  await page.locator(`#storage [data-storage-status][data-state="${state}"]`).waitFor();
  await page.locator('[data-storage-action="save"]:enabled').waitFor();
  const snapshot = await snap(page);
  const displayed = await page.locator("[data-storage-status]").getAttribute("data-state");
  assert.equal(snapshot.phase, displayed, "displayed status follows the internal state");
  return snapshot;
}

async function action(page, name, state) {
  await page.locator(`[data-storage-action="${name}"]`).click();
  return phase(page, state);
}

async function setFault(page, value) {
  const fault = page.locator("[data-storage-fault]");
  if (!await fault.isVisible()) await page.locator("details summary").first().click();
  await fault.selectOption(value);
}

async function records(page) {
  return page.evaluate(() => new Promise((resolve, reject) => {
    const request = indexedDB.open("LoadingMuseum-CH-CW-storage-lab-v1", 1);
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const tx = db.transaction("experiment", "readonly");
      const store = tx.objectStore("experiment");
      const head = store.get("head");
      const snapshot = store.get("snapshot");
      tx.oncomplete = () => {
        db.close();
        resolve({ head: head.result, snapshot: snapshot.result });
      };
      tx.onerror = () => reject(tx.error);
    };
  }));
}

function checkDigest(record) {
  const canonical = [record.id, record.revision, record.parent, record.text, record.savedAt];
  const expected = createHash("sha256").update(JSON.stringify(canonical), "utf8").digest("hex");
  assert.equal(record.digest, expected);
}

const results = [];
async function observe(engine, id, test) {
  try {
    const detail = await test();
    results.push({ engine, id, result: "PASS", detail });
  } catch (error) {
    results.push({ engine, id, result: "FAIL", error: error.stack });
    throw error;
  }
}

async function check(browser, engine, url) {
  const context = await browser.newContext({
    viewport: { width: 320, height: 880 },
    reducedMotion: "reduce", hasTouch: true
  });
  const page = await context.newPage();
  const errors = addPageListeners(page);
  await page.goto(url);
  await phase(page, "unsaved");
  const text = "正常対照・漢字と絵文字 🔏";
  const edit = () => page.locator("#storage-draft");

  await observe(engine, "CR-01-live-normal-digest", async () => {
    assert.equal((await snap(page)).mode, "indexeddb");
    await edit().fill(text);
    await phase(page, "editing");
    const pending = await action(page, "save", "written");
    assert.equal(pending.verification, "NOT_TESTED");
    assert.deepEqual(pending.events.slice(-3).map((event) => event.phase), ["queued", "writing", "written"]);
    assert.ok(pending.events.slice(-3).every((event) => event.operationId === pending.operationId));
    assert.equal(pending.operationEditVersion, pending.editVersion);
    const verified = await action(page, "verify", "verified");
    assert.notEqual(verified.operationId, pending.operationId);
    const pair = await records(page);
    assert.equal(pair.head.text, text);
    assert.equal(verified.verified.digest, pair.head.digest);
    assert.deepEqual(pair.head, pair.snapshot);
    checkDigest(pair.head);
    return { revision: pair.head.revision, digest: pair.head.digest };
  });

  await observe(engine, "CR-02-reload-and-restore", async () => {
    await page.reload();
    await phase(page, "written");
    assert.equal(await edit().inputValue(), text);
    await edit().fill("復元前の未保存原稿");
    const done = await action(page, "restore", "recoverable");
    assert.equal(await edit().inputValue(), text);
    assert.equal(done.restored.revision, 1);
  });

  await observe(engine, "CR-02b-verified-edits-remain-unsaved", async () => {
    await edit().fill("照合後も保存されていない原稿");
    const editing = await action(page, "verify", "editing");
    assert.equal(editing.verified.revision, 1);
    assert.equal(editing.dirty, true);
    assert.equal((await records(page)).head.text, text);
  });

  for (const [fault, failurePhase] of [["abort", "failed"], ["quota", "failed"], ["write", "failed"], ["stale", "conflict"]]) {
    await observe(engine, `CR-03-write-${fault}`, async () => {
      const before = await records(page);
      await edit().fill(`確定してはいけない下書き ${fault}`);
      await setFault(page, fault);
      const result = await action(page, "save", failurePhase);
      assert.equal(result.dirty, true);
      assert.equal(result.events.at(-1).error, fault === "stale" ? "conflict" : fault);
      assert.equal(await edit().inputValue(), `確定してはいけない下書き ${fault}`);
      assert.deepEqual(await records(page), before);
      return { revisionKept: before.head.revision, digestKept: before.head.digest };
    });
  }

  await observe(engine, "CR-04-readback-fault", async () => {
    await edit().fill("書込み成功・照合失敗の分離");
    await setFault(page, "readback");
    const written = await action(page, "save", "written");
    const readback = await action(page, "verify", "unknown");
    assert.equal(readback.committed.revision, written.committed.revision);
    assert.equal(readback.verified, null);
    assert.equal(readback.verification, "UNKNOWN");
    assert.equal((await records(page)).head.revision, 2);
    await setFault(page, "none");
    return { verifiedAfterRetry: (await action(page, "verify", "verified")).verified.revision };
  });

  await observe(engine, "CR-05-restore-hash-fault", async () => {
    const before = await records(page);
    await edit().fill("保存前の作業を維持");
    await setFault(page, "hash");
    const result = await action(page, "restore", "failed");
    assert.equal(result.events.at(-1).error, "hash");
    assert.equal(result.restored, null);
    assert.equal(result.verification, "FAIL");
    assert.equal(await edit().inputValue(), "保存前の作業を維持");
    assert.deepEqual(await records(page), before);
  });

  await observe(engine, "CR-06-two-tabs", async () => {
    const other = await context.newPage();
    const otherErrors = addPageListeners(other);
    await other.goto(url);
    await phase(other, "written");
    const both = [page, other];
    await Promise.all(both.map((tab, index) => tab.locator("#storage-draft").fill(`競合候補 ${index}`)));
    await setFault(page, "none");
    await Promise.all(both.map((tab) => tab.locator('[data-storage-action="save"]').click()));
    await Promise.all(both.map((tab) => tab.locator('[data-storage-action="save"]:enabled').waitFor()));
    const snapshots = await Promise.all(both.map(snap));
    assert.deepEqual(snapshots.map((result) => result.phase).sort(), ["conflict", "written"]);
    const loser = snapshots.findIndex((result) => result.phase === "conflict");
    assert.equal(await both[loser].locator("#storage-draft").inputValue(), `競合候補 ${loser}`);
    assert.equal(snapshots[loser].dirty, true);
    const pair = await records(page);
    assert.equal(pair.head.revision, 3);
    assert.equal(pair.head.text, `競合候補 ${1 - loser}`);
    assert.deepEqual(pair.head, pair.snapshot);
    assert.equal(otherErrors.length, 0);
    await other.close();
    return { competingFromRevision: 2, winningRevision: pair.head.revision, outcomes: snapshots.map((result) => result.phase) };
  });

  await observe(engine, "CR-07-compete-and-mobile", async () => {
    await action(page, "reload", "written");
    await setFault(page, "none");
    const conflict = await action(page, "compete", "conflict");
    assert.deepEqual(conflict.events.at(-1).outcomes.sort(), ["committed", "conflict"]);
    assert.equal(conflict.verified.revision, 4);
    await page.locator("details summary").last().click();
    await page.locator("textarea").focus();
    assert.equal(await page.locator("textarea").evaluate((input) => input === document.activeElement), true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.deepEqual(errors, []);
  });

  await observe(engine, "CR-08-synthetic-does-not-touch-real-records", async () => {
    const before = await records(page);
    await page.goto(new URL("/synthetic", url).href);
    await phase(page, "unsaved");
    assert.equal((await snap(page)).mode, "memory");
    await action(page, "save", "written");
    await action(page, "verify", "verified");
    await page.reload();
    await phase(page, "unsaved");
    await page.goto(url);
    await phase(page, "written");
    assert.deepEqual(await records(page), before);
  });

  await observe(engine, "CR-09-lan-http-local-sha256", async () => {
    const lanUrl = "http://192.168.199.71/";
    await page.route(lanUrl, (route) => route.fulfill({ contentType: "text/html", body: fixture() }));
    await page.goto(lanUrl);
    await phase(page, "unsaved");
    assert.equal(await page.evaluate(() => isSecureContext), false);
    assert.match(await page.locator("[data-storage-mode]").innerText(), /ローカル計算/);
    await edit().fill("ローカルの計算　".repeat(250) + " 🌐");
    await action(page, "save", "written");
    await action(page, "verify", "verified");
    const { head } = await records(page);
    checkDigest(head);
    assert.equal((await snap(page)).verified.digest, head.digest);
    return { source: "simulated HTTP LAN address, actual browser IDB", digest: head.digest };
  });

  await context.close();
}

const versions = {};
async function main() {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;
  try {
    for (const engine of engines.length ? engines : ["chromium", "webkit"]) {
      let browser;
      try {
        browser = engine === "chromium"
          ? await chromium.launch({ executablePath: process.env.CHROMIUM_BIN || "/tmp/chromium", args: ["--no-sandbox", "--disable-dev-shm-usage"] })
          : await webkit.launch();
        versions[engine] = browser.version();
        await check(browser, engine, url);
      } catch (error) {
        results.push({ engine, id: "runner", result: browser ? "FAIL" : "NOT_TESTED", error: error.stack });
        process.exitCode = 1;
      } finally {
        await browser?.close();
      }
    }
  } finally {
    server.close();
    const receipt = {
      runId: "LM-CH-CW-CR-implementation-20261212",
      startedAt, finishedAt: new Date().toISOString(),
      node: process.version, playwright: require("playwright/package.json").version,
      browsers: versions, results
    };
    writeFileSync(join(__dirname, "storage-test-results.json"), JSON.stringify(receipt, null, 2) + "\n");
    console.log(JSON.stringify(receipt, null, 2));
  }
}
void main();

// Standalone regression against the static export; see docs/historical-motion-collections/macintosh-window-regression.md.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const [origin, output] = process.argv.slice(2);
assert.ok(origin && output && process.env.PW_MODULE, "Usage: PW_MODULE=/path/playwright/index.mjs node scripts/verify-macintosh-window-browser.mjs <local export URL> <evidence directory>");
const base = new URL(origin);
assert.ok(["127.0.0.1", "localhost"].includes(base.hostname), "Use a local export");
const { chromium, webkit } = await import(pathToFileURL(process.env.PW_MODULE));
await mkdir(output, { recursive: true });
const rows = [];

for (const [engineName, engine] of Object.entries({ chromium, webkit })) {
  const executablePath = process.env["LM_" + engineName.toUpperCase()];
  let browser;
  try {
    browser = await engine.launch(executablePath ? { executablePath } : {});
    for (const width of [375, 390, 414, 1280]) for (const reducedMotion of ["no-preference", "reduce"]) {
      const page = await browser.newPage({ viewport: { width, height: 860 }, reducedMotion, hasTouch: width < 500 });
      const row = { engineName, version: browser.version(), width, reducedMotion, checks: [] };
      rows.push(row);
      page.setDefaultTimeout(8000);
      await page.route("**/*", route => new URL(route.request().url()).origin === base.origin ? route.continue() : route.abort());
      try {
        await page.goto(origin);
        const toggle = page.locator("#macintosh-birth-room-toggle");
        const panel = page.locator("#macintosh-birth-room-panel");
        const work = panel.locator("#window-controls");
        const win = work.locator('.macFinderWindow[aria-label="Calculator"]');
        const title = win.locator(".macFinderTitle b");
        const grow = win.locator(".macGrowBox");
        const preview = work.locator(".macWindowPreview");
        const guide = work.locator(".macWindowGuide");
        const reset = work.getByRole("button", { name: "窓を初期状態に戻す" });
        const front = work.getByRole("button", { name: "Calculatorを前面へ" });
        const right = work.getByRole("button", { name: "前面の窓を右へ移動" });
        const onlyWhileDragging = async (handle, dx, dy) => {
          await handle.scrollIntoViewIfNeeded();
          const box = await handle.boundingBox();
          assert.ok(box?.width);
          // Same action sequence and title midpoint as official old-failure condition.
          const x = box.x + box.width / 2;
          const y = box.y + box.height / 2;
          const before = await win.getAttribute("style");
          await page.mouse.move(x, y);
          await page.mouse.down();
          await page.mouse.move(x + dx, y + dy, { steps: 3 });
          await preview.waitFor();
          assert.equal(await preview.evaluate(el => getComputedStyle(el).borderTopStyle), "dashed");
          assert.equal(await win.getAttribute("style"), before, "Preview must not commit the actual window");
          return before;
        };
        const noPreview = () => preview.waitFor({ state: "detached" });

        await toggle.press("Enter");
        await front.press("Enter");
        assert.equal(await win.getAttribute("data-front"), "true");
        await right.press("Enter");
        assert.match(await guide.innerText(), /Calculatorの位置 \(102, 72\)/);
        row.checks.push("keyboard-front-and-move");

        let before = await onlyWhileDragging(title, 14, 8);
        await page.screenshot({ path: resolve(output, engineName+"-"+width+"-"+reducedMotion+"-preview.png") });
        await page.keyboard.press("Escape");
        await page.mouse.up();
        await noPreview();
        assert.equal(await win.getAttribute("style"), before);
        assert.match(await guide.innerText(), /取り消しました/);
        row.checks.push("original-title-preview-and-escape");

        before = await onlyWhileDragging(title, 14, 8);
        await page.mouse.up();
        await noPreview();
        assert.notEqual(await win.getAttribute("style"), before);
        assert.equal(await win.getAttribute("data-front"), "true");
        row.checks.push("title-commit");

        const oldWidth = await win.evaluate(e => e.style.width);
        await onlyWhileDragging(grow, 12, 8);
        await page.mouse.up();
        await noPreview();
        assert.notEqual(await win.evaluate(e => e.style.width), oldWidth);
        row.checks.push("resize-commit");

        let capturedPointer;
        await page.exposeBinding("notifyMacPointer", (_, info) => { capturedPointer = info; });
        await win.locator(".macFinderTitle").evaluate(el => el.addEventListener("gotpointercapture", e => {
          window.notifyMacPointer({ pointerId: e.pointerId, pointerType: e.pointerType });
        }, { once:true }));
        before = await onlyWhileDragging(title, -12, -8);
        assert.ok(capturedPointer?.pointerId, "A real automation mouse started and captured the pointer");
        // Synthetic cancellation exercises the component handler, not native Safari/touch cancellation.
        await win.locator(".macFinderTitle").dispatchEvent("pointercancel", { ...capturedPointer, bubbles:true });
        await page.mouse.up();
        await noPreview();
        assert.equal(await win.getAttribute("style"), before);
        assert.match(await guide.innerText(), /取り消しました/);
        row.checks.push("synthetic-pointercancel-preserves-geometry");

        const other = work.locator('.macFinderWindow[aria-label="Read Me"]');
        await work.getByRole("button", { name:"Read Meを前面へ" }).press("Enter");
        assert.equal(await other.getAttribute("data-front"), "true");
        assert.equal(await win.getAttribute("data-front"), "false");
        if (width < 500) await work.getByRole("button", { name:"Calculatorを閉じる", exact:true }).last().tap();
        else await work.getByRole("button", { name:"Calculatorを閉じる", exact:true }).last().press("Enter");
        await win.waitFor({ state:"detached" });
        if (width < 500) await work.getByRole("button", { name:"Calculatorを開く" }).tap();
        else await work.getByRole("button", { name:"Calculatorを開く" }).press("Enter");
        await win.waitFor();
        await reset.press("Enter");
        assert.match(await guide.innerText(), /前面: Read Me/);
        assert.ok(await guide.evaluate(el => el.getBoundingClientRect().right <= innerWidth + 2));
        row.checks.push("stacking-close-open-reset-and-guide-width", width < 500 ? "touch-equivalent-alternative-controls" : "keyboard-alternative-controls");

        await front.press("Enter");
        before = await onlyWhileDragging(title, -10, -7);
        await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
        await page.mouse.up();
        await noPreview();
        assert.equal(await win.getAttribute("style"), before);
        row.checks.push("synthetic-pagehide-cancels");

        await panel.getByRole("button", { name:"展示室を閉じる" }).press("Enter");
        await page.waitForFunction(() => document.activeElement?.id === "macintosh-birth-room-toggle");
        assert.equal(await toggle.getAttribute("aria-expanded"), "false");
        await toggle.press("Enter");
        await win.waitFor();
        assert.equal(await win.getAttribute("style"), before);
        row.checks.push("close-focus-and-reopen");
        row.pass = true;
      } catch(error) { row.pass = false; row.error = String(error); }
      finally { await page.close(); }
    }
  } catch(error) { rows.push({ engineName, pass:false, error:String(error) }); }
  finally { await browser?.close(); }
}

await writeFile(resolve(output, "macintosh-browser-results.json"), JSON.stringify(rows, null, 2));
for (const row of rows) console.log(JSON.stringify(row));
if (rows.length !== 16 || rows.some(row => !row.pass)) process.exitCode = 1;

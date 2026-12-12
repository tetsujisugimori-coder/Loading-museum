const { strict: assert } = require('node:assert');
const { createHash, randomUUID } = require('node:crypto');
const { readFile, writeFile } = require('node:fs/promises');
const { createServer } = require('node:http');
const { basename } = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium, webkit } = require('playwright');

const [standalonePath, runtimePath, outputPath] = process.argv.slice(2);
const widths = [320, 375, 390, 768, 1280];
const rooms = ['history', 'selection', 'progress', 'storage', 'tests', 'iphone', 'evidence'];
const allIds = ['ex-mac', 'ts-cancel', 'ev-ci', 'ex-apple', 'ev-local', 'ts-touch', 'ex-alto'];

function params(width) {
  return { viewport: { width, height: 920 }, hasTouch: width < 768, reducedMotion: width < 768 ? 'reduce' : 'no-preference' };
}

function section(page, room) {
  return page.locator(`#${room}`);
}

async function show(page, room) {
  await page.locator(`[data-lm-room="${room}"]`).click();
  assert(await section(page, room).isVisible(), room);
}

async function action(page, room, name) {
  const prefix = room === 'progress' ? 'pg' : room;
  await section(page, room).locator(`[data-${prefix}-action="${name}"]`).click();
}

const item = (page, id) => section(page, 'selection').locator(`input[data-item-id="${id}"]`);
const selection = page => page.evaluate(() => window.loadingMuseumSelection.snapshot());
const progress = page => page.evaluate(() => window.loadingMuseumProgress.snapshot());
const storage = page => page.locator('#storage').evaluate(el => el.storageSnapshot());
const waitProgress = (page, phase) => page.waitForFunction(phase => window.loadingMuseumProgress.snapshot().phase === phase, phase);
const waitStorage = (page, phase) =>
  page.waitForFunction(phase => document.getElementById('storage').storageSnapshot().phase === phase, phase);

async function go(page, url) {
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(window.loadingMuseumFaultChecks));
}

async function runLayout(browser, url, width) {
  const context = await browser.newContext(params(width));
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  try {
    await go(page, url);
    const observations = [];
    for (const name of rooms) {
      await show(page, name);
      const actual = await page.evaluate(() => ({
        windowWidth: innerWidth, documentWidth: document.documentElement.scrollWidth,
        motionReduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      }));
      assert.equal(actual.windowWidth, width);
      assert(actual.documentWidth <= width + 1, `${name} width ${actual.documentWidth} > ${width}`);
      assert.equal(actual.motionReduced, width < 768);
      observations.push({ room: name, ...actual });
    }
    assert.deepEqual(pageErrors, []);
    return observations;
  } finally {
    await context.close();
  }
}

async function runSelection(page) {
  await show(page, 'selection');
  const filter = page.locator('[data-selection-control="filter"]');
  const sort = page.locator('[data-selection-control="sort"]');
  const mode = page.locator('[data-selection-control="mode"]');
  await item(page, 'ex-mac').tap();
  await item(page, 'ts-cancel').press('Space');
  assert.deepEqual((await selection(page)).selectedIds, ['ex-mac', 'ts-cancel']);
  await filter.selectOption('exhibit');
  await sort.selectOption('descending');
  assert.deepEqual((await selection(page)).visibleIds, ['ex-mac', 'ex-apple', 'ex-alto']);
  assert(await item(page, 'ex-mac').isChecked());
  await action(page, 'selection', 'apply');
  assert.deepEqual((await selection(page)).actionIds, ['ex-mac', 'ts-cancel']);
  await action(page, 'selection', 'invert-visible');
  assert.deepEqual((await selection(page)).selectedIds, ['ts-cancel', 'ex-apple', 'ex-alto']);
  await action(page, 'selection', 'undo');
  assert.deepEqual((await selection(page)).selectedIds, ['ex-mac', 'ts-cancel']);
  await action(page, 'selection', 'clear');
  await page.locator('[data-selection-control="start"]').selectOption('ex-mac');
  await page.locator('[data-selection-control="end"]').selectOption('ex-alto');
  await action(page, 'selection', 'range');
  assert.deepEqual((await selection(page)).selectedIds, ['ex-mac', 'ex-apple', 'ex-alto']);
  await action(page, 'selection', 'all');
  assert.deepEqual((await selection(page)).selectedIds, allIds);
  await mode.selectOption('single');
  await item(page, 'ex-alto').tap();
  assert.deepEqual((await selection(page)).selectedIds, ['ex-alto']);
}

async function runProgress(page) {
  await show(page, 'progress');
  const mode = page.locator('[data-pg-setting="mode"]');
  const scenario = page.locator('[data-pg-setting="scenario"]');
  await mode.selectOption('unknown');
  await action(page, 'progress', 'start');
  await page.waitForFunction(() => window.loadingMuseumProgress.snapshot().completed > 0);
  assert.equal((await progress(page)).total, null);
  assert(await page.locator('[data-progress-percent]').isHidden());
  assert(await page.locator('[data-pg-unknown-bar] progress').isVisible());
  const visual = page.locator('[data-pg-setting="visual"]');
  await visual.selectOption('spinner');
  const spinner = page.locator('[data-pg-spinner]');
  assert(await spinner.isVisible());
  assert.equal(await spinner.evaluate(el => getComputedStyle(el).animationName), 'none');
  await visual.selectOption('dots');
  assert.equal(await page.locator('[data-pg-dots] i').first().evaluate(el => getComputedStyle(el).animationName), 'none');
  await visual.selectOption('bar');
  await action(page, 'progress', 'pause');
  const paused = await progress(page);
  await page.waitForTimeout(250);
  assert.deepEqual(await progress(page), paused);
  await action(page, 'progress', 'resume');
  await show(page, 'tests');
  const cancelled = await progress(page);
  assert.equal(cancelled.phase, 'cancelled');
  await page.waitForTimeout(250);
  assert.deepEqual(await progress(page), cancelled);
  await show(page, 'progress');
  await mode.selectOption('known');
  await scenario.selectOption('wait');
  await action(page, 'progress', 'start');
  await waitProgress(page, 'waiting');
  const waiting = await progress(page);
  await page.waitForTimeout(300);
  assert.deepEqual(await progress(page), waiting);
  await action(page, 'progress', 'cancel');
  await waitProgress(page, 'cancelled');
  await scenario.selectOption('fail');
  await action(page, 'progress', 'start');
  await waitProgress(page, 'failed');
  assert((await progress(page)).completed < (await progress(page)).total);
  await scenario.selectOption('verification-fail');
  await action(page, 'progress', 'start');
  await waitProgress(page, 'verifying');
  assert.equal(await page.locator('[data-pg-percent-text]').textContent(), '100%');
  assert.equal((await progress(page)).verification, 'checking');
  assert.equal((await progress(page)).saved, false);
  await waitProgress(page, 'mismatch');
  assert.equal((await progress(page)).verification, 'failed');
  await scenario.selectOption('normal');
  await action(page, 'progress', 'retry');
  assert((await progress(page)).attempt > cancelled.attempt);
  await waitProgress(page, 'success');
  assert.equal((await progress(page)).verification, 'passed');
  assert.equal((await progress(page)).saved, false);
}

async function runStorage(page, mode) {
  await show(page, 'storage');
  await waitStorage(page, 'unsaved');
  assert.equal((await storage(page)).mode, mode);
  const draft = section(page, 'storage').locator('textarea');
  await draft.fill('CU テスト用の原稿。');
  await action(page, 'storage', 'save');
  await waitStorage(page, 'written');
  const written = await storage(page);
  assert.equal(written.verification, 'NOT_TESTED');
  await action(page, 'storage', 'verify');
  await waitStorage(page, 'verified');
  assert.equal((await storage(page)).verification, 'MATCH');
  await section(page, 'storage').locator('details').first().locator('summary').click();
  const faults = page.locator('[data-storage-fault]');
  await faults.selectOption('readback');
  await action(page, 'storage', 'verify');
  await waitStorage(page, 'unknown');
  assert.equal((await storage(page)).committed.revision, written.committed.revision);
  assert.equal((await storage(page)).verification, 'UNKNOWN');
  await faults.selectOption('abort');
  await draft.fill('CU 中断される候補。');
  await action(page, 'storage', 'save');
  await waitStorage(page, 'failed');
  assert.equal((await storage(page)).committed.revision, written.committed.revision);
  assert.equal(await draft.inputValue(), 'CU 中断される候補。');
}

async function runFaultLab(page) {
  await show(page, 'tests');
  await page.locator('[data-tests-fixtures]').click();
  assert.match(await page.locator('[data-tests-fixture-status]').textContent(), /^22\/22件 PASS$/);
  assert.equal(await page.locator('[data-tests-state="PASS"]').count(), 22);
  const compare = page.locator('[data-tests-live]');
  const results = page.locator('[data-tests-live-results] li');
  await compare.click();
  assert.deepEqual((await results.allTextContents()).map(line => line.split('　').at(-1)), ['PASS', 'PASS', 'PASS']);
  await page.evaluate(() => {
    document.querySelector('#selection [data-selection-count]').textContent = '選択誤表示';
    document.querySelector('#progress [data-pg-percent-text]').textContent = '103%';
    document.querySelector('#storage [data-storage-status]').textContent = '保存済み誤表示';
  });
  await compare.click();
  assert.deepEqual((await results.allTextContents()).map(line => line.split('　').at(-1)), ['FAIL', 'FAIL', 'FAIL']);
}

async function runStorageTabs(browser, url) {
  const context = await browser.newContext(params(390));
  const pageErrors = [];
  try {
    const pages = await Promise.all([context.newPage(), context.newPage()]);
    const contents = ['CU 複数タブ A', 'CU 複数タブ B'];
    await Promise.all(pages.map(async (page, index) => {
      page.on('pageerror', error => pageErrors.push(error.message));
      await go(page, url);
      await show(page, 'storage');
      await waitStorage(page, 'unsaved');
      await section(page, 'storage').locator('textarea').fill(contents[index]);
    }));
    await Promise.all(pages.map(async page => {
      await action(page, 'storage', 'save');
      await page.waitForFunction(() => ['written', 'conflict'].includes(document.getElementById('storage').storageSnapshot().phase));
    }));
    const states = await Promise.all(pages.map(storage));
    assert.deepEqual(states.map(state => state.phase).sort(), ['conflict', 'written']);
    const winner = states.findIndex(state => state.phase === 'written');
    const loser = 1 - winner;
    assert.equal(states[winner].committed.revision, 1);
    assert.equal(states[loser].dirty, true);
    assert.equal(await section(pages[loser], 'storage').locator('textarea').inputValue(), contents[loser]);
    await pages[winner].reload();
    await waitStorage(pages[winner], 'written');
    const recovered = await storage(pages[winner]);
    assert.equal(recovered.observed.revision, 1);
    assert.equal(await section(pages[winner], 'storage').locator('textarea').inputValue(), contents[winner]);
    assert.deepEqual(pageErrors, []);
    return { phases: states.map(state => state.phase), persistedRevision: recovered.observed.revision };
  } finally {
    await context.close();
  }
}

async function withPage(browser, url, callback) {
  const context = await browser.newContext(params(390));
  try {
    const page = await context.newPage();
    const pageErrors = [];
    page.setDefaultTimeout(8000);
    page.on('pageerror', error => pageErrors.push(error.message));
    await go(page, url);
    await callback(page);
    assert.deepEqual(pageErrors, []);
  } finally {
    await context.close();
  }
}

async function observe(record, name, operation) {
  try {
    const observations = await operation();
    record.push({ name, result: 'PASS', observations });
  } catch (error) {
    record.push({ name, result: 'FAIL', stack: error.stack });
  }
}

async function main() {
  if (!standalonePath || !runtimePath || !outputPath) {
    throw Error('Usage: node browser-smoke.cjs STANDALONE_HTML RUNTIME_HTML OUTPUT_JSON');
  }
  const standalone = await readFile(standalonePath);
  const runtime = await readFile(runtimePath);
  const runtimeServer = createServer((request, response) => {
    if (request.url !== '/') {
      response.writeHead(404).end();
      return;
    }
    response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(runtime);
  });
  await new Promise((resolve, reject) => {
    runtimeServer.once('error', reject);
    runtimeServer.listen(0, '127.0.0.1', resolve);
  });

  const playwrightVersion = require('playwright/package.json').version;
  const startedAt = new Date().toISOString();
  const hashes = [standalone, runtime].map(bytes => createHash('sha256').update(bytes).digest('hex'));
  const standaloneUrl = pathToFileURL(standalonePath).href;
  const runtimeUrl = `http://127.0.0.1:${runtimeServer.address().port}/`;
  const report = {
    executionId: randomUUID(), startedAt, tool: 'Playwright/Node.js', playwrightVersion, nodeVersion: process.version,
    system: { platform: process.platform, arch: process.arch },
    artifact: { standalone: { name: basename(standalonePath), sha256: hashes[0] }, runtime: { name: basename(runtimePath), sha256: hashes[1] } },
    scope: 'Work Cloud local browsers, not formal CI or physical iPhone Safari. Desktop browser touch emulation. Runtime stand-alone entry routes only.',
    browsers: [],
  };

  try {
    for (const [name, engine, launch] of [
      ['Chromium', chromium, process.env.LM_CHROMIUM_EXECUTABLE
        ? { executablePath: process.env.LM_CHROMIUM_EXECUTABLE, args: ['--no-sandbox'] } : {}],
      [process.env.PLAYWRIGHT_WEBKIT_USE_WPE ? 'WebKit WPE' : 'WebKit', webkit, {}],
    ]) {
      const record = { name, version: null, executableSource: launch.executablePath ? 'Provided separately' : 'Playwright browser', checks: [] };
      report.browsers.push(record);
      let browser;
      try {
        browser = await engine.launch(launch);
        record.version = browser.version();
        for (const width of widths) {
          await observe(record.checks, `単体HTML・横幅 ${width}px・7室`, () => runLayout(browser, standaloneUrl, width));
        }
        await observe(record.checks, 'Selection・タッチとキー・安定ID・絞込み・範囲・取消', () => withPage(browser, runtimeUrl, runSelection));
        await observe(record.checks, 'Progress・未知件数・動き抑制・一時停止・画面切替・待機・処理失敗・100%と照合失敗・再試行', () => withPage(browser, runtimeUrl, runProgress));
        await observe(record.checks, '保存・メモリー合成・書込み／照合区別・故障', () => withPage(browser, standaloneUrl, page => runStorage(page, 'memory')));
        await observe(record.checks, '保存・IndexedDB実動作・書込み／照合区別・故障', () => withPage(browser, runtimeUrl, page => runStorage(page, 'indexeddb')));
        await observe(record.checks, '保存・IndexedDB実動作・別タブ競合・再読込み', () => runStorageTabs(browser, runtimeUrl));
        await observe(record.checks, '試験器・22合成対照・実画面3組照合と3故障検出', () => withPage(browser, runtimeUrl, runFaultLab));
      } catch (error) {
        record.checks.push({ name: 'browser startup', result: 'NOT_TESTED', stack: error.stack });
      } finally {
        await browser?.close();
      }
    }
  } finally {
    runtimeServer.close();
  }

  report.finishedAt = new Date().toISOString();
  await writeFile(outputPath, JSON.stringify(report, null, 2) + '\n');
  for (const browser of report.browsers) {
    console.log(browser.name, browser.version, browser.checks.map(check => check.result).join(' '));
    for (const check of browser.checks.filter(check => check.result !== 'PASS')) console.error(check.name, check.stack);
  }
  if (report.browsers.some(browser => browser.checks.some(check => check.result !== 'PASS'))) process.exitCode = 1;
}

main().catch(error => { console.error(error.stack); process.exitCode = 1; });

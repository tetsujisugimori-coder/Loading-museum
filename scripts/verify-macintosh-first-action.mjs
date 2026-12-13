import assert from 'node:assert/strict';
import { appendFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { hostname } from 'node:os';
import { pathToFileURL } from 'node:url';

const [url, receiptName, engines = 'chromium,webkit', mode = 'direct'] = process.argv.slice(2);
assert.ok(url && receiptName && process.env.PW_MODULE && ['direct', 'trace', 'prior'].includes(mode));
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(url).hostname));
const { chromium, webkit } = await import(pathToFileURL(resolve(process.env.PW_MODULE)));
const probe = process.env.LM_QA_CSS_PROBE;
const only = process.env.LM_QA_ONLY ? JSON.parse(process.env.LM_QA_ONLY) : {};
const probeTargets = {
  firstThree: '#macintosh-boot, #finder, #window-controls',
  targetOnly: '#window-controls',
  precedingOnly: '#macintosh-boot, #finder',
};
assert.ok(!probe || Object.hasOwn(probeTargets, probe));
const receipt = resolve(receiptName);
await mkdir(dirname(receipt), { recursive: true });
await appendFile(receipt, JSON.stringify({ kind: 'environment', at: new Date().toISOString(), host: hostname(), platform: process.platform, node: process.version, playwright: '1.62.1', mode, probe, only, url }) + '\n', { flag: 'wx' });

const toggleSelector = '#macintosh-birth-room-toggle';
const panelSelector = '#macintosh-birth-room-panel';
const workSelector = '#window-controls';
const frontSelector = '.macFinderWindow[data-front="true"]';
const previewSelector = '.macWindowPreview';

async function captureTrace(page) {
  await page.evaluate(({ toggleSelector, panelSelector, workSelector }) => {
    const panel = document.querySelector(panelSelector);
    const work = document.querySelector(workSelector);
    const log = [];
    window.__firstActionTrace = log;
    const name = (el) => el instanceof Element ? `${el.tagName}.${el.className} ${el.getAttribute('aria-label') ?? ''}`.trim() : null;
    const activeTarget = () => work.querySelector('.macFinderWindow[data-front="true"] .macFinderTitle');
    const bounds = (el) => el ? Object.fromEntries(['x', 'y', 'width', 'height'].map(k => [k, el.getBoundingClientRect()[k]])) : null;
    function record(event, extra = {}) {
      const target = activeTarget();
      const style = getComputedStyle(panel);
      const box = bounds(target);
      log.push({ event, t: performance.now(), scrollY, panel: bounds(panel), title: box,
        titleHit: box ? name(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)) : null,
        expanded: document.querySelector(toggleSelector).getAttribute('aria-expanded'),
        panelVisibility: style.visibility, opacity: style.opacity, gridTemplateRows: style.gridTemplateRows,
        animating: panel.getAnimations().map(a => a.transitionProperty ?? a.animationName),
        inert: panel.inert, preview: Boolean(work.querySelector('.macWindowPreview')), ...extra });
    }
    const observer = new MutationObserver(() => record('open-state-mutation'));
    observer.observe(panel, { attributes: true, attributeFilter: ['data-open', 'inert', 'aria-hidden'] });
    for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'gotpointercapture', 'lostpointercapture', 'click', 'transitionrun', 'transitionstart', 'transitionend', 'transitioncancel', 'scroll']) {
      document.addEventListener(type, (event) => {
        if (!work.contains(event.target) && !panel.contains(event.target) && event.target.id !== toggleSelector.slice(1) && event.type !== 'scroll' && !('pointerId' in event)) return;
        record(type, { target: name(event.target), pointerId: event.pointerId, pointerType: event.pointerType,
          deliveryTrusted: event.isTrusted, x: event.clientX, y: event.clientY,
          hit: typeof event.clientX === 'number' ? name(document.elementFromPoint(event.clientX, event.clientY)) : null,
          targetCapture: event.target instanceof Element && 'pointerId' in event ? event.target.hasPointerCapture(event.pointerId) : null,
          propertyName: event.propertyName });
      }, true);
    }
    for (const type of ['pageshow', 'pagehide', 'visibilitychange']) window.addEventListener(type, () => record(type));
    let frameCount = 0;
    const frame = () => {
      record('requestAnimationFrame');
      frameCount += 1;
      if (frameCount < 32) requestAnimationFrame(frame);
    };
    record('trace-start');
    requestAnimationFrame(frame);
  }, { toggleSelector, panelSelector, workSelector });
}

async function expose(page, handle, align = 'center') {
  if (mode === 'prior') await handle.scrollIntoViewIfNeeded();
  else await handle.evaluate((element, block) => element.scrollIntoView({ block, behavior: 'instant' }), align);
  const box = await handle.boundingBox();
  assert.ok(box?.width && box.height);
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box };
}

async function pointing(page, session, input, point, gesture) {
  const { x, y } = point;
  if (input === 'touch') {
    const send = (type, point) => session.send('Input.dispatchTouchEvent', { type, touchPoints: point ? [point] : [] });
    await send('touchStart', { x, y });
    if (gesture === 'drag') {
      await send('touchMove', { x: x + 6, y: y + 4 });
      await send('touchMove', { x: x + 14, y: y + 8 });
    }
    return () => send('touchEnd');
  }
  await page.mouse.move(x, y);
  await page.mouse.down();
  if (gesture === 'drag') await page.mouse.move(x + 14, y + 8, { steps: 3 });
  return () => page.mouse.up();
}

async function run(browser, engine, condition) {
  const row = { ...condition, engine, version: browser.version(), startedAt: new Date().toISOString(), checks: {}, problems: [] };
  const { width, reducedMotion, gesture, input } = condition;
  const context = await browser.newContext({ viewport: { width, height: 860 }, reducedMotion, hasTouch: input === 'touch' });
  const page = await context.newPage();
  page.setDefaultTimeout(2500);
  page.setDefaultNavigationTimeout(12000);
  const origin = new URL(url).origin;
  await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  page.on('pageerror', error => row.problems.push(error.message));
  let release;
  try {
    await page.goto(url, { timeout: 20_000 });
    if (probe) await page.addStyleTag({ content: `#macintosh-birth-room-panel[data-open="true"] :is(${probeTargets[probe]}) { content-visibility: visible; }` });
    if (mode === 'trace') await captureTrace(page);
    const toggle = page.locator(toggleSelector);
    const work = page.locator(workSelector);
    const front = work.locator(frontSelector);
    const preview = work.locator(previewSelector);
    const session = input === 'touch' ? await context.newCDPSession(page) : null;
    await toggle.press('Enter');
    // No locator action on the destination waits for a steady box or retries the first gesture.
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    const activeName = await front.getAttribute('aria-label');
    const activeWindow = work.locator(`.macFinderWindow[aria-label="${activeName}"]`);
    const before = await activeWindow.getAttribute('style');
    const target = activeWindow.locator(gesture === 'drag' ? '.macFinderTitle b' : '.macCloseBox');
    const point = await expose(page, target);
    row.firstTarget = { name: activeName, ...point };
    release = await pointing(page, session, input, point, gesture);
    if (gesture === 'drag') {
      row.checks.dashedBeforeRelease = await preview.evaluate(el => getComputedStyle(el).borderTopStyle === 'dashed').catch(() => false);
      row.checks.commitsOnlyAfterRelease = await activeWindow.getAttribute('style') === before;
      await release(); release = null;
      row.checks.committed = await activeWindow.getAttribute('style') !== before;
      row.checks.previewRemoved = await preview.count() === 0;
    } else {
      await release(); release = null;
      await activeWindow.waitFor({ state: 'detached', timeout: 600 }).catch(() => {});
      row.checks.closed = await activeWindow.count() === 0;
      if (row.checks.closed) {
        const open = work.getByRole('button', { name: `${activeName}を開く`, exact: true });
        await open.press('Enter');
        row.checks.reopened = await activeWindow.count() === 1;
      }
    }
    row.pass = Object.values(row.checks).every(Boolean) && row.problems.length === 0;
  } catch (error) {
    row.error = String(error);
    row.pass = false;
  } finally {
    if (release) await release().catch(() => {});
    if (mode === 'trace') row.trace = await page.evaluate(() => window.__firstActionTrace).catch(() => []);
    row.endedAt = new Date().toISOString();
    await appendFile(receipt, JSON.stringify(row) + '\n');
    await context.close();
  }
  return row;
}

for (const engine of engines.split(',')) {
  let browser;
  try {
    browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch(engine === 'chromium' ? {} : { channel: engine });
    const widths = mode === 'trace' ? [320, 375] : [320, 375, 390, 1280];
    const motions = mode === 'trace' ? ['no-preference'] : ['no-preference', 'reduce'];
    const repeats = mode === 'trace' ? [1] : [1, 2, 3];
    const inputs = engine === 'webkit' || mode === 'trace' ? ['mouse'] : ['mouse', 'touch'];
    for (const width of widths) for (const reducedMotion of motions) for (const attempt of repeats) {
      const cases = inputs.flatMap(input => ['drag', 'close'].map(gesture => ({ width, reducedMotion, input, gesture, attempt })));
      for (const condition of cases) {
        if (Object.entries(only).some(([key, value]) => condition[key] !== value)) continue;
        const row = await run(browser, engine, condition);
        console.log(JSON.stringify({ ...row, trace: row.trace?.length }));
      }
    }
  } catch (error) {
    await appendFile(receipt, JSON.stringify({ engine, kind: 'launch-error', error: String(error) }) + '\n');
    console.error(error);
    process.exitCode = 1;
  } finally {
    await browser?.close();
  }
}

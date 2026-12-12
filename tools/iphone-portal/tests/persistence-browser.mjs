import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { mountPrefix } from '../public/state.mjs';

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PORTAL_PLAYWRIGHT ?? 'playwright');
const catalog = JSON.parse(await readFile(new URL('../catalog.json', import.meta.url)));
const manifest = { ...catalog, createdAt: '2026-12-10T00:00:00.000Z', targets: catalog.targets.map(target => ({
  ...target, prefix: mountPrefix(target), manifestHash: 'a'.repeat(64),
  entries: Object.fromEntries([target.entry, ...target.cases.map(item => item[7]).filter(Boolean)].map(path => [path.split('#')[0], 'b'.repeat(64)]))
})) };
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (path === '/targets.json') return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(manifest));
    if (path === '/fixture-exhibit') return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><title>Test fixture only</title>Separate fixture document');
    if (!/^\/(?:[a-z0-9.-]+)?$/.test(path)) throw Error('path');
    const file = path === '/' ? 'index.html' : path.slice(1);
    const bytes = await readFile(new URL('../public/' + file, import.meta.url));
    const types = { '.mjs': 'application/javascript', '.css': 'text/css', '.html': 'text/html' };
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'text/plain' }).end(bytes);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
const key = 'loading-museum-iphone-portal-v1';
const checks = [];
try {
  for (const type of [chromium, webkit]) {
    const engine = type.name();
    const executablePath = engine === 'chromium' ? process.env.PORTAL_CHROMIUM : process.env.PORTAL_WEBKIT;
    const browser = await type.launch(executablePath ? { executablePath, ...(engine === 'chromium' ? { args: ['--no-sandbox'] } : {}) } : {});
    try {
      const log = name => { checks.push({ engine, name }); console.log(engine, name, 'PASS'); };
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
      await ctx.addInitScript(() => {
        const getItem = Storage.prototype.getItem, setItem = Storage.prototype.setItem;
        Storage.prototype.getItem = function (name) {
          if (window.denyReading) throw new DOMException('QA storage unavailable', 'SecurityError');
          return getItem.call(this, name);
        };
        Storage.prototype.setItem = function (name, value) {
          if (window.denyWriting) throw new DOMException('QA quota', 'QuotaExceededError');
          return setItem.call(this, name, value);
        };
        if (new URL(location.href).searchParams.has('denyStorage')) window.denyReading = true;
      });
      const page = await ctx.newPage();
      const go = (page, route = 'alto/A03') => page.goto(origin + '/#' + route);
      const click = name => page.getByRole('button', { name, exact: true }).click();
      const note = page.locator('#note'), options = page.locator('#draft-candidates option');
      await go(page);
      await page.locator('#attempt').selectOption('2');
      await note.fill('未確定メモ1');
      await page.locator('#pixel-reading').fill('1224');
      assert.match(await page.locator('#draft-status').textContent(), /下書きを端末に保存.*判定は未確定/);
      assert.match(await page.locator('#current-result').textContent(), /NOT_TESTED/);
      await page.reload();
      await page.locator('#attempt').selectOption('2');
      assert.equal(await options.count(), 2);
      await page.locator('#draft-candidates').selectOption({ index: 1 });
      await click('下書きを復元');
      assert.equal(await note.inputValue(), '未確定メモ1');
      assert.equal(await page.locator('#pixel-reading').inputValue(), '1224');
      assert.equal(await page.locator('button[data-result=PASS]').isDisabled(), true);
      log('reload restores candidate; does not confirm verdict or visit');

      await page.goto(origin + '/fixture-exhibit');
      await page.goBack();
      await page.locator('#attempt').selectOption('2');
      await page.locator('#draft-candidates').selectOption({ index: 1 });
      await click('下書きを復元');
      assert.equal(await note.inputValue(), '未確定メモ1');
      log('separate-document history return retains draft; BFCache not assumed');

      const tab2 = await ctx.newPage();
      await go(tab2);
      await tab2.locator('#attempt').selectOption('2');
      await tab2.locator('#note').fill('別タブの独立候補');
      await page.reload();
      await page.locator('#attempt').selectOption('2');
      assert.ok((await options.allTextContents()).some(text => text.includes('別タブの独立候補')));
      assert.ok((await options.allTextContents()).some(text => text.includes('未確定メモ1')));
      log('two tabs keep both draft candidates');

      await tab2.reload();
      await tab2.locator('#attempt').selectOption('2');
      await tab2.locator('#note').fill('確定する別タブ');
      await tab2.getByRole('button', { name: '判定不能', exact: true }).click();
      await tab2.waitForFunction(() => document.querySelector('#current-result')?.textContent.includes('UNKNOWN'));
      await note.fill('競合した未保存判定');
      await click('判定不能');
      assert.match(await page.locator('#message').textContent(), /別のタブ.*未保存/);
      assert.equal(await note.inputValue(), '競合した未保存判定');
      assert.equal(await tab2.evaluate(key => Object.values(JSON.parse(localStorage.getItem(key)).sessions)
        .flatMap(s => Object.values(s.versions)).flatMap(v => Object.values(v.results))[0].note, key), '確定する別タブ');
      log('stale tab refuses final save without erasing current input');

      await page.reload();
      await page.locator('#attempt').selectOption('2');
      await page.evaluate(() => window.denyWriting = true);
      await note.fill('容量不足時の救出');
      assert.match(await page.locator('#draft-status').textContent(), /未保存/);
      await click('判定不能');
      assert.match(await page.locator('#message').textContent(), /保存できません/);
      const downloaded = page.waitForEvent('download');
      await click('入力をJSONに退避');
      const file = await downloaded;
      assert.equal(JSON.parse(await readFile(await file.path(), 'utf8')).draft.note, '容量不足時の救出');
      log('quota refusal leaves recovery download of live input');

      await page.goto(origin + '/?denyStorage=1#alto/A03');
      await note.fill('閲覧拒否時の救出');
      assert.match(await page.locator('#draft-status').textContent(), /未保存/);
      assert.equal(await note.inputValue(), '閲覧拒否時の救出');
      assert.match(await page.locator('#message').textContent(), /確定できません/);
      log('storage-unavailable keeps input pane; no final-save claim');

      await page.goto(origin + '/');
      await page.getByText('JSONから記録を復元', { exact: true }).click();
      const payload = await page.evaluate(key => {
        const saved = JSON.parse(localStorage.getItem(key));
        return JSON.stringify({ schema: 1, sessionId: saved.current, sessions: saved.sessions });
      }, key);
      const set = text => page.locator('#restore-json').setInputFiles({ name: 'test.json', mimeType: 'application/json', buffer: Buffer.from(text) });
      const orig = JSON.parse(payload).sessionId;
      await set('{');
      await click('別セッションへ復元');
      await page.waitForFunction(() => document.querySelector("#message")?.textContent.includes("復元できません"));
      assert.match(await page.locator('#message').textContent(), /復元できません/);
      assert.equal(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).current, key), orig);
      await set(payload);
      await click('別セッションへ復元');
      await page.waitForFunction(() => document.querySelector('#message')?.textContent.includes('別セッションへ復元しました'));
      const now = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
      assert.notEqual(now.current, orig);
      assert.deepEqual(now.sessions[orig], JSON.parse(payload).sessions[orig]);
      log('legacy JSON import creates a separate session and rejects bad JSON');
      if (process.env.PORTAL_SCREENSHOTS && engine === 'chromium') {
        await go(page);
        await page.locator('#draft-status').scrollIntoViewIfNeeded();
        await page.screenshot({ path: process.env.PORTAL_SCREENSHOTS + '/AC-mobile-390.png' });
        await page.setViewportSize({ width: 1280, height: 1000 });
        await page.locator('#draft-status').scrollIntoViewIfNeeded();
        await page.screenshot({ path: process.env.PORTAL_SCREENSHOTS + '/AC-PC-1280.png' });
      }
      await ctx.close();
    } finally { await browser.close(); }
  }
  console.log(JSON.stringify({ fixture: 'portal only, no exhibit receipts', cases: checks }));
} finally { await new Promise(done => server.close(done)); }

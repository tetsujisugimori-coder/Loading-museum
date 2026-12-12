import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { identity, validateManifest } from '../public/state.mjs';

const require = createRequire(import.meta.url);
const playwright = require(process.env.PORTAL_PLAYWRIGHT ?? 'playwright');
const root = resolve(process.argv[2]);
const proof = resolve(process.argv[3]);
const manifest = validateManifest(JSON.parse(await readFile(join(root, 'targets.json'))));
const mime = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain' };
const key = 'loading-museum-iphone-portal-v1';
const thumb = join(root, 'thumbs');
await mkdir(thumb, { recursive: true });
await mkdir(proof, { recursive: true });
const server = createServer(async (request, response) => {
  try {
    const path = resolve(root, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
    if (path !== root && !path.startsWith(root + sep)) throw Error('path');
    const file = path === root ? join(root, 'index.html') : path;
    const bytes = await readFile(file);
    response.writeHead(200, { 'Content-Type': mime[extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store' });
    response.end(bytes);
  } catch { response.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = 'http://127.0.0.1:' + server.address().port;
const receipts = { schema: 1, targets: {} };
const checks = [];
const log = (engine, test) => { checks.push({ engine, test, result: 'PASS' }); console.log(engine, test, 'PASS'); };

async function operate(page, target) {
  if (target.id === 'math-022' || target.id === 'math-023') {
    await page.getByRole('alert').filter({ hasText: 'WebGL' }).waitFor();
    const picker = page.locator('#experiment');
    if (target.id === 'math-022') {
      await picker.selectOption('bezier-loom');
      await page.locator('#loom-t').press('Home');
      assert.equal(await page.locator('#loom-position').textContent(), 'B(t) の位置：横 0.080、縦 0.730');
      return page.locator('.loom-figure');
    }
    await picker.selectOption('circle-inversion');
    await page.locator('#inversion-preset').selectOption('boundary');
    assert.equal(await page.locator('#inversion-result').textContent(), '反転像：直線 x = 0.625');
    return page.locator('.inversion');
  }
  if (target.id === 'alto') {
    await page.locator('[data-move="right"]').click();
    await page.locator('#technical').click();
    await page.locator('input[name="w"]').fill('50');
    await page.locator('#phase').selectOption('before');
    await page.locator('#phase').selectOption('transfer');
    await page.locator('#phase').selectOption('final');
    assert.equal(await page.locator('input[name="w"]').inputValue(), '50');
    assert.match(await page.locator('[data-guide-explanation]').textContent(), /次に転送/);
    return page.locator('main');
  }
  if (target.id === 'bbs') {
    const stage = page.locator('#wire-guide-stage');
    await stage.selectOption('start');
    const previous = await page.locator('#wire-guide [data-guide-explanation]').textContent();
    await stage.selectOption('command');
    assert.notEqual(await page.locator('#wire-guide [data-guide-explanation]').textContent(), previous);
    assert.ok(Number.parseInt(await page.locator('#received').textContent(), 10) > 0);
    return page.locator('.ansi-terminal');
  }
  if (target.id === 'apple') {
    const select = page.getByLabel('読む章');
    await page.locator('#apple-early-era-room-toggle[aria-expanded=true]').waitFor();
    assert.equal(await select.locator('option').count(), 6);
    await select.selectOption('apple-one-monitor');
    await page.waitForFunction(() => document.querySelector('.appleTourLinks a')?.hash === '#apple-tour-apple-one-monitor');
    return page.locator('.appleTourGuide');
  }
  const exhibit = page.locator('#window-controls');
  await page.locator('#macintosh-birth-room-toggle[aria-expanded=true]').waitFor();
  const guide = exhibit.getByRole('region', { name: '窓を操作すると何が変わるか' });
  await exhibit.getByRole('button', { name: 'Calculatorを前面へ', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('#window-controls [role=status]')?.textContent.includes('Calculatorが前面'));
  assert.match(await guide.textContent(), /前面: Calculator/);
  if (target.id === 'mac-fixed') {
    const title = exhibit.locator('.macFinderWindow[aria-label="Calculator"] .macFinderTitle b');
    await title.scrollIntoViewIfNeeded();
    const box = await title.boundingBox();
    assert.ok(box?.width);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const committed = await guide.textContent();
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 14, y + 8, { steps: 3 });
    await exhibit.locator('.macWindowPreview').waitFor();
    assert.equal(await guide.textContent(), committed);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await exhibit.locator('.macWindowPreview').waitFor({ state: 'detached' });
    assert.match(await guide.textContent(), /取り消しました/);
  }
  return exhibit.locator('.macWindowExhibit');
}

async function disableMathWebGL(page) {
  await page.addInitScript(() => {
    if (!location.pathname.includes('/Math-Art-Lab/')) return;
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return /webgl/i.test(type) ? null : getContext.call(this, type, ...args);
    };
  });
}

function launchOptions(engine) {
  if (engine === 'webkit' && process.env.PORTAL_WEBKIT) return { executablePath: process.env.PORTAL_WEBKIT };
  return engine === 'chromium' && process.env.PORTAL_CHROMIUM ? {
    executablePath: process.env.PORTAL_CHROMIUM, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader']
  } : {};
}

try {
  const cover = { alto: 'A05', bbs: 'B02', apple: 'P01', mac: 'M01', 'mac-fixed': 'MF01', 'math-022': 'M0221', 'math-023': 'M0231' };
  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch(launchOptions(engine));
    console.log(engine, browser.version());
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });
      page.setDefaultTimeout(10_000);
      await page.addInitScript(() => sessionStorage.setItem('digital-motion-archive-title-seen-v1', 'seen'));
      await disableMathWebGL(page);
      for (const target of manifest.targets) {
        const url = `${origin}/${target.prefix}/${target.entry}`;
        const response = await page.goto(url);
        assert.equal(response.status(), 200);
        assert.equal(createHash('sha256').update(await response.body()).digest('hex'), target.entries[target.entry.split('#')[0]]);
        const exhibit = await operate(page, target);
        if (engine === 'chromium') await exhibit.screenshot({ path: join(thumb, target.id + '.png'), animations: 'disabled' });
        receipts.targets[target.id] ??= { identity: identity(target), engines: {} };
        receipts.targets[target.id].engines[engine] = 'PASS';
        log(engine, 'native-action-' + target.id);
      }
    } finally { await browser.close(); }
  }
  await writeFile(join(root, 'probe-receipts.json'), JSON.stringify(receipts, null, 2) + '\n');

  for (const engine of ['chromium', 'webkit']) {
    const browser = await playwright[engine].launch(launchOptions(engine));
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', acceptDownloads: true });
    await disableMathWebGL(page);
    page.setDefaultTimeout(8_000);
    let navigation = 0;
    const url = route => origin + '/?qa=' + ++navigation + '#' + route;
    const button = name => page.getByRole('button', { name, exact: true });
    const launch = async (id, item) => {
      await page.goto(url(id + '/' + item));
      const path = '/' + manifest.targets.find(t => t.id === id).prefix + '/';
      await Promise.all([page.waitForURL(address => address.pathname.startsWith(path)), button('展示を開く').click()]);
    };
    const back = async item => {
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await page.waitForURL(address => address.hash.endsWith('/' + item));
      await button('展示を開く').waitFor();
    };
    try {
      await page.goto(origin);
      await page.getByRole('heading', { name: '試験対象一覧' }).waitFor();
      if (engine === 'chromium') await page.screenshot({ path: join(proof, 'Loading-Museum-Portal.png'), fullPage: true, animations: 'disabled' });
      for (const [id, item] of Object.entries(cover)) {
        await page.goto(url(id + '/' + item));
        await button('展示を開く').waitFor();
        assert.equal(await button('PASS').isDisabled(), true);
        if (engine === 'chromium') await page.screenshot({ path: join(proof, 'Loading-Museum-' + id + '.png'), fullPage: true, animations: 'disabled' });
        await launch(id, item);
        assert.equal(page.frames().length, 1);
        await operate(page, manifest.targets.find(t => t.id === id));
        await back(item);
        assert.match(await page.locator('#current-result').textContent(), /NOT_TESTED/);
        assert.equal(await button('PASS').isDisabled(), true);
        log(engine, 'top-level-and-back-' + id);
      }
      await launch('alto', 'A03');
      await page.locator('#technical').click();
      const rules = [['replace', '1,895'], ['or', '1,224'], ['xor', '1,318']];
      for (const [rule, pixels] of rules) {
        await page.locator('#reset').click();
        await page.locator('select[name="rule"]').selectOption(rule);
        await page.getByRole('button', { name: '矩形を転送', exact: true }).click();
        assert.ok((await page.locator('#analysis').textContent()).includes(`転送で変わった画素は ${pixels} 個`));
      }
      await back('A03');
      for (const [, pixels] of rules) assert.ok((await page.locator('main').textContent()).includes(pixels + '個'));
      log(engine, 'alto-initial-condition-reference-counts');

      await launch('alto', 'A05');
      await back('A05');
      await page.locator('#operable').check();
      await page.locator('#note').fill('確認, "日本語"');
      await button('PASS').click();
      await page.reload();
      await page.waitForFunction(() => document.querySelector('#note')?.value === '確認, "日本語"');
      await button('FAIL').click();
      await page.locator('#history summary').click();
      assert.match(await page.locator('#history li').last().textContent(), /PASS → FAIL/);
      log(engine, 'save-reload-correction-history');
      await page.goto(origin);
      await page.locator('#filter').selectOption('FAIL');
      assert.equal(await page.locator('#targets article').count(), 1);
      await page.locator('#filter').selectOption('');
      assert.equal(await page.getByRole('link', { name: '試験を再開', exact: true }).count(), manifest.targets.length);
      const dl = async name => {
        const [download] = await Promise.all([page.waitForEvent('download'), button(name).click()]);
        return readFile(await download.path(), 'utf8');
      };
      const json = JSON.parse(await dl('JSONを出力'));
      const csv = await dl('CSVを出力');
      await button('日本語報告を表示').click();
      const japanese = await page.locator('#report textarea').inputValue();
      const row = json.rows.find(item => item.item === 'A05');
      assert.equal(row.result, 'FAIL');
      assert.equal(json.summary.PASS, 0);
      assert.equal(json.summary.FAIL, 1);
      assert.match(csv, /"FAIL","確認, ""日本語"""/);
      assert.ok(japanese.includes(row.head) && japanese.includes('A05 1回目 FAIL'));
      assert.ok(json.rows.every(item => item.sessionId === json.sessionId));
      const math = json.rows.filter(item => item.repository === 'tetsujisugimori-coder/Math-Art-Lab');
      assert.equal(math.length, 18);
      assert.ok(math.every(item => item.result === 'NOT_TESTED'));
      log(engine, 'exports-and-no-inflated-pass');
      for (const viewport of [{width:320,height:640},{width:375,height:812},{width:390,height:844},{width:844,height:390}]) {
        await page.setViewportSize(viewport);
        for (const route of ['', 'mac/M01', 'mac-fixed/MF01']) {
          await page.goto(url(route));
          await page.locator('h1').waitFor();
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
          assert.equal(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches), true);
        }
      }
      log(engine, '320-375-390-landscape-reduced-motion');
      await page.route('**/probe-receipts.json', async route => {
        const wrong = structuredClone(receipts);
        wrong.targets.alto.identity = wrong.targets.alto.identity.replace(manifest.targets[0].head, '1'.repeat(40));
        await route.fulfill({ json: wrong });
      });
      await page.goto(url('alto/A05'));
      await button('展示を開く').click();
      await page.waitForFunction(() => document.querySelector('#message')?.textContent.includes('照合できません'));
      assert.equal(new URL(page.url()).hash, '#alto/A05');
      await page.unroute('**/probe-receipts.json');
      log(engine, 'wrong-head-blocked');
      const target = manifest.targets[0];
      await page.route('**/' + target.prefix + '/index.html', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<h1>fake</h1>' }));
      await page.goto(url('alto/A05'));
      await button('展示を開く').click();
      await page.waitForFunction(() => document.querySelector('#message')?.textContent.includes('固定版と一致しません'));
      await page.unroute('**/' + target.prefix + '/index.html');
      log(engine, '200-wrong-document-blocked');
      const mount = join(root, target.prefix);
      const scripts = Object.keys(JSON.parse(await readFile(join(mount, 'qa-files.json')))).filter(path => /\.m?js$/.test(path));
      const scriptRoute = '**/' + target.prefix + '/' + scripts[0];
      await page.route(scriptRoute, route => route.fulfill({ status: 200, contentType: 'text/javascript', body: 'throw Error("QA fault");' }));
      await page.goto(url('alto/A05'));
      await button('展示を開く').click();
      await page.waitForFunction(() => document.querySelector('#message')?.textContent.includes('操作に必要'));
      await page.unroute(scriptRoute);
      log(engine, '200-broken-script-blocked');
      await page.addInitScript(() => {
        const set = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
          if (window.__denySaving) throw new DOMException('QA fault', 'QuotaExceededError');
          return set.call(this, key, value);
        };
      });
      await page.goto(url('alto/A05'));
      await page.evaluate(() => window.__denySaving = true);
      await button('判定不能').click();
      assert.match(await page.locator('#message').textContent(), /保存できません/);
      assert.match(await page.locator('#current-result').textContent(), /FAIL/);
      await page.reload();
      assert.match(await page.locator('#current-result').textContent(), /FAIL/);
      log(engine, 'failed-write-keeps-original');
      await page.goto(url('alto/A06'));
      await button('展示を開く').waitFor();
      await page.locator('#note').fill('未保存');
      await page.goto(origin);
      await page.goto(url('alto/A06'));
      assert.match(await page.locator('#current-result').textContent(), /NOT_TESTED/);
      log(engine, 'unsubmitted-navigation');
      await page.route('**/targets.json', async route => {
        const newer = structuredClone(manifest);
        newer.targets[0].tree = 'a'.repeat(40);
        await route.fulfill({ json: newer });
      });
      await page.goto(url('alto/A05'));
      assert.match(await page.locator('#current-result').textContent(), /NOT_TESTED/);
      await page.unroute('**/targets.json');
      await page.reload();
      assert.match(await page.locator('#current-result').textContent(), /FAIL/);
      log(engine, 'old-results-isolated');
      await launch('mac', 'M01');
      await back('M01');
      await page.locator('#operable').check();
      await button('PASS').click();
      assert.match(await page.locator('#current-result').textContent(), /PASS/);
      await page.goto(url('mac-fixed/MFR01'));
      assert.match(await page.locator('#current-result').textContent(), /NOT_TESTED/);
      assert.equal(await button('PASS').isDisabled(), true);
      await page.goto(url('mac/M01'));
      await page.locator('#attempt').selectOption('1');
      assert.match(await page.locator('#current-result').textContent(), /PASS/);
      log(engine, 'mac-old-result-does-not-transfer');
      await page.goto(url('alto/A03'));
      await button('展示を開く').waitFor();
      await page.locator('#attempt').selectOption('3');
      const altoPath = '/' + manifest.targets[0].prefix + '/';
      await Promise.all([page.waitForURL(address => address.pathname.startsWith(altoPath)), button('展示を開く').click()]);
      await page.locator('#reset').click();
      await page.locator('#technical').click();
      await page.locator('select[name=rule]').selectOption('xor');
      await button('矩形を転送').click();
      assert.match(await page.locator('#analysis').textContent(), /1,318/);
      await back('A03');
      assert.equal(await page.locator('#attempt').inputValue(), '3');
      await page.locator('#operable').check();
      await page.locator('#pixel-reading').fill('1,224');
      assert.equal(await button('PASS').isDisabled(), true);
      assert.equal(await button('FAIL').isEnabled(), true);
      assert.match(await page.locator('#current-result').textContent(), /NOT_TESTED/);
      await page.locator('#pixel-reading').fill('1318');
      assert.equal(await button('PASS').isEnabled(), true);
      assert.equal(await button('FAIL').isDisabled(), true);
      log(engine, 'a03-anchor-correct-incorrect-reading');
      if (engine === 'chromium') {
        await page.screenshot({path: join(proof, 'A03-mobile.png'), animations: 'disabled', fullPage: true});
        await page.setViewportSize({width:1280,height:920});
        await page.screenshot({path: join(proof, 'A03-PC.png'), animations: 'disabled', fullPage: true});
      }
      await button('観察を取り消す').click();
      assert.equal(await page.locator('#pixel-reading').inputValue(), '');
      assert.equal(await button('PASS').isDisabled(), true);
      await page.reload();
      assert.equal(await page.locator('#attempt').inputValue(), '3');
      await page.locator('#attempt').selectOption('1');
      assert.equal(await page.locator('#operable').isDisabled(), true);
      await page.locator('#attempt').selectOption('3');
      await page.locator('#operable').check();
      await page.locator('#pixel-reading').fill('1318');
      await button('PASS').click();
      assert.match(await page.locator('#current-result').textContent(), /PASS/);
      assert.equal(await page.locator('#operable').isDisabled(), true);
      const pilotState = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
      const session = pilotState.sessions[pilotState.current];
      const observations = session.observations.filter(e => e.event === 'owner-pixel-reading-v1');
      assert.equal(observations.length, 1);
      assert.equal(observations[0].attempt, 'A03:3');
      assert.equal(observations[0].observed, '1318');
      assert.equal(observations[0].result, 'PASS');
      log(engine, 'a03-cancel-resume-slot-and-save');
      await page.setViewportSize(engine === 'chromium' ? {width:1280,height:920} : {width:390,height:844});
      const guidedCases = [['bbs','B01'],['apple','P01'],['mac','M03'],['math-022','M0222'],['math-023','M0231']];
      for (const [id,item] of guidedCases) {
        await launch(id,item);
        if (id === 'bbs') {
          const set = async stage => {
            await page.locator('#wire-guide-stage').selectOption(stage);
            return [await page.locator('#logical').textContent(), await page.locator('#wire-guide [data-guide-explanation]').textContent()];
          };
          const before = await set('start'), command = await set('command'), active = await set('receiving');
          assert.equal(command[0],before[0]);
          assert.notEqual(active[0],command[0]);
          assert.notEqual(active[1],command[1]);
        } else if (id === 'apple') {
          const select = page.getByLabel('読む章');
          await select.selectOption('apple-one-setup');
          await page.waitForFunction(() => document.querySelector('.appleTourLinks a')?.hash === '#apple-tour-apple-one-setup');
          const links = await page.locator('.appleTourLinks a').evaluateAll(list => list.map(a => a.hash));
          assert.equal(links.length,3);
          assert.ok(links.every(hash => hash.includes('apple-one-setup')));
        } else if (id === 'mac') {
          const exhibit = page.locator('#window-controls');
          await exhibit.getByRole('button', { name: 'Calculatorを前面へ', exact: true }).click();
          assert.equal(await exhibit.locator('[aria-label=Calculator][data-front=true]').count(),1);
          await exhibit.locator('[aria-label=Calculator][data-front=true]').getByRole('button',{name:'Calculatorを閉じる',exact:true}).click();
          await exhibit.locator('[aria-label="Read Me"][data-front=true]').waitFor();
          assert.equal(await exhibit.locator('.macFinderWindow[aria-label=Calculator]').count(),0);
          assert.match(await exhibit.getByRole('region',{name:'窓を操作すると何が変わるか'}).textContent(), /前面: Read Me/);
        } else if (id === 'math-022') {
          await page.locator('#experiment').selectOption('bezier-loom');
          const numeric = async selector => Number(await page.locator(selector).inputValue()) / 1000;
          for (const [keyboard,point] of [['Home','0'],['End','3']]) {
            await page.locator('#loom-control').selectOption(point);
            const x = await numeric('#loom-x'), y = await numeric('#loom-y');
            await page.locator('#loom-t').press(keyboard);
            assert.equal(await page.locator('#loom-position').textContent(), `B(t) の位置：横 ${x.toFixed(3)}、縦 ${y.toFixed(3)}`);
          }
          const lesson = await page.locator('#loom-lesson').textContent();
          await page.locator('#loom-stage').selectOption('2');
          assert.notEqual(await page.locator('#loom-lesson').textContent(),lesson);
        } else {
          await page.locator('#experiment').selectOption('circle-inversion');
          for (const [state,shape] of [['outside','円'],['boundary','直線'],['inside','円']]) {
            await page.locator('#inversion-preset').selectOption(state);
            assert.ok((await page.locator('#inversion-result').textContent()).startsWith('反転像：' + shape));
          }
          await page.locator('#inversion-preset').selectOption('boundary');
          const d = Number(await page.locator('#inversion-distance').inputValue()) / 100;
          assert.equal(await page.locator('#inversion-result').textContent(), '反転像：直線 x = ' + (1/(2*d)).toFixed(3));
        }
        await back(item);
        const fields = page.locator('[data-observation]');
        assert.equal(await fields.count(),2);
        assert.equal(await button('PASS').isDisabled(),true);
        if (id === 'apple') {
          assert.match(await page.locator('#observation-reference').textContent(), /Apple Iの構成/);
          await page.locator('#attempt').selectOption('2');
          assert.equal(await page.locator('#operable').isDisabled(),true);
          assert.match(await page.locator('#observation-reference').textContent(), /Apple Iでの入力/);
          await page.locator('#attempt').selectOption('1');
        }
        await page.locator('#operable').check();
        await fields.nth(0).selectOption('match');
        assert.equal(await button('PASS').isDisabled(),true);
        await fields.nth(1).selectOption('mismatch');
        assert.equal(await button('FAIL').isDisabled(),true);
        await page.locator('#note').fill('合成故障対照：二つ目の観察欄だけ不一致');
        assert.equal(await button('FAIL').isEnabled(),true);
        assert.equal(await button('PASS').isDisabled(),true);
        await button('観察を取り消す').click();
        assert.equal(await fields.nth(0).inputValue(),'unseen');
        assert.equal(await button('FAIL').isDisabled(),true);
        await page.locator('#operable').check();
        for (const field of await fields.all()) await field.selectOption('match');
        assert.equal(await button('PASS').isEnabled(),true);
        await button('PASS').click();
        assert.match(await page.locator('#current-result').textContent(), /PASS/);
        await page.reload();
        await page.locator('#attempt').selectOption('1'); // other pending trials can be the default
        assert.equal(await page.locator('#operable').isDisabled(),true);
        assert.match(await page.locator('#current-result').textContent(), /PASS/);
        const native = await page.evaluate(key => JSON.parse(localStorage.getItem(key)),key);
        const event = native.sessions[native.current].observations.at(-1);
        assert.deepEqual([event.event,event.item,event.attempt,event.readings],['owner-observation-v1',item,item+':1',['match','match']]);
        if (engine === 'chromium' && id === 'apple') {
          await page.setViewportSize({width:390,height:844});
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
          await page.screenshot({path: join(proof,'P01-observation-mobile.png'),animations:'disabled',fullPage:true});
          await page.setViewportSize({width:1280,height:920});
          await page.screenshot({path: join(proof,'P01-observation-PC.png'),animations:'disabled',fullPage:true});
        }
        log(engine, 'guided-positive-and-negative-' + item);
      }
      await page.evaluate(key => localStorage.setItem(key, '{"schema":1,"current":"broken","sessions":{}}'), key);
      await page.reload();
      await page.getByRole('heading', { name: '試験結果の保存を確認できません' }).waitFor();
      assert.match(await page.evaluate(key => localStorage.getItem(key), key), /broken/);
      log(engine, 'corrupt-data-retained');
    } finally { await browser.close(); }
  }
} finally {
  await writeFile(join(proof, 'browser-checks.json'), JSON.stringify(checks, null, 2) + '\n');
  server.close();
}

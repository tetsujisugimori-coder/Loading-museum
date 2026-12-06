import { active, blankSession, casesFor, csv, identity, readState, record, rowsFor, slot, summary, validateManifest, versionFor } from './state.mjs';

const key = 'loading-museum-iphone-portal-v1';
const root = document.querySelector('#view');
const message = document.querySelector('#message');
const browser = { userAgent: navigator.userAgent, platform: navigator.platform, maxTouchPoints: navigator.maxTouchPoints };
let manifest;
let receipts;
let state;
let raw;
let problem;
let filter = '';
let generation = 0;

const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const current = () => state.sessions[state.current];
const show = value => { message.textContent = value; };
const pathFor = (target, item) => '#' + [target.id, item?.[0]].filter(Boolean).join('/');
const exhibitURL = (target, item) => new URL('./' + target.prefix + '/' + (item[7] || target.entry), location.href);
const badge = result => `<span class="badge" data-result="${result}">${result}</span>`;
const counts = s => `${s.done}／${s.total}回記録 · PASS ${s.PASS} · FAIL ${s.FAIL} · 未実施 ${s.NOT_TESTED} · 判定不能 ${s.UNKNOWN}`;
const progress = s => `<p>${counts(s)}</p><progress class="progress" aria-label="記録回数" value="${s.done}" max="${s.total}"></progress>`;
const metadata = t => `<details><summary>固定版の詳細</summary>${t.repository ? `<p>${escape(t.repository)}</p>` : ''}<p>HEAD <code>${t.head}</code></p><p>tree <code>${t.tree}</code></p><p>試験版作成 <time datetime="${escape(manifest.createdAt)}">${escape(new Date(manifest.createdAt).toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' }))} JST</time></p></details>`;
const back = '<a class="action" href="#">試験対象一覧</a>';

function save(change) {
  if (problem) return false;
  const next = structuredClone(state);
  try {
    const latest = localStorage.getItem(key);
    if (latest !== raw) {
      state = readState(latest);
      raw = latest;
      show('別のタブで記録が変わりました。表示を更新しました。操作をもう一度行ってください。');
      render();
      return false;
    }
    change(next.sessions[next.current], next);
    const saved = JSON.stringify(next);
    localStorage.setItem(key, saved);
    if (localStorage.getItem(key) !== saved) throw Error('Readback failed');
    raw = saved;
    state = next;
    return true;
  } catch {
    show('この操作を保存できませんでした。端末の空き容量やブラウザ設定を確認してから再試行してください。');
    return false;
  }
}

function download(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

function report(runs) {
  const owner = current().owner;
  const aggregate = summary(runs);
  const lines = [
    'iPhone実機試験', 'セッション ' + state.current,
    '端末（申告） ' + (owner.device || '未申告'), 'iOS（申告） ' + (owner.ios || '未申告'),
    'ブラウザの報告値 ' + browser.userAgent, counts(aggregate)
  ];
  for (const target of manifest.targets) {
    const repository = target.repository ?? 'tetsujisugimori-coder/Loading-museum';
    lines.push('', `${repository} #${target.pr} ${target.title}`, `HEAD ${target.head}`, `tree ${target.tree}`);
    for (const row of runs.filter(item => item.repository === repository && item.pr === target.pr && item.head === target.head && item.manifestHash === target.manifestHash)) {
      lines.push(`${row.item} ${row.repetition}回目 ${row.result} ${row.at ?? '日時なし'}${row.note ? ' — ' + row.note.replace(/\r?\n/g, ' / ') : ''}`);
    }
  }
  return lines.join('\n');
}

function list() {
  const runs = rowsFor(state, manifest);
  root.innerHTML = `<h1>試験対象一覧</h1><p>展示を開いて操作し、Safariの「戻る」で手順画面に帰り、判定を記録します。</p>
    <section class="panel summary"><h2>全体の進捗</h2>${progress(summary(runs))}<small>セッション <code>${state.current}</code></small></section>
    <div class="row"><label for="filter">表示する対象</label><select id="filter" style="width:auto"><option value="">すべて</option><option value="NOT_TESTED">未実施あり</option><option value="FAIL">FAILあり</option></select></div>
    <div class="grid" id="targets"></div>
    <section class="panel"><h2>端末情報と試験結果</h2>
      <label>端末名（申告）<input id="device" maxlength="100" value="${escape(current().owner.device)}"></label>
      <label>iOSバージョン（申告）<input id="ios" maxlength="100" value="${escape(current().owner.ios)}"></label>
      <button id="save-owner">端末情報を保存</button>
      <div class="row"><button id="make-report">日本語報告を表示</button><button id="json">JSONを出力</button><button id="csv">CSVを出力</button></div>
      <div id="report"></div>
      <details><summary>セッションの管理</summary>
        <p>以前のセッションや固定版の履歴はJSONで確認できます。</p>
        <label>セッション<select id="session">${Object.values(state.sessions).map(s => `<option value="${s.id}" ${s.id === state.current ? 'selected' : ''}>${escape(s.createdAt)} · ${s.id.slice(0, 8)}</option>`).join('')}</select></label>
        <div class="row"><button id="switch">選んだセッションを再開</button><button id="new">新しいセッションを作成</button></div>
      </details>
    </section>`;
  const cards = () => {
    const selected = manifest.targets.filter(t => !filter || summary(rowsFor(state, manifest, [t]))[filter]);
    document.querySelector('#targets').innerHTML = selected.map(t => {
      const versions = summary(rowsFor(state, manifest, [t]));
      const check = receipts?.targets?.[t.id];
      const previous = (active(state, t)?.last || '').split('/');
      const resume = previous[0] === t.id && casesFor(manifest, t).find(item => item[0] === previous[1]);
      return `<article class="panel"><figure>${check ? `<img src="./thumbs/${t.id}.png" alt="${escape(t.title)}の展示画面">` : ''}</figure>
        <h2>${escape(t.title)}</h2><p>PR #${t.pr} · ${casesFor(manifest, t).length}項目 · ${badge(versions.result)}</p><p class="muted">${escape(t.city)}</p>
        ${progress(versions)}${metadata(t)}
        <a class="action primary" href="${pathFor(t, resume || undefined)}">${resume ? '試験を再開' : '試験項目を開く'}</a></article>`;
    }).join('') || '<p>該当する展示はありません。</p>';
  };
  const select = document.querySelector('#filter');
  select.value = filter;
  select.onchange = () => { filter = select.value; cards(); };
  cards();
  document.querySelector('#save-owner').onclick = () => {
    if (save(s => { s.owner = { device: document.querySelector('#device').value.trim(), ios: document.querySelector('#ios').value.trim() }; })) show('端末情報を保存しました。');
  };
  document.querySelector('#make-report').onclick = () => {
    const container = document.querySelector('#report');
    container.innerHTML = '<label>ChatGPTに貼り付ける報告<textarea rows="10" readonly></textarea></label><button>報告をコピー</button>';
    const area = container.querySelector('textarea');
    area.value = report(rowsFor(state, manifest));
    container.querySelector('button').onclick = async () => {
      area.focus();
      area.select();
      try { await navigator.clipboard.writeText(area.value); show('報告をコピーしました。'); }
      catch { show('選択した文章をSafariの「コピー」でコピーできます。'); }
    };
  };
  document.querySelector('#json').onclick = () => download(`loading-museum-${state.current}.json`, JSON.stringify({
    schema: 1, sessionId: state.current, browserReported: browser, ownerReported: current().owner,
    summary: summary(rowsFor(state, manifest)), rows: rowsFor(state, manifest), sessions: state.sessions
  }, null, 2), 'application/json');
  document.querySelector('#csv').onclick = () => download(`loading-museum-${state.current}.csv`, csv(rowsFor(state, manifest)), 'text/csv;charset=utf-8');
  document.querySelector('#switch').onclick = () => {
    const id = document.querySelector('#session').value;
    if (save((s, next) => { next.current = id; })) { list(); show('セッションを切り替えました。'); }
  };
  document.querySelector('#new').onclick = () => {
    if (save((s, next) => { const created = blankSession(); next.sessions[created.id] = created; next.current = created.id; })) {
      list();
      show('新しいセッションを開始しました。');
    }
  };
}

function targetView(target) {
  const items = casesFor(manifest, target);
  const rows = rowsFor(state, manifest, [target]);
  root.innerHTML = `<div class="row">${back}</div><h1>${escape(target.title)}</h1>
    <section class="panel"><h2>PR #${target.pr}の進捗</h2>${progress(summary(rows))}${metadata(target)}
    <ul class="items">${items.map(item => {
      const status = summary(rows.filter(row => row.item === item[0]));
      return `<li><a href="${pathFor(target, item)}">${escape(item[1])} · ${status.done}／${status.total}回 ${badge(status.result)}</a></li>`;
    }).join('')}</ul></section>`;
}

async function fetchJSON(path) {
  const response = await fetch(path, { cache: 'no-store' });
  if (!response.ok) throw Error('HTTP ' + response.status);
  return response.json();
}

// Sites may append a Cloudflare browser-check script. Normalize only its
// response-specific values and match its known digest before hashing the exhibit.
async function matchesHostedDocument(bytes, expected, sha) {
  const html = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const start = html.lastIndexOf('<script>(function(){function c(){');
  const end = html.lastIndexOf('</script></body>') + '</script>'.length;
  if (start < 0 || end <= start) return false;
  const script = html.slice(start, end);
  const values = script.match(/r:'([a-f0-9]{16})',t:'([A-Za-z0-9+/]{8,32}={0,2})'/);
  if (!values || !script.includes('jsd/main.js?ray=' + values[1])) return false;
  const encoder = new TextEncoder();
  const normalized = script.replace(values[0], "r:'RAY',t:'TIME'")
    .replace('jsd/main.js?ray=' + values[1], 'jsd/main.js?ray=RAY');
  if (await sha(encoder.encode(normalized)) !== '69dd8893936a4d122ab9539efcddaa035fe04cda961ccc480c7a2a75b6d07d64') return false;
  return await sha(encoder.encode(html.slice(0, start) + html.slice(end))) === expected;
}

async function verify(target, url) {
  const receipt = receipts?.targets?.[target.id];
  const expected = target.entries[url.pathname.split('/').slice(-2).join('/')] ??
    target.entries[url.pathname.split('/').at(-1)];
  if (!receipt || receipt.identity !== identity(target) || !['chromium', 'webkit'].every(engine => receipt.engines?.[engine] === 'PASS')) throw Error('この固定版の操作確認記録を照合できません。');
  const hosted = location.protocol === 'https:' && location.hostname.endsWith('.chatgpt.site');
  const response = await fetch(url, { cache: 'no-store', redirect: hosted ? 'follow' : 'error' });
  const delivered = new URL(response.url);
  const canonical = url.pathname.endsWith('/index.html') ? url.pathname.slice(0, -10) : url.pathname.slice(0, -5);
  const knownPath = delivered.pathname === url.pathname || (hosted && delivered.pathname === canonical);
  if (!response.ok || !expected || delivered.origin !== url.origin || delivered.search !== url.search || !knownPath
      || !response.headers.get('content-type')?.includes('text/html')) throw Error('展示のHTMLを取得できません。');
  const bytes = await response.arrayBuffer();
  if (crypto.subtle) {
    const sha = async data => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)), byte => byte.toString(16).padStart(2, '0')).join('');
    let matched = await sha(bytes) === expected;
    if (!matched && hosted) matched = await matchesHostedDocument(bytes, expected, sha);
    if (!matched) throw Error('展示のファイルが固定版と一致しません。');
    const buildRoot = new URL('./' + target.prefix + '/', location.href);
    const manifestResponse = await fetch(new URL('qa-files.json', buildRoot), { cache: 'no-store', redirect: 'error' });
    const manifestBytes = await manifestResponse.arrayBuffer();
    if (!manifestResponse.ok || await sha(manifestBytes) !== target.manifestHash) throw Error('展示の照合台帳が固定版と一致しません。');
    const files = JSON.parse(new TextDecoder().decode(manifestBytes));
    const scripts = Object.entries(files).filter(([file]) => /\.m?js$/.test(file));
    if (!scripts.length) throw Error('操作に必要なファイルを確認できません。');
    await Promise.all(scripts.map(async ([file, hash]) => {
      const script = await fetch(new URL(file, buildRoot), { cache: 'no-store', redirect: 'error' });
      if (!script.ok || !script.headers.get('content-type')?.match(/(?:java|ecma)script/i) || await sha(await script.arrayBuffer()) !== hash) {
        throw Error('展示の操作に必要なファイルを読み込めません。');
      }
    }));
  } else {
    const binding = await fetchJSON(new URL('./verified-build.json', location.href));
    if (binding.targets?.[target.id] !== identity(target)) throw Error('ローカル配信サーバーの照合結果がありません。');
  }
}

function caseView(target, item, items) {
  const index = items.indexOf(item);
  const count = item[5] ?? 1;
  const version = active(state, target);
  const url = exhibitURL(target, item);
  const route = pathFor(target, item).slice(1);
  const visited = version?.visits[item[0]];
  const attempt = Array.from({ length: count }, (_, i) => i + 1).find(n => !version?.results[slot(item[0], n)]) ?? 1;
  root.innerHTML = `<div class="row">${back}<a class="action" href="${pathFor(target)}">${escape(target.title)}の項目</a></div>
    <p class="muted">PR #${target.pr} · ${item[0]} · ${index + 1}／${items.length}項目</p><h1>${escape(item[1])}</h1>
    <section class="panel"><h2>確認すること</h2><p>${escape(item[2])}</p>
    <h2>操作手順</h2>${target.repository ? `<p>展示を開いたら、作品メニューで「${escape(target.title)}」に対応する作品を選びます。</p>` : ''}<p>${escape(item[3])}</p>
    <h2>期待される動作</h2><p>${escape(item[4])}</p>
    <p>${count}回 ${escape(item[6] ?? '')}</p>
    <div class="row"><button id="launch" class="primary">展示を開く</button></div>
    <p class="muted">操作したら、Safariの「戻る」でこの画面へ戻ります。展示内で画面を切り替えた場合は、必要な回数だけ戻ります。</p></section>
    <section class="panel"><h2>結果を記録</h2>
    <label>試行<select id="attempt">${Array.from({ length: count }, (_, i) => {
      const n = i + 1;
      return `<option value="${n}" ${n === attempt ? 'selected' : ''}>${n}回目 · ${version?.results[slot(item[0], n)]?.result ?? 'NOT_TESTED'}</option>`;
    }).join('')}</select></label>
    <p id="current-result"></p>
    <label class="confirm"><input id="operable" type="checkbox" ${visited ? '' : 'disabled'}>展示が開き、対象の操作ができることを確認した</label>
    <label>備考<textarea id="note" rows="3" maxlength="4000"></textarea></label>
    <div class="row"><button data-result="PASS" class="primary" disabled>PASS</button><button data-result="FAIL" class="fail">FAIL</button><button data-result="UNKNOWN">判定不能</button></div>
    <details id="history"><summary>変更履歴</summary><ul></ul></details></section>
    <nav aria-label="試験項目の移動" class="row">${index ? `<a class="action" href="${pathFor(target, items[index - 1])}">前の試験</a>` : ''}
    ${index + 1 < items.length ? `<a class="action" href="${pathFor(target, items[index + 1])}">次の試験</a>` : back}</nav>`;
  const choose = document.querySelector('#attempt');
  const confirm = document.querySelector('#operable');
  const pass = document.querySelector('button[data-result=PASS]');
  const note = document.querySelector('#note');
  const number = () => slot(item[0], +choose.value);
  function attemptView() {
    const saved = active(state, target)?.results[number()];
    confirm.checked = false;
    pass.disabled = true;
    note.value = saved?.note ?? '';
    document.querySelector('#current-result').textContent = saved ? `現在の記録 ${saved.result} · ${new Date(saved.at).toLocaleString('ja-JP')}` : '現在の記録 NOT_TESTED';
    const edits = (active(state, target)?.history ?? []).filter(edit => edit.attempt === number());
    document.querySelector('#history ul').innerHTML = edits.map(edit => `<li>${escape(new Date(edit.after.at).toLocaleString('ja-JP'))} · ${edit.before?.result ?? 'NOT_TESTED'} → ${edit.after.result} ${escape(edit.after.note)}</li>`).join('') || '<li>記録はありません。</li>';
  }
  choose.onchange = attemptView;
  confirm.onchange = () => { pass.disabled = !confirm.checked || !visited; };
  attemptView();
  for (const button of root.querySelectorAll('button[data-result]')) {
    button.onclick = () => {
      const result = button.dataset.result;
      if (result === 'PASS' && (!confirm.checked || !visited)) return;
      if (!save(s => record(versionFor(s, target), number(), result, note.value))) return;
      choose.options[choose.selectedIndex].textContent = `${choose.value}回目 · ${result}`;
      attemptView();
      show(`${choose.value}回目を${result === 'UNKNOWN' ? '判定不能' : result}として保存しました。`);
    };
  }
  document.querySelector('#launch').onclick = async event => {
    const button = event.currentTarget;
    const opening = generation;
    button.disabled = true;
    show('固定版を照合しています。');
    try {
      await verify(target, url);
      if (opening !== generation) return;
      if (!save(s => {
        const at = new Date().toISOString();
        versionFor(s, target).visits[item[0]] = at;
        versionFor(s, target).last = route;
        s.observations.push({ at, item: item[0], identity: identity(target), event: 'verified-launch', integrity: crypto.subtle ? 'entry-sha256' : 'verified-local-server' });
      })) return;
      location.assign(url);
    } catch (error) { if (opening === generation) show(error.message); }
    finally { button.disabled = false; }
  };
}

function render() {
  generation++;
  if (problem) {
    root.innerHTML = '<h1>試験結果の保存を確認できません</h1><p>記録の上書きを止めています。必要に応じて現在の記録を退避してください。</p><button id="raw">保存データを退避</button>';
    document.querySelector('#raw').onclick = () => download('loading-museum-storage.txt', raw ?? '', 'text/plain');
    return;
  }
  const [id, itemId] = location.hash.slice(1).split('/');
  const target = manifest.targets.find(t => t.id === id);
  if (!target) return list();
  const items = casesFor(manifest, target);
  const item = items.find(row => row[0] === itemId);
  if (item) {
    const route = pathFor(target, item).slice(1);
    if (active(state, target)?.last !== route) save(s => { versionFor(s, target).last = route; });
    if (location.hash.slice(1) === route) caseView(target, item, items);
  } else targetView(target);
}

try {
  manifest = validateManifest(await fetchJSON('./targets.json'));
  receipts = await fetchJSON('./probe-receipts.json').catch(() => null);
  try {
    raw = localStorage.getItem(key);
    state = readState(raw);
    if (raw === null) save(() => {});
  } catch (error) { problem = error; }
  render();
  window.addEventListener('hashchange', () => { show(''); render(); document.querySelector('main').focus(); });
  window.addEventListener('pageshow', event => {
    if (event.persisted && !problem) {
      try { raw = localStorage.getItem(key); state = readState(raw); }
      catch (error) { problem = error; }
      render();
    }
  });
} catch (error) {
  show('試験台帳を読み込めませんでした。 ' + error.message);
  root.textContent = '';
}

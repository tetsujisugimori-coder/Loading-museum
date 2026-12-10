import { draftPrefix, draftScope, importedSession, listDrafts, persistDraft, readDraft } from './persistence.mjs';
import { observationCard, observationGrade, observationRevision } from './observation-guide.mjs';
import { a03Grade, a03Head, a03Tree, a03Rules } from './bitblt-guide.mjs';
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
let storageUnavailable = false;
let filter = '';
let generation = 0;
const draftWriter = blankSession().id;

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
  if (problem || storageUnavailable) {
    show('この操作は保存できません。入力をJSONへ退避してください。');
    return false;
  }
  const next = structuredClone(state);
  try {
    const latest = localStorage.getItem(key);
    if (latest !== raw) {
      show('別のタブで記録が変わりました。この操作は未保存です。入力の退避または下書き保存を確認してから、再読み込みしてください。');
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
    show('この操作は保存できませんでした。保存済みとは確認できていません。入力を退避してから設定や空き容量を確認してください。');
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
      <details><summary>JSONから記録を復元</summary>
        <p>別セッションとして取り込みます。既存記録は置き換えません。異なる固定版の判定は現行版に引き継ぎません。</p>
        <label>試験結果JSON<input id="restore-json" type="file" accept=".json,application/json"></label>
        <button id="restore">別セッションへ復元</button>
      </details>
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
  document.querySelector('#restore').onclick = async () => {
    const file = document.querySelector('#restore-json').files[0];
    const opening = generation;
    if (!file) return show('復元するJSONを選んでください。');
    try {
      if (file.size > 5 * 1024 * 1024) throw Error('JSONが大きすぎます。');
      const imported = importedSession(await file.text());
      if (opening !== generation) return;
      if (save((session, next) => {
        if (Object.hasOwn(next.sessions, imported.id)) throw Error('セッションIDが重複しました。');
        next.sessions[imported.id] = imported;
        next.current = imported.id;
      })) {
        list();
        show('別セッションへ復元しました。異なる固定版の結果は履歴だけに残ります。');
      }
    } catch { if (opening === generation) show('復元できません。JSONの形式とサイズを確認してください。既存記録は変更していません。'); }
  };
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
  const pilot = target.id === 'alto' && item[0] === 'A03' && target.head === a03Head && target.tree === a03Tree && count === 3;
  const observation = observationCard(target, item[0]);
  const guided = pilot || Boolean(observation);
  const slots = Array.from({ length: count }, (_, i) => i + 1);
  const attempt = (guided ? slots.find(n => version?.visits[slot(item[0], n)]) : undefined)
    ?? slots.find(n => !version?.results[slot(item[0], n)]) ?? 1;
  root.innerHTML = `<div class="row">${back}<a class="action" href="${pathFor(target)}">${escape(target.title)}の項目</a></div>
    <p class="muted">PR #${target.pr} · ${item[0]} · ${index + 1}／${items.length}項目</p><h1>${escape(item[1])}</h1>
    <section class="panel"><h2>確認すること</h2><p>${escape(item[2])}</p>
    <h2>操作手順</h2>${target.repository ? `<p>展示を開いたら、作品メニューで「${escape(target.title)}」に対応する作品を選びます。</p>` : ''}<p>${escape(item[3])}</p>
    <h2>期待される動作</h2><p>${escape(item[4])}</p>
    <p>${count}回 ${escape(item[6] ?? '')}</p>
    ${pilot ? `<div class="observation">
    <h3>見る場所：「矩形を転送」のすぐ下</h3>
    <p>「転送で変わった画素」の数字だけを読みます。転送した矩形の面積ではなく、<strong>転送先の色が変わった点</strong>の数です。</p>
    <dl class="pixel-cue"><dt>今回の合成ルール</dt><dd id="pixel-rule"></dd><dt>初期状態から1回転送したときの期待値</dt><dd id="pixel-expected"></dd></dl>
    <details><summary>正常・異常の見方</summary><p>たとえば Replace で1,895個は正常。同じ初期状態で1,224個なら異常（別ルールの数字と一致しても不合格）。初期化を忘れた、または値を読めなかった場合は判定不能です。</p></details>
    </div>` : ''}
    ${observation ? `<div class="observation"><h3>見る場所</h3><p>${escape(observation.where)}</p>
    <h3>なぜ見るか</h3><p>${escape(observation.why)}</p>
    <p id="observation-reference" hidden></p>
    <details><summary>正常・異常の例</summary><p>正常：下の観察欄すべてが期待どおり。</p><p>${escape(observation.red)}</p></details></div>` : ''}
    <div class="row"><button id="launch" class="primary">展示を開く</button></div>
    <p class="muted">操作したら、Safariの「戻る」でこの画面へ戻ります。展示内で画面を切り替えた場合は、必要な回数だけ戻ります。</p></section>
    <section class="panel"><h2>結果を記録</h2>
    <label>試行<select id="attempt">${Array.from({ length: count }, (_, i) => {
      const n = i + 1;
      return `<option value="${n}" ${n === attempt ? 'selected' : ''}>${n}回目 · ${version?.results[slot(item[0], n)]?.result ?? 'NOT_TESTED'}</option>`;
    }).join('')}</select></label>
    <p id="current-result"></p>
    <label class="confirm"><input id="operable" type="checkbox" ${visited || guided ? '' : 'disabled'}>${pilot ? '初期化・技術解説・今回のルールを確認し、窓や座標を動かさず一度だけ転送した' : observation ? '今回の試行を開き、指定された開始条件と手順を確認した' : '展示が開き、対象の操作ができることを確認した'}</label>
    ${pilot ? '<label>実際に表示された画素数<input id="pixel-reading" type="text" inputmode="numeric" maxlength="6" placeholder="例：1895"></label><p id="pixel-judgment" role="status"></p><p class="muted">数字の照合だけを自動で行います。開始状態、操作、画面の読み取りはあなたの観察に基づきます。未保存の入力は「観察を取り消す」で破棄できます。</p><button id="discard-reading" type="button">観察を取り消す</button>' : ''}
    ${observation ? `<fieldset class="observations"><legend>実際に見えた結果</legend>${observation.checks.map((check, n) =>
      `<label>${escape(check)}<select data-observation="${n}"><option value="unseen">未観察・判断できない</option><option value="match">一致</option><option value="mismatch">具体的な不一致</option></select></label>`).join('')}</fieldset>
      <p id="observation-judgment" role="status"></p><p class="muted">観察は人が行います。ポータルは選択内容だけを照合し、展示の画面や物理入力を自動判定しません。不一致時は実際の表示を備考に記録してください。</p><button id="discard-reading" type="button">観察を取り消す</button>` : ''}
    <label>備考<textarea id="note" rows="3" maxlength="4000"></textarea></label>
    <p id="draft-status" role="status">下書きなし。判定はボタンを押すまで保存しません。</p>
    <div class="row"><label>復元する下書き<select id="draft-candidates"><option value="">候補なし</option></select></label>
    <button id="restore-draft" type="button">下書きを復元</button><button id="discard-draft" type="button">選んだ下書きを削除</button></div>
    <div class="row"><button id="export-draft" type="button">入力をJSONに退避</button>
    <label>同じ試行の退避ファイルを開く<input id="import-draft" type="file" accept=".json,application/json"></label></div>
    <div class="row"><button data-result="PASS" class="primary" disabled>PASS</button><button data-result="FAIL" class="fail">FAIL</button><button data-result="UNKNOWN">判定不能</button></div>
    <details id="history"><summary>変更履歴</summary><ul></ul></details></section>
    <nav aria-label="試験項目の移動" class="row">${index ? `<a class="action" href="${pathFor(target, items[index - 1])}">前の試験</a>` : ''}
    ${index + 1 < items.length ? `<a class="action" href="${pathFor(target, items[index + 1])}">次の試験</a>` : back}</nav>`;
  const choose = document.querySelector('#attempt');
  const confirm = document.querySelector('#operable');
  const pass = document.querySelector('button[data-result=PASS]');
  const note = document.querySelector('#note');
  const number = () => slot(item[0], +choose.value);
  const reading = document.querySelector('#pixel-reading');
  const fail = document.querySelector('button[data-result=FAIL]');
  const selected = () => a03Rules[Number(choose.value) - 1];
  const launched = () => active(state, target)?.visits[number()];
  const fields = [...root.querySelectorAll('[data-observation]')];
  const readings = () => fields.map(field => field.value);
  const grade = () => observation ? observationGrade({ visit: launched(), initial: confirm.checked, checks: observation.checks, answers: readings() }) : a03Grade({ expected: selected()?.expected, visit: launched(), initial: confirm.checked, observation: reading.value });
  const draftStatus = document.querySelector('#draft-status');
  const picker = document.querySelector('#draft-candidates');
  const scope = () => draftScope(state.current, target, number());
  const draftKey = () => draftPrefix + scope() + draftWriter;
  let candidates = [];
  let hasInput = false;
  const status = text => { draftStatus.textContent = text; };
  const draftData = () => ({
    schema: 1, at: new Date().toISOString(), note: note.value,
    reading: reading?.value ?? '', answers: readings(), confirmed: confirm.checked,
    launchAt: guided ? launched() ?? '' : active(state, target)?.visits[item[0]] ?? '',
  });
  function refreshDrafts() {
    const prior = picker.value;
    try {
      candidates = listDrafts(localStorage, scope(), fields.length);
      picker.replaceChildren(new Option(candidates.length ? '選択してください' : '候補なし', ''));
      for (const candidate of candidates) {
        const display = new Date(candidate.data.at).toLocaleString('ja-JP');
        const excerpt = candidate.data.note.slice(0, 24);
        picker.append(new Option(display + (excerpt ? ' · ' + excerpt : '') + ' · ' + candidate.key.slice(-6), candidate.key));
      }
      if (candidates.some(candidate => candidate.key === prior)) picker.value = prior;
    } catch {
      candidates = [];
      picker.replaceChildren(new Option('保存領域を利用できません', ''));
      status('ブラウザーに下書きを保存・復元できません。入力をJSONに退避できます。');
    }
  }
  function saveDraft() {
    hasInput = true;
    try {
      persistDraft(localStorage, draftKey(), draftData());
      refreshDrafts();
      status('下書きを端末に保存しました。判定は未確定です。');
    } catch { status('下書きは未保存です。この画面を離れる前に「入力をJSONに退避」を使ってください。'); }
  }
  function restoreDraft(data) {
    const visit = draftData().launchAt;
    note.value = data.note;
    if (reading) reading.value = data.reading;
    fields.forEach((field, index) => { field.value = data.answers[index]; });
    // A cleared or different visit must not inherit old launch confirmation.
    confirm.checked = data.confirmed && visit !== '' && visit === data.launchAt;
    updateJudgment();
    saveDraft();
  }
  document.querySelector('#restore-draft').onclick = () => {
    const chosen = candidates.find(candidate => candidate.key === picker.value);
    if (!chosen) return status('復元する下書きを選んでください。');
    if (hasInput && !window.confirm('現在の入力を、選んだ下書きで置き換えますか？')) return;
    restoreDraft(chosen.data);
  };
  document.querySelector('#discard-draft').onclick = () => {
    const chosen = candidates.find(candidate => candidate.key === picker.value);
    if (!chosen || !window.confirm('選んだ下書きだけを削除しますか？判定記録は変わりません。')) return;
    try {
      localStorage.removeItem(chosen.key);
      if (localStorage.getItem(chosen.key) !== null) throw Error('削除未確認');
      refreshDrafts();
      status('選んだ下書きを削除しました。判定記録は変更していません。');
    } catch { status('下書きを削除できませんでした。'); }
  };
  document.querySelector('#export-draft').onclick = () => download('loading-museum-draft.json',
    JSON.stringify({ schema: 1, version: identity(target), attempt: number(), draft: draftData() }, null, 2), 'application/json');
  document.querySelector('#import-draft').onchange = async event => {
    const file = event.currentTarget.files[0];
    const opening = generation;
    const savedScope = scope();
    if (!file) return;
    try {
      if (file.size > 25 * 1024) throw Error('size');
      const imported = JSON.parse(await file.text());
      if (opening !== generation || savedScope !== scope()) return;
      if (imported.schema !== 1 || imported.version !== identity(target) || imported.attempt !== number()) throw Error('version');
      const draft = readDraft(JSON.stringify(imported.draft), fields.length);
      if (hasInput && !window.confirm('現在の入力を、退避ファイルの下書きで置き換えますか？')) return;
      restoreDraft({ ...draft, confirmed: false, launchAt: '' });
    } catch { if (opening === generation && savedScope === scope()) status('このファイルは同じ固定版・同じ試行の下書きとして復元できません。'); }
  };
  function updateJudgment() {
    if (!guided) { pass.disabled = !confirm.checked || !visited; return; }
    const result = grade();
    pass.disabled = result !== 'PASS';
    fail.disabled = result !== 'FAIL' || (observation && !note.value.trim());
    if (observation) {
      document.querySelector('#observation-judgment').textContent = !launched() ? 'この試行の「展示を開く」から開始してください。'
        : result === 'PASS' ? '全項目一致：PASSを記録できます。'
        : result === 'FAIL' ? '不一致：実際の表示を備考に記録してください。'
        : '判定不能：開始条件と観察を確認してください。';
      return;
    }
    document.querySelector('#pixel-judgment').textContent =
      result === 'PASS' ? '数値一致：PASSを記録できます。'
      : result === 'FAIL' ? '数値不一致：FAILを記録できます。'
      : launched() ? '判定不能：開始条件と、表示された画素数を確認してください。'
      : 'この試行の「展示を開く」から開始してください。';
  }
  function attemptView() {
    const saved = active(state, target)?.results[number()];
    confirm.checked = false;
    pass.disabled = true;
    if (pilot) {
      reading.value = '';
      confirm.disabled = !launched();
      document.querySelector('#pixel-rule').textContent = selected().name;
      document.querySelector('#pixel-expected').textContent = selected().expected.toLocaleString('ja-JP') + '個';
      updateJudgment();
    }
    note.value = saved?.note ?? '';
    if (observation) {
      for (const field of fields) field.value = 'unseen';
      confirm.disabled = !launched();
      const reference = document.querySelector('#observation-reference');
      const trial = observation.trials[Number(choose.value) - 1];
      reference.hidden = !trial;
      reference.textContent = trial ? '今回の章：' + trial : '';
      updateJudgment();
    }
    document.querySelector('#current-result').textContent = saved ? `現在の記録 ${saved.result} · ${new Date(saved.at).toLocaleString('ja-JP')}` : '現在の記録 NOT_TESTED';
    const edits = (active(state, target)?.history ?? []).filter(edit => edit.attempt === number());
    document.querySelector('#history ul').innerHTML = edits.map(edit => `<li>${escape(new Date(edit.after.at).toLocaleString('ja-JP'))} · ${escape(edit.before?.result ?? 'NOT_TESTED')} → ${escape(edit.after.result)} ${escape(edit.after.note)}</li>`).join('') || '<li>記録はありません。</li>';
  }
  function resetAttempt() {
    hasInput = false;
    status('下書きなし。判定はボタンを押すまで保存しません。');
    attemptView();
    refreshDrafts();
    if (candidates.length) status('この試行の下書きがあります。候補を選んで復元できます。');
  }
  function inputChanged() { updateJudgment(); saveDraft(); }
  choose.onchange = resetAttempt;
  confirm.onchange = inputChanged;
  if (reading) reading.oninput = inputChanged;
  for (const field of fields) field.onchange = inputChanged;
  note.oninput = inputChanged;
  if (guided) document.querySelector('#discard-reading').onclick = () => {
    try { localStorage.removeItem(draftKey()); } catch { /* optional local draft */ }
    resetAttempt();
    show('画面上の未確定入力を取り消しました。前の判定は変更していません。');
  };
  resetAttempt();
  for (const button of root.querySelectorAll('button[data-result]')) {
    button.onclick = () => {
      const result = button.dataset.result;
      if (guided ? (result !== 'UNKNOWN' && (result !== grade() || (observation && result === 'FAIL' && !note.value.trim()))) : (result === 'PASS' && (!confirm.checked || !visited))) return;
      if (!save(s => {
        const v = versionFor(s, target);
        record(v, number(), result, note.value);
        if (observation) {
          s.observations.push({ at: v.results[number()].at, item: item[0], attempt: number(), identity: identity(target),
            event: observationRevision, result, readings: readings(), initialConfirmed: confirm.checked, launchAt: launched() ?? null });
          delete v.visits[number()];
        }
        if (pilot) {
          s.observations.push({ at: v.results[number()].at, item: item[0], attempt: number(),
            identity: identity(target), event: 'owner-pixel-reading-v1', result, observed: reading.value,
            initialConfirmed: confirm.checked, launchAt: launched() ?? null, expected: selected().expected });
          delete v.visits[number()];
        }
      })) return;
      choose.options[choose.selectedIndex].textContent = `${choose.value}回目 · ${result}`;
      try { localStorage.removeItem(draftKey()); } catch { /* saved result remains authoritative */ }
      resetAttempt();
      show(`${choose.value}回目を${result === 'UNKNOWN' ? '判定不能' : result}として保存しました。`);
    };
  }
  document.querySelector('#launch').onclick = async event => {
    const button = event.currentTarget;
    const opening = generation;
    const launchedSlot = number();
    button.disabled = true;
    show('固定版を照合しています。');
    try {
      await verify(target, url);
      if (opening !== generation || (guided && launchedSlot !== number())) return;
      if (hasInput) saveDraft();
      if (!save(s => {
        const at = new Date().toISOString();
        const visits = versionFor(s, target).visits;
        if (guided) for (const n of slots) delete visits[slot(item[0], n)];
        visits[guided ? launchedSlot : item[0]] = at;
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
  } catch { storageUnavailable = true; raw = null; }
  try {
    state = readState(raw);
    if (raw === null && !storageUnavailable) save(() => {});
  } catch (error) { problem = error; }
  render();
  if (storageUnavailable) show('保存領域を使えないため、記録を確定できません。試行で入力をJSONへ退避できます。');
  window.addEventListener('hashchange', () => { show(''); render(); document.querySelector('main').focus(); });
  window.addEventListener('storage', event => {
    if (!problem && event.key === key && event.newValue !== raw) show('別のタブで記録が更新されました。入力を退避してから再読み込みしてください。');
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && !problem && !storageUnavailable) {
      try {
        const served = localStorage.getItem(key);
        if (served !== raw && root.querySelector('#note')) {
          show('別のタブで記録が更新されました。入力を退避してから再読み込みしてください。');
          return;
        }
        if (served === raw) return;
        raw = served;
        state = readState(raw);
      }
      catch (error) { problem = error; }
      render();
    }
  });
} catch (error) {
  show('試験台帳を読み込めませんでした。 ' + error.message);
  root.textContent = '';
}

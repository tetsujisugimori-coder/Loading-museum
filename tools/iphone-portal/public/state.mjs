export const verdicts = ['PASS', 'FAIL', 'UNKNOWN'];
const sha = /^[a-f0-9]{40}$/;
const digest = /^[a-f0-9]{64}$/;
export const mathRepository = 'tetsujisugimori-coder/Math-Art-Lab';
export const identity = target => [target.repository, target.pr, target.head, target.tree, target.manifestHash].filter(value => value !== undefined).join(':');
export const mountPrefix = target => `fixed/${target.id}-${target.head}/${target.repository === mathRepository ? 'Math-Art-Lab' : 'Loading-museum'}`;
export const slot = (item, rep) => `${item}:${rep}`;
export const active = (state, target) => state.sessions[state.current].versions[identity(target)];
export const casesFor = (manifest, target) => [...target.cases, ...manifest.common];

export function validateManifest(manifest) {
  if (manifest.schema !== 1 || !Array.isArray(manifest.common) || !manifest.targets?.length) throw Error('試験台帳の形式が不正です。');
  const ids = new Set();
  for (const t of manifest.targets) {
    if (ids.has(t.id) || !/^[a-z][a-z0-9-]*$/.test(t.id) || !Number.isInteger(t.pr)
      || !sha.test(t.head) || !sha.test(t.tree) || !digest.test(t.manifestHash)
      || (t.repository !== undefined && t.repository !== mathRepository)
      || t.prefix !== mountPrefix(t)) throw Error('試験版の識別情報が一致しません。');
    ids.add(t.id);
    const itemIds = new Set();
    for (const item of casesFor(manifest, t)) {
      if (!/^[A-Z][A-Z0-9]+$/.test(item[0]) || itemIds.has(item[0]) || item.slice(1, 5).some(value => typeof value !== 'string') ||
          (item[5] !== undefined && item[5] !== null && (!Number.isInteger(item[5]) || item[5] < 1 || item[5] > 100))) throw Error('試験項目を識別できません。');
      itemIds.add(item[0]);
    }
    for (const entry of [t.entry, ...t.cases.map(item => item[7]).filter(Boolean)]) {
      if (!/^[\w/-]+\.html(?:#[^\s]*)?$/.test(entry) || !digest.test(t.entries?.[entry.split('#')[0]])) throw Error('展示への経路が不正です。');
    }
  }
  return manifest;
}

export function blankSession() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(12));
  return { id: Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(''), createdAt: new Date().toISOString(), owner: { device: '', ios: '' }, versions: {}, last: '', observations: [] };
}

export function readState(raw) {
  if (raw === null) {
    const session = blankSession();
    return { schema: 1, current: session.id, sessions: { [session.id]: session } };
  }
  const state = JSON.parse(raw);
  if (state?.schema !== 1 || !state.sessions?.[state.current]) throw Error('保存形式が不正です。');
  for (const [id, session] of Object.entries(state.sessions)) {
    if (!/^[a-f0-9]{24}$/.test(id) || id !== session.id || typeof session.last !== 'string' || !session.versions ||
        !Array.isArray(session.observations) || ['device', 'ios'].some(key => typeof session.owner?.[key] !== 'string')) throw Error('セッションが破損しています。');
    for (const [key, version] of Object.entries(session.versions)) {
      if (identity(version.target) !== key || !Array.isArray(version.history) || !version.results || !version.visits) throw Error('試験版の記録が破損しています。');
      for (const [attempt, item] of Object.entries(version.results)) {
        if (!/^[A-Z][A-Z0-9]+:[1-9]\d*$/.test(attempt) || !verdicts.includes(item.result) || typeof item.note !== 'string' || !Number.isFinite(Date.parse(item.at))) throw Error('結果の記録が破損しています。');
        const lastEdit = version.history.findLast(edit => edit.attempt === attempt);
        if (JSON.stringify(lastEdit?.after) !== JSON.stringify(item)) throw Error('結果と変更履歴が一致しません。');
      }
    }
  }
  return state;
}

export function versionFor(session, target) {
  return session.versions[identity(target)] ??= {
    target: { id: target.id, repository: target.repository, pr: target.pr, head: target.head, tree: target.tree, manifestHash: target.manifestHash },
    visits: {}, results: {}, history: []
  };
}

export function record(version, attempt, result, note) {
  if (!verdicts.includes(result)) throw Error('判定が不正です。');
  const before = version.results[attempt] ?? null;
  const after = { result, note, at: new Date().toISOString() };
  version.history.push({ attempt, before, after });
  version.results[attempt] = after;
}

export function rowsFor(state, manifest, targets = manifest.targets) {
  const session = state.sessions[state.current];
  return targets.flatMap(target => casesFor(manifest, target).flatMap(item =>
    Array.from({ length: item[5] ?? 1 }, (_, index) => {
      const repetition = index + 1;
      const saved = active(state, target)?.results[slot(item[0], repetition)];
      return {
        repository: target.repository ?? 'tetsujisugimori-coder/Loading-museum', pr: target.pr, head: target.head, tree: target.tree, manifestHash: target.manifestHash, item: item[0],
        repetition, sessionId: session.id, at: saved?.at ?? null, result: saved?.result ?? 'NOT_TESTED', note: saved?.note ?? ''
      };
    })));
}

export function summary(rows) {
  const counts = { PASS: 0, FAIL: 0, NOT_TESTED: 0, UNKNOWN: 0 };
  for (const row of rows) counts[row.result]++;
  const result = ['FAIL', 'UNKNOWN', 'NOT_TESTED'].find(status => counts[status]) ?? (rows.length ? 'PASS' : 'NOT_TESTED');
  return { ...counts, result, done: rows.length - counts.NOT_TESTED, total: rows.length };
}

export function csv(rows) {
  const columns = ['pr', 'head', 'tree', 'manifestHash', 'item', 'repetition', 'sessionId', 'at', 'result', 'note', 'repository'];
  const cell = value => {
    const text = String(value ?? '');
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return '\uFEFF' + [columns, ...rows.map(row => columns.map(key => row[key]))].map(row => row.map(cell).join(',')).join('\r\n');
}

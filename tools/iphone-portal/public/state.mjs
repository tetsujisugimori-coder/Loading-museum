export const verdicts = ['PASS', 'FAIL', 'UNKNOWN'];
const sha = /^[a-f0-9]{40}$/;
const digest = /^[a-f0-9]{64}$/;
const sessionId = /^[a-f0-9]{24}$/;
const trialId = /^[A-Z][A-Z0-9]+:[1-9]\d*$/;
const visitId = /^[A-Z][A-Z0-9]+(?::[1-9]\d*)?$/;
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const timestamp = value => typeof value === 'string' && Number.isFinite(Date.parse(value));
const savedResult = value => object(value) && verdicts.includes(value.result) &&
  typeof value.note === 'string' && value.note.length <= 4000 && timestamp(value.at);
export const mathRepository = 'tetsujisugimori-coder/Math-Art-Lab';
export const identity = target => [target.repository, target.pr, target.head, target.tree, target.manifestHash, target.contractVersion].filter(value => value !== undefined).join(':');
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
      || (t.contractVersion !== undefined && !/^[a-z0-9-]{1,64}$/.test(t.contractVersion))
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
  if (state?.schema !== 1 || !object(state.sessions) || !sessionId.test(state.current)
      || !Object.hasOwn(state.sessions, state.current)) throw Error('保存形式が不正です。');
  for (const [id, session] of Object.entries(state.sessions)) {
    if (!object(session) || !sessionId.test(id) || id !== session.id || !timestamp(session.createdAt)
      || typeof session.last !== 'string' || !object(session.versions)
      || !Array.isArray(session.observations) || ['device', 'ios'].some(key => typeof session.owner?.[key] !== 'string' || session.owner[key].length > 100)) throw Error('セッションが破損しています。');
    for (const [key, version] of Object.entries(session.versions)) {
      const target = version?.target;
      if (!object(target) || !/^[a-z][a-z0-9-]*$/.test(target.id) || !Number.isInteger(target.pr)
        || (target.repository !== undefined && target.repository !== mathRepository)
        || !sha.test(target.head) || !sha.test(target.tree) || !digest.test(target.manifestHash)
        || (target.contractVersion !== undefined && !/^[a-z0-9-]{1,64}$/.test(target.contractVersion))
        || identity(target) !== key || !Array.isArray(version.history) || !object(version.results) || !object(version.visits)) throw Error('試験版の記録が破損しています。');
      const last = new Map();
      for (const edit of version.history) {
        if (!trialId.test(edit?.attempt) || !savedResult(edit?.after)
          || JSON.stringify(edit.before) !== JSON.stringify(last.get(edit.attempt) ?? null)) throw Error('変更履歴が破損しています。');
        last.set(edit.attempt, edit.after);
      }
      if (last.size !== Object.keys(version.results).length) throw Error('結果と変更履歴が一致しません。');
      for (const [attempt, item] of Object.entries(version.results)) {
        if (!trialId.test(attempt) || !savedResult(item) || JSON.stringify(last.get(attempt)) !== JSON.stringify(item)) throw Error('結果と変更履歴が一致しません。');
      }
      for (const [visit, at] of Object.entries(version.visits)) {
        if (!visitId.test(visit) || !timestamp(at)) throw Error('展示を開いた記録が破損しています。');
      }
    }
  }
  return state;
}

export function versionFor(session, target) {
  return session.versions[identity(target)] ??= {
    target: { id: target.id, repository: target.repository, pr: target.pr, head: target.head, tree: target.tree, manifestHash: target.manifestHash, contractVersion: target.contractVersion },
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
        repository: target.repository ?? 'tetsujisugimori-coder/Loading-museum', pr: target.pr, head: target.head, tree: target.tree, manifestHash: target.manifestHash, contractVersion: target.contractVersion ?? null, item: item[0],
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
  const columns = ['pr', 'head', 'tree', 'manifestHash', 'item', 'repetition', 'sessionId', 'at', 'result', 'note', 'repository', 'contractVersion'];
  const cell = value => {
    const text = String(value ?? '');
    const safe = /^[\s]*[=+@-]|^[\t\r\n]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return '\uFEFF' + [columns, ...rows.map(row => columns.map(key => row[key]))].map(row => row.map(cell).join(',')).join('\r\n');
}

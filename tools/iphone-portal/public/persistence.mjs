import { blankSession, identity, readState } from './state.mjs';

export const draftPrefix = 'loading-museum-iphone-draft-v1:';
const draftFields = ':';
export const draftScope = (session, target, attempt) => [session, identity(target), attempt].map(encodeURIComponent).join(draftFields) + draftFields;
const validAnswer = answer => ['unseen', 'match', 'mismatch'].includes(answer);

export function readDraft(raw, count) {
  const data = JSON.parse(raw);
  if (data?.schema !== 1 || typeof data.note !== 'string' || data.note.length > 4000
    || typeof data.reading !== 'string' || data.reading.length > 6 || typeof data.confirmed !== 'boolean'
    || typeof data.launchAt !== 'string' || !Array.isArray(data.answers) || data.answers.length !== count
    || !data.answers.every(validAnswer) || typeof data.at !== 'string' || !Number.isFinite(Date.parse(data.at))) {
    throw Error('下書きの形式が合いません。');
  }
  return data;
}

export function listDrafts(storage, scope, count) {
  const prefix = draftPrefix + scope;
  const drafts = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(prefix) || !/^[a-f0-9]{24}$/.test(key.slice(prefix.length))) continue;
    try { drafts.push({ key, data: readDraft(storage.getItem(key), count) }); } catch { /* broken/unrelated drafts are never applied */ }
  }
  return drafts.sort((a, b) => b.data.at.localeCompare(a.data.at));
}

export function persistDraft(storage, key, data) {
  const value = JSON.stringify(data);
  storage.setItem(key, value);
  if (storage.getItem(key) !== value) throw Error('下書きを読み戻せません。');
}

export function importedSession(text) {
  if (typeof text !== 'string' || text.length > 5 * 1024 * 1024) throw Error('JSONが大きすぎます。');
  const report = JSON.parse(text);
  const verified = readState(JSON.stringify({ schema: report?.schema, current: report?.sessionId, sessions: report?.sessions }));
  const picked = verified.sessions[verified.current];
  if (!Number.isFinite(Date.parse(picked.createdAt))) throw Error('セッション日時が不正です。');
  const copy = structuredClone(picked);
  copy.id = blankSession().id;
  // A restored result is evidence from the original session; a visit cannot grant a new PASS.
  for (const version of Object.values(copy.versions)) version.visits = {};
  return copy;
}

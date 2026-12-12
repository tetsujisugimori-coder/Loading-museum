import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { active, blankSession, identity, readState, record, rowsFor, versionFor } from '../public/state.mjs';
import { draftPrefix, draftScope, importedSession, listDrafts, persistDraft, readDraft } from '../public/persistence.mjs';
const catalog = JSON.parse(await readFile(new URL('../catalog.json', import.meta.url)));
const manifest = { ...catalog, targets: catalog.targets.map(t => ({ ...t, manifestHash: 'a'.repeat(64) })) };
const target = manifest.targets[0];
const mkDraft = note => ({ schema: 1, at: '2026-12-10T00:00:00.000Z', note, reading: '', answers: ['unseen'], confirmed: false, launchAt: '' });
const store = () => {
  const records = new Map();
  return { get length() { return records.size; }, key: index => [...records.keys()][index],
    getItem: key => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) };
};
const makeBackup = () => {
  const state = readState(null);
  const session = state.sessions[state.current];
  const version = versionFor(session, target);
  version.visits['A01'] = session.createdAt;
  record(version, 'A01:1', 'FAIL', 'original');
  record(version, 'A01:1', 'PASS', 'corrected');
  return { schema: 1, sessionId: state.current, sessions: state.sessions, rows: [{ result: 'FAIL' }] };
};
test('separate tab candidates are scoped by session, fixed version, and trial', () => {
  const storage = store();
  const session = blankSession().id;
  const scope = draftScope(session, target, 'A01:1');
  const write = (scope, ending, note) => persistDraft(storage, draftPrefix + scope + ending.repeat(24), mkDraft(note));
  write(scope, 'a', 'first');
  write(scope, 'b', 'second');
  write(draftScope(session, target, 'A01:2'), 'a', 'other trial');
  write(draftScope(session, { ...target, tree: 'f'.repeat(40) }, 'A01:1'), 'a', 'other fixed version');
  write(draftScope(blankSession().id, target, 'A01:1'), 'a', 'other session');
  assert.deepEqual(listDrafts(storage, scope, 1).map(d => d.data.note).sort(), ['first', 'second']);
});
test('storage quota and wrong readback are both rejected', () => {
  assert.throws(() => persistDraft({ setItem() { throw new DOMException('full', 'QuotaExceededError'); } }, 'key', mkDraft('a')));
  assert.throws(() => persistDraft({ setItem() {}, getItem: () => null }, 'key', mkDraft('a')), /読み戻せません/);
});
test('broken draft is ignored rather than recovered as a PASS', () => {
  const storage = store(), scope = draftScope(blankSession().id, target, 'A01:1');
  storage.setItem(draftPrefix + scope + 'f'.repeat(24), '{"schema":1,"confirmed":true}');
  assert.deepEqual(listDrafts(storage, scope, 1), []);
  assert.throws(() => readDraft(JSON.stringify(mkDraft('a')), 2));
});
test('legacy v1 restores fixed results into a new session, never restores a visit', () => {
  const backup = makeBackup();
  const restored = importedSession(JSON.stringify(backup));
  assert.notEqual(restored.id, backup.sessionId);
  const version = restored.versions[identity(target)];
  assert.equal(version.results['A01:1'].result, 'PASS');
  assert.deepEqual(version.visits, {});
  assert.equal(version.history.length, 2);
  assert.ok(backup.sessions[backup.sessionId].versions[identity(target)].visits.A01);
});
test('same ID with a different tree does not receive the imported result', () => {
  const restored = importedSession(JSON.stringify(makeBackup()));
  const state = { schema: 1, current: restored.id, sessions: { [restored.id]: restored } };
  const revised = { ...target, tree: 'f'.repeat(40) };
  assert.equal(active(state, revised), undefined);
  assert.equal(rowsFor(state, { ...manifest, targets: [revised] })[0].result, 'NOT_TESTED');
});
test('refuse broken JSON, unsupported schema and mismatched history', () => {
  const backup = makeBackup();
  assert.throws(() => importedSession('{'));
  assert.throws(() => importedSession(JSON.stringify({ ...backup, schema: 999 })));
  backup.sessions[backup.sessionId].versions[identity(target)].history[0].before = { result: 'PASS' };
  assert.throws(() => importedSession(JSON.stringify(backup)));
});

test('a changed contract cannot inherit a prior verdict and survives JSON restore', () => {
  const revised = manifest.targets.find(t => t.id === 'mac-fixed');
  const state = readState(null), session = state.sessions[state.current];
  const version = versionFor(session, revised);
  record(version, 'MF01:1', 'PASS', 'old contract');
  const changed = { ...revised, contractVersion: 'mac-fixed-v1' };
  assert.equal(active(state, changed), undefined);
  assert.equal(rowsFor(state, { ...manifest, targets: [changed] })[0].result, 'NOT_TESTED');
  const restored = readState(JSON.stringify(state));
  assert.equal(active(restored, revised).results['MF01:1'].result, 'PASS');
  assert.equal(active(restored, changed), undefined);
});

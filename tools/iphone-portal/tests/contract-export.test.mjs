import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readState, record, versionFor, rowsFor, csv } from '../public/state.mjs';
import { report } from '../public/report.mjs';
const catalog = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url)));

test('exports distinguish contracts even with the same HEAD, tree and file manifest', () => {
  const v1 = { ...catalog.targets.find(t => t.id === 'mac-fixed'), contractVersion: 'mac-fixed-v1', manifestHash: 'a'.repeat(64) };
  const v2 = { ...v1, contractVersion: 'mac-fixed-v2', title: 'second contract' };
  const manifest = { ...catalog, targets: [v1, v2] };
  const state = readState(null), session = state.sessions[state.current];
  record(versionFor(session, v1), 'MF01:1', 'PASS', 'first only');
  record(versionFor(session, v2), 'MF01:1', 'FAIL', 'second only');
  const rows = rowsFor(state, manifest);
  assert.equal(rows[0].contractVersion, 'mac-fixed-v1');
  assert.equal(rows.find(r => r.contractVersion === 'mac-fixed-v2').result, 'FAIL');
  const output = csv(rows);
  assert.match(output, /"contractVersion"/);
  assert.match(output, /"first only"[^\r\n]*"mac-fixed-v1"/);
  assert.match(output, /"second only"[^\r\n]*"mac-fixed-v2"/);
  const text = report(rows, manifest, session.owner, state.current, 'test');
  const [first, second] = text.split('second contract');
  assert.match(first, /試験契約 mac-fixed-v1/);
  assert.match(first, /first only/);
  assert.doesNotMatch(first, /second only/);
  assert.match(second, /試験契約 mac-fixed-v2/);
  assert.match(second, /second only/);
  assert.doesNotMatch(second, /first only/);
});

test('old contracts remain explicitly unversioned in reports and empty in CSV', () => {
  const old = { ...catalog.targets.find(t => t.id === 'mac'), manifestHash: 'b'.repeat(64) };
  const manifest = { ...catalog, targets: [old] }, state = readState(null);
  const rows = rowsFor(state, manifest), session = state.sessions[state.current];
  assert.equal(rows[0].contractVersion, null);
  assert.match(report(rows, manifest, session.owner, state.current, 'test'), /試験契約 未指定（旧契約）/);
  assert.match(csv(rows), /"contractVersion"/);
});

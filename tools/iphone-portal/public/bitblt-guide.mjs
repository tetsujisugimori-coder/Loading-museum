// Read-only A03 grading. The portal keeps all old sessions and result records unchanged.
export const a03Head = '7ce881c5e129a50b94df08c6ec35e229cb23122a';
export const a03Tree = '128f3ddb95b61a4408951b0993ed2e6c3057bc29';
export const a03Rules = Object.freeze([
  Object.freeze({ name: 'Replace（置き換え）', expected: 1895 }),
  Object.freeze({ name: 'Paint（OR）', expected: 1224 }),
  Object.freeze({ name: 'Invert（XOR）', expected: 1318 })
]);

export function a03Grade({ expected, visit, initial, observation }) {
  if (!visit || !initial || !a03Rules.some(rule => rule.expected === expected)) return 'UNKNOWN';
  const normalized = observation.trim();
  if (!/^(?:0|[1-9][0-9]{0,4}|[1-9][0-9]?,[0-9]{3})$/.test(normalized)) return 'UNKNOWN';
  const count = Number(normalized.replace(',', ''));
  if (count > 157 * 88) return 'UNKNOWN';
  return count === expected ? 'PASS' : 'FAIL';
}

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { a03Grade, a03Rules } from '../public/bitblt-guide.mjs';
import { makeScene, screen, initialSource, initialTarget } from '../../../docs/historical-motion-collections/phase2/alto-bitblt/scene.mjs';

// Independent truth table on an untouched bitmap. In particular, read both
// bits before any output is written, even when source and destination overlap.
test('A03 references agree with original bitmap and a truth-table oracle', () => {
  const frame = makeScene().frame;
  const rules = [[0,0,1,1], [0,1,1,1], [0,1,1,0]];
  const changed = rules.map(table => {
    let count = 0;
    for (let j = 0; j < initialSource.height; j++) for (let i = 0; i < initialSource.width; i++) {
      const s = frame.pixels[(initialSource.y+j)*screen.width + initialSource.x+i];
      const d = frame.pixels[(initialTarget.y+j)*screen.width + initialTarget.x+i];
      if (table[s*2+d] !== d) count++;
    }
    return count;
  });
  assert.deepEqual(changed, [1895,1224,1318]);
  assert.deepEqual(a03Rules.map(x => x.expected), changed);
});

for (const [label, expected, visit, initial, observation, outcome] of [
  ['Replace',1895,true,true,'1,895','PASS'],['OR',1224,true,true,'1224','PASS'],
  ['XOR',1318,true,true,'1318','PASS'],['fetched other trial',1895,false,true,'1895','UNKNOWN'],
  ['missing reset confirmation',1895,true,false,'1895','UNKNOWN'],
  ['other rule is not correct',1895,true,true,'1,224','FAIL'],['adjacent value',1318,true,true,'1317','FAIL'],
  ['no reading',1895,true,true,'','UNKNOWN'],['malformed',1895,true,true,'1,89,5','UNKNOWN'],
  ['exceeds rectangle',1895,true,true,'99,999','UNKNOWN']
]) test(label, () => assert.equal(a03Grade({expected,visit,initial,observation}), outcome));

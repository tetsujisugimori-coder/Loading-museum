import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { observationCard, observationGrade } from '../public/observation-guide.mjs';
const manifest = JSON.parse(readFileSync(new URL('../catalog.json', import.meta.url)));
const examples = {bbs:'B01',apple:'P01',mac:'M03','mac-fixed':'MF01','math-022':'M0222','math-023':'M0231'};
for (const t of manifest.targets.filter(x => x.id !== 'alto')) {
  test(t.id + ': exact held version and known wrong-version fail-closed', () => {
    const id = examples[t.id];
    const card = observationCard(t,id);
    assert.equal(card.checks.length,2);
    assert.equal(observationCard({...t, tree:'f'.repeat(40)}, id),null);
    assert.equal(observationCard(t,'C01'),null);
  });
}
const input = { checks: ['first','second'], visit:'age', initial:true, answers:['match','match'] };
test('strong positive; both independent observations required',()=>assert.equal(observationGrade(input),'PASS'));
test('missing visit and start prerequisite cannot pass',()=>{
  assert.equal(observationGrade({...input,visit:null}),'UNKNOWN');
  assert.equal(observationGrade({...input,initial:false}),'UNKNOWN');
});
test('partial or malformed reading cannot pass',()=>{
  for (const answers of [['match','unseen'], ['match'], ['match','match','match'], ['match','unexpected']]) assert.equal(observationGrade({...input,answers}),'UNKNOWN');
});
test('one concrete adverse observation is FAIL even if another is unavailable',()=>{
  assert.equal(observationGrade({...input,answers:['mismatch','unseen']}),'FAIL');
});
test('one mismatch never gets masked by another match',()=>{
  assert.equal(observationGrade({...input,answers:['match','mismatch']}),'FAIL');
});
test('existing 6 target / 58 item / 87 trial contract unchanged',()=>{
  const sets = manifest.targets.filter(t=>t.id!=='mac-fixed').map(t=>[...t.cases,...manifest.common]);
  assert.deepEqual([sets.length,sets.flat().length,sets.flat().reduce((n,i)=>n+(i[5]??1),0)],[6,58,87]);
  assert.equal(observationCard(manifest.targets.find(x=>x.id==='apple'),'P01').trials.length,6);
});

test('revised Macintosh remains separate from the prior version',()=>{
 const old=manifest.targets.find(t=>t.id==='mac'), revised=manifest.targets.find(t=>t.id==='mac-fixed');
 assert.notEqual(old.head,revised.head); assert.notEqual(old.tree,revised.tree);
 assert.equal(observationCard(old,'MF01'),null); assert.equal(observationCard(revised,'M03'),null);
 assert.equal(revised.cases[0][0],'MF01');
 const standardCases = revised.cases.filter(([id]) => id.startsWith('MFR'));
 assert.deepEqual(standardCases.map(([id, ...item]) => ['M' + id.slice(3), ...item]), old.cases);
 assert.equal(observationCard(revised,'MFR03').checks.length,2);
 assert.equal(observationCard(old,'MFR03'),null);
});

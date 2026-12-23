import test from 'node:test';
import assert from 'node:assert/strict';
import {works} from '../components/catalog.mjs';
import {KEY,slots,presets,defaults,normalize,readAssignments,writeAssignments,optionGroups} from '../components/application-demo-store.mjs';
const known=new Set(works.map(w=>w.key));
test('five slots, three presets, each preset uses known works',()=>{
 assert.equal(slots.length,5);assert.equal(Object.keys(presets).length,3);
 for(const p of Object.values(presets)){assert.deepEqual(Object.keys(p),slots.map(s=>s.id));assert(Object.values(p).every(k=>known.has(k)))}
});
test('each slot offers all 32 works without duplicate options; saved favorites appear first',()=>{
 for(const s of slots){
  const gs=optionGroups(s,['morph','caustics','bad','morph']);
  assert.deepEqual(gs[0].works.map(w=>w.key),['morph','caustics']);
  assert.deepEqual(new Set(gs.flatMap(g=>g.works.map(w=>w.key))),known);assert.equal(gs.flatMap(g=>g.works).length,32);
  assert(gs.find(g=>g.label==='おすすめ').works.every(w=>w.use_categories.includes(s.category)));
 }
});
test('normalization rejects unknown version, unknown work falls back, each slot independent',()=>{
 assert.throws(()=>normalize({version:2}));const r=normalize({version:1,assignments:{loading:'flipdot',sync:'bad',background:'slice'},reduceMotion:true});
 assert.equal(r.assignments.loading,'flipdot');assert.equal(r.assignments.sync,defaults().assignments.sync);assert.equal(r.assignments.background,'slice');assert.equal(r.reduceMotion,true);
 const a=defaults(),b=defaults();a.assignments.loading='beam';assert.equal(b.assignments.loading,'liquid');
});
test('explicit save and restore, conflict refusal, corrupt and unavailable storage',()=>{
 let raw=null;const storage={getItem(k){assert.equal(k,KEY);return raw},setItem(k,v){assert.equal(k,KEY);raw=v}};
 assert.equal(readAssignments(storage).status,'empty');const a=defaults();a.assignments.success='splitflap';a.reduceMotion=true;
 const r=writeAssignments(storage,a,null);assert.equal(r.status,'saved');assert.deepEqual(readAssignments(storage).value,a);
 assert.equal(writeAssignments(storage,defaults(),null).status,'conflict');assert.deepEqual(readAssignments(storage).value,a);
 raw='bad';assert.equal(readAssignments(storage).status,'unreadable');assert.equal(writeAssignments(storage,a,r.raw).status,'conflict');
 assert.equal(writeAssignments({getItem(){throw Error('blocked')}},a,null).status,'unavailable');
});

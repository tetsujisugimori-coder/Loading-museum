const {test}=require('node:test'),a=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const source=readFileSync(require.resolve('./state.js'),'utf8');
const load=new Function('setTimeout', 'clearTimeout', 'module', source+'; return module.exports;');
const {create}=load(setTimeout,clearTimeout,{});
function fixture(){const queue=[];const m=create(()=>{},{after:(cb,ms)=>(queue.push({cb,ms}),queue.length-1),cancel:()=>{}});return {m,queue,fire:n=>queue[n].cb()}}
test('open two folders then commit; opening does not move item',()=>{const {m,fire}=fixture();m.start();m.hover('studio');fire(0);m.hover('drafts');fire(1);a.deepEqual(m.snap().path,['root','studio','drafts']);a.equal(m.snap().dest,null);m.finish('drafts');a.deepEqual(m.snap().dest,['root','studio','drafts'])})
test('late callback after leaving does not open old item',()=>{const {m,fire}=fixture();m.start();m.hover('archive');m.hover(null);fire(0);a.deepEqual(m.snap().path,['root']);a.equal(m.snap().phase,'carrying')})
test('late callback after cancel and start cannot open in another session',()=>{const {m,fire}=fixture();m.start();m.hover('archive');m.stop();m.start();m.hover('archive');fire(0);a.deepEqual(m.snap().path,['root']);fire(1);a.deepEqual(m.snap().path,['root','archive'])})
test('overlapping callbacks only open newest valid target',()=>{const {m,fire}=fixture();m.start();m.hover('studio');m.hover('reference');fire(0);a.deepEqual(m.snap().path,['root']);fire(1);a.deepEqual(m.snap().path,['root','reference'])})
test('back invalidates pending descendant; invalid destination cancels',()=>{const {m,fire}=fixture();m.start();m.open('studio');m.hover('drafts');m.back();fire(0);m.finish('drafts');a.deepEqual(m.snap().path,['root']);a.equal(m.snap().phase,'cancelled')})
test('changed delay cancels current wait; new wait uses chosen delay',()=>{const {m,queue,fire}=fixture();m.start();m.hover('studio');m.setDelay(300);fire(0);m.hover('studio');a.equal(queue[1].ms,300);a.deepEqual(m.snap().path,['root'])})
test('release on nearest folder before timeout commits once',()=>{const {m,fire}=fixture();m.start();m.hover('archive');m.finish('archive');fire(0);a.equal(m.snap().phase,'committed');a.deepEqual(m.snap().dest,['root','archive'])})

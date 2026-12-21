// Native Canvas 2D smoke test. Requires @napi-rs/canvas provided by the host
// (or set AW_CANVAS_MODULE to an absolute module path); no dependencies in runtime.
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {catalog,createComponent,WIDTH,HEIGHT} from '../components/index.mjs';
const require=createRequire(import.meta.url);
const {createCanvas}=require(process.env.AW_CANVAS_MODULE||'@napi-rs/canvas');
const registry=JSON.parse(readFileSync(new URL('../registry.json',import.meta.url)));
const manifest=JSON.parse(readFileSync(new URL('../source-manifest.json',import.meta.url)));
const counters={works:0,images:0,source:0,modes:0,layers:0,isolation:0};
assert.equal(registry.records.length,50);assert.equal(catalog.length,32);assert.deepEqual(catalog,registry.works);
assert.equal(new Set(catalog.map(w=>w.key)).size,32);
assert.equal(new Set(catalog.map(w=>w.record_id)).size,31);
assert.deepEqual(Object.fromEntries(['制作済み','未着手','既存展示'].map(k=>[k,registry.records.filter(r=>r.production===k).length])),{'制作済み':31,'未着手':16,'既存展示':3});
for(const r of registry.records){
 assert.equal(r.works.length>0,r.production==='制作済み');
 assert(r.images.length>0);for(const im of r.images){assert(existsSync(new URL('../'+im.path,import.meta.url)));counters.images++}
 for(const key of r.works)assert.equal(catalog.find(w=>w.key===key)?.record_id,r.id);
}
assert.equal(catalog.find(w=>w.key==='dissolve').variant_of,'morph');
for(const [p,sha] of Object.entries(manifest.source_files)){
 let bytes=readFileSync(new URL('../site/'+p,import.meta.url));if(p==='index.html'){
  let s=bytes.toString();for(const [ref,mime] of Object.entries(manifest.normalized_embedded_images))s=s.split(ref).join('data:'+mime+';base64,'+readFileSync(new URL('../site/'+ref,import.meta.url)).toString('base64'));bytes=Buffer.from(s)
 }
 assert.equal(createHash('sha256').update(bytes).digest('hex'),sha,p);counters.source++;
}
const factory=(w,h)=>{const c=createCanvas(w,h);c.addEventListener=()=>{};return c};
function pixels(ctx){return Buffer.from(ctx.getImageData(0,0,WIDTH,HEIGHT).data)}
for(const w of catalog){
 const can=factory(WIDTH,HEIGHT),ctx=can.getContext('2d'),a=createComponent(w.key,{createCanvas:factory});
 assert.equal(a.inspect().param,w.default_param);a.draw(ctx,0);const initial=pixels(ctx);assert(initial.some(x=>x!==0),'blank '+w.key);
 a.setParam(0);a.draw(ctx,.04);a.setParam(1);a.step(ctx);a.action();a.draw(ctx,.1);
 a.pointer(240,130);if(a.startDrag(120,100)){a.drag(180,100);assert(a.endDrag(true,false))}
 for(const m of w.modes){a.setMode(m.value);a.draw(ctx,.04);assert.equal(a.inspect().mode,m.value);counters.modes++}
 if(w.extra){a.setExtra(.9);assert.equal(a.inspect().extra,.9)}
 a.reset();assert.equal(a.inspect().param,w.default_param);assert.equal(a.inspect().mode,w.default_mode);a.draw(ctx,0);
 const second=createComponent(w.key,{createCanvas:factory});
 a.setParam(.01);a.action();a.step(ctx);assert.equal(second.inspect().param,w.default_param);assert.equal(second.inspect().mode,w.default_mode);second.dispose();counters.isolation++;
 a.dispose();assert.throws(()=>a.draw(ctx),/disposed/);counters.works++;
}
const cut=createComponent('slice',{createCanvas:factory}),ctx=factory(WIDTH,HEIGHT).getContext('2d');
for(const [mode,n] of [[1,12],[2,17],[3,13]]){cut.setMode(mode);cut.setParam(0);for(let i=1;i<=n;i++){assert.equal(cut.inspect().layer,i);cut.step(ctx);counters.layers++}assert.equal(cut.inspect().layer,1)}
cut.dispose();
assert.throws(()=>createComponent('unknown'),/Unknown/);
console.log(JSON.stringify(counters,null,2));

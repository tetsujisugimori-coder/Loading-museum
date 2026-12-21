import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {works,useCategories} from '../components/catalog.mjs';
import {STORAGE_KEY,defaultsFor,normalizeWork,freshSettings,normalizeSettings,selectWorks,readSettings,writeSettings} from '../components/settings-store.mjs';
const root=new URL('../',import.meta.url), registry=JSON.parse(readFileSync(new URL('registry.json',root)));
const fake=()=>{let raw=null;return {getItem:key=>{assert.equal(key,STORAGE_KEY);return raw},setItem:(key,value)=>{assert.equal(key,STORAGE_KEY);raw=value}}};
test('32 named works, AW-002 remains distinct, 50 records and classification consistent',()=>{
 assert.equal(works.length,32);assert.equal(registry.records.length,50);assert.deepEqual(works,registry.works);assert.deepEqual(useCategories,registry.use_category_definitions);
 assert.equal(new Set(works.map(w=>w.name)).size,32);assert(works.every(w=>typeof w.name==='string'&&w.name.trim().length>0));
 const a=works.find(w=>w.key==='morph'),b=works.find(w=>w.key==='dissolve');assert.equal(a.record_id,b.record_id);assert.notEqual(a.name,b.name);assert.equal(b.variant_of,a.key);
 const ids=new Set(useCategories.map(c=>c.id));assert.equal(ids.size,7);
 for(const w of works){assert(w.use_categories.length>0);assert(w.use_categories.every(c=>ids.has(c)));assert.equal(new Set(w.use_categories).size,w.use_categories.length)}
});
test('local record links and gallery paths resolve from registry root',()=>{
 const links=[...registry.records.flatMap(r=>r.links.map(l=>l.url)),...works.map(w=>w.gallery)].filter(s=>!/^https:\/\//.test(s));
 assert.equal(links.length,64);
 for(const link of links){assert.match(link,/^site\/(?:previous|index)\.html#[\w-]+$/);const [path,id]=link.split('#');const url=new URL(path,root);assert(existsSync(url),path);const html=readFileSync(url,'utf8');assert(new RegExp('id=["\']'+id+'["\']').test(html),link)}
 const html=readFileSync(new URL('site/previous.html',root),'utf8');
 for(const w of works.filter(w=>w.family==='legacy')){const id=w.gallery.split('#')[1],pos=html.search(new RegExp('id=["\']'+id+'["\']'));assert(pos>=0);const heading=html.slice(pos).match(/<h2[^>]*>([^<]*)<\/h2>/);assert(heading?.[1].includes(w.name),w.key)}
});
test('all categories cover only tagged works, and favorite filter intersects',()=>{
 assert.equal(selectWorks().length,32);
 for(const c of useCategories){const result=selectWorks(c.id);assert(result.length>0);assert.deepEqual(result.map(w=>w.key),works.filter(w=>w.use_categories.includes(c.id)).map(w=>w.key))}
 assert.deepEqual(selectWorks('retro',true,['splitflap','caustics']).map(w=>w.key),['splitflap']);assert.equal(selectWorks('all',true,[]).length,0);assert.throws(()=>selectWorks('unknown'),RangeError);
});
test('settings typed modes, numeric bounds, per-work values, malformed data and unknown keys',()=>{
 const s=normalizeSettings({version:1,selected:'slice',favorites:['morph','dissolve','morph','bad'],works:{slice:{mode:2,param:.73,speed:170},spring:{mode:'panel',param:.3,extra:.6,speed:125},bad:{param:1},beam:{mode:99,param:-1,speed:999}}});
 assert.equal(s.selected,'slice');assert.deepEqual(s.favorites,['morph','dissolve']);assert.deepEqual(s.works.slice,{mode:2,param:.73,extra:null,speed:170});assert.deepEqual(s.works.spring,{mode:'panel',param:.3,extra:.6,speed:125});assert(!Object.hasOwn(s.works,'bad'));assert.deepEqual(s.works.beam,defaultsFor('beam'));
 assert.deepEqual(normalizeWork('slice',{mode:'2',param:NaN,speed:'100'}),defaultsFor('slice'));assert.throws(()=>normalizeSettings({version:99}));assert.throws(()=>defaultsFor('bad'));
});
test('explicit save/readback, reload separation, stale token refusal and failure handling',()=>{
 const storage=fake();assert.equal(readSettings(storage).status,'empty');let d=freshSettings();d.selected='spring';d.favorites=['spring'];d.works.spring={mode:'panel',param:.4,extra:.7,speed:150};
 const save=writeSettings(storage,d,null);assert.equal(save.status,'saved');assert.deepEqual(readSettings(storage).value,d);d.favorites.push('slice');assert.deepEqual(readSettings(storage).value.favorites,['spring']);
 assert.equal(writeSettings(storage,d,null).status,'conflict');assert.deepEqual(readSettings(storage).value.favorites,['spring']);assert.equal(writeSettings(storage,d,save.raw).status,'saved');
 storage.setItem(STORAGE_KEY,'not json');assert.equal(readSettings(storage).status,'unreadable');assert.equal(writeSettings(storage,d,null).status,'conflict');
 const unavailable={getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}};assert.equal(readSettings(unavailable).status,'unreadable');assert.equal(writeSettings(unavailable,d,null).status,'unavailable');
});

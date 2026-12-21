import {catalog,createComponent} from './index.mjs';
import {useCategories} from './catalog.mjs';
import {STORAGE_KEY,defaultsFor,normalizeWork,readSettings,writeSettings,selectWorks} from './settings-store.mjs';
const $=id=>document.getElementById(id),canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),pref=matchMedia('(prefers-reduced-motion: reduce)');
let part,playing=false,raf=0,last=0,visible=true,dragId=null,moved=false,storage;
try{storage=window.localStorage}catch{storage=null}
let loaded=readSettings(storage),savedToken=loaded.raw,draft=loaded.value,dirty=false;
const byKey=new Map(catalog.map(w=>[w.key,w])),categoryNames=new Map(useCategories.map(c=>[c.id,c.label]));
const status=msg=>{$('saveStatus').textContent=msg};
function changed(){if(!dirty){dirty=true;status('未保存の変更があります')}}
function readStatus(result){status(result.status==='ok'?'保存済みの設定を読み込みました':result.status==='empty'?'まだ保存されていません': '保存データを読み込めません。初期値で表示しています。')}
for(const c of useCategories){const o=document.createElement('option');o.value=c.id;o.textContent=c.label;$('category').append(o)}
function snapshot(){if(!part)return;const x=part.inspect();draft.works[x.key]=normalizeWork(x.key,{param:x.param,mode:x.mode,extra:x.extra,speed:Number($('speed').value)});draft.selected=x.key}
function updateFavorite(){const fav=draft.favorites.includes(draft.selected);$('favorite').textContent=fav?'★':'☆';$('favorite').setAttribute('aria-pressed',String(fav));$('favorite').setAttribute('aria-label',fav?'お気に入りから外す':'お気に入りに追加')}
// Keep control nodes and their text stable while drawing: repeated writes
// during RAF can disturb narrow-viewport hit testing and accessibility.
function content(id,value){const e=$(id),v=String(value);if(e.textContent!==v)e.textContent=v}
function value(id,v){const e=$(id),s=String(v);if(e.value!==s)e.value=s}
function attr(id,k,v){const e=$(id),s=String(v);if(e.getAttribute(k)!==s)e.setAttribute(k,s)}
function ui(){const x=part.inspect(),m=part.meta;value('param',Math.round(x.param*100));value('val',$('param').value);content('paramLabel',m.param_label);value('mode',x.mode??'');if(m.extra){value('extra',Math.round(x.extra*100));value('extraValue',$('extra').value)}
 content('action',m.mode_label_kind==='next_action'?m.modes.find(v=>v.value===x.mode)?.label??'次の方式':m.action_label||'次の方式');
 content('preview-state',playing?'再生中':'停止中');content('play',playing?'停止':'再生');attr('play','aria-pressed',playing);content('state',x.layer===null?x.renderMode:x.layer+' / '+x.layerCount+' 層');
 value('speedValue',(Number($('speed').value)/100).toFixed(2)+'×');
}
function paint(dt=0){part.draw(ctx,dt);ui()}
function frame(now){raf=0;if(!playing||document.hidden||!visible){last=0;return}const dt=last?Math.min(.08,(now-last)/1000)*Number($('speed').value)/100:0;last=now;paint(dt);ensure()}
function ensure(){if(!raf&&playing&&!document.hidden&&visible)raf=requestAnimationFrame(frame)}
function stop(){playing=false;if(raf)cancelAnimationFrame(raf);raf=0;last=0;if(part)ui()}
function choose(key,{remember=true}={}){
 if(!byKey.has(key))return;if(part){if(remember)snapshot();stop();if(dragId!==null){part.endDrag(moved,true);dragId=null}part.dispose()}
 part=createComponent(key);draft.selected=key;const m=part.meta,v=normalizeWork(key,draft.works[key]??defaultsFor(key));
 // Mode before parameter: slice's sequential-mode transition resets the cutting position.
 if(m.modes.length)part.setMode(v.mode);part.setParam(v.param);if(m.extra)part.setExtra(v.extra);$('speed').value=v.speed;
 $('mode').replaceChildren();for(const item of m.modes){const o=document.createElement('option');o.value=item.value;o.textContent=m.mode_label_kind==='next_action'?'方式 '+(Number(item.value)+1):item.label;$('mode').append(o)}
 $('modeLabel').hidden=!m.modes.length;$('extraLabel').hidden=!m.extra;if(m.extra)$('extraName').textContent=m.extra.label;
 $('selectedName').textContent=m.name;$('tags').replaceChildren();for(const id of m.use_categories){const x=document.createElement('span');x.className='chip';x.textContent=categoryNames.get(id);$('tags').append(x)}
 updateFavorite();paint();
}
function refresh({initial=false}={}){
 const list=selectWorks($('category').value,$('favoritesOnly').checked,draft.favorites);
 $('pick').replaceChildren();$('count').textContent=list.length+' / '+catalog.length+'件';$('emptyNotice').hidden=!!list.length;$('pick').disabled=!list.length;
 for(const w of list){const o=document.createElement('option');o.value=w.key;o.textContent=(draft.favorites.includes(w.key)?'★ ':'')+w.name+'（'+w.record_id+'）';$('pick').append(o)}
 if(list.length){const key=list.some(w=>w.key===draft.selected)?draft.selected:list[0].key;$('pick').value=key;if(!part||part.meta.key!==key){choose(key,{remember:!initial});if(!initial)changed()}}
 else{const o=document.createElement('option');o.textContent='該当作品なし';o.value='';$('pick').append(o);if(!part)choose(draft.selected,{remember:false})}
 updateFavorite();
}
$('category').onchange=()=>refresh();$('favoritesOnly').onchange=()=>refresh();
$('pick').onchange=()=>{if($('pick').value){choose($('pick').value);changed()}};
$('favorite').onclick=()=>{const k=draft.selected;if(draft.favorites.includes(k))draft.favorites=draft.favorites.filter(x=>x!==k);else draft.favorites.push(k);changed();refresh()};
$('mode').onchange=()=>{const m=part.meta.modes.find(v=>String(v.value)===$('mode').value);part.setMode(m.value);paint();changed()};
$('param').oninput=()=>{part.setParam(Number($('param').value)/100);paint();changed()};
$('extra').oninput=()=>{part.setExtra(Number($('extra').value)/100);paint();changed()};
$('action').onclick=()=>{const old=part.inspect().mode;part.action();paint();if(part.inspect().mode!==old)changed()};
$('play').onclick=()=>{if(playing)stop();else{playing=true;last=0;ui();ensure()}};
$('step').onclick=()=>{stop();part.step(ctx);ui()};
$('reset').onclick=()=>{stop();part.reset();$('speed').value=100;paint();changed()};
$('speed').oninput=()=>{ui();changed()};
$('save').onclick=()=>{
 snapshot();const r=writeSettings(storage,draft,savedToken);
 if(r.status==='saved'){draft=r.value;savedToken=r.raw;dirty=false;status('設定を保存しました')}
 else if(r.status==='conflict')status('保存できません。別のタブまたは不明な保存データがあります。保存設定を読み込んでから再調整してください。');
 else status('設定を保存できません。このブラウザーの保存権限または容量を確認してください。');
};
$('restore').onclick=()=>{
 const r=readSettings(storage);if(r.status==='unreadable'){status('保存データを読み込めません。現在の設定を維持します。');return}
 stop();draft=r.value;savedToken=r.raw;dirty=false;$('category').value='all';$('favoritesOnly').checked=false;
 choose(draft.selected,{remember:false});refresh({initial:true});readStatus(r);
};
window.addEventListener('storage',e=>{if(e.key===STORAGE_KEY||e.key===null)status('別のタブで保存データが変更されました。必要に応じて保存設定を読み込んでください。')});
function point(e){const r=canvas.getBoundingClientRect();return [(e.clientX-r.left)*480/r.width,(e.clientY-r.top)*260/r.height]}
canvas.addEventListener('pointerdown',e=>{if(dragId!==null||e.button>0)return;if(part.startDrag(...point(e))){dragId=e.pointerId;moved=false;canvas.setPointerCapture(e.pointerId)}else part.pointer(...point(e));paint()});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===dragId){moved=true;part.drag(...point(e));paint()}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(e.pointerId===dragId){dragId=null;part.endDrag(moved,name!=='pointerup');paint()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else ensure()});
if('IntersectionObserver'in window)new IntersectionObserver(es=>{visible=es[0].isIntersecting;if(!visible){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else ensure()}).observe(canvas);
pref.addEventListener?.('change',e=>{if(e.matches)stop()});
window.addEventListener('pagehide',e=>{stop();if(!e.persisted)part.dispose()});
refresh({initial:true});readStatus(loaded);

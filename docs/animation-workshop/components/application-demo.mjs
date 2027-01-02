import {catalog,createComponent} from './index.mjs';
import {readSettings,normalizeWork} from './settings-store.mjs';
import {slots,presets,defaults,readAssignments,writeAssignments,optionGroups} from './application-demo-store.mjs';
const $=id=>document.getElementById(id);
const storage={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v)};
const media=matchMedia('(prefers-reduced-motion: reduce)');
const meta=new Map(catalog.map(w=>[w.key,w]));
let prefs=readSettings(storage).value,stored=readAssignments(storage),config=stored.value,token=stored.raw;
let event=null,bg=null,raf=0,last=0,detail=false;
const selects=new Map(),app=$('app'),panel=$('eventPanel'),ctx=$('eventCanvas').getContext('2d'),bgCanvas=$('backgroundCanvas'),bgCtx=bgCanvas.getContext('2d');
const reduced=()=>config.reduceMotion||media.matches;
const status=text=>{$('appStatus').textContent=text};
function storageStatus(message,error=false){const e=$('storageStatus');e.textContent=message;e.dataset.error=String(error)}
function buildOptions(select,slot){
 select.replaceChildren();
 for(const group of optionGroups(slot,prefs.favorites)){
  const el=document.createElement('optgroup');el.label=group.label;
  for(const w of group.works){const o=document.createElement('option');o.value=w.key;o.textContent=w.name;el.append(o)}
  select.append(el);
 }
 select.value=config.assignments[slot.id];
}
function initSlots(){
 for(const slot of slots){
  const wrapper=document.createElement('div');wrapper.className='slot';
  const field=document.createElement('div'),label=document.createElement('label'),hint=document.createElement('small'),select=document.createElement('select'),button=document.createElement('button');
  label.htmlFor='assign-'+slot.id;label.textContent=slot.label;hint.id='hint-'+slot.id;hint.textContent=slot.hint;
  select.id=label.htmlFor;select.setAttribute('aria-describedby',hint.id);buildOptions(select,slot);
  button.type='button';button.textContent='試す';button.setAttribute('aria-label',slot.label+'を試す');button.dataset.try=slot.id;
  select.addEventListener('change',()=>{config.assignments[slot.id]=select.value;storageStatus('未保存の変更があります');if(slot.id==='background'&&bg)startBackground(true)});
  button.addEventListener('click',()=>{if(matchMedia('(max-width: 800px)').matches)$('previewTitle').scrollIntoView({block:'start',behavior:'auto'});run(slot.id)});field.append(label,hint,select);wrapper.append(field,button);$('slots').append(wrapper);selects.set(slot.id,select);
 }
}
function refreshForm(){for(const slot of slots)buildOptions(selects.get(slot.id),slot);$('reduceMotion').checked=config.reduceMotion;$('systemMotion').hidden=!media.matches}
function makeEffect(key,context,slot){
 const model=createComponent(key),setting=normalizeWork(key,prefs.works[key]);
 try{if(model.meta.modes.length)model.setMode(setting.mode);model.setParam(setting.param);if(model.meta.extra)model.setExtra(setting.extra);
 // Explicit triggers for works whose interesting motion otherwise starts after the short application event.
 if(!reduced()&&slot!=='background'&&['iris','beam','spring','splitflap','origami','sticker','dissolve','flipdot'].includes(key)){model.action();if(slot==='success'&&key==='flipdot')model.action()}
 context.clearRect(0,0,480,260);model.draw(context,0);return {model,speed:setting.speed/100,key}}
 catch(e){model.dispose();throw e}
}
function disposeEffect(f){if(f)f.model.dispose()}
function updateState(){
 app.dataset.event=event?.id||'idle';app.dataset.background=String(!!bg);app.dataset.motion=reduced()?'reduced':'normal';
 $('demoState').textContent=event?'実行中':bg?'背景再生中':'待機中';
 $('stop').disabled=!(event||bg);
 $('background').setAttribute('aria-pressed',String(!!bg));$('background').textContent=bg?'背景を停止':'背景を再生';
}
function showDetail(value){
 detail=value;$('listView').hidden=detail;$('detailView').hidden=!detail;$('crumb').textContent=detail?'デザイン研究':'すべてのノート';
}
function showLoaded(){$('extraNote').hidden=false;$('noteCount').textContent='3 件';showDetail(false)}
const eventText={
 loading:{start:'ノートを読み込み中',end:'ノートを読み込みました',kind:'読み込み',done:showLoaded},
 transition:{start:'画面を切り替えています',end:'画面を切り替えました',kind:'画面切替',done:()=>showDetail(!detail)},
 sync:{start:'サンプルデータを同期中',end:'同期のデモが完了しました',kind:'同期',done:()=>{}},
 success:{start:'保存が完了しました（デモ）',end:'メモ保存のデモが完了しました',kind:'保存完了',done:()=>{}},
};
function endEvent(complete=false){
 if(!event)return;const previous=event;event=null;disposeEffect(previous.effect);panel.hidden=true;panel.removeAttribute('data-work');$('appContent').inert=false;
 if(complete){eventText[previous.id].done();status(eventText[previous.id].end)}
 if(previous.origin&&document.activeElement===document.body){const target=previous.origin.id==='openDetail'&&detail?$('noteText'):previous.origin.id==='homeView'&&!detail?$('openDetail'):previous.origin;if(target&&target.getClientRects().length)target.focus({preventScroll:true})}
 updateState();
}
function endBackground(){if(!bg)return;disposeEffect(bg.effect);bg=null;bgCanvas.hidden=true;bgCanvas.removeAttribute('data-work');updateState()}
function cancelAll(message='停止しました'){endEvent();endBackground();if(raf)cancelAnimationFrame(raf);raf=0;last=0;status(message);updateState()}
function frame(now){
 raf=0;const dt=last?Math.min(.1,Math.max(0,(now-last)/1000)):0;last=now;
 try{
  if(!document.hidden){
   if(bg&&!reduced()){bg.effect.model.draw(bgCtx,dt*bg.effect.speed)}
   if(event){event.elapsed+=Math.max(0,now-event.lastTime);event.lastTime=now;const p=Math.min(100,Math.floor(event.elapsed/event.duration*100));
    if(!reduced())event.effect.model.draw(ctx,dt*event.effect.speed);
    if(p!==event.percent){event.percent=p;$('eventProgress').value=p;$('eventPercent').textContent=['loading','sync'].includes(event.id)?p+'%':''}
    if(p===100)endEvent(true);
   }
  }
 }catch(e){console.error(e);cancelAll('描画に失敗しました。別の部品を選択してください。')}
 if(event||bg&&!reduced())raf=requestAnimationFrame(frame);else last=0;
}
function schedule(){if(!raf&&(event||bg&&!reduced())){last=0;raf=requestAnimationFrame(frame)}}
function startBackground(force=false){
 if(bg&&!force){endBackground();status('背景を停止しました');return;}
 if(bg)endBackground();
 const key=config.assignments.background;
 try{bg={effect:makeEffect(key,bgCtx,'background')};bgCanvas.hidden=false;bgCanvas.dataset.work=key;status(meta.get(key).name+' を背景に適用しました');updateState();schedule()}
 catch(e){console.error(e);status('背景の描画に失敗しました');updateState()}
}
function run(id){
 if(id==='background'){startBackground();return;}
 const slot=slots.find(s=>s.id===id);if(!slot||!eventText[id])return;
 endEvent();const key=config.assignments[id];
 try{
  event={id,effect:makeEffect(key,ctx,id),duration:slot.duration,elapsed:0,lastTime:performance.now(),percent:0,origin:$('appContent').contains(document.activeElement)?document.activeElement:null};
  panel.dataset.work=key;$('eventKind').textContent=eventText[id].kind;$('eventWork').textContent=meta.get(key).name;$('eventText').textContent=eventText[id].start;
  $('eventProgress').value=0;$('eventPercent').textContent=['loading','sync'].includes(id)?'0%':'';panel.hidden=false;$('appContent').inert=true;status(eventText[id].start);updateState();schedule();
 }catch(e){console.error(e);endEvent();status('描画に失敗しました。別の部品を選択してください。')}
}
initSlots();refreshForm();updateState();
if(stored.status==='unreadable')storageStatus('保存データを読み込めません。初期値を表示しています。',true);
else if(stored.status==='ok')storageStatus('保存済みの割り当てを復元しました');
else storageStatus('初期の割り当てを表示しています');
$('load').addEventListener('click',()=>run('loading'));
$('openDetail').addEventListener('click',()=>run('transition'));
$('homeView').addEventListener('click',()=>{if(detail)run('transition')});
$('sync').addEventListener('click',()=>run('sync'));
$('saveNote').addEventListener('click',()=>run('success'));
$('background').addEventListener('click',()=>run('background'));
$('stop').addEventListener('click',()=>cancelAll());
document.querySelectorAll('[data-test]').forEach(b=>b.addEventListener('click',()=>run(b.dataset.test)));
document.querySelectorAll('[data-preset]').forEach(b=>b.addEventListener('click',()=>{cancelAll('セットを適用しました');config.assignments={...presets[b.dataset.preset]};refreshForm();storageStatus('未保存の変更があります')}));
$('reduceMotion').addEventListener('change',()=>{config.reduceMotion=$('reduceMotion').checked;storageStatus('未保存の変更があります');updateState();schedule()});
media.addEventListener('change',()=>{refreshForm();updateState();schedule()});
$('saveAssignments').addEventListener('click',()=>{const result=writeAssignments(storage,config,token);if(result.status==='saved'){token=result.raw;config=result.value;storageStatus('割り当てを保存しました')}else storageStatus(result.status==='conflict'?'保存できません：別の画面で変更されています。復元してからやり直してください。':'保存できません：ブラウザーの保存機能を確認してください。',true)});
$('restoreAssignments').addEventListener('click',()=>{cancelAll('保存設定を読み込みました');prefs=readSettings(storage).value;stored=readAssignments(storage);token=stored.raw;config=stored.value;refreshForm();updateState();storageStatus(stored.status==='ok'?'保存済みの割り当てを復元しました':stored.status==='empty'?'保存済み設定がないため初期値を表示しています':'保存データを読み込めません。初期値を表示しています。',stored.status==='unreadable')});
document.addEventListener('visibilitychange',()=>{last=0;if(event)event.lastTime=performance.now();if(!document.hidden)schedule()});
window.addEventListener('pagehide',()=>cancelAll());

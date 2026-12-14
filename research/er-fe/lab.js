'use strict';
(() => {
const $=id=>document.getElementById(id);
const fields=['mode','fault','risk','tolerance','distance'];
for(const key of ['fault','fault-library']){
  $(key).replaceChildren(...Object.entries(faults).map(([id,label])=>new Option(label,id)));
}
$('fault-library').value='race';
const born=performance.now();
const clock=()=>new Date().toISOString();
const tick=()=>performance.now();
const clone=x=>JSON.parse(JSON.stringify(x));
const config=()=>({mode:$('mode').value,fault:$('fault').value,risk:Number($('risk').value),tolerance:Math.max(0,Math.min(100,Number($('tolerance').value)||0)),distance:Math.max(80,Math.min(170,Number($('distance').value)||80))});
const labels=['表示切替','選択を更新','模擬保存','模擬削除'];
let n=0, db, intent, confirmation, result, point, attempt=0, history=[], effects=[], events=[], down=null, up=null, animation=null, settleAt=0, completed=false, controlled=null, timer=null;
const log=(type, fields={})=>{events.push({type,at:clock(),ms:Number((tick()-born).toFixed(2)),...fields}); if(events.length>250)events.shift();};
const defaultRecord=(risk,id='A')=>({id,instance:id+'-'+(++n),generation:1,content:'本文-'+id+'-1',action:labels[risk-1],risk,arg:'差分-1',destination:'隔離領域-'+id});
const rect=e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height};};
const identify=node=>node?.closest?.('button[data-record]')?.dataset.record??null;
const atPoint=(x,y)=>identify(document.elementFromPoint(x,y));
const view=node=> {
 const instance=identify(node);if(!instance||!db[instance])return null;
 const viewportRect=rect(node), padRect=rect($('pad'));
 const localRect={...viewportRect,x:viewportRect.x-padRect.x,y:viewportRect.y-padRect.y};
 return {...db[instance],rect:localRect,viewportRect};
};
const actionNode=inst=>[...$('pad').querySelectorAll('button[data-record]')].find(x=>x.dataset.record===inst);
const currentIntent=()=>intent?view(actionNode(intent.instance))??view($('target')):null;
function put(node,r){db[r.instance]=r;node.dataset.record=r.instance;node.textContent=r.id==='A'?'対象 A':'別対象 B';}
function clearDOM() {
  clearTimeout(timer);timer=null;settleAt=0;animation?.cancel();animation=null;
  const target=document.createElement('button');target.id='target';target.className='target';target.type='button';
  const decoy=document.createElement('button');decoy.id='decoy';decoy.className='target';decoy.type='button';
  $('surface').replaceChildren(target,decoy);$('surface').scrollTop=0;$('surface').style.overflow='';$('surface').style.transform='';
  db={};put(target,defaultRecord(config().risk));put(decoy,defaultRecord(config().risk,'B'));
}
function arm(){
  clearDOM();attempt++; down=up=null;confirmation=null;result=null;completed=false;controlled=config();
  const t=$('target');
  intent={...view(t),operationId:'trial-'+attempt,selectedAt:clock(),observedAt:null,executedAt:null,confirmation:'未確認',result:null};
  const origin=$('origin');origin.hidden=false;
  point={x:intent.viewportRect.x+intent.rect.width/2,y:intent.viewportRect.y+intent.rect.height/2};
  origin.style.left=(intent.rect.x-$('pad').clientLeft)+'px';
  origin.style.top=(intent.rect.y-$('pad').clientTop)+'px';
  origin.style.width=intent.rect.width+'px';origin.style.height=intent.rect.height+'px';
  log('arm',{operationId:intent.operationId,expected:intent.instance,point:clone(point),...controlled});
  if(controlled.risk<3)inject();
  render();
}
function mutateCurrent(k,v) {
 const m=identify($('target')); if(m)db[m]={...db[m],[k]:v};
}
function replace(kind){
 const t=$('target');if(!t)return;
 const b=t.cloneNode(); t.replaceWith(b);
 if(kind==='same-id'){const v={...intent,instance:'A-'+(++n),content:'本文-A-2'};delete v.rect;put(b,v);b.textContent='対象 A';}
 else {put(b,defaultRecord(config().risk,kind==='ai'?'AI':'B'));b.textContent=kind==='ai'?'再生成 C':'別対象 B';}
}
function inject(){
  const {mode,fault,distance}=controlled;
  const t=$('target');
  const geometry=['subpixel','micro','medium','large','animation','scroll','resize','shift'].includes(fault);
  if(mode==='A'&&geometry){log('layout-frozen',{fault});return;}
  switch(fault){
    case 'subpixel':case 'micro':case 'medium':case 'large':
      t.style.transform='translateX('+({subpixel:.25,micro:2,medium:24,large:distance}[fault])+'px)';break;
    case 'animation':
      if((mode==='B'||mode==='F'))settleAt=tick()+650;
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
        animation=t.animate([{transform:'translateX(0px)'},{transform:'translateX(43px)'},{transform:'translateX(0px)'}],{duration:650});
      }
      break;
    case 'scroll':{
      $('surface').style.overflow='hidden';
      const tail=document.createElement('span');tail.style.cssText='display:block;height:250px;pointer-events:none';$('surface').append(tail);
      $('surface').scrollTop=32;
      break;}
    case 'resize':t.style.width='142px';break;
    case 'shift':t.style.left='65px';break;
    case 'missing':case 'deleted':t.remove();break;
    case 'replacement':case 'same-id':case 'ai':replace(fault);break;
    case 'cover':{
      const cover=document.createElement('button');cover.id='cover';cover.type='button';
      put(cover,defaultRecord(config().risk,'B'));cover.textContent='被覆 B';$('surface').append(cover);break;}
    case 'empty':t.style.transform='translateY(95px)';break;
    case 'action':mutateCurrent('action','別機能-' + intent.action);break;
    case 'generation':mutateCurrent('generation',2);break;
    case 'args':mutateCurrent('arg','差分-2');break;
    case 'destination':mutateCurrent('destination','隔離領域-別');break;
  }
  if(fault!=='none')log('condition-applied',{fault,atPhase:controlled.risk<3?'after-arm':'after-confirm'});
  if(settleAt>tick()){ const trial=intent.operationId;timer=setTimeout(()=>{if(intent?.operationId===trial){log('layout-settled');render();}},670); }
}
function clear(kind){
  if(intent&&!completed){
    result={verdict:'CANCEL',reason:kind,at:clock(),operationId:intent.operationId,actualEffect:null};intent.result='CANCEL';history.push(clone(result));
  }
  clearDOM();intent=confirmation=point=null;down=up=null;controlled=null;completed=false;$('origin').hidden=true;log('cancel',{reason:kind});render();
}
function eventRecord(e,hit){return {trusted:e.isTrusted, eventTarget:e.target.id||e.target.tagName, inputPointer:e.pointerType||null,x:e.clientX,y:e.clientY,hit};}
for(const type of ['pointerdown','pointerup','pointercancel','click','keydown','focusin','touchstart','touchend']){
 $('pad').addEventListener(type,e=>{
   const coord=e.type.startsWith('pointer')||(e.type==='click'&&e.detail>0);
   const semantic=identify(e.target);
   const hit=coord?atPoint(e.clientX,e.clientY):semantic;
   log(type,{...eventRecord(e,hit),...(e.key?{key:e.key}:{})});
   if(!e.isTrusted)return;
   if(type==='pointerdown'){down={hit,browserTarget:semantic,id:e.pointerId};up=null;}
   if(type==='pointerup'){up={hit,browserTarget:semantic,id:e.pointerId};}
   if(type==='pointercancel'){clear('ブラウザーがポインター入力を中断');return;}
   if(type!=='click')return;
   const isKeyboard=e.detail===0;
   const continuous=isKeyboard?!!semantic:!!down&&!!up&&down.id===up.id&&down.hit===up.hit&&down.browserTarget===up.browserTarget;
   const actual=coord?hit:semantic;
   const binding={actual,semantic,pointerDown:down?.hit??null,pointerUp:up?.hit??null,
     preInputHit:down?.hit??null,eventReceiver:e.target.id||e.target.tagName,method:isKeyboard?'keyboard':(e.pointerType||'pointer'),
     trusted:e.isTrusted,inputTime:clock()};
   down=up=null;
   perform(binding,continuous);
 });
}
function perform(binding,continuous){
 if(!intent || completed){log('ignored',{reason:!intent?'not-armed':'already-consumed'});render();return;}
 const start=tick();
 const current=currentIntent();
 const pre=decide({intent,current,hit:binding.actual,continuous,mode:controlled.mode,tolerance:controlled.tolerance,settled:tick()>=settleAt,confirmed:same(intent,confirmation)});
 intent.observedAt=clock();
 const actualNode=actionNode(binding.actual);
 let payload=view(actualNode);
 const priorPayload=payload;
 let raced=false;
 if(pre.verdict==='ALLOW'&& controlled.fault==='race'){
   mutateCurrent('generation',2);payload=view(actualNode);raced=true;log('race-after-recheck',{operationId:intent.operationId});
 }
 let final=pre;
 // Last read and single-use mutation occur in this synchronous turn. This is not an interprocess guarantee.
 if(pre.verdict==='ALLOW'&&(!payload||!same(priorPayload,payload)||
       (Math.max(intent.risk,payload?.risk??0)>=3&&!same(intent,payload)))){
   final={...compare(intent,currentIntent(),binding.actual,continuous),verdict:'CANCEL',reason:'最後の照合で実行予定の対象または引数が変化しました。'};
 }
 let actualEffect=null;
 if(final.verdict==='ALLOW'){
   actualEffect={...payload};delete actualEffect.rect;delete actualEffect.viewportRect;
   effects.push({operationId:intent.operationId,...actualEffect});intent.executedAt=clock();completed=true;
 }
 const outcome=actualEffect?(same(intent,actualEffect)?'PASS':'FAIL'):final.verdict;
 result={...final,preVerdict:pre.verdict,outcome,operationId:intent.operationId,input:{...binding},intended:{...intent},actualEffect,
   elapsedMs:Number((tick()-start).toFixed(3)),remainingWaitMs:Math.max(0,Math.ceil(settleAt-tick())),retry:history.filter(x=>x.operationId===intent.operationId).length,raced,at:clock()};
 intent.result=outcome;history.push(clone(result));
 if(final.verdict==='CANCEL') { completed=true;confirmation=null;intent.confirmation='無効化'; }
 log('verdict',{verdict:result.verdict,outcome,operationId:intent.operationId});render();
}
function dl(id,rows){
 $(id).replaceChildren(...rows.flatMap(([k,v])=>{
 const d=document.createElement('dt'),e=document.createElement('dd');d.textContent=k;e.textContent=String(v??'UNKNOWN');return [d,e];
 }));
}
function render(){
 $('armed').textContent=intent?
  [intent.operationId,intent.id+' ／ '+intent.content+' ／ 世代 '+intent.generation,
   intent.action+' ／ 引数：'+intent.arg+' ／ 先：'+intent.destination,'確認：'+intent.confirmation].join(' · '):
  '記録なし。緑が本来の対象、茶が対照対象です。';
 $('confirm-intent').disabled=!intent||controlled?.risk<3||!!confirmation||completed;
 const summary=result?result.outcome+'：'+result.reason:(intent?'記録しました。点線内を実際に押すと結果が出ます。':'実入力を待っています。');
 $('result').textContent=summary;$('result').classList.toggle('warn',!!result&&result.outcome!=='PASS');
 $('timing').textContent=result?.input?`判定所要 ${result.elapsedMs} ms ／ 残り待機 ${result.remainingWaitMs} ms ／ この試行の再試行 ${result.retry} 回`:'応答、待機、再試行は別記録。物理デバイスの応答速度を示すものではありません。';
 $('events').textContent=JSON.stringify({latest:result,events:events.slice(-25)},null,2);
 $('intent-text').textContent=JSON.stringify(intent??{status:'記録なし'},null,2);
 dl('dimension-rows',dimensions.map((name,i)=>[name,result?.rows?.[i]??'NOT_TESTED']));
 dl('selection-rows',[['選択対象',intent?intent.id+' / '+intent.instance:'未選択'],['選択世代',intent?.generation??'未選択'],['押下・事前予測',result?.input?.preInputHit??'未確認'],['実イベント受信先',result?.input?.eventReceiver??'未入力'],['実処理',result?.actualEffect?.action??'未実行']]);
 const pc=$('progress-case').value,sp=$('storage-case').value;
 let rate=actualEffectPresent()?100:null;
 let pr=[rate===null?'総量不明':rate+'%','隔離ブラウザ',result?.outcome??'未実行',actualEffectPresent()?'メモリの観測票':'なし',result?.outcome??'未照合','未保存','NOT_TESTED','研究閲覧のみ','HOLD',result?.at??'未観測','外部通信なし',completed?'この試行の入力受付終了':'実行前または再入力待ち'];
 if(pc!=='event')pr=[pc==='unknown'?'総量不明':'100%','合成ワーカー',pc==='fail'?'処理完了・結果FAIL':'処理完了','合成票',pc==='fail'?'FAIL':'PASS',pc==='hold'?'HOLD':'合成メモリ','NOT_TESTED','教材のみ','HOLD','教材の固定観測','合成','試験例'];
 dl('progress-rows',progressAxes.map((name,i)=>[name,pr[i]]));
 let sr=sp==='written'?['UNKNOWN','UNKNOWN','応答あり','UNKNOWN','UNKNOWN','NOT_TESTED']:sp==='old'?['旧世代のコピーのみ','FAIL','合成コミット','UNKNOWN','FAIL','NOT_TESTED']:sp==='restored'?['合成照合 PASS','合成照合 PASS','NOT_TESTED','UNKNOWN','UNKNOWN','合成隔離復元 PASS']:storageLayers.map(()=>actualEffectPresent()?'メモリのみ・NOT_TESTED':'NOT_TESTED');
 dl('storage-rows',storageLayers.map((name,i)=>[name,sr[i]]));
 const assist=$('assist-mode').value;
 $('assist-box').replaceChildren();
 if(assist==='off')$('assist-box').textContent='提案を表示しません。実験状態は維持します。';
 else if(assist==='status')$('assist-box').textContent='参考：'+summary;
 else{const d=document.createElement('details'),s=document.createElement('summary'),p=document.createElement('p');s.textContent='必要なときだけ表示';p.textContent='参考：'+summary;d.append(s,p);$('assist-box').append(d);}
 const indexes={
  'handoff-result':['WAITING_LOCAL：暫定保存の報告はあるが別環境から取得できません。','受領済み（合成）。別担当の取得は未検証です。','照合済み（合成）。認定範囲・保持条件は別の判定です。'],
  'museum-result':['既存WebKit CI 旧10/48 → 修正48/48。物理iPhoneとは別。','既報の初回タイムアウト1件を保持。再試行だけで原因確定しない。','既報の即時表示失敗を保持。Macintoshとは別に審査。'],
  'review-result':['物理iPhone・Windows実機は未試験。クラウドの携帯幅で代用しない。','Macintosh既存の正式CIと今回の研究用ローカル検証は別です。','原証拠44件の新規正式保全は確定していません。','既存展示の受入・マージ・公開は別のゲート。']};
 for(const [out,vals] of Object.entries(indexes))$(out).textContent=vals[$(out.replace('-result','')).selectedIndex];
 const f=$('fault-library').value;
 $('fault-description').textContent=`${faults[f]}／正常は対象・内容・世代・操作が一致。異常時の許容と停止を同じ記録欄で比べます。`;
}
function actualEffectPresent(){return Boolean(result?.actualEffect);}
$('arm').addEventListener('click',e=>{if(e.isTrusted)arm();});
$('confirm-intent').addEventListener('click',e=>{
 if(!e.isTrusted||!intent||completed||controlled?.risk<3||confirmation)return;
 if(!same(intent,currentIntent())){clear('確認対象がすでに変更済み');return;}
 confirmation=clone(intent);intent.confirmation='記録済み・実行時に再照合';
 log('confirmation',{operationId:intent.operationId,confirmation:clone(confirmation)});inject();render();
});
$('cancel').addEventListener('click',()=>clear('利用者が取消'));
document.addEventListener('keydown',e=>{if(e.isTrusted&&e.key==='Escape'&&intent) {clear('Escapeで取消');$('arm').focus();}});
for(const f of fields)$(f).addEventListener('change',()=>clear('設定変更で前の確認を無効化'));
for(const f of ['progress-case','storage-case','assist-mode','fault-library','handoff','museum','review-mode'])$(f).addEventListener('change',render);
$('open-fault').addEventListener('click',()=>{$('fault').value=$('fault-library').value;clear('選んだ対照を実験設定に反映');$('arm').focus();});
const snapshot=()=>{
 const pad=rect($('pad')), r=intent?.rect;
 const originNow=r?{x:pad.x+r.x+r.width/2,y:pad.y+r.y+r.height/2}:null;
 return clone({config:config(),intent,confirmation,result,point:originNow,initialPoint:point,attempt,history,effects,events,current:currentIntent(),completed});
};
window.lab=Object.freeze({snapshot,configure(values){for(const f of fields)if(Object.hasOwn(values,f))$(f).value=String(values[f]);clear('検査設定変更');}});
$('export').addEventListener('click',()=>{
 const url=URL.createObjectURL(new Blob([JSON.stringify(snapshot(),null,2)],{type:'application/json'}));
 const link=document.createElement('a');link.href=url;link.download='Loading-ER-FE-input-record.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
clearDOM();render();
})();

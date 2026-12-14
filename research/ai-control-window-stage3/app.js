'use strict';
const $=id=>document.getElementById(id), get=sel=>document.querySelector(sel), pretty=x=>JSON.stringify(x,null,2);
const rooms=['レンズ図鑑','カスタムレンズ工房','非AIスカウター','AIB情報閲覧室','コンソール解析室','数式解析室','3D情報解析室','文字演出工房','模擬AI操作支援室','操作安全性・故障実験室','試験・証拠閲覧室','共同研究管理室'];
const tabs=rooms.map((name,i)=>{const b=document.createElement('button'); b.textContent=name;b.onclick=()=>room(i,true);$('nav').append(b);return b});
let currentRoom=1, setObserve=()=>{}, lensControl=null;
function room(i,focus=false){if(currentRoom===1&&i!==1)lensControl?.mode("normal");currentRoom=i;setObserve(i!==8);rooms.forEach((_,j)=>{$('r'+j).hidden=j!==i;tabs[j].setAttribute('aria-pressed',String(j===i))}); if(focus){const h=get('#r'+i+' h2');h.tabIndex=-1;h.focus({preventScroll:true});h.scrollIntoView({block:'nearest'});}}
room(1);
const {host,info,operations}=ACW3.createLab();
setObserve=v=>host.setObserving(v);setObserve(currentRoom!==8);
const hist=new Map();
const links=new Map();
const embeds=[];
let selected=null, pinned=null;
const identity=x=>x.appId+'/'+x.targetId;
function select(id,mode) {const found=info.list().find(x=>identity(x)===id)||info.list().find(x=>x.targetId===id && (mode===undefined||links.get(identity(x))===mode)); if(found){selected=identity(found);render();embeds.filter(x=>x.v.appId===found.appId&&x.i===links.get(selected)).forEach(x=>x.v.highlight(found.targetId));}}
function read(){return info.list().find(x=>identity(x)===selected)??null}
function el(tag,txt){const x=document.createElement(tag);x.textContent=txt;return x}
function render(){
 const list=info.list(),s=read();
 const known=JSON.stringify(list.map(x=>[identity(x),x.label,x.kind]));
 if($('target').dataset.keys!==known){$('target').replaceChildren(...list.map(x=>{const o=el('option',x.label+' · '+x.kind);o.value=identity(x);return o}));$('target').dataset.keys=known}
 $('target').value=selected??'';
 const scout=$('scout');scout.dataset.style=$('scoutStyle').value;
 scout.replaceChildren(el('h3',s?s.label:'対象なし／未取得'));
 if(s){scout.append(el('p',s.kind+' · '+({synthetic:'合成',measured:'実測',inferred:'推定',unknown:'未確認'}[s.certainty])+' · 世代 '+s.generation),el('p','出典：'+s.source),el('p','関連ヘルプ：'+(s.help??'未対応')),el('pre',pretty({属性:s.attributes,状態:s.state})))}
 $('raw').textContent=s?pretty(s):'未取得';
 $('pinned').textContent=pinned?pretty(pinned):'まだありません';
 $('history').textContent=(hist.get(selected)??[]).map(x=>x.type+' · 世代 '+x.snapshot.generation+' · '+new Date(x.snapshot.updatedAt).toISOString()).join('\n')||'履歴なし';
}
info.subscribe(e=>{const id=identity(e.snapshot);hist.set(id,[...(hist.get(id)??[]),e].slice(-12));if(!selected)selected=id;render();renderHud()});
$('target').onchange=e=>select(e.target.value);
$('scoutStyle').onchange=render;
$('pin').onclick=()=>{pinned=read();render()};
$('jump').onclick=()=>{const x=links.get(selected);if(Number.isInteger(x)){room(x,true);const s=read();if(s)embeds.find(e=>e.i===x&&e.v.appId===s.appId)?.v.highlight(s.targetId,true)}};
$('copy').onclick=async()=>{const s=read();if(!s){$('copystatus').textContent='対象未取得';return} try{await navigator.clipboard.writeText(pretty(s));$('copystatus').textContent='ブラウザーがコピー成功を返しました。貼付け結果は未確認。'}catch{$('copystatus').textContent='コピーできません。表示文字を長押しまたは選択してコピーしてください。'}};
const hudLabels={starting:'処理を開始',working:'処理中',complete:'処理完了',warning:'警告',error:'異常',saved:'保存の通知',verified:'照合の通知',analysis:'解析中',pending:'操作承認待ち',stopped:'操作停止'};
const hudRecord=phase=>({appId:'acw',targetId:'event',kind:'status',label:'文字演出の状態',attributes:{channel:'synthetic-progress'},state:{phase},source:'合成進捗ホスト／実保存なし',certainty:'synthetic',help:'通知ラベルは実データの保存確認ではありません'});
function renderHud(){const h=info.get('acw','event'),phase=h?.state.phase, out=$('hud');out.textContent=(hudLabels[phase]??'状態未取得')+(h?' ／ 合成・世代 '+h.generation:'');out.classList.toggle('hud',$('hudstyle').value==='cinema');out.classList.toggle('pulse',!$('reduce').checked&&$('hudstyle').value==='cinema')}
document.querySelectorAll('[data-state]').forEach(b=>b.onclick=()=>host.publish(hudRecord(b.dataset.state)));
$('reduce').onchange=$('hudstyle').onchange=renderHud;
links.set('acw/event',7);host.publish(hudRecord('starting'));
const mock=(host,{verified=true}={})=>{
 let count=0;const v={appId:'mock',targetId:'specimen',kind:'part',label:'合成部材（操作用）',attributes:{unit:'sample'},state:{enabled:true,visible:true},source:'隔離メモリ / 3D実データと無関係',certainty:'synthetic',help:'表示状態だけを変更'};
 const register=()=>host.allow('mock','specimen','visibility',{validate:x=>x?.visible===false&&Object.keys(x).length===1,run:x=>{count++;host.publish({...v,state:{...v.state,visible:x.visible}});return count},verify:(r,read)=>verified&&r===count&&read.get('mock','specimen')?.state.visible===false});
 host.publish(v);register();return {v,register,count:()=>count}
};
links.set('mock/specimen',8);mock(host);let p=null,g=null;
function action(r){$('action').textContent=pretty(r);}
$('goal').onchange=()=>{if(g)operations.cancel(g);g=null;p=null;action({status:'取消',reason:'目的が変わったため再提案が必要'})};
$('suggest').onclick=()=>{if(g)operations.cancel(g);g=null;p=null;if($('goal').value!=='toggle'){action({status:'未提案',reason:'実データは対象外'});return}const r=operations.propose('mock','specimen','visibility',{visible:false});p=r.proposal;action({...r,reason:r.reason??'合成部材の表示のみ変更、外部影響なし、承認が必要'})};
$('approve').onclick=()=>{const r=operations.approve(p);g=r.grant;p=null;action(r)};
$('run').onclick=()=>{const r=operations.execute(g);g=null;action(r)};
$('cancel').onclick=()=>{const r=operations.cancel(g);g=null;p=null;action(r)};
$('faultRun').onclick=()=>{
 const kind=$('fault').value;let time=100;const h=ACW3.createLab({clock:()=>time,ttl:10}),m=mock(h.host,{verified:kind!=='unknown'});
 const args={visible:false};const first=h.operations.propose('mock','specimen','visibility',args);
 const approval=h.operations.approve(first.proposal);let grant=approval.grant,before=null;
 if(kind==='changed')h.host.publish({...m.v,state:{...m.v.state,enabled:false}});
 if(kind==='removed')h.host.remove('mock','specimen');
 if(kind==='replaced'){h.host.publish(m.v,{replace:true});m.register()}
 if(kind==='params'){args.visible=true;grant={...grant,args};}
 if(kind==='revoked')h.host.revoke('mock','specimen','visibility');
 if(kind==='expired')time=110;
 if(kind==='replay')before=h.operations.execute(grant);
 const result=h.operations.execute(grant);
 $('faultResult').textContent=pretty({対照:kind,先行実行:before,今回:result,副作用回数:m.count()});
};
if(globalThis.ACW3Host)for(const [sel,i,mode] of [['consoleHost',4,'console'],['formulaHost',5,'formula'],['modelHost',6,'3d']]){
 const v=ACW3Host.mount($(sel),{mode,publish:x=>{const a={...x};links.set(identity(a),i);return host.publish(a)},select:id=>select(id,i)});
 embeds.push({v,mode,i});
}
if(globalThis.ACW3Lens){
 lensControl=ACW3Lens.mount($('lensControls'),$('lensPaper'));
 $('showLens').onclick=()=>{$('lensPaper').scrollIntoView({block:'center'});lensControl.mode('observe')};
 for(const [cat,name,state,method,limit] of ACW3Lens.taxonomy??[]){const box=el('article','');box.className='glass';box.append(el('h3',name),el('p',cat+' ｜ '+state),el('p',method+'。'+limit));$('legend').append(box)}
}
links.set('acw/optic',1);let amplitude=1;function draw(){let d='';for(let i=0;i<=50;i++)d+=(i?' L':'M')+(i*5)+' '+(42-Math.sin(i/8)*amplitude*18);$('paperWave').setAttribute('d',d);$('paperState').textContent='振幅 '+amplitude.toFixed(1);host.publish({appId:'acw',targetId:'optic',kind:'dom-sample',label:'レンズの観察標本',attributes:{rulerCssPixels:20,amplitude},state:{mode:'view-only'},source:'合成標本の描画パラメーター',certainty:'synthetic',help:'周辺歪みと倍率はカスタムレンズ工房で調整'})}
$('paperChange').onclick=()=>{amplitude=amplitude===1?1.6:1;draw()};draw();render();

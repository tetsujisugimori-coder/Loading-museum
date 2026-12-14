'use strict';
(() => {
const $ = id => document.getElementById(id);
const opt = (id, rows) => $(id).replaceChildren(...Object.entries(rows).map(([k,v]) => new Option(Array.isArray(v) ? v[0] : v,k)));
const adapters = {
 memo:['Memo-Nexus','SAVE','保存対象を確認する。別タブの世代変更を防ぐ。','隔離：下書き保管'],
 calc:['Calculator Memo','SAVE','比較済みの救済候補だけを採用する。','隔離：救済候補'],
 eam:['EAM','SAVE','証拠の照合対象と保全依頼の対象を結び付ける。','隔離：証拠依頼票'],
 acw:['AI Control Window','SEND','選択と確認の後に発行前再照合する。実際の送信はない。','隔離：操作キュー'],
 ium:['Intelligent UI Museum','SELECT','動的な選択UIで同じ位置・別実体を区別する。','隔離：UI選択'],
 trust:['Execution Trust Lab','PUBLISH','許可・合成実行・結果照合を別観測にする。実公開はない。','隔離：公開候補'],
};
const races = {
 none:['変更なし','最初から最後まで同じ標本で比較します。'],
 generation:['再照合後の世代更新','再照合後、世代を更新してから合成実行を試す。'],
 content:['同じID・別内容','同一IDの内容と世代を変えてから実行を試す。'],
 args:['実行直前に引数を変更','登録済みの引数と、実行時に提示した別の引数を照合。'],
 destination:['実行直前に保存先を変更','登録済みの宛先と、実行時に提示した別の宛先を照合。'],
 removed:['対象を削除','合成ストアから対象を消し、古いトークンでの発行を試す。'],
 replay:['許可を再利用','一度消費した許可をさらに発行し、二重計上しないかを見る。'],
 double:['二重クリック対照','同じ許可で短い間隔の二回の要求を模擬する。'],
 tab:['別タブ更新（合成）','別タブ由来を模した同一ストアの世代変更。実際のタブ分散排他ではない。'],
 asynchronous:['非同期で版変更（合成）','実行要求前のタイマーで版更新。相互の順序をログにとる。'],
 ai:['AI再生成（合成）','同じ位置に別の描画インスタンスを模した記録を差し込む。AIは起動しない。'],
 invalid:['入力先が別対象','入った実体と選択した実体の不一致。'],
 expired:['操作許可の失効','研究時計を進め期限切れの許可を使い、操作を発行しないことを確認。'],
 'late-receipt':['結果到着前に対象更新','実行は成立したが別の世代に進んでから旧結果を受領する対照。'],
};
const readCases={
 ready:['正常：表示・操作内容・対象安定','合成標本の正常対照。'],
 transparent:['DOMは存在・透明','DOM/CSSだけでは操作準備成立と言えない。ヒットしても合成処理は止める。'],
 disabled:['表示済み・入力不能','表示済みでもネイティブdisabledで操作できない。'],
 moving:['入力可能・対象が移動中','実時間中に座標変化を採る。固定点で押せるかは別。'],
 covered:['描画済み・別要素に覆われる','対象を表示していても、サンプル中心のヒット先は被覆。'],
 offscreen:['展開状態・標本領域から外れる','DOMにある一方でサンプル領域外。'],
 uninitialized:['ボタンは表示・機能未初期化','クリックを観測しても模擬処理はしてはいけない。'],
 undecided:['入力可能・操作内容未確定','処理内容を確定するまで実行を保留。'],
 early:['アニメーション途中・対象は安定','背景側のアニメーションは対象を動かさないため、停止終了を待つ必要はない。'],
 late:['アニメーション終了後・対象は移動','終了後にレイアウトが変わる異常対照。'],
};
const axes=['処理進捗率','処理主体','処理結果','成果物の生成','同一性・照合','保存','独立審査','利用可能性','正式受入','最終観測・鮮度','通信','停止・中断・再開'];
const layers=['完全性','整合性','原子性','永続性','最新性','復旧可能性'];
const names=['A 位置固定','B 待機','C 許容','D 再照合','E 取消','F 複合'];
const metrics={wrong:['誤操作率（異常条件）','wrong_guard','n_guard'],normal:['正常成立率','success_normal','n_normal'],needed:['必要取消率（異常条件）','required_cancel','n_guard'],excess:['不要取消率（正常条件）','unnecessary_cancel_normal','n_normal'],prevented:['異常操作の防止率','blocked_guard','n_guard'],latency:['初回入力から判定まで（中央値 / p95 / 最大）','first_decision_ms'],completion:['初回入力から正しい完了まで（中央値 / p95 / 最大）','matched_completion_ms'],wait:['初回保留時の残り待機（中央値 / p95 / 最大）','wait_remaining_ms'],retry:['明示的な再入力','explicit_retries','n']};
const stages=['対象選択','意図記録','重要度判定','制御方式','入力先照合','実行内容照合','最終許可','合成実行','結果照合','状態表示'];
const stateLabels=['DOM生成済み','スタイル適用済み','レイアウト確定','描画機会到達','視認可能（代理値）','入力受付可能（ヒット試験）','対象安定（サンプル内）','操作内容確定','操作準備成立'];
const fmt = obj => JSON.stringify(obj, null, 2);
const set = (id,s) => { $(id).textContent=s; };
function dl(id, pairs){
 $(id).replaceChildren(...pairs.flatMap(([k,v])=>{
  const d=document.createElement('dt'), x=document.createElement('dd');
  d.textContent=k; x.textContent=String(v??'未観測'); return [d,x];
 }));
}
function showStatus(id,s,t){
 const n=$(id);n.className='output '+((s==='VERIFIED'||s==='EXECUTED'||s==='ALLOW'||s==='PASS')?'ok':'bad');
 n.textContent=s+(t?'：'+t:'');
}
function mark(type,detail={}) {
 inputs.push({type, at:Date.now(),...detail});
 if(inputs.length>120)inputs.shift();
}
function bound(id,fn){
 $(id).addEventListener('click',e=>{
  if(!e.isTrusted)return;
  mark(id,{trusted:e.isTrusted, target:e.target.id, kind:e.detail===0?'keyboard':'pointer'});
  fn(e);
 });
}
opt('adapter',adapters);
opt('race',races);
opt('ready-case',readCases);
opt('metric',metrics);
const index={
 ...Object.fromEntries(Object.entries(races).filter(([k])=>k!=='none').map(([k,v])=>['race:'+k,v])),
 ...Object.fromEntries(Object.entries(readCases).filter(([k])=>k!=='ready').map(([k,v])=>['read:'+k,v])),
};
opt('fault-index',index);
const base={id:'sample',instance:'item-A',generation:1,content:'調査票・合成版 A'};
let store, draft, token, receipt, candidateChange=null, latest='—', phase=0, pending=0, clockShift=0, inputs=[], readyRead=[];
function restart(){
 pending++;
 clockShift=0;store=createIIE({initial:[base],ttlMs:60000,now:()=>Date.now()+clockShift});
 draft=null;token=null;receipt=null;candidateChange=null;latest='—';phase=0;
 showStatus('iie-status','待機','対象・意図を登録してください。');
 renderEngine();
}
function action(app){return $('risk-case').value==='default'?app[1]:$('risk-case').value;}
function risk(){return draft?.intent?.risk;}
function renderEngine(){
 const app=adapters[$('adapter').value];
 const fault=races[$('race').value];
 set('adapter-info',app[0]+'｜'+app[2]+'。対照：'+fault[1]);
 const terminal=['CANCELLED','EXPIRED','REPLAY'].includes(latest);
 const captured=draft?.intent&&store.intent(draft.intent.id);
 $('confirm').disabled=!draft?.intent||Number(risk())<3||captured?.confirmedAt!=null||phase>=5||terminal;
 $('prepare').disabled=!draft?.intent||phase>=7||terminal;
 $('execute').disabled=!token||phase>=8;
 $('receipt').disabled=!receipt||phase>=9;
 $('cancel').disabled=!draft?.intent||phase>=8||terminal;
 dl('intent-facts',[
  ['プロジェクト',app[0]],['対象ID',base.id],['選択内容',base.content],['世代',base.generation],
  ['操作種別',action(app)],['研究重要度',risk()??'登録時に操作種別で決定'],['引数','版Aの模擬処理'],
  ['宛先',app[3]],['実行時の引数',receipt?.args?.note],['実行時の宛先',receipt?.destination],['観測した最新状態',latest],
 ]);
 $('flow').replaceChildren(...stages.map((s,i)=>{const li=document.createElement('li');li.textContent=(i<phase?'✓ ':'○ ')+s;return li;}));
 const audit=typeof store?.audit==='function'?store.audit():[];
 set('iie-log',fmt({audit, receipt, candidateChange, input:inputs.slice(-18)}));
 renderStates();
}
function describe(out, fallback='状態を確認してください。'){return out.reason||out.code||out.detail||fallback;}
bound('register',()=>{
 restart();
 const app=adapters[$('adapter').value];
 draft=store.register({targetId:base.id,action:action(app),args:{note:'版Aの模擬処理'},destination:app[3]});
 latest=draft.status;
 phase=draft.intent?4:0;
 showStatus('iie-status',latest,describe(draft,'登録した意図を確認し、入力先を照合してください。'));
 renderEngine();
});
bound('confirm',()=>{
 const o=store.confirm(draft.intent.id);latest=o.status;
 showStatus('iie-status',latest,describe(o,'この意図に確認を結び付けました。'));
 renderEngine();
});
bound('prepare',()=>{
 const invalid=$('race').value==='invalid';
 const ready=$('ready-link').value==='fixture'||currentReadiness?.()?.states?.[8]===true;
 const o=store.prepare(draft.intent.id,{hitId:invalid?'other':base.id,hitInstance:invalid?'item-B':base.instance,ready});
 token=o.token??null;latest=o.status;
 if(token)phase=7;
 showStatus('iie-status',latest,describe(o,'実行時にもう一度、版・内容と許可の有効性を確認します。'));
 renderEngine();
});
function swap(fault){
 if(fault==='generation'||fault==='tab'||fault==='asynchronous')return store.replace({...base,generation:2});
 if(fault==='content')return store.replace({...base,generation:2,content:'同じID・別内容 B'});
 if(fault==='ai')return store.replace({...base,generation:2,instance:'item-C',content:'再生成 C'});
 if(fault==='removed')return store.remove(base.id);
}
function execTrial(selected,ticket,activeEpoch) {
 if(activeEpoch!==pending||ticket!==token)return;
 const app=adapters[$('adapter').value];
 const mutation=swap(selected);
 if(selected==='expired'){clockShift=61000;mark('fixture-clock-shift',{synthetic:true,deltaMs:clockShift});}
 if(selected==='args')draft.intent.args.note='異なる引数 B';
 if(selected==='destination')draft.intent.destination='隔離：別の宛先';
 if(selected==='args'||selected==='destination')candidateChange={args:draft.intent.args,destination:draft.intent.destination};
 const out=candidateChange?store.execute(ticket,candidateChange):store.execute(ticket);
 latest=out.status;
 receipt=out.receipt??null;
 const second=selected==='replay'||selected==='double'?store.execute(ticket):null;
 phase=receipt?8:7;
 let explanation=describe(out,receipt?'合成処理を受け付けました。結果はまだ照合されていません。':'許可とは別に実行の成立を確認してください。');
 if(candidateChange)explanation+=' 変更した呼出し候補は、登録した引数・宛先と同じではありません。';
 if(second)explanation+=' 同一トークンの再要求：'+second.status+'。';
 if(mutation)mark('fixture-write',{fault:selected,status:mutation.status});
 mark('execute-result',{fault:selected,status:latest,second:second?.status??null});
 token=null;
 showStatus('iie-status',latest,explanation);renderEngine();
}
bound('execute',()=>{
 if(!token)return;
 const selected=$('race').value;const ticket=token;const activeEpoch=++pending;
 if(selected==='asynchronous'){
  $('execute').disabled=true;showStatus('iie-status','WAIT','遅着を模した更新後に再照合します。');
  setTimeout(()=>execTrial(selected,ticket,activeEpoch),190);
 }else execTrial(selected,ticket,activeEpoch);
});
bound('receipt',()=>{
 if($('race').value==='late-receipt'){
  const current=store.target(base.id);
  if(current){const a=store.replace({...current,generation:current.generation+1});mark('late-receipt-refresh',{status:a.status});}
 }
 const r=store.acceptResult(receipt);
 latest=r.status;phase=String(r.status)==='VERIFIED'?10:9;
 showStatus('iie-status',latest,describe(r,'実行と結果の受領を分けて記録しました。'));
 renderEngine();
});
bound('cancel',()=>{
 const r=store.cancel(draft.intent.id);pending++;token=null;latest=r.status;phase=0;
 showStatus('iie-status',latest,'取消の記録です。実行成功ではありません。');renderEngine();
});
for(const id of ['adapter','risk-case','ready-link'])$(id).addEventListener('change',restart);
$('race').addEventListener('change',renderEngine);
function renderStates(){
 const pc=$('progress-case').value,sc=$('storage-case').value;
 const progress=pc==='fail'?['100%','合成ワーカー','FAIL：照合不一致','合成票の生成を観測','FAIL','NOT_TESTED','NOT_TESTED','教材だけ','HOLD','時刻付き原票・旧版','隔離','実行完了と結果不一致']:
  pc==='unknown'?['分母UNKNOWN','未照合','UNKNOWN','未確認','UNKNOWN','未確認','NOT_TESTED','HOLD','HOLD','UNKNOWN','状態未観測','再試行保留']:
  [receipt?'100%（合成処理）':'—','隔離ブラウザー',latest,receipt?'合成受領票':'未生成',phase===10?'照合済み':'未照合','現用保存なし','NOT_TESTED','ローカル研究','HOLD',new Date().toISOString(),'外部通信なし',phase>=8?'実行段階完了':'未完了'];
 const saved=sc==='old'?['内容は旧版','FAIL','合成','UNKNOWN','FAIL：旧世代','NOT_TESTED']:
  sc==='partial'?['未照合','未照合','応答を受けたのみ','UNKNOWN','UNKNOWN','NOT_TESTED']:
  ['合成票のみ','現用照合なし','単一ストアの同一ターンのみ','NOT_TESTED','NOT_TESTED','NOT_TESTED'];
 dl('progress',axes.map((a,i)=>[a,progress[i]]));dl('storage',layers.map((a,i)=>[a,saved[i]]));
 const s=$('assist').value;
 set('assist-result',s==='reject'?'拒否：提案を表示せず、元の操作の証拠は保持。':s==='hold'?'保留：確定していない状態で利用者に操作を促さない。':'参考表示：最新の操作状態は '+latest+'。補助表示と実行権限は別。');
}
for(const id of ['progress-case','storage-case','assist'])$(id).addEventListener('change',renderStates);

let activeRead=0, lastRead=null, currentReadiness=null, readyEventHandler=null;
for(const type of ['pointerdown','pointerup','click','keydown','focusin'])$('fixture').addEventListener(type,e=>readyEventHandler?.(e));
const readText = x => x===true?'成立':x===false?'未成立':'未観測';
function readRecord(type, fields={}){
 readyRead.push({type,atMs:Number(performance.now().toFixed(3)),...fields});
 if(readyRead.length>220)readyRead.shift();
}
function observeReady(id,button,board,t0,frame,extra,prev) {
 const span=performance.now()-t0;
 const s=getComputedStyle(button);
 const br=button.getBoundingClientRect(),pad=board.getBoundingClientRect();
 const rect={x:br.x-pad.x,y:br.y-pad.y,w:br.width,h:br.height};
 const center={x:br.x+br.width/2,y:br.y+br.height/2};
 const inside=center.x>=pad.left&&center.x<=pad.right&&center.y>=pad.top&&center.y<=pad.bottom&&center.x>=0&&center.y>=0&&center.x<innerWidth&&center.y<innerHeight;
 const hit=inside?document.elementFromPoint(center.x,center.y):null;
 const stable=prev?Object.keys(rect).every(k=>Math.abs(rect[k]-prev[k])<0.5)&&!extra.isMoving:null;
 const visible=inside&&s.opacity>0.15&&s.display!=='none'&&s.visibility==='visible';
 const input=inside&&hit===button&&!button.disabled&&s.pointerEvents!=='none';
 const states=[button.isConnected,s.display!=='none',br.width>0&&br.height>0,frame>0,visible,input,stable,extra.content,visible&&input&&stable===true&&extra.content];
 return {fixture:id,spanMs:Number(span.toFixed(2)),rect,states,hit:hit?.id||hit?.tagName||null,cssOpacity:s.opacity,animationEnded:extra.animationEnded??null,localScope:true};
}
function attachReady(e,t,n,id,read) {
 if(!e.isTrusted)return;
 const actual={eventType:e.type,received:e.target.id,trusted:e.isTrusted,pointerType:e.pointerType||null,detail:e.detail};
 const r=read();
 readRecord('browser-input',{...actual,model:r.states});
 if(e.type==='click'){
  const accepted=r.states[8]&&e.target===t;
  readRecord('fixture-action',{accepted,fixture:id,synthetic:true});
  showStatus('ready-status',accepted?'PASS':'HOLD',accepted?'実イベントを受け、合成処理を記録しました。':'入力・視認・安定・操作内容のいずれかが未成立です。');
 }
 set('ready-log',fmt(readyRead.slice(-35)));
}
let currentReadSettled=false;
addEventListener('scroll',()=>{
 if(!currentReadSettled||!currentReadiness)return;
 lastRead=currentReadiness();dl('ready-facts',stateLabels.map((label,i)=>[label,readText(lastRead.states[i])]));
},{passive:true});
function runReady(){
 const epoch=++activeRead;
 const id=$('ready-case').value,b=$('fixture'),t=document.createElement('button');
 t.type='button';t.id='ready-target';t.textContent='試験ボタン';b.replaceChildren(t);
 readyRead=[];lastRead=null;currentReadSettled=false;
 const t0=performance.now(), moving=id==='moving'||id==='late';
 let frames=0;let timer=0;
 let prev=null;
 const extra={content:id!=='uninitialized'&&id!=='undecided',isMoving:false,animationEnded:id!=='early'&&id!=='late'};
 if(id==='transparent')t.style.opacity='0';
 if(id==='disabled')t.disabled=true;
 if(id==='offscreen')t.style.left='105%';
 if(id==='covered'){const cover=document.createElement('span');cover.className='cover';cover.id='ready-cover';cover.textContent='別の要素が被覆';b.appendChild(cover);}
 const read=()=>observeReady(id,t,b,t0,frames,extra,prev);
 currentReadiness=read; readyEventHandler=e=>attachReady(e,t,b,id,read);
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function run(){
  if(epoch!==activeRead)return;
  const span=performance.now()-t0;frames++;
  if(id==='early'||id==='late'){
   extra.animationEnded=span>=900;
   if(!still)t.style.borderColor=extra.animationEnded?'':'hsl('+Math.floor(span/7)+',45%,67%)';
  }
  const measuredMotion=moving&&(id==='moving'||span>=900)&&span<2400;
  extra.isMoving=measuredMotion;
  if(measuredMotion&&!still)t.style.transform='translateX('+Math.round(Math.sin(span/108)*25)+'px)';
  if(measuredMotion&&still)t.style.transform='translateX('+(Math.floor(span/200)%2===0?0:12)+'px)';
  lastRead=read();prev=lastRead.rect;
  dl('ready-facts',stateLabels.map((label,i)=>[label,readText(lastRead.states[i])]));
  if(frames<=3||span-timer>130){timer=span;readRecord('frame-sample',lastRead);set('ready-log',fmt(readyRead.slice(-35)));}
  if(frames===1)showStatus('ready-status','観測中',readCases[id][1]);
  if(frames===2&&id!=='late')showStatus('ready-status',lastRead.states[8]?'READY':'HOLD',readCases[id][1]);
  if(span>=950&&span<985&&id==='late')showStatus('ready-status','HOLD','見た目の効果は終わったが、標本は別の変化で動いています。');
  if(span>=2450){currentReadSettled=true;showStatus('ready-status',lastRead.states[8]?'READY':'HOLD','時間内の観測を終了。直接押して受信ログも確認できます。');return;}
  requestAnimationFrame(run);
 }
 readRecord('fixture-created',{fixture:id,synthetic:true});
 showStatus('ready-status','観測中',readCases[id][1]);requestAnimationFrame(run);
}
bound('ready-run',runReady);
$('ready-case').addEventListener('change',runReady);
const numbers=window.lmNumbers;
function entries(){
 const r=numbers?.perEngineMode??numbers?.rows??[];
 return Array.isArray(r)?r:[];
}
function num(v){return typeof v==='number'&&Number.isFinite(v)?v:null;}
function values(row,key){
 const m=metrics[key];
 if(['latency','completion','wait'].includes(key)){
  const node=row[m[1]];
  if(!node||typeof node!=='object')return ['—',null];
  const fmtN=x=>num(x)===null?'—':x.toFixed(2);
  return [[node.p50,node.p95,node.max].map(fmtN).join(' / ')+' ms',null];
 }
 const n=num(row[m[1]]),d=num(row[m[2]]);
 if(n===null||d===null||d===0)return ['—',null];
 return [n+'/'+d+'（'+(100*n/d).toFixed(1)+'%）',100*n/d];
}
function drawMetrics(){
 const rows=entries(), root=$('metric-out'), key=$('metric').value;
 root.replaceChildren();
 if(rows.length===0){root.textContent='このファイルに集計原票はまだありません。旧78試行の保持値は下記を参照。';return;}
 const buckets=new Map();
 for(const r of rows){
  const name=r.engine??r.browser??r.browserName??'実ブラウザー';
  if(!buckets.has(name))buckets.set(name,[]);
  buckets.get(name).push(r);
 }
 for(const [name,items] of buckets){
  const wrap=document.createElement('div'); wrap.className='well';
  const h=document.createElement('h3');h.textContent=name+'｜'+metrics[key][0];wrap.append(h);
  for(const r of items){
   const label=names.find(n=>n[0]===r.mode)??String(r.mode);
   const line=document.createElement('div'), l=document.createElement('strong'), data=document.createElement('span');
   line.className='metric';l.textContent=label;const [value,width]=values(r,key);data.textContent=value;line.append(l,data);
   if(width!==null){
    const bar=document.createElement('div'); bar.className='bar'; bar.style.gridColumn='2';bar.setAttribute('aria-hidden','true');
    const s=document.createElement('span');s.style.width=Math.max(0,Math.min(100,width))+'%';bar.append(s);line.append(bar);
   }
   wrap.append(line);
  }
  root.append(wrap);
 }
}
$('metric').addEventListener('change',drawMetrics);
function faultSelected(){set('fault-info',index[$('fault-index').value][1]);}
$('fault-index').addEventListener('change',faultSelected);
bound('load-fault',()=>{
 const [type,id]=$('fault-index').value.split(':');
 if(type==='race'){$('race').value=id;renderEngine();$('register').focus();}
 else{$('ready-case').value=id;runReady();$('ready-run').focus();}
});
bound('export',()=>{
 const record={schema:'loading-portal-export/1',scope:'local synthetic fixture only',engine:store.audit(),inputs:[...inputs],readiness:[...readyRead]};
 const url=URL.createObjectURL(new Blob([fmt(record)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='Loading-FF-FS-fixture.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
restart();drawMetrics();faultSelected();runReady();
window.loadingLab=Object.freeze({readiness:()=>JSON.parse(JSON.stringify({lastRead,trace:readyRead})),engine:()=>JSON.parse(JSON.stringify({phase,latest,inputs,audit:store.audit()}))});
})();

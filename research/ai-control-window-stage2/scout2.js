(() => {
'use strict';
const idre=/^[A-Za-z0-9][A-Za-z0-9_.:-]{0,79}$/;
const risks=['NONE','LOW','HIGH','UNKNOWN'];
const keys=['id','name','purpose','how','conditions','caution','version','evidence','related','risk'];
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const short=(s,n=500)=>typeof s==='string'&&s.length<=n&&s.trim().length>0&&!/[\u0000-\u0008\u000b-\u001f]/.test(s);
const exact=(o,k)=>plain(o)&&Object.keys(o).length===k.length&&k.every(x=>Object.hasOwn(o,x));
const id=x=>typeof x==='string'&&idre.test(x);
function validate(doc){
 if(!exact(doc,['schema','hostId','version','records'])||doc.schema!=='acw-help@1'||!id(doc.hostId)||!short(doc.version,64)||!Array.isArray(doc.records)||doc.records.length>256) throw new TypeError('INVALID_HELP');
 const by=new Map();
 for(const r of doc.records){
  if(!exact(r,keys)||!id(r.id)||by.has(r.id)||!risks.includes(r.risk)||!keys.filter(k=>!['id','related','risk'].includes(k)).every(k=>short(r[k],k==='version'?64:500))||!Array.isArray(r.related)||r.related.length>16||!r.related.every(id)||new Set(r.related).size!==r.related.length) throw new TypeError('INVALID_RECORD');
  by.set(r.id,Object.freeze({...r,related:Object.freeze([...r.related])}));
 }
 for(const r of by.values())if(r.related.some(i=>i===r.id||!by.has(i)))throw new TypeError('INVALID_RELATED');
 return Object.freeze({hostId:doc.hostId,version:doc.version,lookup:k=>by.get(k),ids:Object.freeze([...by.keys()])});
}
const facts=['hidden','disabled','checked','expanded'];
function inspect(host,doc,target,hypotheses=[]){
 const d=validate(doc); if(!host?.querySelectorAll||host.getAttribute('data-acw-host')!==d.hostId)throw new TypeError('HOST_MISMATCH');
 const base={target:id(target)?target:null,operation:'READ_ONLY',recognition:'UNKNOWN',facts:[],registration:null,inferences:[]};
 if(!id(target))return base;
 const found=[...host.querySelectorAll('[data-acw-id]')].filter(el=>el.getAttribute('data-acw-id')===target&&el.closest('[data-acw-host]')===host);
 if(found.length!==1)return {...base,reason:found.length?'DUPLICATE_DOM_ID':'NO_DOM_TARGET'};
 const el=found[0], reg=d.lookup(target);
 const reading={hidden:!!el.closest('[hidden]')||getComputedStyle(el).visibility!=='visible'||!el.getClientRects().length,disabled:el.matches(':disabled')||el.getAttribute('aria-disabled')==='true',checked:el.matches('input[type=checkbox],input[type=radio]')?el.checked: el.getAttribute('role')==='switch' ? ({true:true,false:false})[el.getAttribute('aria-checked')]??null : null,expanded:el.getAttribute('aria-expanded')};
 const observations=facts.map(k=>({key:k,value:k==='expanded'?(reading[k]==='true'?true:reading[k]==='false'?false:null):reading[k],source:'DOM',meaning:'observed interface state only'}));
 const inferences=(Array.isArray(hypotheses)?hypotheses:[]).filter(x=>plain(x)&&x.target===target&&short(x.text,300)).slice(0,12).map(x=>({text:x.text,source:'INFERENCE',status:'UNVERIFIED'}));
 return {...base,recognition:reg?'REGISTERED':'DOM_ONLY',facts:observations,registration:reg?{source:'HOST_REGISTRY',version:d.version,record:reg}:null,inferences,analysis:'NOT_RUN'};
}
function mount({host,panel,doc,hypotheses=[]}){
 if(!panel||!host||host===panel||host.contains(panel))throw new TypeError('PANEL_MUST_BE_EXTERNAL');
 const d=validate(doc); inspect(host,doc,null);
 const add=(p,tag,value)=>{const n=document.createElement(tag);n.textContent=value;p.append(n);return n;};
 panel.replaceChildren(); add(panel,'p','読み取り専用｜DOM観測・登録情報・推論は別々に表示。実AI・実操作なし。');
 const select=add(panel,'select','');select.setAttribute('aria-label','スカウター対象'); const s=add(select,'option','対象を選択');s.value='';
 const level=add(panel,'select','');level.setAttribute('aria-label','ヘルプの深さ');
 ['初心者','詳細','開発者'].forEach((n,i)=>{add(level,'option',n).value=i;});
 const output=add(panel,'section','');output.setAttribute('aria-live','polite');
 function render(){
  const keep=select.value;
  const candidates=[...new Set([...d.ids,...[...host.querySelectorAll('[data-acw-id]')].map(el=>el.getAttribute('data-acw-id')).filter(id)])].sort();
  if(JSON.stringify([...select.options].slice(1).map(o=>o.value))!==JSON.stringify(candidates)){select.replaceChildren(s);for(const key of candidates){add(select,'option',d.lookup(key)?.name||key).value=key;}if(candidates.includes(keep))select.value=keep;}
  const r=inspect(host,doc,select.value,hypotheses); output.replaceChildren();
  add(output,'h3',({REGISTERED:'登録対象',DOM_ONLY:'DOMのみ・意味は不明',UNKNOWN:'対象不明'})[r.recognition]);
  if(r.reason)add(output,'p',r.reason);
  if(r.facts.length)add(output,'p','観測［DOM］ '+r.facts.map(f=>f.key+'='+String(f.value??'UNKNOWN')).join(' / '));
  if(r.registration){const {record:t}=r.registration;add(output,'p','登録情報［'+t.version+'］ '+t.purpose+'／'+t.how);if(+level.value>=1)add(output,'p',t.conditions+'／'+t.caution+'／リスク '+t.risk);if(+level.value>=2)add(output,'p','根拠：'+t.evidence+'／関連：'+t.related.join('、'));}
  for(const h of r.inferences)add(output,'p','推論［未確認］ '+h.text);
  return r;
 }
 select.addEventListener('change',render);level.addEventListener('change',render);
 const observer=new MutationObserver(render);observer.observe(host,{subtree:true,childList:true,attributes:true,attributeFilter:['data-acw-id','hidden','style','class','disabled','checked','aria-disabled','aria-expanded','aria-checked']});
 host.addEventListener('change',render,true);render();return {refresh:render,destroy(){observer.disconnect();host.removeEventListener('change',render,true);panel.replaceChildren();}};
}
globalThis.ACW2Help=Object.freeze({validate,inspect,mount});
})();

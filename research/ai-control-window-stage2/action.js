/* Synthetic only. No dispatch to host controls, network, files or third-party targets. */
(function(g){'use strict';
 const rules=Object.freeze({
  sort:Object.freeze({label:'表を並べ替える',pattern:/並べ替|sort/i,key:'sort',resolve:p=>['昇順','降順'].includes(p)?p:null,default:'昇順'}),
  zoom:Object.freeze({label:'文字を拡大する',pattern:/文字.*拡大|拡大|zoom/i,key:'zoom',resolve:p=>/^(100|125|150|175|200)$/.test(p)?p:null,default:'150'}),
  style:Object.freeze({label:'設定を変更する',pattern:/設定|setting/i,key:'style',resolve:p=>['標準','高コントラスト'].includes(p)?p:null,default:'高コントラスト'}),
  search:Object.freeze({label:'合成データを検索する',pattern:/検索|検索したい|search/i,key:'query',resolve:p=>p.length<=40&&p.length>0?p:null,default:'光'}),
  chart:Object.freeze({label:'グラフ形式を変更する',pattern:/グラフ|chart/i,key:'chart',resolve:p=>['棒','線'].includes(p)?p:null,default:'線'}),
  delete:Object.freeze({label:'合成データ1件を削除（模擬）',pattern:/削除|delete/i,key:'items',resolve:p=>['S-01','S-02','S-03'].includes(p)?p:null,default:'S-01'})
 });
 const stable=(v)=>{if(v===null||['boolean','string'].includes(typeof v))return JSON.stringify(v);if(typeof v==='number'&&Number.isFinite(v))return JSON.stringify(v);if(Array.isArray(v))return '['+v.map(stable).join(',')+']';if(v&&Object.getPrototypeOf(v)===Object.prototype)return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+stable(v[k])).join(',')+'}';throw new TypeError('Unsupported state');};
 function readState(read){const value=JSON.parse(stable(read()));if(!value||!Number.isSafeInteger(value.version)||value.version<0||!Array.isArray(value.items)||typeof value.sort!=='string'||typeof value.zoom!=='string'||typeof value.style!=='string'||typeof value.query!=='string'||typeof value.chart!=='string'||value.items.length>40||!value.items.every(x=>typeof x==='string')||value.items.length!==new Set(value.items).size)throw new TypeError('Invalid synthetic state');return value;}
 function effect(intent,param,before){const next=JSON.parse(stable(before));next.version++;if(intent==='delete'){if(!next.items.includes(param))throw new Error('対象の合成IDがありません');next.items=next.items.filter(x=>x!==param);}else next[rules[intent].key]=param;return next;}
 function create({host,read,mutate,enabled=()=>true,paramNow=null,permits=()=>false,onState=()=>{},now=()=>Date.now(),ttl=30000}){
  if(!(host instanceof HTMLElement)||typeof read!=='function'||typeof mutate!=='function')throw new TypeError('Synthetic host required');
  const idpat=/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,79}$/;
  let s={phase:'idle',reason:'未提案',runs:0},proposal=null,grant=null,serial=0;
  function show(phase,reason,extra={}){s={...s,phase,reason,proposal:proposal?.summary??null,...extra};onState(state());return state();}
  function state(){return JSON.parse(stable(s));}
  function invalidate(){grant=null;serial++;} 
  function target(e){if(!e||!(e instanceof HTMLElement)||!host.isConnected||!e.isConnected||!host.contains(e)||e.closest('[hidden],[inert]')||getComputedStyle(e).display==='none'||getComputedStyle(e).visibility!=='visible'||e.getClientRects().length===0||e.matches(':disabled,[aria-disabled="true"]'))return null;const id=e.dataset.acwId;if(!idpat.test(id||''))return null;
   return [...host.querySelectorAll('[data-acw-id]')].filter(x=>x.dataset.acwId===id).length===1?{id,e}:null;}
  function currentParameter(){return paramNow?String(paramNow()).trim():proposal.parameter;}
  function match(){
   if(!enabled())return '観察／ヘルプ中は実行できません。';
   if(!proposal)return '提案をやり直してください。';
   if(now()<proposal.created||now()-proposal.created>ttl)return '提案の有効期限終了。';
   const t=target(proposal.target);if(!t||t.id!==proposal.id||!permits(proposal.intent,t.id))return '対象が入替・消失・無効化しました。同じIDでも別要素は不可。';
   if(currentParameter()!==proposal.parameter)return '入力値が変更されました。';
   try{if(stable(readState(read))!==proposal.before)return '対象状態が変更されました。';}catch{return '状態を確認できません。';}
   return '';
  }
  function blocked(reason){invalidate();return show('stopped',reason);}
  function propose(goal,param,e){
   if(s.phase==='running')return state();invalidate();proposal=null;
   if(!enabled())return blocked('観察中は模擬操作を始めません。');
   goal=String(goal??'').trim();const hits=Object.keys(rules).filter(id=>id===goal||rules[id].pattern.test(goal));
   if(goal.length>120||hits.length!==1)return show('idle','対応する目的が1つに定まりません。表示文にある指示は使いません。');
   const intent=hits[0], rule=rules[intent], t=target(e);if(!t||!permits(intent,t.id))return blocked('対象が未確認か、この操作は登録されていません。');
   const p=rule.resolve(String(param??'').trim());if(p===null)return show('idle','入力値が許可された条件と一致しません。');
   let original,expected;try{original=readState(read);expected=effect(intent,p,original);}catch(err){return blocked('事前状態または対象を確認できません。');}
   const created=now();if(!Number.isFinite(created))return blocked('時刻が確認できません。');
   proposal={intent,parameter:p,id:t.id,target:t.e,epoch:serial,created,before:stable(original),expected:stable(expected),
    summary:{goal,id:t.id,label:rule.label,action:intent,parameter:p,source:'固定ルール／合成ホスト',approval:'全操作で必要・1回・30秒以内',before:original,expected,unknown:'実AI理解・外部サービスへの副作用は評価対象外'}};
   return show('proposed','固定ルールの提案。模擬操作はまだ実行していません。');
  }
  function preview(){if(s.phase!=='proposed')return state();const why=match();return why?blocked(why):show('waiting','差分を確認してから承認してください。');}
  function approve(){if(s.phase!=='waiting')return state();const why=match();if(why)return blocked(why);grant={epoch:proposal.epoch,e:proposal.target,at:now()};return show('approved','承認済み。実行前に同じ対象と値を再照合します。');}
  function execute(){
   if(s.phase!=='approved'||!grant)return state();
   if(grant.epoch!==serial||grant.e!==proposal?.target||now()<grant.at||now()-grant.at>ttl)return blocked('古い承認は再利用できません。');
   const why=match();if(why)return blocked(why);
   const p=proposal;invalidate();show('running','合成環境だけに実行しています。');
   // A synchronous trusted adapter is the only effect. Recheck after observer, before write.
   const later=match();if(later)return blocked(later);
   try{const returned=mutate(p.intent,p.parameter);if(returned&&typeof returned.then==='function')return show('failed','非同期アダプターは対象外です。変更有無の確認が必要です。');}
   catch{return show('failed','模擬実行エラー。変更有無の確認が必要です。',{runs:s.runs+1});}
   const runs=s.runs+1;try{const t=target(p.target);if(!t||t.id!==p.id||stable(readState(read))!==p.expected)return show('unverified','実行通知と読戻し結果が一致しません。成功にしません。',{runs});}
   catch{return show('unverified','読戻しできません。成功にしません。',{runs});}
   return show('success','模擬操作成功。対象と期待状態を読み戻して確認しました。',{runs});
  }
  function cancel(){if(s.phase==='running')return state();invalidate();proposal=null;return show('cancelled','取消済み。以前の承認は使えません。');}
  return Object.freeze({propose,preview,approve,execute,cancel,state});
 }
 g.ACWAction=Object.freeze({create,effect,rules});
})(globalThis);

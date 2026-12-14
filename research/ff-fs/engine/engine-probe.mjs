import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {createIIE, IIE_VERSION} from './iie.mjs';
const digest=createHash('sha256').update(readFileSync(new URL('./iie.mjs',import.meta.url))).digest('hex');
const rows=[];
const baseline={id:'A',instance:'A-node',generation:1,content:'original'};
const draft={targetId:'A',action:'SAVE',args:{list:[1,{v:'fixed'}]},destination:'fixture-A',rect:{x:2,y:4,width:80,height:20}};
const obs={hitId:'A',hitInstance:'A-node',ready:true};
function fixture(initial=[baseline]){
  let live=100;
  const e=createIIE({now:()=>live,initial,ttlMs:10});
  function selected(action='SAVE',fields={}){
    const x=e.register({...draft,action,...fields});
    assert.equal(x.status,'READY');return x.intent;
  }
  function allowed(action='SAVE'){
    const d=selected(action);
    if(d.risk>=3)assert.equal(e.confirm(d.id).status,'CONFIRMED');
    const p=e.prepare(d.id,obs);
    assert.equal(p.status,'ALLOW');return p;
  }
  return {e,selected,allowed,time(v){live=v;}};
}
function run(id, name, scope, fn){
  const f=fixture();
  let status='PASS',error=null,observed=null;
  try{observed=fn(f)??null;}catch(e){status='FAIL';error=String(e);}
  rows.push({id,name,scope,status,error,observed,trace:f.e.audit()});
}
const same=(x,s,r)=>{assert.equal(x.status,s);if(r)assert.equal(x.reason,r);return x;};
run('IIE-N01','閲覧は追加確認なし','NORMAL',({e,allowed})=>same(e.execute(allowed('VIEW').token),'EXECUTED').receipt);
run('IIE-N02','可逆編集は追加確認なし','NORMAL',({e,allowed})=>{same(e.execute(allowed('SELECT').token),'EXECUTED');return e.target('A');});
run('IIE-N03','保存前の明示確認','NORMAL',({e,selected})=>{const d=selected();same(e.prepare(d.id,obs),'HOLD','CONFIRM_REQUIRED');same(e.confirm(d.id),'CONFIRMED');const x=same(e.execute(e.prepare(d.id,obs).token),'EXECUTED');return same(e.acceptResult(x.receipt),'VERIFIED');});
run('IIE-N04','削除後確認','NORMAL',({e,allowed})=>{const x=same(e.execute(allowed('DELETE').token),'EXECUTED');assert.equal(e.target('A'),null);return same(e.acceptResult(x.receipt),'VERIFIED');});
run('IIE-F01','再照合後に世代変更','ABNORMAL',({e,allowed})=>{const x=allowed();same(e.replace({...baseline,generation:2}),'UPDATED');return same(e.execute(x.token),'CANCELLED','TARGET_CHANGED');});
run('IIE-F02','再照合後に内容変更','ABNORMAL',({e,allowed})=>{const x=allowed();same(e.replace({...baseline,generation:2,content:'different'}),'UPDATED');return same(e.execute(x.token),'CANCELLED','TARGET_CHANGED');});
run('IIE-F03','選択後の引数変更は固定コピーに影響しない','ABNORMAL',({e})=>{
  const args={list:[{v:'fixed'}]}, d=e.register({...draft,args}).intent;
  args.list[0].v='replace';d.args.list[0].v='replace-copy';
  assert.equal(e.intent(d.id).args.list[0].v,'fixed');
  e.confirm(d.id);const p=e.prepare(d.id,obs);const x=same(e.execute(p.token),'EXECUTED');
  assert.equal(x.receipt.args.list[0].v,'fixed');assert.throws(()=>{x.receipt.args.list[0].v='after';});return x.receipt;});
run('IIE-F04','宛先差替えは実行APIに入らない','ABNORMAL',({e,selected})=>{
  const d=selected();d.destination='other';e.confirm(d.id);
  const p=e.prepare(d.id,obs),x=same(e.execute(p.token,{args:d.args,destination:'other'}),'CANCELLED','EXECUTION_PROPOSAL_CHANGED');
  assert.equal(e.target('A').generation,1);same(e.execute(p.token),'REPLAY');return x;
});
run('IIE-F05','選択後に削除','ABNORMAL',({e,allowed})=>{const p=allowed();e.remove('A');return same(e.execute(p.token),'CANCELLED','TARGET_CHANGED');});
run('IIE-F06','同じ許可を再利用不可','ABNORMAL',({e,allowed})=>{const p=allowed('VIEW');e.execute(p.token);return same(e.execute(p.token),'REPLAY');});
run('IIE-F07','二重操作の準備を抑止','ABNORMAL',({e,selected})=>{const d=selected('VIEW');const p=e.prepare(d.id,obs);same(e.prepare(d.id,obs),'REPLAY');same(e.execute(p.token),'EXECUTED');return same(e.execute(p.token),'REPLAY');});
run('IIE-F08','別タブ相当の世代更新（同一インスタンスの合成対照）','ABNORMAL',({e,allowed})=>{const p=allowed(); e.replace({...baseline,generation:8,content:'tab update'});return same(e.execute(p.token),'CANCELLED','TARGET_CHANGED');});
run('IIE-F09','非同期処理の古い結果は現行結果と認めない','ABNORMAL',({e,allowed})=>{const x=e.execute(allowed().token); e.replace({...baseline,generation:3});return same(e.acceptResult(x.receipt),'STALE','TARGET_ADVANCED');});
run('IIE-F10','AI再生成相当の同じID別実体','ABNORMAL',({e,allowed})=>{const p=allowed(); e.replace({...baseline,generation:3,instance:'recreated'});return same(e.execute(p.token),'CANCELLED','TARGET_CHANGED');});
run('IIE-F11','同じ表示識別子でも別入力実体','ABNORMAL',({e,selected})=>{const d=selected('VIEW');return same(e.prepare(d.id,{...obs,hitInstance:'other'}),'CANCELLED','INPUT_TARGET_CHANGED');});
run('IIE-F12','時刻一致時点は期限失効','ABNORMAL',({e,allowed,time})=>{const p=allowed();time(110);return same(e.execute(p.token),'EXPIRED','EXPIRED');});
run('IIE-F13','意図の取消','ABNORMAL',({e,selected})=>{const d=selected('VIEW'),p=e.prepare(d.id,obs);same(e.cancel(d.id),'CANCELLED');return same(e.execute(p.token),'REPLAY');});
run('IIE-F14','別セッションの許可を持ち込まない','ABNORMAL',({e,allowed})=>{const p=allowed();return same(fixture().e.execute(p.token),'REPLAY');});
run('IIE-F15','許可を推測・再構成しない','ABNORMAL',({e,allowed})=>{const p=allowed();return same(e.execute({...p.token}),'REPLAY');});
run('IIE-F16','結果票の再処理なし','ABNORMAL',({e,allowed})=>{const r=e.execute(allowed().token).receipt;same(e.acceptResult(r),'VERIFIED');same(e.acceptResult({...r}),'UNKNOWN');return same(e.acceptResult(r),'DUPLICATE');});
run('IIE-F17','未確定UIで許可しない','ABNORMAL',({e,selected})=>{const d=selected('VIEW');same(e.prepare(d.id,{...obs,ready:false}),'HOLD','UI_NOT_READY');return same(e.prepare(d.id,obs),'ALLOW').status;});
run('IIE-F18','NaN／不明な重要度上書き／例外関数は拒否','ABNORMAL',({e})=>{same(e.register({...draft,args:{v:NaN}}),'INVALID');same(e.register({...draft,risk:1}),'INVALID');return same(e.register({...draft,args:{v:()=>true}}),'INVALID');});
run('IIE-F19','世代の巻戻しは拒否','ABNORMAL',({e})=>{same(e.replace({...baseline,generation:2}),'UPDATED');return same(e.replace({...baseline,generation:1}),'INVALID','MONOTONIC_GENERATION_REQUIRED');});
run('IIE-F20','処理時計が逆行すると保留','ABNORMAL',({e,allowed,time})=>{const p=allowed();time(90);same(e.execute(p.token),'HOLD','CLOCK_UNKNOWN');time(101);return same(e.execute(p.token),'EXECUTED').receipt;});
run('IIE-F21','期限時計が未確認なら停止','ABNORMAL',({e,allowed,time})=>{const p=allowed();time(NaN);return same(e.execute(p.token),'HOLD','CLOCK_UNKNOWN');});
run('IIE-F22','二つの操作IDで同時に同じ世代を許可しても二件目は停止','ABNORMAL',({e,allowed})=>{const a=allowed(),b=allowed();same(e.execute(a.token),'EXECUTED');return same(e.execute(b.token),'CANCELLED','TARGET_CHANGED');});
run('IIE-F23','同一世代の再構成と値だけの変更は認めない','ABNORMAL',({e,allowed})=>{const p=allowed('VIEW');same(e.replace({...baseline,instance:'different'}),'INVALID');return same(e.execute(p.token),'EXECUTED').receipt;});
run('IIE-F24','表示結果は照合ログから独立に確定','ABNORMAL',({e,allowed})=>{const r=e.execute(allowed().token).receipt;assert.equal(e.audit().filter(x=>x.status==='VERIFIED').length,0);return same(e.acceptResult(r),'VERIFIED');});
run('IIE-F25','丸めや型変換で識別を通さない','ABNORMAL',({e,selected})=>{const d=selected('VIEW');return same(e.prepare(d.id,{...obs,hitInstance:42}),'HOLD','OBSERVATION_UNKNOWN');});
run('IIE-F26','提案時の引数差替えと許可の空振り消費','ABNORMAL',({e,allowed})=>{const p=allowed(),x=same(e.execute(p.token,{args:{list:[0]},destination:'fixture-A'}),'CANCELLED','EXECUTION_PROPOSAL_CHANGED');assert.equal(e.target('A').generation,1);same(e.execute(p.token),'REPLAY');return x;});
run('IIE-N05','同一の実行提案は許容し、原本を使用','NORMAL',({e,allowed})=>{const p=allowed();return same(e.execute(p.token,{args:draft.args,destination:draft.destination}),'EXECUTED').receipt;});
const report={version:IIE_VERSION,engineSha256:digest,scope:'実行命令はNode内の合成メモリの記録のみ。外部副作用なし。',utc:new Date().toISOString(),node:process.version,rows,passed:rows.filter(r=>r.status==='PASS').length,total:rows.length};
writeFileSync(process.argv[2]||'IIE-AUTHOR-RAW.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({passed:report.passed,total:report.total,engineSha256:report.engineSha256,failure:rows.filter(r=>r.error).map(({id,error})=>({id,error}))}));
if(report.passed!==report.total)process.exitCode=1;

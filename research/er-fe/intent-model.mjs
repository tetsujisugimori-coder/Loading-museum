// Dependency-free research model. No effect callbacks, storage, or network code.
export const modes={A:'位置固定',B:'待機',C:'許容範囲',D:'対象再照合',E:'取消',F:'複合'};
export const risks=['閲覧・表示切替','取消可能な編集・選択','模擬保存・上書き・送信','模擬削除・公開'];
export const dimensions=['位置安定性','対象同一性','内容同一性','入力先整合性','世代整合性','操作継続性','実行内容整合性'];
export const progressAxes=['処理進捗率','処理主体','処理結果','成果物の生成','同一性・照合','保存','独立審査','利用可能性','正式受入','最終観測・鮮度','通信','停止・中断・再開'];
export const storageLayers=['完全性','整合性','原子性','永続性','最新性','復旧可能性'];
export const faults={
  none:'移動なし',subpixel:'0.25 px 移動',micro:'微小移動（2 px）',medium:'中程度移動（24 px）',large:'大きな移動（80 px以上）',animation:'アニメーション',scroll:'スクロール',resize:'サイズ変更',shift:'レイアウトシフト',missing:'対象消失',replacement:'同じ座標に別要素',cover:'被覆・表示と入力先の相違',empty:'押下位置に対象なし','same-id':'同じIDで別内容・別インスタンス',action:'同じ位置で別機能',deleted:'選択後に対象削除',generation:'選択後に世代更新',args:'確認後に実行引数変更',destination:'確認先と実行先の相違',race:'再照合後、実行直前に世代更新',ai:'AI再生成を模した差替え'};
const validRisk=x=>Number.isInteger(x)&&x>=1&&x<=4;
const validRect=r=>!!r&&['x','y','width','height'].every(k=>Number.isFinite(r[k]))&&r.width>0&&r.height>0;
const validRecord=x=>!!x&&validRisk(x.risk)&&validRect(x.rect)&&Number.isSafeInteger(x.generation)&&x.generation>0&&['instance','id','content','action','arg','destination'].every(k=>typeof x[k]==='string'&&x[k].length>0);
export function same(a,b){return !!a&&!!b&&['instance','id','content','generation','action','arg','destination','risk'].every(k=>a[k]===b[k]);}
export function compare(a,b,hit,continuous){
  const delta=validRect(a?.rect)&&validRect(b?.rect)?Math.max(...['x','y','width','height'].map(k=>Math.abs(a.rect[k]-b.rect[k]))):null;
  const rows=[delta===null?'UNKNOWN':delta===0?'PASS':'CHANGED',
    a&&b&&a.id===b.id&&a.instance===b.instance?'PASS':'FAIL',
    a&&b&&a.content===b.content?'PASS':'FAIL',
    a&&hit===a.instance?'PASS':'FAIL',a&&b&&a.generation===b.generation?'PASS':'FAIL',
    continuous?'PASS':'FAIL',
    a&&b&&['action','arg','destination','risk'].every(k=>a[k]===b[k])?'PASS':'FAIL'];
  return {delta,rows};
}
export function decide({intent,current,hit,continuous,mode,tolerance,settled,confirmed}){
  if(!intent) return {verdict:'HOLD',reason:'先に対象と操作を記録してください。'};
  const diff=compare(intent,current,hit,continuous);
  const result=(verdict,reason)=>({verdict,reason,...diff});
  if(!validRecord(intent)||(current!==null&&!validRecord(current))||!Object.hasOwn(modes,mode)||typeof continuous!=='boolean'||typeof confirmed!=='boolean'||typeof settled!=='boolean'||!Number.isFinite(tolerance)||tolerance<0||!(hit===null||(typeof hit==='string'&&hit.length>0))) return result('HOLD','入力観測の形式または重要度が未確認のため停止。');
  if(!continuous) return result('CANCEL','押下・解放の入力先が同じではありません。');
  const risk=Math.max(intent.risk,current?.risk??0);
  const matched=same(intent,current)&&diff.rows[3]==='PASS';
  if(risk>=3){
    if(!matched)return result('CANCEL','確認対象・操作・入力先が変わりました。確認を取り直してください。');
    if(!confirmed)return result('HOLD','この重要度では対象と引数を明示確認してください。');
  }
  if((mode==='B'||mode==='F')&&!settled)return result('WAIT','配置の安定待ち。自動実行せず、安定後にもう一度押してください。');
  if(mode==='C'&&(diff.delta===null||diff.delta>tolerance))return result('CANCEL','研究で設定した移動許容を超えています。');
  if(mode==='E'&&(diff.delta===null||diff.delta!==0||!matched))return result('CANCEL','位置または対象差分で取り消しました。');
  if((mode==='D'||mode==='F')&&!matched)return result('CANCEL','対象・内容・世代・操作・入力先を再照合できません。');
  if(mode==='F'&&risk>=2&&(diff.delta===null||diff.delta>tolerance))return result('CANCEL','複合制御：この重要度では移動許容を超えています。');
  if(!current||hit===null)return result('CANCEL','実際の押下先に操作対象がありません。');
  return result('ALLOW',matched?'対象と実操作が一致。':'比べるために意図と異なる実入力を合成台帳に記録。');
}

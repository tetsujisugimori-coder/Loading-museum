function setupConfirm(){
 const $=x=>document.getElementById(x),tx=(x,s)=>{$(x).textContent=s};
 const contracts={
 'apple-candidate':{version:'FT-GG apple candidate',text:'開室直後と表示後を別々に試す。キー、透明リンク、閉室後のフォーカスを記録。',cases:[['AP10-01','開室直後：透明な説明リンクは発火しない'],['AP10-02','表示後：Tabとクリック／タッチで1回だけ反応'],['AP10-03','閉じる→再開：開室ボタンへフォーカス復帰']]},
 'apple-prior':{version:'b9ce5f5462594a45d1e9ff7784ebed22bbc84ace',text:'確定前の状態を観察。再現しない場合は原因を推定しない。',cases:[['AP10-01','開室直後：透明な説明リンクへのイベントの有無'],['AP10-02','表示後：Tabとクリック／タッチの実際の操作先'],['AP10-03','閉じる→再開：フォーカスの移動']]},
 'mac-prior':{version:'3be6d1a20aca20005ce82bf1e8345a1b479ff9cb',text:'正式な計12試行は既存比較器の3回×2項目×2版を使用。下の票は観察の補助のみ。',cases:[['DN01','タイトル中央を1回だけ押して移動。点線→確定。'],['DN02','前面窓の閉じるボックスを1回だけ押す。']]},
 'mac-candidate':{version:'b9ce5f5462594a45d1e9ff7784ebed22bbc84ace',text:'正式な計12試行は既存比較器の3回×2項目×2版を使用。下の票は観察の補助のみ。',cases:[['DN01','タイトル中央を1回だけ押して移動。点線→確定。'],['DN02','前面窓の閉じるボックスを1回だけ押す。']]}
 };
 function sheet(){
  const target=$('target').value,c=contracts[target],list=$('checklist');tx('target-id','対象固定：'+c.version);tx('steps',c.text);list.replaceChildren();
  for(const [id,expect] of c.cases){
   const times=target.startsWith('mac')?3:1;
   for(let trial=1;trial<=times;trial++){
    const row=document.createElement('div');row.className='check-row';row.dataset.test=id;row.dataset.trial=trial;row.dataset.expect=expect;
    const heading=document.createElement('strong');heading.textContent=id+' #'+trial+'｜'+expect;
    const label=document.createElement('label');label.textContent='観察結果 ';const s=document.createElement('select');s.setAttribute('aria-label',id+' '+trial+'の観察結果');
    for(const [value,t] of [['NOT_TESTED','未実施'],['MATCH','期待と一致（本人申告）'],['MISMATCH','期待と異なる'],['UNKNOWN','不明']])s.add(new Option(t,value));label.append(s);
    const note=document.createElement('input');note.setAttribute('aria-label',id+' '+trial+'の観察メモ');note.placeholder='実結果・補足';note.maxLength=300;
    row.append(heading,document.createElement('br'),label,note);list.append(row)
   }
  }
  $('physical-json').value='';tx('sheet-status','現在の版の下書きです。結果は手動申告。');
 }
 $('target').onchange=sheet;$('clear-sheet').onclick=sheet;
 $('device').onchange=()=>{$('physical-json').value='';tx('sheet-status','環境変更。観察値を混ぜないよう新しい票にしました。');sheet()};
 $('device-info').oninput=()=>{$('physical-json').value=''};
 $('checklist').oninput=()=>{$('physical-json').value='';tx('sheet-status','変更後はJSONを作り直してください。')};
 $('record').onclick=()=>{
  const target=$('target').value,environment=$('device').value,version=contracts[target].version,detail=$('device-info').value.trim();
  const rows=[...$('checklist').children].map(el=>({test:el.dataset.test,trial:Number(el.dataset.trial),expected:el.dataset.expect,observed:el.querySelector('input').value.trim(),operatorStatus:el.querySelector('select').value}));
  if(rows.some(x=>x.operatorStatus!=='NOT_TESTED')&&(environment==='unspecified'||!detail)){tx('sheet-status','観察がある場合は環境とバージョンを指定してください。');return}
  $('physical-json').value=JSON.stringify({schema:'loading-observation-v1',target,version,environment,detail,scope:'manual-observation-only',formalPass:false,automaticUpload:false,recordedAt:new Date().toISOString(),rows},null,2);
  tx('sheet-status','JSON生成。保存と送信は本人が行い、正式合格にはなりません。')
 };
 const sampleButton=$('readiness-action');let state={visual:0,done:false,checked:false,started:false},cover;
 const s=()=>$('readiness-case').value,p=()=>$('readiness-policy').value;
 function facts(){const present=s()!=='no-dom',visible=present&&s()!=='parent-fade'&&s()!=='covered',layout=present&&s()!=='layout-move',input=present&&s()!=='painted-no-input'&&(p()==='unchecked'||visible&&layout),ready=visible&&layout&&input;return {present,visible,layout,input,ready}}
 function paint(){
   const f=facts(),stage=$('sample-stage'),layer=$('sample-layer'),action=sampleButton;
   stage.dataset.moved=String(s()==='layout-move');if(f.present&&!action.isConnected)layer.append(action);else if(!f.present&&action.isConnected)action.remove();layer.hidden=!f.present;layer.style.opacity=s()==='parent-fade'?'0':'1';action.disabled=!f.input;
   if(s()==='covered'&&!cover){cover=document.createElement('div');cover.textContent='覆うレイヤー（合成）';cover.style.cssText='grid-area:1 / 1;z-index:1;background:#3e5161;padding:1em';stage.append(cover);layer.style.gridArea='1 / 1'}
   if(s()!=='covered'&&cover){cover.remove();cover=null;layer.style.gridArea='auto'}
   const rows=[['DOMが存在',f.present],['視認できる条件',f.visible],['配置が確定',f.layout],['入力受付候補',f.input],['準備成立',f.ready],['処理完了（合成）',state.done],['結果確認（合成）',state.checked]];
   $('states').replaceChildren(...rows.map(([t,x])=>{const li=document.createElement('li');li.textContent=t+'：'+(x?'はい':'いいえ');return li}));
   $('display-pct').value=state.visual;tx('pct',state.visual+'%');tx('outcome',(state.started?'処理要求あり':'処理要求なし')+'｜'+(state.done?'処理完了（合成）':'処理未完了')+'｜'+(state.checked?'結果確認済み（合成）':'結果未確認'));
 }
 $('readiness-case').onchange=()=>{tx('readiness-answer','条件を切替。以前の結果とは区別してください。');paint()};$('readiness-policy').onchange=paint;
 $('settle').onclick=()=>{$('readiness-case').value='normal';tx('readiness-answer','表示と配置が安定する対照に切替');paint()};
 $('readiness-action').onclick=()=>{const f=facts();if(!f.input)return;state={visual:25,started:true,done:false,checked:false};tx('readiness-answer',f.ready?'合成の入力を受付。操作準備成立。':'失敗対照：見えないか動いていても入力が届いた。');paint()};
 $('progress-visual').onclick=()=>{state.visual=100;paint()};
 $('progress-actual').onclick=()=>{if(!state.started){tx('readiness-answer','先に合成処理を開始してください。');return}state.done=true;paint()};
 $('verify-result').onclick=()=>{if(!state.done){tx('readiness-answer','完了していないため結果未確認。');return}state.checked=true;paint()};
 $('readiness-reset').onclick=()=>{state={visual:0,done:false,checked:false,started:false};$('readiness-case').value='normal';$('readiness-policy').value='gated';tx('readiness-answer','操作・処理状態を初期化');paint()};
 $('old-kit').href=location.protocol==='file:'?'physical-kit/web/FT-GG-Devices.html':'FT-GG-Devices.html';$('old-kit').textContent='実機共通入口：Apple・Macintosh（PC/LANキット起動時）';
 tx('boot','操作版：新規試験は合成・手動記録。自動送信なし。');sheet();paint();
}

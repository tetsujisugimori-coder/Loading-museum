(()=>{
"use strict";
const choices=[
 ["lost","選択対象の消失",{exists:false}],
 ["wrong","誤選択",{actionId:"EX-B"}],
 ["stop","処理の停止",{processing:"paused",count:5}],
 ["timeout","タイムアウト",{processing:"timeout",count:5}],
 ["post100","進捗100%後の失敗",{result:"不一致"}],
 ["offline","通信切断",{online:false,processing:"waiting",count:5,evidence:null}],
 ["conflict","保存競合",{write:"競合",current:4}],
 ["late","古い結果の遅延到着",{resultGeneration:3}],
 ["missing","証拠の欠落",{evidence:false}],
 ["hash","ハッシュ不一致",{hash:"不一致"}],
 ["restore","復元失敗",{restore:"失敗"}],
 ["unknown","最新世代不明",{current:null}]
];
const base={targetId:"EX-A",actionId:"EX-A",exists:true,processing:"完了",count:10,total:10,result:"一致",online:true,write:"完了",witness:3,current:3,resultGeneration:4,expectedGeneration:4,evidence:true,hash:"一致",restore:"成功"};
const byId=new Map(choices.map(row=>[row[0],row]));
function evaluate(s){
 if(!s.exists)return "対象消失・操作を保留";
 if(s.actionId!==s.targetId)return "ID不一致・操作を拒否";
 if(!s.online)return "通信切断・原物の状態はUNKNOWN";
 if(s.processing==="paused")return "一時停止・成功ではない";
 if(s.processing==="timeout")return "期限超過・停止や回収の完了は別観測";
 if(s.resultGeneration!==s.expectedGeneration)return "旧試行の結果を不採用";
 if(s.result!=="一致")return "処理100%でも結果照合FAIL";
 if(s.current===null)return "最新世代UNKNOWN・確定停止";
 if(s.current!==s.witness || s.write==="競合")return "競合候補を隔離・上書きしない";
 if(s.evidence===false)return "必要な証拠なし・受入停止";
 if(s.hash!=="一致")return "ハッシュ不一致・同一性FAIL";
 if(s.restore!=="成功")return "復元FAIL・保存の成功とは別";
 return "合成対照一致・正式受入ではない";
}
const sel=document.getElementById("cx-fault");if(!sel)return;const state=document.getElementById("cx-fault-state"),answer=document.getElementById("cx-fault-answer"),
 btn=document.getElementById("cx-fault-mode");let injected=true;
for(const [id,label] of choices)sel.add(new Option(label,id));
function draw(){const item=byId.get(sel.value),s={...base,...(injected?item[2]:{})};answer.textContent=evaluate(s);btn.textContent=injected?"同条件の正常対照へ":"故障を注入する";btn.setAttribute("aria-pressed",String(injected));state.replaceChildren();
 for(const [k,v] of [["選択／実行ID",s.exists?s.targetId+" / "+s.actionId:"選択対象なし"],["処理件数",s.count+" / "+s.total+" 件（"+Math.floor(s.count/s.total*100)+"%）"],["処理状態",s.processing==="paused"?"一時停止":s.processing==="timeout"?"タイムアウト":s.processing==="waiting"?"待機中":s.processing],["結果照合",s.resultGeneration!==s.expectedGeneration?"旧試行 "+s.resultGeneration+" → 現在 "+s.expectedGeneration:s.processing==="完了"?s.result:"未完了"],["接続／証拠",!s.online?"オフライン／未観測":s.evidence?"接続／あり":"接続／証拠なし"],["書込み／最新世代",s.write+" / "+(s.current??"UNKNOWN")],["同一性／復元",s.evidence===true?s.hash+" / "+s.restore:"UNKNOWN"]]){
 const dt=document.createElement("dt"),dd=document.createElement("dd");dt.textContent=k;dd.textContent=v;state.append(dt,dd);}
}
sel.addEventListener("change",()=>{injected=true;draw()});btn.addEventListener("click",()=>{injected=!injected;draw()});draw();
})();

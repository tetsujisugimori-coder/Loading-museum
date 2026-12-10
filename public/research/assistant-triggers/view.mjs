import {decide,events,initial} from "./trigger.mjs";
const $=id=>document.getElementById(id);
let state=initial(), at=0;
const labels={hidden:"非表示",explicit:"明示呼び出し","opt-out":"介入拒否",manual:"呼び出しのみ",busy:"作業中",reading:"手順参照中","no candidate":"該当なし",cooldown:"間隔の制限",duplicate:"同じ案内の抑制",automatic:"自動案内",invalid:"不正な入力"};
for(const [kind,[label]] of Object.entries(events)){
 const row=document.createElement("label"), input=document.createElement("input");
 input.type="checkbox"; input.value=kind; row.append(input,label); $("events").append(row);
}
$("send").addEventListener("click",()=>{
 const kindList=[...$("events").querySelectorAll("input:checked")].map(x=>x.value);
 const mode=document.querySelector('[name=mode]:checked').value;
 const result=decide(state,kindList,{mode, at,busy:$("busy").checked, hidden:$("hide").checked});
 state=result.state;
 $("caption").textContent=result.kind?events[result.kind][2]:"この試行では案内しません。";
 const row=document.createElement("li"); row.textContent=`${at}秒｜${mode}｜${kindList.map(x=>events[x][0]).join("＋")||"入力なし"} → ${labels[result.reason]}${result.kind?"： "+events[result.kind][0]:""}`;
 $("log").prepend(row);
 if($("log").children.length>12) $("log").lastElementChild.remove();
});
$("hide").addEventListener("change",()=>{if($("hide").checked)$("caption").textContent="案内を非表示にしました。";});
$("tick").addEventListener("click",()=>{$("clock").textContent=`${at+=5}秒`;});
$("reset").addEventListener("click",()=>{
 state=initial(); at=0;
 $("clock").textContent="0秒"; $("log").replaceChildren(); $("caption").textContent="案内はまだありません。";
 document.querySelectorAll('input[type="checkbox"]').forEach(x=>{x.checked=false;});
 document.querySelector('[value=manual]').checked=true;
});


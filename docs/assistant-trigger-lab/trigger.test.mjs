import test from "node:test";
import assert from "node:assert/strict";
import {decide,initial} from "../../public/research/assistant-triggers/trigger.mjs";
const fresh=()=>initial();
const run=(batch,args={},state=fresh())=>decide(state,batch,{mode:"gentle",at:0,...args});
for(const [label,batch,args,want,kind=null,state=fresh()] of [
["manual refuses spontaneous help",["error"],{mode:"manual"},"manual"],
["manual honors explicit request",["request"],{mode:"manual"},"explicit","request"],
["error outranks stalled and repeated",["repeat","error","stuck"],{},"automatic","error"],
["order independent",["stuck","error","repeat"],{},"automatic","error"],
["first suppressed in gentle",["first"],{},"no candidate"],
["first shown in opt-in historical",["first"],{mode:"historical"},"automatic","first"],
["focused tasks suppressed",["error"],{busy:true},"busy"],
["reading suppresses other spontaneous help",["error","help"],{},"reading"],
["hidden suppresses even explicit action",["request"],{hidden:true},"hidden"],
["refusal preempts spontaneous help",["error","reject"],{},"opt-out"],
["reject persists independent of current event",["error"],{},"opt-out",null,{...fresh(),blocked:true}],
["explicit request may still be chosen after refusal",["request"],{},"explicit","request",{...fresh(),blocked:true}],
["unknown events cannot inject action",["__proto__","constructor","network"],{},"no candidate"],
["elapsed minimum not met",["error"],{at:14999},"cooldown",null,{...fresh(),lastAuto:0,lastKind:"repeat",lastKindAt:0}],
["exact boundary",["error"],{at:15000},"automatic","error",{...fresh(),lastAuto:0,lastKind:"repeat",lastKindAt:0}],
["same-kind cooldown longer",["error"],{at:15000},"duplicate",null,{...fresh(),lastAuto:0,lastKind:"error",lastKindAt:0}],
["refusal plus explicit request retains preference",["reject","request"],{},"explicit","request"],
["malformed clock rejects",["error"],{at:-1},"invalid"],
]){
 test(label,()=>{const r=run(batch,args,state);assert.equal(r.reason,want);assert.equal(r.kind,kind);
 if(batch.includes("reject"))assert.equal(r.state.blocked,true);
 });
}

export const events=Object.freeze({
 request:["呼び出し",100,"比較カードを開いて、現在画面の操作を選べます。"],
 error:["エラー",90,"同じ操作を繰り返す前に、表示された理由と戻し方を確認できます。"],
 cancel:["取消",75,"確定前に戻りました。続きを選べます。"],
 stuck:["操作の停滞",70,"次の一手だけ確認しますか？"],
 repeat:["同じ操作を繰り返す",65,"別の操作方法も確認できます。"],
 undiscovered:["機能の未発見",55,"まだ試していない機能があります。"],
 first:["初回利用",40,"最初の操作を一つだけ紹介できます。"],
 screen:["画面の切替",30,"この画面の手順も開けます。"],
 feature:["機能の切替",29,"この機能の手順を確認できます。"],
 finished:["操作の完了",20,"次の操作を選べます。"],
 help:["ヘルプ参照",10,"手順を見ている間は案内を控えます。"],
 reject:["介入拒否",0,"自動案内を停止しました。"],
});
export function initial(){return {blocked:false,lastAuto:null,lastKind:null,lastKindAt:null};}
export function decide(state, batch, {mode="manual", at=0, busy=false, hidden=false}={}){
 if(!["manual","gentle","historical"].includes(mode)||!Number.isSafeInteger(at)||at<0||at<(state.lastAuto??0)) return {state,reason:"invalid",kind:null};
 const kinds=[...new Set(batch.filter(x=>Object.hasOwn(events,x)))];
 const stop=kinds.includes("reject");
 state=stop?{...state,blocked:true}:state;
 const silent=reason=>({state,reason,kind:null});
 if(hidden) return silent("hidden");
 if(kinds.includes("request")) return {state,reason:"explicit",kind:"request"};
 if(stop||state.blocked) return silent("opt-out");
 if(mode==="manual") return silent("manual");
 if(busy) return silent("busy");
 if(kinds.includes("help")&&mode==="gentle") return silent("reading");
 const pool=kinds.filter(kind=>kind!=="help"&&(mode==="historical"||events[kind][1]>=55)).sort((a,b)=>events[b][1]-events[a][1]);
 if(!pool.length) return silent("no candidate");
 const gap=mode==="historical"?3000:15000;
 if(at-(state.lastAuto??-Infinity)<gap) return silent("cooldown");
 const kind=pool[0];
 if(kind===state.lastKind&&at-state.lastKindAt<gap*2) return silent("duplicate");
 return {state:{...state,lastAuto:at,lastKind:kind,lastKindAt:at},reason:"automatic",kind};
}


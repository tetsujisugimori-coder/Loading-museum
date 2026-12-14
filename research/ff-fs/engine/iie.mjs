/** IIE 0.1: single-realm sandbox simulator. No callbacks for operation execution. */
export const IIE_VERSION = '0.1.0';
export const IIE_ACTIONS = Object.freeze({VIEW:1, SELECT:2, SAVE:3, OVERWRITE:3, SEND:3, DELETE:4, PUBLISH:4});
export function createIIE({now=()=>Date.now(),ttlMs=10000,initial=[]}={}) {
  if (typeof now!=='function'||!Number.isSafeInteger(ttlMs)||ttlMs<1||ttlMs>300000||!Array.isArray(initial)) throw new TypeError('Invalid IIE configuration');
  const records=new Map(), high=new Map(), intents=new Map(), tokenBook=new WeakMap(), receipts=new WeakMap(), journal=[];
  let sequence=0, lastTime=-1;
  const plain=v=>v!==null&&typeof v==='object'&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
  const positive=v=>Number.isSafeInteger(v)&&v>=0;
  const word=v=>typeof v==='string'&&v.length>0&&v.length<=1024;
  const own=(o,k)=>Object.hasOwn(o,k);
  const fields=(o,allowed,required=allowed)=>plain(o)&&Reflect.ownKeys(o).every(k=>typeof k==='string'&&allowed.includes(k)&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'))&&required.every(k=>own(o,k));
  const clone=v=>JSON.parse(JSON.stringify(v));
  const freezeTree=v=>{if(v!==null&&typeof v==="object"){Object.values(v).forEach(freezeTree);Object.freeze(v);}return v;};
  function jsonValue(v, depth=0) {
    if (depth>8) throw new TypeError('argument depth');
    if (v===null || typeof v==='boolean' || (typeof v==='string'&&v.length<=4096) || (typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0))) return v;
    if (Array.isArray(v) && v.length<=64 && Reflect.ownKeys(v).length===v.length+1) {
      const result=[];
      for(let i=0;i<v.length;i++) {
        const d=Object.getOwnPropertyDescriptor(v,i);
        if(!d||!own(d,'value')) throw new TypeError('argument array');
        result.push(jsonValue(d.value,depth+1));
      }
      return result;
    }
    if (plain(v)) {
      const names=Reflect.ownKeys(v).sort();
      if (names.length>64) throw new TypeError('argument size');
      const result=Object.create(null);
      for (const k of names) {
        const d=Object.getOwnPropertyDescriptor(v,k);
        if (!word(k)||['__proto__','prototype','constructor'].includes(k)||!own(d,'value')) throw new TypeError('argument key');
        result[k]=jsonValue(d.value,depth+1);
      }
      return result;
    }
    throw new TypeError('argument value');
  }
  const capture=()=>{const t=now(); if(!positive(t)||t<lastTime)return null;lastTime=t;return t;};
  const targetKeys=['id','instance','generation','content'];
  const validTarget=s=>fields(s,targetKeys)&&word(s.id)&&word(s.instance)&&positive(s.generation)&&word(s.content);
  const policy=r=>r===1?'F-READ':r===2?'F-REVERSIBLE':r===3?'F-MUTATION':'F-IRREVERSIBLE';
  const match=(a,b)=>!!a&&!!b&&targetKeys.every(k=>a[k]===b[k]);
  function log(t,id,status,phase,reason,extra={}){
    const row=Object.freeze({seq:++sequence,t,id,status,phase,reason,...extra});
    journal.push(row); return {status,reason,...extra};
  }
  function terminal(e,t,status,reason){
    e.phase=status; return log(t,e.id,status,'terminal',reason);
  }
  function checkLive(e,t,opts={}) {
    if(!e) return 'UNKNOWN_INTENT';
    if(t===null) return 'CLOCK_UNKNOWN';
    if(t>=e.expiresAt) return 'EXPIRED';
    if(e.phase==='CANCELLED'||e.phase==='EXPIRED') return 'REPLAY';
    if(e.phase==='EXECUTED'||(e.phase==='PREPARED'&&!opts.prepared)) return 'REPLAY';
    if(!match(e.target,records.get(e.target.id))) return 'TARGET_CHANGED';
    return null;
  }
  function stop(e,t,reason,stage) {
    if(!e || reason==='REPLAY'||reason==='CLOCK_UNKNOWN') return log(t,e?.id??null,reason==='REPLAY'?'REPLAY':'HOLD',stage,reason);
    return terminal(e,t,reason==='EXPIRED'?'EXPIRED':'CANCELLED',reason);
  }
  function saveFixture(s){const c=clone(s);records.set(c.id,c);high.set(c.id,c.generation);}
  for(const s of initial){ if(!validTarget(s)||high.has(s.id)) throw new TypeError('Invalid/duplicate initial target'); saveFixture(s); }
  const api={
    target(id){const s=records.get(id); return s?clone(s):null;},
    register(input){
      const t=capture();
      if(t===null) return log(t,null,'HOLD','register','CLOCK_UNKNOWN');
      const keys=['targetId','action','args','destination','rect'];
      if(!fields(input,keys,keys.slice(0,4))||!word(input.targetId)||!word(input.action)||!own(IIE_ACTIONS,input.action)||!word(input.destination)) return log(t,null,'INVALID','register','INTENT_SHAPE');
      let args, encoded, rect=null;
      try{
        args=jsonValue(input.args); encoded=JSON.stringify(args);
        if(encoded.length>16384) throw new TypeError('argument size');
        if (own(input,'rect')) {
          const r=input.rect, ks=['x','y','width','height'];
          if(!fields(r,ks)||!ks.every(k=>Number.isFinite(r[k]))||r.width<=0||r.height<=0) throw new TypeError('rect');
          rect=clone(r);
        }
      }catch{return log(t,null,'INVALID','register','VALUE_OR_GEOMETRY');}
      const target=records.get(input.targetId);
      if(!target) return log(t,null,'HOLD','register','TARGET_ABSENT');
      if(!Number.isSafeInteger(t+ttlMs)) return log(t,null,'HOLD','register','CLOCK_RANGE');
      const id='intent-'+(sequence+1), risk=IIE_ACTIONS[input.action];
      const e={id,risk,policy:policy(risk),target:clone(target),action:input.action,args:clone(args),destination:input.destination,rect, selectedAt:t,expiresAt:t+ttlMs,confirmedAt:null,recheckedAt:null,executedAt:null,phase:'READY'};
      intents.set(id,e);
      log(t,id,'READY','register','INTENT_RECORDED',{risk,policy:e.policy});
      return {status:'READY',intent:clone(e)};
    },
    confirm(id){
      const t=capture(),e=intents.get(id),err=checkLive(e,t);
      if(err) return stop(e,t,err,'confirm');
      if(e.risk<3) return log(t,id,'READY','confirm','NOT_REQUIRED');
      if(e.confirmedAt!==null) return log(t,id,'CONFIRMED','confirm','ALREADY_CONFIRMED');
      e.confirmedAt=t;
      return log(t,id,'CONFIRMED','confirm','EXPLICIT_CONFIRMATION');
    },
    prepare(id,obs){
      const t=capture(),e=intents.get(id),err=checkLive(e,t);
      if(err) return stop(e,t,err,'prepare');
      if(!fields(obs,['hitId','hitInstance','ready'])||typeof obs.ready!=='boolean'||
          !(obs.hitId===null||word(obs.hitId))||!(obs.hitInstance===null||word(obs.hitInstance)))
        return log(t,id,'HOLD','prepare','OBSERVATION_UNKNOWN');
      if(!obs.ready) return log(t,id,'HOLD','prepare','UI_NOT_READY');
      if(obs.hitId!==e.target.id||obs.hitInstance!==e.target.instance) return terminal(e,t,'CANCELLED','INPUT_TARGET_CHANGED');
      if(e.risk>=3&&e.confirmedAt===null) return log(t,id,'HOLD','prepare','CONFIRM_REQUIRED');
      e.recheckedAt=t;
      e.phase='PREPARED';
      const token=Object.freeze({});
      tokenBook.set(token,e);
      log(t,id,'ALLOW','prepare','RECHECKED',{risk:e.risk});
      return {status:'ALLOW',token,expiresAt:e.expiresAt};
    },
    cancel(id){
      const t=capture(),e=intents.get(id),err=checkLive(e,t,{prepared:true});
      if(err) return stop(e,t,err,'cancel');
      return terminal(e,t,'CANCELLED','REQUESTED');
    },
    replace(s){
      const t=capture(); if(t===null)return log(t,null,'HOLD','fixture','CLOCK_UNKNOWN');
      if(!validTarget(s)||(high.has(s.id)&&s.generation<=high.get(s.id)))return log(t,null,'INVALID','fixture','MONOTONIC_GENERATION_REQUIRED');
      saveFixture(s); return log(t,null,'UPDATED','fixture','SYNTHETIC_TARGET_UPDATED');
    },
    remove(id){
      const t=capture(); if(t===null)return log(t,null,'HOLD','fixture','CLOCK_UNKNOWN');
      if(!word(id)||!records.has(id))return log(t,null,'HOLD','fixture','TARGET_ABSENT');
      records.delete(id);return log(t,null,'UPDATED','fixture','SYNTHETIC_TARGET_REMOVED');
    },
    execute(token,proposal){
      const t=capture(), e=tokenBook.get(token);
      if(!e)return log(t,null,'REPLAY','execute','UNKNOWN_OR_CONSUMED_PERMIT');
      if(t===null)return log(t,e.id,'HOLD','execute','CLOCK_UNKNOWN');
      tokenBook.delete(token);
      const err=checkLive(e,t,{prepared:true});
      if(err) return stop(e,t,err,'execute');
      if(e.phase!=='PREPARED')return terminal(e,t,'CANCELLED','PERMIT_STATE_MISMATCH');
      if(proposal!==undefined){
        let sameProposal=false;
        try {
          sameProposal=fields(proposal,['args','destination'])&&proposal.destination===e.destination&&
            JSON.stringify(jsonValue(proposal.args))===JSON.stringify(e.args);
        }catch{}
        if(!sameProposal)return terminal(e,t,'CANCELLED','EXECUTION_PROPOSAL_CHANGED');
      }
      const curr=records.get(e.target.id);
      if(!match(e.target,curr))return terminal(e,t,'CANCELLED','CAS_MISMATCH');
      // Atomic within one JavaScript agent: no await, DOM, user callback, IO, or storage between CAS and simulated commit.
      let after=curr;
      if(e.action==='DELETE') {records.delete(curr.id);after=null;}
      else if(e.risk>=2){
        if(curr.generation===Number.MAX_SAFE_INTEGER)return terminal(e,t,'CANCELLED','GENERATION_RANGE');
        after={...curr,generation:curr.generation+1};
        saveFixture(after);
      }
      e.phase='EXECUTED'; e.executedAt=t;
      const payload={operationId:e.id,action:e.action,args:clone(e.args),destination:e.destination,previousGeneration:curr.generation,resultGeneration:after?.generation??null,simulated:true};
      const receipt=freezeTree(payload);
      receipts.set(receipt,{id:e.id,targetId:curr.id,after:after?clone(after):null,high:high.get(curr.id),seen:false});
      log(t,e.id,'EXECUTED','execute','SYNTHETIC_ONLY',{risk:e.risk,resultGeneration:payload.resultGeneration});
      return {status:'EXECUTED',receipt};
    },
    acceptResult(receipt){
      const t=capture(), r=receipts.get(receipt);
      if(t===null)return log(t,r?.id??null,'HOLD','result','CLOCK_UNKNOWN');
      if(!r)return log(t,null,'UNKNOWN','result','UNRECOGNIZED_RECEIPT');
      if(r.seen)return log(t,r.id,'DUPLICATE','result','RESULT_ALREADY_OBSERVED');
      r.seen=true;
      const cur=records.get(r.targetId);
      if(high.get(r.targetId)!==r.high||!(r.after?match(r.after,cur):!cur))return log(t,r.id,'STALE','result','TARGET_ADVANCED');
      return log(t,r.id,'VERIFIED','result','SYNTHETIC_RECEIPT_MATCH');
    },
    audit(){return clone(journal);},
    intent(id){const e=intents.get(id);return e?clone(e):null;}
  };
  return Object.freeze(api);
}

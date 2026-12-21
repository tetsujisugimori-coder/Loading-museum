// Shared, host-controlled component API. No gallery DOM, globals, RAF, or network.
import {works} from './catalog.mjs';
import {createModels as legacy} from './legacy.mjs';
import {createModels as wave2} from './wave2.mjs';
import {createModels as createWave3} from './wave3.mjs';
import wave4 from './wave4.mjs';

export const WIDTH=480, HEIGHT=260;
const freeze=o=>{if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o)}return o};
export const catalog=freeze(works);
const byKey=new Map(catalog.map(w=>[w.key,w]));
const unit=x=>{if(typeof x!=='number'||!Number.isFinite(x))throw new TypeError('Expected a finite number');return Math.max(0,Math.min(1,x))};
function browserCanvas(w,h){if(typeof document==='undefined')throw new Error('Provide options.createCanvas in non-browser hosts');const c=document.createElement('canvas');c.width=w;c.height=h;return c}

export function createComponent(key,{createCanvas=browserCanvas}={}){
 const meta=byKey.get(key);
 if(!meta)throw new RangeError('Unknown animation key: '+key);
 let param=meta.default_param,mode=meta.default_mode,extra=meta.extra?.default,time=meta.default_time,disposed=false,model,render,owned=new Set(),gls=new Set(),savedCutaway=param;
 let wave3=meta.family==='wave3'?createWave3():null;
 const makeCanvas=(w,h)=>{const canvas=createCanvas(w,h);if(!canvas||typeof canvas.getContext!=='function')throw new TypeError('createCanvas must return a canvas');canvas.width=w;canvas.height=h;owned.add(canvas);return canvas};
 const active=()=>{if(disposed)throw new Error('Component disposed')};
 const old=meta.family==='legacy'||meta.family==='wave2';
 const seq=()=>key==='slice'&&[1,2,3].includes(mode);
 const modeValid=v=>meta.modes.some(m=>m.value===v);
 function releaseOwned(){for(const gl of gls)try{gl.getExtension?.('WEBGL_lose_context')?.loseContext()}catch{}gls.clear();owned.clear()}
 function construct(){
  if(old){model=(meta.family==='legacy'?legacy(makeCanvas,gl=>gls.add(gl)):wave2(makeCanvas))[key]();model.reset?.(param);if(mode!==null)model.setMode?.(mode);if(extra!==undefined)model.setExtra?.(extra)}
  else if(meta.family==='wave4')render=wave4.create(key,makeCanvas);
 }
 function reset(){
  active();param=meta.default_param;mode=meta.default_mode;extra=meta.extra?.default;time=meta.default_time;savedCutaway=param;
  if(old){model.reset?.(param);if(mode!==null)model.setMode?.(mode);if(extra!==undefined)model.setExtra?.(extra)}
  else if(meta.family==='wave4'){releaseOwned();render=wave4.create(key,makeCanvas)}
 }
 function setParam(value){active();param=unit(value);if(key==='slice'||key==='depth')time=0;return param}
 function setMode(value){active();if(!modeValid(value))throw new RangeError('Unsupported mode: '+value);const prior=mode;mode=value;
  if(model?.setMode)model.setMode(value);
  if(key==='slice'){if(seq()){if(prior===0||prior===4)savedCutaway=param;param=0}else if([1,2,3].includes(prior))param=savedCutaway;time=0}
  return mode
 }
 function action(){active();if(old)model.action?.(param);else{const i=meta.modes.findIndex(m=>m.value===mode);setMode(meta.modes[(i+1)%meta.modes.length].value)}}
 function draw(ctx,dt=0){active();if(!Number.isFinite(dt)||dt<0||dt>1)throw new RangeError('dt must be seconds in [0,1]; subdivide longer intervals');ctx.save();try{time+=dt;if(old)model.draw(ctx,dt,param);else if(meta.family==='wave3')wave3.draw(key,ctx,time,param,mode,makeCanvas);else render(ctx,time,param,mode)}finally{ctx.restore()}}
 function point(name,x,y){active();if(!Number.isFinite(x)||!Number.isFinite(y))throw new TypeError('Invalid point');const fn=model?.[name];if(fn){fn.call(model,Math.max(0,Math.min(WIDTH,x)),Math.max(0,Math.min(HEIGHT,y)));return true}return false}
 function inspect(){active();return {key,recordId:meta.record_id,param,mode,extra,time,layer:seq()?wave3.sectionLayer(time,param,mode)+1:null,layerCount:seq()?wave3.sectionCount(mode):null,renderMode:model?.renderMode??'Canvas 2D',modelState:model?.state?.()}}
 construct();
 return Object.freeze({meta,width:WIDTH,height:HEIGHT,draw,step(ctx){draw(ctx,seq()?1/1.4+1e-8:.2)},reset,action,setParam,setMode,setExtra(value){active();if(!meta.extra)throw new RangeError('No secondary parameter');extra=unit(value);model.setExtra(extra);return extra},pointer(x,y){return point('pointer',x,y)},startDrag(x,y){return point('startDrag',x,y)},drag(x,y){return point('drag',x,y)},endDrag(moved=false,cancelled=false){active();if(!model?.endDrag)return false;model.endDrag(!!moved,!!cancelled);return true},inspect,dispose(){if(disposed)return;disposed=true;releaseOwned();model=null;render=null;wave3=null}});
}

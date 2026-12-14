/* App-local windows: no requestPictureInPicture, no fullscreen API. */
(function(g){'use strict';
function mount(els){
 const order=[...els];function front(el){const i=order.indexOf(el);if(i>=0)order.splice(i,1);order.push(el);order.forEach((w,j)=>w.style.zIndex=String(30+j));}
 const map=new Map();
 const inside=(x,a,b)=>Math.max(a,Math.min(b,x)),finite=x=>typeof x==='number'&&Number.isFinite(x);
 for(const el of els){
  const head=el.querySelector('[data-grip]');const name=el.dataset.window;
  const state={x:18,y:90,w:370,h:420,pinned:false,mode:'dock',alpha:100};let drag=null;
  function render(){
   const limW=Math.max(120,Math.min(640,innerWidth-18)),limH=Math.max(120,innerHeight-24);
   state.w=inside(state.w,Math.min(250,limW),limW);state.h=inside(state.h,Math.min(220,limH),limH);
   state.x=inside(state.x,6,Math.max(6,innerWidth-state.w-6));state.y=inside(state.y,6,Math.max(6,innerHeight-state.h-12));
   el.dataset.windowMode=state.mode;el.hidden=state.mode==='hidden';el.dataset.pinned=String(state.pinned);
   el.style.setProperty('--panel-alpha',String(state.alpha/100));
   Object.assign(el.style,{left:state.x+'px',top:state.y+'px',width:state.w+'px',height:state.h+'px'});
   for(const b of el.querySelectorAll('[data-win="pin"]'))b.setAttribute('aria-pressed',String(state.pinned));
  }
  function action(a){if(a==='pin')state.pinned=!state.pinned;
    else if(a==='grow')state.w+=36,state.h+=35;
    else if(a==='shrink')state.w-=36,state.h-=35;
    else if(a==='max')state.mode=state.mode==='max'?'dock':'max';
    else if(a==='hide')state.mode='hidden';
    else if(a==='float')state.mode=state.mode==='float'?'dock':'float';
    else if(a==='dock')state.mode='dock';
    else if(a==='dim')state.alpha=state.alpha===100?85:100;
    front(el);render();
  }
  const open=()=>{state.mode='dock';front(el);render();};
  const load=x=>{if(!x||typeof x!=='object')throw new Error('Invalid window settings');
    for(const k of ['x','y','w','h','alpha'])if(!finite(x[k]))throw new Error('Invalid window geometry');
    if(!['dock','float','max','hidden'].includes(x.mode)||typeof x.pinned!=='boolean'||x.alpha<65||x.alpha>100)throw new Error('Invalid window settings');
    Object.assign(state,{x:x.x,y:x.y,w:x.w,h:x.h,alpha:x.alpha,mode:x.mode,pinned:x.pinned});render();};
  el.addEventListener('pointerdown',()=>front(el));
  el.addEventListener('click',ev=>{const a=ev.target.closest('[data-win]');if(a)action(a.dataset.win);});
  head.addEventListener('pointerdown',ev=>{if(state.mode!=='float'||state.pinned||ev.button!==0||ev.target.closest('button'))return;drag={id:ev.pointerId,dx:ev.clientX-state.x,dy:ev.clientY-state.y};head.setPointerCapture?.(ev.pointerId);});
  head.addEventListener('pointermove',ev=>{if(!drag||drag.id!==ev.pointerId)return;state.x=ev.clientX-drag.dx;state.y=ev.clientY-drag.dy;render();});
  function end(ev){if(!drag||drag.id!==ev.pointerId)return;drag=null;if(state.x<24)state.x=6;else if(innerWidth-(state.x+state.w)<24)state.x=innerWidth-state.w-6;if(state.y<24)state.y=6;render();}
  head.addEventListener('pointerup',end);head.addEventListener('pointercancel',()=>{drag=null;});
  head.addEventListener('keydown',ev=>{if(state.mode!=='float'||state.pinned||ev.target!==head)return;const a={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]}[ev.key];if(a){ev.preventDefault();state.x+=a[0]*16;state.y+=a[1]*16;render();}});
  window.addEventListener('resize',render);render();map.set(name,{open,action,load,state:()=>({...state})});
 }
 order.forEach((w,j)=>w.style.zIndex=String(30+j));return map;
}
g.ACWWindows=Object.freeze({mount});
})(globalThis);

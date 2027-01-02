(function(){
'use strict';
const root=document.querySelector('#wave4');if(!root||!window.AW4)return;
const A=window.AW4,pref=window.matchMedia('(prefers-reduced-motion: reduce)'),makeCanvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
let raf=0,last=0,speed=1,ready=false;
const cards=[...root.querySelectorAll('.wave4-demo')].map(card=>{
 const key=card.dataset.wave4,stage=card.querySelector('.stage'),canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),poster=stage.querySelector('.poster'),slider=card.querySelector('input'),output=card.querySelector('output'),toggle=card.querySelector('.toggle'),state=card.querySelector('.state'),action=card.querySelector('.action'),labels=card.dataset.modes.split('|');
 const defaultT=Number(card.dataset.time)||0,defaultMode=Number(card.dataset.mode)||0;let t=defaultT,variant=defaultMode,playing=!pref.matches,visible=false,dirty=true,frames=0,render=null;
 function paint(dt=0){t+=dt;if(!render)render=A.create(key,makeCanvas);canvas.hidden=false;poster.hidden=true;const r=stage.getBoundingClientRect(),w=Math.min(960,Math.max(480,Math.round(r.width*Math.min(window.devicePixelRatio||1,2)))),h=Math.round(w*A.H/A.W);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.setTransform(w/A.W,0,0,h/A.H,0,0);render(ctx,t,Number(slider.value)/100,variant);dirty=false;frames++}
 function ui(){toggle.textContent=playing?'一時停止':'再生';toggle.setAttribute('aria-pressed',String(playing));state.textContent=playing?(visible?'再生中':'画面外・待機'):'停止中';action.textContent=labels[variant];output.value=slider.value+' / 100'}
 function play(v){playing=v;ui();sync();ensure()}
 function changed(){dirty=true;ui();if(visible&&!document.hidden)paint();ensure()}
 function reset(){t=defaultT;variant=defaultMode;slider.value=slider.defaultValue;render=null;changed()}
 slider.addEventListener('input',changed);toggle.addEventListener('click',()=>play(!playing));action.addEventListener('click',()=>{variant=(variant+1)%labels.length;changed()});
 card.querySelector('.step').addEventListener('click',()=>{play(false);paint(.20)});card.querySelector('.reset').addEventListener('click',reset);ui();
 return {key,stage,play,reset,paint,setVisible(v){visible=v;dirty=true;ui();ensure()},mark(){dirty=true;ensure()},get work(){return visible&&(playing||dirty)},get playing(){return playing},get frames(){return frames},get visible(){return visible},get time(){return t},get variant(){return variant}};
});
const status=root.querySelector('#wave4-status');ready=true;
function sync(){if(!ready)return;const n=cards.filter(m=>m.playing).length;status.textContent=n?n+' / 6 作品が再生設定中（画面外は停止）':'第4便の全作品停止中。手動送りで観察できます。'}
function ensure(){if(!ready||raf||document.hidden||!cards.some(m=>m.work))return;last=0;raf=requestAnimationFrame(frame)}
function frame(now){raf=0;if(document.hidden){last=0;return}const dt=last?Math.min(.08,(now-last)/1000)*speed:0;last=now;for(const m of cards)if(m.work)m.paint(m.playing?dt:0);if(cards.some(m=>m.work))raf=requestAnimationFrame(frame)}
root.querySelector('#wave4-play').addEventListener('click',()=>cards.forEach(m=>m.play(true)));root.querySelector('#wave4-pause').addEventListener('click',()=>cards.forEach(m=>m.play(false)));root.querySelector('#wave4-reset').addEventListener('click',()=>cards.forEach(m=>m.reset()));
const speedControl=root.querySelector('#wave4-speed');speedControl.addEventListener('input',()=>{speed=Number(speedControl.value)/100;root.querySelector('#wave4-speed-value').value=speed.toFixed(2)+'×'});
if('IntersectionObserver'in window){const o=new IntersectionObserver(es=>es.forEach(e=>cards.find(m=>m.stage===e.target).setVisible(e.isIntersecting)),{threshold:.04});cards.forEach(m=>o.observe(m.stage))}else cards.forEach(m=>m.setVisible(true));
if('ResizeObserver'in window){const o=new ResizeObserver(es=>es.forEach(e=>cards.find(m=>m.stage===e.target).mark()));cards.forEach(m=>o.observe(m.stage))}else window.addEventListener('resize',()=>cards.forEach(m=>m.mark()));
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else ensure()});
const motion=e=>{if(e.matches)cards.forEach(m=>m.play(false))};if(pref.addEventListener)pref.addEventListener('change',motion);else pref.addListener(motion);
sync();ensure();
window.workshop04Diagnostics=()=>cards.map(m=>({key:m.key,playing:m.playing,visible:m.visible,frames:m.frames,time:m.time,variant:m.variant}));
})();

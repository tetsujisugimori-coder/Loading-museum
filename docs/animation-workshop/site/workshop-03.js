(function(){
'use strict';
const root=document.querySelector('#wave3');if(!root||!window.AW3)return;
const A=window.AW3, pref=window.matchMedia('(prefers-reduced-motion: reduce)'),makeCanvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
let raf=0,last=0, speed=1;
const modes=Array.from(root.querySelectorAll('.wave3-demo')).map(card=>{
 const canvas=card.querySelector('canvas'),ctx=canvas.getContext('2d'),poster=card.querySelector('.poster'),slider=card.querySelector('input'),output=card.querySelector('output'),toggle=card.querySelector('.toggle'),status=card.querySelector('.state'),action=card.querySelector('.action');
 const key=card.dataset.wave3;
 let playing=!pref.matches,visible=false,t=Number(card.dataset.time)||0,variant=Number(card.dataset.mode)||0,dirty=true,frames=0,savedCutaway=slider.value;
 const labels=card.dataset.modes.split('|'),defaultT=Number(card.dataset.time)||0,defaultMode=Number(card.dataset.mode)||0;
 const seq=()=>key==='slice'&&variant>=1&&variant<=3;function layerText(){return (A.sectionLayer(t,Number(slider.value)/100,variant)+1)+' / '+A.sectionCount(variant)+' 層'}
 function ui(){toggle.textContent=playing?'一時停止':'再生';toggle.setAttribute('aria-pressed',String(playing));status.textContent=playing?(visible?'再生中':'画面外・待機'):'停止中';if(action.tagName==='SELECT')action.value=String(variant);else action.textContent=labels[variant];output.value=seq()?layerText():slider.value+' / 100'}
 function draw(dt=0){t+=dt;const r=canvas.getBoundingClientRect(),w=Math.min(960,Math.max(480,Math.round(r.width*Math.min(devicePixelRatio||1,2)))),h=Math.round(w*A.H/A.W);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
 ctx.setTransform(w/A.W,0,0,h/A.H,0,0);A.draw(key,ctx,t,Number(slider.value)/100,variant,makeCanvas);dirty=false;frames++;if(seq())output.value=layerText()}
 function play(v){playing=v;ui();sync();ensure()}
 function reset(){t=defaultT;variant=defaultMode;slider.value=slider.defaultValue;savedCutaway=slider.value;dirty=true;ui();if(visible&&!document.hidden)draw();ensure()}
 function changed(){dirty=true;ui();if(visible&&!document.hidden)draw();ensure()}
 slider.addEventListener('input',()=>{if(key==='slice'||key==='depth'){t=0;playing=false;sync()}changed()});
 toggle.addEventListener('click',()=>play(!playing));
 function changeMode(next){const prior=variant;variant=next;if(key==='slice'){if(seq()){if(prior===0||prior===4)savedCutaway=slider.value;slider.value='0'}else if(prior>=1&&prior<=3)slider.value=savedCutaway;t=0}changed()}
 if(action.tagName==='SELECT')action.addEventListener('change',()=>changeMode(Number(action.value)));else action.addEventListener('click',()=>changeMode((variant+1)%labels.length));
 card.querySelector('.step').addEventListener('click',()=>{play(false);draw(seq()?1/1.4+1e-8:.20)});
 card.querySelector('.reset').addEventListener('click',reset);
 canvas.hidden=false;poster.hidden=true;ui();draw();
 return {canvas,play,reset,draw,setVisible(v){visible=v;dirty=true;ui();ensure()},mark(){dirty=true;ensure()},get work(){return visible&&(dirty||playing)},get playing(){return playing},get visible(){return visible},get frames(){return frames},get t(){return t},get variant(){return variant},get value(){return Number(slider.value)/100},key};
});
let ready=true;
const globalStatus=root.querySelector('#wave3-status');
function sync(){if(!ready)return;const n=modes.filter(m=>m.playing).length;globalStatus.textContent=n?n+' / 6 作品が再生設定中（画面外は停止）':'第3便の全作品停止中。手動送りで観察できます。'}
function ensure(){if(!ready||raf||document.hidden||!modes.some(m=>m.work))return;last=0;raf=requestAnimationFrame(frame)}
function frame(now){raf=0;if(document.hidden){last=0;return}const dt=last?Math.min(.08,(now-last)/1000)*speed:0;last=now;for(const m of modes)if(m.work)m.draw(m.playing?dt:0);if(modes.some(m=>m.work))raf=requestAnimationFrame(frame)}
root.querySelector('#wave3-play').addEventListener('click',()=>modes.forEach(m=>m.play(true)));
root.querySelector('#wave3-pause').addEventListener('click',()=>modes.forEach(m=>m.play(false)));
root.querySelector('#wave3-reset').addEventListener('click',()=>modes.forEach(m=>m.reset()));
const speedControl=root.querySelector('#wave3-speed');speedControl.addEventListener('input',()=>{speed=Number(speedControl.value)/100;root.querySelector('#wave3-speed-value').value=speed.toFixed(2)+'×'});
if('IntersectionObserver'in window){const o=new IntersectionObserver(es=>es.forEach(e=>modes.find(m=>m.canvas===e.target).setVisible(e.isIntersecting)),{threshold:.04});modes.forEach(m=>o.observe(m.canvas))}else modes.forEach(m=>m.setVisible(true));
if('ResizeObserver'in window){const o=new ResizeObserver(es=>es.forEach(e=>modes.find(m=>m.canvas===e.target).mark()));modes.forEach(m=>o.observe(m.canvas))}else window.addEventListener('resize',()=>modes.forEach(m=>m.mark()));
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else ensure()});
const motion=e=>{if(e.matches)modes.forEach(m=>m.play(false))};if(pref.addEventListener)pref.addEventListener('change',motion);else pref.addListener(motion);
sync();ensure();
window.workshop03Diagnostics=()=>modes.map(m=>({key:m.key,playing:m.playing,visible:m.visible,frames:m.frames,time:m.t,variant:m.variant,layer:m.key==='slice'&&m.variant>=1&&m.variant<=3?A.sectionLayer(m.t,m.value,m.variant)+1:null}));
})();

/* Stage 1, pane-based optical sampling of consenting host content. */
(function(g){'use strict';
const limits={zoom:[1,4],size:[96,340],distortion:[-100,100],core:[28,80],contrast:[-50,75],speed:[10,100],opacity:[20,100],reflection:[0,100],rim:[0,100],shadow:[0,100]};
const defaults={zoom:2,size:204,shape:'circle',distortion:35,reflection:38,rim:55,shadow:35,core:46,contrast:0,speed:100,opacity:100,tint:'neutral'};
const clip=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const presets=Object.freeze({A:Object.freeze({...defaults,distortion:90,reflection:80,rim:90,shadow:65}),B:Object.freeze({...defaults,distortion:0,reflection:0,rim:36,shadow:20}),C:Object.freeze({...defaults}),D:Object.freeze({...defaults})});
function normalize(n){const o={...defaults};for(const [k,[lo,hi]] of Object.entries(limits)) if(Number.isFinite(Number(n[k])))o[k]=clip(Number(n[k]),lo,hi);if(['circle','ellipse','rect'].includes(n.shape))o.shape=n.shape;return o;}
function sampling(o){const d=o.distortion/100;return d?[{region:'outer',zoom:o.zoom*(1+.42*d)},{region:'mid',zoom:o.zoom*(1+.17*d)},{region:'center',zoom:o.zoom}]:[{region:'uniform',zoom:o.zoom}];}
function mount(source,{onStatus=()=>{}}={}){
 if(!source?.hasAttribute('data-lens-source'))throw new TypeError('Host opt-in required');
 const d=source.ownerDocument,w=d.defaultView;let options={...defaults},visible=false,frozen=false,point=null,dirty=true,clones=[],raf=0,oldTouch='',addedTab=false,last='',frameMillis=null;
 const shell=d.createElement('div'), fx=d.createElement('div');
 Object.assign(shell.style,{position:'fixed',left:'0',top:'0',display:'none',isolation:'isolate',overflow:'hidden',pointerEvents:'none',zIndex:'8',background:'#fff',boxSizing:'border-box'});
 shell.setAttribute('aria-hidden','true');shell.dataset.acwLens='';shell.inert=true;
 Object.assign(fx.style,{position:'absolute',inset:'0',pointerEvents:'none',zIndex:'5',borderRadius:'inherit'});shell.append(fx);d.body.append(shell);
 const unsupported='iframe,object,embed,canvas,video,audio,input,textarea,select,form,script,style,template,slot,use,image,svg foreignObject,[contenteditable]:not([contenteditable="false"])';
 function approved(){if(source.matches(unsupported)||source.querySelector(unsupported))return false;const els=[source,...source.querySelectorAll('*')];if(els.length>360)return false;return els.every(x=>!x.localName.includes('-')&&(x.localName!=='img'||(/^data:image\//i.test(x.getAttribute('src')||'')&&!x.hasAttribute('srcset')))&&[...x.attributes].every(a=>!(/url\s*\(/i.test(a.value))));}
 function clone(){const r=source.cloneNode(true);for(const e of [r,...r.querySelectorAll('*')]){for(const a of [...e.attributes])if(/^on/i.test(a.name)||['id','href','xlink:href','name','autofocus','tabindex','popover','open','data-acw-id','data-lens-source','data-acw-surface','data-acw-live','data-acw-counter'].includes(a.name))e.removeAttribute(a.name);if(e.matches('button,a,summary'))e.tabIndex=-1;}r.inert=true;return r;}
 function purge(){for(const c of clones)c.box.remove();clones=[];}
 function rebuild(regions){purge();for(const {region} of regions){const box=d.createElement('div'),r=clone();Object.assign(box.style,{position:'absolute',inset:'0',overflow:'hidden',pointerEvents:'none'});box.dataset.acwRegion=region;box.append(r);shell.insertBefore(box,fx);clones.push({box,r});}dirty=false;}
 function state(s){shell.dataset.acwLens=s;const v=api.getState(), k=[s,visible,frozen].join('|');if(last!==k){last=k;onStatus(v);}return v;}
 function render(){raf=0;if(!visible)return;const t=w.performance.now(),r=source.getBoundingClientRect();if(!source.isConnected||r.width<=1||r.height<=1||w.getComputedStyle(source).visibility!=='visible'){shell.style.display='none';state('missing');return;}
  const regions=sampling(options);if(dirty||clones.length!==regions.length){if(!approved()){purge();shell.style.display='none';state('unsupported');return;}rebuild(regions);}
  if(!point)point={x:.38,y:.32};
  const v=w.visualViewport,vx=v?.offsetLeft||0,vy=v?.offsetTop||0,vw=v?.width||w.innerWidth,vh=v?.height||w.innerHeight;
  const cx=r.left+point.x*r.width,cy=r.top+point.y*r.height;if(cx<vx||cy<vy||cx>vx+vw||cy>vy+vh){shell.style.display='none';state('out-of-view');return;}
  const sw=Math.min(options.size,Math.max(40,vw-12)),sh=Math.min(sw*(options.shape==='ellipse'?.68:options.shape==='band'?.38:1),Math.max(40,vh-12));
  Object.assign(shell.style,{display:'block',width:sw+'px',height:sh+'px',left:clip(cx-sw/2,vx+4,vx+vw-sw-4)+'px',top:clip(cy-sh/2,vy+4,vy+vh-sh-4)+'px',borderRadius:['rect','band'].includes(options.shape)?'10px':'50%',boxShadow:'0 8px 28px rgba(11,29,51,'+(options.shadow/150)+')'});
  const c=w.getComputedStyle(source);shell.style.background=c.backgroundColor==='rgba(0, 0, 0, 0)'?'#fff':c.backgroundColor;
  regions.forEach(({region,zoom},i)=>{const {box,r:copy}=clones[i];const cut=region==='center'?options.core/2:region==='mid'?(options.core/2+50)/2:0;
   box.style.clipPath=!cut?'none':['rect','band'].includes(options.shape)?'inset('+(50-cut)+'% round 8px)':'ellipse('+cut+'% '+cut+'% at 50% 50%)';
   Object.assign(copy.style,{position:'absolute',width:r.width+'px',height:r.height+'px',minWidth:'0',maxWidth:'none',minHeight:'0',maxHeight:'none',boxSizing:'border-box',margin:'0',left:'0',top:'0',transformOrigin:'0 0',transform:'translate('+(sw/2-point.x*r.width*zoom)+'px,'+(sh/2-point.y*r.height*zoom)+'px) scale('+zoom+')'});
   box.dataset.zoom=String(zoom);box.style.filter='contrast('+(100+options.contrast)+'%) '+(options.tint==='mono'?'grayscale(1)':'');});
  shell.style.opacity=String(options.opacity/100);
  fx.style.backgroundColor=({neutral:'transparent',cool:'rgba(3,150,230,.12)',warm:'rgba(240,129,70,.13)',mono:'transparent'})[options.tint];
  fx.style.backgroundImage='linear-gradient(147deg,rgba(255,255,255,'+(options.reflection/140)+') 0%,transparent 26%,transparent 81%,rgba(105,201,255,'+(options.reflection/210)+') 100%)';
  fx.style.boxShadow='inset 0 0 0 '+(1+options.rim/30)+'px rgba(77,194,247,'+(options.rim/120)+')';
  frameMillis=w.performance.now()-t;state('ready');
 }
 function queue(){if(visible&&!raf)raf=w.requestAnimationFrame(render);}
 function move(x,y){if(!Number.isFinite(x)||!Number.isFinite(y))return;const r=source.getBoundingClientRect();if(r.width>1&&r.height>1)point={x:clip((x-r.left)/r.width,0,1),y:clip((y-r.top)/r.height,0,1)};queue();}
 function pointer(e){if(!visible||frozen||(e.pointerType==='touch'&&e.type==='pointermove'&&!e.buttons))return;const r=source.getBoundingClientRect(),p=point||{x:.38,y:.32},k=e.type==='pointerdown'?1:options.speed/100;move(r.left+p.x*r.width+(e.clientX-r.left-p.x*r.width)*k,r.top+p.y*r.height+(e.clientY-r.top-p.y*r.height)*k);}
 function key(e){if(!visible||e.target!==source||e.altKey||e.metaKey||e.ctrlKey)return;const pos={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(pos){e.preventDefault();if(frozen)return;const r=source.getBoundingClientRect(),p=point||{x:.38,y:.32},step=e.shiftKey?28:8;move(r.left+p.x*r.width+pos[0]*step,r.top+p.y*r.height+pos[1]*step);}else if(e.key===' '){e.preventDefault();api.freeze(!frozen);}}
 const observer=new w.MutationObserver(()=>{dirty=true;queue();});observer.observe(source,{subtree:true,childList:true,attributes:true,characterData:true});
 const resize=typeof w.ResizeObserver==='function'?new w.ResizeObserver(queue):null;resize?.observe(source);
 source.addEventListener('pointermove',pointer);source.addEventListener('pointerdown',pointer);source.addEventListener('keydown',key);
 w.addEventListener('scroll',queue,true);w.addEventListener('resize',queue);w.visualViewport?.addEventListener('scroll',queue);w.visualViewport?.addEventListener('resize',queue);
 const api={show(){if(!visible){visible=true;oldTouch=source.style.touchAction;source.style.touchAction='none';if(!source.hasAttribute('tabindex')){source.tabIndex=0;addedTab=true;}dirty=true;queue();}},hide(){if(visible){visible=false;source.style.touchAction=oldTouch;if(addedTab){source.removeAttribute('tabindex');addedTab=false;}if(raf)w.cancelAnimationFrame(raf);raf=0;shell.style.display='none';purge();dirty=true;state('hidden');}},update(p){options=normalize({...options,...p});queue();return api.getState();},move,freeze(v=true){frozen=!!v;queue();return frozen;},refresh(){dirty=true;queue();},getState(){return {status:shell.dataset.acwLens,options:{...options},visible,frozen,point:point&&{...point},regions:sampling(options),frameMillis};},destroy(){api.hide();observer.disconnect();resize?.disconnect();source.removeEventListener('pointermove',pointer);source.removeEventListener('pointerdown',pointer);source.removeEventListener('keydown',key);w.removeEventListener('scroll',queue,true);w.removeEventListener('resize',queue);w.visualViewport?.removeEventListener('scroll',queue);w.visualViewport?.removeEventListener('resize',queue);shell.remove();}};
 return api;
}
g.ACWLens=Object.freeze({mount,presets,sampling,normalize});
})(globalThis);

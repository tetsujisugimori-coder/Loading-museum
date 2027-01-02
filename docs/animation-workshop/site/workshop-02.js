// Loading Museum Animation Workshop 02 — original Canvas 2D models.
// Logical canvas: 480 × 260. createEffect() returns reset/action/draw; dt in seconds, p in [0,1].
'use strict';
const W=480,H=260,TAU=Math.PI*2,clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
function rand(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}}
function circle(c,x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function polygon(c,pts,fill,stroke,width=1){c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}}
function bg(c,a='#112031',b='#060b13'){let g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H)}
function pixelSurface(w,h){const cn=document.createElement('canvas');cn.width=w;cn.height=h;const ctx=cn.getContext('2d');return {cn,ctx,im:ctx.createImageData(w,h)}}
function paintPixels(c,s,fn){let {cn,ctx,im}=s;for(let j=0;j<cn.height;j++)for(let i=0;i<cn.width;i++){const rgb=fn(i,j,cn.width,cn.height),k=(j*cn.width+i)*4;im.data[k]=rgb[0];im.data[k+1]=rgb[1];im.data[k+2]=rgb[2];im.data[k+3]=255}ctx.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(cn,0,0,W,H)}
function gradientStops(t,stops){t=clamp(t,0,1)*(stops.length-1);let i=Math.min(stops.length-2,Math.floor(t)),u=t-i;return stops[i].map((x,k)=>lerp(x,stops[i+1][k],u))}
function reactionDiffusion(){
 const nx=144,ny=78,n=nx*ny,s=pixelSurface(nx,ny);
 let u=new Float32Array(n),v=new Float32Array(n),un=new Float32Array(n),vn=new Float32Array(n),steps=0,remainder=0,preset=0;
 // Gray–Scott, periodic boundary, explicit finite differences, dt=1 model unit.
 function params(p){return preset===0?[.030+.012*p,.060+.002*p]:[.025+.011*p,.055+.003*p]}
 function step(nstep,p){const [f,k]=params(p);for(let t=0;t<nstep;t++){
   for(let y=0;y<ny;y++){const above=((y+ny-1)%ny)*nx,below=((y+1)%ny)*nx,row=y*nx;
     for(let x=0;x<nx;x++){const left=(x+nx-1)%nx,right=(x+1)%nx,i=row+x,a=u[i],b=v[i],reaction=a*b*b;
       const lu=-a+.2*(u[row+left]+u[row+right]+u[above+x]+u[below+x])+.05*(u[above+left]+u[above+right]+u[below+left]+u[below+right]);
       const lv=-b+.2*(v[row+left]+v[row+right]+v[above+x]+v[below+x])+.05*(v[above+left]+v[above+right]+v[below+left]+v[below+right]);
       un[i]=clamp(a+lu-reaction+f*(1-a),0,1);vn[i]=clamp(b+.5*lv+reaction-(f+k)*b,0,1)
     }
   } [u,un]=[un,u];[v,vn]=[vn,v];steps++;
 }}
 function seed(x,y,r=4){for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(i*i+j*j<=r*r){const k=((y+j+ny)%ny)*nx+(x+i+nx)%nx;u[k]=.48;v[k]=.28}}
 function reset(p=.5){u.fill(1);v.fill(0);steps=0;remainder=0;const rnd=rand(731);
   for(let i=0;i<24;i++)seed(4+Math.floor(rnd()*(nx-8)),4+Math.floor(rnd()*(ny-8)),3+Math.floor(rnd()*3));step(700,p)}
 reset();
 return {reset(p){preset=0;reset(p)},action(p){preset=1-preset;reset(p)},pointer(x,y){seed(Math.round(x/W*(nx-1)),Math.round(y/H*(ny-1)),5)},draw(c,dt,p){remainder+=dt*95;const count=Math.min(16,Math.floor(remainder));remainder-=count;step(count,p);
   paintPixels(c,s,(x,y)=>{const i=y*nx+x,val=clamp(v[i]*3.1,0,1);return gradientStops(val,[[5,18,25],[16,47,49],[64,134,126],[192,227,176],[247,237,195]])})},
   state(){return {steps,preset,range:[Math.min(...v),Math.max(...v)]}}}
}
function thinFilm(){
 let t=0,mode=0;const s=pixelSurface(320,174);
 return {reset(){t=0;mode=0},action(){mode=1-mode},draw(c,dt,p){t+=dt;
 paintPixels(c,s,(i,j,nx,ny)=>{
   let x=(i+.5-nx/2)/(ny*.46),y=(j+.5-ny/2)/(ny*.46),r2=x*x+y*y;
   if(r2>=1){const a=6+14*Math.exp(-r2*1.6);return[a*.6,a,a*1.8]}
   const z=Math.sqrt(1-r2),phi=Math.atan2(y,x),q=mode?1.9:1;
   const film=(420+230*p)+q*(145*y+85*Math.sin(5*x+3*y+.6*t)+45*Math.sin(9*y-2*x-.48*t)+25*Math.cos(phi*3+t*.3));
   const incidence=Math.sqrt(1-(1-z*z)/1.33**2),opt=4*Math.PI*1.33*film*incidence;
   const channel=(wl)=>.13+.87*(.5-.5*Math.cos(opt/wl));
   const fresnel=.58+.42*(1-z)**.65,light=.64+.36*Math.max(0,.64*z-.29*x-.35*y);
   const spec=Math.exp(-((x+.33)**2+(y+.42)**2)*100)*58;
   const rim=Math.exp(-(((1-Math.sqrt(r2))/.023)**2))*36;
   return [channel(650)*232*fresnel*light+22+spec+rim,channel(530)*232*fresnel*light+22+spec+rim,channel(460)*232*fresnel*light+22+spec+rim]
 })},state(){return{mode,t}}}
}
function caustics(){
 let t=0,preset=0;const nx=176,ny=96,s=pixelSurface(nx,ny),density=new Float32Array(nx*ny);
 // Orthographic rays are moved by a scaled height-field gradient; bilinear splat
 // approximates their landing density on a receiver. No real units or ray tracing.
 function project(x,y,p){const a=x*TAU*3.1+t*.68,b=y*TAU*3.6-t*.43,d=(x+y)*TAU*2.25+t*.32,e=(x-y)*TAU*2.6-t*.54;
   const strength=.012+.028*p;
   return [x+strength*(Math.cos(a)+.61*Math.cos(d)+.40*Math.cos(e)),y+strength*(Math.cos(b)+.61*Math.cos(d)-.40*Math.cos(e))]}
 function deposit(x,y,val){const a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b;if(a<0||b<0||a>=nx-1||b>=ny-1)return;
 const k=b*nx+a;density[k]+=val*(1-fx)*(1-fy);density[k+1]+=val*fx*(1-fy);density[k+nx]+=val*(1-fx)*fy;density[k+nx+1]+=val*fx*fy}
 return {reset(){t=0;preset=0},action(){preset=1-preset},draw(c,dt,p){t+=dt;density.fill(0);
 for(let j=-16;j<ny*2+16;j++)for(let i=-16;i<nx*2+16;i++){const [x,y]=project((i+.5)/(nx*2),(j+.5)/(ny*2),p);deposit(x*(nx-1),y*(ny-1),.25)}
 paintPixels(c,s,(x,y)=>{const f=density[y*nx+x],l=clamp(Math.log1p(f)*.54,0,1),hot=clamp((f-1.25)*.40,0,1);
 return preset?[8+80*l+85*hot,20+115*l+80*hot,28+125*l+80*hot]:[5+29*l+190*hot,22+113*l+120*hot,46+150*l+60*hot]})},state(){return{preset,t}}}
}
function clipHalfPlane(poly,nx,ny,d){if(!poly.length)return[];const out=[];let a=poly[poly.length-1],va=a[0]*nx+a[1]*ny-d;
 for(const b of poly){const vb=b[0]*nx+b[1]*ny-d;if((va<=0)!==(vb<=0)){const q=va/(va-vb);out.push([lerp(a[0],b[0],q),lerp(a[1],b[1],q)])}if(vb<=0)out.push(b);a=b;va=vb}return out}
function voronoiCells(points,w=W,h=H){return points.map(([x,y],i)=>{let poly=[[0,0],[w,0],[w,h],[0,h]];points.forEach(([a,b],j)=>{if(i!==j&&(a!==x||b!==y))poly=clipHalfPlane(poly,a-x,b-y,(a*a+b*b-x*x-y*y)/2)});return poly})}
function voronoi(){
 let t=0,show=true;const rnd=rand(912),sites=Array.from({length:22},(_,i)=>({x:(i%6+.5)*W/6+(rnd()-.5)*43,y:(Math.floor(i/6)+.5)*H/4+(rnd()-.5)*41,a:rnd()*TAU,b:rnd()*TAU,hue:165+rnd()*110}));
 return {reset(){t=0;show=true},action(){show=!show},draw(c,dt,p){t+=dt;const pts=sites.map(s=>[clamp(s.x+Math.cos(t*.57+s.a)*(6+30*p),0,W),clamp(s.y+Math.sin(t*.48+s.b)*(6+26*p),0,H)]);
 bg(c);const polys=voronoiCells(pts);
 polys.forEach((poly,i)=>{if(!poly.length)return;const [x,y]=pts[i],h=sites[i].hue,g=c.createRadialGradient(x,y,0,x,y,Math.max(65,Math.sqrt(poly.length)*55));g.addColorStop(0,'hsl('+h+',60%,55%)');g.addColorStop(1,'hsl('+(h+12)+',53%,20%)');polygon(c,poly,g,'#0b1b29',2.4)});
 if(show)pts.forEach(([x,y])=>{circle(c,x,y,3,'#eef7e7');circle(c,x,y,1.4,'#1b3340')})},state(){return{t,show}}}
}
function iris(){
 let t=0,target=1,opening=.78,manual=false,alt=false;
 function scene(c){
  let g=c.createLinearGradient(0,20,W,H);g.addColorStop(0,'#f8c68f');g.addColorStop(.5,'#d67c78');g.addColorStop(1,'#38376c');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.save();c.translate(240,130);circle(c,-22,-16,70,'#ffdca0');for(let i=0;i<5;i++){const yy=20+i*24;polygon(c,[[-300,yy+45],[-160,yy],[-48,yy+28],[70,yy-40],[185,yy+15],[300,yy-20],[300,180],[-300,180]],['#b55e79','#965879','#704c77','#55456d','#30344f'][i])}c.restore();
 }
 function aperture(c,opening,n=8){
  const cx=240,cy=130,R=112,r=clamp(opening,0,1)*92,rot=.30+(1-opening)*.9;
  c.save();c.beginPath();c.arc(cx,cy,R,0,TAU);c.clip();scene(c);
  const pts=Array.from({length:n},(_,i)=>[cx+Math.cos(rot+i*TAU/n)*r,cy+Math.sin(rot+i*TAU/n)*r]);
  // sectors share swept edges and collectively leave the polygonal opening.
  for(let i=0;i<n;i++){const a=rot+i*TAU/n,b=rot+(i+1)*TAU/n,oa=a-1.02,ob=b-1.02;
    const A=pts[i],B=pts[(i+1)%n],P=[cx+Math.cos(oa)*R,cy+Math.sin(oa)*R],Q=[cx+Math.cos(ob)*R,cy+Math.sin(ob)*R];
    c.beginPath();c.moveTo(...A);c.lineTo(...B);c.lineTo(...Q);c.arc(cx,cy,R,ob,oa,true);c.lineTo(...P);c.closePath();
    const g=c.createLinearGradient(...A,...P);g.addColorStop(0,i%2?'#46525f':'#677684');g.addColorStop(.7,'#1f2b36');g.addColorStop(1,'#0e1821');c.fillStyle=g;c.fill();c.strokeStyle='#84939e';c.lineWidth=.7;c.stroke();
  }c.restore();
  for(let r of [113,120,125]){c.beginPath();c.arc(cx,cy,r,0,TAU);c.strokeStyle=r===120?'#536675':'#162330';c.lineWidth=r===120?6:2;c.stroke()}
  for(let i=0;i<24;i++){const a=i*TAU/24;circle(c,cx+Math.cos(a)*121,cy+Math.sin(a)*121,1.4,'#aab4b7')}
 }
 return {reset(){t=0;target=1;opening=.78;manual=false;alt=false},action(){manual=true;target=target>.5?0:1},pointer(){manual=true;target=target>.5?0:1},draw(c,dt,p){t+=dt;if(!manual)target=.5+.5*Math.cos(t*.76);opening+= (target-opening)*(1-Math.exp(-dt*(1.2+5*p)));bg(c,'#172533','#070d16');aperture(c,opening)},state(){return {opening,target,manual}}}
}
const LETTERS={
 A:['01110','10001','10001','11111','10001','10001','10001'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],G:['01110','10001','10000','10111','10001','10001','01110'],I:['11111','00100','00100','00100','00100','00100','11111'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],R:['11110','10001','10001','11110','10100','10010','10001'],T:['11111','00100','00100','00100','00100','00100','00100'],W:['10001','10001','10001','10101','10101','11011','10001']};
function flipDot(){
 const cols=29,rows=9,words=['OPEN','WAIT','READY','GO'];let idx=0,t=0,clock=0,auto=true,values=[],source=[],target=[],start=[];
 function pattern(word){const pad=Math.floor((cols-(word.length*6-1))/2);return Array.from({length:rows*cols},(_,i)=>{const x=i%cols-pad,y=Math.floor(i/cols)-1,l=Math.floor(x/6),k=x%6;return x>=0&&y>=0&&y<7&&l<word.length&&k<5?Number(LETTERS[word[l]]?.[y]?.[k]??0):0})}
 function reset(){idx=0;t=0;clock=0;auto=true;values=pattern(words[idx]);source=values.slice();target=values.slice();start=values.map(()=>0)}
 function change(){idx=(idx+1)%words.length;source=values.map(v=>v>=.5?1:0);target=pattern(words[idx]);start=source.map((_,i)=>t+(i%cols)*.024+Math.floor(i/cols)*.014);clock=0}
 reset();
 return {reset,action(){auto=false;change()},pointer(){auto=false;change()},draw(c,dt,p){
 t+=dt;clock+=dt;if(auto&&clock>=3.8)change();
 bg(c,'#22292a','#101616');
 c.fillStyle='#111719';c.fillRect(14,41,452,177);c.strokeStyle='#4f5857';c.lineWidth=2;c.strokeRect(14,41,452,177);
 const speed=.8-.62*p;
 for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x,q=clamp((t-start[i])/speed,0,1),v=lerp(source[i],target[i],q);values[i]=v;
  const xx=28+x*15.15,yy=57+y*18.05,flip=source[i]!==target[i],height=flip&&q<1?Math.max(.7,6.6*Math.abs(Math.cos(q*Math.PI))):6.6,on=v>=.5;
  circle(c,xx,yy,7.45,'#080d0e');c.fillStyle=on?'#e5d76d':'#303a39';c.beginPath();c.ellipse(xx,yy,6.4,height,0,0,TAU);c.fill();
  if(height>3){c.strokeStyle=on?'#f9e990':'#45504f';c.lineWidth=.55;c.beginPath();c.ellipse(xx,yy,5.8,height-.5,0,Math.PI,TAU);c.stroke()}
 }
 c.fillStyle='#aeb5ae';c.font='11px monospace';c.textAlign='left';c.fillText('ELECTROMECHANICAL DISPLAY / '+words[idx],15,235);
 },state(){return{word:words[idx],t,auto,transitioning:values.some((v,i)=>Math.abs(v-target[i])>.001)}}}
}
const factories={reaction:reactionDiffusion,film:thinFilm,caustics,voronoi,iris,flipdot:flipDot};
if(typeof module!=='undefined')module.exports={factories,voronoiCells,clipHalfPlane};

'use strict';
const cards=Array.from(document.querySelectorAll('.exhibit[data-key]'));
const preference=matchMedia('(prefers-reduced-motion: reduce)');
const globalStatus=document.getElementById('global-status'),speed=document.getElementById('speed'),speedValue=document.getElementById('speed-value');
let raf=0,last=0,ready=false;
const modes=cards.map(card=>{
 const key=card.dataset.key,canvas=card.querySelector('canvas'),ctx=canvas.getContext('2d'),poster=card.querySelector('.poster'),slider=card.querySelector('input'),output=card.querySelector('output'),toggle=card.querySelector('.toggle'),state=card.querySelector('.state'),action=card.querySelector('.action'),resetButton=card.querySelector('.reset'),effect=factories[key]();
 let playing=!preference.matches,visible=false,dirty=true,frames=0;
 canvas.hidden=false;poster.hidden=true;
 function update(){toggle.textContent=playing?'一時停止':'再生';toggle.setAttribute('aria-pressed',String(playing));output.value=slider.value+' / 100';state.textContent=playing?(visible?'再生中':'画面外・待機'):'停止中';}
 function draw(dt){
  const width=canvas.clientWidth;if(width<=0)return;
  const dpr=Math.min(devicePixelRatio||1,1.5),w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(w*H/W));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  ctx.setTransform(w/W,0,0,h/H,0,0);ctx.save();effect.draw(ctx,dt,Number(slider.value)/100);ctx.restore();dirty=false;frames++;
 }
 function setPlaying(v){playing=v;dirty=true;update();ensureFrame();syncStatus()}
 function reset(){slider.value=slider.defaultValue;effect.reset(Number(slider.value)/100);dirty=true;update();if(visible&&!document.hidden)draw(0);ensureFrame()}
 function input(){dirty=true;update();if(visible&&!document.hidden)draw(0);ensureFrame()}
 slider.addEventListener('input',input);
 toggle.addEventListener('click',()=>setPlaying(!playing));
 action.addEventListener('click',()=>{effect.action(Number(slider.value)/100);input()});
 resetButton.addEventListener('click',reset);
 card.querySelector('.step').addEventListener('click',()=>{setPlaying(false);draw(.20);});
 if(effect.pointer)canvas.addEventListener('click',e=>{const r=canvas.getBoundingClientRect();effect.pointer(clamp((e.clientX-r.left)/r.width*W,0,W),clamp((e.clientY-r.top)/r.height*H,0,H));input()});
 update();draw(0);
 return {card,canvas,draw,reset,setPlaying,get playing(){return playing},get frames(){return frames},get visible(){return visible},get needsWork(){return visible&&(playing||dirty)},mark(){dirty=true},setVisible(v){visible=v;if(v)dirty=true;update();ensureFrame()},inspect(){return effect.state?.()}};
});
function syncStatus(){if(!ready)return;let play=modes.filter(m=>m.playing).length;globalStatus.textContent=play?play+' / 6 作品が再生設定中（画面外は停止）':'全作品停止中。静止画と手動送りで観察できます。'}
function ensureFrame(){if(ready&&!raf&&!document.hidden&&modes.some(m=>m.needsWork)){last=0;raf=requestAnimationFrame(frame)}}
function frame(now){raf=0;if(document.hidden){last=0;return}
 const elapsed=last?Math.min((now-last)/1000,.08):0;last=now;
 const dt=elapsed*Number(speed.value)/100;
 for(const m of modes)if(m.needsWork)m.draw(m.playing?dt:0);
 if(modes.some(m=>m.needsWork))raf=requestAnimationFrame(frame);else last=0;
}
document.getElementById('all-play').onclick=()=>modes.forEach(m=>m.setPlaying(true));
document.getElementById('all-pause').onclick=()=>modes.forEach(m=>m.setPlaying(false));
document.getElementById('all-reset').onclick=()=>modes.forEach(m=>m.reset());
speed.oninput=()=>{speedValue.value=(Number(speed.value)/100).toFixed(2)+'×'};
ready=true;
if('IntersectionObserver'in window){const observer=new IntersectionObserver(es=>es.forEach(e=>modes.find(m=>m.canvas===e.target).setVisible(e.isIntersecting)),{threshold:.05});modes.forEach(m=>observer.observe(m.canvas))}
else modes.forEach(m=>m.setVisible(true));
if('ResizeObserver'in window){const resize=new ResizeObserver(es=>es.forEach(e=>{modes.find(m=>m.canvas===e.target).mark();ensureFrame()}));modes.forEach(m=>resize.observe(m.canvas))}
else window.addEventListener('resize',()=>{modes.forEach(m=>m.mark());ensureFrame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else ensureFrame()});
const reducedChanged=e=>{if(e.matches)modes.forEach(m=>m.setPlaying(false))};
if(preference.addEventListener)preference.addEventListener('change',reducedChanged);else preference.addListener(reducedChanged);
syncStatus();ensureFrame();
const query=document.getElementById('search'),filter=document.getElementById('filter'),resultCount=document.getElementById('result-count'),records=Array.from(document.querySelectorAll('.record'));
function search(){let q=query.value.trim().toLocaleLowerCase(),n=0;records.forEach(card=>{let show=(filter.value==='all'||card.dataset.group===filter.value||card.dataset.production===filter.value)&&(!q||card.textContent.toLocaleLowerCase().includes(q)||card.dataset.aliases.toLocaleLowerCase().includes(q));card.hidden=!show;if(show)n++});resultCount.textContent=n+' / '+records.length+' 件'}
query.addEventListener('input',search);filter.addEventListener('change',search);document.getElementById('clear-filter').onclick=()=>{query.value='';filter.value='all';search();query.focus()};search();
// Test/read-only diagnostics. Nothing is persisted or submitted.
window.workshopDiagnostics=()=>modes.map(m=>({key:m.card.dataset.key,playing:m.playing,visible:m.visible,frames:m.frames,state:m.inspect()}));

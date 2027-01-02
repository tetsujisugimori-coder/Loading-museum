// Generated from site sources; no gallery UI or global listeners.
export function createModels(makeCanvas,registerGL) {
const document={createElement(tag){if(tag!=="canvas")throw new Error("Canvas only");return makeCanvas(300,150)}};

'use strict';
// Fourteen original effect factories. Each owns its parameters/state and can be extracted.
// Uniform interface: create effect -> draw(context, dt, normalizedParam), action(), pointer(x,y), reset().
const W=480,H=260,PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
const base=(c,top='#0b1424',bottom='#070c14')=>{c.globalCompositeOperation='source-over';c.shadowBlur=0;c.globalAlpha=1;const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,top);g.addColorStop(1,bottom);c.fillStyle=g;c.fillRect(0,0,W,H)};
function dots(c,x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,TAU);c.fill()}
function line(c,ax,ay,bx,by,col,w=1){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke()}
function circleField(){
  const off=document.createElement('canvas');off.width=144;off.height=78;const q=off.getContext('2d'),im=q.createImageData(off.width,off.height);
  let t=0,boost=0,px=240,py=130;const palette=[[66,245,212],[106,110,255],[242,92,187],[60,196,255]];
  function attract(x,y){px=x;py=y;boost=2.3}
  return {reset(){t=0;boost=0;px=240;py=130},action(){attract(240,130)},pointer:attract,draw(c,dt,param){
    t+=dt;boost=Math.max(0,boost-dt);base(c,'#09172a','#080e1c');
    const balls=Array.from({length:4},(_,i)=>{let phase=i*TAU/4,a=t*.59+phase;return [mix(240+Math.cos(a)*120+Math.sin(t*.88+phase)*26,px+Math.cos(phase)*21,clamp(boost,0,1)),mix(130+Math.sin(a*1.17+phase*.25)*64,py+Math.sin(phase)*19,clamp(boost,0,1)),(33+i*2)*(0.82+param*.42)]});
    const data=im.data,threshold=1.18-param*.42;
    for(let y=0;y<off.height;y++)for(let x=0;x<off.width;x++){
      let f=0,R=0,G=0,B=0,dxg=0,dyg=0,X=x*W/off.width,Y=y*H/off.height;
      for(let i=0;i<4;i++){const b=balls[i],dx=X-b[0],dy=Y-b[1],r2=b[2]*b[2],d=dx*dx+dy*dy+18,v=r2/d;f+=v;R+=v*palette[i][0];G+=v*palette[i][1];B+=v*palette[i][2];dxg-=2*dx*v/d;dyg-=2*dy*v/d}
      const k=(y*off.width+x)*4,edge=clamp((f-threshold)*7,0,1),norm=Math.hypot(dxg,dyg)+.0001,light=clamp(.64+(-dxg-dyg)/norm*.25+.25*Math.exp(-Math.abs(f-threshold)*2),.3,1.3),glow=clamp((f/threshold-.32)*.13,0,.12);
      data[k]=clamp(R/f*light+22*glow,0,255);data[k+1]=clamp(G/f*light+27*glow,0,255);data[k+2]=clamp(B/f*light+30*glow,0,255);data[k+3]=Math.round(255*clamp(edge+glow,0,1));
    }
    q.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(off,0,0,W,H);
  }};
}
function pointMorph(){
  const N=550,shapes=[[],[],[]];
  for(let i=0;i<N;i++){const u=(i+.5)/N,th=i*PI*(3-Math.sqrt(5)),y=1-2*u,r=Math.sqrt(1-y*y);shapes[0].push([r*Math.cos(th)*88,y*88,r*Math.sin(th)*88]);
    const a=TAU*i/55,b=TAU*Math.floor(i/55)/10,tr=68+27*Math.cos(b);shapes[1].push([tr*Math.cos(a),27*Math.sin(b),tr*Math.sin(a)]);
    const p=u*TAU*4,k=i%2?PI:0;shapes[2].push([Math.cos(p+k)*58,(u-.5)*174,Math.sin(p+k)*58]);}
  let pos=shapes[0].map(p=>p.slice()),start=pos.map(p=>p.slice()),target=0,phase=1,angle=.7,clock=0;
  const next=()=>{start=pos.map(p=>p.slice());target=(target+1)%3;phase=0;clock=0};
  return {reset(){target=0;phase=1;angle=.7;clock=0;pos=shapes[0].map(p=>p.slice());start=pos.map(p=>p.slice())},action:next,pointer:next,draw(c,dt,param){
    base(c);clock+=dt;angle+=dt*.48;if(clock>5)next();phase=Math.min(1,phase+dt*(.26+param*1.65));const ease=phase*phase*(3-2*phase),cs=Math.cos(angle),sn=Math.sin(angle),points=[];
    for(let i=0;i<N;i++){for(let k=0;k<3;k++)pos[i][k]=mix(start[i][k],shapes[target][i][k],ease);const [x,y,z]=pos[i],xx=x*cs+z*sn,zz=-x*sn+z*cs,yy=y*.91-zz*.24,z2=y*.24+zz*.91,s=300/(300-z2);points.push([240+xx*s,130+yy*s,z2,s]);}
    points.sort((a,b)=>a[2]-b[2]);for(const [x,y,z,s] of points){const v=clamp((z+110)/220,0,1);dots(c,x,y,1.15*s,'hsla('+Math.round(200+v*57)+',95%,'+Math.round(48+v*39)+'%,'+(.35+v*.65)+')')}
    c.fillStyle='#aabbd4';c.font='12px system-ui';c.textAlign='center';c.fillText(['SPHERE','TORUS','HELIX'][target],240,24);c.textAlign='start';
  }};
}
function aurora(){
 let t=0,scheme=0;const palettes=[['#21ec9e','#2b80fa','#bc5bff'],['#ffa65e','#fa4e92','#6749e8'],['#f6ed81','#43e0c3','#3179e9']];
 function wave(x,i){return 115+i*12+Math.sin(x*.014+t*.91+i*.9)*34+Math.cos(x*.027-t*.68+i*1.1)*16}
 return {reset(){t=0;scheme=0},action(){scheme=(scheme+1)%palettes.length},pointer(){scheme=(scheme+1)%palettes.length},draw(c,dt,p){
   t+=dt*(.18+p*1.9);base(c,'#0b1931','#090b1a');for(let i=0;i<3;i++){const color=palettes[scheme][i];for(let j=0;j<9;j++){const spread=j*3;c.strokeStyle=color;c.lineWidth=30+j*7;c.globalAlpha=.045+(.09*(8-j)/8);c.beginPath();for(let x=-30;x<=W+30;x+=5){const y=wave(x,i)+Math.sin(x*.021+t+i)*spread; x===-30?c.moveTo(x,y):c.lineTo(x,y)}c.stroke()}}
   c.globalAlpha=1;for(let i=0;i<3;i++){c.strokeStyle=palettes[scheme][i];c.lineWidth=1.3;c.globalAlpha=.53;c.beginPath();for(let x=-30;x<=W+30;x+=4){x===-30?c.moveTo(x,wave(x,i)):c.lineTo(x,wave(x,i))}c.stroke()}c.globalAlpha=1;
 }};
}
function beam(){
 const nodes=[[53,130],[240,130],[427,65],[427,195]],paths=[[nodes[0],[112,130],[172,130],nodes[1]],[nodes[1],[320,130],[350,65],nodes[2]],[nodes[1],[320,130],[350,195],nodes[3]]];
 let pulses=[{s:0.5}],auto=0;
 function at(path,t){let u=1-t;return [u*u*u*path[0][0]+3*u*u*t*path[1][0]+3*u*t*t*path[2][0]+t*t*t*path[3][0],u*u*u*path[0][1]+3*u*u*t*path[1][1]+3*u*t*t*path[2][1]+t*t*t*path[3][1]]}
 const add=()=>{if(pulses.length<10)pulses.push({s:0})};
 return {reset(){pulses=[{s:.5}];auto=0},action:add,pointer:add,draw(c,dt,p){
  base(c,'#0c1526','#080c15');
  for(let y=20;y<H;y+=24)for(let x=20;x<W;x+=24)dots(c,x,y,.8,'#23354c');
  for(const path of paths){c.strokeStyle='#34465e';c.lineWidth=2;c.beginPath();c.moveTo(...path[0]);c.bezierCurveTo(...path[1],...path[2],...path[3]);c.stroke()}
  auto+=dt;if(auto>2.6){add();auto=0}
  for(const pulse of pulses){pulse.s+=dt*(.23+p*1.2);let q=pulse.s;const ids=q<1?[0]:[1,2],a=q<1?q:(q-1);
    for(const id of ids){for(let j=12;j>=0;j--){const loc=clamp(a-j*.017,0,1),pt=at(paths[id],loc);c.shadowColor='#7ffff0';c.shadowBlur=j===0?15:4;dots(c,pt[0],pt[1],j===0?4.5:2.2,'rgba(108,255,222,'+(1-j/14)+')')}}}
  pulses=pulses.filter(x=>x.s<2.05);c.shadowBlur=0;
  for(let i=0;i<nodes.length;i++){const [x,y]=nodes[i],g=c.createRadialGradient(x,y,1,x,y,23);g.addColorStop(0,'rgba(83,237,218,.4)');g.addColorStop(1,'rgba(83,237,218,0)');dots(c,x,y,23,g);dots(c,x,y,16,'#142f39');c.strokeStyle='#74cfc4';c.lineWidth=1.5;c.beginPath();c.arc(x,y,16,0,TAU);c.stroke();dots(c,x,y,4,'#b0ffee');c.fillStyle='#c2d5e2';c.textAlign='center';c.font='12px system-ui';c.fillText(['送信','中継','A','B'][i],x,y+31)}c.textAlign='start';
 }};
}
function spring(){
 let x=165,v=0,goal=310,t=0,history=[],sample=0;
 function toggle(){goal=goal>240?165:310;t=0}
 return {reset(){x=165;v=0;goal=310;t=0;history=[];sample=0},action:toggle,pointer(a){goal=clamp(a,165,310);t=0},draw(c,dt,p){
  base(c,'#101b2c','#0a1019');t+=dt;if(t>4.8){toggle()}
  // Fixed small integration substeps; p controls nonnegative viscous damping.
  let n=Math.max(1,Math.ceil(dt/.008)),h=dt/n;for(let i=0;i<n;i++){v+=(72*(goal-x)-(.6+25*p)*v)*h;x+=v*h;if(x<35||x>445){x=clamp(x,35,445);v=0}}sample+=dt;if(sample>=.035){history.push(x);if(history.length>110)history.shift();sample=0}
  for(let yy=40;yy<=190;yy+=30)line(c,20,yy,460,yy,'#1e2e40');c.setLineDash([5,4]);line(c,goal,24,goal,143,'#88aaa9');c.setLineDash([]);c.fillStyle='#9ab7bd';c.font='11px system-ui';c.textAlign='center';c.fillText('TARGET',goal,19);c.textAlign='start';
  c.strokeStyle='#8c9eb8';c.lineWidth=2;c.beginPath();c.moveTo(22,82);for(let j=1;j<=26;j++){const f=j/26;c.lineTo(mix(22,x-14,f),82+(j===26?0:(j%2?8:-8)))}c.stroke();c.shadowColor='#f1b76b';c.shadowBlur=18;dots(c,x,82,15,'#f5c283');c.shadowBlur=0;
  c.strokeStyle='#f5c283';c.lineWidth=2;c.beginPath();for(let i=0;i<history.length;i++){let a=20+i/109*440,b=224-clamp(history[i]/W,0,1)*56;i===0?c.moveTo(a,b):c.lineTo(a,b)}c.stroke();c.fillStyle='#aabbd0';c.font='11px system-ui';c.fillText('POSITION / TIME',22,243);
 }};
}
function flock(){
 let agents=[],t=0,attract=0,px=W/2,py=H/2,seed=193;
 const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 function reset(){seed=193;t=0;attract=0;agents=Array.from({length:64},(_,i)=>{let a=rnd()*TAU;return{x:W*.15+rnd()*W*.7,y:H*.18+rnd()*H*.64,vx:Math.cos(a)*48,vy:Math.sin(a)*48,hue:175+rnd()*65}})}
 reset();
 function pointer(x,y){px=x;py=y;attract=2.6}
 return {reset,action(){for(const a of agents){let d=rnd()*TAU;a.vx=Math.cos(d)*64;a.vy=Math.sin(d)*64}attract=0},pointer,draw(c,dt,p){
  base(c,'#0b1825','#080d18');t+=dt;attract=Math.max(0,attract-dt);
  const next=agents.map(a=>{let sx=0,sy=0,ax=0,ay=0,cx=0,cy=0,n=0;for(const b of agents){if(a===b)continue;let dx=b.x-a.x,dy=b.y-a.y;if(dx>W/2)dx-=W;if(dx<-W/2)dx+=W;if(dy>H/2)dy-=H;if(dy<-H/2)dy+=H;const d=Math.hypot(dx,dy);if(d<64&&d>.001){n++;ax+=b.vx;ay+=b.vy;cx+=dx;cy+=dy;if(d<18){sx-=dx/d*(18-d);sy-=dy/d*(18-d)}}}let fx=sx*7,fy=sy*7;if(n){fx+=(ax/n-a.vx)*(.7+p*2)+cx/n*(.2+p*1.4);fy+=(ay/n-a.vy)*(.7+p*2)+cy/n*(.2+p*1.4)}if(attract>0){fx+=(px-a.x)*.6;fy+=(py-a.y)*.6}let vx=a.vx+clamp(fx,-300,300)*dt,vy=a.vy+clamp(fy,-300,300)*dt,s=Math.hypot(vx,vy)||1,sp=clamp(s,26,76);vx=vx/s*sp;vy=vy/s*sp;return {x:(a.x+vx*dt+W)%W,y:(a.y+vy*dt+H)%H,vx,vy,hue:a.hue}});
  agents=next;for(const a of agents){const angle=Math.atan2(a.vy,a.vx);c.save();c.translate(a.x,a.y);c.rotate(angle);c.fillStyle='hsla('+a.hue+',86%,70%,.9)';c.beginPath();c.moveTo(8,0);c.lineTo(-5,-3.5);c.lineTo(-2,0);c.lineTo(-5,3.5);c.closePath();c.fill();c.restore()}if(attract>0){c.strokeStyle='rgba(141,237,210,.65)';c.lineWidth=1;c.beginPath();c.arc(px,py,10+attract*3,0,TAU);c.stroke()}
 }};
}
/* v0.2: original mechanical and optical approximations, no imported assets. */
function splitFlap(){
 const words=['TOKYO','SHIZUOKA','HAMAMATSU','KYOTO','OSAKA','NAGOYA'];
 const alphabet=' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
 let index=0,hold=0,tiles=[];
 function make(word){return word.padEnd(9,' ').split('').map((ch,i)=>({cur:ch,next:ch,goal:ch,phase:1,delay:i*.025,active:false}))}
 function reset(){index=0;hold=0;tiles=make(words[0])}
 function advance(){index=(index+1)%words.length;hold=0;const goal=words[index].padEnd(9,' ');tiles.forEach((tile,i)=>{tile.goal=goal[i];tile.delay=i*.025})}
 reset();
 function round(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
 function plate(c,x,y,w,h,char,side,scale=1,shade=0){
   const half=h/2,hinge=y+half;c.save();c.translate(x,hinge);c.scale(1,Math.max(.001,scale));c.beginPath();c.rect(0,side==='top'?-half:0,w,half);c.clip();
   const g=c.createLinearGradient(0,-half,0,half);g.addColorStop(0,'#343637');g.addColorStop(.47,'#1a1b1b');g.addColorStop(.52,'#222323');g.addColorStop(1,'#111212');
   c.fillStyle=g;round(c,0,-half,w,h,4);c.fill();c.strokeStyle='#474a4a';c.lineWidth=.8;round(c,.7,-half+.7,w-1.4,h-1.4,3);c.stroke();
   c.fillStyle='#e8e5d9';c.font='bold 42px "Arial Narrow", "Liberation Sans", Arial, sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(char,w/2,0,w-7);
   if(shade>0){c.fillStyle='rgba(0,0,0,'+shade+')';c.fillRect(0,-half,w,h)}
   c.restore();
 }
 return {reset,action:advance,pointer:advance,draw(c,dt,p){
  base(c,'#2c2a26','#151616');
  // Mechanical letter drums advance through the alphabet; independent stagger.
  let busy=false;const duration=.25-.18*p;
  for(const a of tiles){
    a.delay=Math.max(0,a.delay-dt);
    if(a.active){a.phase=Math.min(1,a.phase+dt/duration);if(a.phase>=1){a.cur=a.next;a.active=false}}
    if(!a.active&&a.cur!==a.goal&&a.delay===0){const i=alphabet.indexOf(a.cur);a.next=alphabet[(i+1)%alphabet.length];a.phase=0;a.active=true}
    busy=busy||a.active||a.cur!==a.goal;
  }
  if(!busy){hold+=dt;if(hold>3.2)advance()}
  // Dark enamel casing, screws, inlaid lettering, and a warm overhead highlight.
  const metal=c.createLinearGradient(0,47,0,214);metal.addColorStop(0,'#77766f');metal.addColorStop(.11,'#3c3d3a');metal.addColorStop(.7,'#222423');metal.addColorStop(1,'#484942');
  c.fillStyle='rgba(0,0,0,.5)';round(c,13,49,454,164,12);c.fill();
  c.fillStyle=metal;round(c,12,39,456,164,10);c.fill();
  c.strokeStyle='#9b9789';c.lineWidth=.7;round(c,13,40,454,162,9);c.stroke();
  c.fillStyle='#e9cb88';c.font='600 12px system-ui';c.textAlign='left';c.textBaseline='middle';c.fillText('DEPARTURES',34,65);c.textAlign='right';c.fillStyle='#c9c9bc';c.font='11px system-ui';c.fillText('DESTINATION',445,65);
  c.fillStyle='#0a0b0a';round(c,24,84,432,100,6);c.fill();
  for(let j=0;j<tiles.length;j++){
   const a=tiles[j],x=32+j*47,y=91,w=41,h=84,cy=y+h/2;
   c.fillStyle='#050606';round(c,x-1,y-1,w+2,h+2,4);c.fill();
   if(!a.active){plate(c,x,y,w,h,a.cur,'top');plate(c,x,y,w,h,a.cur,'bottom')}
   else if(a.phase<.5){
     plate(c,x,y,w,h,a.next,'top');plate(c,x,y,w,h,a.cur,'bottom');
     plate(c,x,y,w,h,a.cur,'top',Math.cos(a.phase*PI),a.phase*.65);
   }else{
     plate(c,x,y,w,h,a.next,'top');plate(c,x,y,w,h,a.cur,'bottom');
     plate(c,x,y,w,h,a.next,'bottom',Math.sin((a.phase-.5)*PI),(.99-a.phase)*.48);
   }
   line(c,x,cy,x+w,cy,'#030404',2.8);line(c,x,cy+1.3,x+w,cy+1.3,'rgba(201,205,188,.21)',.6);
   for(const dx of [2,w-2]){dots(c,x+dx,cy,1.5,'#64645b')}
  }
  for(const x of [20,460])for(const y of [48,194]){dots(c,x,y,3.4,'#161817');line(c,x-2,y+1,x+2,y-1,'#8b8a7d',.9)}
  c.fillStyle='#a4a197';c.font='10px system-ui';c.textAlign='center';c.fillText(busy?'UPDATING  ·  フラップ回転中':'DESTINATION SET  ·  表示確定',240,221);c.textBaseline='alphabetic';c.textAlign='start';
 }};
}
function crtPhosphor(){
 // Logical phosphor screen: emitted light is integrated with exponential decay.
 const face=document.createElement('canvas');face.width=340;face.height=170;const pc=face.getContext('2d');
 let powered=true,on=1,time=0,serial=0,boot=0;
 const sequences=[
  'SYSTEM READY','> CHECK DISPLAY','SCAN  [##########]','SIGNAL STABLE',
  '> PRINT HELLO','HELLO, VISITOR!','> LOADING...','FRAME COMPLETE'
 ];
 function reset(){powered=true;on=1;time=0;serial=0;boot=0;pc.clearRect(0,0,340,170)}
 function toggle(){powered=!powered;if(powered){boot=0;time=0;serial=0}}
 reset();
 function glowText(text,x,y,color='#a0ff96',size=14){
  pc.font='bold '+size+'px ui-monospace, SFMono-Regular, Consolas, monospace';pc.textAlign='left';pc.textBaseline='alphabetic';
  pc.fillStyle=color;pc.shadowColor='#4eff56';pc.shadowBlur=6;pc.fillText(text,x,y);pc.shadowBlur=0;pc.fillStyle='#c4ffb2';pc.globalAlpha=.75;pc.fillText(text,x,y);pc.globalAlpha=1
 }
 return {reset,action:toggle,pointer:toggle,draw(c,dt,p){
  time+=dt;
  const rate=powered?2.1:2.5;on=clamp(on+(powered?1:-1)*dt*rate,0,1);if(powered)boot+=dt;
  // Persistence varies from a short after-image to an exaggerated educational trace.
  const persistence=.055+1.30*p*p;
  if(dt>0){pc.globalCompositeOperation='destination-out';pc.fillStyle='rgba(0,0,0,'+(1-Math.exp(-dt/persistence))+')';pc.fillRect(0,0,340,170);pc.globalCompositeOperation='source-over'}
  if(powered){
    serial=Math.floor(boot/1.05);
    const lineNo=serial%sequences.length;
    const current=sequences[lineNo].slice(0,Math.min(sequences[lineNo].length,2+Math.floor((boot%1.05)*24)));
    glowText('TERMINAL  /  01',18,24,'#6ccf6d',12);
    glowText('> READY',18,49,'#89ee7b',14);
    glowText(current+(Math.floor(time*3)%2?'_':''),18,73,'#94fb80',14);
    // Fast-moving diagnostic trace makes changing phosphor persistence obvious.
    pc.shadowColor='#68ff54';pc.shadowBlur=12;pc.strokeStyle='rgba(137,255,109,.85)';pc.lineWidth=1.8;pc.beginPath();
    for(let i=0;i<=28;i++){const x=20+i*10.4,y=126+Math.sin(i*.44-time*4)*13+Math.sin(i*.83+time*2.6)*4;i===0?pc.moveTo(x,y):pc.lineTo(x,y)}pc.stroke();pc.shadowBlur=0;
    const cursor=18+((time*112)%304);pc.fillStyle='#b2ff9d';pc.shadowColor='#5aff5b';pc.shadowBlur=9;pc.fillRect(cursor,145,7,8);pc.shadowBlur=0;
  }
  base(c,'#2c2a25','#151817');
  // Curved smoked glass inset and neutral cabinet. No manufacturer's markings.
  let g=c.createLinearGradient(53,16,421,244);g.addColorStop(0,'#b5b0a4');g.addColorStop(.4,'#77776e');g.addColorStop(1,'#3e413d');
  c.fillStyle='#171918';c.beginPath();c.roundRect(39,11,402,235,15);c.fill();
  c.fillStyle=g;c.beginPath();c.roundRect(43,12,394,229,13);c.fill();c.strokeStyle='#d0cbbc';c.lineWidth=.8;c.stroke();
  c.fillStyle='#292e2a';c.beginPath();c.roundRect(57,23,366,188,25);c.fill();
  let glass=c.createRadialGradient(238,116,21,238,116,204);glass.addColorStop(0,'#152c1e');glass.addColorStop(.68,'#0c1c12');glass.addColorStop(1,'#040a08');
  c.fillStyle=glass;c.beginPath();c.roundRect(66,30,348,175,22);c.fill();
  c.save();c.beginPath();c.roundRect(66,30,348,175,22);c.clip();
  if(on>0.001){
   // Vertical collapse then horizontal collapse of the raster.
   const sy=on<.34?.012:Math.pow((on-.34)/.66,1.6)*.988+.012;
   const sx=on<.34?Math.max(.01,on/.34):1;
   const rasterW=340*sx,rasterH=Math.max(1,170*sy);
   c.globalAlpha=Math.min(1,.45+on);
   c.drawImage(face,240-rasterW/2,117.5-rasterH/2,rasterW,rasterH);
   c.globalAlpha=1;
   if(on<.92){c.shadowColor='#75ff78';c.shadowBlur=12;c.fillStyle='rgba(163,255,151,'+((1-on)*.75)+')';c.fillRect(240-rasterW/2,117,Math.max(1,rasterW),Math.max(1,sy*1.4));c.shadowBlur=0}
  }else if(persistence>0&&powered===false){
   c.globalAlpha=.05;c.drawImage(face,239,117,2,1);c.globalAlpha=1
  }
  for(let y=31;y<205;y+=3){c.fillStyle='rgba(0,0,0,.18)';c.fillRect(66,y,348,1)}
  if(on>.2){c.fillStyle='rgba(116,255,139,.065)';c.fillRect(66,31+(time*65)%172,348,8)}
  let vignette=c.createRadialGradient(240,118,75,240,118,204);vignette.addColorStop(0,'rgba(0,0,0,0)');vignette.addColorStop(.68,'rgba(0,0,0,.08)');vignette.addColorStop(1,'rgba(0,0,0,.78)');c.fillStyle=vignette;c.fillRect(66,30,348,175);
  const reflection=c.createLinearGradient(72,30,160,132);reflection.addColorStop(0,'rgba(225,235,217,.12)');reflection.addColorStop(1,'rgba(225,235,217,0)');c.fillStyle=reflection;c.fillRect(66,30,348,175);
  c.restore();c.strokeStyle='#121a14';c.lineWidth=2;c.beginPath();c.roundRect(66,30,348,175,22);c.stroke();
  dots(c,68,223,4,powered?'#a7ef8d':'#383e33');if(powered){c.shadowColor='#a9ff8f';c.shadowBlur=8;dots(c,68,223,2,'#c6ffab');c.shadowBlur=0}
  c.font='10px system-ui';c.fillStyle='#242923';c.textAlign='left';c.fillText('MONOCHROME DISPLAY',78,226);c.textAlign='right';c.fillText(powered?'POWER ON':'POWER OFF',411,226);c.textAlign='start';
 }};
}


/* Loading Museum v0.3 — three original procedural optical exhibits.
   No imported effect code, photos, textures, fonts or runtime dependencies. 
   The models are interactive visual approximations, not physical solvers. */
const opticalVertex = 'attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}';
const opticalPrefix = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 resolution;
uniform vec2 center;
uniform float time;
uniform float amount;
#define PI 3.14159265359
float sat(float x){return clamp(x,0.,1.);}
float hash21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
`;
function makeOpticalGL(fragment,w=480,h=260){
  const surface=document.createElement('canvas');surface.width=w;surface.height=h;
  let gl=null, program=null, uniforms=null, issue='';
  function setup(){
    try{
      gl=surface.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true,powerPreference:'low-power'});
      if(!gl)throw Error('WebGL unavailable');
      registerGL(gl);
      const compile=(kind,src)=>{const shader=gl.createShader(kind);gl.shaderSource(shader,src);gl.compileShader(shader);if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const err=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(err)}return shader};
      const vert=compile(gl.VERTEX_SHADER,opticalVertex),frag=compile(gl.FRAGMENT_SHADER,opticalPrefix+fragment);
      program=gl.createProgram();gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);gl.deleteShader(vert);gl.deleteShader(frag);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      gl.useProgram(program);const pos=gl.getAttribLocation(program,'pos');gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
      uniforms={};for(const k of ['resolution','center','time','amount'])uniforms[k]=gl.getUniformLocation(program,k);
      gl.viewport(0,0,w,h);gl.uniform2f(uniforms.resolution,w,h);issue='';
    }catch(e){issue=String(e);program=null;console.info('Optical renderer fallback:',issue)}
  }
  surface.addEventListener('webglcontextlost',event=>{event.preventDefault();issue='context lost';program=null});
  surface.addEventListener('webglcontextrestored',setup);setup();
  return {
    get active(){return !!program&&!!gl&&!gl.isContextLost()},
    draw(c,t,p,x,y){
      if(!this.active)return false;
      try{
        gl.useProgram(program);gl.uniform2f(uniforms.center,(x-W/2)/H,(H/2-y)/H);gl.uniform1f(uniforms.time,t);gl.uniform1f(uniforms.amount,p);
        gl.drawArrays(gl.TRIANGLES,0,3);
        if(gl.isContextLost())return false;
        c.drawImage(surface,0,0,W,H);return true;
      }catch(e){issue=String(e);program=null;return false}
    },
    get issue(){return issue}
  };
}
const glassShader = `
vec3 backdrop(vec2 p){
  vec2 q=p+vec2(.11*sin(p.y*4.+time*.21),.045*sin(p.x*8.));
  float wave=sin(q.x*5.4+q.y*4.)*.5+.5;
  vec3 navy=vec3(.055,.12,.27), teal=vec3(.025,.64,.60), violet=vec3(.36,.15,.74);
  vec3 col=mix(navy,teal,smoothstep(.18,.77,wave));
  col=mix(col,violet,smoothstep(.04,.56,q.y+.16*sin(q.x*4.0)));
  vec2 g=abs(fract(q*6.5)-.5);float grid=1.-smoothstep(.016,.033,min(g.x,g.y));
  col=mix(col,vec3(.94,.98,.92),grid*.34);
  float disk=1.-smoothstep(.23,.235,length(p-vec2(-.58,.16)));
  col=mix(col,vec3(1.,.67,.22),disk*.88);
  float disk2=1.-smoothstep(.27,.276,length(p-vec2(.61,-.22)));
  col=mix(col,vec3(.91,.27,.46),disk2*.9);
  float stripe=smoothstep(.02,.025,abs(q.y-.2*q.x-.17));
  col=mix(col,vec3(.84,.97,1.),(1.-stripe)*.65);
  return col;
}
void main(){
 vec2 p=(gl_FragCoord.xy-resolution*.5)/resolution.y;
 vec2 q=p-center;float radius=.35+.013*sin(time*1.25),r=length(q)/radius;
 vec3 col=backdrop(p);
 float shadow=exp(-pow(length(q-vec2(.035,-.047))/(radius*.98),5.));
 col*=1.-.24*shadow;
 if(r<1.004){
   float z=sqrt(max(0.,1.-r*r)),k=(.15+.57*amount)*(.38+.62*z);
   vec2 warped=center+q*(1.-k);
   vec2 ca=normalize(q+vec2(.00001))*(.002+.018*amount)*pow(r,4.);
   vec3 tr=vec3(backdrop(warped+ca).r,backdrop(warped).g,backdrop(warped-ca).b);
   vec3 n=normalize(vec3(q/radius,z));
   float fres=pow(1.-z,3.3),edge=exp(-pow((r-.975)/.019,2.));
   float shine=pow(max(0.,dot(n,normalize(vec3(-.44,.69,.68)))),57.);
   float lower=pow(max(0.,dot(n,normalize(vec3(.53,-.76,.36)))),24.);
   float gleam=pow(max(0.,dot(normalize(q+vec2(.00001)),normalize(vec2(-.58,.81)))),6.)*exp(-pow((r-.91)/.047,2.));
   tr=mix(tr,vec3(.56,.88,.95),fres*.32);
   tr+=vec3(.94,1.,1.)*(shine*.70+gleam*.47+edge*.35);
   tr+=vec3(.45,.91,1.)*lower*.25;
   col=mix(col,tr,1.-smoothstep(.995,1.004,r));
 }
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;
const ferroShader = `
vec2 nearestHex(vec2 p){
 vec2 s=vec2(1.,1.7320508);vec2 a=mod(p+s*.5,s)-s*.5;vec2 b=mod(p,s)-s*.5;
 return dot(a,a)<dot(b,b)?a:b;
}
float pool(vec2 q){return length(q/vec2(1.48,1.06));}
float heightField(vec2 q){
 float rad=pool(q),outer=1.-smoothstep(.83,1.02,rad);
 vec2 shift=vec2(center.x*1.76,center.y*1.2);
 float magnetic=exp(-dot((q-shift)*vec2(.92,1.03),(q-shift)*vec2(.92,1.03))*.80);
 vec2 d=nearestHex(q/0.27)*.27;
 float peak=pow(max(0.,1.-length(d)/.157),1.55);
 float edge=1.-smoothstep(.63,.98,rad);
 float wave=.88+.12*sin(time*2.0+length(q-shift)*4.5);
 return -.20+.24*outer+edge*magnetic*peak*(.14+.98*amount)*wave;
}
vec3 envColor(vec3 r){
 vec3 e=vec3(.066,.078,.086)+vec3(.34,.39,.44)*sat(r.y);
 float big=pow(sat(dot(r,normalize(vec3(-.47,.78,.41)))),9.);
 float strip=pow(sat(dot(r,normalize(vec3(.74,.57,-.38)))),20.);
 float soft=pow(sat(dot(r,normalize(vec3(.11,.93,.35)))),4.);
 e+=vec3(1.,.94,.81)*big*1.72+vec3(.59,.79,1.)*strip*1.45+vec3(.37,.44,.49)*soft*.50;
 e+=vec3(.42,.47,.50)*pow(abs(r.x),4.)+vec3(.26,.34,.42)*pow(sat(r.z),4.);
 return e;
}
void main(){
 vec2 uv=(gl_FragCoord.xy-resolution*.5)/resolution.y;
 vec3 ro=vec3(0.,1.82,2.77),target=vec3(0.,.21,0.);
 vec3 fw=normalize(target-ro),rt=normalize(cross(fw,vec3(0.,1.,0.))),up=cross(rt,fw);
 vec3 ray=normalize(fw+uv.x*rt*.72+uv.y*up*.72);
 float groundT=(-.075-ro.y)/ray.y;
 vec3 ground=ro+ray*groundT;
 float gr=pool(ground.xz);
 float shadow=exp(-pow(gr*.87,4.));
 vec3 col=mix(vec3(.11,.125,.14),vec3(.022,.027,.032),shadow*.84);
 col*=.92+.08*clamp(uv.y+.5,0.,1.);
 float t=max(0.,(1.19-ro.y)/ray.y);float last=t;bool hit=false;vec3 pos=ro+ray*t;
 for(int i=0;i<95;i++){
   pos=ro+ray*t;float d=pos.y-heightField(pos.xz);
   if(d<.002){hit=true;break;}
   if(t>groundT+.02)break;
   last=t;t+=clamp(d*.25,.005,.084);
 }
 if(hit&&pool(pos.xz)<1.04&&t<groundT+.06){
   float lo=last,hi=t;
   for(int j=0;j<5;j++){float m=(lo+hi)*.5;vec3 s=ro+ray*m;if(s.y>heightField(s.xz))lo=m;else hi=m;}
   pos=ro+ray*hi;
   float e=.0035;
   vec3 n=normalize(vec3(heightField(pos.xz-vec2(e,0.))-heightField(pos.xz+vec2(e,0.)),2.*e,heightField(pos.xz-vec2(0.,e))-heightField(pos.xz+vec2(0.,e))));
   vec3 refl=reflect(ray,n);
   float fres=pow(1.-sat(dot(n,-ray)),2.7);
   vec3 spec=envColor(refl);
   float light=sat(dot(n,normalize(vec3(-.45,.88,.25))));
   float deep=1.-smoothstep(.04,.52,pos.y);
   col=vec3(.015,.018,.022)+spec*(.64+.48*fres+.24*light);
   col*=1.-deep*.14;
   float rim=pow(sat(dot(n,normalize(vec3(.5,.24,-.78)))),11.);
   col+=vec3(.17,.24,.29)*rim*.35;
   col=col/(col+vec3(.72));col=pow(col,vec3(.83));
 }
 gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;
const gravityShader = `
vec3 starLayer(vec2 p,float scale,float seed){
 vec2 g=p*scale;vec2 id=floor(g),f=fract(g);
 float rnd=hash21(id+seed);vec2 pos=vec2(.15+.70*hash21(id+seed+1.),.15+.70*hash21(id+seed+2.));
 float d=length(f-pos),s=.025+.038*rnd;
 float core=exp(-pow(d/s,2.))*smoothstep(.77,.98,rnd);
 float glow=exp(-d*12.)*smoothstep(.95,.999,rnd)*.45;
 vec3 color=mix(vec3(.56,.74,1.),vec3(1.,.77,.48),hash21(id+seed+4.));
 return color*(core+glow);
}
vec3 sky(vec2 p){
 float cloud=.5+.5*sin(p.x*4.+p.y*8.+sin(p.x*9.-p.y*4.));
 vec3 col=vec3(.006,.010,.022)+vec3(.027,.022,.064)*cloud*.6;
 col+=starLayer(p,18.,2.)*.83+starLayer(p,36.,59.)*.35+starLayer(p,73.,111.)*.13;
 return col;
}
void main(){
 vec2 p=(gl_FragCoord.xy-resolution*.5)/resolution.y,q=p-center;
 float r=length(q),theta=atan(q.y,q.x),mass=.055+.13*amount;
 float horizon=.126+.082*amount;
 vec2 src=center+q*(1.-mass/max(dot(q,q),.004));
 vec3 col=sky(src);
 float er=sqrt(mass);
 col+=vec3(.10,.075,.045)*exp(-pow((r-er)/.060,2.))*.35;
 // Inclined luminous disk, rotating procedural bands.  Its rear appears bent
 // into a stylized upper arc; this is not a relativistic ray-tracing solution.
 float rr=length(vec2(q.x,q.y/.29));
 float ring1=exp(-pow((rr-(.34+.06*amount))/.10,2.));
 float bands=(.62+.38*sin(rr*88.-time*2.7+sin(theta*8.+time*.9)*1.9));
 float disk=ring1*bands;
 float side=.80+.20*cos(theta-time*.12);
 float a=exp(-pow((r-(horizon+.064+.014*sin(theta*2.)))/.024,2.));
 float upper=smoothstep(-.035,.075,q.y),rear=a*upper*(.55+.45*pow(abs(sin(theta)),.4));
 float photon=exp(-pow((r-(horizon+.014))/.0075,2.));
 float halo=exp(-abs(r-(horizon+.032))*16.)*.32;
 col+=vec3(1.,.24,.025)*(disk*1.44*side+rear*1.38+halo);
 col+=vec3(1.,.77,.35)*(pow(disk,3.)*.95+pow(rear,3.)*.80+photon*.80);
 float black=1.-smoothstep(horizon-.003,horizon+.005,r);
 col=mix(col,vec3(.001,.0014,.003),black);
 // The near side of the disk crosses in front of the dark central region.
 float front=disk*(1.-smoothstep(-.05,.018,q.y))*smoothstep(.04,.105,rr);
 col+=vec3(1.,.27,.035)*front*.87+vec3(1.,.75,.37)*pow(front,4.)*.64;
 col=1.-exp(-col*1.22);gl_FragColor=vec4(clamp(col,0.,1.),1.);
}
`;
function glassFallback(){
 const img=document.createElement('canvas');img.width=W;img.height=H;const x=img.getContext('2d');
 return (c,t,p,cx,cy)=>{
   const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#24498f');g.addColorStop(.46,'#299d96');g.addColorStop(1,'#963b90');x.fillStyle=g;x.fillRect(0,0,W,H);
   const shift=(t*8)%30;
   for(let i=-60;i<W+30;i+=30)line(x,i+shift,0,i+60+shift,H,'#d4f6ff66',1);
   for(let j=-27;j<H+27;j+=27)line(x,0,j,W,j,'#ffffff65',1);
   for(const [bx,by,rr,ca,cb] of [[87+Math.sin(t*.6)*17,84,63,'#ffe2a1','#da7e22'],[405,190+Math.cos(t*.55)*13,70,'#f396bd','#bb367c']]){
      const orb=x.createRadialGradient(bx-rr*.3,by-rr*.35,rr*.1,bx,by,rr);orb.addColorStop(0,ca);orb.addColorStop(1,cb);dots(x,bx,by,rr,orb)
   }
   c.drawImage(img,0,0);const radius=H*.35;
   c.shadowColor='#06132788';c.shadowBlur=16;dots(c,cx+5,cy+9,radius,'#16293966');c.shadowBlur=0;
   for(let i=0;i<22;i++){const r=radius*(1-i/22),s=1+(p*.8+.2)*(i/22*.8+.15);c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip();c.translate(cx,cy);c.scale(s,s);c.translate(-cx,-cy);c.drawImage(img,0,0);c.restore()}
   const rim=c.createRadialGradient(cx,cy,radius*.69,cx,cy,radius);rim.addColorStop(0,'#bce9ff00');rim.addColorStop(.88,'#bce9ff26');rim.addColorStop(1,'#eaffffcc');dots(c,cx,cy,radius,rim);
   c.strokeStyle='#e8ffffc0';c.lineWidth=3;c.beginPath();c.arc(cx,cy,radius*.92,PI*1.05,PI*1.61);c.stroke();
   c.strokeStyle='#bdeaff77';c.lineWidth=1.7;c.beginPath();c.arc(cx,cy,radius*.96,PI*.02,PI*.42);c.stroke()
 };
}
function ferroFallback(){
 return (c,t,p,cx,cy)=>{
   base(c,'#343b40','#0b1017');
   c.shadowBlur=23;c.shadowColor='#000000a0';c.fillStyle='#090d11';c.beginPath();c.ellipse(240,174,181,68,0,0,TAU);c.fill();c.shadowBlur=0;
   let pool=c.createLinearGradient(0,92,0,231);pool.addColorStop(0,'#536068');pool.addColorStop(.20,'#12191d');pool.addColorStop(.84,'#090d11');pool.addColorStop(1,'#46545a');c.fillStyle=pool;c.beginPath();c.ellipse(240,162,180,67,0,0,TAU);c.fill();
   const glow=c.createRadialGradient(185,151,15,240,166,170);glow.addColorStop(0,'#82909880');glow.addColorStop(1,'#00000000');c.fillStyle=glow;c.beginPath();c.ellipse(240,162,176,64,0,0,TAU);c.fill();
   for(let j=0;j<10;j++)for(let i=0;i<16;i++){
     const jitter=Math.sin(i*95.1+j*51.2),x=70+i*22+(j%2)*11+jitter*2.2,y=104+j*12.3+Math.sin(i*31.7+j*19.1)*1.6,r=Math.hypot((x-240)/175,(y-157)/65);if(r>.97)continue;
     const d=Math.hypot((x-cx)/117,(y-(cy*.40+100))/53),mag=Math.exp(-d*d*.78);
     const edge=Math.pow(1-r*r,.55),h=(5+(5+90*p)*mag)*edge*(.91+.09*Math.sin(t*2.2+r*10+i*.3));
     const sw=2+11*edge,tilt=(cx-x)*mag*p*.034;
     const g=c.createLinearGradient(x-sw,y-h*.22,x+sw,y-h*.46);g.addColorStop(0,'#05070a');g.addColorStop(.22,'#182127');g.addColorStop(.37,'#82939c');g.addColorStop(.48,'#d0d8d8');g.addColorStop(.57,'#475962');g.addColorStop(.72,'#0a1014');g.addColorStop(1,'#202c34');
     c.fillStyle=g;c.beginPath();c.moveTo(x-sw,y);c.bezierCurveTo(x-sw*.52,y-1,x-sw*.15,y-h*.68,x+tilt,y-h);c.bezierCurveTo(x+tilt+sw*.19,y-h*.70,x+sw*.52,y-1,x+sw,y);c.ellipse(x,y,sw,3.5,0,0,PI);c.closePath();c.fill();
     if(h>16){c.strokeStyle='#b8c9cc66';c.lineWidth=.8;c.beginPath();c.moveTo(x+tilt,y-h+1);c.quadraticCurveTo(x-sw*.18,y-h*.46,x-sw*.39,y-1);c.stroke()}
   }
   c.strokeStyle='#748b9344';c.lineWidth=1.2;c.beginPath();c.ellipse(240,162,178,66,0,.10,PI*.89);c.stroke()
 };
}
function gravityFallback(){
 const stars=Array.from({length:480},(_,i)=>[Math.sin(i*89.78)*.5+.5,Math.sin(i*43.37+2)*.5+.5,.35+(Math.sin(i*72.3)*.5+.5)*1.25]);
 return (c,t,p,cx,cy)=>{
   base(c,'#11152d','#03050e');
   const neb=c.createRadialGradient(W*.26,H*.37,0,W*.32,H*.40,W*.53);neb.addColorStop(0,'#4a32512c');neb.addColorStop(1,'#151b3600');c.fillStyle=neb;c.fillRect(0,0,W,H);
   const r=H*(.13+.08*p),mass=H*H*(.055+.13*p);
   for(let i=0;i<stars.length;i++){
     const [u,v,b]=stars[i],px=u*W,py=v*H,dx=px-cx,dy=py-cy,d=Math.hypot(dx,dy);if(d<1)continue;
     const root=Math.sqrt(d*d+4*mass),a=(d+root)/(2*d),a2=(d-root)/(2*d);
     const color=i%5===0?'#ffe0b8':'#b8cdf6';
     dots(c,cx+dx*a,cy+dy*a,b,color);
     if(d<155&&Math.abs(a2*d)>r)dots(c,cx+dx*a2,cy+dy*a2,b*.5,'#e2d5bc70')
   }
   c.save();c.translate(cx,cy);
   const rx=r*2.28,ry=r*.56,glow=c.createRadialGradient(0,0,r*.8,0,0,rx*1.24);glow.addColorStop(0,'#ff541900');glow.addColorStop(.38,'#ff531a1b');glow.addColorStop(.68,'#e95b1822');glow.addColorStop(1,'#ff6a1500');dots(c,0,0,rx*1.24,glow);
   function band(side){
     for(let k=13;k>=0;k--){
       const a=rx+(k-6)*2.3,b=ry+(k-6)*.76;c.lineWidth=2.1+k*.32;c.globalAlpha=.045+(13-k)*.023;c.strokeStyle=k%3===0?'#ffcd72':k%3===1?'#ff6b18':'#d94a16';
       c.beginPath();let a0=side==='rear'?PI:0,a1=side==='rear'?TAU:PI;
       for(let i=0;i<=85;i++){const an=mix(a0,a1,i/85),v=1+.022*Math.sin(an*17-t*1.8+k*.75);const bx=a*Math.cos(an)*v,by=b*Math.sin(an)*v;i?c.lineTo(bx,by):c.moveTo(bx,by)}c.stroke()
     }
     c.globalAlpha=1;
     for(let i=0;i<18;i++){const phase=((i*.37+t*.29)%PI),a0=side==='rear'?PI+phase:phase,span=.10+((i%4)*.04),rad=rx-(i%6)*3; c.strokeStyle=i%4===0?'#fff2bc':'#ff953f';c.globalAlpha=.28+(i%4)*.09;c.lineWidth=.8+(i%3)*.55;c.beginPath();c.ellipse(0,0,rad,ry-(i%6)*.7,0,a0,Math.min(side==='rear'?TAU:PI,a0+span));c.stroke()}
     c.globalAlpha=1
   }
   band('rear');dots(c,0,0,r,'#010206');
   c.shadowColor='#ff7b25';c.shadowBlur=18;
   for(let i=8;i>=0;i--){c.globalAlpha=.08+i*.018;c.strokeStyle=i%2?'#ff7b29':'#ffd487';c.lineWidth=1+i*.8;c.beginPath();c.arc(0,0,r*(1.03+i*.024),PI*.92,TAU+PI*.08);c.stroke()}
   c.globalAlpha=1;c.shadowBlur=0;band('front');c.restore()
 };
}
function opticalEffect(fragment,fallback,w,h,mode){
  const shader=makeOpticalGL(fragment,w,h);let t=0,x=W*.5,y=H*.5,tx=x,ty=y,preset=0,elapsed=1,prevParam=-1;
  const presets=[[W*.5,H*.5],[W*.33,H*.40],[W*.68,H*.61]];
  function action(){preset=(preset+1)%presets.length;[tx,ty]=presets[preset];elapsed=1}
  return {
    get renderMode(){return shader.active?'WebGL / '+mode:'Canvas 2D / 簡易模型'},
    reset(){t=0;x=tx=W*.5;y=ty=H*.5;preset=0;elapsed=1;prevParam=-1},
    action,
    pointer(px,py){tx=clamp(px,W*.12,W*.88);ty=clamp(py,H*.13,H*.87);elapsed=1},
    draw(c,dt,p){
      t+=dt;elapsed+=dt;if(dt===0){x=tx;y=ty}else{x=mix(x,tx,Math.min(1,dt*9));y=mix(y,ty,Math.min(1,dt*9))}
      // The gallery draws on a retained 2D destination. Limit expensive
      // procedural frames to ~30 Hz while keeping paused edits responsive.
      if(elapsed<.032&&dt>0&&p===prevParam)return;
      elapsed=0;prevParam=p;
      if(!shader.draw(c,t,p,x,y))fallback(c,t,p,x,y);
    }
  };
}
function opticalGlass(){return opticalEffect(glassShader,glassFallback(),560,304,'屈折モデル')}
function opticalFerro(){return opticalEffect(ferroShader,ferroFallback(),400,217,'高さ場モデル')}
function opticalGravity(){return opticalEffect(gravityShader,gravityFallback(),480,260,'重力レンズ近似')}

/* v0.4 original interactive animation components; no external media or code. */
function motionRound(c,x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,r)}
function motionText(c,s,x,y,size=14,color='#bdcadc',align='left',weight='500'){
 c.fillStyle=color;c.font=weight+' '+size+'px system-ui, sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);c.textAlign='start';c.textBaseline='alphabetic'
}
const motionEase=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
function createStickerPeel(){
 const sticker=document.createElement('canvas');sticker.width=250;sticker.height=166;
 const g=sticker.getContext('2d');const sw=250,sh=166,ox=115,oy=46;
 let fill=g.createLinearGradient(0,0,sw,sh);fill.addColorStop(0,'#007e78');fill.addColorStop(.58,'#136b72');fill.addColorStop(1,'#173950');g.fillStyle=fill;motionRound(g,0,0,sw,sh,17);g.fill();
 g.save();motionRound(g,0,0,sw,sh,17);g.clip();for(let i=0;i<34;i++){g.strokeStyle='rgba(171,245,222,.10)';g.lineWidth=1.15;g.beginPath();g.arc(202,150,14+i*6,PI,TAU);g.stroke()}g.restore();
 g.strokeStyle='#e2d5ac';g.lineWidth=1.3;motionRound(g,8,8,sw-16,sh-16,12);g.stroke();
 dots(g,56,62,25,'#f1d49b');g.fillStyle='#14545d';g.beginPath();g.arc(65,52,19,0,TAU);g.fill();
 motionText(g,'MOTION',21,111,34,'#fff5d7','left','800');motionText(g,'LOADING MUSEUM',22,137,11,'#e0ebd6','left','600');
 let q=.25,goal=.25,t=0,dragging=false,dragStart=0,dragOrigin=.25,userMoved=false;
 function toggle(){goal=goal>.50?0:1;userMoved=true;t=0}
 function reset(){q=goal=.25;t=0;dragging=false;userMoved=false}
 // More direct polygon for the clipped diagonal within sticker coordinates.
 function clipCorner(c,k,back){c.beginPath();if(back){c.moveTo(k+700,-700);c.lineTo(900,-700);c.lineTo(900,900);c.lineTo(-700,900);c.lineTo(-700,k+700)}else{c.moveTo(-700,-700);c.lineTo(k+700,-700);c.lineTo(-700,k+700)}c.closePath();c.clip()}
 return {reset,action:toggle,pointer:toggle,
  startDrag(x,y){dragging=true;dragStart=x;dragOrigin=q;userMoved=true;t=0},
  drag(x,y){q=goal=clamp(dragOrigin+(dragStart-x)/205,0,1)},
  endDrag(moved,cancelled){dragging=false;if(!moved&&!cancelled)toggle()},
  draw(c,dt,p){
   base(c,'#a9afa9','#737f7c');
   const paper=c.createLinearGradient(0,14,W,H);paper.addColorStop(0,'#f1eee4');paper.addColorStop(1,'#d2cbb9');c.fillStyle=paper;c.shadowColor='#25302c77';c.shadowBlur=15;motionRound(c,40,14,400,232,11);c.fill();c.shadowBlur=0;
   for(let i=0;i<480;i++){let x=48+(Math.sin(i*71.92)*.5+.5)*384,y=22+(Math.sin(i*13.744)*.5+.5)*215;c.fillStyle='rgba(97,91,74,.075)';c.fillRect(x,y,.7,.7)}
   if(!dragging){t+=dt;if(!userMoved&&t>2.1){t=0;goal=goal>.5?.18:.92}q=mix(q,goal,Math.min(1,dt*(4+5*p)));if(Math.abs(q-goal)<.001)q=goal}
   // As the diagonal advances, the remaining face is clipped and the released
   // section is reflected across that diagonal. Shading approximates a curled edge.
   const k=sw+sh-(sw+sh)*(.50*q);
   c.save();c.translate(ox,oy);
   c.strokeStyle='#928e7f55';c.lineWidth=1;motionRound(c,0,0,sw,sh,17);c.stroke();
   c.save();clipCorner(c,k,false);c.shadowColor='#1c3b3555';c.shadowBlur=9;c.shadowOffsetY=4;c.drawImage(sticker,0,0);c.restore();
   if(q>.007){
    // Cast shadow of the released flap, then underside with a bright rolled lip.
    c.save();c.translate(6+q*5,8+q*7);c.transform(0,-1,-1,0,k,k);motionRound(c,0,0,sw,sh,17);c.clip();clipCorner(c,k,true);c.fillStyle='rgba(25,40,38,.23)';c.filter='blur(5px)';c.fillRect(0,0,sw,sh);c.filter='none';c.restore();
    c.save();c.transform(0,-1,-1,0,k,k);motionRound(c,0,0,sw,sh,17);c.clip();clipCorner(c,k,true);
    const shade=c.createLinearGradient(k*.5,k*.5,k*.5+85,k*.5+85);shade.addColorStop(0,'#f9f6e9');shade.addColorStop(.12,'#d3d6c8');shade.addColorStop(.31,'#a8b3ac');shade.addColorStop(.56,'#e9e7d9');shade.addColorStop(1,'#c6cbbd');c.fillStyle=shade;c.fillRect(0,0,sw,sh);
    for(let j=0;j<12;j++){c.strokeStyle='rgba(84,110,104,.04)';c.beginPath();c.moveTo(0,j*20);c.lineTo(sw,sh-j*7);c.stroke()}
    c.strokeStyle='#fffff1';c.lineWidth=1.8;motionRound(c,.8,.8,sw-1.6,sh-1.6,16);c.stroke();c.restore();
    c.save();motionRound(c,0,0,sw,sh,17);c.clip();c.lineWidth=1.4+2.8*p;c.strokeStyle='#f9f5dfb0';c.beginPath();c.moveTo(k-sh,sh);c.lineTo(k,0);c.stroke();c.restore()
   }
   c.restore();
   motionText(c,Math.round(q*100)+'% めくり量',407,226,12,'#31443e','right','650');
 }};
}
function createOrigamiTransition(){
 const tw=320,th=172,N=5;
 function texture(index){
  const out=document.createElement('canvas');out.width=tw;out.height=th;const c=out.getContext('2d');
  const sets=[['#203c65','#58b6b3','#f4d8a1','COAST'],['#183d38','#8ca973','#edc887','FOREST'],['#372c58','#a67cbb','#ffe3a4','NIGHT']];
  const [a,b,d,title]=sets[index];let sky=c.createLinearGradient(0,0,0,th);sky.addColorStop(0,a);sky.addColorStop(1,b);c.fillStyle=sky;c.fillRect(0,0,tw,th);
  dots(c,246,49,29,d);
  for(let layer=0;layer<3;layer++){c.fillStyle=[a,b,a][layer];c.globalAlpha=.55+layer*.16;c.beginPath();c.moveTo(0,th);c.lineTo(0,99+layer*15);for(let x=0;x<=tw;x+=12){let y=100+layer*18+Math.sin(x*.026+layer*1.4+index)*12+Math.cos(x*.051+layer)*5;c.lineTo(x,y)}c.lineTo(tw,th);c.closePath();c.fill()}c.globalAlpha=1;
  c.strokeStyle='#ffffff5e';c.lineWidth=.8;c.strokeRect(10,10,tw-20,th-20);motionText(c,title,24,45,34,'#fff4dd','left','800');motionText(c,'ANIMATION WORKSHOP',25,67,10,'#f3efdf','left','650');motionText(c,'EXPERIMENT / 0'+(index+1),25,145,11,'#f5edce','left','600');
  return out
 }
 const textures=[0,1,2].map(texture);
 let idx=0,next=1,phase=0,active=false,hold=0;
 function action(){if(active)return;next=(idx+1)%textures.length;phase=0;active=true;hold=0}
 function reset(){idx=0;next=1;phase=0;active=false;hold=0}
 // Each triangular patch receives an affine map from the corresponding source
 // pixels, allowing the card to fold in projected 3-D without a third-party engine.
 function triangle(c,img,src,dst){
  const [s0,s1,s2]=src,[d0,d1,d2]=dst,ax=s1[0]-s0[0],ay=s1[1]-s0[1],bx=s2[0]-s0[0],by=s2[1]-s0[1],det=ax*by-ay*bx;if(Math.abs(det)<.0001)return;
  const dx=d1[0]-d0[0],dy=d1[1]-d0[1],ex=d2[0]-d0[0],ey=d2[1]-d0[1];
  const a=(dx*by-ex*ay)/det,b=(dy*by-ey*ay)/det,cc=(ex*ax-dx*bx)/det,d=(ey*ax-dy*bx)/det;
  c.save();c.beginPath();c.moveTo(...d0);c.lineTo(...d1);c.lineTo(...d2);c.closePath();c.clip();c.transform(a,b,cc,d,d0[0]-a*s0[0]-cc*s0[1],d0[1]-b*s0[0]-d*s0[1]);c.drawImage(img,0,0);c.restore();
 }
 return {reset,action,pointer:action,draw(c,dt,p){
   if(active){phase+=dt*(.39+1.05*p);if(phase>=1){idx=next;active=false;phase=0;hold=0}}
   else {hold+=dt;if(hold>3.6)action()}
   base(c,'#202b3c','#090e18');
   c.fillStyle='#0a0c1455';c.beginPath();c.ellipse(240,221,165,13,0,0,TAU);c.fill();
   let progress=active?phase:0,fold=active?Math.sin(progress*PI):0,angle=fold*1.52,which=active&&progress>=.5?next:idx;
   const cw=tw/N,points=[];let px=-tw*Math.cos(angle)/2,z=0;
   for(let j=0;j<=N;j++){const scale=320/(320-z);points.push([[240+px*scale,126-th*.5*scale],[240+px*scale,126+th*.5*scale]]);if(j<N){px+=cw*Math.cos(angle);z+=cw*Math.sin(angle)*(j%2===0?1:-1)}}
   if(fold<.004){c.drawImage(textures[which],240-tw/2,126-th/2)}else for(let i=0;i<N;i++){
    const [a,d]=points[i],[b,e]=points[i+1],sx=i*cw,ex=(i+1)*cw;
    triangle(c,textures[which],[[sx,0],[ex,0],[ex,th]],[a,b,e]);triangle(c,textures[which],[[sx,0],[ex,th],[sx,th]],[a,e,d]);
    c.beginPath();c.moveTo(...a);c.lineTo(...b);c.lineTo(...e);c.lineTo(...d);c.closePath();c.fillStyle=i%2===0?'rgba(255,240,212,'+(fold*.15)+')':'rgba(4,10,20,'+(fold*.47)+')';c.fill();
    if(fold>.015){c.strokeStyle=i%2?'#00000055':'#fff6d94c';c.lineWidth=.9;c.stroke()}
   }
   motionText(c,active?(progress<.5?'折り畳み中':'展開中'):'画面 '+(idx+1)+' / 3',240,239,12,'#b5c5d6','center','650')
 }};
}
function createParticleDissolve(){
 const N=1900,forms=[],names=['MOTION','ORBIT','CRYSTAL'];
 function make(index){
   const cv=document.createElement('canvas');cv.width=W;cv.height=H;const d=cv.getContext('2d');
   let g=d.createLinearGradient(95,40,390,220);const palettes=[['#a1ffe1','#5cc9fc','#4267df'],['#fce4ac','#ff9a53','#e94b81'],['#d8adff','#9b7cff','#4ddcf4']];for(let i=0;i<3;i++)g.addColorStop(i/2,palettes[index][i]);d.fillStyle=g;
   if(index===0){d.font='900 91px system-ui,sans-serif';d.textBaseline='middle';d.textAlign='center';d.fillText('MOVE',240,130,365);d.fillRect(98,186,284,5)}
   if(index===1){d.beginPath();d.arc(240,126,63,0,TAU);d.fill();d.save();d.translate(240,130);d.rotate(-.33);d.strokeStyle='#ffdd9b';d.lineWidth=14;d.beginPath();d.ellipse(0,0,132,31,0,0,TAU);d.stroke();d.restore();d.fillStyle='#fff1bf';d.beginPath();d.arc(364,58,12,0,TAU);d.fill()}
   if(index===2){const verts=[[240,34],[338,99],[302,183],[240,226],[178,183],[142,99]];d.beginPath();d.moveTo(...verts[0]);for(const v of verts.slice(1))d.lineTo(...v);d.closePath();d.fill();d.strokeStyle='#e8dbff';d.lineWidth=2.5;for(let i=0;i<6;i++){d.beginPath();d.moveTo(240,126);d.lineTo(...verts[i]);d.stroke()}}
   const data=d.getImageData(0,0,W,H).data,points=[];for(let y=20;y<H-20;y+=3)for(let x=30;x<W-30;x+=3){let k=(y*W+x)*4;if(data[k+3]>110)points.push([x,y,data[k],data[k+1],data[k+2]])}
   const res=[];for(let i=0;i<N;i++){const j=Math.floor(i*points.length/N),v=points[j];res.push(v.slice())}return res;
 }
 for(let i=0;i<3;i++)forms.push(make(i));
 const seeds=Array.from({length:N},(_,i)=>{const a=(((Math.imul(i+17,2654435761)>>>0)/4294967296))*TAU,sp=.2+((Math.sin(i*76.33)*.5+.5))*.8;return [Math.cos(a)*sp,Math.sin(a)*sp,Math.sin(i*8.21)*.5+.5]});
 let index=0,next=1,phase=0,hold=0,active=false;
 function action(){if(active)return;next=(index+1)%3;active=true;phase=0;hold=0}
 function reset(){index=0;next=1;phase=0;hold=0;active=false}
 return {reset,action,pointer:action,draw(c,dt,p){
   if(active){phase+=dt*.43;if(phase>=1){index=next;phase=0;active=false;hold=0}}
   else{hold+=dt;if(hold>2.2)action()}
   base(c,'#0e1728','#080d19');const t=active?phase:0;
   for(let i=0;i<N;i++){
    const a=forms[index][i],b=forms[next][i],seed=seeds[i],delay=seed[2]*.13;
    const local=clamp((t-delay)/(1-delay),0,1),m=motionEase(local),spread=active?Math.sin(local*PI)**1.2*(32+p*137):0;
    const spin=.8*Math.sin(local*TAU),cs=Math.cos(spin),sn=Math.sin(spin),dx=seed[0]*cs-seed[1]*sn,dy=seed[0]*sn+seed[1]*cs;
    const x=mix(a[0],b[0],m)+dx*spread,y=mix(a[1],b[1],m)+dy*spread*.68;
    const rgb=[2,3,4].map(k=>Math.round(mix(a[k],b[k],m)));c.fillStyle='rgba('+rgb.join(',')+','+(active?.69+seed[2]*.31:.92)+')';
    const size=active?1.4+seed[2]*2.1:2.35;c.fillRect(x-size*.5,y-size*.5,size,size);
    if(active&&i%31===0&&spread>20){c.fillStyle='rgba('+rgb.join(',')+',.2)';c.fillRect(x-4,y-4,8,8)}
   }
   motionText(c,active?(t<.5?'DISINTEGRATE':'REASSEMBLE'):names[index],240,24,11,'#a8bed5','center','650');
 }};
}
// Four data-flow examples. Edges refer to nodes and have explicit temporal
// phases, including a barrier before a combined output and a response path.
function createBeamStudio(){
 const C1='#75ffda',C2='#ffbd78',C3='#94b8ff';
 const nodes=(...a)=>a;
 const config={
  branch:{name:'分岐配信',nodes:nodes([53,132,'送信'],[240,132,'中継'],[427,70,'A'],[427,194,'B']),edges:[[0,1,0,1,C1],[1,2,1,1,C1],[1,3,1,1,C1]],end:2.0,note:'1つの信号を2つの宛先へ送る'},
  serial:{name:'直列処理',nodes:nodes([54,132,'入力'],[176,82,'検証'],[302,132,'処理'],[426,82,'完了']),edges:[[0,1,0,1,C1],[1,2,1,1,C1],[2,3,2,1,C3]],end:3.0,note:'前段の完了後、次の処理へ進む'},
  join:{name:'合流待ち',nodes:nodes([55,71,'入力A'],[55,193,'入力B'],[245,132,'合流'],[425,132,'出力']),edges:[[0,2,0,.9,C1],[1,2,.45,1.10,C3],[2,3,1.70,1,C1]],end:2.70,note:'両方の入力が到達してから送る'},
  duplex:{name:'要求・応答',nodes:nodes([65,134,'端末'],[240,134,'API'],[415,134,'保管庫']),edges:[[0,1,0,.8,C1,-34],[1,2,.8,.8,C1,-34],[2,1,1.85,.8,C2,34],[1,0,2.65,.8,C2,34]],end:3.45,note:'青緑：要求　橙：応答'}
 };
 let mode='branch',runs=[-.45],auto=0;
 function setMode(m){if(!config[m])return;mode=m;runs=[0];auto=0}
 function reset(){setMode('branch')}
 function action(){if(runs.length<7)runs.push(0);auto=0}
 function path(edge,n){let a=n[edge[0]],b=n[edge[1]],dy=edge[5]||0;return [[a[0],a[1]],[mix(a[0],b[0],.42),a[1]+dy],[mix(a[0],b[0],.62),b[1]+dy],[b[0],b[1]]]}
 function evaluate(a,t){let u=1-t;return [u*u*u*a[0][0]+3*u*u*t*a[1][0]+3*u*t*t*a[2][0]+t*t*t*a[3][0],u*u*u*a[0][1]+3*u*u*t*a[1][1]+3*u*t*t*a[2][1]+t*t*t*a[3][1]]}
 function pathLine(c,a,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.moveTo(...a[0]);c.bezierCurveTo(...a[1],...a[2],...a[3]);c.stroke()}
 return {reset,setMode,action,pointer:action,draw(c,dt,p){
   const cfg=config[mode];base(c,'#101d31','#080f1b');
   for(let y=20;y<H;y+=24)for(let x=20;x<W;x+=24)dots(c,x,y,.8,'#2c4260');
   motionText(c,cfg.name,22,23,15,'#e1f2f4','left','700');motionText(c,cfg.note,458,239,12,'#a9bccc','right','500');
   const speed=.40+p*1.65;auto+=dt*speed;if(auto>cfg.end+.72){action()}runs=runs.map(r=>r+dt*speed).filter(r=>r<cfg.end+.56);
   const paths=cfg.edges.map(e=>path(e,cfg.nodes));paths.forEach((a,i)=>pathLine(c,a,cfg.edges[i][4]+'32',2.1));
   const active=new Set(),lastRun=runs.length?runs[runs.length-1]:-1;
   for(const r of runs)cfg.edges.forEach((e,i)=>{
    const v=(r-e[2])/e[3];if(v>=0&&v<=1){
      for(let j=15;j>=0;j--){let t=v-j*.015;if(t<0)continue;const q=evaluate(paths[i],t);c.shadowColor=e[4];c.shadowBlur=j===0?15:4;c.globalAlpha=(1-j/17)*.9;dots(c,q[0],q[1],j===0?4.9:2.5,e[4])}
      c.shadowBlur=0;c.globalAlpha=1;if(v>.88)active.add(e[1]);if(v<.08)active.add(e[0])
    }
   });
   cfg.nodes.forEach(([x,y,label],i)=>{const hot=active.has(i);
     if(hot){const g=c.createRadialGradient(x,y,2,x,y,29);g.addColorStop(0,'#83ffe66a');g.addColorStop(1,'#83ffe600');dots(c,x,y,29,g)}
     dots(c,x,y,17,hot?'#265a60':'#142b40');c.strokeStyle=hot?'#afffeb':'#538f9c';c.lineWidth=1.5;c.beginPath();c.arc(x,y,17,0,TAU);c.stroke();dots(c,x,y,4,hot?'#d1fff2':'#629db3');motionText(c,label,x,y+29,12,'#d0dfed','center','600');
   });
   if(mode==='join'&&lastRun>=0){const n=Number(lastRun>=.9)+Number(lastRun>=1.55);motionText(c,n+'/2 到達',245,96,11,n===2?'#9effe2':'#f0c28b','center','650')}
 }};
}
function createSpringStudio(){
 let mode='chain',stiff=.48,x=.15,v=0,target=.85,clock=0,last=0,history=[],chain=[],vel=[];
 function state(){x=.15;v=0;target=.85;clock=0;last=0;history=[];chain=Array(5).fill(.50);vel=Array(5).fill(0)}
 function reset(){mode='chain';stiff=.48;state()}
 function setMode(m){if(['single','chain','card','panel'].includes(m)){mode=m;state()}}
 function action(){target=target>.5?.15:.85;clock=0}
 function setExtra(p){stiff=clamp(p,0,1)}
 function pointer(px,py){if(mode==='chain'){target=clamp(1-py/170,.15,.85)}else{target=px<W/2?.15:.85}clock=0}
 function springLine(c,a,b,color='#b1c7da',cycles=7,r=5){const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nx=-dy/l,ny=dx/l;c.strokeStyle=color;c.lineWidth=1.8;c.beginPath();c.moveTo(...a);for(let i=1;i<cycles*4;i++){let f=i/(cycles*4),o=i%4===1?r:i%4===3?-r:0;c.lineTo(a[0]+dx*f+nx*o,a[1]+dy*f+ny*o)}c.lineTo(...b);c.stroke()}
 function graph(c){for(let y=204;y<=231;y+=9)line(c,22,y,458,y,'#273951',.7);c.strokeStyle='#f5c184';c.lineWidth=1.6;c.beginPath();history.forEach((h,i)=>{const xx=22+i/119*432,yy=232-clamp(h,-.1,1.1)*27;i?c.lineTo(xx,yy):c.moveTo(xx,yy)});c.stroke();motionText(c,'位置 / 時間',22,246,10,'#a9bbd0')}
 reset();
 return {reset,setMode,setExtra,action,pointer,draw(c,dt,p){
   clock+=dt;if(clock>4.1)action();const k=28+stiff*162,d=1.6+24*p,n=Math.max(1,Math.ceil(dt/.006)),h=dt/n;
   for(let j=0;j<n;j++){
     v+=(k*(target-x)-d*v)*h;x+=v*h;
     if(x<-.2||x>1.2){x=clamp(x,-.2,1.2);v=0}
     if(mode==='chain'){
       const acceleration=chain.map((s,i)=>k*((i===0?x:chain[i-1])+(i===chain.length-1?.5:chain[i+1])-2*s)-d*.55*vel[i]);
       for(let i=0;i<chain.length;i++){vel[i]+=acceleration[i]*h;chain[i]+=vel[i]*h;if(chain[i]<-.18||chain[i]>1.18){chain[i]=clamp(chain[i],-.18,1.18);vel[i]=0}}
     }
   }
   last+=dt;if(last>.035){history.push(mode==='chain'?chain[chain.length-1]:x);if(history.length>120)history.shift();last=0}
   base(c,'#17253b','#080f1b');
   motionText(c,{single:'単振動',chain:'連結バネ',card:'カード吸着',panel:'パネル展開'}[mode],22,23,15,'#e4eaf2','left','700');
   if(mode==='single'){
      const px=100+clamp(x,-.05,1.05)*280,gx=100+target*280;
      line(c,40,106,440,106,'#39475d',1);c.setLineDash([4,4]);line(c,gx,47,gx,164,'#9fc2da');c.setLineDash([]);motionText(c,'目標',gx,44,11,'#a2cad6','center');
      springLine(c,[35,106],[px-17,106],'#aec3d8',15,8);c.shadowColor='#ffc17c';c.shadowBlur=20;dots(c,px,106,18,'#f5c184');c.shadowBlur=0
   }else if(mode==='chain'){
      const y=a=>170-clamp(a,-.12,1.12)*122,pts=[[32,y(x)],...chain.map((s,i)=>[103+i*68,y(s)]),[449,y(.5)]];
      for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1];springLine(c,a,b,'#9eb2cf',5,4.5)}
      c.setLineDash([4,4]);line(c,15,y(target),63,y(target),'#86dccc');c.setLineDash([]);
      pts.forEach(([xx,yy],i)=>{const color=i===0?'#7be6c6':i===pts.length-1?'#75869a':'#f1bd83';c.shadowColor=color;c.shadowBlur=10;dots(c,xx,yy,i===0?12:i===pts.length-1?7:14,color);c.shadowBlur=0});
      motionText(c,'駆動',32,185,11,'#9ed9cd','center');motionText(c,'固定',447,185,11,'#a8b8cd','center')
   }else if(mode==='card'){
      const xx=83+clamp(x,-.05,1.05)*314,goalX=83+target*314;
      for(const dock of [130,350]){c.strokeStyle='#597184';c.setLineDash([5,5]);motionRound(c,dock-61,53,122,117,13);c.stroke();c.setLineDash([]);motionText(c,'DOCK',dock,181,10,'#849ab0','center')}
      c.strokeStyle='#72f4c6';c.lineWidth=2;motionRound(c,goalX-63,51,126,121,13);c.stroke();
      c.save();c.translate(xx,111);c.rotate(clamp(v*.018,-.16,.16));let g=c.createLinearGradient(-55,-50,54,60);g.addColorStop(0,'#4adcb9');g.addColorStop(1,'#256f9d');c.shadowColor='#00000085';c.shadowBlur=19;c.shadowOffsetY=10;c.fillStyle=g;motionRound(c,-57,-53,114,106,12);c.fill();c.shadowBlur=0;c.shadowOffsetY=0;
      dots(c,-34,-28,8,'#d6fff1');motionText(c,'MOTION',-43,1,19,'#e9fff5','left','750');motionText(c,'SPRING CARD',-42,22,10,'#d0f7ef','left','650');c.restore();
   }else{
      const f=clamp((x-.08)/.83,.06,1.12),s=.48+f*.52;
      c.fillStyle='#121d2f';motionRound(c,59,43,362,139,13);c.fill();motionText(c,'操作パネル',78,62,12,'#8fa1b6','left','650');
      c.save();c.translate(240,113);c.scale(s,s);c.globalAlpha=clamp(f*1.3,.18,1);c.shadowColor='#000000a0';c.shadowBlur=22;c.shadowOffsetY=9;c.fillStyle='#243b4f';motionRound(c,-125,-59,250,118,13);c.fill();c.shadowBlur=0;c.shadowOffsetY=0;c.strokeStyle='#70c7c0';c.lineWidth=1;motionRound(c,-125,-59,250,118,13);c.stroke();dots(c,-100,-34,9,'#6befbb');motionText(c,'処理パネル',-81,-34,14,'#e4f9f5','left','700');for(let i=0;i<3;i++){c.fillStyle='#415e72';motionRound(c,-105,-7+i*16,155-i*31,6,3);c.fill()}c.fillStyle='#6ee8c3';motionRound(c,59,23,53,22,6);c.fill();motionText(c,'OK',85,34,11,'#153f35','center','700');c.restore();
      c.globalAlpha=1;
   }
   graph(c)
 }};
}

const factories={liquid:circleField,morph:pointMorph,aurora,beam:createBeamStudio,spring:createSpringStudio,flock,splitflap:splitFlap,crt:crtPhosphor,glass:opticalGlass,ferro:opticalFerro,gravity:opticalGravity,sticker:createStickerPeel,origami:createOrigamiTransition,dissolve:createParticleDissolve};

return factories;
}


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

const factories={liquid:circleField,morph:pointMorph,aurora,beam:createBeamStudio,spring:createSpringStudio,flock,splitflap:splitFlap,crt:crtPhosphor,glass:opticalGlass,ferro:opticalFerro,gravity:opticalGravity,sticker:createStickerPeel,origami:createOrigamiTransition,dissolve:createParticleDissolve};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const demos=Array.from(document.querySelectorAll('[data-demo]')).map(card=>{
 const canvas=card.querySelector('canvas'),ctx=canvas.getContext('2d'),slider=card.querySelector('input'),output=card.querySelector('output'),toggle=card.querySelector('.toggle'),effect=factories[card.dataset.demo]();
 const select=card.querySelector('.demo-select'),aux=card.querySelector('.aux-param'),auxOutput=aux?card.querySelector('output[for="'+aux.id+'"]'):null;
 let playing=!reduced.matches,visible=true,dirty=true,initial=slider.defaultValue;
 if(select)effect.setMode(select.value);if(aux)effect.setExtra(Number(aux.value)/100);
 function draw(dt){const dpr=Math.min(devicePixelRatio||1,2),width=Math.max(1,canvas.clientWidth),w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(width*H/W*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}ctx.setTransform(w/W,0,0,h/H,0,0);effect.draw(ctx,dt,Number(slider.value)/100);if(effect.renderMode){const label=card.querySelector(".demo-mode");if(label.textContent!==effect.renderMode)label.textContent=effect.renderMode}dirty=false}
 function button(){toggle.textContent=playing?'停止':'再生';toggle.setAttribute('aria-pressed',String(playing));output.value=slider.value+' / 100';if(auxOutput)auxOutput.value=aux.value+' / 100'}
 function play(p){playing=p;button();dirty=true;syncStatus();ensureFrame()}
 function reset(){slider.value=initial;effect.reset();if(select){select.selectedIndex=0;effect.setMode(select.value)}if(aux){aux.value=aux.defaultValue;effect.setExtra(Number(aux.value)/100)}dirty=true;button();if(visible&&!document.hidden)draw(0);ensureFrame()}
 function interaction(fn){fn();dirty=true;if(!playing&&visible&&!document.hidden)draw(0);ensureFrame()}
 slider.addEventListener('input',()=>{button();dirty=true;if(!playing&&visible&&!document.hidden)draw(0);ensureFrame()});
 if(select)select.addEventListener('change',()=>interaction(()=>effect.setMode(select.value)));
 if(aux)aux.addEventListener('input',()=>{button();interaction(()=>effect.setExtra(Number(aux.value)/100))});
 card.querySelector('.action').addEventListener('click',()=>interaction(()=>effect.action()));
 card.querySelector('.reset').addEventListener('click',reset);
 toggle.addEventListener('click',()=>play(!playing));
 function point(e){const r=canvas.getBoundingClientRect();return [clamp((e.clientX-r.left)/r.width*W,0,W),clamp((e.clientY-r.top)/r.height*H,0,H)]}
 if(effect.startDrag){
  let id=null,moved=false,origin=0;
  canvas.addEventListener('pointerdown',e=>{if(id!==null||e.button>0)return;id=e.pointerId;moved=false;origin=e.clientX;try{canvas.setPointerCapture(id)}catch{}interaction(()=>effect.startDrag(...point(e)))});
  canvas.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;if(Math.abs(e.clientX-origin)>4)moved=true;if(moved)interaction(()=>effect.drag(...point(e)))});
  function end(e,cancelled){if(e.pointerId!==id)return;id=null;interaction(()=>effect.endDrag(moved,cancelled))}
  canvas.addEventListener('pointerup',e=>end(e,false));canvas.addEventListener('pointercancel',e=>end(e,true));canvas.addEventListener('lostpointercapture',e=>end(e,true));
 }else canvas.addEventListener('click',e=>interaction(()=>effect.pointer(...point(e))));
 button();draw(0);
 return {card,canvas,get playing(){return playing},get visible(){return visible},get needsWork(){return visible&&(playing||dirty)},play,reset,draw,mark(){dirty=true},setVisible(v){visible=v;dirty=true;ensureFrame()}};
});
const status=document.getElementById('status');
function syncStatus(){let n=demos.filter(d=>d.playing).length;status.textContent=n===0?'全作品停止中':n===demos.length?'全'+demos.length+'作品 再生設定中':n+'作品 再生設定中'}
document.getElementById('all-play').onclick=()=>{demos.forEach(d=>d.play(true))};
document.getElementById('all-pause').onclick=()=>{demos.forEach(d=>d.play(false))};
document.getElementById('all-reset').onclick=()=>{demos.forEach(d=>d.reset())};
let raf=0,last=0;
function ensureFrame(){if(!raf&&!document.hidden&&demos.some(d=>d.needsWork)){last=0;raf=requestAnimationFrame(frame)}}
function frame(now){raf=0;if(document.hidden){last=0;return}const dt=last?Math.min((now-last)/1000,.04):0;last=now;for(const d of demos)if(d.needsWork)d.draw(d.playing?dt:0);if(demos.some(d=>d.needsWork))raf=requestAnimationFrame(frame);else last=0}
if(typeof IntersectionObserver!=='undefined'){const observer=new IntersectionObserver(entries=>{entries.forEach(e=>demos.find(d=>d.card===e.target)?.setVisible(e.isIntersecting));},{rootMargin:'40px'});demos.forEach(d=>observer.observe(d.card))}
if(typeof ResizeObserver!=='undefined'){const resize=new ResizeObserver(()=>{demos.forEach(d=>d.mark());ensureFrame()});demos.forEach(d=>resize.observe(d.canvas))}
else window.addEventListener('resize',()=>{demos.forEach(d=>d.mark());ensureFrame()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;last=0}else ensureFrame()});
const preferenceChanged=e=>{if(e.matches)demos.forEach(d=>d.play(false))};
if(reduced.addEventListener)reduced.addEventListener('change',preferenceChanged);else reduced.addListener(preferenceChanged);
syncStatus();ensureFrame();

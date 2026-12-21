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

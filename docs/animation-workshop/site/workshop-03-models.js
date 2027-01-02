/* Original Canvas models — Animation Workshop 03. Device-independent 480×260. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AW3=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const W=480,H=260,T=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function circle(c,x,y,r,fill,stroke){c.beginPath();c.arc(x,y,r,0,T);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.stroke()}}
function poly(c,pts,fill,stroke,width=1){c.beginPath();pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}}
function line(c,a,b,stroke,width=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
function label(c,x,y,s,color='#a9c6cc',size=11,align='left'){c.fillStyle=color;c.font=size+'px system-ui,sans-serif';c.textAlign=align;c.fillText(s,x,y);c.textAlign='left'}
function bg(c,a='#152635',b='#071019'){let g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H)}
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function moire(c,t,p,mode){bg(c,'#18293a','#061320');let ang=(1.2+12*p)*Math.PI/180,offset=15*Math.sin(t*.72),spacing=7.6;
 const ring=(cx,cy,color)=>{c.lineWidth=1.4;c.strokeStyle=color;for(let r=spacing;r<360;r+=spacing){c.beginPath();c.arc(cx,cy,r,0,T);c.stroke()}};
 if(mode===0){ring(240-(10+34*p)-offset,130,'#b4d9d0b5');ring(240+(10+34*p)+offset,130+11*Math.sin(t*.45),'#edc57bb5')}
 else {for(let i=0;i<2;i++){c.save();c.translate(W/2,H/2);c.rotate((i?1:-1)*ang*.5+.03*Math.sin(t*.45));c.translate(i?offset:0,0);c.strokeStyle=i?'#edbd79b0':'#b4dfd3c0';c.lineWidth=1.8;for(let x=-400;x<400;x+=spacing)line(c,[x,-400],[x,400],c.strokeStyle,1.8);c.restore()}}
 rect(c,0,226,W,34,'#09151ddd');label(c,14,247,mode?'ROTATED LINE GRATINGS':'OVERLAID CONCENTRIC GRATINGS','#e3e9cf',12);label(c,465,247,mode?(ang*180/Math.PI).toFixed(1)+' deg':'pitch '+spacing.toFixed(1), '#82ddca',11,'right')
}
function shadow(c,t,p,mode){bg(c);let a=t*.48;const light=[40+92*Math.cos(a),42+70*Math.sin(a)],height=175;
 const P=(x,y,z=0)=>[240+x*.93+y*.47,160+y*.53-x*.19-z*.69];
 const floor=[[-185,-115],[185,-115],[185,115],[-185,115]].map(q=>P(...q));poly(c,floor,'#76988c','#aec0a9');
 for(let x=-160;x<=160;x+=40)line(c,P(x,-115),P(x,115),'#a4b5a27d');
 for(let y=-100;y<=100;y+=40)line(c,P(-185,y),P(185,y),'#a4b5a27d');
 c.save();poly(c,floor);c.clip();const r=mode?0:2+55*p,N=mode?1:30;
 for(let i=0;i<N;i++){let rr=r*Math.sqrt((i+.5)/N),a=i*2.399963, lx=light[0]+rr*Math.cos(a),ly=light[1]+rr*Math.sin(a);const h=72,k=height/(height-h);
 const corners=[[-30,-28],[30,-28],[30,28],[-30,28]],shadowPoints=corners.map(([x,y])=>P(lx+(x-lx)*k,ly+(y-ly)*k));const all=[...corners.map(q=>P(...q)),...shadowPoints];
 // convex hull of vertical box's ground projection
 all.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);function cross(a,b,d){return(b[0]-a[0])*(d[1]-a[1])-(b[1]-a[1])*(d[0]-a[0])}
 const l=[],u=[];for(const q of all){while(l.length>1&&cross(l[l.length-2],l[l.length-1],q)<=0)l.pop();l.push(q)}for(const q of all.slice().reverse()){while(u.length>1&&cross(u[u.length-2],u[u.length-1],q)<=0)u.pop();u.push(q)}
 poly(c,l.slice(0,-1).concat(u.slice(0,-1)),mode?'#10232abf':'rgba(9,25,32,.065)')
 }c.restore();
 const corners=[[-30,-28],[30,-28],[30,28],[-30,28]],b=corners.map(q=>P(...q)),top=corners.map(q=>P(...q,72));
 poly(c,[b[1],b[2],top[2],top[1]],'#304b50','#112c36');poly(c,[b[2],b[3],top[3],top[2]],'#526f69','#112c36');poly(c,top,'#d4d5af','#e7e4b8');
 const lp=P(...light,height);line(c,P(...light),lp,'#e5d09b85');circle(c,...lp,7+Math.min(r,50)*.19,'#ffdfa1','#fff6d6');circle(c,...lp,3,'#ffffff');
 label(c,14,20,mode?'POINT LIGHT':'AREA LIGHT','#ead7a0',12);label(c,14,246,'Shadow = projected occlusion','#d5dfd6',11);label(c,466,246,mode?'radius 0':'radius '+r.toFixed(0),'#82ddca',11,'right');
}
const NX=17,NY=13,NZ=12;
function voxel(x,y,z){
 if(z===0)return true;
 if(z===1)return true;
 if(z>=2&&z<=7){const wall=x===0||x===NX-1||y===0||y===NY-1;const door=(y===NY-1&&x>=7&&x<=9&&z<=5),window=((y===0||y===NY-1)&&(x>=3&&x<=5||x>=11&&x<=13)&&z>=4&&z<=5)||((x===0||x===NX-1)&&(y>=3&&y<=5||y>=8&&y<=10)&&z>=4&&z<=5);return (wall&&!door&&!window)||(x===8&&y>0&&y<NY-1&&!(y>=6&&y<=8&&z<=5))||(y===6&&x>8&&x<NX-1&&!(x>=11&&x<=12&&z<=5))||(z<=3&&x>=2&&x<=5&&y>=2&&y<=4)||(z===2&&x>=11&&x<=14&&y>=8&&y<=10)}
 if(z===8)return true;
 return z>=9&&Math.abs(y-(NY-1)/2)<=12-z;
}
function layerCount(mode){return mode===2?NX:mode===3?NY:NZ}
function layerAt(t,p,mode){const n=layerCount(mode);return (Math.round(clamp(p)*(n-1))+Math.floor(t*1.4+1e-8))%n}
function singleSlice(c,t,p,mode=1){bg(c,'#142b37','#08121c');const n=layerCount(mode),cut=layerAt(t,p,mode);
 const P=(x,y,z)=>[132+(x-y)*8.2,114+(x+y)*3.5-z*7];
 const hull=[P(0,0,0),P(NX,0,0),P(NX,NY,0),P(0,NY,0)],top=[P(0,0,NZ),P(NX,0,NZ),P(NX,NY,NZ),P(0,NY,NZ)];
 c.save();c.setLineDash([4,4]);for(let i=0;i<4;i++){line(c,hull[i],hull[(i+1)%4],'#47717a70');line(c,top[i],top[(i+1)%4],'#47717a70');line(c,hull[i],top[i],'#47717a70')}c.restore();
 const inPlane=(x,y,z)=>mode===1?z===cut:mode===2?x===cut:y===cut;
 const occ=(x,y,z)=>x>=0&&x<NX&&y>=0&&y<NY&&z>=0&&z<NZ&&inPlane(x,y,z)&&voxel(x,y,z);
 for(let z=0;z<NZ;z++)for(let k=0;k<NX+NY;k++)for(let x=0;x<NX;x++){const y=k-x;if(!occ(x,y,z))continue;
 const q=(a,b,h)=>P(x+a,y+b,z+h);
 if(!occ(x+1,y,z))poly(c,[q(1,0,0),q(1,1,0),q(1,1,1),q(1,0,1)],mode===2?'#f5cc83':'#3e6d70','#1e3a44',.45);
 if(!occ(x,y+1,z))poly(c,[q(0,1,0),q(1,1,0),q(1,1,1),q(0,1,1)],mode===3?'#f5cc83':'#547e7a','#1e3a44',.45);
 if(!occ(x,y,z+1))poly(c,[q(0,0,1),q(1,0,1),q(1,1,1),q(0,1,1)],mode===1?'#f5cc83':'#9db5a7','#806d50',.53)}
 const a=cut+1.02,m=-.4,x=NX+.4,y=NY+.4,z=NZ+.4;
 const outline=mode===1?[P(m,m,a),P(x,m,a),P(x,y,a),P(m,y,a)]:mode===2?[P(a,m,m),P(a,y,m),P(a,y,z),P(a,m,z)]:[P(m,a,m),P(x,a,m),P(x,a,z),P(m,a,z)];
 poly(c,outline,'#70d7d613','#96e5db',1.2);
 rect(c,306,35,162,186,'#0e1d27');label(c,318,53,'CURRENT CROSS-SECTION','#9ddfd2',11);
 const cols=mode===2?NY:NX,rows=mode===1?NY:NZ,cell=Math.min(7.7,135/cols,102/rows),ox=318+(138-cols*cell)/2,oy=67+(111-rows*cell)/2;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
 const v=mode===1?voxel(i,j,cut):mode===2?voxel(cut,i,NZ-1-j):voxel(i,cut,NZ-1-j);rect(c,ox+i*cell,oy+j*cell,cell-.6,cell-.6,v?'#efcc8a':'#273b45')}
 for(let i=0;i<n;i++){const pitch=138/n;rect(c,318+i*pitch,182,pitch-2,10,i===cut?'#f8d18b':'#38545e')}
 label(c,318,209,'LAYER '+String(cut+1).padStart(2,'0')+' / '+n,'#f4d28c',13);
 label(c,14,19,mode===1?'HORIZONTAL SLICE':mode===2?'VERTICAL X-SLICE':'VERTICAL Y-SLICE','#9edbce',12);
 label(c,15,245,mode===1?'One layer / bottom to top':mode===2?'One layer / left to right':'One layer / back to front','#c4d9db',11);
}
function slice(c,t,p,mode){if(mode>=1&&mode<=3){singleSlice(c,t,p,mode);return}bg(c);const cut=Math.round(clamp(p+.29*Math.sin(t*.65))*11),sx=8,sy=4,sz=8,
 P=(x,y,z)=>[146+(x-y)*sx,96+(x+y)*sy-z*sz];
 let occupied=(x,y,z)=>x>=0&&x<NX&&y>=0&&y<NY&&z>=0&&z<=cut&&voxel(x,y,z);
 for(let z=0;z<=cut;z++)for(let k=0;k<NX+NY;k++)for(let x=0;x<NX;x++){let y=k-x;if(y<0||y>=NY||!occupied(x,y,z))continue;const q=(a,b,d)=>P(x+a,y+b,z+d);let col=z>=8?'#a27755':z===0?'#344c52':'#8a9f8e';
 if(!occupied(x+1,y,z))poly(c,[q(1,0,0),q(1,1,0),q(1,1,1),q(1,0,1)],z>=8?'#6b443b':'#415d62','#233743',.35);
 if(!occupied(x,y+1,z))poly(c,[q(0,1,0),q(1,1,0),q(1,1,1),q(0,1,1)],z>=8?'#80553e':'#567475','#293d46',.35);
 if(!occupied(x,y,z+1))poly(c,[q(0,0,1),q(1,0,1),q(1,1,1),q(0,1,1)],z===cut&&mode===0?'#f3cd85':col,'#536d69',.38)}
 if(mode===0){const plane=[P(-.6,-.6,cut+1.04),P(NX+.6,-.6,cut+1.04),P(NX+.6,NY+.6,cut+1.04),P(-.6,NY+.6,cut+1.04)];poly(c,plane,'#68d8dc16','#80dddf',1.2)}
 rect(c,305,42,158,181,'#101d27');label(c,317,62,'PLAN / SECTION','#a7d4d2',11);const cell=7.8,ox=318,oy=81;
 for(let y=0;y<NY;y++)for(let x=0;x<NX;x++){rect(c,ox+x*cell,oy+y*cell,cell-.6,cell-.6,voxel(x,y,cut)?'#ecca83':'#25343d')}
 label(c,317,207,'LEVEL '+String(cut+1).padStart(2,'0')+' / 12','#f0ce83',12);
 label(c,15,19,'CUTAWAY / VOXEL MODEL','#a5d0c9',11);label(c,15,246,'3D cut and corresponding section','#c4d9db',11);
}
function cam(c,t,p,mode){bg(c);let a=t*.95+.75,ex=(7+28*p),cx=150,cy=170,R=45,rx=mode?48+15*p:R,ry=mode?33:R;
 const support=(ang)=>{let eccentric=mode?0:ex*Math.sin(ang),rad=Math.sqrt((rx*Math.sin(ang))**2+(ry*Math.cos(ang))**2);return cy+eccentric-rad};
 const fx=cx+(mode?0:ex*Math.cos(a)),fy=cy+(mode?0:ex*Math.sin(a)),y=support(a);
 rect(c,28,222,238,16,'#29434b');rect(c,130,17,40,44,'#28434a');rect(c,134,22,32,35,'#111f2b');
 line(c,[cx,12],[cx,224],'#7fabad55');
 rect(c,cx-86,y-8,172,8,'#d8c093');rect(c,cx-9,y-74,18,66,'#bda97d');rect(c,cx-5,y-74,4,63,'#ffdfa1');
 c.save();c.translate(fx,fy);c.rotate(a);c.beginPath();c.ellipse(0,0,rx,ry,0,0,T);let g=c.createLinearGradient(-rx,-ry,rx,ry);g.addColorStop(0,'#67b4bc');g.addColorStop(.55,'#345d70');g.addColorStop(1,'#173243');c.fillStyle=g;c.fill();c.strokeStyle='#a8d5d0';c.lineWidth=2;c.stroke();line(c,[-rx*.74,0],[rx*.74,0],'#b7ddcf66',2);c.restore();
 circle(c,cx,cy,7,'#182734','#d3ded4');circle(c,fx,fy,3,'#edc98b');
 if(!mode)line(c,[cx,cy],[fx,fy],'#dfca89',1.1);
 const contactX=fx-(rx*rx-ry*ry)*Math.sin(a)*Math.cos(a)/Math.sqrt((rx*Math.sin(a))**2+(ry*Math.cos(a))**2);circle(c,contactX,y,2.2,'#e8cf98');
 rect(c,285,37,177,174,'#101c26');label(c,298,56,'FOLLOWER LIFT','#dfc891',11);let l=298,r=450,top=75,bottom=188;
 for(let i=0;i<5;i++)line(c,[l,top+(bottom-top)*i/4],[r,top+(bottom-top)*i/4],'#4a667344');
 const norm=(q)=>bottom-(cy-support(q)-10)/100*(bottom-top);
 c.beginPath();for(let i=0;i<=120;i++){let q=i/120*T;let x=l+(r-l)*i/120,Y=norm(q);i?c.lineTo(x,Y):c.moveTo(x,Y)}c.strokeStyle='#82decb';c.lineWidth=2;c.stroke();
 const current=(a%T+T)%T,x=l+(r-l)*current/T;line(c,[x,top],[x,bottom],'#edcc90');circle(c,x,norm(current),4,'#edcc90');
 label(c,298,203,'0°');label(c,450,203,'360°','#a9c6cc',11,'right');label(c,14,246,mode?'ELLIPTIC CAM / FLAT FOLLOWER':'ECCENTRIC CAM / FLAT FOLLOWER','#cbdcd3',11);
}
function rolling(c,t,p,mode){
 bg(c,'#1b2934','#081019');const ang=t*2.2,delay=.02+.36*p;
 function rotor(c,cx,cy,a){c.save();c.translate(cx,cy);circle(c,0,0,81,'#293e4b','#829b9e');circle(c,0,0,74,'#132b3d','#55717d');
 for(let i=0;i<5;i++){c.save();c.rotate(a+i*T/5);c.beginPath();c.moveTo(7,-6);c.bezierCurveTo(29,-16,73,-32,75,-13);c.bezierCurveTo(75,4,33,20,7,8);c.closePath();const g=c.createLinearGradient(4,0,75,0);g.addColorStop(0,'#80b4b4');g.addColorStop(.7,'#bcd5ca');g.addColorStop(1,'#e9d5a7');c.fillStyle=g;c.fill();c.restore()}
 circle(c,0,0,13,'#e7c784','#f9dfa9');circle(c,0,0,5,'#506369');c.restore()}
 for(let k=0;k<2;k++){const x=12+k*234;rect(c,x,32,222,193,'#0e1923');for(let g=0;g<10;g++)line(c,[x,40+g*19],[x+222,40+g*19],'#294b5a66');
 if(k===0)rotor(c,x+111,128,ang);else{
 const scan=mode?-1:1;for(let y=45;y<211;y+=3){c.save();c.beginPath();c.rect(x,y,222,3);c.clip();rotor(c,x+111,128,ang+scan*((y-45)/166-.5)*delay*22);c.restore()}
 const y=45+166*((t*.48)%1);line(c,[x,y],[x+222,y],'#e9cb8f88',1);
 }}
 label(c,17,22,'GLOBAL EXPOSURE','#b7d9d1',11);label(c,251,22,'ROLLING EXPOSURE','#f0ce88',11);
 label(c,20,244,'One instant','#a9c6cc');label(c,254,244,(delay*1000).toFixed(0)+' ms readout / '+(mode?'bottom-up':'top-down'),'#d5dfd2');
}
let layerCache,blurCache;
function depth(c,t,p,mode,makeCanvas){
 if(!layerCache){layerCache=[0,1,2].map(()=>makeCanvas(W,H));const [back,mid,front]=layerCache.map(k=>k.getContext('2d'));
 // Original illustrated environment: distant sky and trees, desk objects, foreground foliage.
 let g=back.createLinearGradient(0,0,0,H);g.addColorStop(0,'#52798e');g.addColorStop(.62,'#9eaf9e');g.addColorStop(1,'#1b3540');back.fillStyle=g;back.fillRect(0,0,W,H);
 circle(back,363,47,33,'#ffe5a1');poly(back,[[0,117],[78,45],[145,104],[205,66],[287,132],[358,88],[480,126],[480,221],[0,221]],'#6b8a8b');
 poly(back,[[0,150],[67,111],[115,139],[179,100],[261,153],[338,114],[420,147],[480,110],[480,229],[0,229]],'#3c666b');
 for(let i=0;i<21;i++){let x=(i*93+13)%W,y=120+(i*19%33);poly(back,[[x,y-39],[x-13,y+15],[x+13,y+15]],i%2?'#385d5b':'#456f65')}
 rect(back,16,18,9,185,'#243d4c');rect(back,235,0,9,197,'#243d4c');rect(back,456,18,9,185,'#243d4c');rect(back,0,14,W,9,'#243d4c');rect(back,0,181,W,10,'#243d4c');
 // midground desk and stacked camera/book subjects
 poly(mid,[[0,189],[480,184],[480,260],[0,260]],'#96785f');for(let i=0;i<8;i++)line(mid,[0,198+i*10],[480,193+i*10],'#d1a27b66',1);
 rect(mid,181,152,129,15,'#cc9d62');rect(mid,190,166,125,14,'#314e61');rect(mid,174,180,142,12,'#b7705d');
 for(let i=0;i<3;i++)line(mid,[192,156+i*3],[302,156+i*3],'#f4ddae',.65);
 rect(mid,202,102,91,49,'#273946');rect(mid,210,94,24,9,'#354d5c');rect(mid,259,96,23,8,'#b9b7a7');
 circle(mid,248,126,24,'#889e9d','#d3d8cf');circle(mid,248,126,18,'#132b40','#6f9ca5');circle(mid,248,126,9,'#294b6a');circle(mid,242,119,4,'#d1f4db');
 rect(mid,341,145,35,38,'#ddb78b');circle(mid,358,145,17,'#f1d2a3');circle(mid,358,145,12,'#6b4938');circle(mid,378,163,9,null,'#ecd0a7');
 // foreground planter with stems and broad leaves
 poly(front,[[43,199],[109,199],[98,258],[56,258]],'#d18e70','#f2bc91');rect(front,40,193,73,9,'#e7a887');
 for(let i=0;i<9;i++){let x=76+Math.sin(i*2.1)*46,y=80+i*11;line(front,[76,198],[x,y],'#315a48',3);front.save();front.translate(x,y);front.rotate((i%2?1:-1)*.73);front.beginPath();front.ellipse(0,-8,11,24,0,0,T);front.fillStyle=i%3===0?'#95b77b':'#557c59';front.fill();line(front,[0,-28],[0,14],'#c5d29a99',1);front.restore()}
 }
 if(!blurCache)blurCache=[0,1,2].map(()=>makeCanvas(1,1));const focus=clamp(mode?p:p+.30*Math.sin(t*.57)),dist=[.88,.49,.12];
 for(let i=0;i<3;i++){let blur=Math.abs(dist[i]-focus)*20;const src=layerCache[i];if(blur<1.15)c.drawImage(src,0,0);else{
 // Canvas filter where available, deterministic downsample fallback for Safari/older engines.
 if('filter'in c){c.save();c.filter='blur('+blur.toFixed(2)+'px)';if(c.filter!=='none'){c.drawImage(src,0,0);c.restore();continue}c.restore()}
 const scale=1/(1+blur*.5),sw=Math.max(24,Math.round(W*scale)),sh=Math.max(13,Math.round(H*scale)),tmp=blurCache[i];if(tmp.width!==sw)tmp.width=sw;if(tmp.height!==sh)tmp.height=sh;const q=tmp.getContext('2d');q.clearRect(0,0,sw,sh);q.drawImage(src,0,0,sw,sh);c.imageSmoothingEnabled=true;c.drawImage(tmp,0,0,W,H)
 }}
 rect(c,0,0,W,29,'#091720d9');label(c,13,19,'FOCUS PLANE','#f3e3b7',11);label(c,466,19,focus<.31?'NEAR':focus<.70?'MID':'FAR','#94e2cf',11,'right');
 rect(c,179,9,121,7,'#2b424a');for(let d of dist)rect(c,179+d*121-1,7,2,11,'#f1cb85');circle(c,179+focus*121,12.5,4.5,'#86e4cd');
}
const models={moire,shadow,slice,cam,rolling,depth};
return{W,H,keys:Object.keys(models),sectionLayer(t,p,mode=1){return layerAt(t,p,mode)},sectionCount:layerCount,draw(key,c,t,p,mode,makeCanvas){c.save();models[key](c,t,clamp(p),mode,makeCanvas);c.restore()}};
});

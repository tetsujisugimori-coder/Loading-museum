/* Animation Workshop 04 — original explanatory models. 480 × 260. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AW4=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const W=480,H=260,TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
function rect(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function line(c,a,b,color,w=1){c.beginPath();c.moveTo(...a);c.lineTo(...b);c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function path(c,points,color,w=1,close=false){if(!points.length)return;c.beginPath();points.forEach((q,i)=>i?c.lineTo(...q):c.moveTo(...q));if(close)c.closePath();c.strokeStyle=color;c.lineWidth=w;c.stroke()}
function circle(c,x,y,r,fill,stroke,w=1){c.beginPath();c.arc(x,y,r,0,TAU);if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}}
function label(c,x,y,s,color='#a9c6cc',size=11,align='left'){c.fillStyle=color;c.font=size+'px system-ui,sans-serif';c.textAlign=align;c.fillText(s,x,y);c.textAlign='left'}
function bg(c,a='#18303b',b='#08121c'){const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,W,H)}
function arrow(c,a,b,color='#e8cd99'){line(c,a,b,color,2);const th=Math.atan2(b[1]-a[1],b[0]-a[0]);line(c,b,[b[0]-11*Math.cos(th-.45),b[1]-11*Math.sin(th-.45)],color,2);line(c,b,[b[0]-11*Math.cos(th+.45),b[1]-11*Math.sin(th+.45)],color,2)}
function photoelastic(makeCanvas){
 const nx=220,ny=110,s=makeCanvas(nx,ny),ctx=s.getContext('2d'),im=ctx.createImageData(nx,ny),diff=new Float32Array(nx*ny),orient=new Float32Array(nx*ny),hole=new Uint8Array(nx*ny);
 // Kirsch infinite-plate stress around a circular hole, normalized uniaxial tension.
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let k=i+j*nx,x=(i+.5-nx/2)/(ny*.42),y=(j+.5-ny/2)/(ny*.42),r2=x*x+y*y,a=Math.atan2(y,x),q=.38**2/r2;if(q>=1){hole[k]=1;continue}let rr=.5*(1-q)+.5*(1-4*q+3*q*q)*Math.cos(2*a),tt=.5*(1+q)-.5*(1+3*q*q)*Math.cos(2*a),rt=-.5*(1+2*q-3*q*q)*Math.sin(2*a);diff[k]=Math.hypot(rr-tt,2*rt);orient[k]=Math.sin(2*(a+.5*Math.atan2(2*rt,rr-tt)))**2}
 return(c,t,p,mode)=>{bg(c);const load=p*(.80+.20*Math.sin(t*.85)),wave=[630,535,460];for(let k=0;k<diff.length;k++){let a=k*4;if(hole[k]){im.data[a]=9;im.data[a+1]=18;im.data[a+2]=26;im.data[a+3]=255;continue}let phi=diff[k]*load*5.2,factor=mode===0?1:orient[k];for(let q=0;q<3;q++)im.data[a+q]=8+factor*238*Math.sin(phi*540/wave[q])**2;im.data[a+3]=255}ctx.putImageData(im,0,0);c.drawImage(s,64,36,352,176);c.strokeStyle='#829d9e';c.lineWidth=1.2;c.strokeRect(64,36,352,176);if(p>0){arrow(c,[58,124],[17,124]);arrow(c,[422,124],[463,124])}
 label(c,14,20,mode?'CROSSED LINEAR POLARIZERS':'CIRCULAR POLARISCOPE','#a6d8cc',11);label(c,466,20,'LOAD '+Math.round(load*100)+'%','#f2cc88',12,'right');label(c,14,245,'Circular hole / normalized stress field','#c4d9db');label(c,466,245,'RGB approximation','#a9c6cc',11,'right')}
}
function fourier(){
 const N=128,targets=[0,1].map(mode=>Array.from({length:N},(_,i)=>{const a=i/N*TAU;return mode?[4.6*16*Math.sin(a)**3,-4.6*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]:[(58+17*Math.cos(5*a))*Math.cos(a),(58+17*Math.cos(5*a))*Math.sin(a)]}));
 const coeff=targets.map(pts=>Array.from({length:N},(_,i)=>{let n=i<N/2?i:i-N,r=0,im=0;pts.forEach(([x,y],j)=>{const a=-n*j/N*TAU;r+=x*Math.cos(a)-y*Math.sin(a);im+=x*Math.sin(a)+y*Math.cos(a)});r/=N;im/=N;return{n,r,im,amp:Math.hypot(r,im)}}).sort((a,b)=>b.amp-a.amp));
 return(c,t,p,mode)=>{bg(c);const n=2+Math.round(p*30),C=coeff[mode].slice(0,n),frac=(t/8)%1,a=frac*TAU;
 const calc=(a)=>{let x=0,y=0;for(let q of C){let k=q.n*a;x+=q.r*Math.cos(k)-q.im*Math.sin(k);y+=q.r*Math.sin(k)+q.im*Math.cos(k)}return[x,y]};
 rect(c,11,33,224,190,'#0f202b');rect(c,246,33,223,190,'#0f202b');
 const left=[123,124],right=[358,124];const map=(o,v)=>[o[0]+v[0],o[1]+v[1]];
 c.save();c.setLineDash([3,4]);path(c,targets[mode].map(v=>map(right,v)),'#98b3ba8c',1.2,true);c.restore();
 const trace=[];for(let i=0;i<=Math.max(2,Math.floor(frac*240));i++)trace.push(map(right,calc(a*i/Math.max(2,Math.floor(frac*240)))));path(c,trace,'#84dfcd',2.7);
 let x=left[0],y=left[1];for(let q of C){const k=q.n*a,next=[x+q.r*Math.cos(k)-q.im*Math.sin(k),y+q.r*Math.sin(k)+q.im*Math.cos(k)];if(q.amp>.4){circle(c,x,y,q.amp,null,'#699f9c6b');line(c,[x,y],next,'#e7cb91',1.3)}x=next[0];y=next[1]}circle(c,x,y,4.6,'#f4d499');circle(c,...trace.at(-1),4,'#f4d499');
 label(c,15,20,'ROTATING VECTORS','#a6d8cc',11);label(c,250,20,'RECONSTRUCTED PATH','#a6d8cc',11);label(c,15,245,n+' Fourier terms','#f2ce89',12);label(c,465,245,Math.round(frac*100)+'% traced','#a7ded5',11,'right')}
}
function pantograph(){
 function points(t,k){const O=[44,119],a=-.58+.44*Math.sin(t*.8),b=1.22+.75*Math.sin(t*.67+1),u=[58*Math.cos(a),58*Math.sin(a)],v=[67*Math.cos(b),67*Math.sin(b)],A=[O[0]+u[0],O[1]+u[1]],B=[O[0]+k*u[0],O[1]+k*u[1]],D=[A[0]+v[0],A[1]+v[1]],C=[B[0]+v[0],B[1]+v[1]],P=[A[0]+v[0]/k,A[1]+v[1]/k];return{O,A,B,C,D,P}}
 return(c,t,p,mode)=>{bg(c);const k=1.25+1.5*p,{O,A,B,C,D,P}=points(t,k);
 // O, P, C stay collinear; C-O = k(P-O), for the whole articulated linkage.
 const trails=Array.from({length:150},(_,i)=>points(t-6+i/149*6,k));if(mode===0){path(c,trails.map(q=>q.P),'#84dbcab0',1.8);path(c,trails.map(q=>q.C),'#e9c78db0',1.8)}
 line(c,O,C,'#e8c98d4f',1);path(c,[O,A,B],'#78acb1',8);path(c,[A,D,C,B],'#78acb1',8);
 for(let q of [O,A,B,C,D]){circle(c,...q,7,'#c1d3ca','#223e48');circle(c,...q,2.1,'#304d58')}
 circle(c,...P,5,'#8ae0ca','#284c4a');circle(c,...C,6,'#f2ce88','#503d2c');
 label(c,O[0]-6,O[1]+20,'O','#b9dcd3',11);label(c,P[0]-2,P[1]-10,'P','#83dec7',11);label(c,C[0]+9,C[1]-7,'C','#f3d18c',11);
 rect(c,307,38,160,183,'#0e202a');label(c,318,57,'HOMOTHETY','#c1dfd8',11);label(c,388,96,k.toFixed(2)+'×','#f2cc88',25,'center');
 let center=[386,147],q=[(P[0]-O[0])*.23,(P[1]-O[1])*.23],small=[center[0]+q[0],center[1]+q[1]],large=[center[0]+q[0]*k,center[1]+q[1]*k];
 line(c,center,large,'#92b4b0');circle(c,...center,3,'#b3c4bc');circle(c,...small,4,'#8ae0ca');circle(c,...large,5,'#edcd8a');
 label(c,318,205,'OC / OP = '+k.toFixed(2),'#b1cdc7',12);label(c,14,245,mode?'LINKAGE ONLY':'INPUT AND SCALED TRAILS','#a9cfc8',11)}
}
function granular(makeCanvas){
 const nx=112,ny=56,N=nx*ny,g=new Uint8Array(N),surface=makeCanvas(nx,ny),sc=surface.getContext('2d'),im=sc.createImageData(nx,ny);let seed=823,clock=0,prevP=-1,prevMode=-1,stepCount=0,fallen=0;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function tick(p,mode){stepCount++;const feed=mode?nx/2+Math.sin(stepCount*.032)*nx*.26:nx/2;
 for(let s=0;s<6;s++){let i=clamp(Math.round(feed+(rnd()-.5)*7),0,nx-1);if(!g[i])g[i]=1+Math.floor(rnd()*5)}
 const slide=.94-.77*p;
 for(let y=ny-2;y>=0;y--){const order=rnd()<.5?1:-1;for(let h=0;h<nx;h++){const x=order===1?h:nx-1-h,k=x+y*nx,v=g[k];if(!v)continue;
 if(!g[k+nx]){g[k+nx]=v;g[k]=0;continue}
 if(rnd()>slide)continue;const dir=rnd()<.5?-1:1;for(let d of [dir,-dir]){let xx=x+d;if(xx<0||xx>=nx){g[k]=0;fallen++;break}const q=xx+(y+1)*nx;if(!g[q]){g[q]=v;g[k]=0;break}}
 }}}
 function reset(p,mode){g.fill(0);seed=823;stepCount=0;clock=0;fallen=0;prevP=p;prevMode=mode;for(let i=0;i<430;i++)tick(p,mode)}
 return(c,t,p,mode)=>{if(p!==prevP||mode!==prevMode||Math.floor(t*32)<clock)reset(p,mode);const end=Math.floor(t*32);let count=Math.min(240,Math.max(0,end-clock));for(let i=0;i<count;i++)tick(p,mode);clock=end;
 const palette=[[15,29,38],[184,127,57],[219,153,72],[242,188,104],[155,101,48],[236,169,77]];
 for(let k=0;k<N;k++){let rgb=palette[g[k]],a=k*4;im.data[a]=rgb[0];im.data[a+1]=rgb[1];im.data[a+2]=rgb[2];im.data[a+3]=255}sc.putImageData(im,0,0);bg(c);c.imageSmoothingEnabled=false;c.drawImage(surface,16,34,448,199);c.imageSmoothingEnabled=true;rect(c,16,233,448,3,'#78958f');
 const f=mode?nx/2+Math.sin(stepCount*.032)*nx*.26:nx/2;arrow(c,[16+4*f,15],[16+4*f,31],'#e9c88d');
 label(c,16,19,mode?'MOVING FEED':'FIXED FEED','#b7dcd0',11);label(c,466,19,'LATERAL MOBILITY '+Math.round((.94-.77*p)*100)+'%','#f1cd89',10,'right');label(c,16,250,'Cellular grains / gravity + local sliding','#a9cfc8',11);label(c,466,250,'escaped '+fallen,'#a9cfc8',10,'right')}
}
function coriolis(){
 return(c,t,p,mode)=>{bg(c);const frac=(t/4.6)%1,omega=(mode?-1:1)*p*2.1,centers=[[123,126],[357,126]],R=83;
 function points(u,rot){let x=-R*.89+R*1.78*u,y=0,a=rot?-omega*u:0;return[x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)]}
 for(let i=0;i<2;i++){const [cx,cy]=centers[i];circle(c,cx,cy,R,'#1a3845','#83b9b7',1.6);for(let r=20;r<R;r+=20)circle(c,cx,cy,r,null,'#83b9b746');const angle=i===0?omega*frac:0;for(let a=0;a<TAU-.01;a+=TAU/12)line(c,[cx,cy],[cx+R*Math.cos(a+angle),cy+R*Math.sin(a+angle)],'#83b9b746');
 let all=Array.from({length:90},(_,j)=>{let q=points(j/89,i===1);return[cx+q[0],cy+q[1]]}),segment=Array.from({length:Math.max(2,Math.round(frac*90))},(_,j)=>{let q=points(frac*j/Math.max(1,Math.round(frac*90)-1),i===1);return[cx+q[0],cy+q[1]]});
 c.save();c.setLineDash([3,4]);path(c,all,'#c5d9ce65');c.restore();path(c,segment,'#f2cc87',2.5);circle(c,...segment.at(-1),5,'#f9d994','#a57a44');circle(c,cx,cy,2.4,'#97c0bd');}
 label(c,123,22,'FIXED FRAME','#b7dcd2',11,'center');label(c,357,22,'ROTATING FRAME','#b7dcd2',11,'center');label(c,16,245,'Same straight motion','#c7ded3',11);label(c,466,245,(omega<0?'CCW ':'CW ')+Math.abs(omega*180/Math.PI).toFixed(0)+'° / pass','#f0cd8c',11,'right')}
}
function contrast(){
 return(c,t,p,mode)=>{bg(c);const strength=p*(.75+.25*Math.sin(t*.65)),dark=Math.round(128-102*strength),light=Math.round(128+102*strength);
 const surroundings=mode===2?['#777777','#777777']:mode===0?['rgb('+dark+','+dark+','+dark+')','rgb('+light+','+light+','+light+')']:['hsl('+(29+10*Math.sin(t*.5))+','+Math.round(95*strength)+'%,49%)','hsl('+(205+10*Math.sin(t*.5))+','+Math.round(95*strength)+'%,49%)'];
 for(let i=0;i<2;i++){const x=23+i*233;rect(c,x,37,201,177,surroundings[i]);rect(c,x+62,92,77,68,'#929292');label(c,x+100,190,'#929292',mode===0&&i===1?'#102030':'#f4eee1',11,'center')}
 label(c,123,22,mode===2?'SAME SURROUND':mode===0?'DARK SURROUND':'WARM SURROUND','#b8dcd1',11,'center');label(c,357,22,mode===2?'SAME SURROUND':mode===0?'LIGHT SURROUND':'COOL SURROUND','#b8dcd1',11,'center');
 label(c,16,246,'The two center patches are identical RGB','#c7ded3',11);label(c,466,246,mode===2?'CONTROL':Math.round(strength*100)+'% contrast','#f0cd8c',11,'right')}
}
const factories={photoelastic,fourier,pantograph,granular,coriolis,contrast};
return{W,H,keys:Object.keys(factories),create(key,makeCanvas){const f=factories[key](makeCanvas);return(c,t,p,mode)=>{c.save();f(c,Math.max(0,t),clamp(p),mode);c.restore()}}};
});

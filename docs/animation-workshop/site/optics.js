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

/* ACW Stage 3 — synthetic cooperating hosts, no external I/O or console interception. */
(function (root) {
  'use strict';
  const APP = 'acw3-study';
  const IDS = Object.freeze(['pipe','saver','wave','post','cap']);
  const SVG = 'http://www.w3.org/2000/svg';
  const styles = '.h3{display:grid;gap:.8rem;color:#d8edf3}.h3>*{min-width:0}.h3 .h3-choices{display:flex;gap:.45rem;flex-wrap:wrap}.h3 button{touch-action:manipulation}.h3 button[aria-pressed=true]{outline:2px solid #5eead4;outline-offset:1px}.h3 output{display:block;overflow-wrap:anywhere}.h3 .h3-figure{width:100%;height:auto;display:block;background:#091823;border:1px solid #284358;border-radius:12px}.h3 .h3-events{display:grid;gap:.25rem;max-height:18rem;overflow:auto}.h3 .h3-events button{text-align:start;overflow-wrap:anywhere}.h3 .h3-events [data-selected=true]{border-color:#5eead4}.h3 small{display:block;color:#a7c5d1}.h3 code{overflow-wrap:anywhere}.h3 [data-object]{cursor:pointer}.h3 .h3-row{display:flex;align-items:center;gap:.5rem;flex-wrap:wrap}';
  const f = x => Math.round(x * 1000000) / 1000000;
  const wave = (a, x) => a * Math.sin(x);
  const waveText = a => 'y = ' + a.toFixed(1) + ' × sin(x)';
  const formulaModel = Object.freeze({min:-Math.PI,max:Math.PI,compute:wave,display:waveText});
  const solids = [
    {id:'post',label:'支持柱 A',size:[0.42,2.12,0.42],center:[-0.65,1.06,0],rotation:[0,0,0],color:'#4ed6c3',material:'木材（合成）',role:'梁の支持例',parent:'架構A（合成）',connection:'cap（参照関係のみ）'},
    {id:'cap',label:'上梁 B',size:[2.64,0.32,0.44],center:[0,2.28,0],rotation:[0,0,0],color:'#f2b269',material:'木材（合成）',role:'上部に載る梁の例',parent:'架構A（合成）',connection:'post（参照関係のみ）'}
  ];
  const volume = s => f(s.size.reduce((a,v)=>a*v,1));
  const el = (tag, t, p) => {const n=document.createElement(tag); if(t!=null)n.textContent=t; if(p)p.append(n); return n;};
  const sv = (tag, options, p) => {const n=document.createElementNS(SVG,tag); Object.keys(options).forEach(k=>n.setAttribute(k,options[k])); if(p)p.append(n); return n;};
  function mount(container, options) {
    const {publish=()=>{},select=()=>{},appId=APP,mode} = options || {};
    if(!container) throw new TypeError('missing host container');
    container.replaceChildren();
    const scope=el('section',null,container); scope.className='h3';
    el('style',styles,scope);
    el('small','合成・協調ホスト専用。外部アプリ、DevTools、実CAD、実測値には接続しません。',scope);
    let selected='', listeners=[], sourceSeq=0;
    const nested={};
    function use(id, focus=false) {
      if(!IDS.includes(id)) return false;
      const relevant=id==='pipe'||id==='saver'?'console':id==='wave'?'formula':'3d';
      if(mode && mode!==relevant) return false;
      selected=id;
      listeners.forEach(fn=>fn(id));
      if(focus && nested[id]) {nested[id].focus({preventScroll:true}); nested[id].scrollIntoView({block:'nearest'});}
      return true;
    }
    function activate(id) { if(use(id)) select(id); }
    function btn(parent,text,click,id) {
      const b=el('button',text,parent); b.type='button'; b.addEventListener('click',click);
      if(id) {
        b.dataset.targetId=id; nested[id]=b;
        b.setAttribute('aria-pressed','false');
        listeners.push(current=>b.setAttribute('aria-pressed',String(current===id)));
      }
      return b;
    }
    function row(parent) { const p=el('div',null,parent);p.className='h3-row';return p; }
    function report(id,kind,label,attributes,state) {
      publish({appId,targetId:id,kind,label,attributes,state,source:'synthetic:acw3-study',certainty:'synthetic'});
    }

    if(!mode||mode==='console') {
      const box=el('section',null,scope);
      el('h3','コンソール解析｜アプリ提供イベント',box);
      el('small','ボタンで対象→関連ログ、ログ行でログ→対象。メッセージは固定合成文だけです。',box);
      const choices=row(box), list=el('div',null,box), status=el('output',null,box);
      list.className='h3-events'; list.setAttribute('aria-label','合成観測イベント');
      const states={pipe:{phase:'未開始',progress:0},saver:{phase:'未開始',progress:0}};
      let run=0, events=[];
      const names={pipe:'描画パイプライン',saver:'保存・照合'};
      const set=(id,phase,progress)=>{states[id]={phase,progress}; report(id,'process',names[id],{runId:run?'sim-'+run:'なし',producer:'合成ホスト'},states[id]);};
      const emit=(level,id,code,msg,elapsed)=>events.push({eventId:++sourceSeq,runId:'sim-'+run,id,level,code,msg,ms:elapsed,time:new Date().toISOString(),progress:states[id].progress});
      function render() {
        list.replaceChildren();
        status.textContent=selected in names? names[selected]+' の関連ログを表示':'すべてのログを表示';
        const shown=selected in names?events.filter(e=>e.id===selected):events;
        for(const e of shown) {
          const b=btn(list,'#'+e.eventId+' '+e.level+' '+e.runId+' '+e.id+' '+e.code+' | '+e.msg+' | '+e.progress+'% | '+e.ms+' ms | '+e.time,()=>activate(e.id));
          b.dataset.selected=String(e.id===selected);
        }
        if(!shown.length)el('small','該当する合成ログはまだありません。',list);
      }
      function generate(fail) {
        run++;
        set('pipe','処理中',10); emit('INFO','pipe','START','描画開始',0);
        set('pipe','処理中',62); emit('DEBUG','pipe','STEP','合成フレーム',3);
        set('pipe','完了',100); emit('INFO','pipe','END','描画完了',8);
        set('saver','照合中',100); emit('WARNING','saver','CHECK','保存要求と再照合は別',9);
        set('saver',fail?'異常':'照合済み',100);
        emit(fail?'ERROR':'INFO','saver',fail?'E_COMPARE':'CHECK_OK',fail?'合成読戻し不一致':'合成読戻し一致',11);
        events=events.slice(-80); render();
      }
      btn(choices,'描画を捕捉',()=>activate('pipe'),'pipe');btn(choices,'保存を捕捉',()=>activate('saver'),'saver');
      btn(choices,'すべてのログ',()=>{selected='';listeners.forEach(fn=>fn(''));});
      btn(choices,'正常ログ生成',()=>generate(false)); btn(choices,'故障ログ生成',()=>generate(true));
      listeners.push(render);
      generate(false);
    }

    if(!mode||mode==='formula') {
      const box=el('section',null,scope);
      el('h3','数式解析｜波形の描画と定義',box);
      el('small','猫と蛙の既存作品とは別の合成対照。曲線と座標の双方が同じ関数・同じ係数を使います。',box);
      const r=row(box), label=el('label','振幅 a ',r), input=el('input',null,label);
      input.type='range'; input.min='0.5'; input.max='2.5'; input.step='0.1'; input.value='1.5';
      const text=el('output',null,box), hist=el('ol',null,box);
      const graph=sv('svg',{viewBox:'0 0 480 220',role:'img','aria-label':'サイン波のグラフ。横軸はラジアン。',class:'h3-figure'},box);
      sv('path',{d:'M25 110H455 M240 15V205',stroke:'#476980',fill:'none'},graph);
      const trace=sv('path',{fill:'none',stroke:'#5eead4','stroke-width':3,'data-object':'wave'},graph);
      const mark=sv('circle',{r:6,fill:'#fbbf24','data-object':'wave'},graph);
      let a=1.5,x=0,history=[],timer;
      const sx=x=>240+x*210/Math.PI,sy=y=>110-y*33;
      function render(historyChange) {
        const prior=history.at(-1)?.next;
        if(historyChange && prior!==a)history.push({before:prior??null,next:a});
        history=history.slice(-9);
        trace.setAttribute('d',Array.from({length:121},(_,i)=>{
          const t=-Math.PI+i*Math.PI/60; return (i?'L':'M')+sx(t).toFixed(2)+' '+sy(wave(a,t)).toFixed(2);
        }).join(' '));
        mark.setAttribute('cx',sx(x)); mark.setAttribute('cy',sy(wave(a,x)));
        text.textContent=waveText(a)+' | x='+f(x)+' rad, y='+f(wave(a,x));
        hist.replaceChildren();
        history.forEach(h=>el('li',(h.before==null?'初期値':waveText(h.before))+' → '+waveText(h.next),hist));
        report('wave','formula','合成サイン波',
          {formula:waveText(a),functionName:'sin',variable:'x [rad]',parameters:{a},domain:[f(-Math.PI),f(Math.PI)],coordinates:[f(x),f(wave(a,x))],drawnItem:'波形',history:history.map(s=>({...s}))},
          {phase:timer?'再生中':'停止',a,x:f(x)});
      }
      input.addEventListener('input',()=>{a=Number(input.value);render(true);activate('wave');});
      graph.addEventListener('click',event=>{
        const m=graph.getScreenCTM(); if(!m)return;
        const p=graph.createSVGPoint();p.x=event.clientX;p.y=event.clientY;
        x=Math.max(-Math.PI,Math.min(Math.PI,(p.matrixTransform(m.inverse()).x-240)*Math.PI/210));
        render(false);activate('wave');
      });
      btn(r,'数式から波形を捕捉',()=>activate('wave'),'wave');
      btn(r,'座標を＋π/4',()=>{x=x>=Math.PI? -Math.PI:Math.min(Math.PI,x+Math.PI/4);render(false);activate('wave');});
      const anim=btn(r,'座標を再生',()=>{
        if(timer){clearInterval(timer);timer=undefined;anim.textContent='座標を再生';render(false);return;}
        timer=setInterval(()=>{if(!scope.isConnected){clearInterval(timer);timer=undefined;return;}x=x>=Math.PI?-Math.PI:Math.min(Math.PI,x+.2);render(false);},220);
        anim.textContent='再生停止';render(false);
      });
      listeners.push(id=>trace.setAttribute('stroke',id==='wave'?'#fbbf24':'#5eead4'));
      render(true);
    }

    if(!mode||mode==='3d') {
      const box=el('section',null,scope);
      el('h3','3D情報解析｜2本の合成部材',box);
      el('small','3次元座標の正投影。実CAD・材料強度・接合成立を示すものではありません。',box);
      const r=row(box), graph=sv('svg',{viewBox:'0 0 480 280',class:'h3-figure',role:'img','aria-label':'支持柱と上梁の3D正投影。下のボタンからも部材を選択できます。'},box);
      const status=el('output',null,box);
      const hidden=new Set(); let cut=false,az=0.48;
      const faces=[[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]];
      const pos=([x,y,z])=>{const rx=x*Math.cos(az)+z*Math.sin(az),rz=-x*Math.sin(az)+z*Math.cos(az);return [240+rx*94,229-y*74+rz*32,rz+y*.16];};
      function props(s) {
        return {size_m:s.size,center_m:s.center,rotation_deg:s.rotation,material:s.material,volume_m3:volume(s),parent:s.parent,connection:s.connection,role:s.role,classification:'寸法・材質=合成、体積=直方体計算、接合=参照'};
      }
      function draw() {
        graph.replaceChildren();
        sv('path',{d:'M34 231H446',stroke:'#395368'},graph);
        const renderFaces=[];
        for(const s of solids){
          if(hidden.has(s.id))continue;
          const vertices=[];
          for(const xi of [-1,1])for(const yi of [-1,1])for(const zi of [-1,1]){
            const z=cut && zi>0?0:zi*s.size[2]/2;
            vertices.push(pos([s.center[0]+xi*s.size[0]/2,s.center[1]+yi*s.size[1]/2,s.center[2]+z]));
          }
          faces.forEach((face,i)=>{
            const pp=face.map(v=>vertices[v]),depth=pp.reduce((n,p)=>n+p[2],0)/4;
            renderFaces.push({s,i,depth,points:pp.map(p=>p.slice(0,2).map(f).join(',')).join(' ')});
          });
        }
        renderFaces.sort((a,b)=>a.depth-b.depth).forEach(({s,i,points})=>{
          const p=sv('polygon',{points,fill:cut&&i===5?'#ab5fe0':s.color,'fill-opacity':.72+(i%3)*.1,stroke:selected===s.id?'#fef3c7':'#091823','stroke-width':selected===s.id?2.4:1,'data-object':s.id},graph);
          p.addEventListener('click',()=>activate(s.id));
        });
        const s=solids.find(v=>v.id===selected);
        status.textContent=s?s.label+' | '+s.size.join(' × ')+' m | 元の直方体 '+volume(s)+' m³ | '+(hidden.has(s.id)?'非表示':cut?'断面（表示のみ）':'通常'):'図またはボタンで対象を捕捉';
      }
      function send() {for(const s of solids)report(s.id,'object3d',s.label,props(s),{visible:!hidden.has(s.id),sectionDisplay:cut});}
      for(const s of solids)btn(r,s.label+'を捕捉',()=>activate(s.id),s.id);
      btn(r,'選択部材の表示切替',()=>{
        if(!solids.some(s=>s.id===selected)){status.textContent='まず部材を捕捉してください。';return;}
        if(hidden.has(selected))hidden.delete(selected);else hidden.add(selected);
        send();draw();
      });
      btn(r,'中心断面を切替',()=>{cut=!cut;send();draw();});
      btn(r,'視点を回す',()=>{az+=.35;draw();});
      listeners.push(draw);
      send();draw();
    }
    return Object.freeze({highlight:(targetId,focus=false)=>use(targetId,focus),ids:IDS,appId,select:activate});
  }
  root.ACW3Host=Object.freeze({mount,formulaModel,volume,ids:IDS,appId:APP});
})(typeof globalThis==='object'?globalThis:this);

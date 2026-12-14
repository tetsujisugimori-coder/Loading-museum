(function(g){
'use strict';
const version='acw-lens-stack@1';
const standard=Object.freeze({version,shape:'circle',size:180,center:2,outer:1.3,distort:0.55,tint:0,contrast:1,brightness:1,alpha:1,border:3,gloss:.25,showInfo:true,motion:false,order:Object.freeze(['geometry','brightness','contrast','tint'])});
const range={size:[88,320],center:[1,5],outer:[.5,5],distort:[0,1],tint:[0,180],contrast:[.5,2],brightness:[.5,1.5],alpha:[.25,1],border:[0,9],gloss:[0,1]};
const shapes=['circle','ellipse','rectangle','band'];
function parse(raw){
 const x=typeof raw==='string'?JSON.parse(raw):raw;
 if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).length!==Object.keys(standard).length||!Object.keys(standard).every(k=>Object.hasOwn(x,k))||x.version!==version||!shapes.includes(x.shape))throw Error('形式または版が一致しません');
 for(const [k,r] of Object.entries(range))if(typeof x[k]!=='number'||!Number.isFinite(x[k])||x[k]<r[0]||x[k]>r[1])throw Error(k+' が許容範囲外です');
 for(const k of ['showInfo','motion'])if(typeof x[k]!=='boolean')throw Error(k+' が真偽値ではありません');
 if(!Array.isArray(x.order)||x.order.length!==standard.order.length||new Set(x.order).size!==standard.order.length||!standard.order.every(k=>x.order.includes(k)))throw Error('適用順序は全4段を重複なしで指定してください');
 return Object.fromEntries(Object.keys(standard).map(k=>[k,k==='order'?[...x[k]]:x[k]]));
}
function compose(settings,dx,dy){
 const x=parse(settings), gains=[x.center,x.center+(x.outer-x.center)*x.distort*.5,x.center+(x.outer-x.center)*x.distort];
 const colors={tint:'hue-rotate('+x.tint+'deg)',contrast:'contrast('+x.contrast+')',brightness:'brightness('+x.brightness+')'};
 const pos=x.order.indexOf('geometry');
 return {gains,outer:[dx*gains[2],dy*gains[2]],before:x.order.slice(0,pos).map(k=>colors[k]).join(' '),after:x.order.slice(pos+1).map(k=>colors[k]).join(' ')};
}
const taxonomy=[
 ['光学変換','均一拡大','実装','中央倍率・周辺倍率を同じ値にする / CSS座標変換','DOMを三重描画（倍率差なし）'],
 ['光学変換','周辺圧縮・中央明瞭','段階近似','中心・中間・外周の3層を表示','連続光学変形ではなく境界に段差'],
 ['光学変換','魚眼風','候補（第2次 段階近似）','曲率が連続する変換は未実装','GPU/端末負荷未計測'],
 ['光学変換','円筒方向・部分・多焦点','候補','縦横別変換・領域指定・複数中心','見切れと操作範囲を要試験'],
 ['視認性改善','コントラスト強調・色彩変換','実装','CSSフィルター、順序切替','モニター・色覚への効果未確認'],
 ['視認性改善','輪郭・背景抑制・文字強調','候補','単純輪郭と背景分離は別課題','動的DOMの互換性に依存'],
 ['情報付加','属性／数式／状態／注釈／差分','候補','描画変換ではなくAIBの情報層','取得情報を推測で補わない'],
 ['比較・解析','前後／時点／レイヤー／座標','候補','比較素材・時点の同一性が必要','位置表示は工房の画面内座標のみ']
];
function mount(controls,source){
 if(!(controls instanceof HTMLElement)||!(source instanceof HTMLElement)||controls.contains(source)||source.contains(controls))throw Error('工房と対象に独立した要素が必要');
 const doc=controls.ownerDocument, q=k=>controls.querySelector('[data-l3="'+k+'"]');
 controls.innerHTML='<fieldset><legend>レンズ設定・操作モード</legend><div data-l3="modes"><button type="button" data-mode="normal">通常操作</button> <button type="button" data-mode="observe">観察（スクロール可）</button> <button type="button" data-mode="move">移動（つまみ使用）</button></div><p>観察では通常どおりスクロールできます。移動中はレンズ下のつまみをドラッグ、または矢印キーで移動。Escで解除。</p><div data-l3="settings" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:6px"></div><p><button type="button" data-l3="swap">明るさとコントラストの順を逆に</button> <button type="button" data-l3="reset">初期設定</button></p><output data-l3="metric"></output><details><summary>設定JSONの保存・読込み</summary><label>設定JSON<textarea data-l3="json" rows="7" style="display:block;width:100%;box-sizing:border-box"></textarea></label><button type="button" data-l3="export">設定を書き出す</button> <button type="button" data-l3="import">設定を読み込む</button> <button type="button" data-l3="save">このブラウザーに保存</button> <button type="button" data-l3="load">保存版を読み戻す</button><button type="button" data-l3="file">JSONファイルを保存</button></details><p role="status" data-l3="status"></p></fieldset>';
 const make=tag=>doc.createElement(tag), field=q('settings'), inputs={};
 const labels={shape:'形状',size:'大きさ',center:'中央倍率',outer:'周辺倍率',distort:'段階歪み',tint:'色相',contrast:'コントラスト',brightness:'明るさ',alpha:'不透明度',border:'枠線',gloss:'光沢',showInfo:'倍率・座標を表示',motion:'短い追従演出',order:'適用順序'};
 const localized={circle:'円',ellipse:'楕円',rectangle:'矩形',band:'帯'};
 for(const k of Object.keys(labels)){
   const label=make('label');label.textContent=labels[k]+' ';
   let i;
   if(k==='shape'){i=make('select');for(const v of shapes){const o=make('option');o.value=v;o.textContent=localized[v];i.append(o);}}
   else if(k==='order'){i=make('input');i.type='text';i.size=23;i.setAttribute('autocomplete','off');}
   else {i=make('input');if(range[k]){i.type='number';i.min=range[k][0];i.max=range[k][1];i.step='any';i.style.width='4.6em';}else i.type='checkbox';} 
   label.append(i);field.append(label);inputs[k]=i;
   i.addEventListener('change',()=>{try{const value=k==='order'?i.value.split(/\s*,\s*/):range[k]?i.valueAsNumber:i.type==='checkbox'?i.checked:i.value;x=parse({...x,[k]:value});render();q('status').textContent='設定変更・未保存';}catch(e){sync();q('status').textContent=e.message;}});
 }
 const frame=make('div'), handle=make('button'), caption=make('span');
 frame.setAttribute('aria-hidden','true');handle.type='button';handle.textContent='✥ レンズを移動';handle.setAttribute('aria-label','レンズを移動（ドラッグまたは矢印キー）');
 frame.style.cssText='position:fixed;pointer-events:none;z-index:1000;overflow:hidden;box-sizing:border-box;background:#e7f3ff';
 handle.style.cssText='position:fixed;touch-action:none;z-index:1001;min-height:44px;border-radius:8px;background:#112638;color:white;border:1px solid #81d7fb;max-width:100vw';
 caption.style.cssText='position:absolute;inset:auto 5% 9%;padding:2px 6px;text-align:center;background:#112638;color:white;border-radius:8px;';
 doc.body.append(frame,handle);
 const layers=[1,.76,.49].map(part=>{const el=make('div'), mid=make('div'), ink=make('div');el.style.cssText='position:absolute;inset:0;overflow:hidden';mid.style.cssText='position:absolute;inset:0;transform-origin:0 0';ink.style.cssText='position:absolute;inset:0;transform-origin:0 0';mid.append(ink);el.append(mid);frame.append(el);return {part,el,mid,ink};});
 const rim=make('div');rim.style.cssText='position:absolute;inset:0;pointer-events:none';frame.append(rim,caption);
 let x=parse(standard), mode='normal', fraction=[.5,.45], grab=null;
 let dead=false, dirty=true, queued=false;
 const browser=doc.defaultView, clock=browser.requestAnimationFrame.bind(browser);
 function sync(){for(const [k,i] of Object.entries(inputs)){if(i.type==='checkbox')i.checked=x[k];else i.value=k==='order'?x.order.join(','):x[k];}}
 function choose(mode2){
    if(!['normal','observe','move'].includes(mode2))return;
    if(grab&&handle.hasPointerCapture(grab.id))handle.releasePointerCapture(grab.id);
    grab=null;mode=mode2;
    for(const b of q('modes').querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    if(mode==='normal'){frame.hidden=true;handle.hidden=true;}
    render();
 }
 function clean(node){
   for(const el of [node,...node.querySelectorAll('*')]){
     if(el!==node&&el.matches('script,iframe,video,audio,canvas,object,embed,form')){el.remove();continue;}
     for(const a of [...el.attributes])if(/^on/i.test(a.name)||['id','autofocus','contenteditable','href','xlink:href','name'].includes(a.name))el.removeAttribute(a.name);
     if(el.matches('button,input,select,textarea,a'))el.tabIndex=-1;
   }
   node.inert=true;
   return node;
 }
 function clone(){
   const r=source.getBoundingClientRect();
   if(!dirty)return;
   for(const l of layers){const c=clean(source.cloneNode(true));c.style.setProperty('width',r.width+'px','important');c.style.setProperty('max-width','none','important');c.style.setProperty('margin','0','important');c.style.setProperty('box-sizing','border-box','important');l.ink.replaceChildren(c);}
   dirty=false;
 }
 function clip(part){
  const p=(1-part)*50;
  if(x.shape==='circle')return 'circle('+(part*50)+'%)';
  if(x.shape==='ellipse')return 'ellipse('+(part*50)+'% '+(part*50)+'%)';
  return 'inset('+p+'% round '+(x.shape==='band'?'8px':'13px')+')';
 }
 function render(){
   if(dead)return;
   const r=source.getBoundingClientRect(), vw=doc.documentElement.clientWidth, vh=doc.documentElement.clientHeight;
   if(mode==='normal'||r.width<=0||r.height<=0||r.bottom<=0||r.top>=vh){frame.hidden=true;handle.hidden=true;return;}
   const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), w=Math.min(x.size,vw-14), h=Math.min(w*(x.shape==='band'?.36:x.shape==='ellipse'?.73:1),vh-14);
   const mx=r.left+r.width*fraction[0], my=r.top+r.height*fraction[1];
   const left=clamp(mx-w/2,7,vw-w-7),top=clamp(my-h/2,7,vh-h-7);
   frame.hidden=false;handle.hidden=mode!=='move';
   frame.style.left=left+'px';frame.style.top=top+'px';frame.style.width=w+'px';frame.style.height=h+'px';frame.style.opacity=x.alpha;frame.style.clipPath=clip(1);
   rim.style.border=x.border+'px solid #a1e0ff';rim.style.borderRadius=x.shape==='circle'||x.shape==='ellipse'?'50%':'10px';rim.style.background='linear-gradient(135deg,rgba(255,255,255,'+x.gloss+'), transparent 35%)';
   const fx=compose(x,mx-r.left,my-r.top);
   clone();
   layers.forEach((l,j)=>{const k=fx.gains[2-j];l.el.style.clipPath=clip(l.part);l.ink.style.transform='translate('+(w/2-(mx-r.left)*k)+'px,'+(h/2-(my-r.top)*k)+'px) scale('+k+')';l.ink.style.filter=fx.before||'none';l.mid.style.filter=fx.after||'none';});
   frame.style.transition=x.motion&&!browser.matchMedia('(prefers-reduced-motion: reduce)').matches?'top 80ms linear,left 80ms linear':'none';
   if(!handle.hidden){const hw=handle.offsetWidth;handle.style.left=clamp(left+w/2-hw/2,0,vw-hw)+'px';handle.style.top=clamp(top+h+2,0,vh-44)+'px';}
   const metrics='中央 '+fx.gains[0].toFixed(2)+'× / 中間 '+fx.gains[1].toFixed(2)+'× / 外周 '+fx.gains[2].toFixed(2)+'×';
   caption.textContent=metrics;caption.hidden=!x.showInfo;q('metric').textContent=metrics+' • '+x.order.join(' → ');
 }
 function schedule(){if(queued||dead)return;queued=true;clock(()=>{queued=false;render();});}
 const obs=new MutationObserver(()=>{dirty=true;schedule();});obs.observe(source,{subtree:true,childList:true,characterData:true,attributes:true});
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(()=>{dirty=true;schedule();}):null;if(ro)ro.observe(source);
 const point=(mx,my)=>{const r=source.getBoundingClientRect();fraction=[Math.max(0,Math.min(1,(mx-r.left)/r.width)),Math.max(0,Math.min(1,(my-r.top)/r.height))];schedule();};
 function onSource(e){if(mode==='observe'&&e.pointerType==='mouse'&&e.buttons===0)point(e.clientX,e.clientY);}
 source.addEventListener('pointermove',onSource);
 handle.addEventListener('pointerdown',e=>{if(mode!=='move'||!e.isPrimary||e.button!==0)return; const r=source.getBoundingClientRect();grab={id:e.pointerId,dx:r.left+r.width*fraction[0]-e.clientX,dy:r.top+r.height*fraction[1]-e.clientY};handle.setPointerCapture(e.pointerId);});
 handle.addEventListener('pointermove',e=>{if(grab&&e.pointerId===grab.id)point(e.clientX+grab.dx,e.clientY+grab.dy);});
 for(const evt of ['pointerup','pointercancel','lostpointercapture'])handle.addEventListener(evt,e=>{if(grab&&e.pointerId===grab.id)grab=null;});
 function onKey(e){if(e.key==='Escape'&&mode!=='normal'){choose('normal');q('modes').querySelector('[data-mode=normal]').focus();}}
 handle.addEventListener('keydown',e=>{const z={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!z)return;e.preventDefault();const r=source.getBoundingClientRect(),d=e.shiftKey?30:10;point(r.left+r.width*fraction[0]+d*z[0],r.top+r.height*fraction[1]+d*z[1]);});
 const invalid=fn=>()=>{try{fn();}catch(e){q('status').textContent=String(e.message);}};
 q('modes').addEventListener('click',e=>{if(e.target.dataset.mode){choose(e.target.dataset.mode);if(e.target.dataset.mode!=='normal')source.scrollIntoView({block:'center'});schedule();}});
 q('reset').onclick=()=>{x=parse(standard);sync();render();q('status').textContent='初期値に復帰・未保存';};
 q('swap').onclick=()=>{const o=x.order.map(k=>k==='contrast'?'brightness':k==='brightness'?'contrast':k);x=parse({...x,order:o});sync();render();q('status').textContent='フィルター順を変更・未保存';};
 q('export').onclick=()=>{q('json').value=JSON.stringify(x,null,2);q('status').textContent='JSON表示（未保存）';};
 q('file').onclick=invalid(()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(x,null,2)],{type:'application/json'})),a=make('a');a.href=url;a.download='lens-stack.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);q('status').textContent='ダウンロードを要求（ファイル保存は未確認）';});
 q('import').onclick=invalid(()=>{x=parse(q('json').value);sync();render();q('status').textContent='JSON読込み・未保存';});
 const key='acw3.lens.stack@1';
 q('save').onclick=invalid(()=>{const json=JSON.stringify(x);browser.localStorage.setItem(key,json);if(browser.localStorage.getItem(key)!==json)throw Error('保存後の読み戻し不一致');q('status').textContent='ブラウザー保存と直後の読み戻し一致／長期保持は未確認';});
 q('load').onclick=invalid(()=>{x=parse(browser.localStorage.getItem(key));sync();render();q('status').textContent='ブラウザー保存データを読み戻しました';});
 browser.addEventListener('scroll',schedule,{capture:true,passive:true});browser.addEventListener('resize',schedule);doc.addEventListener('keydown',onKey);
 sync();choose('normal');
 return {read:()=>parse(x), set:value=>{x=parse(value);sync();render();}, mode:choose, stop:()=>{dead=true;obs.disconnect();if(ro)ro.disconnect();source.removeEventListener('pointermove',onSource);browser.removeEventListener('scroll',schedule,true);browser.removeEventListener('resize',schedule);doc.removeEventListener('keydown',onKey);frame.remove();handle.remove();controls.replaceChildren();}};
}
const api={mount,parse,compose,standard,taxonomy};
if(typeof module==='object'&&module.exports)module.exports=api;else g.ACW3Lens=api;
})(globalThis);

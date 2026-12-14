(()=>{'use strict';
 const $=id=>document.getElementById(id), qs=(s,root=document)=>root.querySelector(s), all=(s,root=document)=>[...root.querySelectorAll(s)];
 const key='acw-research:preferences:v1',motion=matchMedia('(prefers-reduced-motion: reduce)');
 const lensKeys=['zoom','size','distortion','reflection','rim','shadow','shape'];
 const settings={theme:'optical',dock:'right',width:340,opacity:100,duration:450,quiet:false,preset:'C',...ACWLens.presets.C};
 const allowed={theme:['optical','sf','type','plain'],dock:['right','left','below'],shape:['circle','ellipse','rect'],preset:['A','B','C','D']};
 const nums={width:[250,460],opacity:[65,100],duration:[0,900],zoom:[1,4],size:[96,340],distortion:[0,100],reflection:[0,100],rim:[0,100],shadow:[0,100]};
 const modeInfo={
 lens:'見本にレンズを置いてください。マウス・指で移動。固定はボタンまたは Space、終了は Esc。',
 scout:'見本をタップするか、登録対象を選びます。捕捉と模擬分析は別です。Escで取消・終了。',
 help:'見本の操作は発火しません。対象を選んで初心者・詳細・開発者向けを切り替えられます。',
 off:'ホストを通常どおり操作できます。保存・削除も画面内の模擬カウンターだけです。'};
 const optInfo={A:'装飾優先：外周を強く曲げ、反射を大きく。',B:'実用優先：全域を同じ倍率で拡大。歪み0%。',C:'中央は均一拡大、外周は2段階で強調。',D:'自由設定：倍率・歪み・形・反射・縁・影を個別調整。'};
 let config={...settings},mode='off',host,lens,scout,dockHidden=false,hostKind=document.body.dataset.startHost||'museum',metricsFrame=0;
 $('acw-host-kind').value=hostKind;
 function settleConfig(obj){
   if(!obj||obj.version!==1||Object.getPrototypeOf(obj)!==Object.prototype||!obj.config||Object.getPrototypeOf(obj.config)!==Object.prototype)throw new Error('v1設定JSONが必要です');
   const p=obj.config;if(Object.keys(p).some(k=>!Object.hasOwn(settings,k)))throw new Error('未知の設定項目があります');
   const out={...settings};
   for(const [k,values] of Object.entries(allowed))if(Object.hasOwn(p,k)){if(!values.includes(p[k]))throw new Error(k+' が不正');out[k]=p[k];}
   for(const [k,[lo,hi]] of Object.entries(nums))if(Object.hasOwn(p,k)){if(typeof p[k]!=='number'||!Number.isFinite(p[k])||p[k]<lo||p[k]>hi)throw new Error(k+' が範囲外');out[k]=p[k];}
   if(Object.hasOwn(p,'quiet')){if(typeof p.quiet!=='boolean')throw new Error('演出設定が不正');out.quiet=p.quiet;}
   if(out.preset!=='D'&&lensKeys.some(k=>out[k]!==ACWLens.presets[out.preset][k]))out.preset='D';
   return out;
 }
 function encode(){return JSON.stringify({version:1,config});}
 function explain(message){$('acw-storage').textContent=message;}
 function storageLoad(silent=false){try{const value=localStorage.getItem(key);if(!value){if(!silent)explain('保存済み設定なし。JSONでも受け渡せます。');return;}config=settleConfig(JSON.parse(value));refresh();if(!silent)explain('保存済み設定を復元しました。');}catch{if(!silent)explain('保存先を読めないか、設定が不正です。現設定は維持しました。');}}
 function appHow(extra=''){$('acw-how').textContent=modeInfo[mode]+(extra?' '+extra:'');}
 function lensStatus(info){
   if(!lens||mode!=='lens')return;const msg={unsupported:'この見本には非対応要素があるため表示停止。',missing:'対象がありません。', 'out-of-view':'倍率の基準点が画面外です。見本へ戻ってください。'};
   appHow(msg[info.status]||'');$('acw-freeze').textContent=info.frozen?'固定を解除':'レンズを固定';$('acw-freeze').setAttribute('aria-pressed',String(info.frozen));
 }
 function refresh(){
   const digest=document.body, reduced=config.quiet||config.duration===0||motion.matches;
   digest.dataset.theme=config.theme;digest.dataset.quiet=String(reduced);digest.style.setProperty('--dock',config.width+'px');digest.style.setProperty('--acw-alpha',String(config.opacity/100));digest.style.setProperty('--acw-time',Math.max(1,config.duration)+'ms');
   const layout=$('acw-layout');layout.classList.toggle('acw-left',config.dock==='left');layout.classList.toggle('acw-below',config.dock==='below');
   for(const input of all('[data-pref]')){const k=input.dataset.pref;if(input.type==='checkbox')input.checked=config[k];else input.value=String(config[k]);}
   for(const out of all('[data-read]')){const k=out.dataset.read,v=config[k];out.textContent=k==='zoom'?Number(v).toFixed(1)+'×':k==='width'||k==='size'?v+' px':k==='duration'?v+' ms':v+'%';}
   for(const el of all('[data-optics]'))el.setAttribute('aria-pressed',String(el.dataset.optics===config.preset));
   const samples=ACWLens.sampling(config);$('acw-optics-info').textContent=optInfo[config.preset];
   $('acw-optics-metrics').textContent='倍率 '+samples.map(x=>({outer:'外周',mid:'中間',center:'中央',uniform:'全域'}[x.region])+x.zoom.toFixed(2)+'×').join(' ／ ')+'。'+(samples.length===1?'全域均一。':'均一区域は中心部（直径・幅の46%）。境界に継ぎ目が出ます。')+' 描画レイヤー '+samples.length+'。';
   lens?.update(config);scout?.setQuiet(reduced);
   cancelAnimationFrame(metricsFrame);
   metricsFrame=requestAnimationFrame(()=>{if(mode==='lens'){const st=lens?.getState();if(st?.status==='ready'&&Number.isFinite(st.frameMillis))$('acw-optics-metrics').textContent+=' 最終JS処理 '+st.frameMillis.toFixed(1)+' ms（GPU・メモリ測定ではありません）。';}});
 }
 function stow(hide){dockHidden=hide;$('acw-dock-jump').hidden=hide;$('acw-dock').hidden=hide;$('acw-layout').classList.toggle('acw-stowed',hide);$('acw-dock-toggle').setAttribute('aria-expanded',String(!hide));$('acw-dock-toggle').textContent=hide?'小窓を再表示':'小窓を収納';if(hide)setMode('off',false);}
 function setMode(next,showPanel=true){
   if(showPanel&&dockHidden)stow(false);
   if(next!=='lens')lens?.hide();if(next!=='help'&&next!=='scout')scout?.setMode('off');
   mode=next;let failure='';
   if(next==='lens')lens?.show();else if(next==='help'||next==='scout')try{scout?.setMode(next);}catch(err){mode='off';failure=err.message;}
   $('acw-docktitle').textContent={lens:'光学比較',scout:'対象の識別・模擬分析',help:'対象の共通ヘルプ',off:'補助小窓'}[mode];$('acw-dock-eyebrow').textContent={lens:'OPTICAL / 01',scout:'SCOUT / 02',help:'HELP / 03',off:'STANDBY / 00'}[mode];
   $('acw-lens-panel').hidden=mode!=='lens';$('acw-scout-panel').hidden=!['help','scout'].includes(mode);$('acw-off-panel').hidden=mode!=='off';
   for(const el of all('[data-acw-mode]'))el.setAttribute('aria-pressed',String(el.dataset.acwMode===mode));
   document.body.dataset.mode=mode;appHow(failure);refresh();
 }
 function mount(kind){const keep=mode;scout?.destroy();lens?.destroy();host?.dispose();host=ACWHosts.mount($('acw-host'),kind);lens=ACWLens.mount(host.surface,{onStatus:lensStatus});scout=ACWScout.mount({host:host.surface,panel:$('acw-scout-panel'),registry:host.registry,onState(s){if(mode===s.mode){document.body.dataset.scoutPhase=s.phase;const states={picked:'捕捉',running:'模擬分析中',removed:'対象消失',unknown:'対象不明',done:'模擬分析完了',failed:'模擬分析失敗',cancelled:'取消',timeout:'時間切れ'};if(states[s.phase])appHow(states[s.phase]+(s.id?'：'+(host.metadata(s.id)?.name||s.id):'')+'。結果は小窓へ。');}}});setMode(keep,!dockHidden);}
 mount(hostKind); storageLoad(true);
 $('acw-host-kind').addEventListener('change',ev=>{hostKind=ev.target.value;mount(hostKind);});
 $('acw-host').addEventListener('acw:hostchange',()=>lens?.refresh());
 for(const el of all('[data-acw-mode]'))el.addEventListener('click',()=>setMode(el.dataset.acwMode));
 for(const el of all('[data-optics]'))el.addEventListener('click',()=>{const p=el.dataset.optics;if(p!=='D')Object.assign(config,ACWLens.presets[p]);config.preset=p;refresh();});
 for(const el of all('[data-pref]'))el.addEventListener('input',()=>{const k=el.dataset.pref;config[k]=el.type==='checkbox'?el.checked:el.type==='range'?Number(el.value):el.value;if(lensKeys.includes(k))config.preset='D';refresh();});
 $('acw-freeze').addEventListener('click',()=>lens.freeze(!lens.getState().frozen));
 $('acw-lens-focus').addEventListener('click',()=>{host.surface.scrollIntoView({block:'nearest',behavior:'instant'});host.surface.focus({preventScroll:true});});
 $('acw-dock-toggle').addEventListener('click',()=>stow(!dockHidden));
 $('acw-dock-jump').addEventListener('click',()=>{$('acw-docktitle').scrollIntoView({block:'nearest'});$('acw-docktitle').focus({preventScroll:true});});
 $('acw-settings-toggle').addEventListener('click',()=>{const el=$('acw-settings');el.hidden=!el.hidden;$('acw-settings-toggle').setAttribute('aria-expanded',String(!el.hidden));});
 $('acw-save').addEventListener('click',()=>{try{const s=encode();localStorage.setItem(key,s);if(localStorage.getItem(key)!==s)throw new Error();explain('保存して読み戻しを照合しました（このブラウザーの保存領域）。');}catch{explain('保存を確認できません。設定JSONを控えてください。');}});
 $('acw-load').addEventListener('click',()=>storageLoad());
 $('acw-reset').addEventListener('click',()=>{config={...settings};refresh();explain('表示を初期設定に戻しました。保存済み設定は変更していません。');});
 $('acw-copy').addEventListener('click',()=>{$('acw-json-wrap').open=true;$('acw-json').value=encode();$('acw-json').focus();$('acw-json').select();});
 $('acw-import').addEventListener('click',()=>{try{const s=$('acw-json').value;if(s.length>8192)throw new Error('長すぎます');config=settleConfig(JSON.parse(s));refresh();explain('設定を検査して適用しました。保存先は未変更です。');}catch(err){explain('読込み拒否：'+err.message+'。現設定は変更していません。');}});
 document.addEventListener('keydown',ev=>{if(ev.key==='Escape'&&mode!=='off'){ev.preventDefault();if(!scout?.cancel()){setMode('off');qs('[data-acw-mode="off"]').focus({preventScroll:true});}}});
 motion.addEventListener?.('change',refresh);
 setMode('lens');
})();

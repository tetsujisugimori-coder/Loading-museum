/* Opt-in, read-only source. No real service or host action adapter. */
(()=>{'use strict';
 const valid=/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,79}$/,mark='[data-acw-id]';
 const status={off:'停止',ready:'対象を選択',unknown:'対象不明',removed:'対象消失',picked:'捕捉済み・分析未実行',running:'模擬分析中',done:'模擬分析完了',failed:'模擬分析失敗',timeout:'模擬分析タイムアウト',cancelled:'模擬分析取消'};
 function e(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;}
 function fill(select,options){select.replaceChildren();for(const [value,label] of options){const o=e('option',label);o.value=value;select.append(o);}}
 const mockContract=Object.freeze({version:1,transport:'none',kind:'synthetic',capabilities:Object.freeze(['describe-registered-target']),actionsAllowed:false});
 const actionContract=Object.freeze({version:1,execute:false,requires:['host scope','explicit approval','postcondition verification']});
 function mount({host,panel,registry,onState=()=>{},timeoutMs=900}){
  if(!(host instanceof HTMLElement)||!(panel instanceof HTMLElement)||host===panel||host.contains(panel)||!registry)throw new TypeError('An opted-in host and separate panel are required');
  const map=registry instanceof Map?registry:new Map(Object.entries(registry)), shield=e('div',undefined,'acw-hit-shield'),box=e('div',undefined,'acw-target-box');
  for(const x of [shield,box]){x.setAttribute('aria-hidden','true');x.hidden=true;document.body.append(x);}
  let mode='off',phase='off',oldInert=false,p=null,result='',timer=0,deadline=0,epoch=0,level='basic',scenario='success',frame=0,quiet=false,pressed=null;
  const reporter=e('p','停止','acw-scout-status'),pickList=e('select'),levelList=e('select'),scenarioList=e('select'),start=e('button','模擬分析を開始'),stop=e('button','分析を取り消す'),detail=e('dl');
  start.type=stop.type='button';reporter.setAttribute('role','status');pickList.setAttribute('aria-label','登録対象');levelList.setAttribute('aria-label','ヘルプの深さ');scenarioList.setAttribute('aria-label','模擬分析条件');
  fill(levelList,[['basic','初心者向け'],['detail','詳細解説'],['dev','開発者向け']]);fill(scenarioList,[['success','正常対照'],['fail','失敗対照'],['timeout','時間切れ対照']]);
  panel.replaceChildren(e('p','ホスト登録情報を読むだけです。実AI・実操作はありません。','acw-note'),reporter,pickList,levelList,scenarioList,start,stop,detail);
  function visible(el){return el.isConnected&&!el.closest('[hidden]')&&getComputedStyle(el).visibility==='visible'&&el.getClientRects().length;}
  function rows(){const xs=[...host.querySelectorAll(mark)].filter(visible).map(x=>[x.dataset.acwId,x]),freq=new Map();for(const [key] of xs)freq.set(key,(freq.get(key)||0)+1);return xs.filter(([key])=>valid.test(key||'')&&freq.get(key)===1&&map.has(key));}
  const still=()=>p&&rows().some(([id,el])=>id===p.id&&el===p.el);
  function controls(){const options=[['','対象を選択'],...rows().map(([id])=>[id,String(map.get(id).name||id)])];if(JSON.stringify([...pickList.options].map(x=>[x.value,x.textContent]))!==JSON.stringify(options))fill(pickList,options);pickList.value=p?.id??'';pickList.hidden=mode==='off';levelList.hidden=mode!=='help';scenarioList.hidden=start.hidden=stop.hidden=mode!=='scout';start.disabled=!p||phase==='running';stop.disabled=phase!=='running';}
  function report(){controls();reporter.textContent=status[phase]+(p?'：'+(p.meta.name||p.id):'');detail.replaceChildren();if(p){const m=p.meta;const arr=[['名称',m.name],['種類',m.type],['目的',m.purpose],['操作方法',m.how??m.operation],['現在',typeof m.readState==='function'?m.readState():m.state??status[phase]]];if(level!=='basic'||mode==='scout')arr.push(['条件',m.conditions],['注意事項',m.caution],['関連ヘルプ',m.related],['属性',m.attributes]);if(level==='dev'||mode==='scout')arr.push(['ID',p.id],['対応版',m.version],['根拠',m.evidence]);if(result)arr.push(['模擬結果',result]);for(const [k,v] of arr){const val=Array.isArray(v)?v.map(id=>map.get(id)?.name||id).join('、'):v&&typeof v==='object'?Object.entries(v).map(([k0,v0])=>k0+': '+String(v0)).join(' / '):String(v??'情報なし');detail.append(e('dt',k),e('dd',val.slice(0,1200)));}}onState({mode,phase,id:p?.id??null,synthetic:true,evidence:'host registry',analysis:phase==='done'?result:null});}
  function clear(){epoch++;clearTimeout(timer);clearTimeout(deadline);result='';box.classList.remove('acw-scanning');}
  function show(next){phase=next;report();}
  function position(el,r){const l=Math.max(0,r.left),t=Math.max(0,r.top),w=Math.min(innerWidth,r.right)-l,h=Math.min(innerHeight,r.bottom)-t;el.hidden=w<=0||h<=0;if(!el.hidden)Object.assign(el.style,{left:l+'px',top:t+'px',width:w+'px',height:h+'px'});}
  function layout(){if(mode==='off')return;if(!host.isConnected){setMode('off');return;}position(shield,host.getBoundingClientRect());if(p&&!still()){clear();p=null;show('removed');}if(p)position(box,p.el.getBoundingClientRect());else box.hidden=true;}
  function update(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;layout();if(mode!=='off')controls();});}
  function pick(id){if(mode==='off')return false;clear();const match=rows().find(([key])=>key===id);p=match?{id,el:match[1],meta:map.get(id)}:null;show(p?'picked':'unknown');layout();return !!p;}
  function pointTarget(x,y){return rows().flatMap(([id,el],i)=>Array.from(el.getClientRects()).filter(r=>r.left<=x&&x<=r.right&&r.top<=y&&y<=r.bottom).map(r=>({id,el,i,area:r.width*r.height}))).sort((a,b)=>a.area-b.area||b.i-a.i)[0]||null;}
  function inspect(ev){if(mode==='off')return;ev.preventDefault();ev.stopImmediatePropagation();const hit=pointTarget(ev.clientX,ev.clientY), startPoint=pressed;pressed=null;
   if(hit&&startPoint&&hit.el===startPoint.el&&hit.id===startPoint.id)pick(hit.id);else pick(null);}
  function run(){if(mode!=='scout'||!still()||phase==='running')return;clear();const k=epoch, req=p, kind=scenario;box.classList.add('acw-scanning');show('running');
   function settle(next,value){if(k!==epoch||phase!=='running'||mode!=='scout')return;if(req!==p||!still()){clear();p=null;show('removed');layout();return;}clear();result=value;show(next);}
   deadline=setTimeout(()=>settle('timeout','規定時間内に模擬応答なし'),timeoutMs);
   if(kind!=='timeout')timer=setTimeout(()=>kind==='fail'?settle('failed','合成エラー対照。対象の状態は変更しません。'):settle('done','登録対象 '+req.id+' の説明を参照できます。'),quiet?0:340);
  }
  function cancel(){if(phase==='running'){clear();show('cancelled');return true;}return false;}
  function setMode(next){if(!['off','scout','help'].includes(next))throw new TypeError('Invalid mode');if(next!=='off'&&!('inert' in HTMLElement.prototype))throw new Error('誤操作防止に必要な inert 非対応');if(mode===next)return;clear();p=null;pressed=null;box.hidden=shield.hidden=true;if(mode==='off'&&next!=='off'){oldInert=host.inert;host.inert=true;}else if(next==='off')host.inert=oldInert;mode=next;show(next==='off'?'off':'ready');layout();}
  shield.addEventListener('pointerdown',ev=>{pressed=mode==='off'?null:pointTarget(ev.clientX,ev.clientY);});shield.addEventListener('pointercancel',()=>{pressed=null;});shield.addEventListener('click',inspect);shield.addEventListener('contextmenu',ev=>{ev.preventDefault();ev.stopImmediatePropagation();});
  pickList.addEventListener('change',()=>pick(pickList.value));levelList.addEventListener('change',()=>{level=levelList.value;report();});scenarioList.addEventListener('change',()=>{scenario=scenarioList.value;});start.addEventListener('click',run);stop.addEventListener('click',cancel);
  window.addEventListener('scroll',update,true);window.addEventListener('resize',update);window.visualViewport?.addEventListener('resize',update);
  const mo=new MutationObserver(update);mo.observe(host,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden','style','class','data-acw-id']});if(host.parentNode)mo.observe(host.parentNode,{childList:true});const ro=new ResizeObserver(update);ro.observe(host);controls();
  return {setMode,pick,cancel,setQuiet(s){quiet=!!s;},state:()=>({mode,phase,id:p?.id??null,kind:'synthetic'}),destroy(){setMode('off');mo.disconnect();ro.disconnect();cancelAnimationFrame(frame);window.removeEventListener('scroll',update,true);window.removeEventListener('resize',update);window.visualViewport?.removeEventListener('resize',update);shield.remove();box.remove();panel.replaceChildren();}};
 }
 window.ACWScout=Object.freeze({mount,mockContract,actionContract});
})();

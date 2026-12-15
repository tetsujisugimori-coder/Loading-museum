'use strict';
// Reuse the guarded timer/owner-path pattern documented at Loading Museum #114,
// fixed f97deb0895b7d88426dc6986efd52970be78e623. All file data are illustrative.
function springHistoryModel(publish,{later=setTimeout,cancel=clearTimeout}={}){
 const tree={root:['studio','reference'],studio:['drafts','dispatch'],reference:['images'],drafts:[],dispatch:[],images:[]};
 const snapshots=()=>({path:[...path],phase,held,target,committed:committed&&[...committed],delay});
 let path=['root'],phase='idle',held=false,target=null,committed=null,seq=0,clock,delay=650;
 const top=()=>path.at(-1), emit=()=>publish(snapshots()), valid=id=>tree[top()].includes(id);
 function invalidate(){seq++;if(clock!=null)cancel(clock);clock=null;target=null;}
 function open(id){if(!held||!valid(id))return false;invalidate();path.push(id);phase='opened';emit();return true;}
 return {tree,snap:snapshots,
  begin(){if(held||committed)return false;invalidate();path=['root'];held=true;phase='held';emit();return true;},
  open,
  hover(id){if(!held||target===id)return;invalidate();if(!valid(id)){phase='held';emit();return;}
    const token=seq,owner=top();target=id;phase='waiting';
    clock=later(()=>{if(held&&seq===token&&top()===owner&&target===id)open(id);},delay);emit();},
  back(){if(!held||path.length<2)return false;invalidate();path.pop();phase='back';emit();return true;},
  stop(){if(!held)return;invalidate();path=['root'];held=false;phase='cancelled';emit();},
  place(id){if(!held||top()==='root'||id!==top())return false;invalidate();committed=[...path];held=false;phase='committed';emit();return true;},
  reset(){invalidate();path=['root'];held=false;committed=null;phase='idle';emit();},
  delayTo(ms){if(![300,650,1100].includes(ms))return;invalidate();delay=ms;if(held)phase='held';emit();}
 };
}
function setupHistory(){
 const host=document.getElementById('history-spring');
 if(!host||host.dataset.springInit)return;
 host.dataset.springInit='ready';
 const by=id=>document.getElementById('spring-'+id), carry=by('carry'), folders=by('folders'),
  mode=by('mode'),commit=by('commit'),status=by('status'),delay=by('delay'),notes=by('live');
 const names={root:'資料庫',studio:'制作室',reference:'参考資料',drafts:'草稿',dispatch:'完成稿',images:'図版'};
 let down=null,suppressClick=false,builtTop=null;
 const api=springHistoryModel(render);
 const activeTop=s=>s.path.at(-1), pathText=p=>p.map(id=>names[id]).join(' › ');
 function change(el,t){if(el.textContent!==t)el.textContent=t;}
 function render(s){
  const top=activeTop(s);host.style.setProperty('--spring-delay',s.delay+'ms');
  by('back').disabled=!s.held||s.path.length<2;by('cancel').disabled=!s.held;
  commit.disabled=!s.held||top==='root';carry.setAttribute('aria-pressed',String(s.held));
  carry.setAttribute('aria-disabled',String(!!s.committed));
  change(by('path'),pathText(s.path));
  if(builtTop!==top){
   builtTop=top;
   const nodes=api.tree[top].map(id=>{const b=document.createElement('button');b.type='button';b.dataset.springFolder=id;b.textContent='「'+names[id]+'」を開く';return b;});
   folders.replaceChildren(...nodes);
  }
  for(const b of folders.querySelectorAll('button')){
   b.toggleAttribute('data-spring-wait',b.dataset.springFolder===s.target);
   b.disabled=!s.held;
  }
  const msg={idle:'初期状態。資料カードは未移動です。',held:'保持中。まだ移動していません。',waiting:'待機中：「'+(names[s.target]||'')+'」。まだ移動していません。',
  opened:'「'+names[top]+'」が開きました。まだ移動していません。',back:'親階層に戻りました。まだ移動していません。',cancelled:'取り消しました。移動はありません。',
  committed:'配置確定：'+(s.committed?pathText(s.committed):'')+'（合成）'};
  const hints={idle:'待機、開く、置くの区別を体験できます。',held:'持っていることは、配置の完了ではありません。',waiting:'タイマーは現在の対象だけに有効です。いったん対象外へ動かすと待機をやり直します。',
  opened:'新しい階層が見えますが、配置先を確定していません。さらに奥へ進むか、「ここに置く」を使えます。',
  back:'戻る操作で、以前の階層へのタイマーは失効します。',cancelled:'待機を破棄し、古い処理が遅れても開きません。',committed:'置く操作だけが配置結果を変えます。実ファイルの変更はありません。'};
  change(status,msg[s.phase]);change(notes,hints[s.phase]);
 }
 function focusNext(){(folders.querySelector('button:not(:disabled)')||(!commit.disabled&&commit)||carry).focus({preventScroll:true});}
 function stopPointer(){
  if(!down)return;
  const {id,moved}=down;down=null;
  if(moved)suppressClick=true;
  if(carry.hasPointerCapture(id))carry.releasePointerCapture(id);
 }
 function hit(e){
   const found=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-spring-folder],#spring-commit');
   return found&&host.contains(found)&&!found.disabled?found:null;
 }
 function stopAll(andFocus=false){stopPointer();api.stop();if(andFocus)carry.focus({preventScroll:true});}
 carry.addEventListener('pointerdown',e=>{
  suppressClick=false;
  if(mode.value!=='timed'||e.pointerType!=='mouse'||e.button!==0||api.snap().held||api.snap().committed)return;
  down={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};carry.setPointerCapture(e.pointerId);
 });
 carry.addEventListener('pointermove',e=>{
  if(down?.id!==e.pointerId)return;
  if(!down.moved){if(Math.hypot(e.clientX-down.x,e.clientY-down.y)<5)return;down.moved=true;if(!api.begin()){stopPointer();return;}}
  api.hover(hit(e)?.dataset.springFolder??null);
 });
 carry.addEventListener('pointerup',e=>{
   if(down?.id!==e.pointerId)return;
   const {moved}=down;stopPointer();if(!moved)return;
   if(hit(e)===commit&&api.place(activeTop(api.snap())))carry.focus({preventScroll:true});else api.stop();
 });
 for(const event of ['pointercancel','lostpointercapture'])carry.addEventListener(event,e=>{if(down?.id===e.pointerId)stopAll();});
 carry.addEventListener('click',e=>{if(suppressClick&&e.detail>0)return;if(api.begin())focusNext();});
 folders.addEventListener('click',e=>{const id=e.target.closest('[data-spring-folder]')?.dataset.springFolder;if(id&&api.open(id))focusNext();});
 commit.addEventListener('click',()=>{if(api.place(activeTop(api.snap())))carry.focus({preventScroll:true});});
 by('back').addEventListener('click',()=>{if(api.back())focusNext();});
 by('cancel').addEventListener('click',()=>stopAll(true));
 by('reset').addEventListener('click',()=>{stopPointer();api.reset();carry.focus({preventScroll:true});});
 host.addEventListener('keydown',e=>{if(e.key==='Escape'&&api.snap().held){e.preventDefault();stopAll(true);}});
 window.addEventListener('blur',()=>{if(down)stopAll();});
 mode.addEventListener('change',()=>{stopAll();delay.disabled=mode.value!=='timed';});
 delay.addEventListener('change',()=>api.delayTo(Number(delay.value)));
 by('motion').addEventListener('change',e=>{host.dataset.motion=e.target.checked?'on':'off';});
 render(api.snap());
}
if(typeof module!=='undefined')module.exports={springHistoryModel};

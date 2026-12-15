import json,sys,hashlib
from pathlib import Path
from playwright.sync_api import sync_playwright
B=Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
url,out,arc=sys.argv[1:4];rows=[]
with sync_playwright() as w:
 for k in ('chromium','webkit'):
  e=B/'chromium' if k=='chromium' else B/'webkit-2336/pw_run.sh'
  with getattr(w,k).launch(headless=True,executable_path=str(e)) as b:
   for width in (390,1280):
    c=b.new_context(viewport={'width':width,'height':860})
    p=c.new_page()
    p.set_default_timeout(2000)
    def go():
     p.goto(url,wait_until='domcontentloaded',timeout=7000)
     p.wait_for_timeout(330)
    def l(s):return p.locator(s)
    def hit(t):
     t.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})");box=t.bounding_box();return box['x']+box['width']/2,box['y']+box['height']/2
    def front():
     p.locator('#macintosh-birth-room-toggle').press('Enter')
     active=p.locator('#window-controls .macFinderWindow[data-front="true"]')
     name=active.get_attribute('aria-label')
     return p.locator('#window-controls .macFinderWindow[aria-label="'+name+'"]'),name
    prev='#window-controls .macWindowPreview'
    def drag(cancel=False):
     go(); win,name=front();before=win.get_attribute('style');target=win.locator('.macFinderTitle b');x,y=hit(target)
     target.evaluate("e=>e.closest('.macFinderTitle').addEventListener('pointerdown',event=>window.lmLastPointer={id:event.pointerId,type:event.pointerType},{once:true})")
     p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+16,y+9,steps=3)
     dashed=l(prev).count()==1 and l(prev).evaluate("e=>getComputedStyle(e).borderTopStyle==='dashed'")
     uncommitted=win.get_attribute('style')==before
     if cancel:target.evaluate("e=>e.closest('.macFinderTitle').dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:window.lmLastPointer.id,pointerType:window.lmLastPointer.type,isPrimary:true}))")
     p.mouse.up()
     return {'pass':dashed and uncommitted and l(prev).count()==0 and (win.get_attribute('style')==before)==cancel,'dashed':dashed,'before_release_unchanged':uncommitted,'cancel_injected':cancel}
    def close_then_reopen_window():
     go();win,name=front()
     t=win.locator('.macCloseBox');p.mouse.click(*hit(t));win.wait_for(state='detached',timeout=800)
     p.locator('#window-controls').get_by_role('button',name=name+'を開く',exact=True).press('Enter')
     return {'pass':win.count()==1}
    def outer():
     go()
     toggle=l('#apple-early-era-room-toggle')
     p.add_style_tag(content='.roomCardAppleEarly{opacity:0 !important}')
     toggle.press('Enter')
     panel=l('#apple-early-era-room-panel')
     p.wait_for_function("()=>+getComputedStyle(document.querySelector('#apple-early-era-room-panel')).opacity===1",timeout=1500)
     ts={'ownOpacity':panel.evaluate("e=>+getComputedStyle(e).opacity"),'parentOpacity':panel.evaluate("e=>+getComputedStyle(e.parentElement).opacity"),'beforeReady':panel.evaluate("e=>e.dataset.inputReady"),'beforeInert':panel.evaluate("e=>e.inert")}
     link=panel.locator('.appleTourLinks a[href$="-details"]')
     p.mouse.click(*hit(link));ts['hiddenHash']=p.evaluate("location.hash")
     l('style').last.evaluate('e=>e.remove()')
     p.wait_for_function("()=>document.querySelector('#apple-early-era-room-panel').dataset.inputReady==='true'",timeout=2000)
     link.click();ts['afterHash']=p.evaluate('location.hash')
     return {'pass':ts['ownOpacity']==1 and ts['parentOpacity']==0 and ts['beforeInert'] and not ts['hiddenHash'] and bool(ts['afterHash']),**ts}
    for name,f in [('Mac first title mouse move & dashed until release',drag),('Mac first close & reopen',close_then_reopen_window),('Window drag canceled by injected pointercancel',lambda:drag(True)),('Apple outer ancestor hides while panel is opaque; then release',outer)]:
     try:r=f()
     except Exception as x:r={'pass':False,'error':repr(x)}
     rows.append(dict(name=name,engine=k,version=b.version,width=width,**r))
    c.close()
Path(out).write_text(json.dumps({'url':url,'archive_sha256':hashlib.sha256(Path(arc).read_bytes()).hexdigest() if Path(arc).is_file() else None,'total':len(rows),'passed':sum(x['pass'] for x in rows),'records':rows},ensure_ascii=False,indent=2))
print(out,sum(x['pass'] for x in rows),len(rows))

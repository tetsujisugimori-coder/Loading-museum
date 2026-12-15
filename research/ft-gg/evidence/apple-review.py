import json,sys,os,re,uuid
from playwright.sync_api import sync_playwright
from pathlib import Path
B=Path(os.getenv("LM_BROWSER_ROOT","/workspace/scratch/e622c1e9421e/yama-work/run-browser"))
url,output,mode=sys.argv[1:4]
rows=[]
sel="#apple-early-era-room-panel"
toggle="#apple-early-era-room-toggle"
link=".appleTourLinks a[href$='-details']"
def run(p,name,f):
 try:
  d=f(); rows.append({'name':name,**d})
 except Exception as e: rows.append({'name':name,'pass':False,'error':repr(e)})
def setup(p,w,m):
 p.goto(url+"?case="+uuid.uuid4().hex,wait_until='domcontentloaded',timeout=20000)
 p.wait_for_selector(toggle,state='visible',timeout=8000)
 p.evaluate("(s)=>document.querySelector(s).scrollIntoView({block:'start'})",toggle)
 p.wait_for_timeout(250)
def fade_setup(p):
 p.add_style_tag(content='#apple-early-era-room-panel[data-open="true"]{transition-duration:1300ms !important; opacity:.02 !important}')
 p.locator(toggle).click();p.wait_for_timeout(250)
 p.eval_on_selector(link,"e=>e.scrollIntoView({block:'center',behavior:'instant'})")
def pointer(p):
 fade_setup(p)
 l=p.locator(link);details=l.get_attribute('href');rect=l.bounding_box()
 state=p.eval_on_selector(link,"e=>({self:Number(getComputedStyle(e).opacity),ancestor:Number(getComputedStyle(e.closest('.roomPanel')).opacity), inert:!!e.closest('[inert]'),top:document.elementFromPoint(e.getBoundingClientRect().x+2,e.getBoundingClientRect().y+2)?.tagName})")
 old=p.evaluate('location.hash')
 p.mouse.click(rect['x']+min(rect['width']/2,15),rect['y']+rect['height']/2)
 actual=p.eval_on_selector(details,'e=>e.open')
 return {'pass':state['self']==1 and state['ancestor']<.1 and not actual and p.evaluate('location.hash')==old,'observed':state,'opened':actual}
def key(p):
 fade_setup(p); l=p.locator(link);details=l.get_attribute('href')
 old=p.evaluate('location.hash')
 l.evaluate('(e)=>e.focus({preventScroll:true})')
 actual_f=p.evaluate('document.activeElement?.closest("#apple-early-era-room-panel")?.id ?? null')
 p.keyboard.press('Enter')
 actual=p.eval_on_selector(details,'e=>e.open')
 return {'pass':not actual_f and not actual and p.evaluate('location.hash')==old,'focus':actual_f,'opened':actual}
def settled(p):
 p.locator(toggle).click();p.wait_for_function("s=>Number(getComputedStyle(document.querySelector(s)).opacity) >= .999",arg=sel,timeout=1500);l=p.locator(link);d=l.get_attribute('href')
 l.click(timeout=3500)
 result=p.eval_on_selector(d,"e=>({open:e.open,hash:location.hash,opacity:Number(getComputedStyle(e.closest('.roomPanel')).opacity)})")
 expected=(result['open'] and result['hash']==d and result['opacity']>=.96)
 return {'pass':expected,'observed':result}
def focus_cycle(p):
 t=p.locator(toggle);t.press('Enter');p.wait_for_function("s=>!document.querySelector(s).inert && Number(getComputedStyle(document.querySelector(s)).opacity) >= .999",arg=sel,timeout=1500)
 close=p.locator(sel+' button.roomClose');close.focus();p.keyboard.press('Enter')
 p.wait_for_timeout(110)
 closed=p.evaluate("(s)=>({focus:document.activeElement.id,hidden:document.querySelector(s).getAttribute('aria-hidden'),inert:document.querySelector(s).inert})",sel)
 t.press('Enter');p.wait_for_timeout(400)
 focuses=[]
 for i in range(6):
  p.keyboard.press('Tab'); focuses.append(p.evaluate("document.activeElement?.closest('#apple-early-era-room-panel')?.id??null"))
 return {'pass':closed['focus']=='apple-early-era-room-toggle' and closed['inert'] and closed['hidden']=='true' and sel[1:] in focuses,'closed':closed,'tabs':focuses}
def roundtrip(p):
 t=p.locator(toggle); t.press('Enter');t.press('Enter');p.wait_for_timeout(120)
 # Reopen after an interrupted open/close sequence. Native waits, not pointer forcing.
 t.press('Enter');p.wait_for_function("s=>!document.querySelector(s).inert && Number(getComputedStyle(document.querySelector(s)).opacity) >= .999",arg=sel,timeout=1500);l=p.locator(link);d=l.get_attribute('href');l.focus();p.keyboard.press('Enter')
 return {'pass':p.eval_on_selector(d,'e=>e.open') and p.evaluate('location.hash')==d}
def mac(p):
 t=p.locator('#macintosh-birth-room-toggle'); t.click()
 pn=p.locator('#macintosh-birth-room-panel')
 close=pn.locator('button.roomClose')
 p.wait_for_function("()=>Number(getComputedStyle(document.querySelector('#macintosh-birth-room-panel')).opacity)>=.999",timeout=1500);close.focus();p.keyboard.press('Enter');p.wait_for_timeout(100)
 return {'pass':p.evaluate("document.activeElement.id==='macintosh-birth-room-toggle'") and pn.get_attribute('aria-hidden')=='true'}
with sync_playwright() as pw:
 for engine in ['chromium','webkit']:
  executable=B/'chromium' if engine=='chromium' else B/'webkit-2336/pw_run.sh'
  bt=getattr(pw,engine)
  with bt.launch(executable_path=str(executable),headless=True) as browser:
   for width in [390,1280]:
    for motion in ['no-preference','reduce']:
     ctx=browser.new_context(viewport={'width':width,'height':900},reduced_motion=motion)
     page=ctx.new_page()
     if mode=='harness':page.add_init_script(path='/tmp/lm10/a/Apple-readiness-probe.js')
     tests=[('settled mouse',settled),('close opener/reopen keyboard',focus_cycle),('rapid close/reopen keyboard',roundtrip),('Mac close opener focus',mac)]
     if motion=='no-preference':tests+=[('ancestor fading; mouse',pointer),('ancestor fading; keyboard',key)]
     for case,fn in tests:
      def doit():
       setup(page,width,motion);return fn(page)
      run(page,case,doit)
      rows[-1].update(engine=engine,version=browser.version,width=width,motion=motion)
     ctx.close()
Path(output).write_text(json.dumps({'mode':mode,'url':url,'total':len(rows),'passed':sum(x['pass'] for x in rows),'records':rows},ensure_ascii=False,indent=2))
print(output,sum(x['pass'] for x in rows),len(rows))

from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib,os,sys,json,time
f=Path(__file__).resolve().parent/'AI-Control-Window-v2.html'
kind=sys.argv[1]; binary=sys.argv[2]
with sync_playwright() as q:
 b=getattr(q,kind).launch(executable_path=binary)
 print('INPUT',hashlib.sha256(f.read_bytes()).hexdigest(),kind,b.version,flush=True)
 for width in (320,390,1280):
  c=b.new_context(viewport={'width':width,'height':850},has_touch=width<500)
  p=c.new_page(); p.set_default_timeout(3500); bad=[]; calls=[]
  p.on('pageerror',lambda e:bad.append(str(e)));p.on('request',lambda r:calls.append(r.url) if r.url.startswith(('https:','http:')) else None);p.goto(f.as_uri())
  assert not p.locator('#preview-fallback').is_visible(),bad
  assert p.locator('#acw-live').is_visible()
  assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
  pick=p.locator('#lens-preset');assert pick.locator('option').count()==12
  pick.select_option('uniform');p.locator('#lens-key').click()
  surface=p.locator('#host-root [data-acw-surface]')
  source=surface.locator('[data-ruler]');source.scroll_into_view_if_needed();r=source.bounding_box()
  p.mouse.move(r['x']+6,r['y']+2)
  p.locator('[data-acw-region=uniform]').wait_for(state='attached')
  target=p.locator('[data-acw-region=uniform] [data-ruler]')
  assert abs(target.bounding_box()['width']/source.bounding_box()['width']-2)<.015
  before=surface.locator('[data-acw-live=note]').inner_text()
  p.locator('[data-acw-host-action=mutate]').click()
  assert surface.locator('[data-acw-live=note]').inner_text()!=before
  p.wait_for_function("(expected)=>document.querySelector('[data-acw-region=uniform] .sample-lead')?.textContent===expected",arg=surface.locator('[data-acw-live=note]').inner_text())
  pick.select_option('compress')
  assert float(p.locator('[data-acw-region=outer]').get_attribute('data-zoom'))<2
  assert float(p.locator('[data-acw-region=center]').get_attribute('data-zoom'))==2
  pick.select_option('band');assert p.locator('[data-setting=shape]').input_value()=='band'
  p.locator('[data-mode=help]').click();p.locator('[data-acw-scene=settings]').click()
  surface.locator('[data-acw-id=settings-delete]').scroll_into_view_if_needed()
  drag=surface.locator('[data-acw-id=settings-delete]').bounding_box()
  (p.touchscreen.tap if width<500 else p.mouse.click)(drag['x']+drag['width']/2,drag['y']+drag['height']/2)
  assert surface.locator('[data-acw-counter=delete]').inner_text()=='0'
  p.locator('#fact-inspector select[aria-label="スカウター対象"]').select_option('settings-delete')
  assert '登録対象' in p.locator('#fact-inspector').inner_text()
  p.locator('[data-mode=off]').click();surface.locator('[data-acw-id=settings-delete]').click()
  assert surface.locator('[data-acw-counter=delete]').inner_text()=='1'
  p.locator('#pop-assist').click()
  act=lambda x:p.locator('[data-act='+x+']').click()
  phase=lambda:p.locator('#action-status').get_attribute('data-phase')
  count=lambda:p.locator('[data-run-count]').inner_text()
  fault=lambda x:(p.locator('[data-fault]').select_option(x),p.locator('#fault-apply').click())
  p.locator('#action-panel details').evaluate('(d)=>d.open=true')
  for i,k in enumerate(('replace','input','state','lost','disabled','mismatch','forged','none')):
   p.locator('#fault-reset').click()
   p.locator('[data-intent]').select_option('delete')
   act('propose');assert phase()=='proposed'
   act('preview');assert phase()=='waiting'
   act('approve');assert phase()=='approved'
   fault(k);old=count();act('execute')
   if i<5: assert phase()=='stopped' and count()==old,(k,phase(),count())
   elif i==5: assert phase()=='unverified' and int(count())==int(old)+1
   else: assert phase()=='success' and int(count())==int(old)+1
   assert p.locator('[data-act=execute]').is_disabled()
  p.locator('#fault-reset').click();act('propose');act('preview');act('approve');act('cancel');assert phase()=='cancelled'
  p.locator('#fault-reset').click();act('propose');act('preview');act('approve');p.locator('[data-mode=help]').click();old=count();act('execute');assert phase()=='stopped' and count()==old
  p.locator('#pop-assist').click()
  win=p.locator('[data-window=assist]');win.locator('[data-win=float]').click();assert win.get_attribute('data-window-mode')=='float'
  p.keyboard.press('Escape');assert win.get_attribute('data-window-mode')=='dock' and p.locator('body').get_attribute('data-view')=='off'
  p.locator('#open-lens').click();p.locator('[data-window=lens] details').evaluate('(d)=>d.open=true');p.locator('#pref-json').click();x=json.loads(p.locator('#prefs').input_value());x['lens']['zoom']=100;p.locator('#prefs').fill(json.dumps(x));p.locator('#pref-import').click();assert '拒否' in p.locator('#pref-status').inner_text()
  assert not bad and not calls,(bad,calls)
  print('PASS viewport',width,'live ruler, mutation, negative distortion, safe help, 8 faults, cancel, idle, floating restore, invalid config, no network',flush=True)
  c.close()
 # explicitly program-blocked preview: real never can run here
 c=b.new_context(java_script_enabled=False,viewport={'width':390,'height':820});p=c.new_page();p.goto(f.as_uri());assert p.locator('#preview-fallback').is_visible() and not p.locator('#acw-live').is_visible();print('PASS static fallback')
 b.close()

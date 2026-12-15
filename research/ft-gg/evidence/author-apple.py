import json
from pathlib import Path
from playwright.sync_api import sync_playwright
b=Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
url='http://127.0.0.1:18769/Loading-museum/'
ps='#apple-early-era-room-panel'; ts='#apple-early-era-room-toggle'
ls='#apple-early-era-room-panel .appleTourLinks a[href$="-details"]'
rows=[]
with sync_playwright() as p:
 for engine,exe in [('chromium',b/'chromium'),('webkit',b/'webkit-2336/pw_run.sh')]:
  with getattr(p,engine).launch(executable_path=str(exe)) as br:
   for motion in ['no-preference','reduce']:
    pg=br.new_page(viewport={'width':390,'height':900},reduced_motion=motion)
    pg.goto(url,wait_until='load');pg.wait_for_timeout(320)
    # Force an otherwise transparent outer ancestor (panel may itself already be opaque).
    pg.add_style_tag(content='.roomCardAppleEarly{opacity:0!important}')
    pg.locator(ts).press('Enter')
    pg.wait_for_function("s=>document.querySelector(s).dataset.open==='true'",arg=ps)
    pg.wait_for_timeout(260)
    l=pg.locator(ls); href=l.get_attribute('href')
    pg.eval_on_selector(ls,'e=>e.scrollIntoView({block:"center",behavior:"instant"})')
    rect=l.bounding_box()
    pg.mouse.click(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
    pg.eval_on_selector(ls,'e=>e.focus({preventScroll:true})')
    nofocus=pg.evaluate("!document.activeElement.closest('#apple-early-era-room-panel')")
    early=pg.eval_on_selector(ps,"e=>({inert:e.inert,aria:e.getAttribute('aria-hidden'),ownOpacity:getComputedStyle(e).opacity,outerOpacity:getComputedStyle(e.closest('.roomCardAppleEarly')).opacity})")
    open_before=pg.eval_on_selector(href,'e=>e.open')
    pg.locator(ts).press('Enter')
    pg.evaluate("document.querySelector('.roomCardAppleEarly').style.opacity='1'")
    pg.add_style_tag(content='.roomCardAppleEarly{opacity:1!important}')
    pg.locator(ts).press('Enter')
    pg.wait_for_function("s=>document.querySelector(s).dataset.inputReady==='true'",arg=ps)
    l.click()
    settled=pg.eval_on_selector(href,'e=>e.open && location.hash==="#"+e.id')
    row={'engine':engine,'version':br.version,'motion':motion,'transparent_ancestor':early,'early_could_focus':not nofocus,'early_opened':open_before,'normal_opened':settled,'pass':early['inert'] and early['aria']=='true' and early['ownOpacity']=='1' and early['outerOpacity']=='0' and nofocus and not open_before and settled}
    rows.append(row);pg.close()
result={'route':url,'count':len(rows),'passed':sum(x['pass'] for x in rows),'rows':rows}
Path('author-apple.json').write_text(json.dumps(result,ensure_ascii=False,indent=2));print(result)

from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import json,platform
HERE=Path(__file__).resolve().parent
BASE=Path('/workspace/scratch/e622c1e9421e/yama-work/run-browser')
p=HERE/'fixture.html'
p.write_text('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">'+(HERE/'history.html').read_text()+'<script src="history.js"></script><script>setupHistory()</script>')
with sync_playwright() as pw:
 for name,b,bin_,args in [('Chromium',pw.chromium,BASE/'chromium',['--no-sandbox']),('WPE',pw.webkit,BASE/'webkit-2336'/'pw_run.sh',[])]:
  bw=b.launch(executable_path=str(bin_),args=args)
  for width in (390,1280):
   page=bw.new_page(viewport={'width':width,'height':880},has_touch=width==390,reduced_motion='reduce' if width==390 else 'no-preference')
   page.goto(p.as_uri()); q=page.locator;checks=0
   def eq(locator,s):
    expect(q(locator)).to_contain_text(s)
   def pointer(s):
    q(s).scroll_into_view_if_needed()
    r=q(s).bounding_box();return r['x']+r['width']/2,r['y']+r['height']/2
   def move(s): page.mouse.move(*pointer(s),steps=4)
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth");checks+=1
   if width==390:
    q('#spring-carry').tap()
    q('[data-spring-folder=reference]').tap(); q('[data-spring-folder=images]').tap()
    eq('#spring-live','配置先を確定していません')
    eq('#spring-status','まだ移動していません')
    q('#spring-commit').tap();eq('#spring-status','資料庫 › 参考資料 › 図版');checks+=1
   else:
    move('#spring-carry');page.mouse.down();move('[data-spring-folder=studio]')
    eq('#spring-status','待機中')
    eq('#spring-status','「制作室」が開きました')
    move('[data-spring-folder=drafts]')
    eq('#spring-status','「草稿」が開きました')
    move('#spring-commit');page.mouse.up()
    eq('#spring-status','資料庫 › 制作室 › 草稿');checks+=1
   q('#spring-reset').click()
   q('#spring-carry').focus();page.keyboard.press('Enter');page.keyboard.press('Enter')
   eq('#spring-status','「制作室」が開きました');page.keyboard.press('Escape')
   eq('#spring-status','移動はありません');expect(q('#spring-carry')).to_be_focused();checks+=1
   q('#spring-mode').select_option('click');expect(q('#spring-delay')).to_be_disabled()
   q('#spring-carry').click();q('[data-spring-folder=studio]').hover();page.wait_for_timeout(750)
   eq('#spring-status','保持中')
   q('[data-spring-folder=studio]').click();eq('#spring-status','まだ移動していません')
   q('#spring-commit').click();eq('#spring-status','資料庫 › 制作室');checks+=1
   q('#spring-reset').click();q('#spring-mode').select_option('timed');q('#spring-motion').uncheck()
   move('#spring-carry');page.mouse.down();move('[data-spring-folder=studio]')
   eq('#spring-status','待機中')
   assert q('[data-spring-folder=studio]').evaluate("b=>getComputedStyle(b,'::after').animationName")=='none'
   page.keyboard.press('Escape');page.mouse.up();page.wait_for_timeout(750)
   eq('#spring-status','移動はありません');eq('#spring-path','資料庫');checks+=1
   print(json.dumps({'engine':name,'version':bw.version,'width':width,'pass':checks,'device':'emulated/desktop-browser'},ensure_ascii=False), flush=True);page.close()
  bw.close()

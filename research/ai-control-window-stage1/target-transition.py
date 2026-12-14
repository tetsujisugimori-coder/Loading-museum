"""Independent DS-0002 regression: structural replacement between press and release."""
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 engine,binary,html=sys.argv[1:4]
 b=getattr(p,engine).launch(executable_path=binary)
 for width in (320,1280):
  page=b.new_page(viewport={'width':width,'height':900})
  page.goto(Path(html).resolve().as_uri())
  page.locator('[data-acw-mode="help"]').click()
  page.locator('[data-acw-scene="settings"]').click()
  target=page.locator('#acw-host [data-acw-id="settings-save"]')
  target.scroll_into_view_if_needed()
  box=target.bounding_box()
  page.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
  page.mouse.down()
  target.evaluate('node=>node.replaceWith(node.cloneNode(true))')
  page.mouse.up()
  phase=page.locator('body').get_attribute('data-scout-phase')
  count=page.locator('#acw-host [data-acw-counter=save]').inner_text()
  assert phase=='unknown' and count=='0',(engine,width,phase,count)
  page.locator('[data-acw-mode="off"]').click()
  target.click()
  assert page.locator('#acw-host [data-acw-counter=save]').inner_text()=='1'
  page.close()
  print(engine,b.version,width,'same-ID replacement -> unknown/0; later explicit action -> 1')
 b.close()

#!/usr/bin/env python3
from pathlib import Path
import json,os,statistics
from playwright.sync_api import sync_playwright
page=Path(__file__).resolve().parent/'AI-Control-Window.html'
e=os.getenv('ACW_ENGINE','chromium')
with sync_playwright() as p:
 b=getattr(p,e).launch(**({'executable_path':os.environ['ACW_BROWSER']} if 'ACW_BROWSER' in os.environ else {}))
 c=b.new_context(viewport=dict(width=390,height=844),reduced_motion='reduce')
 t=c.new_page(); t.set_default_timeout(4000); errs=[]; net=[]; t.on('pageerror',lambda x:errs.append(str(x)));t.on('request',lambda x:net.append(x.url) if x.url.startswith(('http:','https:')) else None);t.goto(page.as_uri())
 surface=t.locator('#acw-host [data-acw-surface]'); move=t.locator('#acw-lens-focus'); sc=t.locator('[data-acw-mode=scout]')
 t.locator('button[data-optics=B]').click();move.click();t.wait_for_timeout(80)
 shell=t.locator('[data-acw-lens]'); assert shell.is_visible()
 before=shell.bounding_box();t.keyboard.press('ArrowRight');t.wait_for_timeout(80);assert shell.bounding_box()['x']>before['x']
 t.keyboard.press('Space');t.wait_for_timeout(80);a=shell.bounding_box();t.keyboard.press('ArrowRight');t.wait_for_timeout(80);assert shell.bounding_box()['x']==a['x']
 t.set_viewport_size(dict(width=844,height=390));surface.scroll_into_view_if_needed();t.wait_for_timeout(60);box=shell.bounding_box();assert box and box['x']>=0 and box['y']>=0 and box['x']+box['width']<=844.1 and box['y']+box['height']<=390.1
 t.keyboard.press('Escape');assert t.locator('body').get_attribute('data-mode')=='off';assert t.evaluate('document.activeElement.dataset.acwMode')=='off'
 t.locator('[data-acw-mode=lens]').click();t.evaluate("document.querySelector('#acw-host [data-acw-surface]').append(document.createElement('canvas'))")
 t.locator('[data-acw-lens="unsupported"]').wait_for(state='attached');assert not shell.is_visible() and shell.locator('[data-acw-region]').count()==0
 t.evaluate("document.querySelector('#acw-host canvas').remove()")
 surface.scroll_into_view_if_needed(); rr=surface.bounding_box(); t.mouse.move(rr["x"]+rr["width"]*.35,max(rr["y"],0)+35)
 t.locator('[data-acw-lens="ready"]').wait_for(state='attached')
 t.locator('#acw-settings-toggle').click(); t.locator('#acw-copy').click();assert '"version":1' in t.locator('#acw-json').input_value()
 t.locator('#acw-json').fill('{"version":1,"config":{"zoom":999999}}');t.locator('#acw-import').click();assert '拒否' in t.locator('#acw-storage').inner_text();assert float(t.locator('[data-pref=zoom]').input_value())==2
 t.locator('[data-pref=size]').fill('340'); t.locator('#acw-save').click()
 saved=t.locator('#acw-storage').inner_text()
 t.locator('#acw-reset').click();t.locator('#acw-load').click()
 if '照合' in saved: assert t.locator('[data-pref=size]').input_value()=='340'
 else: assert '保存' in saved and '確認できません' in saved
 assert t.locator('body').get_attribute('data-quiet')=='true'
 t.locator('#acw-settings-toggle').click();sc.click()
 t.get_by_label('登録対象').select_option('note-body')
 t.evaluate("let item=document.querySelector('#acw-host [data-acw-id=note-body]');item.after(item.cloneNode(true))")
 t.wait_for_timeout(100);assert t.locator('body').get_attribute('data-scout-phase')=='removed'
 assert t.get_by_label('登録対象').locator('option[value=note-body]').count()==0
 t.locator('#acw-dock-toggle').click();assert t.locator('body').get_attribute('data-mode')=='off';assert not surface.evaluate('x=>x.inert')
 t.locator('#acw-dock-toggle').click();assert t.locator('#acw-dock').is_visible()
 assert not errs and not net,(errs,net)
 print('PASS extended 17 checks:',e,b.version,'file storage readback=' + str('照合' in saved),'requests=0')
 b.close()

"""Independent ACW interaction review. Runs on the delivered file:// artifact only."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, hashlib, json, sys, traceback
from datetime import datetime, timezone

parser=argparse.ArgumentParser()
parser.add_argument('file')
parser.add_argument('--engine',choices=['chromium','webkit'],required=True)
parser.add_argument('--binary',required=True)
parser.add_argument('--cases',default='')
args=parser.parse_args()
path=Path(args.file).resolve()
raw=path.read_bytes()
print('REVIEW_INPUT',path.name,len(raw),hashlib.sha256(raw).hexdigest(),datetime.now(timezone.utc).isoformat(),flush=True)
suite=[]
def case(f): suite.append(f); return f

def mode(page,name):
    page.locator(f'[data-acw-mode="{name}"]').click()
def primary(page):
    return page.locator('[data-acw-surface]').filter(visible=True).first
def counter(page,k):
    i=page.locator('[data-acw-counter="'+k+'"]').filter(visible=True).first
    return i.inner_text().strip()
def select_settings(page):
    page.locator('[data-acw-scene="settings"]').filter(visible=True).first.click()
def target(page, kind):
    q=primary(page).locator('[data-acw-id]').filter(visible=True)
    for item in q.all():
        if kind in item.get_attribute('data-acw-id').lower():
            return item
    raise AssertionError('missing target '+kind)
def center(locator):
    a=locator.bounding_box(); assert a and a['width']>0 and a['height']>0
    return a['x']+a['width']/2, a['y']+a['height']/2

@case
def page_fit(page,_width):
    assert page.locator('[data-acw-mode]').count()>=4
    assert primary(page).is_visible()
    assert page.evaluate("document.scrollingElement.scrollWidth - window.innerWidth")<=1

@case
def protected_mouse_help(page,_width):
    select_settings(page)
    obj=target(page,'save')
    u=counter(page,'save')
    obj.scroll_into_view_if_needed()
    mode(page,'help')
    obj.scroll_into_view_if_needed()
    page.wait_for_timeout(50)
    page.mouse.click(*center(obj))
    assert '保存' in page.locator('.acw-scout-status').inner_text()
    assert counter(page,'save')==u
    assert obj.is_visible()
    mode(page,'off')
    obj.click()
    assert counter(page,'save')!=u, 'positive control did not reach host'

@case
def protected_keyboard_scout(page,_width):
    select_settings(page)
    obj=target(page,'delete')
    u=counter(page,'delete')
    mode(page,'scout')
    # A focus attempt is intentionally followed by ordinary keyboard gestures.
    obj.focus()
    page.keyboard.press('Enter')
    page.keyboard.press('Space')
    assert counter(page,'delete')==u and obj.is_visible()
    mode(page,'off')
    obj.focus()
    page.keyboard.press('Enter')
    assert counter(page,'delete')!=u, 'positive control did not reach host'

@case
def protected_touch_help(page,_width):
    select_settings(page)
    obj=target(page,'save')
    u=counter(page,'save')
    mode(page,'help')
    obj.scroll_into_view_if_needed()
    page.wait_for_timeout(50)
    page.touchscreen.tap(*center(obj))
    assert '保存' in page.locator('.acw-scout-status').inner_text()
    assert counter(page,'save')==u
    mode(page,'off')
    obj.scroll_into_view_if_needed()
    page.touchscreen.tap(*center(obj))
    assert counter(page,'save')!=u, 'touch positive control did not reach host'

@case
def real_lens_geometry_and_live_content(page,_width):
    mode(page,'lens')
    src=primary(page)
    src.scroll_into_view_if_needed()
    src.focus()
    page.keyboard.press('ArrowRight')
    marker=src.locator('[data-acw-live="note"]')
    assert marker.is_visible()
    box=page.locator('[data-acw-lens="ready"]')
    box.wait_for(state='visible')
    region=box.locator('[data-acw-region="uniform"],[data-acw-region="center"]').first
    mirror=region.locator('.sample-lead')
    assert mirror.text_content()==marker.text_content()
    assert region.evaluate("(node) => !!node.closest('[inert][aria-hidden=true]')")
    assert float(region.get_attribute('data-zoom'))>1
    scale=region.evaluate("(node) => new DOMMatrix(getComputedStyle(node.firstElementChild).transform).a")
    assert abs(scale-float(region.get_attribute('data-zoom')))<0.01
    if box.locator('[data-acw-region="outer"]').count():
        edge=float(box.locator('[data-acw-region="outer"]').get_attribute('data-zoom'))
        assert abs(scale-edge)>0.001
    bounds=box.bounding_box()
    assert bounds['x']>=-1 and bounds['x']+bounds['width']<=_width+1
    page.locator('[data-acw-host-action="mutate"]').filter(visible=True).first.click()
    expected=marker.text_content()
    page.wait_for_function("(expected)=>Array.from(document.querySelectorAll('[data-acw-lens=ready] .sample-lead')).some(x=>x.textContent===expected)",arg=expected)
    assert region.locator('.sample-lead').text_content()==expected
    mode(page,'off')
    assert not box.is_visible()

@case
def scout_mock_failure_and_cancel(page,_width):
    select_settings(page)
    mode(page,'scout')
    pick=page.get_by_label('登録対象',exact=True)
    pick.select_option('settings-save')
    status=page.locator('.acw-scout-status')
    assert '捕捉' in status.inner_text()
    scenario=page.get_by_label('模擬分析条件',exact=True)
    start=page.get_by_role('button',name='模擬分析を開始',exact=True)
    scenario.select_option('fail')
    start.click()
    page.wait_for_function("document.querySelector('.acw-scout-status')?.textContent.includes('失敗')")
    scenario.select_option('timeout')
    start.click()
    page.keyboard.press('Escape')
    page.wait_for_function("document.querySelector('.acw-scout-status')?.textContent.includes('取消')")
    page.wait_for_timeout(1100)
    assert '取消' in status.inner_text()
    assert '完了' not in status.inner_text()

@case
def preset_is_repeatable_and_keeps_host_state(page,_width):
    mode(page,'lens')
    page.locator('[data-optics="B"]').click()
    assert page.locator('[data-pref="distortion"]').input_value()=='0'
    assert page.locator('[data-pref="size"]').input_value()+' px'==page.locator('[data-read="size"]').inner_text(), ('slider',page.locator('[data-pref="size"]').input_value(),'reported',page.locator('[data-read="size"]').inner_text())
    ref=page.locator('[data-acw-region="uniform"]')
    ref.wait_for(state='attached')
    assert page.locator('[data-acw-region="center"],[data-acw-region="outer"]').count()==0
    page.locator('[data-optics="C"]').click()
    assert int(page.locator('[data-pref="distortion"]').input_value())>0
    page.locator('[data-acw-region="center"]').wait_for(state='attached')
    assert page.locator('[data-acw-region="center"],[data-acw-region="outer"]').count()==2
    mode(page,'off')
    assert (not page.locator('[data-acw-lens="ready"]').count())

@case
def independent_host_switch_restores_native_action(page,_width):
    select_settings(page)
    mode(page,'scout')
    page.locator('#acw-host-kind').select_option('workbench')
    mode(page,'help')
    t=target(page,'save')
    t.scroll_into_view_if_needed()
    p=counter(page,'save')
    page.wait_for_timeout(50)
    page.mouse.click(*center(t))
    assert '観測を記録' in page.locator('.acw-scout-status').inner_text()
    assert counter(page,'save')==p
    mode(page,'off')
    t.click()
    assert counter(page,'save')!=p
    assert t.get_attribute('data-acw-id')=='work-save'

@case
def escaping_during_pointer_press_does_not_trigger_host(page,_width):
    select_settings(page)
    mode(page,'help')
    t=target(page,'save')
    t.scroll_into_view_if_needed()
    p=counter(page,'save')
    page.mouse.move(*center(t))
    page.mouse.down()
    page.keyboard.press('Escape')
    page.mouse.up()
    assert counter(page,'save')==p
    mode(page,'off')
    t.click()
    assert counter(page,'save')!=p

@case
def user_settings_save_roundtrip(page,_width):
    page.locator('#acw-settings-toggle').click()
    theme=page.locator('[data-pref="theme"]')
    theme.select_option('type')
    page.locator('#acw-save').click()
    saved=page.locator('#acw-storage').text_content()
    assert '保存' in saved
    theme.select_option('plain')
    assert theme.input_value()=='plain'
    page.locator('#acw-load').click()
    assert theme.input_value()=='type', page.locator('#acw-storage').text_content()
    page.locator('#acw-json-wrap summary').click()
    page.locator('#acw-json').fill('not JSON')
    page.locator('#acw-import').click()
    assert theme.input_value()=='type', 'bad input disturbed existing state'

@case
def narrow_resize_and_keyboard_exit(page,_width):
    mode(page,'lens')
    page.locator('#acw-lens-focus').click()
    page.keyboard.press('ArrowRight')
    page.keyboard.press('ArrowDown')
    page.locator('[data-acw-lens="ready"]').wait_for(state='visible')
    page.set_viewport_size({'width':390 if _width==320 else 350,'height':690})
    page.keyboard.press('ArrowDown')
    lens=page.locator('[data-acw-lens="ready"]')
    page.wait_for_timeout(45)
    if lens.is_visible():
        r=lens.bounding_box()
        assert r['x'] >= -1 and r['x']+r['width'] <= page.viewport_size['width']+1, (r,page.viewport_size)
    page.keyboard.press('Escape')
    lens.wait_for(state='hidden')
    assert not page.evaluate('!!document.fullscreenElement') and page.evaluate('history.length')<=2, page.evaluate('history.length')

@case
def extreme_size_reports_and_roundtrips(page,_width):
    mode(page,'lens')
    inp=page.locator('[data-pref="size"]')
    inp.focus()
    page.keyboard.press('End')
    highest=int(inp.input_value())
    assert 100 <= highest <= 400
    assert page.locator('[data-read="size"]').inner_text()==str(highest)+' px'
    btn=page.locator('#acw-lens-focus')
    btn.click()
    obj=page.locator('[data-acw-lens="ready"]')
    obj.wait_for(state='visible')
    w=obj.bounding_box()['width']
    expected=min(highest,_width-12)
    assert abs(w-expected)<0.51, f'displayed {highest}, actual {w}'
    page.locator('#acw-settings-toggle').click()
    page.locator('#acw-save').click()
    inp.focus()
    page.keyboard.press('Home')
    page.locator('#acw-load').click()
    assert int(inp.input_value())==highest,page.locator('#acw-storage').inner_text()

def main():
    errors=0
    with sync_playwright() as pw:
        b=getattr(pw,args.engine).launch(executable_path=args.binary)
        print('REVIEW_BROWSER',args.engine,b.version,flush=True)
        try:
            for width in (320,1280):
                for f in suite:
                    if args.cases and f.__name__ not in args.cases.split(','): continue
                    context=b.new_context(viewport={'width':width,'height':880},has_touch=True,reduced_motion='reduce')
                    p=context.new_page(); p.set_default_timeout(2500)
                    script_errors=[]; external=[]
                    p.on('pageerror',lambda error:script_errors.append(str(error)))
                    p.route('http*://**/*',lambda route:(external.append(route.request.url),route.abort()))
                    try:
                        p.goto(path.as_uri())
                        f(p,width)
                        assert not script_errors,script_errors
                        assert not external,external
                    except Exception as exc:
                        errors+=1
                        print('FAIL',width,f.__name__,type(exc).__name__,str(exc).replace('\n',' | '),flush=True)
                    else:
                        print('PASS',width,f.__name__,flush=True)
                    finally: context.close()
        finally: b.close()
    return errors
if __name__=='__main__': sys.exit(bool(main()))

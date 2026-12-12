import argparse, json
from pathlib import Path
from playwright.sync_api import sync_playwright
p = argparse.ArgumentParser()
p.add_argument('--chromium', required=True)
p.add_argument('--webkit')
p.add_argument('--output', default=Path(__file__).parent, type=Path)
args = p.parse_args()
url = Path(__file__).with_name('selection-ui-lab.html').resolve().as_uri()
rows=[]
def inspect(page, width, engine):
    def check(label, condition):
        rows.append({'engine':engine, 'width':width, 'test':label,'pass':bool(condition)})
        assert condition, rows[-1]
    def state():
        return page.evaluate("""() => {
          const f = document.getElementById('samples');
          return [...new FormData(f).entries()];
        }""")
    def require_current(expected):
        actual = state()
        assert actual == expected, (actual, expected)
    page.goto(url)
    check('no horizontal overflow', page.evaluate('document.documentElement.scrollWidth === innerWidth'))
    check('native one and many by default', state()==[['pickup','desk']])
    page.locator('#samples .choice').get_by_text('チケットを確認',exact=True).click()
    page.locator('#samples .choice').get_by_text('来館時間を決める',exact=True).click()
    page.locator('input[value=locker]').focus()
    page.keyboard.press('Space')
    chosen=[['prep','ticket'],['prep','visit'],['pickup','locker']]
    check('checkbox multiple and radio keyboard selection', state()==chosen)
    check('partial indication from actual children', page.locator('#all').evaluate('e => !e.checked && e.indeterminate') and page.locator('#bulk-state').inner_text()=='一部選択')
    page.locator('.style-field').get_by_text('発展型',exact=True).click()
    page.locator('.style-field').get_by_text('実験型',exact=True).click()
    check('styling neutral, values preserved and named inputs remain', state()==chosen and page.locator('#lab').get_attribute('data-look')=='experiment' and page.locator('input[name=pickup][type=radio]').count()==3)
    check('glyph shapes actually differ', page.locator('#samples .choice').get_by_text('チケットを確認',exact=True).locator('..').locator('.mark').evaluate("e => getComputedStyle(e).borderRadius")=='50%' and page.locator('input[value=desk] + .mark').evaluate("e => getComputedStyle(e).borderRadius")=='4px')
    page.locator('input[value=locker]').focus()
    page.keyboard.press('ArrowRight')
    check('native radio ArrowRight remains exclusive', state()==[['prep','ticket'],['prep','visit'],['pickup','post']])
    page.get_by_text('すべての準備',exact=True).click()
    check('mixed to full; auxiliary control is not sent', state()==[['prep','ticket'],['prep','map'],['prep','visit'],['pickup','post']] and page.locator('#all').evaluate('e => e.checked && !e.indeterminate'))
    page.get_by_text('すべての準備',exact=True).click()
    check('full to empty keeps separate radio', state()==[['pickup','post']] and page.locator('#all').evaluate('e => !e.checked && !e.indeterminate'))
    page.emulate_media(reduced_motion='reduce')
    page.get_by_text('切替に短い動き',exact=True).click()
    check('OS motion reduction wins', page.locator('input[value=desk] + .mark').evaluate('e => getComputedStyle(e).transitionDuration')=='0s')
    page.get_by_role('button',name='選択を初期化').click()
    check('reset selection but not styling mode', state()==[['pickup','desk']] and page.locator('#lab').get_attribute('data-look')=='experiment')
    page.locator('#range-start').select_option('2')
    page.locator('#range-end').select_option('1')
    page.get_by_role('button',name='範囲を選択').click()
    check('reversed inclusive range is selected', state()==[['prep','map'],['prep','visit'],['pickup','desk']])
    page.get_by_role('button',name='受取方法の選択を解除').click()
    check('single selection can be cleared without changing multiple selections', state()==[['prep','map'],['prep','visit']] and page.locator('#single-summary').inner_text()=='受取：未選択')
    page.get_by_role('button',name='準備をすべて解除').click()
    check('clear multiple does not restore cleared radio', state()==[] and page.locator('#bulk-state').inner_text()=='未選択')
    page.get_by_role('button',name='選択を初期化').click()
    # Fault control: capture known-good FormData from genuine controls, then intentionally
    # break one name in the test DOM. The invariant must reject the fault.
    page.locator('#samples .choice').get_by_text('チケットを確認',exact=True).click()
    page.locator('#samples .choice').get_by_text('来館時間を決める',exact=True).click()
    good=[['prep','ticket'],['prep','visit'],['pickup','desk']]
    require_current(good)
    page.locator('input[value=visit]').evaluate("e => e.name='wrong-name'")
    rejected=False
    try: require_current(good)
    except AssertionError: rejected=True
    page.locator('input[value=visit]').evaluate("e => e.name='prep'")
    check('fault control rejects broken field semantics', rejected and state()==good)
    if width < 500:
        page.locator('#samples .choice').get_by_text('ロッカーで受け取る',exact=True).tap()
        check('emulated touch tap targets label not hidden input', state()==[['prep','ticket'],['prep','visit'],['pickup','locker']])
    else:
        page.locator('#samples .choice').get_by_text('ロッカーで受け取る',exact=True).click()
    page.locator('details.live-compare summary').click()
    cards=page.locator('.compare-look')
    check('read-only three-way comparison matches fixed semantic selection',
          cards.count()==3 and all(cards.nth(i).locator('.mark').evaluate_all(
              "els => els.map(e => e.dataset.on)") == ['true','false','true','false','true','false']
              for i in range(3)) and cards.locator('input').count()==0)
    page.locator('#compare-rules').uncheck()
    check('rule visibility changes without changing form state',
          page.locator('.compare-look [data-rule]:visible').count()==0 and
          state()==[['prep','ticket'],['prep','visit'],['pickup','locker']])
    page.locator('#samples .choice').get_by_text('館内マップを保存',exact=True).click()
    check('revealed comparison live updates after new choice',
          cards.locator('.mark[data-on=true]').count()==12)
    if engine=='chromium':
        if width == 1280:
            page.emulate_media(forced_colors='active')
            check('forced colors show native glyph', page.locator('input[value=ticket]').evaluate('e => getComputedStyle(e).opacity')=='1' and not page.locator('input[value=ticket] + .mark').is_visible())
            page.emulate_media(forced_colors='none')
        page.screenshot(path=str(args.output / f'Selection-UI-Lab-{width}.png'), full_page=True)
    return len(rows)
with sync_playwright() as pw:
    for engine, exe in [('chromium',args.chromium),('webkit',args.webkit)]:
        if not exe: continue
        browser = getattr(pw,engine).launch(executable_path=exe)
        for w,h in [(1280,900),(390,844)]:
            c = browser.new_context(viewport={'width':w,'height':h},has_touch=w<500,locale='ja-JP')
            page=c.new_page()
            errs=[]
            page.on('pageerror', lambda e: errs.append(str(e)))
            page.route('http*://**/*',lambda route:route.abort())
            inspect(page,w,engine)
            assert not errs, errs
            c.close()
        browser.close()
(args.output/'selection-checks.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
print(json.dumps({'checks':len(rows),'pass':sum(x['pass'] for x in rows)},ensure_ascii=False))

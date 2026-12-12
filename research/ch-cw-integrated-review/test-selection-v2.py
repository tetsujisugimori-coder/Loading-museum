"""Browser checks for the Selection v2 standalone or integrated confirmation room."""

import argparse
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


def test_context(browser, url, width, touch, reduced_motion, result):
    context = browser.new_context(
        viewport={"width": width, "height": 900},
        has_touch=touch,
        reduced_motion="reduce" if reduced_motion else "no-preference",
    )
    context.set_default_timeout(2500)
    page = context.new_page()
    errors = []
    page.on("pageerror", error_handler := lambda error: errors.append(str(error)))

    def control(name):
        return page.locator(f"#selection [data-selection-control={name}]")

    def button(action):
        return page.locator(f"#selection [data-selection-action={action}]")

    def item(item_id):
        return page.locator(f"#selection [data-item-id={item_id}]")

    def assert_selection(expected, visible_expected=None):
        actual = page.evaluate("window.loadingMuseumSelection.snapshot().selectedIds.sort()")
        checked = page.locator("#selection [data-item-id]:checked").evaluate_all(
            "inputs => inputs.map(input => input.dataset.itemId).sort()"
        )
        assert actual == sorted(expected), (actual, expected)
        visible = expected if visible_expected is None else visible_expected
        assert checked == sorted(visible), (checked, visible)
        counter = page.locator("#selection [data-selection-count]").inner_text()
        assert f"選択 {len(expected)}件（表示中 {len(visible)}件、非表示 {len(expected) - len(visible)}件）" == counter, counter

    def run(name, check):
        row = {"width": width, "touch": touch, "reduced_motion": reduced_motion, "case": name}
        try:
            page.goto(url)
            page.locator("#selection[data-selection-ready]").wait_for()
            check()
        except Exception as error:
            row.update(status="FAIL", error=str(error))
        else:
            row["status"] = "PASS"
        result.append(row)

    def activate(locator):
        if touch:
            locator.tap()
        else:
            locator.click()

    def toggle():
        assert_selection([])
        activate(item("ex-mac"))
        activate(item("ev-ci"))
        assert_selection(["ex-mac", "ev-ci"])
        activate(item("ex-mac"))
        assert_selection(["ev-ci"])

    def hidden_and_applied():
        activate(item("ex-mac"))
        activate(item("ev-ci"))
        control("sort").select_option("descending")
        assert page.locator("#selection [data-item-id]").first.get_attribute("data-item-id") == "ts-touch"
        control("filter").select_option("evidence")
        assert_selection(["ex-mac", "ev-ci"], ["ev-ci"])
        activate(button("apply"))
        assert page.evaluate("window.loadingMuseumSelection.snapshot().actionIds") == ["ex-mac", "ev-ci"]
        assert "2件（ex-mac、ev-ci）" in page.locator("#selection [data-selection-applied]").inner_text()
        activate(button("invert-visible"))
        assert_selection(["ex-mac", "ev-local"], ["ev-local"])
        activate(button("undo"))
        assert_selection(["ex-mac", "ev-ci"], ["ev-ci"])
        activate(button("all-visible"))
        assert_selection(["ex-mac", "ev-ci", "ev-local"], ["ev-ci", "ev-local"])

    def explicit_range_and_all():
        control("sort").select_option("ascending")
        control("start").select_option("ex-mac")
        control("end").select_option("ex-alto")
        activate(button("range"))
        assert_selection(["ex-mac", "ex-alto", "ex-apple"])
        activate(button("all"))
        assert_selection(["ex-mac", "ex-alto", "ex-apple", "ev-local", "ev-ci", "ts-touch", "ts-cancel"])
        activate(button("clear"))
        assert_selection([])
        activate(button("undo"))
        assert_selection(["ex-mac", "ex-alto", "ex-apple", "ev-local", "ev-ci", "ts-touch", "ts-cancel"])

    def switch_single():
        activate(item("ex-mac"))
        activate(item("ev-ci"))
        control("mode").select_option("single")
        assert item("ev-ci").get_attribute("type") == "radio"
        assert_selection(["ev-ci"])
        assert button("all").is_disabled() and button("range").is_disabled()
        activate(button("undo"))
        assert item("ev-ci").get_attribute("type") == "checkbox"
        assert_selection(["ex-mac", "ev-ci"])

    def keyboard():
        first = item("ex-mac")
        first.focus()
        first.press("Space")
        assert_selection(["ex-mac"])
        item("ev-ci").press("Shift+Space")
        assert_selection(["ex-mac", "ts-cancel", "ev-ci"])
        control("mode").select_option("single")
        first.focus()
        first.press("ArrowRight")
        assert_selection(["ts-cancel"])

    def pointer_range():
        item("ex-mac").click()
        item("ev-ci").click(modifiers=["Shift"])
        assert_selection(["ex-mac", "ts-cancel", "ev-ci"])

    def accessible_layout():
        assert page.get_by_role("group", name="項目", exact=True).count() == 1
        assert page.get_by_role("checkbox", name="Macintoshのウィンドウ ex-mac", exact=True).count() == 1
        assert page.locator("#selection [data-item-id=ex-mac]").evaluate(
            "input => input.closest('label').getBoundingClientRect().height >= 44"
        )
        assert page.locator("#selection").evaluate(
            "root => root.scrollWidth <= root.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1"
        )
        assert page.evaluate("matchMedia('(prefers-reduced-motion: reduce)').matches") == reduced_motion
        assert not errors, errors

    for name, check in [
        ("toggle", toggle),
        ("identity-filter-sort-apply-invert", hidden_and_applied),
        ("reverse-range-all-clear-undo", explicit_range_and_all),
        ("change-mode-native-radio-and-undo", switch_single),
        ("accessible-layout", accessible_layout),
    ]:
        run(name, check)
    if not touch:
        run("keyboard-space-range-native-arrow", keyboard)
        run("shift-pointer-range", pointer_range)
    page.remove_listener("pageerror", error_handler)
    context.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--html", type=Path, default=Path(__file__).with_name("selection-v2.html"))
    parser.add_argument("--chromium")
    parser.add_argument("--webkit")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if not (args.chromium or args.webkit):
        parser.error("少なくとも一つのブラウザー実行ファイルを指定してください。")
    html = args.html.resolve()
    report = {
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "file": html.name,
        "sha256": hashlib.sha256(html.read_bytes()).hexdigest(),
        "physical_iphone": "NOT_TESTED",
        "screen_reader": "NOT_TESTED",
        "browsers": {},
    }
    with sync_playwright() as playwright:
        for engine, executable in (("chromium", args.chromium), ("webkit", args.webkit)):
            if not executable:
                continue
            browser_type = getattr(playwright, engine)
            options = {"executable_path": executable}
            if engine == "chromium":
                options["args"] = ["--no-sandbox"]
            browser = browser_type.launch(**options)
            rows = []
            report["browsers"][engine] = {
                "version": browser.version,
                "executable": executable,
                "tests": rows,
            }
            for width, touch in [(320, True), (375, True), (390, True), (768, False), (1280, False)]:
                for reduced_motion in (False, True):
                    test_context(browser, html.as_uri(), width, touch, reduced_motion, rows)
            browser.close()
    payload = json.dumps(report, ensure_ascii=False, indent=2)
    if args.output:
        args.output.write_text(payload + "\n", encoding="utf-8")
    else:
        print(payload)
    return any(row["status"] == "FAIL" for data in report["browsers"].values() for row in data["tests"])


if __name__ == "__main__":
    raise SystemExit(main())

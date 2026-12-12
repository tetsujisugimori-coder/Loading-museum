import argparse
import json
from pathlib import Path
from time import monotonic

from playwright.sync_api import sync_playwright


def run(page, url):
    results = []

    def confirm(name, condition):
        results.append({"check": name, "pass": bool(condition)})
        if not condition:
            raise AssertionError(name)

    page.goto(url)
    page.locator('[data-lm-room="progress"]').click()
    set_mode = lambda value: page.locator('[data-pg-setting="mode"]').select_option(value)
    set_visual = lambda value: page.locator('[data-pg-setting="visual"]').select_option(value)
    set_scenario = lambda value: page.locator('[data-pg-setting="scenario"]').select_option(value)
    click = lambda action: page.locator(f'[data-pg-action="{action}"]').click()
    snapshot = lambda: page.evaluate("window.loadingMuseumProgress.snapshot()")

    def observe(predicate):
        deadline = monotonic() + 10
        while monotonic() < deadline:
            if predicate(snapshot()):
                return
            page.wait_for_timeout(35)
        raise AssertionError(f"State did not reach the requested transition: {snapshot()}")

    def wait_phase(phase):
        observe(lambda state: state["phase"] == phase)

    set_mode("unknown")
    click("start")
    observe(lambda state: state["completed"] >= 2)
    confirm("unknown denominator stays null", snapshot()["total"] is None)
    confirm("unknown denominator hides percentage", page.locator("[data-progress-percent]").is_hidden())
    confirm("indeterminate bar has no value", page.locator("[data-pg-unknown-bar] progress").get_attribute("value") is None)
    click("pause")
    wait_phase("paused")
    count = snapshot()["completed"]
    page.wait_for_timeout(300)
    confirm("pause freezes completed count", snapshot()["completed"] == count)
    click("resume")
    observe(lambda state: state["completed"] > count)
    click("cancel")
    wait_phase("cancelled")
    count = snapshot()["completed"]
    page.wait_for_timeout(300)
    confirm("cancel discards queued work", snapshot()["completed"] == count)

    set_mode("known")
    set_scenario("verification-fail")
    click("start")
    wait_phase("verifying")
    confirm("100 percent is still checking", snapshot()["verification"] == "checking"
            and page.locator("[data-pg-percent-text]").inner_text() == "100%"
            and snapshot()["saved"] is False)
    wait_phase("mismatch")
    confirm("verification failure blocks result", page.locator("[data-pg-result]").inner_text() == "確定結果なし")
    set_scenario("normal")
    click("retry")
    wait_phase("success")
    confirm("retry succeeds independently of saving", snapshot()["verification"] == "passed"
            and snapshot()["saved"] is False)

    set_scenario("wait")
    set_visual("dots")
    click("start")
    wait_phase("waiting")
    confirm("long wait retains ten actual items", snapshot()["completed"] == 10)
    confirm("reduced-motion dots stay visible and still",
            page.locator("[data-pg-dots]").is_visible()
            and page.locator("[data-pg-dots] i").first.evaluate("x => getComputedStyle(x).animationName") == "none")
    page.locator('[data-lm-room="storage"]').click()
    wait_phase("cancelled")
    page.wait_for_timeout(300)
    confirm("navigation cancels queued result", snapshot()["completed"] == 10)
    return results


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("html", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--webkit", required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        output = {}
        for name in ("chromium", "webkit"):
            executable = getattr(args, name)
            browser = getattr(playwright, name).launch(executable_path=executable)
            try:
                page = browser.new_page(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
                output[name] = {"version": browser.version, "cases": run(page, args.html.resolve().as_uri())}
            finally:
                browser.close()
    args.output.write_text(json.dumps(output, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

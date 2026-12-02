"""Run against the repository preview server. BROWSER_BIN and PREVIEW_URL are optional."""

import os
import json
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.environ.get("PREVIEW_URL", "http://127.0.0.1:4173")
shots = Path(os.environ.get("REVIEW_SHOTS", "design/review/candle-01-experience"))
MUSCLE = "plan:trt:muscle-stimulation"


def walk(browser, width):
    errors = []
    ctx = browser.new_context(
        viewport={"width": width, "height": 812}, reduced_motion="reduce"
    )
    page = ctx.new_page()
    page.set_default_timeout(5500)
    page.on("pageerror", lambda ex: errors.append(str(ex)))
    # The isolated browser has no external services. Route only local preview requests.
    page.route(
        "**/*",
        lambda r: (
            r.continue_()
            if r.request.url.startswith(base + "/")
            else r.fulfill(status=200, body="")
        ),
    )
    # This regression covers a plan made before a treatment had a researched machine.
    historical = subprocess.check_output(["node", "--input-type=module", "-e",
        "import {beforeResearch} from './tests/fixtures/knowledge-before-research.mjs';"
        "import K from './public/launch-guide-knowledge.js';console.log(JSON.stringify(beforeResearch(K)))"], text=True)
    def old_knowledge(route):
        route.fulfill(content_type="text/javascript", body="window.MMGuideKnowledge="+historical+";")
    page.route("**/launch-guide-knowledge.js*",old_knowledge)
    page.goto(base + "/companion?sample=1")

    def v(cmd, id=None):
        locator = page.locator(
            '.mmv-page:last-child [data-v-action="'
            + cmd
            + '"]'
            + ('[data-v-id="' + id + '"]' if id else "")
        )
        return locator.first

    def sheet():
        return page.locator(".c-layer.is-open").last

    def state():
        return page.evaluate("MMCompanionHost.guide().money")

    def expected_no_overflow():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert (
            sheet().locator(".c-panel").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
            if sheet().count()
            else True
        )

    def settle():
        page.wait_for_timeout(220)

    def click_save():
        sheet().locator("[data-confirm-cost]").click()
        settle()

    def dismiss():
        page.keyboard.press("Escape")
        settle()

    def tab(name):
        page.locator('.c-nav [data-v="' + name + '"]').click()
        settle()

    tab("money")
    page.locator(".vm-invest").click()
    sheet().locator("[name=capital]").fill("5000")
    sheet().get_by_role("button", name="Preview investment").click()
    assert state()["capital"] is None
    click_save()
    assert state()["capital"] == 5000
    tab("today")
    page.locator(".cinema-cta").first.click()
    v("know").click()
    expect(page.get_by_label("Opening plan for Facials")).not_to_have_value("remove")
    if page.get_by_label("Opening plan for Body treatments").input_value()=="remove":
        page.get_by_label("Opening plan for Body treatments").select_option("considering")
    v("service", "body").click()
    page.get_by_label("Timing for Muscle stimulation").select_option("considering")
    v("first-product").click()
    page.get_by_text("Equipment and costs", exact=True).click()
    v("plan-cost", MUSCLE).click()
    sheet().locator("[name=model]").fill("Studio EMS")
    sheet().locator("[name=estimate]").fill("6000")
    sheet().get_by_role("button", name="Preview changes").click()
    expect(sheet()).to_contain_text("Estimates outside opening")
    assert state()["estimatedOutside"] == 0
    dismiss()
    assert state()["estimatedOutside"] == 0
    sheet().get_by_role("button", name="Preview opening with this").click()
    expect(sheet()).to_contain_text("-$1,000")
    expected_no_overflow()
    if width == 375:
        page.screenshot(path=str(shots / "phone-preview.jpg"), quality=72)
    click_save()
    assert (
        state()["estimated"] == 6000
        and state()["leftAfterEstimates"] == -1000
        and state()["left"] == 5000
    )
    # Supplier quote takes precedence; a past validity date reopens the cost gap.
    v("plan-cost", MUSCLE).click()
    sheet().locator("[name=quote]").fill("5500")
    sheet().locator("[name=until]").fill("2024-01-01")
    sheet().get_by_role("button", name="Preview changes").click()
    click_save()
    expect(page.locator(".mmv-page:last-child")).to_contain_text("expired")
    assert state()["quoted"] == 0 and any(x["id"] == MUSCLE for x in state()["unknown"])
    v("plan-cost", MUSCLE).click()
    sheet().locator("[name=until]").fill("2030-01-01")
    sheet().get_by_role("button", name="Preview changes").click()
    click_save()
    assert state()["quoted"] == 5500 and state()["estimated"] == 0
    while not v("complete").count():
        (v("review") if v("review").count() else v("pref-next")).click()
    page.get_by_text("Practice details",exact=True).click()
    page.locator("[data-v-field=practice]").fill("Willow Studio")
    page.locator("[data-v-field=practice]").press("Tab")
    expect(page.locator(".mmv-page").last.locator(".mmv-head")).to_contain_text("Willow Studio")
    if width == 375:
        page.locator(".mmv-page:last-child").evaluate("el=>el.scrollTop=0")
        settle()
        page.screenshot(path=str(shots / "phone-reveal.jpg"), quality=72)
    v("complete").click()
    expect(page.locator("[data-mmc-ceremony]")).to_be_visible()
    page.get_by_role("button", name="Save and exit", exact=True).click()
    settle()
    tab("money")
    expect(page.locator(".vm-card").first).to_contain_text("$5,500")
    expected_no_overflow()
    page.reload()
    tab("money")
    assert state()["quoted"] == 5500
    # Check the current browser plan after removing a service and adding it again.
    tab("today")
    page.evaluate("MMCompanionFlows.candle01(MMCompanionHost,'vision')")
    page.get_by_text("Practice details",exact=True).click()
    v("define").click()
    if page.get_by_label("Opening plan for Body treatments").input_value()=="remove":
        page.get_by_label("Opening plan for Body treatments").select_option("considering")
    v("service", "body").click()
    v("intent", "body|remove").click()
    page.locator("[data-mm-confirm=yes]").click()
    settle()
    page.get_by_label("Timing for Muscle stimulation").select_option("open")
    assert state()["quoted"] == 5500
    # Simulate the reviewed knowledge arriving through the same in-memory seam as the engine fixture.
    page.evaluate("""() => {
      const k=MMCompanionHost.knowledge;
      k.treatments.find(t=>t.id==='trt:muscle-stimulation').need='ems-device';
      k.needs.push({id:'ems-device',group:'devices',title:'EMS fixture',services:['body'],tier:'essential',cats:[],art:'machine',why:'Browser fixture'});
    }""")
    page.get_by_role("button", name="Save and exit", exact=True).click()
    settle()
    tab("money")
    page.locator("[data-act=plan-match]").click()
    sheet().locator("[data-match=ems-device]").click()
    assert page.evaluate("MMCompanionHost.guide().shop.reconcile.length") == 1
    click_save()
    assert page.evaluate("MMCompanionHost.guide().shop.reconcile.length") == 0
    assert state()["quoted"] == 5500
    assert not errors, errors
    ctx.close()
    print(
        f"PASS {width}px: budget, carry-forward, considering, estimate, cancel, opening preview, expired/current quote, reveal, ceremony, reopen, removal, reconciliation."
    )


if __name__ == "__main__":
    shots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("BROWSER_BIN"), args=["--no-sandbox"]
        )
        for width in [375, 1280]:
            walk(browser, width)
        browser.close()

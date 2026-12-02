"""Walk the $20,000 laser vision against PREVIEW_URL. Use isolated browser storage."""
import os
import re

from playwright.sync_api import expect, sync_playwright


def walk(browser, width, motion, model="Candela"):
    page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion=motion)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda msg: errors.append((msg.text, msg.location)) if msg.type == "error" else None)
    page.set_default_timeout(6000)
    # The static preview has no deployment metadata. Exercise the app with local font fallbacks.
    page.route("**/build.json", lambda route: route.fulfill(json={}))
    page.route(re.compile(r"^https://fonts\.googleapis\.com/"), lambda route: route.fulfill(content_type="text/css", body="/* offline */"))
    page.goto(os.environ.get("PREVIEW_URL", "http://127.0.0.1:4173") + "/companion?sample=1")
    flow = page.locator(".mmv-page").last
    sheet = page.locator(".c-layer.is-open").last

    def action(name, key=None):
        selector = f'[data-v-action="{name}"]'
        if key is not None:
            selector += f'[data-v-id="{key}"]'
        return flow.locator(selector).first

    def cost(key):
        return page.evaluate("key => MMCompanionHost.guide().money[key]", key)

    page.locator(".cinema-cta").first.click()
    action("know").click()
    status = page.get_by_label("Opening plan for Body treatments")
    expect(status).to_have_value("remove")
    status.select_option("considering")
    expect(status).to_have_value("considering")
    status.select_option("remove")
    page.locator("[data-mm-confirm=no]").click()
    expect(status).to_have_value("considering")
    status.select_option("remove")
    page.locator("[data-mm-confirm=yes]").click()
    expect(status).to_have_value("remove")
    action("service", "micro").click()
    action("intent", "micro|later").click()
    action("define").click()
    action("service", "skin").click()
    action("intent", "skin|open").click()
    action("define").click()
    action("personalize").click()
    flow.get_by_label("Filter by service", exact=True).select_option("skin")
    action("browse","skin").click()
    action("brand", "brand:circadia").click()
    action("brand-products", "brand:circadia").click()
    expect(flow.get_by_role("heading", name="Circadia",exact=True)).to_be_visible()
    offer = action("offer")
    offer.click()
    expect(offer).to_have_attribute("aria-pressed", "true")
    expect(flow.locator(".mmv-chosen summary")).to_contain_text("Circadia")
    offer.click()
    expect(offer).to_have_attribute("aria-pressed", "false")
    action("back-to-brands", "skin").first.click()
    flow.get_by_label("Brand details for Circadia").click()
    brand = flow.locator('.mmv-brand:has([data-v-id="brand:circadia"]) a')
    assert brand.get_attribute("href").startswith("https://circadia.com/")
    supplier = "http://127.0.0.1:4888/supplier-fixture"
    page.route(supplier, lambda route: route.fulfill(content_type="text/html", body="Supplier"))
    brand.evaluate("(a, url) => { a.target = '_self'; a.href = url; }", supplier)
    brand.click()
    page.wait_for_url(supplier)
    page.go_back()
    expect(brand).to_be_focused()
    page.clock.set_fixed_time("2026-12-01T12:00:00")
    expect(flow.locator(".mmv-rail.as-list").first).to_be_visible()
    expect(action("brand", "brand:circadia")).to_have_attribute("aria-pressed", "true")
    action("pref-back").click()
    action("pref-back").click()
    page.get_by_label("Opening plan for Laser and energy treatments").select_option("considering")
    action("service", "devices").click()
    expect(flow.locator('img[src$="caution.webp"]')).to_be_visible()
    action("intent", "trt:laser-hair-removal|open").click()
    action("first-product").click()
    action("vision-budget").click()
    sheet.locator("[name=capital]").fill("30000" if model == "Quidion" else "20000")
    sheet.get_by_text("Preview investment", exact=True).click()
    sheet.locator("[data-confirm-cost]").click()
    expect(action("vision-budget")).to_have_count(0)

    cards = flow.locator(".mj-model")
    duo = cards.filter(has_text="DuoCratus")
    candela = cards.filter(has_text="GentleMax")
    expect(duo).to_have_count(1)
    expect(candela).to_have_count(1)
    expect(cards).to_have_count(4)
    if model in ("DuoCratus", "Quidion"):
        choice = duo if model == "DuoCratus" else cards.filter(has_text="Quidion Lite Pro")
        choice.locator("[data-v-action=explore-model]").click()
        action("system").click()
        action("back-catalog").click()
        action("pref-next").click()
        action("menu-category", "skin").click()
        flow.get_by_label("Signature facial", exact=True).select_option("open")
        action("prices").click()
        action("review").click()
        action("complete").click()
        expect(flow.locator(".mmc-pending li")).to_have_count(2)
        step = flow.locator(".mmc-step")
        if model == "Quidion":
            expect(step).to_have_count(0)
        else:
            expect(step).to_contain_text("DuoCratus")
            expect(step).to_contain_text("$9,900")
            expect(step).not_to_contain_text("Candela")
        assert cost("known") == cost("committed") == 0
        assert not errors, errors
        page.context.close()
        print(f"PASS {width}px {model} alternative")
        return

    expect(flow.get_by_text("Stretches known budget", exact=True)).to_have_count(3)
    expect(candela).to_contain_text("Supplier quote needed")
    assert not page.evaluate("MMCompanionHost.guide().vision.saved")
    duo.locator("[data-v-action=model-impact]").click()
    expect(sheet).to_contain_text("$9,900")
    expect(sheet).to_contain_text("$20,000")
    sheet.locator("[data-impact=keep]").click()
    expect(duo).to_contain_text("My preference")
    assert cost("known") == cost("committed") == 0
    candela.locator("[data-v-action=explore-model]").click()
    candela=flow.locator(".mj-product-detail")
    action("system").click()
    expect(candela.get_by_role("spinbutton")).to_have_count(0)
    candela.get_by_text("Add my estimate", exact=True).click()
    candela.get_by_role("spinbutton").fill("18000")
    candela.get_by_role("button", name="Preview estimate").click()
    expect(sheet).to_contain_text("$2,000")
    assert cost("estimated") == 0
    sheet.locator("[data-confirm-cost]").click()
    expect(candela).to_contain_text("$18,000")
    expect(candela).not_to_contain_text("Have an estimate")
    assert cost("estimated") == 18000 and cost("leftAfterEstimates") == 2000
    assert cost("quoted") == cost("committed") == 0

    def preview_later():
        candela.locator("[data-v-action=model-impact]").click()
        sheet.locator("[data-impact=later]").click()
        expect(sheet).to_contain_text("$18,000")
        expect(sheet).to_contain_text("$20,000")

    preview_later()
    sheet.get_by_text("Keep as is", exact=True).click()
    assert cost("estimated") == 18000
    action("back-catalog").click()
    expect(flow.locator(".mmv-more")).not_to_have_attribute("open", "")
    expect(flow.locator("summary").filter(has_text="Equipment and costs")).to_have_count(0)
    more = flow.locator(".mmv-more")
    more.locator("summary").click()
    expect(more.get_by_text("I own this system", exact=True)).to_be_visible()
    more.locator("summary").click()
    if os.environ.get("MACHINE_SCREENSHOT") and width == 375 and motion == "reduce":
        cards.filter(has_text="GentleMax").scroll_into_view_if_needed()
        expect(page.get_by_text("Kept in your vision.", exact=True)).not_to_be_visible()
        page.screenshot(path=os.environ["MACHINE_SCREENSHOT"])
    action("pref-next").click()
    action("menu-category", "skin").click()
    flow.get_by_label("Signature facial", exact=True).select_option("open")
    action("prices").click()
    action("review").click()
    flow.get_by_text("What follows from your vision",exact=True).click()
    expect(flow.locator(".mmv-summary").filter(has_text="Equipment to explore")).to_contain_text("Hair removal laser")
    action("complete").click()
    step = flow.locator(".mmc-step")
    expect(step).to_contain_text("Request a GentleMax Pro Plus quote from Candela.")
    expect(step).to_contain_text("Hair removal laser · Your estimate is $18,000.")
    assert "candelamedical.com" in step.get_by_role("link").get_attribute("href")
    expect(flow.locator(".mmc-pending li")).to_have_count(2)
    expect(flow.locator(".mmc-pending")).to_contain_text("Facials")
    expect(flow.locator(".mmc-pending")).to_contain_text("Laser and energy treatments")
    expect(flow.locator(".mmc-lead")).to_contain_text("Signature facial")
    expect(flow.locator(".mmc-lead")).to_contain_text("Laser hair removal")

    # In the sample, Space was lit before Vision. Ember lands only on the newly lit wick.
    expect(flow.locator(".mmc-mini-candle.is-lit")).to_have_count(2)
    expect(flow.locator("[data-ember-landing]")).to_have_count(1)
    ember = flow.locator(".mmc-road-step").first.locator(".is-lit .mmc-hopping-ember")
    expect(ember).to_have_count(1)
    animation = ember.evaluate("el => [getComputedStyle(el).animationName, getComputedStyle(el).animationIterationCount]")
    assert animation == ["mmc-ember-hop" if motion == "no-preference" else "none", "1"], animation
    assert flow.evaluate("el => el.scrollWidth <= el.clientWidth + 1")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert cost("estimated") == 18000 and cost("quoted") == cost("committed") == 0

    if motion == "no-preference":
        flow.locator("[data-mmc-skip]").click()
        assert ember.evaluate("el => getComputedStyle(el).animationName") == "none"
    if os.environ.get("CEREMONY_SCREENSHOT") and width == 375 and motion == "reduce":
        flow.locator(".mmc-actions").scroll_into_view_if_needed()
        expect(page.get_by_text("Kept in your vision.", exact=True)).not_to_be_visible()
        page.screenshot(path=os.environ["CEREMONY_SCREENSHOT"])
    if width == 1280:
        action("review").click()
        flow.get_by_text("Practice details",exact=True).click()
        action("personalize").click()
        flow.get_by_label("Filter by service", exact=True).select_option("trt:laser-hair-removal")
        action("browse").click()
        flow.locator(".mj-model").filter(has_text="GentleMax").locator("[data-v-action=explore-model]").click()
        preview_later()
        sheet.locator("[data-confirm-cost]").click()
        assert cost("estimated") == 0 and cost("estimatedOutside") == 18000
    else:
        title = page.evaluate("MMCompanionHost.transition('vision').next.title")
        expect(action("next-milestone")).to_have_text("Continue to Digital")
        action("next-milestone").click()
        expect(page.get_by_role("dialog", name=title)).to_be_visible()
    print(f"PASS {width}px {motion}: first pass, candle, scopes, quote, estimate and navigation")
    assert not errors, errors
    page.context.close()


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.environ.get("BROWSER_BIN"), args=["--disable-back-forward-cache"])
    for width, motion in ((375, "reduce"), (375, "no-preference"), (1280, "reduce")):
        walk(browser, width, motion)
    for model in ("DuoCratus", "Quidion"):
        walk(browser, 375, "reduce", model)
    browser.close()

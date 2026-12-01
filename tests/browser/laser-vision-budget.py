"""Walk the $20,000 laser vision against PREVIEW_URL. Use isolated browser storage."""
import os

from playwright.sync_api import expect, sync_playwright


def walk(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.clock.set_fixed_time("2026-12-01T12:00:00")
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
    action("service", "skin").click()
    action("intent", "trt:signature|open").click()
    action("define").click()
    action("service", "devices").click()
    expect(flow.locator('img[src$="caution.webp"]')).to_be_visible()
    action("intent", "trt:laser-hair-removal|open").click()
    action("target", "trt:laser-hair-removal").click()
    action("vision-budget").click()
    sheet.locator("[name=capital]").fill("20000")
    sheet.get_by_text("Preview investment", exact=True).click()
    sheet.locator("[data-confirm-cost]").click()
    expect(action("vision-budget")).to_have_count(0)

    cards = flow.locator(".mmv-product")
    duo = cards.filter(has_text="DuoCratus")
    candela = cards.filter(has_text="GentleMax")
    expect(duo).to_have_count(1)
    expect(candela).to_have_count(1)
    print(f"{width}px first pass: {cards.count()} machines, "
          f"{flow.locator('[data-v-action=model-impact]').count()} budget tags")
    candela.locator("[data-v-action=system]").click()
    expect(candela.locator('img[src$="attention.webp"]')).to_be_visible()
    assert cost("estimated") == cost("committed") == 0
    action("value").click()
    action("review").click()
    action("complete").click()
    expect(flow.locator("[data-ember-landing]")).to_have_count(1)
    assert flow.locator(".mmc-hopping-ember").evaluate("el => getComputedStyle(el).animationName") == "none"

    action("review").click()
    action("personalize").click()
    action("target", "trt:laser-hair-removal").click()
    duo.locator("[data-v-action=model-impact]").click()
    expect(sheet).to_contain_text("$9,900")
    expect(sheet).to_contain_text("$20,000")
    sheet.locator("[data-impact=keep]").click()
    expect(duo.locator("[data-v-action=system]")).to_have_attribute("aria-pressed", "true")
    assert cost("known") == cost("committed") == 0
    candela.locator("[data-v-action=system]").click()
    candela.get_by_role("spinbutton").fill("18000")
    candela.get_by_role("button", name="Preview estimate").click()
    expect(sheet).to_contain_text("$2,000")
    assert cost("estimated") == 0
    sheet.locator("[data-confirm-cost]").click()
    expect(candela).to_contain_text("$18,000")
    expect(candela).not_to_contain_text("Have an estimate")
    assert cost("estimated") == 18000 and cost("leftAfterEstimates") == 2000
    assert cost("quoted") == cost("committed") == 0

    for commit in (False, True):
        candela.locator("[data-v-action=model-impact]").click()
        expect(sheet).to_contain_text("$18,000")
        sheet.locator("[data-impact=later]").click()
        expect(sheet).to_contain_text("$20,000")
        if commit:
            sheet.locator("[data-confirm-cost]").click()
            expect(action("target", "trt:laser-hair-removal")).to_have_count(0)
            assert cost("estimated") == 0 and cost("estimatedOutside") == 18000
        else:
            sheet.get_by_text("Keep as is", exact=True).click()
            assert cost("estimated") == 18000
    assert not errors, errors
    page.context.close()


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=os.environ.get("BROWSER_BIN"))
    for width in (375, 1280):
        walk(browser, width)
    browser.close()

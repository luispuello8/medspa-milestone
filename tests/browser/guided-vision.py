"""Exercise the integrated Vision journey. Set VISION_SHOTS to capture review screens."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def walk(browser, width, height):
    page = browser.new_page(viewport={"width":width,"height":height}, reduced_motion="reduce")
    page.set_default_timeout(6500)
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.route("**/build.json", lambda route: route.fulfill(json={}))
    page.goto(os.environ.get("PREVIEW_URL","http://127.0.0.1:4173")+"/companion?sample=1")
    flow = page.locator(".mmv-page").last
    def act(name, key=None):
        selector = f'[data-v-action="{name}"]'
        if key is not None:
            selector += f'[data-v-id="{key}"]'
        return flow.locator(selector).first
    def capture(name):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert flow.evaluate("el=>el.scrollWidth <= el.clientWidth+1")
        directory = os.environ.get("VISION_SHOTS")
        if directory:
            path = Path(directory)
            path.mkdir(parents=True,exist_ok=True)
            page.screenshot(path=str(path/f"{width}-{name}.jpg"),quality=78)
    page.locator(".cinema-cta").first.click()
    page.get_by_role("button", name="Explore sample menus").click()
    expect(page.locator('nav [data-v="services"]')).to_have_attribute("aria-current", "page")
    expect(page.locator("#stage .mm-services")).to_be_visible()
    act("preview-kit","kit:advanced").click()
    act("apply-kit").click()
    capture("01-services")
    act("personalize").click()
    act("facial-path","hands-on").click()
    expect(act("facial-brand","brand:face-reality")).to_contain_text("14 products")
    act("facial-brand","brand:face-reality").click()
    flow.get_by_label("Category",exact=True).select_option("mask")
    expect(flow.locator(".fd-items article").first).to_contain_text("retail price")
    expect(flow.locator(".fd-items article").first).to_contain_text("pricing with your account")
    flow.get_by_label("Brand",exact=True).select_option("")
    flow.get_by_label("Category",exact=True).select_option("")
    act("facial-brand","brand:skin-script").click()
    flow.get_by_label("Category",exact=True).select_option("line")
    serum = act("facial-item","prod:skin-script-hydrating-serum")
    money = page.evaluate("MMCompanionHost.guide().money")
    serum.click()
    page.get_by_role("button",name="Change approach").click()
    act("facial-path","hybrid").click()
    expect(flow.get_by_role("heading",name="Facial technology")).to_be_visible()
    act("facial-brand","brand:skin-script").click()
    expect(serum).to_have_attribute("aria-pressed","true")
    serum.click()
    assert page.evaluate("MMCompanionHost.guide().money") == money
    act("facial-continue").click()
    picker = flow.get_by_label("Filter by service",exact=True)
    picker.select_option("skin")
    act("browse","skin").click()
    act("brand","brand:circadia").click()
    act("brand-products","brand:circadia").click()
    act("offer").click()
    act("back-to-brands","skin").click()
    act("pref-back").click()
    picker.select_option("micro")
    capture("02-workspace")
    act("defer-path").click()
    expect(act("defer-path")).to_contain_text("Deciding later")
    act("defer-path").click()
    act("browse","micro").click()
    search=flow.locator("[data-model-search]")
    if search.count():
        search.fill("no matching option")
        expect(flow.locator("[data-model-empty]")).to_be_visible()
        search.fill("skinpen")
    capture("03-discovery")
    act("shortlist","MMV-078").click()
    act("compare").click()
    expect(flow.locator(".mj-compare")).to_contain_text("Precision Elite")
    act("browse").click()
    act("explore-model","MMV-026").click()
    capture("04-detail")
    act("system","MMV-026").click()
    act("back-catalog").click()
    expect(act("explore-model","MMV-026")).to_be_focused()
    if search.count():
        expect(search).to_have_value("skinpen")
    page.get_by_role("button",name="My collection",exact=True).click()
    collection=page.get_by_role("dialog",name="My collection")
    expect(collection).to_contain_text("SkinPen Precision")
    expect(collection).to_contain_text("Precision Elite")
    expect(collection).to_contain_text("Circadia")
    capture("05-collection")
    # Edit a treatment from the collection without losing our device search.
    facial = collection.locator('[data-v-action="collection-edit"][data-v-id="trt:signature"]')
    facial.click()
    editor = page.get_by_role("dialog",name="Edit collection item")
    editor.locator('[data-v-action="defer-path"]').click()
    capture("collection-edit")
    editor.locator('[data-v-action="close"]').click()
    expect(facial).to_be_focused()
    expect(facial).to_contain_text("Decide later")
    facial.click()
    editor.locator('[data-v-action="defer-path"]').click()
    page.keyboard.press("Escape")
    expect(facial).to_be_focused()
    shortlist = collection.locator('[data-v-action="collection-compare"]').first
    shortlist.click()
    expect(editor).to_contain_text("Precision Elite")
    page.go_back()
    expect(shortlist).to_be_focused()
    future = collection.locator('[data-v-action="menu-category"]').first
    if future.count():
        future.click()
        editor.locator('[data-v-action="close"]').click()
        expect(future).to_be_focused()
    collection.get_by_role("button",name="Back to where I was").click()
    expect(page.get_by_role("button",name="My collection",exact=True)).to_be_focused()
    if search.count():
        expect(search).to_have_value("skinpen")
    act("pref-next").click()
    act("review").click()
    capture("06-reveal")
    act("review-section","future").click()
    expect(flow.locator(".mj-review-pane")).to_contain_text("Microneedling")
    act("review-section","pricing").click()
    price=flow.get_by_role("spinbutton",name="Signature facial",exact=True)
    price.fill("125")
    price.press("Tab")
    expect(flow.locator("[data-v-price-count]")).to_have_text("1 of 2")
    capture("07-pricing")
    act("price-service","trt:signature").click()
    act("prices").click()
    expect(price).to_have_value("125")
    assert page.evaluate("MMCompanionHost.guide().money.committed") == 0
    act("complete").click()
    expect(flow.locator("[data-mmc-ceremony]")).to_be_visible()
    capture("08-complete")
    page.reload()
    page.get_by_role("navigation").get_by_role("button", name="Services").click()
    act("review-section","pricing").click()
    expect(price).to_have_value("125")
    # Revisit ownership without recording an order, then check that the collection agrees.
    page.get_by_text("Practice details",exact=True).click()
    act("personalize").click()
    picker.select_option("micro")
    act("own-path").click()
    flow.locator("select[name=model]").select_option("MMV-026")
    flow.get_by_role("button",name="Record ownership").click()
    page.locator("[data-mm-confirm=yes]").click()
    expect(act("own-path")).to_contain_text("Review my device")
    assert page.evaluate("MMCompanionHost.guide().shop.needs.find(n=>n.id==='micro-device').buy.status")== "owned"
    assert page.evaluate("MMCompanionHost.guide().money.committed")==0
    page.get_by_role("button",name="My collection",exact=True).click()
    expect(collection.locator(".mj-metric").filter(has_text="Owned devices")).to_contain_text("1")
    assert not errors,errors
    page.close()
    print("PASS guided vision",width,flush=True)


with sync_playwright() as driver:
    browser=driver.chromium.launch(executable_path=os.environ.get("BROWSER_BIN"))
    for width,height in [(375,812),(768,1024),(1280,850)]:
        walk(browser,width,height)
    browser.close()

"""Exercise the integrated Vision journey. Set VISION_SHOTS to capture review screens."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def check_older_skincare_picks(page, act):
    cleanser = "prod:face-reality-ultra-gentle-cleanser"
    serum = "prod:skin-script-hydrating-serum"
    # The serum was in Build 14. The later cleanser exercises Claude's example using that same saved shape.
    page.evaluate("""ids => {
        const key = 'mm-companion-sample-v2', sample = JSON.parse(localStorage.getItem(key));
        sample.guide.v = 2;
        delete sample.guide.collect;
        sample.guide.prefer.skincare = {brands:['brand:face-reality','brand:skin-script'], offers:ids};
        localStorage.setItem(key, JSON.stringify(sample));
    }""", [cleanser, serum])
    def reopen():
        page.reload()
        page.get_by_role("navigation").get_by_role("button",name="Services").click()
    reopen()
    before = page.evaluate("MMCompanionHost.guide().money")
    act("personalize").click()
    act("facial-path","device-assisted").click()
    reopen()
    assert page.evaluate("MMCompanionHost.guide().vision.services.find(s=>s.id==='skin').approaches.chosen") == ["device-assisted"]
    page.get_by_role("button",name="Build My Vision",exact=True).click()
    expect(page.get_by_role("heading",name="My service vision")).to_be_visible()
    page.get_by_role("button",name="Edit picks",exact=True).click()
    shelf = page.get_by_role("region",name="Saved skincare")
    for product in [cleanser, serum]:
        expect(shelf.locator(f'[data-saved-id="{product}"]')).to_have_count(1)
        assert page.evaluate("id=>MMCompanionHost.guide().vision.collection.byService.skin.items.find(i=>i.id===id).legacy", product)
        assert page.evaluate("id=>MMCompanionHost.collectState(id)", product) is None
    page.get_by_role("button",name="Close collection",exact=True).click()
    page.get_by_role("button",name="＋ Add more",exact=True).click()
    page.get_by_role("button",name="Change approach").click()
    act("facial-path","hands-on").click()
    for brand,product in [("brand:face-reality",cleanser),("brand:skin-script",serum)]:
        page.get_by_label("Brand",exact=True).select_option(brand)
        button = act("facial-item",product)
        expect(button).to_have_attribute("aria-pressed","true")
        button.click()
        expect(button).to_have_attribute("aria-pressed","false")
    reopen()
    saved = page.evaluate("JSON.parse(localStorage.getItem('mm-companion-sample-v2')).guide.prefer.skincare")
    assert not saved.get("offers")
    assert set(saved["brands"]) == {"brand:face-reality","brand:skin-script"}
    assert page.evaluate("MMCompanionHost.guide().vision.collection.byService.skin?.items.filter(i=>i.kind==='product').length || 0") == 0
    assert page.evaluate("MMCompanionHost.guide().money") == before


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
    check_older_skincare_picks(page,act)
    assert page.evaluate("MMCompanionHost.guide().vision.services.find(s=>s.id==='skin').approaches.chosen") == ["hands-on"]
    if width >= 900:
        page.evaluate("window.scrollTo(0,0)")
        button = page.get_by_role("button",name="Build My Vision",exact=True).bounding_box()
        assert height - 155 <= button["y"] + button["height"] <= height
        capture("desktop-vision-brands")
    types = flow.get_by_role("group",name="Filter by product type")
    types.get_by_role("button",name="Enzymes").click()
    page.get_by_label("Brand",exact=True).select_option("brand:circadia")
    enzyme = flow.locator(".fd-catalog-card").filter(has_text="Cocoa Enzyme Mask")
    expect(enzyme).to_be_visible()
    expect(enzyme.locator(".fd-tags")).to_contain_text("Masks")
    expect(types.get_by_role("button",name="Enzymes")).to_have_attribute("aria-pressed","true")
    capture("skincare-category-tags")
    types.get_by_role("button",name="Masks").click()
    expect(enzyme).to_be_visible()
    types.get_by_role("button",name="All",exact=True).click()
    page.get_by_label("Brand",exact=True).select_option("")
    brand_count = page.evaluate("""MMCompanionHost.discover({service:"skin",approaches:["hands-on"],brand:"brand:face-reality"}).items.filter(i=>i.kind==="product" && ["item","line","sample","kit","bundle"].includes(i.productKind)).length""")
    expect(act("facial-brand","brand:face-reality")).to_contain_text(f"{brand_count} products")
    expect(act("facial-more")).to_have_count(0)
    face_reality = act("facial-brand","brand:face-reality")
    if width >= 900:
        badge = face_reality.locator(".mmv-monogram")
        expect(badge).to_have_text("FR")
        box, card = badge.bounding_box(), face_reality.bounding_box()
        assert 0 < box["y"] - card["y"] < 18
        assert 0 < card["x"] + card["width"] - box["x"] - box["width"] < 18
        page.mouse.click(box["x"] + box["width"]/2, box["y"] + box["height"]/2)
    else:
        face_reality.click()
    cleanser = "prod:face-reality-ultra-gentle-cleanser"
    before = page.evaluate("MMCompanionHost.guide().money")
    quick_add = act("facial-item",cleanser)
    count = page.locator(".mm-services [data-vision-count]")
    initial = int(count.inner_text())
    expect(quick_add).to_have_text("+")
    quick_add.click()
    expect(quick_add).to_have_text("✓")
    expect(count).to_have_text(str(initial+1))
    expect(page.locator(".fd-detail")).to_have_count(0)
    quick_add.click()
    act("offer-detail",cleanser).locator(".fd-tile-photo").click()
    detail = page.get_by_role("dialog").filter(has=page.locator(".fd-detail"))
    expect(detail).to_contain_text("6 oz")
    expect(detail).to_contain_text("A sulfate-free")
    detail.get_by_role("button",name="Add to collection").click()
    expect(detail.locator("[data-vision-count]")).to_have_text(str(initial+1))
    expect(detail.get_by_role("button",name="✓ Collected")).to_have_attribute("aria-pressed","true")
    assert page.evaluate("id=>MMCompanionHost.collectState(id).state",cleanser) == "interested"
    collected = page.evaluate("id=>MMCompanionHost.guide().vision.collection.byService.skin.items.filter(i=>i.id===id)",cleanser)
    assert len(collected)==1 and collected[0]["state"]=="interested" and not collected[0]["legacy"]
    detail.get_by_role("button",name="Back to products").click()
    expect(act("facial-item",cleanser)).to_have_attribute("aria-pressed","true")
    expect(act("offer-detail",cleanser)).to_be_focused()
    page.get_by_role("button",name="Build My Vision",exact=True).click()
    expect(page.get_by_role("heading",name="My service vision")).to_be_visible()
    page.get_by_role("button",name="Edit picks",exact=True).click()
    shelf = page.get_by_role("region",name="Saved skincare")
    saved_cleanser = shelf.locator("details").filter(has_text="Ultra Gentle Gel Cleanser")
    expect(saved_cleanser).to_have_count(1)
    expect(shelf.get_by_role("button",name="Create a facial service")).to_have_count(0)
    saved_cleanser.locator("summary").click()
    expect(saved_cleanser).to_contain_text("6 oz")
    expect(saved_cleanser).to_contain_text("retail price")
    expect(saved_cleanser.get_by_role("link",name="Official product page")).to_be_visible()
    page.get_by_role("button",name="Close collection",exact=True).click()
    page.get_by_role("button",name="＋ Add more",exact=True).click()
    act("facial-item",cleanser).click()
    expect(act("facial-item",cleanser)).to_have_attribute("aria-pressed","false")
    page.get_by_role("button",name="Build My Vision",exact=True).click()
    expect(page.get_by_role("heading",name="My service vision")).to_be_visible()
    page.get_by_role("button",name="Edit picks",exact=True).click()
    expect(shelf.locator("details").filter(has_text="Ultra Gentle Gel Cleanser")).to_have_count(0)
    page.get_by_role("button",name="Back to where I was").click()
    page.get_by_role("button",name="＋ Add more",exact=True).click()
    assert page.evaluate("MMCompanionHost.guide().money") == before
    cards = flow.locator(".fd-items article")
    expect(cards).to_have_count(5)
    act("facial-more").click()
    expect(cards).to_have_count(10)
    expect(cards.nth(5)).to_be_focused()
    act("facial-more").click()
    expect(cards).to_have_count(brand_count)
    expect(act("facial-more")).to_have_count(0)
    vision_button = page.get_by_role("button",name="Build My Vision",exact=True)
    if width >= 900:
        page.evaluate("window.scrollTo(0,0)")
        bounds = vision_button.bounding_box()
        last_card = cards.last.bounding_box()
        workspace = page.locator(".mm-services").bounding_box()
        assert bounds["y"] >= last_card["y"] + last_card["height"]
        assert bounds["height"] >= 60
        assert 0 <= workspace["x"] + workspace["width"] - bounds["x"] - bounds["width"] <= 30
        page.evaluate("window.scrollTo(0,document.documentElement.scrollHeight)")
        scroll = page.evaluate("window.scrollY")
        end = vision_button.bounding_box()
        assert scroll > 50
        assert abs(bounds["y"] - end["y"] - scroll) < 2
        assert 0 <= end["y"] < end["y"] + end["height"] <= page.locator(".c-nav").bounding_box()["y"]
        capture("desktop-vision-shelf-end")
    else:
        initial_y = vision_button.bounding_box()["y"]
        for card in (cards.first, cards.last):
            card.scroll_into_view_if_needed()
            bounds = vision_button.bounding_box()
            nav_y = page.locator(".c-nav").bounding_box()["y"]
            assert abs(bounds["y"] - initial_y) < 2
            assert 0 <= nav_y - bounds["y"] - bounds["height"] < 40
    flow.get_by_label("Category",exact=True).select_option("mask")
    expect(cards).to_have_count(3)
    flow.get_by_label("Category",exact=True).select_option("")
    expect(cards).to_have_count(5)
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
    act("facial-shelf","equipment").click()
    expect(flow.get_by_role("region",name="Facial technology")).to_be_visible()
    act("facial-shelf","skincare").click()
    expect(act("facial-shelf","skincare")).to_have_attribute("aria-pressed","true")
    assert set(page.evaluate("MMCompanionHost.guide().vision.services.find(s=>s.id==='skin').approaches.chosen")) == {"hands-on","device-assisted"}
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
    page.get_by_role("button",name="Build My Vision",exact=True).click()
    expect(page.get_by_role("heading",name="My service vision")).to_be_visible()
    page.get_by_role("button",name="Edit picks",exact=True).click()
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
    page.get_by_role("button",name="＋ Add more",exact=True).click()
    expect(page.get_by_role("button",name="Build My Vision",exact=True)).to_be_focused()
    if search.count():
        expect(search).to_have_value("skinpen")
    act("pref-next").click()
    if not act("complete").count():
        page.get_by_role("button",name="Build My Vision",exact=True).click()
    expect(act("new-offering","treatment")).to_have_count(0)
    expect(act("complete")).to_have_text("Make my menu")
    capture("vision-cart")
    act("complete").click()
    expect(flow.get_by_role("heading",name="Your vision is saved.")).to_be_visible()
    capture("08-complete")
    act("open-menu").click()
    expect(page.locator('nav [data-v="myMenu"]')).to_have_attribute("aria-current","page")
    dialog = page.get_by_role("dialog").filter(has=page.locator(".fa-draft"))
    recommendation = act("menu-customize","skin")
    expect(recommendation).to_have_accessible_name("Customize Signature Facial")
    row = flow.locator(".tm-idea").filter(has_text="Signature Facial")
    row.get_by_label("Price per visit").fill("87.50")
    row.get_by_label("Time per visit").fill("55")
    recommendation.click()
    expect(dialog.get_by_label("Treatment name")).to_have_value("Signature Facial")
    expect(dialog.get_by_label("Client price")).to_have_value("87.5")
    expect(dialog.get_by_label("Visit length")).to_have_value("55")
    dialog.get_by_role("button",name="Back to menu").click()
    expect(recommendation).to_be_visible()
    recommendation.click()
    dialog.get_by_label("Treatment name").fill("Hydrating facial")
    dialog.get_by_label("Client price").fill("")
    dialog.get_by_role("button",name="Preview treatment").click()
    dialog.get_by_role("button",name="Save treatment").click()
    expect(recommendation).to_have_count(0)
    act("menu-add").click()
    expect(page.get_by_role("dialog").last.get_by_role("button",name="Customize Signature Facial")).to_have_count(0)
    page.get_by_role("button",name="Create a package").click()
    dialog.get_by_label("Package name").fill("Hydration series")
    dialog.get_by_role("checkbox",name="Treatment Hydrating facial").check()
    dialog.get_by_label("Quantity").fill("3")
    dialog.get_by_label("Package price").fill("400")
    dialog.get_by_role("button",name="Preview package").click()
    expect(dialog).to_contain_text("Hydrating facial × 3")
    dialog.get_by_role("button",name="Save package").click()
    page.get_by_role("navigation").get_by_role("button",name="Money",exact=True).click()
    sales = page.get_by_role("spinbutton",name="Monthly sales for Hydration series")
    sales.fill("3")
    expect(page.locator("[data-menu-revenue]")).to_have_text("$1,200")
    expect(page.get_by_text("Set a price in My Menu to include Hydrating facial.")).to_be_visible()
    page.get_by_role("button",name="Open My Menu",exact=True).click()
    act("edit-offering","off:1").click()
    dialog.get_by_role("button",name="Remove treatment").click()
    page.locator("[data-mm-confirm=yes]").click()
    expect(recommendation).to_be_visible()
    package = page.locator('.tm-entry:has([data-v-action="edit-offering"][data-v-id="off:2"])')
    expect(package).to_contain_text("Review missing items")
    act("edit-offering","off:2").click()
    dialog.get_by_label("Package name").fill("My facial series")
    dialog.get_by_role("button",name="Preview package").click()
    dialog.get_by_role("button",name="Save package").click()
    expect(package).to_contain_text("My facial series")
    expect(package).to_contain_text("$400")
    page.get_by_role("button",name="View my vision",exact=True).click()
    flow.get_by_role("button",name="Open my menu",exact=True).click()
    expect(package).to_contain_text("My facial series")
    expect(page.get_by_role("heading",name="Your vision is saved.")).to_have_count(0)
    page.get_by_role("button",name="View my vision",exact=True).click()
    act("review").click()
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
    page.reload()
    page.get_by_role("navigation").get_by_role("button", name="Services").click()
    act("review").click()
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
    page.get_by_role("button",name="Build My Vision",exact=True).click()
    expect(page.get_by_role("heading",name="My service vision")).to_be_visible()
    page.get_by_role("button",name="Edit picks",exact=True).click()
    expect(collection.locator(".mj-metric").filter(has_text="Owned devices")).to_contain_text("1")
    assert not errors,errors
    page.close()
    print("PASS guided vision",width,flush=True)


with sync_playwright() as driver:
    browser=driver.chromium.launch(executable_path=os.environ.get("BROWSER_BIN"))
    for width,height in [(375,812),(768,1024),(1280,850)]:
        walk(browser,width,height)
    browser.close()

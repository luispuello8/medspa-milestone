"""Walk every Services card using the same controls as the founder. Optional SERVICES_SHOTS saves pictures."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


CASES = [
    ("skin", "Facials", None),
    ("micro", "Microneedling", None),
    ("peels", "Chemical peels", None),
    ("inject", "Injectables", "trt:neurotoxin"),
    ("devices", "Laser and energy treatments", "trt:ipl"),
    ("body", "Body treatments", "trt:muscle-stimulation"),
]


def walk(browser, width):
    page = browser.new_page(viewport={"width": width, "height": 844}, reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(8000)
    page.goto(os.environ.get("PREVIEW_URL", "http://127.0.0.1:4173") + "/companion?sample=1")
    nav = page.get_by_role("navigation")
    def act(command, key=None):
        selector = f'[data-v-action="{command}"]'
        if key is not None:
            selector += f'[data-v-id="{key}"]'
        return page.locator(".mmv-page").last.locator(selector).first
    def photo(locator):
        expect(locator.first).to_be_visible()
        locator.first.evaluate("img => img.decode()")
    def shot(slug):
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        folder = os.getenv("SERVICES_SHOTS")
        if folder:
            path = Path(folder)
            path.mkdir(parents=True, exist_ok=True)
            page.locator(".c-toast.is-on").wait_for(state="hidden")
            page.evaluate("""async () => {
              const images = [...document.images].filter(img => {
                const r=img.getBoundingClientRect(); return r.width && r.height && r.right>0 && r.left<innerWidth && r.bottom>0 && r.top<innerHeight && img.currentSrc;
              });
              for(const img of images) img.loading='eager';
              await Promise.race([Promise.all(images.map(img => img.decode())),
                new Promise((_,reject)=>setTimeout(()=>reject(Error('Image decoding timed out')),8000))]);
            }""")
            page.screenshot(path=str(path / f"{width}-{slug}.jpg"), quality=85)
    nav.get_by_role("button", name="Services", exact=True).click()
    if act("know").is_visible():
        act("know").click()
    for sid, name, treatment in CASES:
        card = act("service", sid)
        status = page.get_by_role("combobox", name="Opening plan for "+name, exact=True)
        if status.input_value() == "remove":
            status.select_option("considering")
        if sid == "skin":
            status.focus()
            status.press("End")
            expect(status).to_have_value("later")
            expect(status).to_be_focused()
            status.select_option("open")
            expect(status).to_have_value("open")
            shot("opening-status")
        photo(card.locator("img"))
        act("service", sid).click()
        expect(page.get_by_role("heading", name=name, exact=True)).to_be_visible()
        act("intent", sid+"|open").click()
        shot(sid)
        if sid == "peels":
            page.get_by_text("Add my own product",exact=True).click()
            page.get_by_label("Private product name").fill("My studio peel")
            page.get_by_role("button",name="Add to my vision",exact=True).click()
        if treatment:
            row = page.locator(f'.mmv-treatment-tile select[data-v-id="{treatment}"]')
            if not row.is_visible():
                page.get_by_text("Choose a treatment for equipment or supplies", exact=True).click()
            photo(row.locator("xpath=ancestor::div[contains(@class,'mmv-treatment-tile')][1]").locator("img"))
            row.select_option("open")
        (act("explore-treatment", treatment) if treatment else act("first-product")).click()
        if sid == "skin":
            act("facial-path", "hands-on").click()
            act("facial-brand", "brand:face-reality").click()
            page.get_by_label("Category", exact=True).select_option("mask")
            act("facial-item", "prod:face-reality-hydracalm-mask").click()
        elif sid == "peels":
            act("brand", "brand:vi-peel").click()
            expect(act("brand", "brand:vi-peel")).to_have_attribute("aria-pressed", "true")
        elif sid == "inject":
            expect(page.locator(".mmv-brand-toggle").first).to_be_visible()
        else:
            model = page.locator(".mj-model-open").first
            photo(model.locator("img"))
            model.click()
            expect(act("back-catalog")).to_be_visible()
            act("back-catalog").click()
        if sid in ("micro","devices","body"):
            page.locator(".mj-model-open").first.evaluate("el => el.scrollIntoView({block:'center'})")
        shot(sid+"-options")
        page.get_by_role("button",name="Build My Vision",exact=True).click()
        expect(page.get_by_role("button", name="Edit "+name, exact=True)).to_be_visible()
        if sid != "body":
            # If the sample already includes all six, the saved cards still open their options.
            if act("define").is_visible():
                act("define").click()
            else:
                page.get_by_role("button",name="Edit "+name,exact=True).click()
                act("define").click()
    expect(page.locator(".fa-service-pick")).to_have_count(6)
    shot("six-saved")
    act("complete").click()
    act("open-menu").click()
    expect(act("menu-customize","skin")).to_be_visible()
    recommended = page.locator(".tm-idea").filter(has_text="Signature Facial")
    expect(recommended).to_contain_text("HydraCalm Mask")
    photo(recommended.locator(".tm-idea-products img"))
    shot("menu-recommendations")
    recommended.get_by_label("Price per visit").fill("89.50")
    recommended.get_by_label("Time per visit").fill("45")
    recommended.get_by_role("button",name="Add Signature Facial to menu").click()
    added = page.locator(".tm-entry").filter(has_text="Signature Facial")
    expect(added).to_contain_text("$89.50")
    expect(added).to_contain_text("45 min")
    expect(added).to_contain_text("HydraCalm Mask")
    photo(added.locator(".tm-thumb img"))
    page.reload()
    nav.get_by_role("button",name="My Menu",exact=True).click()
    expect(added).to_contain_text("$89.50")
    expect(act("menu-customize","skin")).to_have_count(0)
    added.get_by_role("button",name="Edit Signature Facial").click()
    page.get_by_role("button",name="Remove treatment").click()
    page.locator("[data-mm-confirm=yes]").click()
    expect(act("menu-customize","skin")).to_be_visible()
    for sid, name, _ in CASES:
        if sid=="skin":
            act("menu-create").click()
        else:
            # A different facial is already on the menu.
            expect(act("menu-customize","skin")).to_be_visible()
            act("menu-add").click()
        sheet = page.get_by_role("dialog").last
        sheet.locator("[data-offering-service]").select_option(sid)
        sheet.get_by_role("button", name="Build a service").click()
        form = page.get_by_role("dialog").last
        form.get_by_label("Treatment name").fill(name+" test")
        form.get_by_label("Client price").fill("125")
        if sid == "skin":
            form.get_by_role("button", name="Quick add from Vision").click()
            shelf = page.get_by_role("dialog", name="Quick add from Vision", exact=True)
            shelf.get_by_role("searchbox").fill("Barrier Balance")
            shelf.locator("[data-pick]").first.click()
            expect(form.get_by_role("checkbox", name="Barrier Balance", exact=False)).to_be_checked()
            if page.evaluate("typeof MMCompanionHost.G.completeMenu === 'function'"):
                product = form.locator(".fa-part").filter(has_text="Barrier Balance")
                product.get_by_label("Use in this service").select_option("optional")
                product.get_by_label("Upgrade price").fill("20")
        if sid == "peels":
            form.get_by_role("checkbox",name="My studio peel",exact=False).check()
        form.get_by_role("button",name="Preview treatment").click()
        photo(form.locator(".fa-scene img"))
        form.get_by_role("button",name="Save treatment").click()
    page.reload()
    nav.get_by_role("button",name="My Menu",exact=True).click()
    for _, name, _ in CASES:
        saved = page.locator(".fa-menu-row").filter(has_text=name+" test")
        photo(saved.locator("img"))
        expect(saved).to_contain_text("$125")
    shot("six-menu")
    upgrades_supported = page.evaluate("typeof MMCompanionHost.G.completeMenu === 'function'")
    if upgrades_supported:
        expect(page.locator(".tm-upgrade")).to_contain_text("+$20")
        act("menu-add").click()
        page.get_by_role("button", name="Create a bundle").click()
        bundle = page.get_by_role("dialog").last
        bundle.get_by_label("Bundle name").fill("Deluxe facial")
        bundle.get_by_role("checkbox", name="Facials test", exact=False).check()
        bundle.get_by_role("checkbox", name="Include Barrier Balance", exact=False).check()
        bundle.get_by_label("Client price").fill("140")
        bundle.get_by_role("button", name="Preview bundle").click()
        bundle.get_by_role("button", name="Save bundle").click()
        expect(page.get_by_role("button", name="Edit Deluxe facial")).to_be_visible()
    act("menu-add").click()
    sheet = page.get_by_role("dialog").last
    sheet.get_by_role("button", name="Create a package").click()
    form = page.get_by_role("dialog").last
    form.get_by_label("Package name").fill("Facial series")
    form.get_by_role("checkbox", name="Facials test", exact=False).check()
    form.get_by_label("Quantity").first.fill("3")
    form.get_by_label("Package price").fill("325")
    form.get_by_role("button", name="Preview package").click()
    form.get_by_role("button", name="Save package").click()
    package = page.locator(".tm-entry").filter(has_text="Facial series")
    expect(package).to_contain_text("3 × Facials test")
    photo(package.locator("img"))
    act("menu-preview").click()
    expect(page.locator(".tm-edit")).to_have_count(0)
    expect(package).to_contain_text("$325")
    act("menu-preview").click()
    act("menu-done").click()
    expect(page.get_by_text("Menu completed", exact=True).first).to_be_visible()
    page.reload()
    nav.get_by_role("button", name="My Menu", exact=True).click()
    act("menu-unlock").click()
    expect(page.get_by_role("button", name="Edit Facial series", exact=True)).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    page.close()
    print(f"PASS all six services, six persisted offers with pictures, {width}px", flush=True)


with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("BROWSER_BIN"))
    for width in (375, 1280):
        walk(browser, width)
    browser.close()

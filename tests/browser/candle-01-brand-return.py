"""Exercise a mobile browser that opens the supplier link in the current tab."""
import os
from playwright.sync_api import expect, sync_playwright

base = os.environ.get("PREVIEW_URL", "http://127.0.0.1:4173")
with sync_playwright() as runner:
    browser = runner.chromium.launch(
        executable_path=os.environ.get("BROWSER_BIN"),
        args=["--disable-back-forward-cache"],
    )
    for width in (375, 1280):
        page = browser.new_page(viewport={"width": width, "height": 844},
                                reduced_motion="reduce")
        page.route("https://**", lambda route: route.fulfill(body="Supplier website"))
        page.goto(base + "/companion?sample=1")
        page.locator(".cinema-cta").first.click()

        def action(name, value=None):
            selector = f'[data-v-action="{name}"]'
            if value:
                selector += f'[data-v-id="{value}"]'
            return page.locator(".mmv-page").last.locator(selector).first

        action("know").click()
        action("service", "skin").click()
        action("intent", "skin|open").click()
        action("define").click()
        action("personalize").click()
        page.get_by_label("Filter by service", exact=True).select_option("skin")
        action("browse","skin").click()
        action("brand", "brand:circadia").click()
        action("brand-products", "brand:circadia").click()
        action("back-to-brands", "skin").click()
        page.get_by_label("Brand details for Circadia").click()
        card = page.locator('.mmv-brand:has([data-v-id="brand:circadia"])')
        link = card.get_by_role("link")
        assert link.get_attribute("href").startswith("https://circadia.com/")
        # A second local origin stands in for the supplier during offline testing.
        url = "http://127.0.0.1:4888/supplier-fixture"
        page.route(url, lambda route: route.fulfill(content_type="text/html", body="Supplier"))
        link.evaluate("(a, url) => { a.target = '_self'; a.href = url; }", url)
        length = page.evaluate("history.length")
        link.click()
        page.wait_for_url(url)
        page.go_back()
        expect(link).to_be_focused()
        expect(page.locator(".mmv-rail.as-list").first).to_be_visible()
        expect(page.get_by_label("Filter by service", exact=True)).to_have_value("skin")
        expect(action("brand", "brand:circadia")).to_have_attribute("aria-pressed", "true")
        assert page.evaluate("history.length") == length + 1
        page.keyboard.press("Escape")
        expect(page.locator(".mmv-flow.is-open")).to_have_count(0)
        page.reload()
        expect(page.locator(".mmv-flow.is-open")).to_have_count(0)
        print(f"{width}px: brand, selection, layout, focus, Back and fresh entry passed")
        page.context.close()
    browser.close()

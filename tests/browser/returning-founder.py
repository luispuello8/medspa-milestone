"""Persist a saved vision across two independent Chromium application launches."""
import os
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

base = os.environ.get("PREVIEW_URL", "http://127.0.0.1:4173")

with TemporaryDirectory() as folder, sync_playwright() as pw:
    for width in (375, 1280):
        def open_profile():
            browser = pw.chromium.launch_persistent_context(
                user_data_dir=Path(folder) / str(width),
                executable_path=os.environ.get("BROWSER_BIN"),
                viewport={"width": width, "height": 812},
                reduced_motion="reduce",
                args=["--no-sandbox"],
            )
            browser.route("https://**", lambda route: route.abort())
            page = browser.pages[0]
            page.goto(base + "/companion?sample=1")
            return browser, page

        browser, page = open_profile()
        page.locator(".c-nav [data-v=money]").click()
        page.locator(".vm-invest").click()
        page.locator("[name=capital]").fill("7250")
        page.get_by_role("button", name="Preview investment").click()
        page.locator("[data-confirm-cost]").click()
        page.wait_for_function("MMCompanionHost.guide().money.capital === 7250")
        page.evaluate("""() => {
            const h = MMCompanionHost;
            h.change(p => h.G.saveVision(p, h.knowledge, h.today()));
        }""")
        assert page.evaluate("MMCompanionHost.guide().vision.saved")
        browser.close()
        browser, page = open_profile()
        assert page.evaluate("MMCompanionHost.guide().vision.saved")
        page.locator(".c-nav [data-v=money]").click()
        expect(page.locator(".vm-card").first).to_contain_text("$7,250")
        browser.close()
        print("PASS saved vision and investment after browser restart", width)

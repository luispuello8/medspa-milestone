from playwright.sync_api import sync_playwright
import os

with sync_playwright() as w:
    b = w.chromium.launch(
        executable_path=os.environ.get("BROWSER_BIN"), args=["--no-sandbox"]
    )
    for role in ["np", "esthetician"]:
        context = b.new_context(
            viewport={"width": 375 if role == "np" else 1280, "height": 812},
            reduced_motion="reduce",
        )
        p = context.new_page()
        p.set_default_timeout(4500)
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        context.route("https://**", lambda r: r.fulfill(status=200, body=""))
        p.goto(os.environ.get("PREVIEW_URL", "http://127.0.0.1:4173") + "/assessment")
        for idx in range(10):
            if not p.locator("[data-action=continue]").count():
                break
            print(idx, p.locator("h1").first.inner_text(), flush=True)
            for g in p.locator("#app .choices").all():
                opts = g.locator("button")
                desired = g.locator(
                    f'[data-value="{role}"],[data-value="{("inject" if role == "np" else "skin")}"]'
                )
                if desired.count():
                    desired.first.click()
                elif not g.locator("[aria-pressed=true]").count() and opts.count():
                    opts.first.click()
            for select in p.locator("#app select").all():
                select.select_option(index=5)
            p.locator("[data-action=continue]").click()
            p.wait_for_timeout(450)
        p.wait_for_timeout(1000)
        print(
            "destination",
            p.url,
            "text",
            p.locator("body").inner_text()[:550],
            flush=True,
        )
        if "/companion" not in p.url:
            print(
                p.locator("button").evaluate_all(
                    "els=>els.map(el=>[el.dataset.action,el.textContent])"
                ),
                flush=True,
            )
        assert "/companion" in p.url, p.url
        assert p.evaluate("MMCompanionHost.answers().role") == role
        assert not p.evaluate("MMCompanionHost.isSample()")
        p.get_by_role("button", name="Build my service vision").click()
        p.locator("[data-v-action=know]").click()
        assert p.locator(".mmv-card.is-selected").count() >= 1
        # A newer app saves while this device's vision is open. The old tab must leave every byte alone.
        sibling = p.context.new_page()
        sibling.goto(p.url.split("/companion")[0] + "/build")
        saved = sibling.evaluate("""() => {
    const key='mm-launch-preview-v2',record=JSON.parse(localStorage.getItem(key));
    record.work.guide={...record.work.guide,v:3,futureOnly:{keep:'unchanged'}};
    const bytes=JSON.stringify(record);localStorage.setItem(key,bytes);return bytes;
  }""")
        p.evaluate("MMCompanionHost.change(plan=>MMGuide.setCapital(plan,400))")
        assert saved == p.evaluate("localStorage.getItem('mm-launch-preview-v2')")
        sibling.close()
        print("PASS real assessment to Imagine", role, errors, flush=True)
        assert not errors
        context.close()
    b.close()

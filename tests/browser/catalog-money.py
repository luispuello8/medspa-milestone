from playwright.sync_api import sync_playwright, expect
import os, json
from pathlib import Path

ORIGIN = os.environ.get("PREVIEW_URL", "http://127.0.0.1:4173")
axe_path = os.environ.get("AXE_PATH")
out = Path(os.environ.get("REVIEW_SHOTS", "design/review/candle-01-experience"))
out.mkdir(exist_ok=True, parents=True)
with sync_playwright() as w:
    b = w.chromium.launch(
        executable_path=os.environ.get("BROWSER_BIN"), args=["--no-sandbox"]
    )
    for width in [375, 1280]:
        p = b.new_page(
            viewport={"width": width, "height": 812}, reduced_motion="reduce"
        )
        p.set_default_timeout(6500)
        issues = []
        errors = []
        p.on("pageerror", lambda e: errors.append(str(e)))
        p.route("https://**", lambda r: r.fulfill(status=200, body=""))
        p.goto(ORIGIN + "/companion?sample=1")

        def axe(label, selector):
            if not axe_path:
                return
            if not p.evaluate("!!window.axe"):
                p.add_script_tag(path=axe_path)
            res = p.evaluate(
                "async selector=>(await axe.run(document.querySelector(selector),{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>({rule:v.id, nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary})).slice(0,4)}))",
                selector,
            )
            if res:
                issues.append({"screen": label, "findings": res})

        def v(action, id=None):
            return p.locator(
                ".mmv-page:last-child [data-v-action="
                + action
                + "]"
                + ('[data-v-id="' + id + '"]' if id else "")
            ).first

        def sheet():
            return p.locator(".c-layer.is-open").last

        def settle():
            p.wait_for_timeout(280)

        def tab(t):
            p.locator(".c-nav [data-v=" + t + "]").click()
            settle()

        def save():
            sheet().locator("[data-confirm-cost]").click()
            settle()

        def close():
            p.keyboard.press("Escape")
            settle()

        def money():
            return p.evaluate("MMCompanionHost.guide().money")

        p.locator(".cinema-cta").first.click()
        v("know").click()
        axe("imagine", ".mmv-page:last-child")
        v("service", "skin").click()
        v("intent", "skin|open").click()
        p.get_by_text("Choose a treatment for equipment or supplies", exact=True).click()
        p.get_by_label("Timing for Hydrodermabrasion").select_option("open")
        v("define").first.click()
        v("personalize").click()
        p.get_by_label("Filter by service", exact=True).select_option("skin")
        v("browse","skin").click()
        v("brand", "brand:circadia").click()
        v("brand-products", "brand:circadia").click()
        v("back-to-brands", "skin").first.click()

        assert p.locator(".mmv-rail.as-list").count() > 0
        v("brand-products", "brand:circadia").click()
        v("offer-detail").click()
        expect(sheet()).to_contain_text("Official product page")
        close()
        v("offer").click()
        p.get_by_label("Filter by service", exact=True).select_option("trt:hydro")
        p.evaluate(
            """() => {const h=MMCompanionHost;h.change(p=>h.G.setCapital(p,200));}"""
        )
        v("explore-model","MMV-014").click()
        v("system", "MMV-014").click()
        expect(v("system", "MMV-014")).to_have_attribute("aria-pressed", "true")
        expect(p.locator(".mmv-page:last-child")).to_contain_text(
            "Check lease payments"
        )
        axe("personalize", ".mmv-page:last-child")
        if width == 375:
            p.locator(".mmv-page:last-child").evaluate("el=>el.scrollTop=0")
            p.screenshot(path=str(out / "phone-personalize.jpg"), quality=70)
        p.get_by_role("button", name="Save and exit", exact=True).click()
        settle()
        tab("build")
        p.locator('.b-need[data-v="hydro"]').first.click()
        sheet().locator('[data-product="MMV-014"]').first.click()
        expect(sheet()).to_contain_text("$26,975")
        sheet().locator("[data-plan]").click()
        expect(sheet()).to_contain_text("$23,976")
        assert money()["committed"] == 0
        save()
        assert money()["committed"] == 23976 and money()["left"] == -2799
        close()
        close()
        tab("money")
        expect(p.locator(".vm-card").first).to_contain_text("$26,975")
        axe("money", ".m-money")
        expect(p.get_by_text("Keep the vision within reach")).to_be_visible()
        p.locator("[data-act=plan-capital]").first.click()
        sheet().locator("input").fill("10000")
        sheet().get_by_role("button", name="Preview investment").click()
        assert money()["capital"] == 200
        save()
        assert money()["capital"] == 10000
        # Test the budget states and a real amber selection against the same model detail.
        p.evaluate("MMCompanionHost.change(p=>MMGuide.setCapital(p,100))")
        p.evaluate("MMCompanionHost.openProduct('chair','MMV-027')")
        expect(sheet()).to_contain_text("Stretches known budget")
        sheet().locator("[data-plan]").click()
        axe("preview", ".c-layer.is-open:last-child .c-panel")
        save()
        assert any(x["id"] == "chair" for x in money()["lines"])
        close()
        # Ownership supplied by the questionnaire remains visible and avoids creating a new purchase.
        owned = p.evaluate(
            "MMCompanionHost.guide().shop.needs.find(n=>n.fromAnswers)?.id"
        )
        if owned:
            p.evaluate("id=>MMVisionMoney.planning(MMCompanionHost,id)", owned)
            expect(sheet()).to_contain_text("Already yours")
            close()
        # Reopen a saved vision and change the preferred machine without replacing the financed plan.
        p.evaluate(
            "MMCompanionHost.change(p=>MMGuide.saveVision(p,MMCompanionHost.knowledge,MMCompanionHost.today()))"
        )
        p.evaluate("MMCompanionFlows.candle01(MMCompanionHost,'vision')")
        p.get_by_text("Practice details", exact=True).click()
        v("personalize").click()
        p.get_by_label("Filter by service", exact=True).select_option("trt:hydro")
        v("browse").click()
        v("explore-model","MMV-015").click()
        v("system", "MMV-015").click()
        expect(v("system", "MMV-015")).to_have_attribute("aria-pressed", "true")
        assert money()["committed"] == 23976
        p.get_by_role("button", name="Save and exit", exact=True).click()
        settle()
        # The quoted-only equipment accepts an editable estimate, kept out of known costs.
        quote_only = p.evaluate("""() => MMCompanionHost.guide().shop.needs.flatMap(n=>
    n.products.filter(q=>q.price.kind==='quote' && n.state==='open').map(q=>[n.id,q.id]))[0]""")
        assert quote_only
        p.evaluate("pair=>MMCompanionHost.openProduct(...pair)", quote_only)
        sheet().locator("[data-plan]").click()
        save()
        close()
        p.evaluate("id=>MMVisionMoney.planning(MMCompanionHost,id)", quote_only[0])
        before = money()["known"]
        sheet().locator("[name=estimate]").fill("750")
        sheet().get_by_role("button", name="Preview changes").click()
        save()
        assert money()["estimated"] == 750 and money()["known"] == before
        # Restore a manageable profile then verify PDF generation and the full companion tabs.
        for t in ["journey", "build", "practice"]:
            tab(t)
            assert p.locator("#stage").inner_text()
        with p.expect_download() as download:
            p.locator("[data-pdf]").click()
        path = download.value.path()
        assert Path(path).read_bytes().startswith(b"%PDF")
        assert not errors, errors
        assert not issues, json.dumps(issues, indent=2)
        print(
            "PASS catalog, owner, lease, amber selection, funding preview, app tabs and PDF",
            width,
            "WCAG checks passed" if axe_path else "axe not run",
            flush=True,
        )
        p.close()
    b.close()

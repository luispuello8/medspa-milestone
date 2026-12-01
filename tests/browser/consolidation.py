"""Release evidence: surfaces, frozen candles and cross-tab newer-plan protection."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

base = os.environ.get('PREVIEW_URL', 'http://127.0.0.1:4173')
out = Path(os.environ.get('REVIEW_SHOTS', 'design/review/consolidation'))
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('BROWSER_BIN'))
    for width in (375, 768, 1280):
        context = browser.new_context(viewport={'width': width, 'height': 900}, reduced_motion='reduce')
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        context.route('https://**', lambda r: r.abort())
        page.goto(base + '/companion?sample=1')
        page.locator('.cinema-cta').first.click()
        page.locator('[data-v-action=know]').first.click()
        page.screenshot(path=str(out / f'{width}-imagine.png'))
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        page.get_by_role('button',name='Save and exit',exact=True).click()
        page.locator('.c-nav [data-v=money]').click()
        page.screenshot(path=str(out / f'{width}-money.png'), full_page=True)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        # Existing host opens the unchanged, frozen areas; this does not add any behavior.
        for area in ('business', 'space', 'digital', 'branding', 'suppliers', 'room', 'opening'):
            page.evaluate('id => MMCompanionHost.openArea(id)', area)
            expect(page.locator('.c-layer.is-open').last).to_be_visible()
            assert page.locator('.c-layer.is-open').last.inner_text().strip()
            assert page.locator('.c-layer.is-open .c-panel').last.evaluate('el=>el.scrollWidth<=el.clientWidth+1')
            page.keyboard.press('Escape')
            page.wait_for_timeout(250)
        # Start a real local plan, then hold a preview open while a second tab writes format 3.
        page.evaluate('''() => { const h=MMCompanionHost; localStorage.setItem('mm-launch-preview-v2',JSON.stringify({v:1,phase:'workspace',answers:h.answers(),work:{guide:h.G.begin({},h.today())}})); }''')
        page.goto(base + '/companion')
        page.locator('.c-nav [data-v=money]').click()
        page.locator('.vm-invest').click()
        page.locator('[name=capital]').fill('9000')
        page.get_by_role('button', name='Preview investment').click()
        other = context.new_page()
        other.goto(base + '/companion')
        protected = other.evaluate('''() => {const p=JSON.parse(localStorage.getItem('mm-launch-preview-v2'));p.work.guide.v=MMGuide.FORMAT+1;p.work.guide.futureField={kept:'sentinel'};const s=JSON.stringify(p);localStorage.setItem('mm-launch-preview-v2',s);return s;}''')
        page.wait_for_timeout(150)
        page.locator('[data-confirm-cost]').click()
        assert page.evaluate("localStorage.getItem('mm-launch-preview-v2')") == protected
        assert page.get_by_text('Your plan changed. Reload to review the latest amounts.', exact=True).is_visible()
        assert not errors, errors
        context.close()
        print(f'PASS {width}px: screenshots, no sideways scroll, frozen-area smoke, newer-plan cross-tab save refused byte-for-byte')
    browser.close()

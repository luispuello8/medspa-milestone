# Claude handoff | Medspa Milestone sales page and Meta

## Deployment status for Claude

Build 258 is merged on test at bc416a8 through PR #126. The [test deployment](https://github.com/luispuello8/medspa-milestone/actions/runs/49204696321) saw live 257 at 425edfc, ran tests, then stopped before Cloudflare deployment. The test workflow lacked CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID. Never paste credentials in a message or the repository.

Please sync the latest test branch, preserve any newer builds and deploy test from the authenticated local release environment with node scripts/release.mjs deploy test, or use the workflow once its test credentials are configured. Confirm /build.json and /start#take-home on test. The next app, website and social releases are separate. Do not substitute a staging URL in a live profile.

Local checks on 258 passed 1,070 Node tests, guide, parts and release validation. PR #125 was updated with 258 on the draft branch. Offline Pixel checks, twelve payment/SEO tests and four-width binder checks passed together. Keep the Pixel draft separate until verification.

## What changed

Luis wants visitors from Instagram and Facebook to see what they keep for $89. The app is a launch companion for making better decisions on the way to opening a solo suite or medspa. One payment covers 12 months. The app demo and calculator stay.

The new section on /start#take-home sits after the live demo. The binder opens to nine chapters. Each chapter has an example from a fictional solo suite. The financial example shows $150 per visit less $30 in supplies, leaving $120 toward $1,200 in monthly bills. Ten visits cover those bills before owner pay or other expenses. Examples are illustrative and never read or write a visitor's plan.

The gallery uses the existing Linen layout and drawing code for all 15 Field Kit designs. The price list, gift certificate and thank-you card are the three visible samples. Visitors can browse full previews. Exports belong in the paid app. The FAQ explains what can be downloaded before access ends.

Changed public/start.html, public/start-output.css and public/start-output.js. No change to engine 1.8.56, plan format 17, prices or payment settings. The new buy-binder CTA uses the existing data-buy handler. Keep it when merging #125. No real customer data in the samples.

## What to verify

- Run node tests/browser/start-output.cjs from the repo root. Local Chrome with network intercepted covered 320, 375, 390 and 1280 px, all chapters, both motion settings, 15 preview canvases, dismissal and the Stripe test destination. External fonts and production payments were outside this check.
- On a real iPhone and in Instagram's browser check opening motion, chapter navigation, legibility, gallery close and the return to the same scroll position. Check all designs for layout and verify the real Binder PDF separately.
- Preserve the Build 255 fixes and Build 256–257 changes. Review historical browser failures independently. No new app features.

## Paid launch dependencies

1. Public master lacked /start in this review. Test has a Stripe test link and test-only Mini Plan host. Never use test.medspamilestone.com in social bios or ads. Verify the production offer, checkout, payment webhook, access, welcome email, refund flow, free plan delivery and all calls to action before moving traffic.
2. Finish the policy pages with Luis's confirmed effective date, business mailing address, retention periods and governing state. Match the 14-day refund promise across sales page, Stripe, emails and policy. Keep secrets in Cloudflare.
3. Review draft PR #125 separately. It implements consent-gated browser events only. Verify Meta can actually receive and attribute events from the sandboxed frame. No live event proof yet. Conversions API is pending. Carry consent through the payment flow and deduplicate browser and server Purchase events with one opaque event ID per verified live payment. Do not send private plans, health details, form fields, email links or session URLs.
4. Ember portfolio owns the Facebook Page. Instagram @medspa_milestone and the Page were both selected in the composer. The dataset was connected to the ad account. Automatic website matching, automatic page/product details and automatic event setup were off at last review. Trusted domain added per Luis. Domain ownership, phone verification, payment setup and passkey status still need confirmation.
5. When the public route and live flow pass, use https://medspamilestone.com/start?src=instagram-bio and https://medspamilestone.com/start?src=facebook-page. Verify source attribution in analytics and Stripe. Do not start ad spend as part of this release.

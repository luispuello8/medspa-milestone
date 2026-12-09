# Sales page B: build spec for `public/start.html`

Status: approved by the founder on December 8, 2026 as the baseline to test. Do not redesign it. Build it, ship it to the test environment and let real visitor behavior guide the next change.

`mockup.html` in this folder is the visual reference (open it in a browser at 430px wide). Its images are crops of real app screens. The copy below is final.

## Who and what

She is an NP or esthetician opening her first facial room, arriving from an Instagram Reel or YouTube Short on her phone. The page has one job: get her to pay $89 for 12 months of the app. While scrolling she should think, in order: "That's me" (recognition), "I could lose a lot" (risk), "This would sort it out" (relief), "$89 is nothing next to that" (value).

## Rules

- Follow `CLAUDE.md` and `AGENTS.md`. The page keeps the landing palette already in `start.html` (ivory, sage, gold, blush).
- No em dashes in page copy. Plain words, about a 5th-grade reading level.
- Never invent testimonials, customer counts, ratings or results. Every number is labeled "Sample numbers."
- Only real app screenshots from `docs/builds/`. No AI-generated screens and no stock photos of people. No competitor names (no Etsy) on the page.
- Every buy button reads **Build my opening plan · $89** and keeps `data-buy`.
- Keep the existing buy script exactly: `STRIPE_LINK` is empty for now, so buttons fall back to `/assessment?src=<src>`, with the current `src` validation.
- Keep the sticky bottom buy bar.
- Images go to `public/images/start/` as `.webp`, with width and height set. Lazy-load everything below the first screen. It must be fast in Instagram's in-app browser.
- This repository is public. Nothing private goes in the page or the commit.

## Sections, in order

### 1. Hero

- Eyebrow: For NPs and estheticians opening their first facial room
- H1: Before you spend thousands opening your own spa, spend $89 making a plan.
- Sub: Know what to buy, what to charge, what you can afford and what to do next.
- Button: Build my opening plan · $89
- Bold line under it: One payment. 12 months of access. No subscription.
- Leave room for one hero photo of a real treatment room (no people). The founder will supply it. Ship without it until then.

### 2. The connected experience

- H2: See how your decisions come together.
- Card label: YOUR PERSONALIZED OPENING PLAN
- Four rows: sage number circle, title and line on the left, a real screenshot thumbnail on the right (crop the top of the phone screen; see `s1` to `s4` here).
  - 01 **Your treatments.** Choose your services, brands and equipment. Source: `docs/builds/57/services-phone.png`
  - 02 **Your menu.** Build your treatment menu and set prices. Source: `docs/builds/108/Menu-drawer.jpg`
  - 03 **Your money.** See what opening costs and what each month could leave you. Source: `docs/builds/108/Activation-today.jpg`
  - 04 **Your next move.** Follow a plan built around your opening date. Source: `public/images/start/dated-plan.webp`
- Italic serif line: Your business. Your decisions. One plan.
- Small: Real screens from the app. Sample numbers.

### 3. Financial proof, live

- Label: Step 03 up close: your monthly profit
- A small working calculator: she enters her facial price and clients per week, and sees what each visit leaves her and an estimated month. Reuse the exact math behind the app's Money > Profits screen. Find it in the shared engine and call it. Do not write a second formula. Default inputs match the sample in `docs/builds/111/profits-month.png`.
- Under it, the blurred lower half of that real screen (`calc-locked` here) with the overlay "See how your profit adds up" and the buy button.
- Caption: A real screen from the app. Sample numbers: includes supplies and the bills you enter, not taxes or owner pay.

### 4. Everything you get for $89

A check list:

- **Your personalized opening plan.** Know what to work on each week, dated back from your opening day. It adapts if your date moves.
- **Profit calculator.** What each visit leaves you, and your month by day, week or month.
- **Your treatment menu.** Services, prices and supplies in one place.
- **Compare your options before you buy.** Skincare line, booking app, bed, insurance.
- **Supplier steps.** Apply, order and check deliveries, with messages already written.
- **Room and space checklists.** What to ask your landlord before you sign.
- **Opening inventory.** What you have, what you still need, what it costs.
- **Business and safety setup.** Licenses, insurance and records, step by step.
- **Your Launch Blueprint.** A PDF to share with your partner, lender or adviser.
- **12 months of access.** One payment, no subscription.

Check every item against the current app before shipping. If one is not built, flag it to the founder. Do not silently drop or reword it.

### 5. Why now (blush band)

**Do it before you sign.** Know your numbers before you sign a lease or buy a machine.

### 6. Get started in minutes.

1. **Pay $89.** One tap with Apple Pay.
2. **Use your email.** It becomes your login. No password to make up.
3. **Open the app.** Your plan starts right away, on your phone.

These three lines are only true once checkout and email sign-in exist. Until then, list it as open in the handoff.

### 7. Comparison

One card:

- H2, centered: More than a template.
- Sub: A plan that changes as your business takes shape.
- Table, columns **Basic PDF planner** and **Medspa Milestone**:

| Row | Basic PDF planner | Medspa Milestone |
| --- | --- | --- |
| Opening checklist | ✓ | ✓ |
| Personalized treatment menu | – | ✓ |
| Live startup budget | – | ✓ |
| Profit calculations | – | ✓ |
| Guided product decisions | – | ✓ |
| Adaptive opening timeline | – | ✓ |
| Tracks your progress | – | ✓ |
| Updates as you make decisions | – | ✓ |

- The "–" is a light gray short dash with `aria-label="Not included"`. It is not an em dash. Make it a real `<table>` with header cells.
- Price panel: **$89** (large serif). One payment. 12 months of access.
- Buy button, then small: Your business. Your decisions. One plan.

### 8. Why we built this

- Label: WHY WE BUILT THIS
- H2: Opening your own business shouldn't mean figuring everything out alone.
- Medspa Milestone was born from seeing how many decisions go into opening an aesthetics business. Choosing products, comparing software, understanding costs and knowing what comes next.
- We wanted to bring those decisions together in one place.
- Italic: From uncertainty to clarity.

### 9. Questions

Keep the current `<details>` answers in `start.html`, and add:

- **How long do I keep access?** 12 months from the day you pay. One payment, no subscription.
- **Is it for injectors?** Use the current wording if one exists. Otherwise ask the founder before writing it.

### 10. Final call

- H2: Open with a plan, not a guess.
- Buy button.
- Small: One payment · Works on your phone · No patient data
- Small: We guide your launch. Your board, lawyer or adviser confirms licensing, legal and tax questions.

## Done means

- `public/start.html` matches this spec and the mockup at 375px and 430px wide, with no horizontal scroll.
- No em dashes in the page, and a reading-level check run on the copy.
- Every buy button goes to `/assessment?src=...` while `STRIPE_LINK` is empty.
- Lighthouse mobile performance checked and reported.
- Shipped to the test environment per `docs/working-agreement.md` and logged in `docs/deploys.md`. Production is not touched.
- Five lines appended to `docs/handoff.md`.
- Screenshots of the built page saved under `docs/builds/<n>/` for founder review.

## Next, separately (not part of this page)

1. A live Stripe Payment Link for $89, set as `STRIPE_LINK`.
2. After payment: email sign-in, so her email becomes her login with no assessment required first.
3. Page-visit and sale tracking by `src`.
4. Promoting the current build to production.

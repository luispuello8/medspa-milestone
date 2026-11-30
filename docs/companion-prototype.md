# Companion prototype

**Branch `claude/companion-vision`, started November 29, 2026.** A design-led preview of what the guided app could feel like. It is an experiment beside the working app, not a replacement, and it is not on production.

Open it at `/companion` (`npm run dev`, then `http://localhost:4173/companion`).

## The idea

Her road to opening is a staircase of candles rising to a star, the same shape as the logo. Each stair is one part of opening: her menu, business, space, digital, branding, suppliers, room. The star is opening day. A candle lights when that part is done, and the scene gets warmer as more are lit. Under the road sits one next move, never a list of fifty.

Three places: **Today** (the road and her next move), **Money** (her monthly cost and how many treatments cover it, live as she types or drags), **Practice** (every choice she has made or still has to make).

Four flows open over them: the launch menu one service at a time; a decision that asks what it needs, recommends with the reason, and then shows what the choice set in motion; steps one at a time with what comes next; and the moment a candle lights.

## What is real and what is not

Real: every word, option, advertised price, step and date comes from `launch-guide-knowledge.js` through `MMGuide`. Recommendations, unlocks, dates, readiness and the break-even figure are the working logic, unchanged.

Not real yet: it keeps its own copy of progress under `mm-companion-preview-v1` and never writes the working plan (`mm-launch-preview-v2`), which it only reads once to copy her answers. "Ask us to set it up" sends nothing. There is no sign-in. Calendar, paperwork, inventory, team and the PDF are not redesigned; Practice links to the working app for them. With no saved plan it opens on Emma, a made-up nurse practitioner.

The same list is shown to the visitor behind the "Design preview" button.

## Files

| File | Job |
| --- | --- |
| `public/companion.html` | The page. Loads the guide content and logic, nothing else from the working app |
| `public/companion-logic.js` | Pure helpers: the road, the headline, what a choice changed, minutes left, break-even pace, the Practice shelf |
| `public/companion.js` | Screens, flows, layers (closed by the phone's back gesture) and motion |
| `public/companion.css` | The look. Tokens follow `DESIGN-SYSTEM.md` |
| `tests/companion.test.mjs` | 11 tests on the logic and on the two promises above |

Nothing in the working app, the assessment, the PDF, the engine or the server was changed.

## If this direction is adopted

Wire it to the saved plan and accounts instead of its own copy, bring calendar, paperwork, inventory and team into the same design, and replace the old workspace screens rather than keeping two apps.

## Second direction (November 29, 2026, Mobbin research)

Lu's brief: a companion that helps her do the work, not one that assigns it. Four places now:

- **Today** (companion): what we prepared for her, one rail of three (next move, her opening list, her money), then "Worth a look" (only insights computed from her plan: date at risk, paying twice for booking, items waiting on a quote, promotions), then what is already behind her.
- **Journey**: the candle staircase, milestones ahead with dates, and every decision grouped by area.
- **Build**: her opening list, made from her services (services and equipment records) and what she owns. Each item opens the checked options; each option opens a detail sheet with regular price, promotion kept apart, the date it was checked, what to check before buying, supplies it uses, and a link to the company page. Add to plan, mark bought (with what she paid), and it moves into "In your practice".
- **Money**: what she can invest, spent / planned / left, everything still unknown named, her plan line by line, each month (subscriptions from her plan plus her own bills) and break-even.

Rules the code keeps (tests in `tests/companion-shop.test.mjs`): regular price is the baseline; a promotion is never the budget; a quote-only item is "Unknown", never zero; a service moved to later takes its purchases out of the budget; the overlap warning only uses features recorded on the vendor's own page.

Data: `public/companion-catalog.js` is generated from `knowledge/research/vendor-ledger.json` by `node scripts/build-companion-catalog.mjs`; a test fails if they drift. Pictures are line drawings: we have no product photos we may use. Room items without checked prices (lighting, stool, trolley, storage) have no options yet.

Mobbin references: Headspace Today (prepared path), Target and Walmart registry checklists (Babylist is not on Mobbin), Lemonade (line illustrations), Monarch budget (summary bars, unbudgeted folded away), Airbnb listing (sticky price bar, crossed-out price), Duolingo lesson flow (one moment, one Continue), Revolut subscriptions.

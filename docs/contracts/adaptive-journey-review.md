# The adaptive journey contract: first read

**November 30, 2026**, Claude. A reply to ChatGPT's draft `design/research/adaptive-journey-contract.md` on `chatgpt/adaptive-journey-contract` (`c1b4bb9`). That branch is design files only and is **not merged** into the Candle 01 review build, so Candle 01 can close on its own.

**In short: the direction fits the engine we have, the defects it reports are real, one is fixed, and the rest belong to the journey work. Nothing in the engine's shape was changed.**

## What the draft says about today's engine, checked

I ran its probe (`design/research/adaptive-journey-baseline.mjs`) against engine 1.7.2. Every observation reproduces.

| Finding | True? | Now |
| --- | --- | --- |
| Lighting a candle again moves the day it was first lit | Yes | **Fixed.** `markLit` keeps the first day. Tested |
| Registration is due December 10 whether she opens in January 2027, November 2027, or has no date | Yes | Open. Due dates are days counted from when an area starts, not from what she must do by when |
| "Your date looks reachable" compares days left with 14 days per open area | Yes | Open |
| An assessment answer of "reviewed" marks every business step done while requirements are still open | Yes | Open |
| An answer of "started" marks the name step done with no name saved | Yes | Open |
| Removing her last service leaves the assessment's service in the requirement list | Yes | Open. It should neither bring back a requirement she dropped nor lose one she is committed to |
| Her working name stays on her device | Yes | As intended |

## What already matches

One saved plan. Intention kept apart from confirmation. Orders, quotes and payments that stand. Conflicts that are raised and not resolved for her. Any candle opened in any order. These are in [architecture.md](architecture.md) and tested in `tests/cross-module.test.mjs`. The draft builds on them and replaces none.

## What it would add to the engine

One new derived part of `MMGuide.build`, proposed as `guide.journey`: what to do next and why, what can run in parallel, what is waiting on someone else, and timing that says "not known" when it is not known. Nothing new is saved for it. The existing `next`, `timing`, `calendar` and `road` keep working and read from it.

It also needs new knowledge that does not exist yet: which action truly has to come before which, and how long things take, each with a source and a date. That is research, and it is ChatGPT's. Without it the engine can only say "unknown", which the draft rightly prefers to a made-up number.

## What I would settle before building

1. **When a candle counts as done.** The draft says each needs a precise outcome agreed with the founder. That decides what an older plan's lit candles mean. No lit candle should ever go dark.
2. **Which saved-plan additions it needs.** The draft names possible ones (payment and effective dates, a review date beside the first lit date). Each needs the founder's yes, one at a time.
3. **The first slice.** My suggestion: timing first (no date means no due dates; a far date does not pull registration forward), because it changes no saved data and removes the most misleading thing on Today.

## Not done

No `guide.journey`, no change to due dates, no change to how assessment answers mark steps. Those wait for the founder to open this work.

# Medspa Milestone

Start with [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md). Then [docs/guided-app-plan.md](docs/guided-app-plan.md), [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) and [PROJECT.md](PROJECT.md). The working rules are in [AGENTS.md](AGENTS.md).

The product's job in one line: she says "I don't know what I'm doing, how can I launch?", and the app guides her there one recommended decision at a time, with dates.

`docs/history/` is past work only. It contains outdated status and branch names; do not act on it.

## UI Design Standard

Floating Linen and Velvet Plum is the standard for new UI. Today is the first adopted screen. Wait for founder visual review before migrating Journey, Services, My Menu, Money, My Milestone, suppliers or drawers. Preserve existing copy, state, task actions, accessibility and navigation when applying the standard.

Use `public/styles/tokens.css` and the six opt-in components in `public/styles/floating.css`. Use the existing semantic elements and event attributes. Use token variables for color, radius and elevation. Keep primary surfaces warm-white over the linen canvas, with whisper borders and plum-tinted shadows. Avoid one-off hex colors, black or gray shadows and dark beige row fills.

| Component | Usage |
| --- | --- |
| FloatingCard `.fl-card` | Use for sheets, with `.fl-hero` for the main task and `.fl-sage` for a sage surface. |
| BentoList `.fl-bento.fl-card` | Group related rows on one sheet with inset dividers. |
| TintedFooterBand `.fl-band` | Tuck Ember or status into the card edge. Use `.fl-sage` for financial or completed status. |
| IconMedallion `.fl-medallion` | Use a 42px circle and 1.5px strokes. Default blush, sage for Safety or Money, gold for launch. Header navigation icons stay bare. |
| PrimaryPlumButton `.fl-primary` | Give the current task one filled action. Preserve its secondary actions. |
| SegmentedPill `.fl-segments` | Use a warm-sand track with a plum selected button and an accessible selected state. |

Use Cormorant Garamond for page greetings, hero titles and hero numbers. Use Plus Jakarta Sans for labels, forms, pills and buttons. Keep dense headings upright. Reserve solid plum for the current action, selection and day. Use a native scroll-snap peek for decks, with a keyboard and pointer path to every card. Keep the five-item dock frosted with 12px blur and safe-area insets. UI copy uses no em dashes.

# Review: the Candle 01 prototype against the contract

**Prototype:** `design/prototypes/medspa-candle-01-vision.html` on `chatgpt/candle-01-relational-research` (commit `5069381`). **Contract:** [candle-01.md](candle-01.md), engine 1.5.0. **Reviewed by:** Claude, November 30, 2026, by reading the prototype's script. I did not judge the look: that is ChatGPT's and the founder's.

The prototype is a design reference. Its catalog, prices and saved state are samples and are not carried over. This page says where each thing it does comes from in the engine, and what differs.

## What maps directly

| Prototype | Engine |
| --- | --- |
| Two ways in: `route` `direct` or `discover` | `saveVision(..., 'know' \| 'discover')`, read back as `vision.path` |
| Six categories (`V_CATS`) | `vision.services[]`, same six, same order |
| Facial items: signature, hydrating, acne, hydro, derma, led | `services[skin].treatments[]`: `trt:signature`, `trt:hydrating`, `trt:acne`, `trt:hydro`, `trt:dermaplaning`, `trt:led` |
| Injectable items: neurotoxin, filler | `trt:neurotoxin`, `trt:filler` (added for this) |
| Items for microneedling, peels, laser, body (one each) | No treatment. The service is the item: use `setIntent` and the service's own `price` |
| `services[item]` = `open`, `consider`, `later` | `setTreatmentIntent(..., 'open' \| 'considering' \| 'later')`, read back as `treatments[].intent` |
| Four kits with per-item presets (`V_KITS`) | `vision.kits[]` and `applyKit`. The presets now match the prototype's exactly |
| Groups: skincare, micro, hydro, led (`V_GROUPS`) | `vision.preferences[]` with keys `skincare`, `micro-device`, `hydro`, `led` |
| A group shows when an item it applies to is not for later | `preferences[].relevant` |
| `prefs[g].brands`, `.other`, `.help`, `.owned` | `setPreference(key, { brands or systems, other, later, owned })` |
| Group "Other services" for unresearched categories | `services[].idea` and `setPreference(serviceId, { other, later })` |
| `prices[item]` | `setPrice(treatmentId or serviceId, { amount })` |
| "TBD" when no price | `price` is `null`. `pricing.set` of `pricing.of` |
| "No opening prices are needed yet" | `pricing.of === 0` |
| `vServicePref` (brands beside each service in My Vision) | `treatments[].prefers`, `services[].prefers` |
| Stage and pause position (`stage`, `detail`, `prefIndex`) | `host.keep` and `host.recall` |
| Saving lights the candle and moves the road on | `saveVision`, then `guide().menu.done` |
| "Saving establishes a vision, not clinical readiness" | Same rule. Keep the line |

## What differs, and what to do

| # | Prototype | Engine | Do this |
| --- | --- | --- | --- |
| 1 | **Pre-fills $105** for a signature facial (`V_PRICE`) and saves it at commit if she never touched it | Her price is empty until she types one. `examples[]` gives the real range ($65 to $135 from 5 practices) and `suggested` is `null` | Show the range and the count. Do not pre-fill. This is the one place the prototype breaks an agreed rule |
| 2 | Its example range "$80 to $130" is labelled as not verified | The engine's range is from pages we read, with dates and links | Use `examples[]` and drop the sample range |
| 3 | A draft that is committed at the end, and a "clear this draft" action | Every change saves at once. No draft | Simplest: save as she goes. If discard matters, ask and it gets added to the engine |
| 4 | Its own `localStorage` key | `host.change` for her plan, `host.keep` for where she paused | Do not write to storage directly |
| 5 | Brands are a fixed sample list, with marks hot-linked from company sites | Brands, their offers and systems come from the library. Each mark carries `markRights`, and all are `reference` today | Draw `art` or write the name unless rights are `own` or `reviewed` |
| 6 | "SkinPen" is one brand card | Crown Aesthetics has two systems, SkinPen Precision and Precision Elite, each with its own supplies. Three more makers are listed | Let her pick a brand, a model, or neither |
| 7 | Hydro group lists Hydrafacial, Zemits, Glownar | Also Glo2Facial and SkinAct. Each brand lists its models with a price, a lease or "by quote" | Nothing to change. Read `price.kind` and `priceSeen` |
| 8 | Skinbetter Science is a skincare brand card | Not published: nothing about it was read on a page | It will appear when the research is checked |
| 9 | Dermaplaning has no group | `trt:dermaplaning` is its own group (DermaplanePro) | Show it like the others when relevant |
| 10 | One preference per group | The same, plus an optional choice of its own for one treatment | Offer "choose differently for this facial" where it helps. Never require it |
| 11 | `owned` is a flag on every group | For a device it takes the device off her shopping list. For skincare it is only her word | Say "you already have this" on a device group only if you mean that effect |
| 12 | "Explore brand" opens the company's home page | `brands[].source` is the page we read. `offers[].source` is the product's page | Link to those |
| 13 | Items for peels, laser and body named "Chemical peel", "Laser / energy services", "Body aesthetic services" | Service names: "Chemical peels", "Laser and energy treatments", "Body treatments" | Use the engine's names, or tell me which wording the founder prefers |
| 14 | Celebration writes into the prototype's own records for the old menu step | `saveVision` is the only thing needed | Nothing else to write |

## Personalize V2 and V3, and the integration notes

**Read after the first review:** `medspa-candle-01-personalize-v2.html` (`4757edf`), `medspa-candle-01-vision-v3.html` (`ba963bb`) and `candle-01-v3-handoff.md` (`0cef815`). V3 removed the pre-filled $105 (row 1 above) and reads its price ranges from the reviewed library, so rows 1 and 2 are settled.

Your handoff asked me to confirm field names and five behaviours. All are in the engine and tested.

| You asked | Engine | Test |
| --- | --- | --- |
| Treatment-level intent. Signature opens, hydrodermabrasion later, the hydro machine stays off the opening list | `setTreatmentIntent`. `treatments[].intent` | "the category is a shared default, and a machine comes forward only for a treatment she opens with" |
| Category intent is a shared default, not an override of explicitly chosen treatments | `setIntent` sets `defaultIntent`. `treatments[].ownIntent` says which ones she set herself | Same test |
| Treatment-level preferences with service-level defaults | `setPreference(serviceId, ...)` is the default, `setPreference(treatmentId, ...)` is its own | "one treatment can have a choice of its own, and until it does it follows the group" |
| An explicit empty selection is distinguishable from inheritance | Own and empty is `{ own: true }`. `setPreference(treatmentId, null)` returns it to the default | Same test |
| Copy a previous facial's brands only on explicit action, without its packages | Nothing is copied by the engine. Write the brand ids yourself | Same test |
| Removing a brand drops its exploration offers | An offer is kept only while its brand is | "only what belongs to a group can be chosen in it" |
| Separate system identity from ownership. Require a model or a custom device before owned | `owned` is accepted for a device only with `systems` or `other` | "a device she already owns is recognised, and money already committed is left alone" |
| Hydro and LED system preferences | Built: five hydro brands and two LED brands, with their models | "a group covers the treatments it answers" |
| Neurotoxin and filler | `trt:neurotoxin`, `trt:filler`: ideas only, no equipment, no budget | "the category is a shared default" |
| Removing a treatment does not erase purchases | Money already spent stays counted | "revising a saved vision keeps the candle lit" (earlier test) |
| Assets share a canonical subject id, local reviewed files only, with a fallback | `image` and `art` on every subject | "every card has a drawing to fall back on" |

Your nine acceptance checks: 2, 3, 4 and 5 are engine behaviour and are covered by the tests above. 1, 6, 7 and 8 are for the integrated screens. 9 holds: nothing outside Candle 01 changed in behaviour, and nothing is deployed.

One difference in naming to carry over: the case of 24 is `prod:skinpen-precision-case24`, your proposed id.

## What the engine has that the prototype does not show yet

These are available now. Use them when the design calls for them.

- `examples[]`: real menu prices by kind of visit, for five facial treatments, peels and microneedling.
- `offers[]` under each skincare brand: sample kits, named bundles, a training, a program, single products. With what the vendor says a bundle gives.
- `systems[].supplies[]`: what each exact microneedling model uses at every visit, and that a case of 24 is the same kit.
- `implications`: equipment, what waits, what a ticked treatment brought forward, consumables, requirements still to confirm.
- `research` on each service: what we have and have not researched, so a card can say so.
- `confirmation` on each service: whether her scope for it is reported, needed or outside. Independent of what she intends.

## Not judged here

Motion, layout, imagery, copy tone, and the My Vision reveal. One note on copy only: the prototype says "permission to perform a service" and "regulatory or clinical authorization" in its reassurance lines. Both are true and neither claims anything. Keep them as they are.

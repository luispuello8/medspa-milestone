# Vision into the finished opening menu

Status: founder-directed interaction and brand handoff for the MMGuide owner. The seven screens end with the locked menu. This supersedes the ready banner and automatic first-save lock used in Build 110 and the compact financial summary proposed in PR #69.

[Seven-screen storyboard](storyboard.html) · [Finished menu at phone width](finished-menu.png)

## What the founder sees

1. Candle 01 celebrates her saved opening family and actual chosen products and devices.
2. Open that family directly. Use one family dropdown and keep Treatments, Add-ons and Packages visible across the picker.
3. Selecting a treatment reveals its editable price in that row. Keep both prices while switching filters and save the batch together. Keep the batch editable until she explicitly locks it.
4. A treatment's details show linked items under **From your Vision**. An optional LED enhancement has its own opt-in and editable price.
5. An optional package refers to a treatment she already saved. Show quantity, total package price and effective visit price.
6. Review treatments, enabled add-ons and packages in one compact view. **Lock my menu** is the completion action.
7. Stay on the finished menu. Use the existing Ember unlock/edit interaction. The endpoint contains her offerings, their prices and any package visit counts. Per-visit expenses, opening/monthly estimates, contribution and profit calculations belong in Money, accessible from the normal navigation.

Apply the companion’s actual wordmark and Ember art, warm cream, rose actions and selections, sage confirmations and champagne candle accents. Use the guide’s product labels and resolved pictures, including the existing labeled illustration fallback. In the example, Circadia Nourish Cream Cleanser, Circadia Cocoa Enzyme Mask and Celluma PRO Series 2 are saved opening picks. The pictures in the storyboard are category illustrations. The prices are sample founder inputs.

## Engineering handoff

| Connection | Existing entry point | Required behavior |
| --- | --- | --- |
| Vision → picker | `guide().vision.services`, `vision.collection.byService`, `MMGuide.suggestions` | Read the current opening selection by ID. Match relevant products to researched treatment roles. For the example, show the selected cleanser and exfoliant. Keep ambiguous alternatives editable. A missing match stays unfilled. |
| Picker → offerings | `public/companion/menu-quick-add.js`, `MMGuide.setOffering` | Save her labels, amounts, minutes and chosen product links for both treatments in one update. Inspect the current one-item fallback in `newTreatment`: a single unrelated item must not become a facial ingredient. Protect her deliberate substitutions and removals across reload and subsequent Vision edits. |
| Optional LED | `MMGuide.addOnOptions`, `useInOffering`, existing enhancement/upgrades paths | Offer the selected device through a compatible enhancement. Persist the opt-in and its own price. Keep the base facial price independent. A device only marked for later must not be prefilled for opening. |
| Package → treatment | `public/companion/facial-draft.js`, `setOffering`, package `includes` | Store the existing offering ID and quantity. A three-visit package for $255 shows $85 per visit. Resolve names and availability from the same offering. A removed component needs review. |
| Review → lock | `public/companion/treatment-menu.js`, `completeMenu`, `unlockMenu` | Move the first-batch completion call out of quick-add into explicit review. Only a successful lock completes the menu. Preserve pre-existing locked plans, write permissions, edit/relock and separate Money review state. |
| Locked menu → shared plan | `MMGuide.menuPreview`, connected candles, Money, Today and Blueprint | Read the same persisted IDs and lock state on every surface. Money reads the base price and known per-visit costs when opened independently. Completing a menu does not mark Money reviewed. |

## Acceptance on the integrated build

- At 375 × 812, start from Vision, price $95 and $165 in their own rows, switch filters, return and save once. Reload with both treatments still editable. Canceling a draft makes no writes.
- With the example skincare and LED selections, check the exact product names and IDs in the facial. Compare a fresh plan without the exfoliant or LED. Confirm that the omitted item is absent and edits survive reload. Plan choices, not illustration filenames or sample prices, drive the UI.
- Enable LED at +$25 and create the three-visit package. Verify that the $95 base and $255 package stay intact. Reopen the package and verify its saved treatment ID and quantity.
- Lock and reload. Verify the final branded menu, appropriate read-only/edit affordance, unchanged Money review and correct Today milestone. Compare Vision, Money and the Blueprint with that same saved offering. Editing and relocking must preserve explicit prices, supply costs and links.
- Test the seven screens at phone and desktop sizes, including keyboard access, reduced motion and an already locked plan. Update the previous browser expectation that saving the first priced treatment immediately locks the menu or leads to Profits.

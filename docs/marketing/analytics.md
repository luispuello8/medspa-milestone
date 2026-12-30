# Guide analytics and attribution

Build 207. The guides use the site's existing Umami counts (`public/mm-analytics.js`): no cookies, no personal details, nothing she types.

## Events

| Event | When | Data |
| --- | --- | --- |
| `guide_view` | a guide page opens | guide |
| `demo_start` | her first tap or keystroke in a demo | guide, demo |
| `demo_interaction` | each answer, number or months change, or printing the checklist | guide, demo, action or step (never the number she typed) |
| `demo_complete` | the tour's last question answered, or three numbers changed in the compare | guide, demo |
| `related_guide_click` | a related guide card or a guide link in the text | guide, to, place |
| `guide_cta_click` | a buy button on a guide (header or final) | guide, place |
| `guide_question_start` | her first touch of the "Ask Luis a question" form (Build 351) | guide |
| `guide_question_sent` | the form was accepted and the confirm email is on its way | guide (never the question, the name or the email) |
| `guide_club_start` | she touched the Future Founders Club invitation under the question box | guide |
| `guide_club_sent` | the invitation was accepted and the confirm email is on its way | guide (never the email) |
| `guide_video_play` | the first time she plays the short film inside a guide (once per page view) | guide |
| `cta-click` (existing) | a library card on `/start` | button: library-guide |

Every event also carries the visit's `src`, the device (phone, tablet, desktop), the host and the page, as all site events do.

## From a guide to a purchase

Each guide's buttons go to `/start?src=<cta.src>` (for example `guide-suite-rental`). `mm-analytics.js` keeps that `src` for the visit, and `/start` carries it to checkout, so `checkout-start` and `purchase` (docs/funnel-tracking.md) carry the guide that sent her. To see which guides lead to purchases: in Umami, filter `purchase` by `src` starting with `guide-`.

A newer `?src` replaces the older one within a visit: a visitor who came from Instagram and then tapped a guide's button counts for the guide. That is on purpose: the guide is what sent her to buy.

## Not tracked

What she types in a demo, her email, her name, any answer text. The demos run in the page and save nothing.

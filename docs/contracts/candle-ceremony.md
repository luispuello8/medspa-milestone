# Shared cinematic candle ceremony

Base: chatgpt/candle-01-review-fixes (477d115731ef2ceb7ee4e532be8d3dd83b52a90c). No merge, deployment, knowledge or engine changes.

## Experience
The first explicit successful saveVision starts the Candle 01 ceremony. The business state is already saved before the visual sequence begins. The sequence is presentation only:
- 0–0.7s: dark room and unlit wick arrive.
- 0.72–1.3s: small ignition spark.
- 0.94–1.79s: flame grows from the wick; warm light illuminates wax, room and pedestal.
- 1.65–3.42s: milestone label, founder message and description fade up.
- 3.18–4.08s: staircase and actual engine-derived lit count reveal; next milestone is shown if the road reports one.
- Camera pullback ends at 4.5s; subtle flame sway settles by 5.25s. No endless animations or confetti.
- Continue my journey returns to the existing Journey view and existing road state. View my vision returns to the saved editorial collection.
- Both navigation actions remain available throughout. Skip animation immediately shows the final lit scene. Reduced-motion preference shows the final scene at once, including if enabled during the ceremony.
- An optional soft original four-tone Web Audio cue is silent by default. Explicit Play soft sound starts it; it can be stopped, is finite and closes on dismissal, navigation, pagehide or hidden document. No external audio, autoplay or background playback. Unsupported audio is nonblocking.

The artwork is original layered SVG (wax shading, melted top, wick, flame gradients, soft glow, pedestal and lighting), not a photographic or recorded video. Actual perceived realism, mobile fit, animation smoothness and audible quality require real-browser visual/listening review.

## Module boundary
- public/companion/candle-ceremony.js: window.MMCandleCeremony.render(host, {kicker, heading, description, note, road, actions}) and mount(page, layer, host). Caller passes escaped presentation data via host.esc; actions is trusted markup produced by the caller's action helper, not user input. Render reads the supplied road, never computes completion. Mount returns an idempotent disposal function. Module owns only presentation and transient audio.
- public/companion/candle-ceremony.css: scoped full-panel scene, finite animation, responsive artwork and accessible controls.
- Candle 01 views pass the current host.logic.road(host.guide()) and personalized milestone copy.
- Candle 01 controller mounts only after the existing first-save completion path, disposes when leaving, and resumes at review instead of replaying. No new storage, network calls, catalog, engine or plan arithmetic.
- Future candles can reuse the same component with their own milestone message and existing successful engine completion callback. Do not migrate the other six frozen candle screens until their own review. Their legacy ceremonies remain unchanged.
- Existing close/sheet/history/keyboard focus and Journey navigation use the companion host.

## Validation
Fetched committed MMGuide 1.7.0, generated knowledge, companion logic and both updated test files. Ran both targeted suites in an isolated JavaScript assertion harness: 23 test cases, 361 assertions, zero failures. Includes actual first candle lit state, true road count, first-save vs reload/revision, both reopening paths, escaped milestone copy, unique SVG IDs, reduced motion, opt-in audio, finite scheduling, unavailable audio, cancellation during resume, stop/close cleanup, hidden document, pagehide and layer dismissal. Audio uses mocked Web Audio; no actual listening test. Source syntax is exercised in the harness. No actual npm full suite or guide:check run in this session.

## Final review
Fable/Claude: reconcile with the latest reviewed branch; run npm test and npm run guide:check, then real browser at 320, 375, 1280 px and reduced motion. Verify the wick begins unlit, flame blooms from wick, camera movement is gentle, copy is legible, exact first candle lights, real staircase agrees, controls visible during reveal, short/long viewport fit, skip, keyboard, repeated Continue, close/Escape/Back, optional audio in actual browser, and no replay after reload/revision. Verify other candles, PDF and assessment unaffected. Test actual phone and assistive technology if available. No production deployment without founder approval. Candle 02 work can now use this presentation contract without changing completion semantics.

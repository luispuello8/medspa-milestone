# Field Kit 237: review notes for Claude

Source-inspected at 0e415c9451a39686e5bea0582e714e2d5ee35dec. No live browser claim. The test branch now contains the local canvas export, not just the design prototype. Preserve that implementation and its privacy contract.

## Finish before review

1. Match the eight sample compositions in design/field-kit/samples/reference-layouts.json. The sample PNGs are exact downsampled copies, not production art. Render real gallery thumbnails from the final local renderer and demo data. Do not ask Luis to review each resource individually.
2. **Terms confirmation stale on edit:** public/companion/field-kit.js retains agreed[id].termsReviewed and readyToAnnounce after an input changes. Reproduce: fill policy, check review, change fee/notice; check whether export remains enabled. Reset the relevant confirmation whenever the confirmed data changes, including a shared booking URL changed in another resource. Do not reset unrelated documents. Soft opening confirmation text says booking link works although soft opening has RSVP, not booking URL; use context-specific copy.
3. **Long text can run off the page:** cardPage and socialPage sum blocks, then draw even when total exceeds available height. documentPages may truncate long treatment names and not split a single very long policy section. Stress with 100-word gift terms, long provider intro, long RSVP and a long unbroken URL. Require a clear shorten/edit message rather than silent clipping, truncation of a service name or export with invisible terms. Keep readable font sizes. Ensure output is exactly what she saw.
4. **Check QR quiet zone:** qrDraw paints dark modules over the sheet. Confirm the matrix from MMPdf.qrMatrix includes a 4-module quiet zone or add it explicitly; round-trip decode exported PNG/PDF at print size. Keep 106-char limit honest, avoid remote QR service.
5. Check sample/real state isolation, returning founder, browser back, iPhone Save to Files/share, clipboard and actual downloads. No network, no new storage. The typed-field device persistence question remains Luis's decision; do not build it without approval.

These are code-inspection findings and reproduction cases, not claims of a completed live browser audit. No owned runtime files touched. Real-device testing and full app regression belong to the integrated build.

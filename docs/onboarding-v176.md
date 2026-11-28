# Onboarding v176

This pass keeps the welcome-first five-screen flow and the existing warm palette, small shared wordmark, compact 136px primary action, optional feature handoffs and completion marker.

## Page control

The page control now uses a compact 112 × 44px group with five evenly spaced round dots, a dark current dot and a translucent rounded background. Its active position follows the native horizontal scroll offset; tapping an individual dot jumps to that page. It has no range input, scrubber or custom gesture interception. The vertical content scrollbar stays thin for smaller screens.

## Illustration composition

- Welcome: the existing waving Cò Vàng is surrounded by a fine illustrated orbit and four named feature stickers.
- Daily life: the SVG meal illustration now includes a shaded ceramic plate, egg, vegetables and cutlery. Clothes, home and documents each have an individual SVG miniature instead of a generic glyph.
- Money: a larger existing 3D wallet illustration balances a readable rent example, with three correctly aligned branches for ledger, savings and bill splitting.
- Work: a larger existing planner illustration and a layered paper backdrop lead to the two actual destinations, tasks and calendar.
- Coach: a larger established mascot, an open conversation composition and a separate incident-guidance card.

All illustrated examples remain decorative, clearly labelled where sample data is shown, and contain no functional record-writing controls. The existing PNG/WebP assets and brand pixels are unchanged.

## Motion

Scene entrances begin after horizontal scrolling settles. The illustration, foreground object, text and related tools appear in a short ordered sequence. Money and work have different object entrances; conversation bubbles have their own timing. A shallow foreground parallax follows direct scrolling. All animation sequences finish once, without loops, timers or automatic paging. Navigation remains immediately available.

System and app Reduce Motion settings disable entrance animations, light sweeps, transitions and both parallax layers. Native paging becomes immediate under those settings.

## Verification

TypeScript, the onboarding and app-navigation checks, DOM-only native scroll interactions, scoped stylesheet parsing, responsive geometry checks and production archive validation are used for this update. They do not establish visual correctness in Safari or on a physical iPhone. The supported browser control is unavailable in this environment; no alternative browser automation or local preview server is used.

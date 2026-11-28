# Onboarding v178

The shared navigation now uses a passive progress bar directly beneath the logo and Skip row. Its visible 01–05 counter and accessible progress value describe the current screen; its fill follows native horizontal scrolling. Page-dot buttons and slider controls are removed. Back, Next, keyboard paging, native swiping and the feature shortcuts remain available.

The main Explore/Next/Start button expands into the available footer width. It occupies the full row on the welcome screen and shares a row with the 48px Back button on subsequent screens. It is 52px tall normally and 48px tall on shorter screens.

## Screen updates

- Welcome: the heading includes “Chào mừng đến với ứng dụng”. An arched backdrop, a grounded illustration, light curved accents and feature stickers with different proportions frame the existing waving Cò Vàng.
- Money: the decorative underline below the amount is removed. The ₫ unit aligns on the amount's baseline. The per-person bill example is replaced by a quick-expense card for meals, transport and shopping.
- Work: both illustrative checklist rows have check symbols. The first check draws from 650–970ms; the second box begins filling at 1150ms and its check draws from 1250–1570ms. The task/calendar connections follow after both marks. Both boxes stay empty until the scene settles. These are decorative animations and do not write user records.
- Coach: CoachPreview and its 41 scene-specific layout rules remain the v175 composition. The common header and footer receive the shared navigation changes.

System and app Reduce Motion show the settled illustration without animated checking, sweeps or parallax. Controls remain usable during all animation sequences. There are no timers, loops or automatic page changes.

## Verification

TypeScript, all 18 onboarding/navigation checks and DOM-only native scrolling checks pass. Source checks compare the coach composition and styles with v175, verify the ordering of the two check animations, parse all scoped CSS and inspect progress/map geometry across common phone widths. All seven existing brand/illustration assets are retained.

Production build and archive validation are required before publication. Browser layout and physical-device Safari remain unverified because the supported browser control is unavailable; no alternative browser-control path is used.

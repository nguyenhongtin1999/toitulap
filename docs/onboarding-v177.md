# Onboarding v177

The latest request corrects the rollback target to screen five. This update restores the Cò Vàng screen from v175; screen four retains its v176 composition.

## Restored screen

CoachPreview uses the exact v175 component markup. Its chat, mascot and incident-card styles match v175 across the normal, narrow and short layouts. The original enclosed chat card, mascot on the left, conversation on the right and original chat entrance timings are restored. Scene-specific rules also restore the original hero minimum, camera entrance and shallow parallax.

## Page control

Five circular positions remain centered above the navigation actions. The group is 128 × 44px with 24 × 44px individual button areas, an 8px current dot and a quieter translucent rounded background. Its current position follows native horizontal scrolling. It supports individual page taps and keyboard navigation, with no range slider or manually intercepted drag. The compact Back/Next pair is centered; the welcome page centers its single primary action.

## Illustration geometry and meaning

- The food example keeps a circular plate and places the spoon and chopsticks outside it. Rice grains, tomato slices and leaf veins make the ingredients easier to recognize.
- The shirt silhouette is symmetric, with a consistent collar and sleeve shapes.
- The house has a centered door, aligned windows and a separate plant.
- Paper outlines and printed lines share the same rotation inside the folder.
- Money branches use a receipt for ledger entries, a savings symbol for the fund and people for splitting a bill. Existing branch destinations and bill arithmetic remain unchanged.

Illustrations are decorative. Viewing or paging through them does not create or complete any task, meal or financial record. Existing branding and PNG/WebP files are unchanged.

## Verification

TypeScript and all 18 onboarding/navigation checks pass. The restored coach component and 41 coach style rules were compared with v175. Source-level checks cover ten map geometry cases and thirty page-indicator positions. The four SVG illustrations were rendered to a private proof image and visually inspected; this is an illustration check, not a browser screenshot.

System and app Reduce Motion settings remain supported. Production build and archive validation are required before publication. Browser layout and physical-device Safari are not verified because the supported browser control is unavailable; no fallback browser or preview server is used.

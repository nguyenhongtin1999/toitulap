# Onboarding v184 — closer stages and flat progress colors

The five progress segments use 4px gaps instead of 8px, or 3px instead of 7px on narrow screens. Their 9px height (8px on very short screens), rounded ends, header alignment and existing swipe-linked fills remain.

Progress fills now use the solid brand yellow. Passed stages use the same solid fill with uniform 55% opacity; the current stage uses full opacity, and upcoming tracks use the existing neutral theme color. Gradients, inset shine and the current-stage glow are removed from the progress indicator. Light and dark modes retain the existing theme variables. Scene illustrations, navigation controls and screen four's timing are unchanged.

Validation: both existing onboarding checks pass, including navigation, accessible progress values, all five stages and preserved entrance behavior. Scoped CSS inspection confirms no gradient or shadow declarations on progress selectors. Gap and segment-width calculations cover 320px, 355px, 375px, 390px, 414px and 430px. Production build and artifact validation run before publication. Browser rendering and physical-device Safari remain unverified because supported browser control is unavailable.

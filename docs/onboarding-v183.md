# Onboarding v183 — rebuild from v181

The live application was first restored by redeploying the saved v181 archive. The working tree was then restored and compared with v181 commit 3959c7690f54cdcd1464750d26a2ab76b4ff02d0 before the requested edits were reapplied.

The progress indicator is integrated directly into the existing header: five 9px rounded tracks (8px on very short screens), 8px gaps (7px on narrow screens) and a soft highlight around the current stage. Its heading and count are slightly enlarged. The lower stage labels are removed; the accessible current screen name and swipe-linked fills remain.

Back displays the original 20px chevron alone, retains its accessible name and shares the primary action's control height and corners. Its square touch target is 52px, or 48px on short screens.

Screen four's connectors and destination cards start 200ms earlier than v181: the connectors at 1450ms, “Việc của tôi” at 1650ms and “Lịch” at 1750ms. The original 100ms spacing between destination cards, entrance durations and easing remain. Both check fills, tick drawing, delays and keyframes match v181 exactly.

Validation: TypeScript; all 24 existing onboarding, navigation and viewport checks; CSS/keyframe parsing; comparison with the v181 check sequences; control and segment width calculations at 320px, 355px, 375px, 390px, 414px and 430px. The production build and artifact validation run before publication. Browser rendering and physical-device Safari remain unverified because supported browser control is unavailable.

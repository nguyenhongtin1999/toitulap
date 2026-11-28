# Onboarding v170 — composition and illustration refinement

This update focuses on design. The five-screen sequence, Vietnamese content, optional tool routes, completion marker and replay behavior from v169 remain in place. The welcome screen still precedes four feature groups.

## Design review and resulting changes

| Previous source layout | v170 composition |
| --- | --- |
| Welcome copy centered, feature copy aligned left | All five screens share centered category, headline and description alignment |
| Illustration labels as small as 6–9 px | Feature illustrations use readable 10–15 px labels, with larger focal headings and values |
| Four tool tiles around the welcome character | One focal Cò Vàng character, a quiet halo, greeting and two small accents |
| Meal emoji and a small uppercase recipe caption | A code-native dish drawing and clear recipe title with preparation time |
| Three extra rows of daily-tool icon captions | One compact rail for Mặc gì, Nhà and Giấy tờ |
| Money segments visually ambiguous beside tool names | One reserve block plus a separate shared-bill example |
| Small second mascot overlapping the chat layout | Full-width reply with Cò Vàng avatar in the header |
| Copy heights vary between pages | Shared minimum copy area, adaptive illustration size and fixed footer |

## Composition specification

| Area | Design |
| --- | --- |
| Header | Existing gold/silver wordmark, restrained skip action, 26 px base gutters |
| Illustration | Maximum 334 px width; neutral card, consistent border/shadow and scene tint |
| Category | Small tinted label with one Lucide icon, centered |
| Headline | 29–34 px Geist, 700 weight, moderate tracking; welcome uses a lighter introduction above the app name |
| Body | 15 px base, 13 px compact, comfortable line spacing and bounded width |
| Navigation | Back, five evenly distributed page controls and readable page count |
| Primary action | Yellow 56 px button, 18 px radius, subtle pressed feedback |
| Secondary row | Tool link, or the existing no-account/member note on welcome |

The local Geist fonts include Vietnamese characters. No new font dependency is introduced. Colors use one shared ink and muted text palette; restrained amber, green and lilac tints distinguish scenes. Dark mode switches surfaces and text using the same token structure.

## Drawing and motion

The meal dish is drawn with CSS shapes, not a generated photograph. Its illustrative status remains explicit. Welcome keeps the existing mascot bitmap without modifying it. Other diagrams are native cards, icons and text. No new bitmap assets are created.

Motion reveals information in the order it is read: ingredients before recipe, reserve before bill split, Checklist before its tool destinations, question before the reply. Sequences finish within about 1.6 seconds and remain available to skip immediately. There are no loops or automatic page changes. System and in-app reduced-motion preferences show final states without animation.

## Responsive and verification scope

Width below 355 px reduces gutters and illustration spacing. Height below 760 px condenses illustration details and copy spacing; height below 640 px further reduces drawing size. Primary copy is not truncated. Short viewports or larger text can scroll the central content while the footer remains visible.

Checks cover TypeScript, the existing navigation/onboarding suite, CSS scope, current assets and deployment archive integrity. Source-based typography/contrast checks supplement these checks. The supported browser-control skill is unavailable; browser layout and physical-device Safari are unverified.

Reference: https://developer.android.com/design/ui/mobile/guides/patterns/onboarding — clear feature value, explicit action, progress and persistent skip.

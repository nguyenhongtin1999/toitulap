# Onboarding v171 — restore v169 direction and rebuild controls

The user rejected the v170 presentation and requested another pass, explicitly asking for redesigned buttons and slider and a smaller logo. Only the onboarding component and stylesheet are restored from the v169 source snapshot; the rest of the running application is preserved.

## Visual direction

The warm-paper palette, pastel previews, welcome illustration and left-aligned feature copy return to the v169 direction. The five-screen sequence and feature content remain unchanged. The header wordmark is now 100 px wide, or 94 px below 355 px container width, compared with v170's 124/116 px. The welcome app-name heading is also reduced.

Preview caption size is slightly increased. In the chat preview the guide mascot is placed in a grid alongside the reply rather than absolutely layered over it. This retains the previous illustration while giving both the image and text defined space.

## Controls

- A real native range slider replaces the five pagination dots. It selects integer positions 0–4 and shows a readable 1/5–5/5 counter.
- The slider has a slim ink track and yellow capsule thumb with a 44 px interaction area. WebKit and Firefox receive separate track/thumb styling.
- The main action and Back share one row. Back is a rounded outlined square; the yellow primary button has a left-aligned label and a separate round arrow accent.
- On welcome, Back is hidden and the primary action takes the entire row.
- Skip becomes a small outlined pill and the optional tool link an outlined secondary button.
- The slider, Back, Next, keyboard shortcuts and carousel swipes all use the same step state.

Starting a slider drag focuses the input with preventScroll. Screen-change focus management leaves the slider focused during pointer/keyboard adjustment, preventing interrupted drags. Native arrow, Home and End behavior is preserved for the range control. The modal focus trap includes both buttons and the slider. Invalid positions are ignored.

## Preserved behavior and validation

The welcome screen, account-free entry, completion marker, replay path and existing app destinations are preserved. Examples remain decorative and cannot create account records. Existing gold/silver logos and mascot files are reused without editing.

Checks cover TypeScript, the existing navigation/onboarding suite, five selectable and five invalid slider positions, 13 swipe cases, all five skip paths, CSS scope and packaged artifact integrity. The supported browser-control skill is unavailable; native slider drag and rendering on physical-device Safari remain unverified.

Native range semantics reference: https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/range

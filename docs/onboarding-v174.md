# Onboarding v174

The user requested more varied illustration layouts, redesigned buttons and sequence scrollbar, a shorter Continue button and a corrected mindmap in the third sequence. This revision builds on v173 and keeps its native scrolling, five-screen welcome-first sequence, small wordmark and established warm-paper/pastel palette.

## Presentation

- Welcome retains Cò Vàng and the circular backdrop. The surrounding tools and greeting have small static angles to add a more illustrative composition.
- Daily tools now show a code-native SVG meal sketch beside the ingredients, with the suggested recipe beneath. This replaces the platform-dependent fried-egg emoji. The three other daily tools remain separate tiles.
- The third screen, Money, has a centered Ví tự lập example and three aligned branches to Thu chi, Quỹ nhỏ and Chia tiền. The arbitrary three-segment money graphic is removed. The bill example remains distinct below it and shows a divide sign rather than a completed-action check.
- The Checklist illustration now forks correctly from the centered Checklist card to Việc của tôi and Lịch. Rounded branch paths are constructed from the actual node-column gap, including the narrower-container gap. They terminate at each card's horizontal center. There is no unconnected down arrow between the cards.
- Cò Vàng retains the conversation composition with slightly larger artwork and a separate Sự Cố card.

The preview content remains labelled MINH HOẠ and decorative. Viewing it cannot create records or assert completed actions. Original logo and mascot files are reused without edits.

## Compact controls

The footer has three stable columns: a 48 px Back button, a continuous scrollbar with page count, and a 136 px primary action. Back keeps its place while hidden on the first screen, so navigation does not shift when it becomes available. The primary labels are Khám phá, Tiếp tục and Bắt đầu. They remain on one line. The secondary feature-launch link stays beneath the controls.

The scrollbar has a slim framed track and a rounded thumb. It follows actual scrollLeft during native scrolling; it has no range input, drag control or extra focus target. Next, Back, keyboard arrows, resize alignment and motion preferences keep their v173 behavior. Long slides remain vertically scrollable.

Validation covers TypeScript, the existing navigation/onboarding suite, correct destinations for both mindmaps, 24 scroll boundary cases, the compact control dimensions, branch-center math across narrow and wide containers, CSS scope and production archive integrity. A DOM-only check covers native-scroll state synchronization and interruptions. Browser rendering and physical-device Safari remain unverified because the supported browser-control skill is unavailable.

# Guided incident presentation — all 36 cases

The v571 key/lock sample is extended to all 36 canonical cases across 12 topics.
There were 33 remaining cases, not 36 additional cases. The existing three cases
retain their wording and visual treatment.

## Presentation contract

- Each case has its own route title, two tool/message shortcut labels, three
  confirmation labels and a final outcome question with a short explanation.
- The current action is distinct from a completed action and an unconfirmed preview.
- Reading, opening tools and previewing another action do not create a completion.
- Completion criteria remain available in a native disclosure; canonical action
  instructions and safety boundaries remain visible.
- A blocked action opens its existing canonical obstacle, without a second copy of
  the same fallback. Where there is no stage-specific obstacle, the existing fallback
  remains available.
- Pause and waiting controls stay near progress. Drafts and progress remain private
  to their existing device owner and case. No new record format or migration is needed.
- Three confirmed actions do not automatically resolve a case. Waiting, needing
  further assistance and explicit resolution remain separate choices.
- The emergency assistance screen takes precedence over everyday actions.

## Priority and compatibility

The visual order follows the existing action definition. In `scam:money-sent`,
bank contact is the first visual action, ahead of supplementary receipt collection.
The canonical `action-2` ID remains bank contact, and `action-1` remains the receipt.
Progress, search targets, linked tools and old records retain those IDs. Displayed
step numbers and obstacle labels follow the visual order.

Only the guided detail uses `data-guide-presentation` and the shared guide selectors.
The catalogue, original illustrations, app background, Dynamic Island, canonical
instructions, source/review dates, action engine and repository schema are retained.
Step/tool jumps reserve the app header and sticky tabs; editing a field includes its
label in the scroll target.

## Verification

The rollout regression covers the complete 36-case set, all 108 durable confirmations,
all 108 blocked-action paths, light/dark remounts, independent priority actions,
preview without completion, per-case drafts, another-case isolation, pause/reload/
resume, waiting, unresolved and explicit resolution, emergency gates and old priority
IDs. All 33 incident/device regression tests pass, including the pre-existing suite.
TypeScript checking and Safari 16 CSS compilation also pass.

Live browser verification supplements these DOM/controller checks for geometry,
color and interaction. Browser zoom provides a narrow CSS viewport; it does not
replace testing Safari, the keyboard, VoiceOver and touch on a physical iPhone.

## Result feedback at the end of the guide

After three confirmed actions, the final card shows the saved waiting, unresolved
or resolved result in place of the unanswered question. It includes a local update
or explicit reopen action, and an unresolved case has one adjacent support entry.
Updating uses the existing resume command; no data format, canonical instruction,
catalogue, artwork, app palette or Dynamic Island changes are involved.

The card also accurately displays a paused or stopped completed session. Save errors
remain visible at the action location, and unavailable/stale content blocks result
mutations. Keyboard focus stays in the result card after a local action; restoring
or externally updating a record does not move focus. A completed case has only one
live result status, avoiding duplicate announcements from the progress toolbar.

Regression checks cover result restoration and local updates across all 36 cases,
preserved completed IDs and private drafts, non-mutating support navigation, explicit
reopening, failed saves, unavailable controls and scoped keyboard focus.

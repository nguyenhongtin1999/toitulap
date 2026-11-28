# Tâm trạng · acceptance record · 02/10/2026

Continues the verified live version 19 source without changing authentication, account permissions, production audience, database schemas or the other workspaces. Google Drive adaptation is recorded in DRIVE_REUSE.md; asset provenance is recorded in mood-assets-20261002.md.

## Implemented tools

| Mini app | Working behavior | Persistence boundary |
| --- | --- | --- |
| Cảm xúc | Eight multi-select feelings, optional self-reported energy, editable note, contextual suggestions, journal preview/save | Explicit existing Diary save only |
| Thả lỏng | Actual 1/3/5-minute breathing timer, gentle 4/5-second pace without holds, natural mode, pause/resume/reset, optional three-step grounding | Open session only; actual Dynamic Island activity |
| Xả lòng | Four guided editable prompts and a separate unsent letter, copy and journal preview/save | Explicit existing Diary save only; never sends |
| Không khí | Three actual synthesized ambience presets, volume, timed stop, local backdrop choices and shared-room tips | Open session; no autoplay, microphone or remote audio |
| Một bước | Nine practical actions grouped by available time, editable action, completion toggle and existing task-preview flow | Completion is session-local; explicit task confirmation for durable action |
| Cùng bạn | Six editable message templates, optional greeting name, preview/copy/text export, eight nonrepeating question prompts, editable invitation and four consent checks | Session-local; no send, booking, contacts, response tracking or Wallet write |
| Góc vui | Six gentle activities, nonrepeating random selection, editable nice-moment note and journal preview/save | Explicit existing Diary save only |
| Cẩm nang | Sixteen short guides, four categories, accent-insensitive search, sourced guidance and existing Health support link | Read-only local catalogue |

The home has a horizontal feeling picker, three-widget stack, eight-tool launcher and connection card. Search, Control Center and recent-mini-app switcher are placed lower-right above the fixed translucent dock. The existing Home/Back header uses symmetric side tracks so the title does not shift. Sheets use existing focus trapping, Escape and focus restoration. Shared light/dark appearance is not a second system theme. Reduced-motion preference and a local animation toggle are respected.

## Browser acceptance on the managed preview

All typed QA content was fictional. No real friend was contacted, no emergency call was placed, no account consent was enabled and no production user record was changed.

- Multiple selected feelings and self-reported energy are retained verbatim in the journal preview. An explicit save produced the correct entry in the existing Journal; duplicate same-preview save was disabled.
- A one-minute breathing timer counted down, paused without drifting, resumed and reset. Dynamic Island reflected the real running activity. Grounding steps changed correctly.
- Ambience started only on a click, showed the actual countdown and Live Activity, accepted volume changes, and stopped through the Mood Control Center.
- A fictional custom friend greeting was copied exactly. Replacing custom text opened a confirmation; cancellation preserved it. Invitation copy included the entered mode, duration, time and whole-dong amount. Invalid formatted money stayed visibly invalid and disabled direct copy; blank and zero are distinct.
- A typed four-prompt release and unsent letter remained intact while switching mini apps. Header exit and the Health shortcut opened the unsaved-draft guard; continuing kept the content. Only the fictional transient test session was later abandoned through the explicit exit control.
- A selected small action opened the existing task preview, then was canceled without creating an unwanted test task. Completion and random joy/question choices changed visibly.
- Spotlight accepted “co don” and “nho nha”, opened the matching guide, and rendered an empty-results state for an absent term. The Bạn bè guide filter narrowed the list correctly.
- Light/dark and reduced-motion controls changed the actual rendered theme/classes. Home and internal-header title centers matched. The main scroll had no horizontal overflow, no rendered Mood text below 12px, and ended above the dock/utility region. Both sticker assets loaded when their views were reached.
- Existing Sức khoẻ and Đi lại opened and exited normally after the new guard integration. A fresh Mood entry reset session-local fields. Browser extension metadata errors are unrelated to product code; the transient development hot-refresh hook issue was resolved by reload during editing.

Screenshots: mood-os-home-light-20261002.jpg, mood-os-home-dark-20261002.jpg, mood-os-friends-20261002.jpg. They are actual preview captures, not generated phone mockups.

## Automated checks and source boundaries

tests/mood-os.test.mjs has thirteen direct tests over the implementation helpers/engine: timer boundaries, Vietnamese search, nonrepeating selection, meeting-money semantics, Diary compatibility and text limits, no-autoplay/volume/resource behavior, async cancellation, disposal, unsupported/error states and preset switching. These targeted tests and TypeScript checks passed during development. Final publication uses the bundled Site workflow to run `tsc --noEmit` and `npm test` (production build plus the entire existing test suite), then pushes and packages the exact checked state before deployment.

Primary references read on 02/10/2026:

- WHO: https://www.who.int/publications/i/item/9789240003927
- WHO skills overview: https://www.who.int/thailand/activities/doing-what-matters-in-times-of-stress
- NHS: https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/

General self-help is not diagnosis or treatment. One/three-minute breaks and message/activity prompts are editorial product choices. The source links disclose their purpose. No new helpline, medical-risk classifier, synthetic health measurement, cure claim, forced-happiness score or automatic sharing is introduced.

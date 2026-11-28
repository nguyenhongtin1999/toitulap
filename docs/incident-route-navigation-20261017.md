# Incident route navigation — 17/10/2026

Base: published v281, commit `8fef19397f6e66ba1b44422ba80f51301343388a`.

## Problem and change

The 36 everyday routes already contain three ordered stages, case-specific tools, editable messages and an outcome. People still had to locate nested tools and scroll to the next stage themselves.

- Two compact shortcuts, “Dùng công cụ” and “Soạn tin”, open the selected case's containing stage and the requested disclosure.
- Each stage points to the actual next stage title. Stage three links to the existing outcome and fallback section.
- Navigation moves focus to the destination summary or outcome heading after rendering. It does not focus a text field or open the mobile keyboard.
- Scroll offset uses the rendered sticky navigation height, including when text wraps. Smooth scrolling is disabled by either the system preference or the application's `data-reduce-motion` setting.
- Stage captions now identify their number and whether a tool is available instead of applying the same generic action label to unrelated situations.
- Passive disclosure changes, case switches, tab switches and resumed views do not replay a previous jump. A request made for a different case or tab is discarded.

## Data and scope

Navigation only updates the existing session workspace's view state. It keeps other open stages, tool values, edited messages and archived case drafts. It does not tick legacy steps, create/save a ticket, change safety, send a message, or launch another application.

No content guidance, external sources, original ticket schema, authentication, account consent, main SOS card or illustrations changed. Unsaved tool fields remain session-only, as in v281.

## Validation

- 103 tests passed in the relevant incident, navigation, handoff, account and record suites.
- New route fixture: all 36 cases, both themes, system/app motion preferences, 1,836 SSR/controller states and 1,512 explicit navigation actions. Checks include valid/unique DOM target IDs, containing-stage disclosure state, focus/scroll requests, offsets for different sticky navigation heights, stale-request cancellation, draft retention and absence of record mutations.
- TypeScript passed. The updated CSS parses and emits without warnings for Safari 16 targets.
- Build and packaged artifact checks are performed by the supported Sites workflow before publication.
- Browser control is unavailable in this environment. Physical layout, native focus, native disclosure timing and actual scrolling are not browser-verified; controller/SSR checks do not establish those behaviors visually.

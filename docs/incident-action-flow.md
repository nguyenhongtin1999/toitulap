# Guided actions inside the v564 incident interface

This replaces the rejected v565 presentation. The main incident catalogue, its
safety illustration, all twelve tiles, filters, search action, ticket shelf and
original styles remain identical to v564. The original detail hero, illustrations,
case selector, three stage cards, inline tools, result guidance and ticket forms
remain in their original locations. There is no replacement center, new hero,
standalone action board or collapsed duplicate of the original guide.

`IncidentGuidedDetail` adds durable progress as an optional controller for the
existing `IncidentDetailPage`. The original page remains independently usable and
its existing controller tests remain unmodified. Added controls confirm an actual
step, expose reviewed alternatives, pause/resume, record waiting and distinguish
user-confirmed resolution from completing a checklist. Opening a card or tool is
never treated as completion. CSS is scoped to the incident detail and the assistant
review dialog; no application or catalogue palette overrides are included.

The first explicit confirmation or tool edit creates and updates its session in a
single durable transaction. IndexedDB stores snapshots, progress, notes and tool
drafts by owner and branch. Revision checks prevent stale-tab overwrites and command
IDs prevent duplicates. Device-local records from v565 remain readable. These new
records are separate from legacy synchronized tickets. Guest progress is not silently
imported to another account; account deletion clears that owner's device namespace.

Definitions reference all 36 canonical branches, retaining the original 2026-10-17
review date. Withdrawn, quarantined, expired or malformed guidance blocks step
confirmations. Version changes require explicit review and preserve old snapshots.
Definitions currently ship with the client; a remote moderation service is outside
this integration. Completing steps never means a bank, service provider or responder
has completed an external action.

Safety mode is available inside a detail and uses fixed initial assistance guidance
and explicit dialer links. It is presented immediately, independently of persistence.
The original catalogue emergency/help entry is unchanged. Assistant context is
reviewed before opening a draft, and personal notes are excluded unless selected.

Validation uses the existing incident regression tests, the 36-workflow/324-transition
suite, fake IndexedDB tests and real React DOM interactions with LinkeDOM. The
catalogue sources and base styles are also compared directly against v564. Local
geometry methods in DOM tests are stubs, not visual or native accessibility testing.

New progress works offline in an already loaded web client. This does not add a
service worker, guarantee a fresh offline launch of the hosted app, or create a new
native Expo/SQLite build. Live preview was previously rejected by automatic approval
review because it could upload private source to workers.cloudflare.com; the hosted
review browser requires sign-in. Visual layout and device testing remain unverified.

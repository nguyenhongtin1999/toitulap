# Guide progress inside “Phiếu của tôi”

Opening the ticket tab after recording guide actions used to show the ordinary
empty-ticket screen without the saved guide progress. A read-only section now
shows each saved case's confirmed step count and actual result, including waiting,
unresolved and explicitly resolved states. A guide footer shortcut opens this tab
without creating an exchange ticket. Existing explicit ticket creation is retained.

The section reads the existing owner-scoped action store. Its projection includes
only canonical case IDs, labels, counts and status; note text and tool input are
not included. Safety mode takes precedence in the status label. Changed or blocked
content is identified before reopening the guide. Loading and read-error states
are explicit, and pending writes disable navigation.

Each row selects its exact case before opening the guide, so another previously
viewed case cannot supply its draft or workflow. Navigating does not resume the
session or change its status. Existing tickets, follow-up results and separate
self-reported safety remain intact. There is no data migration or automatic copy
of device-local guide notes into synchronized ticket fields.

Regression coverage exercises all 36 exact return routes, all three saved outcomes,
empty and existing tickets, controlled draft handoffs, unchanged action records,
legacy follow-ups, owner isolation, invalid/inherited keys, independent safety,
loading and read-error recovery. Native textarea restoration, geometry and touch
remain browser/device checks rather than claims from the DOM test harness.

The main catalogue, Dynamic Island, canonical instructions, action persistence
engine, ticket schema and app palette are outside this change.

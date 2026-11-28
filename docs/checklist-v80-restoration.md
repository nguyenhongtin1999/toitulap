# Selective Checklist restoration

The Checklist home page is restored from saved Site version 80, whose source
commit is `fbc0bc804177654b70f237e64ad327ba0eb9a907`.
`components/home-checklist.tsx` matches that source exactly. Its stylesheet,
catalogue, images, survey statistics renderer, and checklist storage helpers
already match version 80 and do not require a rollback.

The shell removes only the newer `onOpenPlan` callback from this page. Cards
again open their Checklist content rather than sending fresh action-chain
templates to Việc. The original category rail, mixed card library, search,
filters, completion view, history and animated detail cards are restored.

This does not restore the whole application. Hôm nay, Việc, the other home pages,
app navigation, profile settings and current activity tracking keep their
current source. No user records, storage keys or account formats are rewritten.
Saved custom lists, runs, survey answers and progress continue using the same
checklist storage helpers and template IDs.

The separate Sự cố header change opts into the current shared centered header,
with Home and conditional Back, while retaining the help directory action.

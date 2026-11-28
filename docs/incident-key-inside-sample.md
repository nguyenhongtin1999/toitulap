# Key and lock presentation — v570/v571 reference

This document records the earlier sample. The current full rollout is described in
`incident-guide-rollout.md`.

The v570 sample covered “Khóa & chìa phòng → Chìa ở trong phòng”. The continuation
extends that checked presentation to “Mất cả chùm chìa” and “Thợ báo thêm tiền”.
The incident catalogue, original hero illustration and canonical instructions are retained.

Live inspection of v566 showed two concrete problems: an unconfirmed “Tiếp theo”
action competed with the confirmation button, and the same fallback appeared both
in its canonical obstacle and a general fallback panel. The sample now labels preview
actions explicitly, uses completion-specific button copy, and reveals a single
canonical obstacle when the user reports being unable to perform a step.

The hero includes a direct jump to the current action. Secondary completion criteria
remain available behind an accessible native details disclosure. Confirmed, current
and preview stages use distinct text labels and the existing brand colors. Pause and
waiting controls are adjacent to progress. Resolution is a separate question after
the three actual actions, with no automatic external-success claim.

All presentation rules retain the `data-key-sample` hook, enabled only for the three
known key/lock cases. Other incident topics retain their existing presentation.
The accompanying React DOM test checks preview without
completion, one fallback, contextual confirmation, saved tool drafts, pause and
reload, waiting, resolution and branch isolation. The full incident suite has 32
passing tests. Geometry, contrast and interaction are additionally checked through
the supported browser UI; DOM-unit-test geometry stubs are not visual verification.

Browser access is available through the existing ChatGPT session. Device-specific
iOS keyboard, screen reader and touch behavior still require a physical iPhone.

Live checks confirmed dark mode, a 340 CSS-pixel viewport without horizontal overflow,
durable draft fields and 1/3 progress after reload, pause/resume, waiting and explicit
resolution. They also exposed a header overlap when moving between actions: the
scroll surface begins behind the app header. Sample step jumps and tool-field edits
now reserve both the app header and the sticky guide tabs. Geometry stubs reproduce
the regression; the published result is verified again in the browser.

The two added cases have their own route title, shortcut labels, three confirmation
labels and final question. Missing keys focus on the complete key/card inventory and
remaining access of the lost card. Extra locksmith charges focus on the decision to
authorize additional work and checking the charge against the agreed quote. No
canonical workflow, price rule or stored record format changes. All three retain
their own drafts and progress through pause/reload/resume, waiting and explicit
resolution. The regression checks include unknown fees versus a confirmed zero,
the exact quote total, one relevant canonical obstacle and no leakage into another
incident topic.

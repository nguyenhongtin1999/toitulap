# Open the found incident passage

Base: published v285, source `c2638b111cd3260d10a233faae87fc753b5cd535`.

Searching an obstacle previously selected the right case but left its answer inside a closed disclosure. Search results can now carry a validated stage and optional obstacle ID. The result description names the case, stage and found heading. Matching gives exact headings priority and keeps narrative word matches within one public passage; private drafts are not indexed.

Choosing the result opens that stage and obstacle, marks the reading location with “Đoạn bạn tìm”, and moves focus to its summary. A small status row can dismiss the marker without closing the passage. General catalogue searches and ticket results retain their previous destinations when no specific passage is matched.

The parent prepares only disclosure state in the existing owner-scoped session. An owner-scoped nonce carries the one-time arrival separately from stored work. After consumption, remounting the guide keeps the open passage without replaying the scroll or retaining the visual marker. Existing ticket case associations, edited tool messages, other case drafts, evidence, safety and Calendar data are unchanged.

Search scroll waits until after the app's first-frame route restoration, uses the measured sticky-tab offset and respects system/app reduced-motion settings. Changing case or tab, closing the target, unmounting or replacing the pending request cancels stale movement. Existing route buttons retain their direct navigation behavior.

## Verification

52 related Node tests passed, including the existing incident, action-boundary and writing-handoff fixtures. The new fixture checks 216 exact/accent-free/conversational searches, 540 stage/obstacle arrivals, 3,654 controller states and 828 actions. It covers all 36 cases, 108 stages and 72 obstacles, light/dark render contexts, native-disclosure props, one-time nonce handling, route-restore ordering, sticky offsets, reduced motion, cancellation, superseding requests, effect replay, remounts, owner validation and private-work preservation. TypeScript, the content validator and Safari 16 CSS parsing/emission passed.

Publication gates are the production build and exact source/archive packaging. Supported browser control is not exposed in this managed environment. No preview server is started; actual iPhone layout, native focus, scroll animation and touch behavior remain unverified by the controller fixture.

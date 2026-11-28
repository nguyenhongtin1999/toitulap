# Follow a clarification from guidance into a reviewed task

Base: published v286, source `efa04574cca3bf88b87f9f769f6421bc93b3269d`.

Each of the 72 stage-specific obstacles now offers “Theo dõi điểm này”. It opens a review on the ticket page with the exact case, obstacle and suggested clarification. Reading this review does not create a ticket or change saved work.

The user chooses an editable draft and then saves it. New tasks begin as “Cần làm”, with an empty contact and outcome; the app does not invent a reply, reuse another case's recipient or mark work completed. When there is no ticket, “Lưu việc & tạo phiếu” writes the ticket and task together. Failure leaves the editor available without creating an intermediate empty record.

## Existing work

- A saved follow-up is displayed in the review, including its task, status, contact and response. Choosing the suggestion prepares a separate editor with the existing value as its expected baseline.
- The editor explains the replacement and uses the explicit “Lưu thay việc hiện tại” action. This edits the single follow-up slot; it does not add a task history. The previous follow-up's content/contact/response remain saved until that action and are replaced on successful save. Evidence, record contacts, legacy ticks, checkpoints and user-reported safety remain separate.
- A pending editor is shown as a distinct unsaved draft. The user can continue it or explicitly choose “Bỏ nháp cũ, dùng gợi ý mới”. Opening or cancelling the review never discards that draft. Resuming a linked draft also resumes its case.
- Baseline/owner/readiness checks apply on save. A changed saved follow-up is not overwritten by an old editor.

Proposal IDs and replacement-review metadata live only in the existing owner-scoped memory session. They are validated and defensively copied, survive same-session detours, and do not enter account records, public search or guide exports. Normal account records retain their existing schema and case-link normalization.

“Về điểm vướng” reopens the original stage and obstacle through the existing validated guide-target flow. Return arrivals use a return label rather than claiming to come from search. Both review focus and guide return account for the app's first-frame route scroll restoration, with cancellation on departure.

## Verification

79 related Node tests passed, including incident, account API, action-boundary and writing-handoff suites; focused proposal/return/navigation checks cover the final focus and label changes. The new proposal fixture exercises all 72 sources in new-ticket, existing empty-ticket, waiting and reviewed states, both themes, with/without an old draft: 8,928 controller states and 6,912 actions. It checks explicit selection/replacement, cancellation, draft resumption, atomic first-save data, storage failure, stale and owner guards, defensive copies, account normalization, private search/export boundaries and review-focus scheduling/cancellation. Existing ticket-order assertions now traverse transparent fragments while retaining their original ordering and legacy-content checks.

TypeScript, content validation, diff checks and Safari 16 CSS parsing/emission passed. Production build and exact archive/source packaging are publication gates. Supported browser control is unavailable; no preview server is started. Actual iPhone layout, native focus/scroll and touch behavior are unverified by the controller checks.

# Follow-up drafts from pending guide results

The progress list in “Phiếu của tôi” offers “Ghi việc cần hỏi lại” for a waiting or
unresolved guide session. The action selects the exact case and opens the existing
follow-up editor with its reviewed public task. Waiting seeds a waiting task;
unresolved seeds a task still to do. Contact and response start empty. Guide notes,
tool input and completed actions are not copied or changed.

Opening the editor does not create a ticket or save a follow-up. The existing
explicit save creates the ticket and task together. An existing task for the same
case opens with all its fields intact, including an independently reviewed result.
A task for another case is retained above the editor while a replacement draft is
reviewed; the existing “Lưu thay việc hiện tại” action and stale/owner guards apply.

An open editor suppresses competing draft actions and offers “Tiếp tục bản nháp”.
Guide detours retain its full session workspace. A pending obstacle proposal keeps
its own review flow. Read failures, pending writes, changed/withdrawn guidance and
safety mode block deriving a new draft. Resolved/stopped/active sessions do not
create extra follow-up suggestions through this shortcut.

Editor focus and scrolling reserve the app header and sticky tabs. Focus goes to
the editor title so choosing a draft does not immediately summon the mobile keyboard.
Unconfirmed editor fields retain the existing in-session lifetime; only an explicit
save promises persistence in the exchange ticket.

Checks cover 72 waiting/unresolved draft preparations across all 36 cases, exact
task/status/case, private-data exclusion, no implicit action completion, independent
legacy safety and fields, existing-draft retention, reviewed results, explicit
create/replace, cancelled/failed saves and owner/stale/content guards. Browser checks
supplement the DOM harness for input values, actual focus/scroll and responsive layout.

No catalogue, Dynamic Island, canonical instruction, data schema or persistence
engine changes are required.

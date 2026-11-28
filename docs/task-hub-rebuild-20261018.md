# Việc — a hub for intentions and unfinished work

The former task-template board and its related-app section are replaced by a single source-aware workspace. This changes the Việc page, not the user's saved records. Notes keeps its own existing editor; older imported plans retain their IDs, steps, notes, dates and progress.

## Product direction

- **Còn giữ** brings unfinished work together. **Đang dở**, **Dự định** and **Đang chờ** provide three understandable next-action states; completed, parked and deleted personal work remain reachable.
- A quiet paper surface, cobalt actions, a yellow source tile and stacked cards create a distinct visual identity. Counts are derived from saved work, with a plan counted as one card and its real step progress shown inside.
- The default order brings user-set dates at or before today forward, then future dates, then undated work. Within the remaining ties, active work comes before waiting and intentions. This is deterministic sorting, not an AI risk or importance assessment.
- Accent-insensitive search, source filtering, date/source sorting and incremental loading operate over the complete derived list. No preview truncation silently omits older items.
- The first card is featured once, rather than duplicated in a “next” section and the list. Empty accounts have an honest empty state and no demo tasks.

## Source ownership

`collectTaskHub` is a pure, read-only projection. Source data is not copied into personal tasks and completion is not inferred from an unrelated checkbox. A change at the source is reflected the next time the hub is opened; its connected storage readers also subscribe to checklist and receipt updates.

| Source | Saved work included | Resume behavior |
| --- | --- | --- |
| Personal tasks | Promoted work, captured ideas, imported plan groups, archive and trash | Own detail/editor with individual step actions |
| Shopping | Unbought, nondeleted shopping items | Shopping app |
| Meals | Chosen meals still marked planned | Exact saved meal |
| Wallet / pause buy | Unpaid expense lines, an active comparison, incomplete or unreconciled bill payment entries | Exact expense, bill view or comparison app |
| Packing | Current started list not marked ready | First unresolved item |
| Writing | Current persisted subject/draft | Saved writing workspace |
| House | Started project (including unnamed drafts), explicitly needed/deferred essentials, partially checked cleaning, organizing, decor or legacy chore plans | Actual plan/room, cost table, essentials filter or legacy zone |
| Moving | A started move with unfinished handover or unsettled cost; saved room comparison | Handover/plan or saved room |
| Papers | Prepare/lost records and saved dossier tracking | Exact paper/dossier |
| Clothing | Laundry statuses and the current outfit with a name, date or note | Care queue or current mix |
| Pets | Active pets' milestones, needed supplies, saved daily care, away preparations and partially checked scenarios | Correct pet and relevant book/day/away/guide view |
| Calendar / Today | Unacknowledged or next recurring reminder; independent active projects | Exact reminder or Today |
| Checklists | Nonarchived unfinished runs, including earlier periods | Exact template and run |
| Laundry | Waiting receipts and confirmed received receipts | Exact receipt |
| Incidents | Existing open tickets and recorded follow-ups | Exact incident ticket |
| Guides / roommate | Started guide steps, written project/chores/task/list drafts | Exact originating guide |
| Every mini app | User-created intention with an explicitly chosen source | Personal task detail plus source-app action |

Bookmarks, inventories, completed history and untouched default forms are not automatically converted into tasks. Temporary health, travel, mood and laundry forms or focus sessions have no durable unfinished-work record to recover; users can explicitly keep an intention for any of these sources. Saved packing/outfit templates remain reusable references rather than automatically becoming new tasks.

Reminder acknowledgement means the notification was viewed, not that a task was completed. Checklist progress requires the saved outcome when an item requires one. Receipt completion continues to require the native quantity and quality confirmation. Pets marked hidden or memorial do not produce new care work.

## Persistence and recovery

The optional bounded `hub` metadata uses the existing personal-task record and existing account/backup formats. No new storage namespace or source-data migration is introduced. User intentions can be edited, scheduled, marked done, reopened, parked, soft-deleted and restored. Permanent deletion is available only from trash with an explicit confirmation. Reversible actions support a snapshot-checked undo.

Editors compare their original record with the current saved record before writing. Failed writes keep the editor and draft available; leaving a changed editor asks whether to save, continue or discard. Conflict groups are withheld with a link back to the source, rather than silently merging them. Unreadable checklist/receipt records produce a source warning and are not overwritten. Source filters are retained in an owner-bound session when navigating away; drafts and sessions do not transfer across account changes.

## Research references

The design follows established source aggregation and smart-list patterns while retaining the app's local ownership model:

- [Microsoft To Do: see Planner tasks](https://support.microsoft.com/en-us/planner/see-planner-tasks-in-microsoft-to-do) — aggregate source work, retain a route to the owning tool for additional actions.
- [Apple: smart lists in Reminders](https://support.apple.com/en-asia/guide/iphone/iphe882772ed/26/ios/26) — filtered views across underlying lists.
- [Microsoft To Do: My Day and suggestions](https://support.microsoft.com/en-us/todo/my-day-and-suggestions) — make the next action approachable without erasing unfinished work.

## Verification

The focused tests cover projection correctness, honest empty defaults, native updates, group conflict isolation, Vietnamese dates, reminder acknowledgement, previous checklist runs, required outcomes, receipt reconciliation, memorial pets, search/sort, plan grouping, archive/trash, account normalization and stale undo.

Controller/semantic UI checks exercise create/edit/save, failed storage, stale edits, complete/reopen through undo, park/unpark, soft delete/restore, permanent-delete confirmation, draft discard, all source choices, native source links, loading/conflict states, pagination and no-result search. Existing task, account, laundry and pet tests are included in regression validation. CSS is scoped and compiled for Safari 16 with light/dark and narrow-width rules.

Publication requires the repository's content validator, TypeScript check, bounded production build and artifact validator through the Sites build workflow. Browser layout, real iPhone focus, keyboard and gestures are **not verified** in this managed container: the required control-browser capability is unavailable, and no substitute browser/server workflow is used.

## Continuation: source coverage and exact return paths

The follow-up review found several practical gaps and closes them without migrating user data:

- Decor projects can be underway before a name is entered; a saved note, budget or item now establishes that work has started. The source button opens the actual cost table.
- Essentials explicitly marked needed or later appear as work, while untouched catalogue suggestions do not. The source opens the matching status across rooms so that a needed item in another room is visible immediately.
- A cleaning/organizing card carries its exact plan ID. House renders that plan and room on entry without writing a new room preference. Current outfit and laundry statuses open Mix and Care respectively.
- The shared bill calculation checks each person's entered payment against their share. Entering a nonblank but partial payment no longer makes an unreconciled bill disappear; missing prices stay actionable preparation rather than being treated as a confirmed debt.
- Search includes every saved plan step and its note, while results still contain one card for the plan. Counts in source options follow the selected state and query.
- Editing a legacy task preserves its displayed source and intention state. Closing an untouched legacy record does not invent an unsaved change. Unreadable connected sources have direct recovery links.

Regression cases exercise these behaviors, including source/room immutability, an unnamed project, a cross-room essential, partially paid and overpaid bill shares, unnamed dated outfits, later-step search and actual first-render House destinations.

## Continuation: state consistency across Việc, Hôm nay and the assistant

Explicit hub intentions and waiting records are retained in Việc and unfinished totals but excluded from automatic action shortlists. Hôm nay, Xem nhanh, action suggestions, project priority boosts, the capture notification and the assistant use the same stage eligibility rule. Legacy records without hub metadata retain their previous selection rules and date checks.

Personal work has explicit **Bắt đầu làm** and **Tiếp tục làm** actions in its detail view. Starting does not complete a task, move its date, reopen completed work, restore deleted work, unpark it or change its source. It chooses the doing stage, clears the current waiting label and records a reversible snapshot. Undo restores the exact prior record, including its waiting note. Native source cards keep their existing source-owned actions.

Assistant named lookup and follow-ups describe current intention/waiting states without treating them as immediate work or silently changing their status. Plan guidance offers started steps and distinguishes deferred leftovers from completed or parked steps. These display facts include controlled stage labels and counts; the private waiting-for text is excluded from assistant context and the future provider envelope. Scope opt-out and loading behavior are retained.

A previously rendered Hôm nay action also checks live stage eligibility before completing or rescheduling a task. A task moved back to intention/waiting is rejected as a stale action instead of being silently completed.

The stage-flow regression tests trace saved work through the automatic shortlists, project progress, assistant lookup and conversations, explicit start, account normalization and undo. UI checks cover start/resume, persistence failure and reversible waiting state. No real-device browser claim is added; iPhone layout, focus and gestures remain unverified in this environment.

## Continuation: iPhone screenshot corrections

The four supplied screenshots exposed shrinking state chips, a two-level search field and clipped native filter text. State chips now keep their natural width in a horizontal scroller. The search and sort controls explicitly override shared life-app form styling, remove inherited field margins/borders and use 16px text. The search icon, input and clear action occupy one row. Narrow screens stack the two filter controls.

Source selection uses the existing accessible LifeDialog instead of a long native select. Compact rows show source-specific icons and saved-work counts, with active/unavailable sources first and the remaining sources in a collapsible section. Every source still supports explicitly creating an intention. Filter entry retains the current stage, search and ordering; the overview entry opens all unfinished work for the selected source. Neither selection path writes task or native source data.

The focused suite passes 32 tests, including 40 semantic UI renders and 33 actions. It exercises source counts, filter preservation, overview reset, cancellation, loading and the existing create/edit/undo/native navigation behavior. CSS compiles for Safari 16. The supplied images were inspected, but post-change browser layout and real iPhone interaction remain unverified because control-browser is unavailable.

## Continuation: contextual counts and returning to long lists

State-chip counts now use the same selected source and search text as the results, while the hero retains the overall account totals. Counting spans every state, including completed, parked and deleted work, and counts a matching plan once even when the match belongs to a later step. The existing measured TaskChoiceRail keeps the active state in view and indicates horizontal overflow at the edges.

The owner-bound in-memory view also retains the loaded page limit. Re-selecting the current filter keeps loaded pages; an actual source, state, query or sort change resets pagination. Returning from a native source waits until its connections are ready before restoring the route's scroll position. The pending restoration is cancelled on unmount and never repeats after a source refresh or overwrites a new filter action. Account changes do not reuse another owner's view or route position.

Focused checks cover 50 cases across hub projection, UI, stage flow and navigation. The semantic UI checks include delayed source loading, a clamped initial viewport, cancellation before a frame, one-time restoration, preserved pagination and unchanged saved records. These checks do not substitute for real iPhone layout or gesture verification.

## Visual redo from v317

After restoring the saved v317 to production and its exact source tree, the visual work was redone with a compact cobalt cover, a new desk sticker and the overview inside the cover. The board's add action is beside its heading, followed by search and filters. The removed connection promotion stays absent. The source picker uses a three-column Home-style icon grid with the canonical shell glyphs; source badges in cards and details also reuse those glyphs. See `task-hub-redo-20261018.md` for asset provenance, prompt and verification limits.

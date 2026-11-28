# Checklist, Việc và Hôm nay

This release uses version 80 as its visual and architectural baseline. The OS
header, Dynamic Island, navigation, existing account schema and storage keys
remain intact. Checklist and Việc remain separate destinations.

- Checklist is for checking a situation. Fresh wording describes observable
  checks. Surveys have a separate section and the completion label “Đã trả lời”.
  Dated preparation has its own section and a link to Lịch.
- Eight action chains point to relevant plans in Việc. Two distinct outcomes
  extend the existing 30 plans; the other chains reuse existing plans. Creating
  a plan still requires choosing and confirming its steps in Mẫu việc.
- Saved legacy lists and every old run retain their original title, item labels,
  answers and progress. They remain accessible in the legacy section or history.
  No user records are moved, deleted or converted by the catalogue changes.
- Six explicit plan checkpoints open a relevant Checklist. Checking that list
  does not mark the plan step complete. Plan imports retain independent IDs,
  selected steps, editable names and their existing cover design.
- Hôm nay shows an actual near saved date when available, one useful feature,
  at most two separate unfinished entries, four direct tool shortcuts and two
  short editorial ideas. It keeps its name and leaves aggregation to Xem nhanh.
- Saved meals, ingredient matches, plan checkpoints, message drafts and bill
  tables may inform the feature. Every feature states its source. With history
  disabled, it shows clearly labelled general ideas. A bill table is never
  inferred to be unpaid. Ingredient matches describe names, not quantities or
  food safety. Refresh and “Ít phù hợp” affect the current visit only.
- Existing drafts and account conflicts retain their original resolution flow.
  A diary conflict does not block the read-only Hôm nay overview; conflicted
  groups are excluded from cross-module suggestions.

Validation: TypeScript, catalogue/assets validation, account-format and
read-only selector tests, all project tests, and server rendering of populated,
empty and long-text content states. Responsive container rules, dark theme and
reduced-motion rules are included. Browser-based phone layout and touch QA
require the managed preview's control-browser capability, unavailable in this
execution environment; server rendering is not a substitute for that check.

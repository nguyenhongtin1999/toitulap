# Wallet design continuity

Start future edits from the owner's chosen live experience. Version 8 is the baseline for the 2026-10-01 content-specific refinement; the rejected ledger-home variants are not the design direction.

Preserve the Tôi Tự Lập iOS shell, fixed-center title, OS mini-app grid, widget stack, search, Control Center, recent apps and dock. Keep both shared light and dark themes.

Give financial tasks content-specific compositions: reserve folio, dated cash rows, an itemized receipt, a user-target fund ring, a cost-estimate ticket, scoped recorded expenses, arithmetic comparison tiles and a searchable handbook. Do not make every screen a copy of Ăn gì or add decorative financial imagery.

Keep blank money distinct from zero; recorded transactions distinct from projections; user-entered paid amounts distinct from bank verification. Preserve consent, conflict handling, undo, account isolation and the existing record schema. No automatic payment, saving, decision, investment advice or fake score.

On 2026-12-24 the owner chose three looks for the five sections under the wallet balance (Dự tính 7 ngày, Sắp đến hạn, Tết, Sổ chi tiêu, Theo ghi chép): highlighter, squared exercise paper and a school timetable. They are combined into one notebook page in `components/wallet-notebook.tsx` and `app/wallet-notebook.css`. Every row is exactly one paper cell tall, so text stays on the ruled line; upcoming items from every wallet tool share one list; every amount on the page follows the Ẩn số tiền button.

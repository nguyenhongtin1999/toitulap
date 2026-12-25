# Wallet design continuity

Start future edits from the owner's chosen live experience. Version 8 is the baseline for the 2026-10-01 content-specific refinement; the rejected ledger-home variants are not the design direction.

Preserve the Tôi Tự Lập iOS shell, fixed-center title, OS mini-app grid, widget stack, search, Control Center, recent apps and dock. Keep both shared light and dark themes.

Give financial tasks content-specific compositions: reserve folio, dated cash rows, an itemized receipt, a user-target fund ring, a cost-estimate ticket, scoped recorded expenses, arithmetic comparison tiles and a searchable handbook. Do not make every screen a copy of Ăn gì or add decorative financial imagery.

Keep blank money distinct from zero; recorded transactions distinct from projections; user-entered paid amounts distinct from bank verification. Preserve consent, conflict handling, undo, account isolation and the existing record schema. No automatic payment, saving, decision, investment advice or fake score.

On 2026-12-25 the owner chose the look of the five sections under the wallet balance: Dự tính 7 ngày as a cobalt card with one picture tile per day, Sắp đến hạn as pastel picture tiles with ticket labels, Tết as a red card, Sổ chi tiêu as a category bar with picture tiles, and Theo ghi chép as two pastel rows. They live in `components/wallet-home-cards.tsx` and `app/wallet-home-cards.css`. An earlier exercise-paper version that mixed three looks on one sheet was rejected as cluttered, and a plain white version as monotonous: keep separate cards, one idea and at most one strong colour per card, and use pictures that say what an item is. Colour meanings are fixed (red-pink is late, green is money in, each spending category keeps its own colour) and always repeated in words. Upcoming items from every wallet tool share one list, and every amount on these cards follows the Ẩn số tiền button. Labels sit beside or above a picture, never on top of it: due labels are stuck to the top edge of their tile and the Tết label hangs from the left edge of the envelopes. The owner asked for this without making the labels smaller, so make room by moving things instead.

# Mặc gì — personal pages

Date: 13 October 2026. Builds on the approved v196 direction.

## Tủ đồ

A paper-style wardrobe overview uses the existing Mặc lại sticker and real ready, laundry and basic-combination counts. Ready/laundry counters act as local filter shortcuts: a click selects the corresponding status and the first matching garment group. Zero-count actions are disabled. The caption explains that counts cover the full wardrobe and that combinations do not assess fit or occasion.

Garment cards now have a compact source label and status indicator outside the photograph. CỦA BẠN identifies actual personal entries; MẪU THAM KHẢO identifies catalog references. Personal photos and garment artwork remain uncropped. State changes reuse the existing guarded save function. Personal edit/delete actions and the delete confirmation remain unchanged. The illustrated empty state uses a native hanger drawing, not invented garment data.

## Đã lưu

The album receives a sticker cover with real board/pin counts and clearer saved-card labels. A horizontal date-ticket row is shown only when records have a chosen day. It sorts a copied list by the stored ISO date without altering album order or the original records. It includes every dated board, with no “today/upcoming” inference or invented calendar entries. Opening a date ticket uses the same existing open-board/replacement-confirmation path as the album cover.

Empty board/pin states now use an abstract paper-album illustration and retain their original Phòng phối/lookbook actions. Wearing dates still live only in Mặc gì; no external calendar, notification, contact or sharing action is added.

## Cẩm nang

Twenty existing guides appear as themed paper cards with a category icon, readable title, note and exact step count. Search and category filtering retain their behavior. An opening recommendation highlights the existing Mặc lại guide only when the search is blank and the category is Tất cả. Its accessible label differs from the same article’s ordinary card, so returning from detail can restore focus to the control that opened it.

The compact guide list elsewhere in the app is retained. Existing guide steps, source links, reading dates and the disclaimer about non-realtime references are unchanged. No new fashion, medical, price or trend claim is introduced.

## Visual and interaction behavior

Existing yellow, olive and lilac stickers and theme tokens are reused. New overview fades/status pops are finite, 240ms effects. Guide/date cards and personal-photo buttons have a short press response and optional desktop hover lift. All effects respect the existing user still preference and system reduced-motion preference. Decorative drawings cannot intercept clicks. Touch controls retain at least 44px; garment state selects use 16px text.

No wardrobe/board schema, catalog ID, photo asset, account access, consent flow or backend binding changes. Existing owner guards, reload/conflict handling, remix/undo, saved-board dates and exports remain in place.

## Checks

- TypeScript: `tsc --noEmit` passed.
- Clothing checks: 28/28 passed, with expanded new-section callbacks and rendering assertions.
- Server rendering: 20 view/theme combinations, 438 named buttons and eight preset artworks; loaded, empty, conflict and personal-photo states.
- New checks cover disabled zero counters, both status shortcuts, all garment states, personal edit/delete actions, reference-only restrictions, both album empty actions, sorted date tickets, omission of undated boards, non-mutating inputs, and all 20 guide callbacks/step counts.
- PostCSS checks include scoped/narrow-width styles, finite animations, user/system motion suppression, clear control naming and the 16px/44px state select.
- Full suite: 850/851 passed. The unchanged pre-existing Checklist receipt assertion remains the only failure. No Checklist file was edited.
- Direct browser visual/interactive QA remains unavailable. No Safari/iPhone layout verification is claimed.

## Phone review

Check both themes and motion settings. In Tủ đồ, use each nonzero counter, switch garment groups, edit a personal-photo item and change its state. In Đã lưu, open a dated board, verify replacement confirmation, edit its date through the existing control and check delete/undo. In Cẩm nang, search, switch categories, open the featured and ordinary versions of the Mặc lại guide and confirm return focus/scroll. Inspect full photographs, horizontal date scrolling, card text and bottom-navigation clearance.

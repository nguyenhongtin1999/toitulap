# Mặc gì — style tickets and illustrated remix

Date: 13 October 2026. Builds on published v195.

## Design changes

The home style selector is now a horizontal row of paper-ticket cards, each paired with a native-vector sticker. The selected ticket uses the app's yellow accent; the other cards inherit Sáng/Tối surfaces. Labels and outfit counts remain visible, rather than putting text inside decorative shapes. The row uses the existing real style filter and preserves all choices, including Tất cả. Its counts are derived from the catalog: Thanh lịch has two reference outfits, and Tất cả has eight. No popularity, personal-fit or AI-score claims are added.

The sticker pack grows from four to eight. The original Gu riêng, Remix, Chơi màu and Mặc lại IDs remain intact. Four additions introduce more character:

- **Chill thôi**: coral cloud with doodled eyes.
- **City mode**: ink-colored stamp, white lettering and corner marks.
- **Sport mode**: chartreuse badge with a small lightning doodle.
- **Nhẹ tênh**: pink-lilac flower with hand-drawn sparkle marks.

These are code-native vectors, not raster images. They stay sharp at small sizes, use no external asset service or new dependency, and are available in the same cover sticker picker. They do not enter saved-board or garment data. Sticker choice remains separate from the style filter and is kept only in the current mounted workspace session, as explained in the picker.

## Practical remix cards

Phòng phối now shows the currently selected shoes, bag and outer layer on three illustrated cards. A real personal-garment photo is reused when supplied; catalog items use the existing native garment sketches. Names and accessible action labels identify the current item. Optional absent bag/layer choices are displayed as Chưa thêm. Locked slots show Đang giữ and retain their disabled action with an explanatory title. These are outfit illustrations, not exact product photographs or virtual try-on.

Clicking a card still calls the same one-piece remix operation. All existing wardrobe-only filtering, missing-alternative feedback, owner guards, undo, replacement confirmation and save behavior are retained. No additional item is selected merely by opening or rendering the new cards.

## Motion

New short effects clarify selecting a style ticket, selecting a garment, checking a selected item and locking a slot. Remix artwork fades when its selected item changes. Button presses and supported desktop hover have a small lift/scale response. Each new animation lasts 240–300ms; no effect loops. Artwork keys change only non-interactive illustration nodes, leaving action buttons mounted.

Existing user and system reduced-motion handling disables every added animation/transition. Hover and press motion explicitly require both system no-preference and the user's motion setting. Decorative vectors and ticket cutouts cannot intercept clicks. The app's navigation, bottom safe-area spacing and theme settings are unchanged.

## Verification

- TypeScript: `tsc --noEmit` passed.
- Clothing checks: 28/28 passed, with expanded sticker, style-filter and actual-remix-art assertions.
- Server rendering: 20 view/theme combinations, 432 named buttons, eight reference artworks, loading/conflict/personal-photo states.
- Callback checks cover all eight sticker choices, all catalog style choices and their exact counts, empty/new-style fallbacks, disabled locked remix, every reference preset's current accessory names and a personal bag photograph. Catalog and outfit inputs remain unchanged by decorative/filter interactions.
- PostCSS validates all new keyframes, finite sub-500ms animation, text contrast for all four new sticker palettes, scoped/narrow-width styles and user/system motion suppression.
- Full suite: 850/851 passed. The pre-existing unrelated Checklist receipt assertion still fails; no Checklist file was changed.
- Browser visual and interactive QA remains unavailable in this Sites container. No Safari/iPhone layout verification is claimed.

## Phone review

Swipe the style ticket row, choose each style and check the cover and reference counts; try each of the eight stickers. In Phòng phối, inspect current shoes/bag/layer, a missing optional piece, a locked piece and a personal-photo piece. Remix and undo one item, then save/reopen a board. Repeat with Sáng/Tối, the app's Giảm chuyển động preference and the device's reduced-motion preference. Check readable labels, unclipped artwork, horizontal scrolling, touch targets and bottom navigation clearance.

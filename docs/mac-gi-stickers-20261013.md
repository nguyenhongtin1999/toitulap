# Mặc gì — stickers and micro-interactions

Date: 13 October 2026. Builds on the published v194 lookbook.

## Visual direction

A restrained fashion-scrapbook layer on the existing yellow, olive and lilac design system. Four native-vector die-cut stickers have a white cut border, fine ink edge and light paper shadow:

- **Gu riêng**: yellow starburst seal.
- **Remix**: lilac ticket with perforation marks.
- **Chơi màu**: cobalt bubble, white lettering.
- **Mặc lại**: olive oval with hand-drawn curved arrows.

Stickers are implemented in `components/clothing-stickers.tsx`, with scoped styling in `app/clothing-os.css`. No raster assets, font downloads, animation library, generated product photographs or new network requests are needed. The two v194 reference images are unchanged.

## Working interactions

The home cover has an expandable **Đổi sticker** picker. Its four buttons update the cover decoration immediately, without changing the selected outfit or saving a new record. This presentation choice is kept in the mounted workspace session and reset on account change or reload; the picker explains this limit. This is not an album-sticker or exported-image feature.

The picker also exposes **Cho phép hiệu ứng**, connected to the existing `still` preference. The device's `prefers-reduced-motion` setting always overrides it. The existing control-center motion setting is retained and controls the same preference.

Stickers also accompany the Phòng phối banner, rewear comparison and palette study. They stay outside the main garment-photo content. Decorative elements are `aria-hidden`, do not intercept pointer events and are not presented as independent actions. The cover's tape is confined to the photograph's upper border/background.

## Effects

- Cover-photo replacement: 240ms fade, no automatic carousel.
- Sticker selection: 380ms short settle, without moving the surrounding layout.
- Outfit-canvas and palette replacement: 240ms, 3px reveal. Keys only replace non-interactive artwork; picker/navigation buttons retain focus and identity.
- Bookmark selection: 300ms icon pop and six 480ms sparkles. Sparkles end invisible.
- Supported desktop hover: 2px lift. Touch-button press: 0.98 scale, 160ms transition.

No effect loops, flashes, timers, scroll listeners or animation-frame loops were added. All motion/transition is disabled under the user’s **Giảm chuyển động** setting and the system reduced-motion preference. Static sticker angles remain as part of the layout.

## Data and scope

No storage schema, catalog ID, garment selection, photo asset, saved-board format, ownership data, access configuration or account behavior changed. Existing remix/undo, personal-garment photos, replacement confirmation and wearing-date safeguards remain in place. Decorative sticker choices never enter wardrobe or saved-outfit records. The motion toggle reuses the existing preference and existing guarded save path.

## Verification

- TypeScript `tsc --noEmit`: passed.
- Clothing checks: 28/28 passed, including the added sticker/motion test.
- Server-rendered checks: 20 screen/theme combinations, 424 named buttons, 8 outfit artworks, loading/conflict/personal-photo states.
- New callback checks exercise all four stickers, the motion toggle, selected states, decorative-only rendering, unchanged outfit data, and continued use of the exact reference artwork.
- PostCSS checks verify native decoration cannot intercept actions, sticker text contrast, finite sub-500ms animation, touch targets, focus, narrow-width styles, and disabling both animation and transition through user/system settings.
- Full suite: 850/851 passed. The unchanged Checklist receipt test still fails on its previous “Đã lưu 1 kết quả” assertion. Checklist code was not edited.
- Browser visual QA is unavailable in this Sites container. No direct Safari/iPhone or interactive browser test is claimed.

## Phone review

On an actual narrow phone, inspect both Sáng/Tối modes; open **Đổi sticker** and choose each label; confirm only decoration changes. Toggle **Cho phép hiệu ứng** and separately enable device-level reduced motion. Test the cover’s previous/next controls and bookmark, then change one garment in Phòng phối and try each palette. Confirm photos remain uncropped, decorative stickers do not cover clothing or controls, and the bottom dock remains reachable.

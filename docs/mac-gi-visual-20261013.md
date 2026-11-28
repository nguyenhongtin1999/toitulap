# Mặc gì — visual update, 13 October 2026

## Implemented changes

- Larger, upright outfit cover with a prominent “Phối bộ này” action, bookmark, previous/next navigation and two compact alternative previews. The cover shows the full outfit rather than cropping its garments.
- New olive-paper denim cover and lilac-paper clean cover, used consistently in the home cover, outfit library, detail view and exact-preset outfit canvas.
- “Một áo. Hai cách mặc.” compares Denim and Utility, which both use the existing `tee-white` catalog ID. Each look can be opened or used as the starting selection. The shared-piece component declines mismatched look data.
- Tông màu now has six selectable palettes, a single focused color study with labels and hex codes, and outfit links filtered by the selected palette. The home burgundy card opens the matching palette. This does not recolor existing garments.
- App typography and light/dark tokens remain inherited. Existing app chrome, account storage, saved outfits, outfit remix/undo and wearing-date behavior are unchanged.

## Photography and generation provenance

Mode: built-in image generation, reference-image editing. Both reference files were inspected before editing. No people, virtual try-on, product-price claims or new outfit ownership claims were added. Generated photographs are outfit illustrations, not exact product photographs; despite preservation instructions, generation can subtly change stitching and other details.

Original source images remain intact:

- `public/clothing-assets/denim.webp`
- `public/clothing-assets/clean.webp`

New non-overwriting, versioned siblings:

- `public/clothing-assets/denim-cover-v194.webp` — 1000 × 1250, 51,900 bytes
- `public/clothing-assets/clean-cover-v194.webp` — 1000 × 1250, 35,644 bytes

Outputs were visually inspected, then mechanically resized and encoded to WebP. No new image is used for a customized outfit: an exact catalog preset uses its reference photo, while a custom selection uses the existing garment artwork/personal-photo canvas. No selection ID or storage schema was changed.

### Denim prompt

Use case: precise-object-edit. Asset type: a photographic fashion flatlay cover for the Vietnamese mobile app Mặc gì. Image 1 is the edit target. Replace ONLY the plain grey background with a sophisticated muted pistachio/olive-tinted studio-paper background, softly lit with a clean natural directional studio shadow. Preserve every garment and accessory EXACTLY: navy short-sleeve denim overshirt, white tee, ivory wide-leg trousers, cream canvas tote, and the pair of black low-top sneakers. Preserve their colors, proportions, fabric textures, shape, count, details, top-down view and original positions. Keep the entire outfit fully in frame in the original portrait 4:5 composition. Realistic premium editorial photography, crisp but natural cotton and denim, restrained color, appealing to a young fashion audience. No person, mannequin, additional prop, text, lettering, logo, watermark or UI. Do not redesign or recolor clothes. Background and gentle lighting only.

### Clean prompt

Use case: precise-object-edit. Asset type: a photographic fashion flatlay cover for the Vietnamese mobile app Mặc gì. Image 1 is the edit target. Replace ONLY the plain grey background with a sophisticated muted lilac-tinted studio-paper background, softly lit with a clean natural directional studio shadow. Preserve every garment and accessory EXACTLY: ivory crew-neck short-sleeve tee, charcoal wide-leg trousers, small black crossbody bag with its strap, and the pair of white low-top sneakers. Preserve their colors, proportions, fabric textures, shape, count, details, top-down view and original positions. Keep the whole outfit fully in frame in the original portrait 4:5 composition. Realistic premium editorial photography with clean material texture and restrained color, appealing to a young fashion audience. No person, mannequin, additional prop, text, lettering, logo, watermark or UI. Do not redesign or recolor clothes. Background and gentle lighting only.

## Verification

- TypeScript: `tsc --noEmit` passed.
- Clothing test group: 27/27 passed.
- Server-rendered UI checks: 20 view/theme combinations, 414 named buttons, 8 preset artworks, loading/conflict/personal-garment states. New palette callbacks, previous/next controls, shared-shirt guards and non-mutating catalog behavior are covered.
- Full suite: 849/850 passed. Existing unrelated failure: “Checklist action forms and receipts preserve honest state and explicit exact-record navigation,” whose receipt assertion expects “Đã lưu 1 kết quả.” Checklist source was not edited.
- CSS parsed with PostCSS; scoped tokens, narrow-width rules, 44px controls, focus visibility and reduced motion were checked. This is not a browser layout test.
- Browser visual QA was unavailable in this Sites container. No direct Safari/iPhone or interactive browser verification is claimed. Review those surfaces after publication.

## Manual review priorities

Open “Mặc gì” on an actual phone. Check the full cover at narrow width, bookmark/previous/next, both shared-shirt starting presets, each of the six palettes and return focus from outfit detail. In Phòng phối, remix a single item, undo it, save the outfit, choose a wearing date, and verify that personal photos still remain distinct from catalog references. Repeat in Sáng/Tối. Check horizontal scrolling rails and bottom navigation clearance.


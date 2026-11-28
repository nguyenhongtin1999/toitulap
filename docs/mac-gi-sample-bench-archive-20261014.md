# Mặc gì — Sample station & acrylic archive

Continues published v211 on the existing Site, preserving identity, audience, the existing record schema, images and sticker designs.

## Experience

- **Mặc gì → Phối đồ:** a powder-coated mini monitor has six faces and 26px shell depth. Five finishes (cloud blue, peach pink, mint, butter and lilac) accompany mechanical group keys and a before/preview switch. Choose a real shoe, bag or outer layer and see the entire outfit before applying it. Selecting a candidate or changing the preview does not write a selection. Applying uses that exact candidate and unchanged baseline, changes one slot and reuses the existing conditional undo. After applying, return to the current view; another candidate must be previewed before applying again.
- Held groups, incomplete outfits, removed candidates and the ready-only setting have explicit states. Optional empty bag/layer entries remain valid. Personal items retain their actual names, photos and readiness; colors and photos never imply ownership. The existing random remix remains available in a native disclosure.
- **Mặc gì → Đã lưu:** three acrylic inventory charms show total saved boards, known pinned outfits and boards with an empty wearing date. Each charm opens its actual group. The undated action resets other album filters and selects the undated scope. Search, occasion and sorting combine with this scope; date edits and deletions immediately affect counts and results. No calendar entry or reminder is created.
- Charms have 5px thickness and pivot at their eyelet, attached to the fixed metal ring. New motion remains finite and respects Still and system reduced motion. Finish and preview state are local presentation preferences.

## Verification

- `node --test tests/clothing*.test.mjs`: **91 passed, 0 failed**.
- Added six meaningful tests: non-mutating previews and exact application across all catalog outfits; stale/held/unavailable candidates; personal garments and undo compatibility; combined undated filtering and date edits; depth, eyelet attachment, narrow charm clearance and color contrast; native control callbacks.
- Added **440 server-rendered variants** across five finishes, two themes, both motion flags, three groups, available/held/missing/personal/ready-only/dress states and archive scopes. Existing loaded, empty and conflicted workspace states also render successfully.
- `node node_modules/typescript/bin/tsc --noEmit --incremental false` and `git diff --check`: passed.
- All **79 pre-existing sticker CSS rules** remain verbatim; `components/clothing-stickers.tsx` is unchanged.

Browser control is unavailable in this environment. These checks do not verify browser layout, actual animation rendering, Safari/iPhone or touch operation on a real device.

# Wardrobe storage — phase 1

The wardrobe video specification is implemented inside the existing Mặc gì workspace. Tủ đồ now records usual homes, descriptive groups and resumable organisation runs. Chăm đồ adds an individual putaway check. No new mini app or exhibition inventory is created.

## Behaviour

- Six location types; nested paths; rename and move; removal retains garments, groups, child locations and organisation notes.
- Descriptive groups never add garment inventory. Only explicitly marked reference pieces and personal pieces are available for placement.
- A three-step organisation run reviews one area, chooses a layout and asks the user to try retrieving and returning a real item. Progress can be reopened; completion requires explicit trial and convenience checks.
- Putaway checks dryness, unresolved care and ironing before an individual readiness confirmation. A usual home and a confirmed placement are separate. “Sẵn sàng, cất sau” leaves placement pending.
- Drafts survive reopening. Care-state changes invalidate old putaway checks. Laundry/removal invalidates placement confirmations without discarding the usual home.
- Failed saves retain form values and never display a successful readiness change. Close/exit protects unsaved changes. Conditional undo rejects intervening changes.
- Light/dark themes, touch targets, keyboard focus and reduced motion follow the existing workspace.

## Compatibility

This phase adds optional `storage` metadata to `ttl-life-clothing-v1`. The existing `wardrobe` map remains the only readiness authority. Old records are not automatically seeded or replaced. Personal pieces retain their current 16-item limit. Locations, groups, runs and drafts use the existing owner-scoped clothing consent, account conflict handling, export and backup paths.

The later v2 schema in the product specification remains a proposal. New care-label lessons, ironing guidance, saved-content/task kinds and interactive model lessons are outside this phase.

## Validation

- 67 tests passed across storage, clothing records, personal pieces, clothing operations, care, screen rendering and accounts.
- Storage React smoke covers failed writes, one-piece confirmation and undo.
- Browser QA: location and group creation; saved step and note after reload; completion guard; putaway button guards; confirmation and undo; dirty-close recovery; accentless search; light/dark layout.
- Production build runs the repository's content, TypeScript and artifact checks before packaging.

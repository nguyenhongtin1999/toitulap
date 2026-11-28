# Mini-fridge colour and decoration · 2026-10-22

The Ăn uống mini-fridge now has a collapsible “Màu & trang trí” panel, following the washing machine's selection pattern, with refrigerator-specific artwork. Eight enamel colours include the existing sky, sage and cream, plus rose, lilac, butter, pearl and a metallic champagne finish. Six styles are original, citrus branches, lily of the valley, ceramic medallions, cherry bows and a crescent constellation.

The panel shows an actual two-door front preview in the chosen colour. Changes apply immediately, including while either door is moving. Reset affects appearance only. Only `{colour, decoration}` is saved, under the independent `ttl-mini-fridge-look-v1` localStorage key. Reading storage never writes it. Invalid JSON, unknown values, unavailable storage and full storage leave an interactive model. Food specimens and practice progress remain transient. Washing machine settings and pantry records are untouched.

A single local vector master supplies the previews, isometric fallback and native Three.js face texture. Each curved door has global cabinet UV coordinates, so the print is upright and continuous across the real door gap, and remains attached to its own hinge. The body's enamel recolours while handles, gaskets, inner liners, glass shelves and sample food retain their materials. The original pear magnet, note and small badge return with the original style and are hidden for printed styles. Champagne uses an actual metallic PBR finish. No generated asset, image decode or network download is required.

Printing owns one material and at most one reusable 512 × 1024 RGBA texture for both doors. Updating the print reuses its texture, does not rebuild the renderer or reset the camera, and does not start a new animation loop. Resources dispose once on unmount/context loss. No new dependencies or changes to the other Ăn uống content or the washing machine.

## Validation

- 38 relevant tests pass across mini-fridge appearance, two-door model, 3D model and meal integration.
- Original v399 geometry, lids, labels, textures, colours and instancing hashes remain exact for fish, rice A, rice B and vegetables.
- Native tests exercise all 48 colour/style combinations, handle ray casts, cream interiors, resource bounds/disposal, curved-face UV orientation and independent hinges.
- Actual React tests exercise setting retention on remount, malformed/blocked storage, appearance-only writes, an unchanged washing-machine key, camera/renderer preservation during moving-door style changes, context recovery, SVG fallback, all three practices and cleanup. Only the GPU boundary is replaced in the 3D UI fixture.
- TypeScript check passes. Offline renders of the vector previews, native texture pixels and fallback were visually inspected.
- Direct browser/device WebGL, responsive layout and touch rendering were not verified in this environment. The earlier browser URL-policy block was not bypassed.

Relevant command: `node --test tests/mini-fridge-appearance.test.mjs tests/mini-fridge-two-door.test.mjs tests/mini-fridge-3d.test.mjs tests/mini-fridge.test.mjs tests/meal-os.test.mjs tests/meal-discovery.test.mjs`

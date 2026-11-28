# Mặc gì — Destination board & preparation focus

## Scope

Continue the published v210 project without changing identity, sharing, data schema, personal wardrobe, existing images or sticker styles.

- **Mặc gì → Đi đâu:** a pastel powder-coated split-flap destination board with six solid faces, 12px thickness, metal screws and finite letter settling. Four selectable casing finishes: cobalt, peach, mint and violet. Display the actual selected occasion, explicit valid wearing date and user-selected weather condition; never imply a live forecast. Add 18 short tips (three per occasion), three native tip selectors, links to the existing exact guide IDs, occasion-filtered Lookbook and preparation routes. Its checklist fraction is a read-only summary of the existing occasion checks.
- **Mặc gì → Chuẩn bị / Trước khi đi:** a rubberized control pad shows one actual preparation item, one native checkbox toggle and its practical tip. Previous/next, a native item selector and next-pending navigation only change the displayed item. Marking retains the item on screen. Completion uses valid checked IDs, not navigation or inferred clothing readiness. The meter counts checked items once.
- Switch to **Hộp kiểm tra** to retain the existing metal case, lid motion and checklist. Both modes edit the same preparation checks. Reset clears only that existing checklist. A single remaining current item gets explanatory text instead of a no-op next-pending button.
- Finish colors and view cursors are local presentation state. They do not add persisted preferences or modify saved outfits. Native touch controls remain at least 44px; the switch label is 60px tall. All new motion is finite and respects existing Still and system reduced-motion rules.

## Verification

- `node node_modules/typescript/bin/tsc --noEmit --incremental false`: passed.
- `node --test tests/clothing*.test.mjs`: **85 passed, 0 failed**.
- New coverage: six occasions, all five weather choices, four finishes, two themes, both motion flags; focus, full checklist, empty/single/partial/complete states. **560 new server-rendered variants**, exact guide/check callbacks, explicit date validation, cursor stability, wrap/next-pending behavior, ignored duplicate/unknown checked IDs, no record mutation and label contrast.
- Preserved all **79 existing sticker CSS rules** verbatim and left `components/clothing-stickers.tsx` unchanged.
- `git diff --check`: passed.

These are source, behavior and server-rendering checks, not browser layout or device tests. Browser control is unavailable in this environment; no direct Safari/iPhone or visual screenshot QA was performed.

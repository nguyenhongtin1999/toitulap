# Nhà — subview UI refinement, 14/10/2026

## Scope

Continue from published v224 (`41aae2309920dc1044672023834291831293ef0f`) after the user selected UI refinement. Only House presentation, illustrations, styles and its presentation checks change. Mặc gì, the House catalog and guidance, record schemas, persistence and hosting access remain unchanged.

## Presentation

- Eight subview headings share a paper-card layout with category colors and compact illustration. Cleaning/organizing use the actual selected room; other tools use their corresponding illustration.
- Cleaning/organizing show a compact ring with the actual checked/total values and one accessible progressbar. The existing native step checkboxes receive individual cards and a checked style. Completion labels and task behavior are unchanged.
- Essential-item cards display their existing have/need/later/unrecorded status through a readable badge and a colored edge. Native status selections still use the same Home write path.
- Studio object choices become native checkbox cards with 18 local vector object illustrations. Their IDs, names, notes, selection and add-to-cost behavior are unchanged; rendering/selecting an object does not assign a price or add a cost row.
- Guide cards gain category corner accents; guide details use a compact illustrated cover with the original note and actual step count. Sources and steps are unchanged.
- Cost fields receive clearer grouping and 44px add/remove buttons. Narrow layouts, keyboard outlines, dark mode and the existing reduced-motion setting are retained.

## Verification

- All 11 House tests pass, including 54 rendered combinations of nine views, two themes and three Home data states; loading/conflict and legacy records also pass.
- Extended presentation checks cover all 18 object checkbox callbacks, initial selected states, every illustrated object, all actual checked-step counts of cleaning/organizing plans, and all guide covers without mutating records/catalogs.
- TypeScript passes with `--noEmit --incremental false`, scoped CSS/color checks pass and `git diff --check` passes.
- The 18 new vector object illustrations were rasterized solely for local artwork inspection with Sharp and visually inspected. This does not test browser layout or client interactions.
- Mặc gì and House catalog/core/base styles/hosting manifest match v224. Browser preview and direct Safari/iPhone interaction are not verified in this environment; no browser QA result is claimed.

Build and publication are completed through the Sites workflow after source checks.

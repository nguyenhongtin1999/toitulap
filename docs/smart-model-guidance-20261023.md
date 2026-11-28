# Nearby model guidance — 23 October 2026 (Asia/Saigon)

The IMG_2757 reference prompted restoring the v407 viewport structure for both Mini Fridge and Mini Kitchen, without the rejected extra caption row and top label gutter. The follow-up IMG_2759 request removes the target rings and basic compartment labels while keeping the short curved arrows and useful part names.

## Placement and presentation

- Show only a short curved arrow at the part, without a dot, circle, filled centre or ring. The existing transparent 44 px touch target and full accessible action description remain; the actual model part can still be tapped.
- Omit the complete visual guide for the refrigerator door and freezer: no basic name ("Ngăn mát" / "Ngăn đông"), standalone arrow, or invisible guide button. Apply this in both native 3D and the SVG fallback. The model's actual door handles and existing action buttons still work. Keep useful labels/arrows such as thermometer, dial, ice tray and food samples, plus existing lesson instructions.
- Measure the label's actual rendered size. Search nearby empty space against individual projected mesh bounds and the existing viewport controls. Keeping the mesh regions separate preserves the useful gap between the refrigerator and preparation table.
- Keep the nearby label distance capped at 72 CSS px. Use a restrained cubic curved arrow with an open head and a faint contrast under-stroke. Its tip now reaches the actual target, with no leftover gap for the removed ring. Prefer a gentle upward bow or inward bow for vertical connections; reverse or reduce the bow to clear controls and viewport edges. Omit cramped or blocked arrows. Captionless arrows have a minimum 28 px tail-to-target distance to stay legible. Retain a safe previous label position through small view changes. Hide the visual guide when the frame is crowded, the part is occluded, an object is moving, or a safe layout cannot fit.
- On the SVG fallback, derive occupied regions from the displayed SVG geometry and its screen transforms. Missing geometry APIs safely omit the visual overlay.
- Keep the original Cò Vàng explanation and action below the model. No extra guide row or header space is added. Existing frame dimensions, cameras, shapes, colours, decorations, lessons, and user records are unchanged.
- Reuse each model's existing theme colours. Recompute on camera/frame changes, element resize, and page visibility; no separate animation loop is introduced.

The kitchen's corrected fallback part anchors from the preceding revision are retained so the arrow follows the same physical part as the native model.

## Verification

- TypeScript check passes.
- Geometry tests reproduce the supplied front view with the freezer open and lower door closed at mobile widths. At 353 px, “Khay đá” fits immediately left of the freezer. Independent rays through label rectangles verify they leave actual visible native geometry clear; kitchen targets are checked through multiple camera views too.
- Arrow geometry checks cover the open head, exact endpoint, terminal direction, control avoidance and crowded connections. Native and fallback viewports share this SVG arrow implementation; it creates no global SVG marker IDs or extra animation loop. React checks verify that both basic door guides stay hidden while real door taps and useful ice-tray guidance still work.
- React checks cover the restored overlay hierarchy, visible freezer label/connector, hide/restore during suspension, original part actions, lessons, camera gestures, fallback/recovery, renderer sleep and cleanup.
- Meal and pantry regression checks remain in the targeted suite. No food, pantry or meal data is written by the practice models.
- An offline SVGRenderer composition uses the actual native meshes/cameras to review label placement in light/dark palettes. It is a software geometry/layout review, not a WebGL or browser screenshot. Direct iPhone/WebGL layout is not verified in this environment.

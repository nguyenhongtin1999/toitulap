# Mini-fridge · yellow metal, side prints and anchored orbit

## Requested behaviour

- Champagne becomes “Vàng ánh kim”: saturated yellow `#e7bf4d`, a metallic shell with metalness .84 and roughness .24, plus a metallic printed finish and matching swatch/preview. The persisted `gold` ID remains valid, so existing choices pick up the new finish automatically.
- Apply the selected artwork to the front and both exterior sides. Keep the rear, top, interior, gaskets and handles plain. Side UVs have opposite horizontal directions so the artwork is upright and unmirrored when viewed from outside either side.
- Rotate around the cabinet's own fixed vertical centre without automatic zoom changes during a 360-degree turn. Two-finger gestures zoom without translating the cabinet.

## Implementation

The existing hollow shell keeps its actual geometry. Its outward-facing side triangles are grouped for the existing print material; the rear and other surfaces retain enamel. Both sides and doors reuse the same single 512 × 1024 texture. Selecting the original style restores unprinted enamel. The SVG fallback also projects the artwork onto the visible side with a scoped clip path. No extra image decode, asynchronous repaint, GPU texture, physics body or renderer is introduced.

The fridge camera now targets `[26, 23, 44.5]`, the cabinet centre, and fits the fixed swept envelope with a horizontal radial bound independent of yaw. Opening either door, moving food and changing appearance do not reset that centre or zoom. The camera normalizer rejects translations for this model only; the shared packing gesture engine and its other consumers retain their original pan functionality. Resize and intentional zoom/pitch changes still work; the cabinet stays upright. Food close-up mode uses its own fixed centre and restores the whole-fridge view afterwards.

The v399 food assets, two independently hinged doors, left-side handles, lessons, pantry data and other pages are unchanged.

## Verification

30 relevant tests pass: mini-fridge appearance (6), orbit stability (2), 3D model and real React fixture (8), two-door/v399 food preservation (7), SVG/state/React integration (7). Tests cover both side prints using real rays and sampled UV pixels, plain rear surfaces, all 48 colour/style combinations, resource bounds and disposal, centre/height/scale invariance over complete orbits at multiple viewport shapes, pitches and zooms, asymmetric pinch without pan, and unchanged pan behaviour for the packing model. The existing food asset hashes still match v399 exactly. TypeScript passes.

Offline renders of the actual native triangles with depth-buffered UV sampling and the SVG fallback were inspected. These verify geometry and artwork placement, not GPU/PBR fidelity or browser layout. Direct iPhone/WebGL testing remains unavailable; the earlier browser URL-policy block was not bypassed.

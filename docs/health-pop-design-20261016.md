# Sức khoẻ — expressive Gen Z interface

The overview combines a dark editorial cover, coral/lilac/mint bento, direct shortcuts, a segmented personal notebook, a paper visit ticket, an insurance row and mixed reading layouts. The eight tools retain their functions while gaining distinct covers and varied daily-care tiles. Panel titles and close controls remain fixed above an independent scrolling body.

## Assets and prompts

Generation mode: built-in image_gen. The two images were inspected and encoded as 640 × 640 WebP with transparency preserved. No objects were removed or composited during encoding.

- Hero: [care-your-way-v1.webp](sandbox:/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/health-art/care-your-way-v1.webp).
- Reading cover: [quiet-night-v1.webp](sandbox:/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/health-art/quiet-night-v1.webp).

Hero prompt:

```text
Use case: stylized-concept. Asset type: isolated hero illustration for the Vietnamese young adult daily-life app Tôi Tự Lập, health page. Create one premium playful 3D still life: a large coral pink glossy soft sculptural heart supported by a chunky translucent lilac orbit, with a small mint reusable water bottle at its lower left and a small warm yellow sun bead behind its top right. Three-quarter studio view, sculptural plastic and frosted resin, polished art direction for a Gen Z mobile app, tactile soft rounded forms, confident coral/lilac/mint accents, clean highlights and subtle contact shadows. Composition compact square, entire objects clearly inside frame with generous transparent padding, strong silhouette readable at 160px. Heart does not have a face, pulse chart, medical cross, letters or numbers. Isolated on truly transparent background, no colored square behind it. No text, no watermark, no scenery, no additional objects.
```

Reading cover prompt:

```text
Use case: stylized-concept. Asset type: editorial card illustration for the sleep-reading section of a Vietnamese Gen Z daily-care mobile app. One beautifully art-directed dreamy miniature 3D scene: a soft lavender pillow resting on a curved cloud-like mint cushion, a large warm cream crescent moon floating just behind, two small amber stars. Chunky sculptural toy forms, frosted resin mixed with soft tactile fabric, tasteful warm and cool contrast, sophisticated editorial 3D render, three-quarter view with subtle contact shadows, no character, no face. Compact square composition with every object fully visible, generous transparent padding, clear silhouette at small size. Isolated on a truly transparent background. No text, no lettering, no clock, no numbers, no logo, no watermark, no scenery.
```

## Verification

- Targeted health, navigation and action-boundary suite: 43 tests. The health UI suite performs 85 SSR/controller renders and 66 explicit actions across all nine views, all panels, every guide and both themes. New checks cover all three shortcuts and the featured reading action.
- TypeScript, CSS parsing, source comparison and the production build are checked before publication.
- Named bento areas reset at narrow widths to avoid implicit extra columns. Fine-pointer hover effects respect reduced-motion preferences. Reduced-transparency and backdrop-filter fallbacks remain.
- Clinical catalogue, health state/effects/calculations, shared dialogs, export helpers and Incident pages remain identical to the preceding source. No inferred readings, clinical claims or automatic medical actions were introduced.

The Browser plugin was unavailable. No direct viewport, screenshot, focus-trap, telephone or download verification is claimed. Asset inspection and SSR/controller checks do not replace browser visual QA.


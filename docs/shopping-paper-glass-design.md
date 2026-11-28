# Cần mua — paper, Aurora and glass

Updated the shopping body to the approved Incident/Health language: warm cream, cobalt actions, lilac/sage/sky washes, white cut edges, static paper tag, frosted cards and soft Aurora. The shared top header and Home / Back / More controls retain their existing CSS, palette and component.

The cover separates pending and urgent counts, and uses an em dash while data is unavailable or conflicted. Search/add precede the seven existing filters. Rows separate quantity, priority and price; purchased rows show a checked control and struck title. The estimate identifies missing prices and never calls an entirely unpriced list zero. The editor uses the existing portal/focus trap with a dedicated scrolling body. Share content still excludes prices, shops and private source notes. Storage errors appear before the controls; the existing storage, consent, conflicts, undo and export mechanisms remain in use.

EverydayShell accepts an optional heading. Existing consumers retain the default title and note. New CSS is scoped to the Shopping body and its dialog; it does not set app-level header tokens or alter shared navigation. Both themes, narrow containers, reduced motion, reduced transparency and no-blur fallback are supported. The illustration and sticker are decorative, not purchase confirmation.

## Image asset

Built-in image_gen tool; transparent background. Inspected the generated image, then optimized it to a 400 × 400 WebP retaining alpha (26,516 bytes).

Saved path: /workspace/scratch/6ea60a691da4/ttl-health-refresh/public/shopping-art/essentials-paper-v1.webp

Code-native sticker and cover: /workspace/scratch/6ea60a691da4/ttl-health-refresh/components/shopping-paper-art.tsx

Final prompt:

Use case: stylized-concept. Asset type: a single decorative editorial hero illustration for the shopping list section of the Vietnamese young-adult mobile app Toi Tu Lap. Subject: one friendly sage green reusable canvas tote bag with rounded cobalt handles, containing a small buttery yellow unlabelled box, a lilac reusable bottle and two simple green vegetable leaves. A small blank cream receipt card leans gently against the bag. One cohesive everyday essentials still life. Style: refined Gen Z tactile cut-paper mixed with smooth matte clay, subtle 2.5D depth, clean simple rounded shapes, restrained soft shading, fine charcoal edge and delicate off-white die-cut rim. Palette: warm cream #fffdf7, cobalt #345bdd, buttery yellow #ffd51e, muted lilac #ddd1fc, sage #dbe6ad, pale sky #bedcff. Professional, friendly and calm, like thoughtfully designed stationery. Composition: centered single object cluster, occupies 78 percent of a square canvas, generous clear margins, strong silhouette recognizable at 100 pixels. Background genuinely transparent alpha; no rectangle, backdrop, scenery or floor. Only a minimal contained shadow. No text, numbers, letters, prices, brands, logos, checkmarks, faces, digital screens, chrome or holographic reflection. This image represents shopping essentials only, never purchased/completed status.

## Verification

Shopping SSR/controller coverage checks all seven filters in both themes, unknown versus zero prices, accent-insensitive search, add/edit/save/delete/restore, undo, share privacy, failed-save handling, unavailable/conflicted data and the default shared shell heading. Existing shopping data, cross-app handoff, navigation and Health regression checks are retained. CSS parses and compiles for Safari 16. The required build checks TypeScript and validates the Worker artifact. Native deployment verifies publication.

Browser layout, keyboard focus, actual phone/download interactions and physical iPhone rendering cannot be exercised in this environment because control-browser is unavailable.


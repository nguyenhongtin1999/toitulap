# Sức khoẻ — v292 paper and glass design system

This visual update applies the approved Incident detail language to the health overview, eight tools, guide cards, dock and existing dialogs. It uses cream paper, cobalt actions, lilac/sky/sage accents, white cut edges, static paper stickers, Aurora backgrounds and frosted surfaces. The existing hero and sleep artwork are retained. The emergency entry and call remain prominent.

The medical catalog, sources, visit-note fields, calculations, state, navigation callbacks, export behavior and temporary-data warnings are unchanged. The source for the Incident pages and their artwork is retained exactly. Dialog headers, scroll containers and focus behavior continue to use the existing shared dialog.

The new stylesheet is scoped to `.app-health` and `.health-aurora-dialog`. It supports light/dark themes, narrow containers, reduced motion, reduced transparency and solid-surface fallback. All new images and paper stamps are decorative and hidden from assistive technology; none expresses a reading, diagnosis, safety judgement or completion state.

## Assets

Mode: built-in `image_gen`, transparent background. Inspected outputs were exported to 320 × 320 WebP with alpha preserved; no CLI/API fallback was used.

| Saved path | Use |
| --- | --- |
| `/workspace/scratch/6ea60a691da4/ttl-health-refresh/public/health-art/daily-paper-v2.webp` | Daily-care tool card and cover |
| `/workspace/scratch/6ea60a691da4/ttl-health-refresh/public/health-art/visit-paper-v2.webp` | Visit tool card, cover and preparation ticket |
| `/workspace/scratch/6ea60a691da4/ttl-health-refresh/components/health-paper-art.tsx` | Code-native die-cut stickers, consistent with the existing app sticker system |

## Final image prompts

### daily

Use case: stylized-concept. Asset type: one decorative editorial sticker object for the health section of the Vietnamese young-adult mobile app Toi Tu Lap, matching an existing paper-and-glass interface. Style: refined Gen Z tactile cut-paper mixed with smooth matte clay, subtle 2.5D depth, clear simple shapes, restrained soft shading, fine charcoal edge and delicate off-white die-cut rim. Palette: warm cream #fffdf7, cobalt #345bdd, buttery yellow #ffd51e, muted lilac #ddd1fc, sage #dbe6ad and pale sky #bedcff. Professional and calm, like thoughtfully designed stationery. One cohesive centered composition, occupies 78 percent of a square canvas with clear margins, strong silhouette recognizable at 80–140 pixels. Background genuinely transparent alpha, no rectangle, scenery, backdrop or floor; only a minimal contained shadow. No text, letters, digits, logos, labels, faces, medical readings, charts, checkmarks, red crosses, chrome or holographic reflections. Subject: a small sage reusable water bottle with a rounded cobalt cap, a lilac folded towel resting beside it, and a simple buttery yellow paper sun disc with a few short rounded rays peeking from behind. Bottle is opaque and completely blank, no volume markings. Friendly everyday-care still life, not a medical device.

### visit

Use case: stylized-concept. Asset type: one decorative editorial sticker object for the health section of the Vietnamese young-adult mobile app Toi Tu Lap, matching an existing paper-and-glass interface. Style: refined Gen Z tactile cut-paper mixed with smooth matte clay, subtle 2.5D depth, clear simple shapes, restrained soft shading, fine charcoal edge and delicate off-white die-cut rim. Palette: warm cream #fffdf7, cobalt #345bdd, buttery yellow #ffd51e, muted lilac #ddd1fc, sage #dbe6ad and pale sky #bedcff. Professional and calm, like thoughtfully designed stationery. One cohesive centered composition, occupies 78 percent of a square canvas with clear margins, strong silhouette recognizable at 80–140 pixels. Background genuinely transparent alpha, no rectangle, scenery, backdrop or floor; only a minimal contained shadow. No text, letters, digits, logos, labels, faces, medical readings, charts, checkmarks, red crosses, chrome or holographic reflections. Subject: a completely blank cream note card on a small lilac clipboard with a cobalt binder clip, accompanied by a softly curved pale sky stethoscope placed neatly at its lower right edge. The card is entirely empty, without lines, text, checkmarks, patterns or symbols. Calm organized preparation for a doctor's visit, compact and easy to read.


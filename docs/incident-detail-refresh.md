# Incident detail refresh

Base: published v289 (2e4b34ded202ce8177b4c07d6b23231c85bfac72).

Design references: Wallet (`wallet-genz.css`), Clothing (`clothing-bold.css`) and Mood (`mood-genz.css`): cream paper, cobalt actions, yellow tags, lilac/sky/sage accents, white cut edges, compact illustration and bold typography. The detail view combines these with Aurora backgrounds and frosted glass. The main Incident catalog, shared shell, content, original illustrations and user records are preserved.

The visual CSS is restricted to `.incident-detail.icx-page`. All images and paper stamps are decorative and hidden from assistive technology. They carry no completion state. Light/dark themes, narrow containers, reduced motion, reduced transparency and solid-surface fallback are supported.

## Project assets

Generation mode: built-in `image_gen`, transparent background. Each output was inspected and optimized to 320 × 320 WebP while preserving alpha. No CLI/API fallback was used.

| Saved path | Placement |
| --- | --- |
| `/workspace/scratch/6ea60a691da4/toi-tu-lap-detail-design/public/incident-detail/conversation-v2.webp` | Situation chooser |
| `/workspace/scratch/6ea60a691da4/toi-tu-lap-detail-design/public/incident-detail/followup-v2.webp` | Follow-up section and empty ticket |
| `/workspace/scratch/6ea60a691da4/toi-tu-lap-detail-design/components/incident-detail-artwork.tsx` | Code-native die-cut cover stamps, extending the existing sticker language |

## Final image prompts

### conversation

Use case: stylized-concept. Asset type: one refined decorative object illustration for a Vietnamese mobile life-skills app. Match a professional Gen Z editorial sticker system: warm cream paper #fffdf7, cobalt #345bdd, buttery yellow #ffd51e, muted lilac #ddd1fc, sage #dbe6ad and pale sky #bedcff. Style: tactile cut-paper mixed with smooth matte clay, subtle 2.5D depth, clean simple recognizable shapes, restrained soft shading, a fine charcoal edge and a delicate off-white die-cut rim. It should feel friendly and useful, like carefully designed stationery, not a toy or emoji. One cohesive centered composition, occupies 78 percent of a square canvas, generous clear margins, readable at 70–110 pixels. Genuinely transparent background, no rectangle, no backdrop or floor. No text, letters, words, numbers, logos, faces, checkmarks, UI, confetti, chrome or holographic reflections. Minimal contained shadow. Subject: two overlapping softly rounded speech bubbles made of pale sky and lilac matte clay with cream paper edges; the front sky bubble has three tiny raised cobalt dots. A small buttery yellow four-point paper sparkle tucked at the upper right. Calm, crisp, slightly angled composition.

### followup

Use case: stylized-concept. Asset type: one refined decorative object illustration for a Vietnamese mobile life-skills app. Match a professional Gen Z editorial sticker system: warm cream paper #fffdf7, cobalt #345bdd, buttery yellow #ffd51e, muted lilac #ddd1fc, sage #dbe6ad and pale sky #bedcff. Style: tactile cut-paper mixed with smooth matte clay, subtle 2.5D depth, clean simple recognizable shapes, restrained soft shading, a fine charcoal edge and a delicate off-white die-cut rim. It should feel friendly and useful, like carefully designed stationery, not a toy or emoji. One cohesive centered composition, occupies 78 percent of a square canvas, generous clear margins, readable at 70–110 pixels. Genuinely transparent background, no rectangle, no backdrop or floor. No text, letters, words, numbers, logos, faces, checkmarks, UI, confetti, chrome or holographic reflections. Minimal contained shadow. Subject: a small lilac paper folder holding a completely blank cream note card with a cobalt binder clip at its top edge, one pale yellow tab peeking out and a tiny sage folded corner. Card is empty with no lines, checkmarks, text or pictograms. Neat, practical and slightly angled.


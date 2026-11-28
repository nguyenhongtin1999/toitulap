# Onboarding illustration assets — v164

Generated for the v164 introduction with the built-in ImageGen tool, with transparent_background set to true. No fallback CLI was used. The money and plan illustrations are reused in the current onboarding; the welcome illustration remains historical. See onboarding-v181.md for the current navigation, named progress and assistant scene, and onboarding-v180.md for the restored v176 welcome artwork and stable entrance behavior. The v167 mascot assets are also reused.

Final project files:

- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/welcome-v164.png
- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/plan-v164.png
- /workspace/scratch/b74c1fb7bd45/.sites-checkout/public/onboarding/money-v164.png

All three files are 1254 × 1254 RGBA PNGs. Source images remain at the generator's original output location. The app uses the project copies above.

## Prompt set

Each final prompt consists of the following shared brief, a newline, and the corresponding subject brief below.

### Shared brief

Use case: premium 3D illustration asset for the Vietnamese mobile app Tôi Tự Lập onboarding.
Generate ONE standalone square PNG asset on a truly transparent background. No background plane, no surrounding colored circle, no text, no letters, no numbers, no logo, no UI screenshot.
Style: beautifully art-directed, rounded sculptural objects, premium soft resin and polished ceramic, a little translucent glass, sophisticated playful Gen Z aesthetic. Strong tactile form, high quality studio lighting from upper left, soft ambient occlusion, restrained believable reflections. Palette coherent across the collection: butter yellow #FFD944, rich electric cobalt #4967EA, warm ivory, soft lavender #C4B5F5; a small fresh sage accent. Clean uncluttered silhouette, medium frontal 3/4 perspective. Not a flat icon, not stock clip-art, not photorealistic.
Composition: one tight, clear sculptural arrangement centered with 10% transparent breathing room on all four sides. Whole object fully visible. Entire arrangement should occupy 80% width and 80% height, nothing cut off, no floating scraps or tiny decorative text. Render for crisp display at ~300 px in a phone onboarding hero.

### Welcome

Subject: a welcoming rounded ivory doorway, cobalt open door, warm buttery yellow light visible through the opening. A tiny cozy interior is hinted by a simple lavender chair. In the foreground at left a glossy butter-yellow key ring with one cobalt key; at right a small sage plant in a lavender pot. The door is the large hero, the two small companions stay subordinate. Convey beginning an independent life, calm optimism and a personal place. No people, no bird, no house building.

### Plan

Subject: a large upright butter-yellow spiral planner/checklist notebook with 3 horizontal ivory rows and simple cobalt circular markers, the upper one bearing a single obvious check symbol. A chunky lavender pencil rests diagonally beside it and a small ivory round alarm clock with cobalt hands sits in the front right. A rounded cobalt bookmark peeks from the side. No letter or number anywhere, no financial objects, no phone. Convey choosing a clear next step, practical organization, planning then doing. Elegant simple silhouette, notebook is the hero.

### Money

Subject: one contemporary rounded cobalt wallet, partly open with one ivory bank card protruding, no text or numerals on the card. A sculptural small stack of buttery yellow coins at the front left with no currency markings, one lavender rounded savings jar at the front right, its top has a small slot and a single yellow coin just above the slot. Wallet is the large hero. Convey seeing spending and saving, everyday money clarity. No notebook, no phone, no graphs, no confetti.

## v164 implementation

The four-screen introduction pairs the three new illustrations with the established Cò Vàng mascot. It uses large artwork, left-aligned Vietnamese copy, stable navigation and explicit links to actual tools. Artwork is decorative; viewing the introduction never creates tasks, financial records or checklist results.

Slide entrances finish within about two seconds. Swipe gestures and buttons are available immediately. Both the app's motion setting and prefers-reduced-motion reveal the final states without animation. Inactive screens are inert and hidden from assistive technology. The existing completion marker and optional replay entry remain in use.

Validation: TypeScript, static React interaction/accessibility checks, app navigation tests, stylesheet parsing and packaged asset checks. Browser layout and physical-device Safari rendering were not inspected in this environment.

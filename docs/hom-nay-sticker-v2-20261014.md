# Hôm nay · theo nhịp của bạn

The site was restored to v227 before this revision. The code changes start from the same v227 source; the v229 Today presentation is removed. Mặc gì, Ví, Tâm trạng, Nhà and Sức khoẻ remain at their v227 source state.

## Presentation

The new cover is a cobalt card with a large two-line heading, an actual day context label, a local day/rest illustration, a die-cut text sticker and a refresh action. The real Vietnam clock and the existing settings action remain above it. The eight time-window buttons use the same yellow selected state, white cut edge and offset shadow as Mặc gì.

The featured card has a compact photo/illustration beside its title and description, following the photo/caption proportions of Mặc gì. Its alternatives live on a paper inset. Recommendations use the existing recommendation flag. Numbered menu choices, notes, direct actions and the change action remain available.

Secondary cards keep the yellow, cobalt, lilac, lime, peach and sky palette of Ví/Tâm trạng. Detailed menus and photo stories span the page; shorter single-action cards can pair in two columns. All alternatives remain present without an expansion action. Narrow containers switch to one column.

The existing WalletIllustration and MoodToolArt components, original local DaySticker assets and a new text-sticker component are used throughout the cards and optional journal slip. The day/rest covers are new transparent 3D illustrations. Functional dialogs keep neutral light/dark paper surfaces, fixed settings actions, focus handling and the original data callbacks.

## Preserved behavior

No content catalog, recommendation algorithm, owner boundary, sync choice, persistent schema, reminder, calendar or task data change. The existing meal/shop draft and journal-save checks continue to apply. Browsing or previewing does not record a meal or create a task. There are no invented progress counters or health scores.

## Verification

- 62 existing Today, rhythm, activity and shopping-handoff tests pass.
- The existing React semantic check covers 35 states and 149 exact choice callbacks.
- TypeScript passes.
- 66 regular-text contrast pairs across both themes have at least 5.70:1 contrast. The large bold yellow heading on cobalt has 4.01:1 contrast.
- The generated assets are transparent RGBA images, visually inspected and copied into the project.
- Reduced motion is supported by both the system media query and the app preference. No repeating animation is introduced.
- Browser layout and Safari/iPhone interaction QA are unavailable because the managed environment has no control-browser skill. Code, semantic-render and contrast checks do not replace browser QA.

## Illustration files and prompts

Production files: `public/today-art/day-desk-v2.png` and `public/today-art/night-desk-v2.png`. Generated with the built-in ImageGen tool. Original generated images are preserved, and the project copies retain their alpha channel. No CLI/API fallback is used.

### Day cover — final prompt

Use case: stylized-concept. Asset type: one production transparent-background hero illustration for the Vietnamese Gen Z lifestyle mini-app Tôi Tự Lập, for its Hôm nay page. Generate the illustration asset only, no UI, no mockup, no text. Scene/backdrop: genuinely transparent alpha, no colored canvas or floor. Subject: a beautifully art-directed compact cluster of ordinary daily essentials: one lilac soft rounded small backpack with a simple cobalt zipper, a cobalt shallow key tray holding two clear silver house keys with a warm yellow flower keyring, a cream ceramic takeaway cup with a peach sleeve and lid, and a little mint-green potted plant. Four coherent objects, backpack largest, cup and keys prominent in front, small plant beside. Style/medium: premium crafted 3D clay and soft rubber sticker with convincing dimensional form, subtle gradients, clean geometry and restrained realistic metal on keys. A thick clean ivory die-cut sticker edge traces the outer cluster silhouette. Colors must match the established app palette: cobalt #345bdd, sunny yellow #ffd51e, lilac #ddd1fc, lime #dbe6ad, peach #f6d4ce, sky #bedcff, cream #fffdf7. Composition: square close crop, large readable silhouettes for mobile use at about 150px, three-quarter view from slightly above, overlapping but all four objects distinct, entire objects in frame with small transparent margin. Lighting: soft studio light from upper left with subtle highlights and contact shadows, tasteful editorial product styling. Constraints: no lettering, logo, number, face, person, hand, alarm clock, phone screen, tiny floating decorations, watermarks, floor, checkerboard or background. Keep the illustration cohesive, polished and legible as a small real production app asset.

### Rest cover — final prompt

Use case: stylized-concept. Asset type: one production transparent-background NIGHT/REST companion illustration for the Hôm nay page of Vietnamese lifestyle app Tôi Tự Lập. Input image: style-and-palette reference only, not an edit target. Match its premium soft 3D clay/rubber material, restrained metallic accents, clean ivory die-cut edge and gentle studio lighting. Generate a NEW object grouping, replacing the entire subject. Subject: one cozy compact cluster of four daily rest essentials: large cobalt over-ear headphones with lilac padded ear cups, a softly folded lilac throw blanket below them, a cream closed book with a peach-colored blank cover or peach binding partly under the headphones, and a small rounded warm-yellow bedside lamp standing beside them. No food or drink, coffee, clock, plant, backpack, keys or devices. Composition: square, close three-quarter view slightly from above, entire objects fully in frame, big clean silhouettes readable at 150px in a mobile card, coherent grouping with a thick ivory sticker edge following the whole outer silhouette. Genuinely transparent alpha everywhere around the object group, no floor, canvas, colored background, checkerboard or environment. Colors: cobalt #345bdd, yellow #ffd51e, lilac #ddd1fc, peach #f6d4ce, sky #bedcff and warm cream #fffdf7. Soft light from upper left, tasteful highlights, realistic gentle contact shadows between objects, clean crafted finish. Constraints: no readable text, letter, number, title on book, logo, face, person, watermark, hand or tiny floating props. Illustration only; no UI, no mockup. Preserve this reference's exact general art direction while using only the four NEW night-rest objects described above.

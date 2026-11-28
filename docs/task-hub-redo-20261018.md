# Việc — rebuilt from v317, 18 October 2026

The previous saved version (v317) was restored to production first. Source was reverted to that exact tree without rewriting Git history; this revision starts from that baseline.

The new direction uses the same cobalt/cream/yellow cover language as Hôm nay. Its overview stays inside the compact cover, and the add action sits beside the board heading. Search, state and source controls precede the source-owned work. The featured work uses one surface instead of nested bordered cards. The removed “Việc ở khắp nơi. Về đây.” card remains absent.

The source picker is a three-column Home-style grid. Each tile uses the shell's actual AppGlyph renderer, including the canonical app colors, symbols, Cò Vàng mascot and fallback. A separate 44px add action stays outside the source-selection button. Native work cards and personal-work details use the same renderer at small size. Checklist is a Home page and receives the shared glyph renderer with its ListChecks symbol and yellow tone.

## New illustration

- Built-in image_gen generation with a genuinely transparent background.
- Final path: `/workspace/scratch/6ea60a691da4/ttl-laundry-next/public/task-art/work-desk-v2.webp`.
- 768 × 768 WebP, 82,916 bytes; alpha ranges from 0 to 255. The generated PNG is retained separately. No v318 artwork is used.
- Decorative only: it shows no user progress, deadline or invented task data.

Final prompt:

> Use case: stylized-concept. Create one square transparent PNG hero illustration for the unfinished-work page of a Vietnamese everyday-life mobile app. A carefully composed miniature home-work desk still life, three-quarter view: a closed cobalt-blue laptop forming the low base, a small cream open planner laid diagonally on it with only a few quiet blank ruled lines, a sculptural sunshine-yellow task lamp behind it, and a pale lilac ceramic pen cup holding two pencils at the right. The lamp is off; no bright glow. Exactly these four main objects form one compact calm composition. High-quality tactile 3D editorial sticker illustration, matte clay and softly textured paper, realistic proportions simplified just enough for a 150-pixel app illustration, smooth rounded corners and crisp detail. A continuous narrow warm-white die-cut sticker rim around the external silhouette, like a printed collectible sticker. Rich cobalt #345BDD, soft cream #FFFDF7, yellow #FFD51E, lilac #DDD1FC, tiny charcoal details. Soft natural studio light, gentle ambient contact shadows within the group. Objects occupy 82 percent of the square with clear transparent padding around all sides. Genuine transparent alpha outside the sticker silhouette. No table or floor plane, no person, no screen UI, no checkmark badge, no progress graphics, no numbers, no letters, no words, no logos, no watermark, no checkerboard background. This is a new original asset, not a mockup of a page.

## Verification

The scoped CSS and Safari 16 compilation, semantic UI, source projections, stage transitions and navigation regressions remain in place. Tests also check the removed section, new art reference, and canonical Home glyph for each source. Account data formats, source ownership, filter state, pagination and one-time scroll restoration are retained. Real-device iPhone layout, focus and gestures remain unverified because the required browser-control capability is unavailable.

## Compact source picker refinement

Based on IMG_2691.jpeg, the source filter now uses compact framed tiles in the same three-column grid. The exact Home glyph renderer and regular icon size are preserved. App name and contextual count are grouped directly below the icon, without the former reserved two-line name area and repeated add-action row. The source-specific add action remains on the main board after choosing a source; the separate browse mode retains its per-source add buttons.

The title and 44px close control stay above an independently scrolling body. The all-sources choice uses explicit smaller typography and a 58px minimum height. Group spacing, inner padding and the selected outline are consistent across the grid; the filter omits redundant explanatory copy. Narrow screens retain three columns and allow names to wrap naturally. Dark colors and keyboard focus remain scoped to the source dialog.

The semantic regression also checks that all 28 canonical glyphs remain present in filter mode, source selection preserves the current search/stage/sort, and the main add action opens an unsaved draft for the chosen source. Browser and physical iPhone verification remain unavailable.

## v320 restoration and four-column source picker

The saved v320 was redeployed and its exact source tree restored before applying this revision. The v321 density changes are removed. Both source groups now use four columns, with the existing canonical Home glyphs and v320 tile/panel structure. Names use 11px text and can wrap; the existing narrow-screen padding is retained.

The source dialog initially focuses its panel. Its close button has no blue outline or shadow; keyboard focus uses a neutral background change. Other dialog buttons retain their existing focus indicators.

IMG_2690(2).jpeg showed an inner rectangular blue focus ring on the native sort select. The select now fills its whole rounded control, with padding reserved for noninteractive overlaid icons. Focus is drawn on the outer rounded wrapper in a neutral color. All three native sort options and the existing session update behavior remain unchanged. The native iPhone menu is retained; real-device rendering remains unverified because browser control is unavailable.

### Smaller icons for four columns

The v320-based layout and focus fixes above are retained. Source tiles now request the canonical small Home glyph: 42px with a 20px symbol, instead of the regular 55px glyph with a 26px symbol. The glyph wrapper is 42px too, and a source-scoped dimension rule takes precedence over the shared short-screen Home rule that otherwise enlarges icons to 50px. Tile minimum height is 104px and the selected badge is 16px. All four columns and naturally wrapping names remain available on narrow screens; the clickable tile stays larger than the icon. Source data, main-screen icons and other pages are unchanged.

### Square icon frames

The tall enclosing tile is removed. A fixed 54px square frame now surrounds only the canonical 42px icon; app name and live count sit below it on the panel background. Neither longer names nor count messages stretch the square frame. The four-column grid aligns items at the top, with no forced minimum button or caption height. Selection and keyboard focus are drawn around the square icon frame; the selected badge is anchored to its corner. Existing close/sort focus fixes and all source actions are preserved.

### Frameless source icons

The extra square frame is removed completely, including its border, background, selected ring and pressed background. The layout wrapper now matches the canonical icon's 42px dimensions. Four columns, source labels and counts remain. Selection uses the check badge and source-name color; keyboard focus underlines the source name instead of outlining the icon. The original Home glyph artwork and its own styling are retained.

### Larger frameless icons and labels

The four-column, frameless layout now uses 50px icons with the canonical regular Home symbol, rather than the 42px small variant. Source names are 12px and counts 11px. The all-sources row and section labels increase by 1px, and row spacing is 12px. The selected badge is 18px. Names wrap naturally with no fixed caption height; the narrow-screen grid still has four columns. No enclosing icon frame is reintroduced. The existing close-button and native sort focus fixes are retained.


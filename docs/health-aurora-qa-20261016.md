# Sức khoẻ — Aurora and glass interface

The health workspace now uses the Incident app's light and dark Aurora backgrounds, frosted surfaces, fine rims, violet actions and clearer content hierarchy. The redesign covers the overview, all eight tools, guide cards, the dock and every health dialog. Eight decorative SVG objects use unique React IDs and contain no reported measurements or outcomes.

Search and controls sit in each page cover. Dialog titles and close controls are outside the independent scrolling body. The visit form retains five full-width fields and explicit export and discard actions. Touch controls have a 44px minimum target; form text is 16px. Reduced-transparency and unsupported-backdrop-filter fallbacks use near-opaque surfaces. The styling is scoped to the health screen and health dialog class.

## Verification

- `node --test tests/health-os.test.mjs tests/health-ui.test.mjs tests/app-navigation.test.mjs tests/action-boundaries.test.mjs`: 43 passing tests.
- The health UI test performs 84 SSR/controller renders and 62 callback actions: all nine views, all panel types, all guides, both themes, empty/unreadable/conflicted water data, navigation, search, checklist changes, temporary notes and leave confirmation. It verifies unique SVG gradient IDs and preserves guide paragraphs and reference links.
- The clinical catalogue, health state/effects/calculations, meal data helpers, shared dialog, exports and Incident pages were compared with the preceding source and remain identical.
- PostCSS parsed 214 rules; every rule is scoped to the health screen or health dialog. White text against the four sampled primary/call gradient endpoints has contrast ratios from 5.33:1 to 6.18:1. This is a source-level sample, not a complete composited contrast audit.
- `bash scripts/sites-env.sh -- npx tsc --noEmit`: passed. The source workflow builds and validates the production Worker before packaging for publication.

The Browser plugin was unavailable in this session. No browser screenshot, viewport-layout, focus-trap, actual telephone call or download verification is claimed. The existing shared dialog implementation and health content were preserved. Automated tests do not replace visual inspection on a device.

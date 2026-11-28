# Onboarding v175

The user requested an iOS-style sequence control, more varied illustration layouts, and professional cinematic motion. The revision builds on the live v174 source. The five-screen welcome-first sequence, 136 px primary button, 100/94 px supplied wordmark, existing palette and real feature destinations remain intact.

## Page control

Five equally spaced dots replace the miniature scrollbar. The control is centered in its own row near the bottom, above Back and the compact primary action. A translucent rounded background gains contrast during interaction. Each dot is an actual labelled button, with exactly one aria-current selection. The filled circular marker follows native scrollLeft continuously. The numeric page count remains available to assistive technology without adding visible text. No range input or draggable slider is introduced.

This is a web implementation inspired by Apple's page-control guidance, rather than a UIKit control:
https://developer.apple.com/design/human-interface-guidelines/page-controls

## Illustration composition

- Welcome keeps Cò Vàng and the surrounding tool tiles, with soft rim lighting behind them.
- Daily tools show a larger meal sketch, ingredient chips and a separate suggested recipe. The other tools form a compact three-item dock.
- Money pairs the existing 3D wallet asset with the illustrative reserve amount. The three-branch map to Thu chi, Quỹ nhỏ and Chia tiền remains correctly aligned, with the shared-bill example below.
- Checklist pairs the existing 3D planner asset with a paper example. Its two branches still terminate at the centers of Việc của tôi and Lịch.
- Cò Vàng uses a larger guide character beside the conversation bubbles, with reserved layout space for both. Sự Cố remains separate below.

The v164 wallet/planner PNGs were inspected and reused without altering their pixels. No newly generated raster assets are required. All examples stay decorative and labelled MINH HOẠ; they cannot apply sample data or assert real completion.

## Cinematic motion

Entrance motion starts after the requested page reaches its native scroll-snap position. Navigation and tool handoff stay immediately usable, including rapid page changes and interruptions. An independent presentingStep distinguishes navigation selection from scene presentation.

A small camera-style push, separate object reveal, staggered detail entrances and one passing highlight create depth. The illustration layer also shifts slightly with actual carousel movement. Every sequence is finite; there are no timers, autoplay paging or perpetual loops. System and app Reduce Motion disable animation/transition on elements and pseudo-elements, remove gesture parallax, and retain immediate scrolling.

Motion reference:
https://developer.apple.com/design/human-interface-guidelines/motion

Validation covers TypeScript, navigation/onboarding interactions, all five page-control targets, entrance deferral, native scroll boundaries, mindmap structure, CSS scope, control/connector geometry and the production archive. DOM-only checks cover scroll settling, interruptions, reduced motion, resize alignment and focus restoration. Browser rendering and physical-device Safari remain unverified because the supported browser-control skill is unavailable.

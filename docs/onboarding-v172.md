# Onboarding v172 — varied scenes and scroll navigation

The five-screen sequence, small wordmark and brand palette remain. Presentation is more varied: each feature group has its own illustration composition, while the copy and navigation retain consistent positions.

| Scene | Composition |
| --- | --- |
| Welcome | Cò Vàng in a soft arch, a greeting and small surrounding tool icons |
| Everyday life | Ingredients in a left column and a suggested meal in a right card, followed by the clothing/home/documents icons |
| Money | A wallet-shaped panel with a clasp and a separate receipt-style shared-bill example |
| Work and calendar | A paper checklist with a colored spine and an exact two-branch SVG connection to Work and Calendar |
| Cò Vàng and Sự Cố | Standalone conversation bubbles with the guide mascot in a separate grid column, followed by the incident entry |

The examples remain explicitly marked MINH HOẠ and do not read user data, call AI or create records. The meal and bill examples retain their existing meaning and amounts. No new bitmap asset is created; the current mascot and brand files are reused unchanged. The wordmark remains 100 px, or 94 px on narrow layouts.

## Controls

The native range input and its draggable thumb are removed. A segmented scroll-position indicator has five tappable regions with a capsule marker that moves with the selected page. It shares the same state as swipe, Back and Next. Each button has a descriptive accessible label and exactly one has aria-current=step. The rail indicates carousel position; it is not a range control.

Actual vertical scrollbars on the content panels are enabled and styled thin with rounded thumbs and theme-specific colors. Short viewports can scroll the content while keeping the footer visible.

The primary action is a yellow pill with a simple arrow. Back has a chevron plus the visible label Trước. Skip and tool links use quieter text treatments. Touch areas stay at least 44 px high. The intro primary action occupies the full row.

## Motion and verification

Scenes appear in a short sequence: ingredients before the meal, wallet before the bill, checklist before the branching destinations, question before the response. The marker moves smoothly between selected segments. No page advances automatically, and all motion respects system and in-app reduced-motion settings.

Checks cover TypeScript, the existing navigation/onboarding suite, five indicator positions, 13 swipe cases, all five skip paths, absence of range inputs, CSS scope and production artifact integrity. Browser rendering and physical-device Safari remain unverified because the supported browser-control skill is unavailable.

# Onboarding v169 — welcome before features

The first screen now welcomes users to Tôi Tự Lập and introduces what the application is for. Four feature previews follow it. This change preserves the v168 examples and direct tool routes, while establishing the brand and product purpose before explaining individual tools.

## Welcome screen

- Brand line: Tự Lập Là Chuyện Nhỏ.
- Heading: Chào mừng đến với / Tôi Tự Lập.
- Description: Công cụ cho chuyện ăn ở, tiền bạc và việc cần làm. Cò Vàng giúp bạn tìm bước tiếp theo.
- Primary action: Khám phá ứng dụng; advances to the everyday-life screen.
- Guest note: Dùng ngay, không cần tài khoản.
- Member note: Bắt đầu từ việc bạn đang cần.

The welcome screen has a centered hierarchy, an existing Cò Vàng waving illustration, a soft halo and four small tool icons. The character settles after an entrance tilt; the halo, greeting and icons appear in a short sequence. Nothing loops or advances automatically. Reduced-motion settings expose the final state immediately. Narrow and short layouts scale the illustration and type; vertical scrolling remains available if content needs more room.

## Five-screen sequence

1. Welcome and product introduction.
2. Everyday life: meals, clothing, home and documents; Thử Ăn uống opens the existing meal tool.
3. Money: income/expenses, reserves, funds and shared bills; Mở Ví tự lập opens money.
4. Work and calendar: Checklist connects work and dates to real tools; Mở Checklist opens Checklist.
5. Cò Vàng and Sự Cố: guidance and tool routing; Gặp Cò Vàng opens coach. Bắt đầu dùng opens Home.

Skip, Back, dots, keyboard navigation and swiping work across all five pages. The welcome screen has no feature-launch shortcut; its footer note occupies the same space as the later tool links. Screen colors and illustrations are keyed by their scene rather than numeric position, so the additional opening page cannot shift the feature themes. Offscreen pages remain inert and the active heading receives focus.

## Preserved behavior and verification

The completion marker, replay entry, account flows and app tool navigation are unchanged. Welcome and previews do not create records or call AI. No new bitmap was generated: co-vang-welcome-v167.webp, co-vang-guide-v167.webp, the Cò Vàng icon and current light/dark wordmarks are reused.

Validation covers TypeScript, the existing navigation suite, first-screen semantics, manual paging, 13 swipe cases, all five skip paths, explicit tool handoffs, stylesheet scope and production artifact integrity. The supported browser-control skill is unavailable; browser rendering and physical-device Safari remain unverified.

# Onboarding v168 — show what the app helps with

The four-screen introduction explains current product capabilities through concrete examples and direct links to the existing tools. It retains the accepted light/dark brand direction and Cò Vàng identity, while replacing the generic slogan-led scenes with readable application previews.

## Copy and actual capabilities

| Screen | Title | Description | Existing tools | Direct action |
| --- | --- | --- | --- | --- |
| Everyday life | Việc thường ngày, xử lý gọn hơn. | Tìm món từ đồ sẵn có, phối đồ theo dịp, dọn góc sống và tìm lại giấy tờ cần dùng. | Ăn uống, Mặc gì, Nhà, Giấy tờ | Thử Ăn uống |
| Money | Tiền của bạn, rõ từng khoản. | Ghi thu chi, dành tiền cho khoản sắp tới, theo dõi quỹ tiết kiệm và chia hoá đơn. | Ví tự lập: Thu chi, Kỳ này, Quỹ nhỏ, Chia tiền | Mở Ví tự lập |
| Work and calendar | Biết bước tiếp. Dễ quay lại làm. | Checklist gợi ý từng bước. Lưu việc cần làm và lịch hẹn vào công cụ để tiếp tục thực hiện. | Checklist, Việc của tôi, Lịch | Mở Checklist |
| Guidance | Chưa biết cách? Hỏi Cò Vàng. | Tìm gợi ý và mở đúng công cụ với Cò Vàng. Khi có sự cố, xem hướng dẫn theo tình huống. | Cò Vàng, Trung tâm Sự Cố | Gặp Cò Vàng |

The last main action, Bắt đầu dùng, opens Home. Tiếp tục moves through the introduction. Back, skip, direct page selection and swipe are preserved. The guest copy states that an account is not required.

## Source checks

- app/page.tsx: current mini-app catalog and finishOnboarding routing.
- components/pantry-workspace.tsx and content/meal-catalog.ts: ingredient-based suggestions; Cơm trứng cà chua, about 12 minutes, rendered using its existing egg emoji.
- components/clothing-workspace.tsx: outfit selection by occasion.
- components/house-workspace.tsx: planning and preparation for areas of the home.
- components/papers-workspace.tsx: paper/document catalog and preparation; no claim of electronic identity storage.
- components/wallet-workspace.tsx: reserves, income/expenses, funds, and bill division.
- lib/checklists.mjs and app/page.tsx: checked/reviewed states and explicit continuation through saved tool outcomes.
- lib/assistant-router.mjs: Cò Vàng guides users to tools and incident information. This introduction does not promise a live cloud AI service, autonomous incident handling or bank integration.

## Example integrity

Each preview is visibly labelled MINH HOẠ and is decorative (aria-hidden). It does not read account balances, call the assistant or create a record. The bill example is arithmetic only: 180,000 VND divided equally between three people gives 60,000 VND each. The meal preview uses the existing catalog entry and approximate preparation time. The Checklist destinations show work to do and dates to remember, not a completed user action. Only explicit tool links leave onboarding, using the existing app navigation.

## Visual and motion design

Large preview surfaces sit above left-aligned copy. Categories make the four benefit groups easy to scan. The fixed footer keeps one primary action, a direct tool link and a four-step progress indicator in consistent locations. Example cards use document flow, flexible rows and minimum widths to avoid conflicting text boxes. On short screens, secondary illustration captions are reduced while the main feature copy and controls remain available; vertical scrolling is a fallback for very short viewports or larger text.

Motion follows the feature: ingredient chips lead to a recipe; money segments and the shared-bill result reveal in sequence; the Checklist selection connects to Work and Calendar; a question leads to a suggestion and a tool link. Sequences finish within about 1.7 seconds. Nothing advances automatically or loops continuously. The system and application reduced-motion preferences reveal final states without animation. Horizontal dragging gives the illustration a small depth offset.

The existing gold/silver wordmark, co-vang-icon.png and co-vang-guide-v167.webp are reused. No new bitmap assets were generated for v168. The current completion marker and replay entry are retained, so the update does not force the tour onto returning users.

## Research

https://developer.android.com/design/ui/mobile/guides/patterns/onboarding

Applied guidance: explain feature value, use previews where helpful, follow the value proposition with an action, keep progress clear, and allow immediate skipping. These principles informed the design and do not constitute a visual-quality certification.

## Verification scope

TypeScript, static React interaction and semantics, existing navigation tests, stylesheet scope and production artifact integrity are checked. The supported browser-control skill remains unavailable; browser rendering and physical-device Safari are unverified.


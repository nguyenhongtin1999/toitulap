# App Library: restored cards and eight categories

The user rejected the v508 preview tiles and asked to restore the preceding presentation and divide the apps into more groups. This update restores the v507 glass category-card structure: a title, short note, count badge and all direct launch icons. The original icon renderer, wallpaper and light/dark category gradients are reused.

The library now has eight categories. No app is hidden behind a +N control or a category panel. Four-app cards use the original 2 × 2 icon layout; three-app cards use a single row where space permits. At 360 px and below every card uses two columns. The search field remains above the independent native scroll area, with a 16 px input font on mobile.

| Category | Apps |
| --- | --- |
| Nhịp ngày | Hôm nay, Việc, Lịch, Focus |
| Tiền & mua sắm | Ví, Cần mua, Mua vội, Tính nhẩm |
| Nhà ở & sinh hoạt | Nhà ở, Giặt đồ, Chuyển phòng, Ở ghép |
| Chăm sóc hằng ngày | Ăn uống, Mặc gì, Sức khoẻ, Thú cưng |
| Ghi chép & cảm xúc | Ghi nhanh, Nhật ký, Tâm trạng |
| Đi lại & giấy tờ | Đi lại, Soạn đồ, Giấy tờ |
| Trợ giúp & an toàn | Cò Vàng, Sự Cố |
| Khám phá & kết nối | Khám phá, Soạn lời, Tôi |

## Verification

- TypeScript `--noEmit` passed after updating the actual catalogue fixture types.
- Nine checks passed with `node --test tests/app-library.test.mjs tests/system-back.test.mjs tests/system-back-ui.test.mjs`.
- The real AppLibrary component is exercised in a DOM harness. Its actual exported categories are compared with the full mini-app catalogue in `app/page.tsx`: all 27 app IDs occur exactly once, with 2–4 apps per category. Every direct-launch route is clicked and checked. Search with/without Vietnamese accents, exact-name ranking, Enter, no results, clear, empty submission, Escape and system Back are covered.
- The stylesheet compiles for Safari 17 using Lightning CSS.
- Managed browser preview inspected in light and dark at a 410 × 888 app surface: eight cards, 27 icons, no horizontal overflow. Native scrolling reaches the final cards while the search form remains fixed above the scroll region.
- Browser search for `giat do` ranked Giặt đồ first; submitting opened the real Giặt đồ page.
- Physical iPhone Safari, its native keyboard viewport and native iOS edge-swipe arbitration were not exercised.

Screenshot: `app-library-regroup.jpg`. This update changes only App Library presentation, grouping and related tests. It does not migrate or rewrite user data.

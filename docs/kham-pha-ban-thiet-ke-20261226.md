# Khám phá: bản “Túi mù” và kho bản thiết kế (26/12/2026)

Trang Khám phá có hai bản thiết kế, dùng chung mọi phần xử lý trong `components/home-explore.tsx`: lọc nội dung, dấu lưu, bài đăng, bạn bè, nhóm, báo cáo. Đổi bản không đụng tới dữ liệu.

| Mã | Tên | Cách bày |
|---|---|---|
| `tui-mu` | Túi mù | Xé túi Hôm nay để nhận một món; sáu túi chọn sẵn; chủ đề. Bản mặc định |
| `canh-cua` | Năm cánh cửa | Bốn ô lớn, ô Góc cộng đồng, hàng nút chủ đề. Bản app dùng tới 26/12/2026 |

## Đổi hoặc khôi phục một bản

Vào `/quan-tri/noi-dung`, mục **Trang Khám phá**. **Bấm thử** mở trang thật trong khung điện thoại. **Dùng bản này** đổi cho mọi người ngay, cần tài khoản Google quản trị và mã 6 chữ số; chưa liên kết ứng dụng xác thực thì liên kết luôn trong hộp đó, một lần.

- Lựa chọn nằm ở bảng `editorial_releases`, khoá `app-design:explore`, mỗi lần đổi một dòng. Không cần migration.
- App hỏi `/api/content/v1/explore-design` lúc máy rảnh sau khi mở, và mỗi lần vào Khám phá, nhiều nhất mỗi phút một lần. Mất mạng hoặc bản không có máy chủ thì dùng bản lần trước, chưa có thì dùng bản mặc định.
- Bảng trượt lên (`ExplorePanel`) đi theo bản đang dùng, kể cả khi mở từ Xem nhanh.

## Bản “Túi mù”

- Túi Hôm nay lấy từ mọi bài viết, video, podcast trong `content/explore-catalog.ts` (`lib/explore-bags.ts`). Mỗi ngày bắt đầu từ một món khác, ra hết các món rồi mới lặp lại. Không lưu gì về người xé, không điểm, không phần thưởng.
- Xé bằng cách vuốt ngang miệng túi, chạm một cái, hoặc bấm Enter. Kéo dọc trên túi vẫn cuộn trang.
- Túi đầu tiên màu cam. Mỗi lần bấm **Xé túi khác**, túi Hôm nay đổi ngẫu nhiên sang một màu khác ba túi vừa ra (`BAG_LOOKS`, `nextBagLook`). Ảnh của màu kế tiếp tải ngay khi túi vừa rách, nên bấm là hiện.
- Phần đang khoá vẫn theo `lib/launch-locks.ts`: túi Chơi ghi “Chưa mở”, túi Góc cộng đồng ghi “Sắp ra mắt”. Hai túi này mở được nhưng bên trong trống, chỉ mời sang ba túi có nội dung; không hỏi máy chủ, không có lối vào bạn bè hay nhóm.
- Thanh đầu trang (logo, đảo, chuông, nút nhà, tên trang) giữ nền kính chung của app như mọi trang khác. Màu túi chỉ trải từ dưới thanh đó (`--eb-bar`).
- Màu của từng túi ở đầu `app/explore-bags.css`: `--eb-page`, `--eb-on` cho trang, `--eb-strong`, `--eb-strong-ink` cho đầu bảng, đủ nền sáng và tối. Mọi dòng trong tệp chỉ có tác dụng với bản này.
- Ảnh túi trong `public/explore-bags/` là hình dựng 3D riêng cho app. Số bài không in lên túi vì đổi theo nội dung thật, nên nằm ở dòng chữ dưới túi.

## Thêm một màu cho túi Hôm nay

1. Dựng ảnh cùng dáng, cùng cỡ 640 × 949 với `today.webp`, đặt tên `today-<màu>.webp`.
2. Thêm tên đó vào `BAG_LOOKS` (`lib/explore-bags.ts`).
3. Thêm một dòng `.eb-bag[data-look="today-<màu>"]` trong `app/explore-bags.css`: `--bag-ink` là màu chữ in trên túi, `--bag-in` là lòng túi.

## Thêm một bản mới

1. Thêm một dòng trong `EXPLORE_DESIGNS` (`lib/explore-design.ts`).
2. Vẽ phần trình bày trong `components/home-explore.tsx`, kiểu dáng ở một tệp riêng chỉ có tác dụng với mã của bản đó.
3. Trang quản trị tự có thêm thẻ xem thử và nút dùng bản mới.

Kiểm thử: `tests/explore-bags.test.mjs`, `tests/explore-design.test.mjs`, `tests/launch-locks-ui.test.mjs` (chạy cả hai bản).

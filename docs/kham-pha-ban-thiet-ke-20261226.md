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

## Nội dung trong túi chủ đề

Danh mục có 44 bài viết, 12 video và 10 podcast, chia cho bảy chủ đề; chủ đề nào cũng có cả video lẫn podcast. Mỗi túi chủ đề mở ra: một món dùng được ngay ở đầu trang, các món còn lại, video và podcast, vài bài liên quan trong Thư viện, rồi các túi khác. Túi Đọc xếp mỗi chủ đề một hàng kéo ngang.

| Tệp | Có gì |
|---|---|
| `content/explore-catalog.ts` | Tên bài, lời mở đầu, hình, ba điều để nhớ, công cụ mở ra từ nút chính; video và podcast |
| `content/explore-finds.ts` | Phần bên trong từng bài (`FINDS`), nguồn tham khảo, món đầu trang và bài Thư viện của mỗi chủ đề (`TOPIC_ROOMS`) |
| `lib/explore-finds.ts` | Các loại khối: tính thử, ghép thử, lật thẻ, đánh dấu, làm theo giờ, thở, đếm, tin nhắn mẫu, chọn thử, năm câu hỏi, so từng cặp, tra nhanh… |
| `lib/explore-calcs.ts` | Mười một phép tính. Giá điện, thuế và bảo hiểm lấy từ đúng nơi Ví đang dùng, nên hai chỗ luôn ra cùng một số |
| `lib/explore-combines.ts` | Ghép đồ trong tủ thành một chảo, ghép lúc và việc thành một câu hẹn |
| `content/explore-media.ts` | Phần bên trong từng video và podcast (`MEDIA`): câu trên mặt thẻ, giờ của từng đoạn, hai câu để tự hỏi, bài đi cùng |
| `lib/explore-media.ts` | Nhóm theo số phút, giờ đang phát tới đoạn nào, cách xếp thẻ kín hàng |
| `components/explore-finds.tsx`, `components/explore-topic.tsx` | Vẽ các khối; vẽ thẻ, trang túi chủ đề và túi Đọc |
| `components/explore-media.tsx` | Thẻ video và podcast, túi Xem, túi Nghe, khung phát nhảy được tới từng đoạn |
| `app/explore-finds.css` | Kiểu dáng, dùng chung cho cả hai bản thiết kế |

- Bản “Năm cánh cửa” dùng chung danh mục và các khối, chỉ khác khung bày.
- Không gửi gì lên máy chủ. Số đang nhập mất khi đóng bảng; dấu đã đánh trong danh sách nằm trên máy (`ttl-explore-ticks`), danh sách theo ngày tự trống khi sang ngày mới.
- Trên thẻ, hình đứng sau chữ trong cùng một dòng chảy nên chữ dài thì thẻ cao thêm, chữ không đè lên hình. Con số lớn co theo bề ngang thẻ.
- Lật thẻ quay từng mặt và ẩn mặt kia, không dùng lớp 3D của trình duyệt: Safari đời cũ không dựng lớp đó sẽ hiện chữ ngược.
- Nhân vật trong `public/explore-finds/` là hình dựng 3D riêng cho app: 400 × 400, nền trong, dưới 24 KB. Mỗi món một nhân vật.

### Video và podcast

- Phát từ YouTube và Spotify. Tên, kênh, độ dài và mã nhúng đã đối chiếu với hai nơi đó.
- Túi Xem lọc theo số phút đang rảnh, túi Nghe lọc theo việc đang làm tay (`MEDIA_SPANS`). Bấm một đoạn trong bảng video thì khung phát nhảy tới giây đó: đang phát thì tua thẳng, chưa phát thì nạp lại khung từ giây đó và người xem bấm phát một lần, vì iPhone không cho tự phát tiếng.
- Khung phát báo giờ qua tin nhắn của trình phát YouTube, app chỉ nghe tin từ `youtube-nocookie.com`. YouTube không báo thì danh sách đoạn vẫn dùng được, chỉ không sáng theo.
- Trước khi thêm một video, đọc lời thoại hoặc mục lục của nó. Không nhận video nói sai về sức khoẻ, bán hàng mà không nói rõ, hoặc không có cách nào kiểm nội dung. Ngày 26/12/2026 đã gỡ hai video vì lý do đó: `video:learn-sleep` (nói về “khung giờ thải độc” của nội tạng) và `video:live-with-friend` (không có lời thoại để kiểm).
- `video:planner` giới thiệu cuốn sổ kênh tác giả bán; lời giới thiệu trong app nói rõ điều đó.
- Podcast mới đối chiếu tên, phần mô tả và độ dài, chưa nghe hết từng tập; lời giới thiệu trong app không nói quá những điều đó.

### Điều khoản của YouTube và Spotify phải giữ

Đối chiếu ngày 26/12/2026 với Điều khoản YouTube, YouTube API Services Developer Policies và Spotify Widget Terms.

- Chỉ phát bằng khung chính thức: không tải về, không tách tiếng, không che hay sửa khung, không phát khi đã đóng bảng. Giữ `referrerPolicy` và `origin` trên khung để YouTube biết app nào đang phát.
- Không bắt người xem làm gì ngoài bấm phát, không thưởng cho việc xem, không thu tiền để xem. Không bán quảng cáo ở trang mà video là lý do chính để ghé.
- Điều khoản sử dụng có mục Video YouTube và podcast Spotify: người dùng tuân theo Điều khoản YouTube, kèm đường dẫn. Đổi mục này thì đổi `TERMS_VERSION`, `TERMS_UPDATED_AT` và `COMMUNITY_TERMS_VERSION`; để nguyên `COMMUNITY_TERMS_SINCE`, vì nâng số đó là bắt mọi người đồng ý lại.
- Quyền riêng tư có nhóm Video YouTube & podcast Spotify: tên YouTube API Services, dữ liệu gửi đi, cookie, đường dẫn tới Chính sách của Google và Spotify. App đọc thêm gì từ khung phát, hoặc bắt đầu lưu lịch sử xem, thì sửa nhóm này trước.
- YouTube còn yêu cầu người dùng đồng ý với chính sách quyền riêng tư trước khi dùng (III.A.2). App chưa có bước này.
- Spotify không cho dùng nút phát vào mục đích thương mại. Trước khi bán gói trả phí, hỏi lại Spotify hoặc chuyển podcast thành đường dẫn.

### Thêm một video hay podcast

1. Thêm một dòng trong `EXPLORE_VIDEOS` hoặc `EXPLORE_PODCASTS`: tên theo tác giả, số phút, hình riêng, lời giới thiệu từ 50 tới 175 ký tự.
2. Thêm phần bên trong vào `MEDIA`: câu trên mặt thẻ (viết thường, không dấu chấm), bài đi cùng, 3 tới 6 đoạn hoặc vài ý chính cho video, hai câu hỏi cho podcast.
3. Thêm mã vào `DISCOVERY_ENTRY_IDS`. `tests/explore-media.test.mjs` báo chỗ còn thiếu.

### Thêm hoặc sửa một bài

1. Thêm một dòng trong `EXPLORE_EDITORIAL`: tên không quá 48 ký tự, lời mở đầu không quá 130, đúng ba điều để nhớ.
2. Thêm phần bên trong vào `FINDS`: mặt thẻ (`cover`), màu thẻ (`look`), các khối (`blocks`), nguồn (`sources`). Khối đầu tiên quyết định nhãn trên thẻ và chữ trên nút khi xé trúng.
3. Thêm mã bài vào `DISCOVERY_ENTRY_IDS` (`lib/explore-feed.mjs`) để lưu được. Gỡ bài thì vẫn giữ mã ở đó, để người từng lưu bỏ lưu được.
4. Đặt hình vào `public/explore-finds/`. Số thẻ nửa hàng của mỗi chủ đề phải chẵn, để hàng cuối không hụt một ô.
5. Số liệu, luật, giá điện, số điện thoại: ghi nguồn vào `sources` và đối chiếu lại khi đổi `FINDS_REVIEWED`.

## Thêm một màu cho túi Hôm nay

1. Dựng ảnh cùng dáng, cùng cỡ 640 × 949 với `today.webp`, đặt tên `today-<màu>.webp`.
2. Thêm tên đó vào `BAG_LOOKS` (`lib/explore-bags.ts`).
3. Thêm một dòng `.eb-bag[data-look="today-<màu>"]` trong `app/explore-bags.css`: `--bag-ink` là màu chữ in trên túi, `--bag-in` là lòng túi.

## Thêm một bản mới

1. Thêm một dòng trong `EXPLORE_DESIGNS` (`lib/explore-design.ts`).
2. Vẽ phần trình bày trong `components/home-explore.tsx`, kiểu dáng ở một tệp riêng chỉ có tác dụng với mã của bản đó.
3. Trang quản trị tự có thêm thẻ xem thử và nút dùng bản mới.

Kiểm thử: `tests/explore-bags.test.mjs`, `tests/explore-finds.test.mjs` (mở thật bảng của mọi bài, video, podcast), `tests/explore-media.test.mjs`, `tests/explore-design.test.mjs`, `tests/launch-locks-ui.test.mjs` (chạy cả hai bản).

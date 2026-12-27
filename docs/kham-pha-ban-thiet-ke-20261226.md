# Khám phá: bản “Túi mù” và kho bản thiết kế (26/12/2026, bổ sung 27/12/2026)

Trang Khám phá có hai bản thiết kế, dùng chung mọi phần xử lý trong `components/home-explore.tsx`: lọc nội dung, dấu lưu, bài đăng, bạn bè, nhóm, báo cáo. Đổi bản không đụng tới dữ liệu.

| Mã | Tên | Cách bày |
|---|---|---|
| `tui-mu` | Túi mù | Xé túi Hôm nay để nhận một món; sáu túi chọn sẵn; chủ đề; ô tìm; Kệ của bạn. Bản mặc định |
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
- Ba mục Bảng tin, Cẩm nang, Thư viện là chữ lớn kèm số món, mục đang mở có gạch cam. Số lấy từ danh mục đang bày (`tabs` trong `components/explore-workspace.tsx`), hết mùa Tết thì tự bớt. Cỡ chữ co theo bề ngang nên máy nhỏ vẫn đủ một dòng. Bản `canh-cua` giữ thanh cũ có biểu tượng.
- Trang Cẩm nang giữ nguyên sổ tay và thẻ giấy. Ô tìm và nút lưu là hai khối cao bằng nhau, chỉ dùng màu trắng, xám và màu chữ của app, cả lúc đang gõ và lúc chỉ xem bài đã lưu; không thêm màu nào khác (`.gn-searchrow` trong `app/guide-notebook.css`). Hình góc phải là hộp thẻ mục lục `public/guide-art/card-box-v1.webp`, dựng 3D riêng cho app. Ở chủ đề, kết quả tìm và bài đã lưu không có dòng dẫn, thẻ nằm sát tiêu đề hơn, nên hình nhỏ lại để không bị băng dính che. Dấu đã lưu trên mỗi thẻ mang màu của chính thẻ đó (`--gn-saved` của từng `.gn-tone-…`), không dùng màu xanh chung của app.
- Trang Thư viện là kệ sách, ghép hai mẫu đã duyệt: 1 “Kệ sách” và 1C “Quầy trưng bìa”. Trên cùng là quầy “Nên đọc lúc này” gồm năm bìa lớn, vuốt để xoay; bên dưới mỗi chủ đề một ngăn, sách quay gáy ra ngoài, chạm gáy để rút cuốn đó, bấm “Xem bìa” thì cả ngăn quay bìa ra. Thẻ của cuốn vừa rút có bìa nhỏ bên trái và chữ sát bìa; thẻ khi “Xem bìa” không có bìa nhỏ nên chữ và nút đứng giữa. Tìm và lọc bày bìa nhỏ ba cuốn một hàng. Trang đọc mở đầu bằng chính bìa cuốn đó, mỗi mục là một trang giấy, mục lục bấm được. Tên trên gáy, nhân vật trên bìa và tháng hợp của 74 cuốn ở `content/library-books.ts`; luật xếp kệ và chọn năm cuốn ở `lib/library-books.ts`; màu sáu ngăn và năm kiểu bìa ở `app/library-books.css`. Thêm bài vào Thư viện thì thêm một dòng ở `LIBRARY_BOOKS`, `\n` là chỗ xuống dòng trên bìa, cỡ chữ tự tính. Nền trang là nền của mẫu 1C, `#eaf1ff` và `#10142e` ở nền tối (`--lb-page`), quầng sáng sau quầy mang màu cuốn đang đứng giữa. Lòng kệ xanh rất nhạt, gần như nền trang, theo ảnh mẫu chủ app chọn (`--lb-case`); vẫn ra cái kệ nhờ phần trên sậm dần (`--lb-case-deep`), bóng trong khung (`--lb-nook`), ván trắng như quầy, bóng dưới ván và bóng sách in lên lưng kệ (`--lb-cast`). Nền tối dùng xanh đêm và một viền mảnh quanh kệ. Dưới quầy có hàng chấm chỉ đang ở cuốn thứ mấy. Số đi kèm chữ thì nằm trong nhãn nhỏ (“Đã lưu” và số cuốn, “Đọc” và số phút), không nối bằng dấu phẩy. Ô tìm chỉ dùng trắng, xám, đen như ô tìm của Cẩm nang.
- Trong một túi, nút quay lại nằm ở thanh tiêu đề, bên phải nút Màn hình chính, cùng chỗ với lúc đọc bài Thư viện hay Cẩm nang. `HomeExplore` gửi cách về qua `onRoom`, khung ba mục đăng ký với thanh tiêu đề qua `onLibraryBack`. Vuốt từ mép trái cũng về Bảng tin. Chủ đề mở từ túi Đọc thì về túi Đọc.
- Đầu trang của túi có nhãn dính mép trái (`BagTag`, `.eb-tag`) ghi trong túi có gì: con số lớn rồi chữ hai dòng, “66 / bài viết ngắn”, “41 / ngày nữa là mùng 1”. Chưa có gì để đếm thì con số nhường chỗ cho hình: ổ khoá “Chưa mở”, đồng hồ cát “Sắp ra mắt”, dấu lưu “Chưa lưu món nào”, tờ lịch từ hôm trước mùng 1. Chữ của nhãn là `TagParts` (`lib/explore-tag.ts`); dòng nhỏ dưới túi trên kệ lấy từ cùng chỗ đó, và trình đọc màn hình đọc trọn một câu. Dòng dưới tên túi là lời mô tả, ở `BAG_NOTES` (`components/home-explore.tsx`) và `note` của từng chủ đề (`lib/explore-topics.ts`), dài nhất 26 ký tự để vừa một dòng.
- Màu của từng túi ở đầu `app/explore-bags.css`: `--eb-page`, `--eb-on` cho trang, `--eb-strong`, `--eb-strong-ink` cho đầu bảng, đủ nền sáng và tối. Mọi dòng trong tệp chỉ có tác dụng với bản này.
- Ảnh túi trong `public/explore-bags/` là hình dựng 3D riêng cho app. Số bài không in lên túi vì đổi theo nội dung thật, nên nằm ở dòng chữ dưới túi.

## Nội dung trong túi chủ đề

Danh mục có 66 bài viết, 12 video và 10 podcast, chia cho mười chủ đề: Bữa ăn, Nhà cửa, Tiền bạc, Ở ghép, Tâm trạng, Nếp sống, Chuyện tự lập, Đi làm, Sức khoẻ, và Tết chỉ bày theo mùa. Mỗi túi chủ đề mở ra: một món dùng được ngay ở đầu trang, các món còn lại, video và podcast, vài bài Cẩm nang và Thư viện liên quan, rồi các túi khác. Túi Đi làm, Sức khoẻ và Tết chưa có video hay podcast riêng nên mượn món hợp ở túi khác (`also` trong `TOPIC_ROOMS`). Túi Đọc xếp mỗi chủ đề một hàng kéo ngang.

| Tệp | Có gì |
|---|---|
| `content/explore-catalog.ts` | Tên bài, lời mở đầu, hình, ba điều để nhớ, công cụ mở ra từ nút chính; video và podcast |
| `content/explore-finds.ts` | Phần bên trong từng bài (`FINDS`), nguồn tham khảo; món đầu trang, bài Cẩm nang, bài Thư viện và món mượn của mỗi chủ đề (`TOPIC_ROOMS`) |
| `content/explore-work.ts`, `content/explore-health.ts`, `content/explore-tet.ts` | Phần bên trong của các bài túi Đi làm, Sức khoẻ và Tết |
| `content/explore-friends.ts` | Tên từng nhân vật trên Kệ của bạn |
| `content/explore-links.ts` | Tên trên link của từng món |
| `lib/explore-finds.ts` | Các loại khối: tính thử, ghép thử, lật thẻ, đánh dấu, làm theo giờ, thở, đếm, tin nhắn mẫu, chọn thử, năm câu hỏi, so từng cặp, tra nhanh… |
| `lib/explore-calcs.ts` | Mười chín phép tính. Giá điện, thuế, bảo hiểm và lương giờ tối thiểu lấy từ đúng nơi Ví đang dùng, nên hai chỗ luôn ra cùng một số |
| `lib/explore-combines.ts` | Ghép đồ trong tủ thành một chảo, ghép lúc và việc thành một câu hẹn |
| `content/explore-media.ts` | Phần bên trong từng video và podcast (`MEDIA`): câu trên mặt thẻ, giờ của từng đoạn, hai câu để tự hỏi, bài đi cùng |
| `lib/explore-media.ts` | Nhóm theo số phút, giờ đang phát tới đoạn nào, cách xếp thẻ kín hàng |
| `components/explore-finds.tsx`, `components/explore-topic.tsx` | Vẽ các khối; vẽ thẻ, trang túi chủ đề và túi Đọc |
| `components/explore-media.tsx` | Thẻ video và podcast, túi Xem, túi Nghe, khung phát nhảy được tới từng đoạn |
| `app/explore-finds.css` | Kiểu dáng, dùng chung cho cả hai bản thiết kế |
| `app/explore-shelf.css` | Kiểu dáng của ô tìm, Kệ của bạn và bảng Chia sẻ |

- Bản “Năm cánh cửa” dùng chung danh mục và các khối, chỉ khác khung bày.
- Không gửi gì lên máy chủ. Số đang nhập mất khi đóng bảng; dấu đã đánh trong danh sách nằm trên máy (`ttl-explore-ticks`), danh sách theo ngày (`daily`) tự trống khi sang ngày mới, danh sách theo năm (`yearly`) tự trống khi sang năm mới.
- Trên thẻ, hình đứng sau chữ trong cùng một dòng chảy nên chữ dài thì thẻ cao thêm, chữ không đè lên hình. Con số lớn co theo bề ngang thẻ.
- Lật thẻ quay từng mặt và ẩn mặt kia, không dùng lớp 3D của trình duyệt: Safari đời cũ không dựng lớp đó sẽ hiện chữ ngược.
- Nhân vật trong `public/explore-finds/` là hình dựng 3D riêng cho app: 400 × 400, nền trong, dưới 24 KB. Mỗi món một nhân vật.

### Túi Tết

- `lib/explore-season.ts` tính mùng 1 từ âm lịch. Túi nằm trên kệ từ 42 ngày trước mùng 1 tới rằm tháng Giêng: Tết 2027 là từ 26/12/2026 tới hết 20/2/2027. Ngoài mùa thì túi, nút chủ đề và bài Tết ẩn khỏi trang chính, túi Đọc và ô tìm; link đã gửi và món đã lưu vẫn mở được.
- Chỉ bày cho những năm có trong `TET_READY`. Mỗi năm, trước tháng 12: rà lại ngày giao thừa (`editorial:tet-in-city` ghi rõ ngày), cảnh báo vé giả, số ngày giữ đồ ăn, rồi thêm năm mới vào cuối danh sách đó. Quên thêm thì túi không hiện, chứ không hiện số cũ.

### Ô tìm

- Nút kính lúp ở thanh tiêu đề, bên trái nút “…”, mở một ô tìm cho mọi bài, video, podcast, Cẩm nang và Thư viện (`lib/explore-search.ts`, `components/explore-search.tsx`). Ô tìm chính của app có thêm mục Khám phá, dùng chung cách tìm đó và chỉ tải khi bắt đầu gõ.
- Tìm hoàn toàn trên máy: không gửi và không lưu chữ đang gõ. Gõ không dấu vẫn ra; gõ có dấu thì khớp đúng dấu. Chữ người dùng hay gõ mà bài viết khác đi thì thêm một cặp vào `ALSO`.
- Mở một món rồi quay lại thì chữ đã gõ và chỗ đang xem còn nguyên. Bấm tìm lúc đang đọc một bài thì đóng ô tìm là về lại đúng bài, đúng dòng đó.

### Kệ của bạn

- Mở bài viết nào thì nhân vật của bài đó về đứng trên kệ (`lib/explore-shelf.ts`). Danh sách nằm trên máy, khoá `ttl-explore-shelf`; không gửi lên máy chủ, không điểm, không quà, không bảng xếp hạng. Trang xem thử của người quản trị không ghi gì.
- Chỉ tính bài viết. Điều khoản YouTube cấm thưởng cho việc xem, nên không bao giờ đưa video hay podcast lên kệ.
- Bản “Năm cánh cửa” không có kệ và không có ô tìm riêng.

### Thẻ chia sẻ và trang riêng của từng món

- Mỗi món có nút Chia sẻ (`components/explore-share.tsx`). Thẻ vẽ ngay trên máy bằng canvas (`lib/explore-card.ts`): khổ story 1080 × 1920 và khổ tin nhắn 1080 × 1350. Trên thẻ là số của ví dụ cho sẵn, không bao giờ là số người dùng vừa nhập.
- Link có dạng `/kham-pha/<tên>`. `scripts/build-explore-pages.mjs` chạy sau `vinext build`, dựng cho mỗi món một trang đọc nhẹ, trang mục lục `/kham-pha/`, `sitemap.xml`, `robots.txt` và luật chặn mã chạy trong `_headers`. Trang không có mã chạy trên máy người đọc; nút dưới cùng dẫn về `/?mo=<tên>`, app mở thẳng món đó và để màn giới thiệu cho lần sau.
- Tên trên link đã gửi đi thì không đổi nữa. Gỡ bài thì vẫn giữ dòng của nó trong `content/explore-links.ts`. Link gõ sai hoặc của món đã gỡ thì `worker/index.ts` đưa về trang mục lục.
- Trang nhẹ nằm yên giữa hai lần đưa app lên. Vì vậy trang không ghi điều gì chỉ đúng trong ngày dựng, và số đổi theo luật thì tính theo mức mới nhất đã công bố, có ghi áp dụng từ ngày nào. Sửa, ẩn một bài Cẩm nang trong Quản trị nội dung thì trang nhẹ của bài đó đổi ở lần đưa app lên kế tiếp. Bài Cẩm nang người quản trị tự thêm chưa có trang riêng nên không có nút Chia sẻ.
- Ảnh hiện dưới link nằm trong `public/explore-cards/`, vẽ sẵn bằng `node scripts/render-explore-cards.mjs` (cần Chrome trên máy).
- Đổi tên miền: sửa `SITE` trong `lib/explore-links.ts` và `metadataBase` trong `app/layout.tsx`, rồi giữ địa chỉ cũ chuyển hướng sang địa chỉ mới, để link đã gửi không hỏng. Tên miền ngắn thì thẻ tự in thêm tên miền.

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
4. Thêm tên trên link vào `content/explore-links.ts`, rồi chạy `node scripts/render-explore-cards.mjs <tên>`.

### Thêm hoặc sửa một bài

1. Thêm một dòng trong `EXPLORE_EDITORIAL`: tên không quá 48 ký tự, lời mở đầu không quá 130, đúng ba điều để nhớ.
2. Thêm phần bên trong vào `FINDS`: mặt thẻ (`cover`), màu thẻ (`look`), các khối (`blocks`), nguồn (`sources`). Khối đầu tiên quyết định nhãn trên thẻ và chữ trên nút khi xé trúng.
3. Thêm mã bài vào `DISCOVERY_ENTRY_IDS` (`lib/explore-feed.mjs`) để lưu được. Gỡ bài thì vẫn giữ mã ở đó, để người từng lưu bỏ lưu được.
4. Đặt hình vào `public/explore-finds/`. Số thẻ nửa hàng của mỗi chủ đề phải chẵn, để hàng cuối không hụt một ô.
5. Đặt tên cho nhân vật trong `FRIENDS`: hai, ba chữ. Hình nằm ngang thì thêm khoảng trống bên dưới vào `FRIEND_DROP` để bạn ấy đứng chạm ván.
6. Thêm tên trên link vào `content/explore-links.ts`, rồi chạy `node scripts/render-explore-cards.mjs <tên>` để có ảnh hiện dưới link.
7. Số liệu, luật, giá điện, số điện thoại: ghi nguồn vào `sources` và đối chiếu lại khi đổi `FINDS_REVIEWED`.

### Số phải rà lại mỗi năm

| Khi nào | Rà gì | Ở đâu |
|---|---|---|
| Tháng 12 | Lương tối thiểu theo vùng của năm sau | thêm một dòng cuối bảng `MIN_HOURLY` (`lib/min-wage.ts`), khối “Một giờ làm ít nhất” và lời mở đầu của `editorial:shift-pay` |
| Tháng 12 | Biểu thuế, mức giảm trừ | `lib/money-long.ts`, `editorial:take-home-2026` |
| Tháng 12 | Thuế GTGT của tiền điện, giá điện | `vatFor`, `EVN_TIERS` (`lib/home-more.ts`) |
| Tháng 12 | Số ngày nghỉ lễ, ngày nghỉ bù, Tết | `editorial:overtime`, `TET_READY` |
| Tháng 7 | Mức tính bảo hiểm cao nhất, 20 lần mức tham chiếu | `INSURANCE_CAP` (`lib/money-long.ts`) |

## Thêm một màu cho túi Hôm nay

1. Dựng ảnh cùng dáng, cùng cỡ 640 × 949 với `today.webp`, đặt tên `today-<màu>.webp`.
2. Thêm tên đó vào `BAG_LOOKS` (`lib/explore-bags.ts`).
3. Thêm một dòng `.eb-bag[data-look="today-<màu>"]` trong `app/explore-bags.css`: `--bag-ink` là màu chữ in trên túi, `--bag-in` là lòng túi.

## Thêm một bản mới

1. Thêm một dòng trong `EXPLORE_DESIGNS` (`lib/explore-design.ts`).
2. Vẽ phần trình bày trong `components/home-explore.tsx`, kiểu dáng ở một tệp riêng chỉ có tác dụng với mã của bản đó.
3. Trang quản trị tự có thêm thẻ xem thử và nút dùng bản mới.

Kiểm thử: `tests/explore-bags.test.mjs`, `tests/explore-finds.test.mjs` (mở thật bảng của mọi bài, video, podcast; bày kệ; mở bảng Chia sẻ), `tests/explore-media.test.mjs`, `tests/explore-search.test.mjs` (ô tìm, mùa Tết, kệ), `tests/explore-share.test.mjs` (thẻ, link, trang nhẹ), `tests/explore-design.test.mjs`, `tests/launch-locks-ui.test.mjs` (chạy cả hai bản), `tests/library-books.test.mjs` (mở thật Thư viện, rút và đọc đủ 74 cuốn), `tests/guide-notebook.test.mjs` (Cẩm nang).

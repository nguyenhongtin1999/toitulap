# Mặc gì: mảng màu phẳng và ảnh quần áo thật (26/12/2026)

Trang Mặc gì được dựng lại theo sáu mẫu đã chọn: 1158, 1161, 1167, 1169, 1170, 1174, thêm 1159 và 1163 ở chỗ cần tới. Dữ liệu cũ mở ra đủ, không cần chuyển đổi.

## Mỗi mục một cách bày

| Mục | Mẫu | Việc chính |
|---|---|---|
| Khám phá | 1158 | Chạm một món trên người để đổi món đó |
| Đi đâu | 1161 | Một câu có ba chỗ trống: dịp, thời tiết, gu |
| Phối đồ | 1167 | Bảng dán: kéo, xoay, phóng từng món; đổi nền, dán nhãn, đặt tên |
| Phối đồ, Vuốt hàng | 1159 | Ba hàng áo, phần dưới, giày; vuốt từng hàng |
| Tông màu | 1169 | Thang màu từ sáng đến tối, mỗi dải một món |
| Tủ đồ | 1170 | Thanh treo; món ở giữa là món đang xem |
| Đã lưu | 1174 | Bảy ngày tới và album |
| Lookbook | 1163 | Quẹt phải để ghim, quẹt trái để bỏ qua |

Xem kỹ một bộ, so sánh, mặc lại, chuẩn bị, chăm đồ, cẩm nang và các bảng mở từ đáy theo cùng kiểu.

## Quy ước màu

- Mỗi mảng màu là một sân khấu cho đồ. Chữ trên sân khấu luôn đậm (`--cl-ink`), phần trang quanh sân khấu mới đổi theo giao diện sáng, tối.
- `data-tone` trên phần tử chọn màu sân khấu.
- Thanh trên cùng, nút tròn hai đầu và nền trang dùng nguyên kiểu chung của app ở mọi mục. Trang Mặc gì không đặt màu cho `.mini-app-header`, `.mini-app-screen::before` hay logo, và không tắt `--scroll-fade-end`: lúc cuộn, mảng màu phải mờ dần dưới thanh chứ không lọt lên làm đổi màu thanh (có bài kiểm tra giữ điều này).
- Mỗi sân khấu là một tấm bo góc 40px, cách mép 8px, nằm dưới thanh trên cùng; sáng và tối dùng chung một bố cục, tối chỉ trầm màu hơn.
- Safari trên iPhone canh nội dung nút lên đầu. Nút xếp bằng flex hay grid phải tự ghi `align-items`, nếu không ô bên trong bị bóp hẹp.
- Tiêu đề dùng Bricolage Grotesque 800, chỉ tải khi mở Mặc gì; giấy phép ở `public/fonts/bricolage-OFL.txt`.

## Đồ nam, đồ nữ

- Lần đầu mở trang, `ClothingWho` hỏi “Bạn mặc đồ nam hay đồ nữ?”. Chưa trả lời thì không mục nào bày đồ và chưa có thanh đáy.
- Câu trả lời nằm trong khóa `shape` có sẵn của dữ liệu Mặc gì: `separates` là đồ nam, `dress` là đồ nữ. Khóa này đã được mọi bản app cũ chấp nhận nên không cần thêm khóa mới. Đọc và ghi qua `lib/clothing-wearer.mjs`, không so chuỗi trực tiếp ở chỗ khác.
- `who` trên món và bảng màu cho biết thuộc bên nào; không ghi là đồ ai cũng mặc được. Mỗi bộ mẫu phải ghi `who`. Mỗi bên có 10 bộ, dịp nào cũng có ít nhất 3 bộ.
- Các thành phần của trang chỉ nhận danh sách đã lọc (`looks`, `closet`, `boards`, `wardrobe`), không tự lấy từ danh mục. Khi ghi vẫn dùng `os.*` đầy đủ.
- Đổi bên ở ô cuối trang chính hoặc đầu bảng Chuyển hướng trang. Bộ đã lưu có món của bên kia được cất riêng và báo số lượng trong Đã lưu; không xóa gì. Món người dùng tự thêm luôn hiện ở cả hai bên.
- Trang chính mở bằng đúng câu của Đi đâu (“Hôm nay hẹn gặp, trời se lạnh, thích mặc kiểu nào cũng được”), dùng chung thành phần `ClothingSentence`; không rút gọn và không thêm tiêu đề. Bộ lớn ngay bên dưới là bộ hợp nhất với câu đó, nút đổi bộ đi qua các bộ còn lại.
- Từ 02/01/2027 câu này được thay bằng bìa “Lựa chọn” (mẫu 1231), xem `docs/mac-gi-lua-chon-20270102.md`.
- “Mặc cho buổi nào?” đứng ngay trên ba bộ của buổi đang chọn và luôn cùng một buổi với bìa trên đầu trang.
- Câu trên đầu trang chỉ 18 đến 20px, thường gọn trong hai dòng. Thời tiết chữ dài đứng riêng một dòng để đổi buổi không làm trang nhảy.

## Mỗi sáng một bộ từ tủ của bạn (Đợt 1)

Trang tự điền trước, người dùng chỉ sửa chỗ chưa đúng. Mỗi lúc một việc, gợi ý nào cũng nói được lý do.

- **Điểm danh** (`components/clothing-roll.tsx`, `lib/clothing-roll.mjs`): bảng món quen thuộc, chạm là ghi vào tủ. Món đã chọn hiện chấm màu, chạm chấm để đổi sang 18 màu; màu chưa có trong danh mục thì tạo một món của người dùng cùng dáng, tô trên phôi `shape-*`. Mỗi món trong danh mục có một phôi đúng dáng. Bấm “Mặc bộ này” ở bộ mẫu thì hỏi món nào giống đồ của mình (`ClothingSimilar`), trả lời rồi thì không hỏi lại món đó.
- **Ghép bộ** (`lib/clothing-match.mjs`): chạy trên máy, không gửi đi đâu. Tính theo độ chỉn chu của buổi, độ ấm của món so với nhiệt độ, trời mưa thì tránh quần và giày sáng màu, tối đa một màu nổi, gu đã ghim, bộ và món vừa mặc. Món đang giặt không được gợi ý. Bộ mở đầu không bao giờ trái với trời. Các bộ tốt ngang nhau thì xoay theo ngày. Tủ chưa đủ thì lấy bộ mẫu và ghi rõ là mẫu.
- **Lý do** (`components/clothing-why.tsx`): tối đa ba dòng, câu ngắn, chỉ nói điều tính được. Có điểm chưa ổn thì nói thẳng, ví dụ “Ngồi máy lạnh nên mang thêm khoác”.
- **Câu đầu trang**: buổi lấy theo thói quen của đúng thứ đó trong tuần (`usualOccasion`), trời lấy từ dự báo của thành phố đã chọn ở Trang chủ (`components/use-clothing-day.ts`, `lib/widget-weather.mjs`). Người dùng tự chọn trời thì ghi “Trời do bạn chọn”. Không có dự báo thì quay về cách tự chọn.
- **Hôm nay, ngày mai**: từ 18 giờ trang chuyển sang ngày mai. Bộ đã chọn đứng đầu trang; món trong bộ đang giặt thì báo trước kèm món thay. “Để sẵn tối nay” tối đa ba việc. “Đã mặc” ghi cho từng món vào `care.wears` (mã `mac:<ngày>:<món>`), tự bớt dòng cũ để không quá giới hạn 64 dòng. “Không mặc” bỏ ngày của bộ để sổ không tính là đã dùng. Một ngày có thể hẹn nhiều bộ, mỗi buổi một bộ; câu đầu trang đang ở buổi nào thì bộ của buổi đó đứng đầu.
- **Sổ trong ngày** nằm ở khóa máy `ttl-clothing-day-v1:<người dùng>`: buổi và trời đã chọn cho từng ngày, dấu kiểm của ngày đó, món đã trả lời “không có”, ngày đã trả lời xong chuyện giặt. Dữ liệu này không lên tài khoản và tự bỏ ngày cũ.
- **Tìm** thấy cả món trong tủ, đồ của người dùng đứng trước. **Trộn** chỉ ghép món hợp nhau. **Chuẩn bị** luôn theo bộ của hôm nay, dấu kiểm về đầu mỗi ngày. **Chăm đồ** chỉ bày món đang cần làm, cả tủ gập lại bên dưới. “Góc khác” còn bốn ô; ba mục còn lại vào từ bảng Chuyển trang.

Không làm: chấm điểm gu, chuỗi ngày, mời mua hàng, gửi ảnh người dùng đi nơi khác, tự bật thông báo.

## Ô chọn và bảng chọn nhỏ

- Mọi viên có mũi tên trên trang dùng `ClothingPick` (`components/clothing-pick.tsx`), không dùng `<select>` của máy. Biểu mẫu trong bảng từ đáy (thêm món, nơi cất…) vẫn dùng ô chọn của máy.
- Bảng mở ngay dưới viên vừa chạm, mũi nhọn chỉ vào viên; sát thanh đáy thì bật lên trên. Chọn xong tự đóng; chạm ra ngoài, nút quay lại của máy hay Escape chỉ đóng bảng.
- Bảng ôm sát nội dung. Có biểu tượng thì ba cột thẳng hàng (máy hẹp dưới 366px là hai cột), chỉ có chữ thì một cột kèm dấu chọn; lựa chọn “không kén” luôn đứng đầu. Hàng cao 40px, vùng chạm mỗi ô vẫn 44px.
- Mũi tên là SVG liền khối với bảng: viền mảnh của bảng nối liền hai cạnh mũi tên, nền mũi tên phủ kín đoạn viền ở chân nên không có vạch cắt ngang. Không đặt `filter` lên cả bảng vì Safari có thể vẽ chữ bên trong kém nét. Tâm mũi tên trùng tâm viên vừa chạm.
- Mỗi gu dùng ảnh thật của món nổi nhất trong bộ đầu tiên thuộc gu đó. Cỡ chữ, biểu tượng và hình trong bảng là cỡ đã duyệt, không thu nhỏ thêm.
- Bộ có tên nói thẳng một dịp thì ghi `says`. `recommendClothing` đưa bộ đúng dịp lên và lùi bộ mang tên dịp khác xuống.

## Ảnh

- `public/clothing-assets/cut/` là ảnh cắt từ chính các ảnh minh họa có sẵn của app (xem `clothing-assets-20261003.json`): 30 ảnh món đồ, 4 ảnh người mặc cả bộ (`wear-*`) và 24 dáng trống (`shape-*`).
- Món tự thêm không có ảnh thì tô màu người dùng chọn lên dáng trống. Món chụp ở trang chụp thì nền được tách sẵn và hiện như món mẫu. Món thêm từ trước, chỉ có ảnh thu nhỏ, vẫn hiện trong khung bo góc; phiếu sửa có nút “Chụp món này” để thay bằng ảnh tách nền.
- 17 món thêm ngày 27/12/2026 (polo, quần jean, quần short, blazer, hoodie khoá kéo, áo khoác gió, sandal, dép) dựng từ ảnh chụp thật thuộc phạm vi công cộng: tách nền bằng chính bộ tách nền của app, dựng thẳng, bỏ nhãn hiệu, chỉnh màu. Nguồn ghi ở `public/licenses/clothing-photos.txt`. Chưa có áo dài vì chưa tìm được ảnh dùng được.
- 14 món thêm ngày 26/12/2026 (áo thun đen, xanh nhạt, vàng bơ; sơ mi đen, hồng nhạt; váy liền hồng phấn; quần kaki be; chân váy kem; khoác navy, khoác kem; gile đỏ rượu; loafer nâu; giày gót kem; túi đeo vai đen) là bản đổi màu của chính ảnh món đã tách nền. 12 ảnh trải phẳng `nam-*.webp`, `nu-*.webp` ghép từ các ảnh món đó.
- `sporty.webp` cũ còn nhãn hiệu giày thật nên đã thay bằng `sporty-v203.webp`. Đừng đưa ảnh cũ trở lại.
- Chỉ bốn bộ có ảnh người mặc. Đổi một món trên các bộ này thì hình chuyển sang bộ ghép từ ảnh món.

## Đợt 2: đồ thật lên hình (27/12/2026)

**Chụp món đồ** (`components/clothing-snap.tsx`, `clothing-snap-fix.tsx`). Chụp hoặc chọn tối đa 20 ảnh, app tự tách nền, gỡ móc áo, dựng thẳng, đoán loại đồ, màu và buổi hay mặc. Người dùng chỉ sửa chỗ chưa đúng; vết cắt sót thì tô bằng ngón tay. Mọi thứ chạy trong máy ở một luồng riêng, xem `scripts/garment-cutter/README.md`.

- Loại đồ nằm ở `lib/clothing-kinds.mjs`: mỗi loại có món mẫu cùng kiểu cho từng bên (`like.nam`, `like.nu`), cỡ thật theo cm và những buổi hay mặc.
- Đọc màu, dựng thẳng, tìm móc áo ở `lib/clothing-snap.mjs`, chỉ tính trên con số nên kiểm thử được trong Node.

**Ảnh cất riêng** (`lib/garment-photos.ts`, `components/garment-images.tsx`). Trong dữ liệu tủ đồ, một món chỉ thêm `photo` (mã ảnh), `ratio`, `make`, `for`. Ảnh nằm ở IndexedDB `toi-tu-lap-garments`. Bật lưu Mặc gì vào tài khoản thì ảnh lên `/api/account/garment-photo` (R2, `garments/<tài khoản>/`), tắt thì tải về đủ rồi gỡ khỏi tài khoản. Món đã bỏ thì ảnh giữ thêm một ngày để kịp hoàn tác. Nhờ vậy tủ nhận 60 món tự thêm (`PERSONAL_LIMIT`).

**Ghép bộ** (`lib/clothing-match.mjs`). Thêm luật cho quần short, sandal, hoodie, áo gió, blazer, polo. Món người dùng ghi “hay mặc khi” buổi nào thì máy tin lời đó và nói ra trong lý do.

**Cẩm nang có hình** (`content/clothing-howto.ts`, `components/clothing-howto.tsx`, `app/clothing-howto.css`). 11 bài, mỗi bước một hình rộng 340 điểm ở `public/clothing-assets/cam-nang/`, nền trong suốt đặt trên màu phẳng của bài. Các bài này cũng nằm trong `CLOTHING_GUIDES` nên tìm được và sửa được trong Quản trị nội dung; bài đã sửa ở đó thì hiện bản đã sửa. Sửa chữ xong phải chạy `node scripts/generate-editorial-directory.mjs` rồi `node scripts/generate-guide-cms-seeds.mjs`.

**Áo dài** (`ao-dai-red` bên nữ, `ao-dai-navy` bên nam). Ảnh do chủ app tạo và gửi ngày 27/12/2026. Mỗi bên một món, thuộc loại `dress` vì đã kèm quần, nên phần quần để trống. Hàm `isAoDai` trong `lib/clothing-kinds.mjs` nhận ra cả món mẫu lẫn món người dùng tự ghi hay tự chụp. Đổi màu thì chỉ thân áo đổi: `shape-ao-dai…webp` là phôi thân áo, `shape-ao-dai…-quan.webp` là chiếc quần trắng đặt lên trên bằng lớp `.cl-tint-over`. Trang gợi ý áo dài cho “Dự tiệc”, ít khi cho “Đi làm”, không khoác thêm và không đi cùng giày thể thao hay dép; ngày mưa thì hạ xuống. Bấm “Phối với món này” thì `matchAoDai` chọn sẵn giày và túi, trừ phần người dùng đang giữ.

## Đợt 3: nghĩ hộ những lúc khó (27/12/2026)

**Dịp cần để ý hơn** (`lib/clothing-events.mjs`). Phỏng vấn, đám cưới, đi lễ chùa, viếng tang, về quê ăn Tết. Mỗi dịp dựa trên một buổi quen (`base`), nằm chung trong ô chọn buổi, có điều nên, điều tránh, việc chuẩn bị và nguồn đã đọc ngày 27/12/2026. `judgeEvent` chấm bộ theo dịp: điều gần như ai cũng tránh thì bộ đó chỉ hiện khi tủ không còn cách khác. `calendarCall` đọc lời nhắc trong lịch của app để điền sẵn dịp, bỏ qua việc vặt (đóng tiền, gọi điện, mua quà) và lời nhắc của Ví, nhà cửa. Ba ngày Tết tính theo âm lịch. Dịp riêng và ngày xa không đổi buổi mặc định của những ngày khác.

**Đổi ngày.** Câu đầu trang chọn được cả bảy ngày tới, mỗi ngày kèm trời của đúng ngày đó. Vừa chọn dịp rồi mới đổi ngày thì dịp đi theo.

**Xếp giúp cả tuần** (`planWeek`, `weekSpent`, `weekWash` trong `lib/clothing-plan.mjs`; `components/clothing-week.tsx`, `clothing-habits.tsx`). Lần đầu mở trang “Một tuần của bạn” đã điền sẵn, các lần sau chỉ một chạm. Cả bảy ngày được xếp cùng lúc: mỗi ngày lấy 14 bộ hợp nhất rồi giữ 90 cách xếp tốt nhất qua từng ngày, nên áo mặc lại cách nhau xa nhất có thể; dịp riêng và tiệc chỉ chọn trong những bộ gần hợp nhất, các ngày khác nhường. Xếp lại mà chỉ khác đôi giày thì không tính là bộ mới. Ngày người dùng tự chọn luôn đứng yên, ngày đồng phục giữ nguyên bộ đồng phục, ngày ở nhà để trống. Vuốt ngang (hoặc phím trái, phải) để đổi bộ của một ngày, chạm viên bên phải để đổi buổi; lần xếp nào cũng hoàn tác được. Bộ trang xếp không hiện trong album cho tới khi người dùng bấm lưu.

**Có nên mua món này?** (`tryPurchase`, `kinderColours`; `components/clothing-try.tsx`). Chọn loại và màu, hoặc chụp món đang ngắm. Chỉ đếm những bộ mặc được thật (`pairOutfits().fine`), nói ra món gần giống đang có, và gợi ý màu khác khi ghép được nhiều hơn hẳn (từ 1,3 lần). Tủ nhiều đồ thì màu được lọc trước trên vài món rải đều, rồi mới đếm lại với cả tủ. “Để mai tính” vào mục Để sau, “Ghi vào danh sách” vào Cần mua. Ảnh chụp thử chỉ nằm trong bộ nhớ của trang.

**Món bị quên** (`forgottenPieces`). Món sẵn sàng từ 60 ngày chưa mặc được ghép sẵn một bộ, hiện ở Tủ đồ và ở một trong ba thẻ của trang chính. Đồ trái mùa, áo dài và blazer thì không nhắc. Món chưa ghi lần mặc nào chỉ được nhắc khi người dùng ghi đều các món khác.

**Vali gọn** (`packTrip`; `components/clothing-trip.tsx`, `lib/clothing-trip.ts`). Số áo, quần, giày theo số ngày giống cách tính của Soạn đồ. Chạm một món trong vali để đổi. Chuyển sang Soạn đồ thì mỗi món một dòng kèm ngày mặc; chuyến đang soạn dở được cất vào Chuyến đã lưu.

**Hỏi bạn bè** (`lib/clothing-card.ts`, `components/clothing-friends.tsx`). Vẽ hai bộ cạnh nhau lên một ảnh 1080 × 1350 có đánh số 1 và 2, ngay trên máy, chỉ gửi khi người dùng bấm. Áo khoác mở vạt, dáng tô màu và áo dài được vẽ đúng như trên trang.

## Đợt 4: đón Tết và những lúc cần gấp (27/12/2026)

Bốn chỗ mới, không thêm nút nào ở trang chính. Kiểu dáng nằm trong `app/clothing-tet.css`.

**Tết này mặc gì** (`lib/clothing-tet.mjs`, `lib/clothing-tet-plan.mjs`; `components/clothing-tet.tsx`, `use-clothing-tet.ts`). Thẻ đỏ trên đầu Đã lưu, chỉ hiện từ 45 ngày trước mùng 1 tới hết mùng 5 (`tetSeason`, tính theo âm lịch). Bảy ngày từ 28 Chạp tới mùng 5, mỗi ngày một việc theo câu “Mùng một Tết cha, mùng hai Tết mẹ, mùng ba Tết thầy”, đổi được từng ngày. Chín việc ngày Tết là chín dịp có mã `tet-…`, đủ điều nên, điều tránh và nguồn như năm dịp của Đợt 3, và chỉ có mặt trong bảng chọn buổi vào đúng mấy ngày Tết. `planWeek` xếp cả bảy ngày cùng lúc. Trời lấy theo nơi ăn Tết: ngày xa dùng mức nhiệt thường gặp tháng Hai, ngày gần dùng dự báo. Chưa bấm “Giữ lịch này” thì chưa ghi gì vào album. “Nên xong trước Tết” đọc từ chính lịch đó, nhiều nhất năm việc, áo dài luôn đứng đầu. “Mang về quê” chuyển đúng những món trong lịch sang vali, rồi sang Soạn đồ kèm tên ngày.

**Dọn tủ** (`lib/clothing-sort.mjs`, `components/clothing-sort.tsx`). Mỗi lượt mười hai món, món bị quên lâu nhất trước; bỏ qua áo dài, món đang giặt hay sửa và món mới mặc. Mặc tiếp thì có sẵn một bộ và một ngày. Sửa thì hỏi ngay cần sửa gì, ba giỏ nhường chỗ cho câu hỏi. Cho đi thì món vẫn ở trong tủ tới khi bấm “Đã đưa đi, bỏ khỏi tủ”, và hoàn tác được. Dừng giữa chừng thì lần sau làm tiếp từ chỗ đó. Ngoài mùa Tết, mục này tên là “Dọn tủ mười lăm phút”.

**Hẹn màu chụp ảnh** (`lib/clothing-group.mjs`, `components/clothing-group.tsx`, `drawGroupCard` trong `lib/clothing-card.ts`). Ảnh gia đình, hai người, nhóm bạn, kỷ yếu, từ 2 đến 8 người. Cứ ba người thì một người mặc màu nổi, đứng cạnh nhau không trùng màu; phần của người dùng ưu tiên màu tủ đang có. Dùng mười hai bảng màu của Tông màu và thêm bốn bảng cho ảnh nhóm. Ảnh vẽ trên máy, chỉ gửi khi người dùng bấm gửi. Tên từng người chỉ nằm trong sổ của máy, không vào dữ liệu tủ đồ, không gửi lên máy chủ.

**Cứu nguy trước giờ đi** (`content/clothing-rescue.ts`, `components/clothing-rescue.tsx`, hình ở `public/clothing-assets/cuu-nguy/`). Tám sự cố, chọn 2, 5 hoặc 15 phút thì trang đưa đúng cách kịp giờ, mỗi bước một hình, đồng hồ đếm lùi và không kêu. Mỗi sự cố ghi nguồn. Mở từ Chuẩn bị, Chăm đồ và ô Tìm. Màn thấp thì hình thu lại để nút “Xong bước này” luôn nằm trên thanh chuyển trang.

## Đợt 5: học phối bằng đồ của mình (27/12/2026)

Bốn chỗ mới, không thêm nút nào ở trang chính. Kiểu dáng nằm trong `app/clothing-learn.css`. Không chấm điểm gu, không xếp loại da, không gửi ảnh của người dùng đi đâu.

**Công thức phối** (`content/clothing-formulas.ts`, `lib/clothing-formulas.mjs`, `components/clothing-formula.tsx`). Tám mẹo: kẹp màu, món thứ ba, giày lệch tông, áo một phần ba, một màu nhiều sắc, ba màu, một món nổi, cột màu. Mỗi mẹo có hai bộ chồng khít nhau để kéo vạch giữa mà xem trước và sau, một câu, ba bước, nguồn, rồi tối đa ba bộ ghép từ đúng tủ của người dùng (`formulaOutfits` chạy bộ gợi ý với luật của mẹo đó). Tủ chưa đủ thì nói là bộ mẫu và nói còn thiếu gì. Nằm ở Cẩm nang, thay cho năm bài chữ trong `REPLACED_GUIDES`: các bài đó vẫn còn trong kho, và hiện lại nếu người quản trị soạn lại bài. Trang xem kỹ một bộ cũng nói bộ đang theo mẹo nào.

**Ghép lại từ ảnh bạn thích** (`lib/clothing-copy.mjs`, `components/clothing-copy.tsx`). Ảnh qua bộ tách nền có sẵn (`cutWhole`), rồi `readOutfit` đoán áo, lớp khoác, quần, giày theo tỉ lệ cơ thể và các mảng màu. Không dùng bộ đoán loại đồ cho ảnh có người, vì bộ đó chỉ quen món chụp riêng. Đoán sai thì kéo dấu, đổi loại hoặc đổi màu; không đoán được thì người dùng tự chạm. `matchOutfit` nói một trong bốn điều: có đúng món, gần giống, chưa có nên tạm thay, chưa có gì thay. Màu so bằng `wornGap`, khác sắc bị tính nặng hơn khác độ sáng. Ảnh chỉ nằm trong bộ nhớ của trang, rời trang là bỏ. Mở từ Phối đồ và ô Tìm. Chưa chọn ảnh thì trang bày ảnh mẫu đã đặt dấu sẵn.

**Màu hợp với bạn** (`lib/clothing-hue.mjs`, `components/clothing-hue.tsx`). Tám lượt, mỗi lượt một màu ấm và một màu mát cùng vai trò đặt cạnh chính khuôn mặt người dùng; khó chọn thì “Như nhau”. Mặt được tìm sẵn (`faceSpot`), lệch thì kéo lại. Hai nghiên cứu của Đại học St Andrews (2021 và 2023) ra kết quả trái nhau về tông da và màu mắt, nên trang chỉ giữ màu người dùng tự chọn. Xong là bỏ ảnh. Bảng màu dùng ở ba chỗ: cộng nhẹ khi gợi ý (`hueScore`, tắt được) kèm lý do, một hàng trong Có nên mua món này, và hàng đầu dưới Tông màu. Quần, giày, túi không xét.

**Thẻ số đo của bạn** (`lib/clothing-size.mjs`, `components/clothing-size.tsx`). Bốn số A, B, C, D của chiếc áo, chiếc quần đang vừa nhất và chiều dài bàn chân, đúng cách đo và đúng hình của bài “Đo đồ đang vừa để mua online”. Bảng size của shop thì dán cả đoạn chữ (`readSizeTable` nhận dòng có nhãn, bảng có hàng tiêu đề, bảng xoay ngang, mỗi ô một dòng) hoặc gõ tay. Số vòng tự chia đôi. Bảng ghi cân nặng hay vòng ngực của người thì trang nói rõ là chưa so được, không đoán. Kết luận nói size gần nhất, lệch mấy phân, và không size nào gần thì nói thẳng. Có sẵn câu hỏi để chép gửi shop. Mở từ Tủ đồ, Có nên mua món này, hai bài đo trong Cẩm nang và ô Tìm.

## Đợt 6: tuần nào cũng có cái mới (27/12/2026)

- **Số tuần này** đứng đầu Lookbook: mười hai số viết sẵn (`content/clothing-issues.ts`), mỗi số năm trang lật ngang gồm bìa, ba bộ, một công thức, một mẹo chăm và một bộ từ tủ của người dùng. Tuần nào ra số nào tính ngay trên máy từ ngày và vùng của thành phố đang chọn (`lib/clothing-issue.mjs`): số đúng mùa đứng trước, số lâu chưa ra đứng trước, không số nào quay lại khi chưa đủ bốn tuần. Miền Nam không có số se lạnh và mưa phùn, mưa phùn chỉ ra ở miền Bắc, số Tết ra tuần trước mùng Một.
- **Bộ mẫu** tăng lên 43 bộ nam, 44 bộ nữ (`content/clothing-looks.ts`). Bộ mới ghép từ từng món nên không có ảnh cả bộ (`image: ''`); chỗ nào cần ảnh phải kiểm trước. Quẹt chọn gu mỗi ngày mười hai bộ, bước cách quãng để hôm nào cũng có nhiều gu; từ Đợt 7 thì mười ngày là đi hết một vòng (`dealLooks`).
- **Cẩm nang** còn những bài làm theo hình: thêm 12 bài, 20 bài chỉ có chữ lui về sau (`REPLACED_GUIDES`) và vẫn soạn lại được trong Quản trị nội dung. Bước nào có món của một bên thì đồ nam có hình riêng, tên tệp thêm `-nam`; bài chỉ hợp một bên khai `who`.
- **Nhìn lại tháng** nằm ở Đã lưu, đọc từ những lần bấm “Đã mặc”. Dưới năm ngày thì chưa gọi tên tháng. Không điểm, không xếp hạng, không so với ai. Ba ngày cuối tháng và năm ngày đầu tháng sau thì thẻ đứng trên cùng. Ảnh gửi bạn bè vẽ ngay trên máy (`monthCardFile` trong `lib/clothing-card.ts`), không kèm tên hay tài khoản.
- **Chăm đồ** hỏi một câu: món nào cần giặt, ủi hay sửa. Ba giỏ (`lib/clothing-baskets.mjs`) đọc thẳng tình trạng đã ghi của từng món nên không có sổ riêng; món giặt xong còn chờ ủi thì sang giỏ ủi. Các trang khác gọi đúng việc còn chờ (“Chờ ủi”, “Chờ sửa”, “Đang phơi”) qua `useCareWord`. Nhãn, thiết bị, sổ tay và “Chăm từng loại” gom vào một ngăn gập.
- **Nơi cất đồ** thành trang riêng (`detail === 'store'`), mở từ Tủ đồ, Chăm đồ, ô Tìm và các trang khác. Mỗi chỗ cất là một ô đúng hình dáng của nó: thanh treo, kệ, ngăn kéo, hộp. “Cất đồ sau giặt” vẫn ở lại Chăm đồ. Dữ liệu nơi cất không đổi.
- **Tủ đồ** còn sào treo, món hợp với nhau, bộ đang có món đó và sáu ô việc.

## Đợt 7: gu đang được mặc và phụ kiện (27/12/2026)

Đợt này là nội dung: dùng lại nền, thẻ và chữ đang có, không đổi bố cục trang nào. Phần kiểu dáng còn thiếu nằm trong `app/clothing-trend.css`.

- **Đang hot** là thẻ mở đầu của Lookbook (`content/clothing-trends.ts`, `lib/clothing-trends.mjs`, `components/clothing-trend.tsx`). Mỗi bên mười lăm gu: Douyin; sáu nhóm nhạc aespa, NewJeans, LE SSERAFIM, IVE, BLACKPINK, BTS; rồi Clean fit, Acubi, Y2K, áo bóng đá, Preppy, Công sở mềm, Nét Việt, đồ nữ thêm Coquette, đồ nam thêm Đường phố. Trang của một gu trả lời bốn câu: trông thế nào, vì sao đang được mặc, bắt đầu từ món nào đang có, hay sai ở đâu. Lý do “đang được mặc” phải có nguồn ghi năm; gu quen lâu nay như Preppy, Coquette thì không ghi nguồn. Cuối năm 2027 đọc lại toàn bộ phần này.
- “Ghép gu này cho hôm nay” giữ buổi đang chọn nếu gu có bộ cho buổi đó, không thì đổi sang buổi gu hay được mặc và nói rõ là đã đổi (`trendOccasion`). Bộ mẫu luôn được xét khi ghép, kể cả khi từng cặp của nó rớt ở vòng lọc.
- **Món và bộ mới**: 22 món (`content/clothing-new-pieces.ts`) và 57 bộ (`content/clothing-trend-looks.ts`), rồi thêm 48 món và 80 bộ cho Douyin và K-pop (`content/clothing-idol-looks.ts`): tất cả 109 bộ nam, 115 bộ nữ. Món có hoạ tiết ghi `print`: không đem đổi màu, không dùng cho Hẹn màu chụp ảnh, và được nhắc khi đi phỏng vấn, lễ chùa, viếng tang. Gu cũ “Tối giản” nay tên là “Clean fit”.
- **Phụ kiện** (`content/clothing-extras.ts`, `lib/clothing-extras.mjs`, `components/clothing-extras.tsx`): 53 món, đồ nam thấy 32, đồ nữ thấy đủ 53. Phụ kiện không phải phần thứ sáu của bộ đồ: thiếu thì bộ vẫn đủ. Ba điều giữ xuyên suốt khi gợi ý: mỗi chỗ đeo một món, cả bộ một món nổi, dịp trang nghiêm thì thật ít (`EVENT_ONLY`). Món nào cũng phải có câu lý do đọc từ chính bộ đồ, trời và buổi đi; món đang có trong tủ đứng trước.
- Phụ kiện có mặt ở: trang xem kỹ một bộ (đeo thử, tháo ra, ghi kèm khi bấm “Mặc bộ này”), Phối đồ (dán lên bảng), Tủ đồ và Điểm danh (ghi món đang có), dòng cuối của thẻ “Vì sao bộ này?”, Đã lưu, ô Tìm, ảnh Hỏi bạn bè và bản xuất.
- **Cẩm nang** thêm bảy bài có hình: Đeo mấy món là vừa; Thắt lưng, giày, túi cùng họ màu; Chọn kính râm che được nắng; Giữ phụ kiện bền và sáng; Phối đồ kiểu Douyin; Đi concert; Giữ đồ da và bốt. Bài cà vạt nay dùng chung cho cả hai bên.
- Ảnh phụ kiện do app tự dựng bằng mô hình ba chiều, không chụp hay chép mẫu của hãng nào. Áo quần mới được cắt, may lại trên máy từ ảnh thuộc phạm vi công cộng và từ những ảnh món đồ đã có trong app (`public/licenses/clothing-photos.txt`). Không vẽ logo, huy hiệu đội bóng hay linh vật có bản quyền.

### Douyin và idol K-pop

- **Douyin đứng đầu và làm sâu nhất**: một tấm rộng trên cùng thẻ Đang hot, mỗi bên ba nhánh, mỗi nhánh bốn bộ. Nữ: Tỷ tỷ, Ngọt, Cá tính. Nam: Gọn sạch, Nhiều lớp, Ngầu. Bộ mẫu ghi `branch`, trang của gu chia theo nhánh (`trendBranches`).
- **Sáu nhóm nhạc** đứng ngay sau Douyin; bên đồ nam đưa BTS lên trước (`trendParts`). Tên nhóm chỉ để gọi tên phong cách: không ảnh, không logo, không lightstick, không linh vật, không nói như đồ chính thức. Câu `KPOP_NOTE` nói rõ điều này và hiện ở cả thẻ Đang hot lẫn trang của từng nhóm. Đồ dựng lại theo cách mặc hằng ngày, kín đáo; không chép bộ diễn nào.
- Bên nam mặc theo tinh thần của nhóm nữ (màu, chất vải, dáng) bằng đồ nam; không món nào của bên này lọt sang bên kia (`tests/clothing-wearer.test.mjs`).
- “Tân Trung Hoa” (sườn xám cách tân, khuy nút tàu) cũng hay gặp trên Douyin nhưng không đưa vào vì dễ lẫn với áo dài.
- **Hai số tuần mới** trong Lookbook: “Douyin, ba kiểu cho một tuần” ra tuần 28/12/2026 và “Đi concert, đứng bốn tiếng” ra tuần 11/1/2027. Số mới viết ghi `debut` là thứ Hai của tuần ra lần đầu; tuần đó chắc chắn là số ấy, những tuần sau xếp chung lịch với các số khác.
- Gõ “kpop”, “hàn quốc”, “tiktok” hay tên thành viên trong ô Tìm đều ra đúng gu (`words`). Trang của gu dẫn sang bài cẩm nang đọc kèm (`guide`).
- **Xếp hình** (`lib/clothing-fit.mjs`): áo khoác ngắn ngang eo thì áo trong tự sơ vin và cạp quần, váy dâng lên chạm gấu áo khoác (`CROPPED`); áo dài tay có tay dài hơn thân thì cạp quần theo gấu thân áo (`hem`); bốt cao rút ngắn khoảng chân trần; áo khoác dang tay thì khung nới sang hai bên. Áo khoác bóng chày và váy yếm đổi màu thân nhưng giữ nguyên tay, bo và cổ (`over`).
- **Ghép bộ**: thêm luật cho da, lông, tweed, bốt cao, váy ngắn; số cặp đem ra chấm có giới hạn nên cả danh mục món mẫu vẫn tính xong trong khoảng 50 ms trên máy dựng.

## Dữ liệu

Các khóa tùy chọn trên từng bộ đã lưu, không thêm khóa nào ở tầng ngoài; bản app cũ bỏ qua khóa lạ nên vẫn đọc được:

- `layout`: `{tone, items: {top|bottom|layer|shoes|bag|sticker: [x, y, cỡ, góc]}, sticker?}`, toàn số nguyên. Kiểm bằng `validClothingLayout`.
- `wornOn`: ngày đã mặc, dạng `2026-12-26`.
- `event`: mã dịp cần để ý; `occasion` vẫn là một trong sáu buổi.
- `extras`: tối đa bốn mã phụ kiện đeo kèm; `extraAt`: `{mã: [x, y, cỡ, góc]}`, chỗ dán trên bảng. Phụ kiện đang có thì ghi chung sổ `wardrobe` với quần áo (`EXTRA_PIECES`), và mọi nơi ghi tủ đều phải giữ lại (`prepareClothingWrite`).
- `uniform`: bộ đồng phục. Bản không có `auto` là bộ mẫu để xếp các ngày mặc đồng phục.
- `week`: bộ do “Xếp giúp cả tuần” chọn, 1 là trang chọn, 2 là người dùng đã vuốt hoặc đổi buổi.
- `auto`: trang tự ghi khi bấm “Mặc bộ này” hoặc chọn bộ ghép cho một ngày. Album giữ tối đa 14 bộ loại này đã qua ngày (`tidyClothingBoards`), nên mặc mỗi ngày cũng không đầy 40 chỗ. Người dùng bấm lưu, dán bảng hay ghi chú thì bộ thành của họ: bỏ `auto`, không bao giờ bị dọn, đổi ý mặc bộ khác cũng chỉ bỏ ngày.

Sổ trong máy `ttl-clothing-day-v1:<chủ>` có thêm sáu phần, dữ liệu lạ thì bỏ:

- `tet`: `{y, p, d}`, năm Tết, nơi ăn Tết và những việc đã xong.
- `sort`: `{day, n, k, f, g}`, lượt dọn tủ đang dở: số món đã xem, món giữ, món sửa kèm việc, món cho đi.
- `group`: `{t, c, p: [{n, w, s, m?}]}`, kiểu ảnh, bảng màu, và tên, đồ nam hay đồ nữ, màu của từng người.
- `hue`: `{d, c, off?}`, ngày chọn, tám lựa chọn (0 màu ấm, 1 màu mát, 2 như nhau), và `off` khi không dùng lúc gợi ý.
- `fit`: `{ao?, quan?, giay?}`, mỗi loại là các số a, b, c, d tính bằng cm.
- `log`: `{ngày: [[áo, phần dưới, lớp ngoài, giày, túi, buổi]]}`, những bộ đã mặc, mỗi ngày nhiều nhất ba bộ, giữ 124 ngày gần nhất (`lib/clothing-month.mjs`).

“Mặc bộ này” lưu bộ với ngày hôm nay, dùng lại bản trùng nếu có. “Đã giặt xong” đi qua `wardrobeChange` để dấu việc cần giặt được gỡ đúng; món còn cần ủi hoặc sửa thì mở phần chăm đồ.

## Tệp

- `lib/clothing-fit.mjs`: tỉ lệ ảnh, xếp bộ đồ, thang màu, bảy ngày, bố cục bảng dán.
- `lib/clothing-wearer.mjs`: đồ nam hay đồ nữ, lọc món, bộ, bảng màu, bộ đã lưu và tên nhóm đồ.
- `components/clothing-who.tsx`: câu hỏi đầu tiên và hai nút đổi bên.
- `components/clothing-now|ask|studio|rail|week|detail|fit.tsx`: các màn.
- `lib/clothing-match.mjs`, `lib/clothing-day.mjs`, `lib/clothing-roll.mjs`: ghép bộ, sổ trong ngày, điểm danh.
- `components/use-clothing-day.ts`, `components/clothing-why.tsx`, `components/clothing-roll.tsx`, `components/clothing-find.tsx`: trời và ngày, lý do, điểm danh, bảng Tìm và Chuyển trang.
- `app/clothing-now.css`, `clothing-snap.css`, `clothing-howto.css`, `clothing-help.css`, `clothing-tet.css`, `clothing-learn.css`, `clothing-weekly.css`, `clothing-trend.css`: toàn bộ kiểu dáng mới; phải có trong cả `app/layout.tsx`, `web-pages/app-styles.ts` và `mobile/app-styles.ts`.
- Các tệp `clothing-atelier`, `-bold`, `-color-desk`, `-day-station`, `-departure`, `-look-studio`, `-retro-desk`, `-sample-bench`, `-style-lab`, `-volumes` không còn được trang gọi tới, giữ lại để tái sử dụng.

## Kiểm

`tests/clothing-now.test.mjs` chạy luật tính toán và một lượt thao tác thật trên trang; `tests/clothing-wearer.test.mjs` giữ hai bên không lẫn nhau. `tests/clothing-match.test.mjs` chạy thử mọi buổi với mọi kiểu trời, `tests/clothing-day.test.mjs` giữ luật hôm nay và ngày mai, `tests/clothing-roll.test.mjs` giữ phần điểm danh. Đợt 2 có `clothing-snap`, `garment-cutter`, `garment-photos-device`, `garment-photo-account` và `clothing-howto`. Đợt 3 có `clothing-help`, Đợt 4 có `clothing-tet`, Đợt 5 có `clothing-learn` (người thử vẽ bằng điểm ảnh trong `clothing-figure.mjs`), Đợt 6 có `clothing-weekly`, Đợt 7 có `clothing-trends`. Khi sửa giao diện, xem lại ở bề ngang 320 đến 430px, chữ rất to, hai giao diện, lúc tủ còn trống và lúc đã cuộn xuống.

## Khi cần trở về bản trước

Đưa giao diện về bản trước thì vẫn giữ danh mục món, bộ mới và phụ kiện trong `content/clothing-catalog.ts`, `clothing-looks.ts`, `clothing-new-pieces.ts`, `clothing-trend-looks.ts`, `clothing-idol-looks.ts` và `clothing-extras.ts`, cùng phần kiểm `extras` trong `lib/clothing-records.mjs`: bộ người dùng đã lưu có thể đang dùng các món đó, bỏ đi là dữ liệu Mặc gì của họ không còn hợp lệ.

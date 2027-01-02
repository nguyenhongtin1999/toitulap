# Kiểu tóc, thẻ outfit, câu lệnh cho AI và rút thẻ trong Mặc gì (01/01/2027)

Bốn phần nối tiếp dáng chụp. Trang chính của Mặc gì không thêm nút nào; mọi thứ nằm trong trang của một bộ, thẻ **Đang hot** của Lookbook, trang **Đã lưu**, **Phối đồ** và ô tìm.

## Kiểu tóc

- `content/clothing-hair.ts`: `CLOTHING_HAIR`, mười sáu kiểu cho đồ nữ, mười một kiểu cho đồ nam. Mỗi kiểu có ba dòng: câu nói với thợ, mỗi sáng làm gì, giữ nếp được bao lâu. Kiểu tự làm ở nhà (đuôi ngựa cao, nửa đầu cài nơ, búi thấp, hai bím lơi) thì ba dòng là cách làm, mẹo nhỏ, cần có gì, và không có thẻ đưa thợ.
- `public/clothing-assets/toc/<mã kiểu>-<mặt>.webp`: 0 nhìn thẳng, 1 nghiêng, 2 phía sau. Nữ 720 × 810, nam 900 × 810 vì vai rộng hơn. Người mẫu mặc áo thun trắng, gương mặt mờ như ma-nơ-canh: không có mắt, mũi nhọn, mày và miệng mờ, tất cả cùng một màu với da. Người dùng đã bỏ bản có trang điểm, dùng bản để trống một ngày, xem bản tạc đủ mắt rồi chọn bản mờ này (02/01/2027).
- `cover:1` đặt cho kiểu mà mặt nghiêng mới thấy chỗ buộc (đuôi ngựa, nửa đầu, búi thấp): ô ở dải, ở kệ và trang mở ra đều bắt đầu từ mặt nghiêng.
- `lib/clothing-hair.mjs`, hàm `hairFor`: trước hết theo gu của bộ, rồi nhìn cổ áo, mũ, khuyên tai, kẹp tóc, lớp ngoài và dịp đi. Mỗi gợi ý kèm một lý do ngắn. Kiểu chỉ có câu nói chung thì vừa đủ để có bốn lựa chọn. `looksForHair` đi chiều ngược lại.
- Áo dài nữ: búi thấp đứng đầu, rồi thẳng mượt, uốn ôm mặt, nửa đầu cài nơ, sóng Build, hush cut dài; áo dài nam: side part 7/3, mái dấu phẩy, layer rủ, leaf cut. Không bày bob, lob, hime, wolf cut, đuôi ngựa, hai bím hay xoăn lọn nhỏ. Đang đội mũ thì bỏ những kiểu bị mũ đè. Đi viếng thì không hiện dải này; đi lễ chùa, đi phỏng vấn chỉ còn kiểu gọn.
- App không chấm khuôn mặt và không nói kiểu nào “hợp mặt” ai. Dưới trang luôn có câu nhắc hình là hình dựng, thợ sẽ chỉnh theo tóc thật.
- Dấu trang ghi mã kiểu vào sổ trong ngày (`ttl-clothing-day-v1`, trường `hairs`), chỉ ở trên máy.

### Vì sao chọn những kiểu này

Lần đầu tóc dựng dày như tóc giả và tên kiểu không khớp dáng. Lần này chọn lại theo những kiểu đang được cắt nhiều, rồi mới dựng hình theo đúng chỗ rẽ ngôi, tầng cắt và độ dài của từng kiểu. Nguồn đối chiếu ngày 01/01/2027:

- creatrip.com/en/news/13126, kiểu tóc nữ ở các salon Seoul: hush cut, layer, hime, bob Tassel, uốn Build, uốn ôm (hug), Elizabeth, Bohemian, mái bay và mái thưa.
- creatrip.com/en/news/11583, kiểu tóc nam: leaf cut, shaggy, dandy và dandy mái thưa, dấu phẩy, uốn shadow, uốn garma.
- cyberlink.com, bài về tóc nam Hàn: shadow, guile, leaf, two-block mềm, dấu phẩy, dandy.
- maigoo.com/top/447221 và maigoo.com/top/447222, bảng kiểu tóc nữ và nam được chuộng ở Trung Quốc: bob cắt bằng, lob hất đuôi, xoăn lọn nhỏ, công chúa (hime); layer rủ tách lọn, dựng mái phía trước, uốn phồng.

### Quãng cắt lại và nếp uốn lấy từ đâu

Lời khuyên chung của salon, nói chừng chứ không nói đúng ngày. Đã đối chiếu lúc viết:

- creatrip.com, hai bài trên: uốn Build và Elizabeth giữ bốn tới sáu tháng, Bohemian ba tới năm tháng, uốn cho nam hai tới ba tháng, hime sáu tới tám tuần nên sửa lại.
- healthline.com, bài How Often Should You Cut Your Hair: tóc càng ngắn càng cần cắt lại sớm.
- kevinmurphy.com.au, bài về làm mới tóc theo mùa: bob sáu tới tám tuần, layer tám tới mười hai tuần, tóc tém bốn tới sáu tuần, mái dài ba tới năm tuần.
- purewow.com, bài How Often Should You Get a Haircut: wolf cut và layer tám tới mười hai tuần.
- us.davines.com, bài How Long Does a Perm Last: nếp uốn giữ ba tới sáu tháng.
- mindbodygreen.com và yahoo.com, lời các thợ cắt tóc: mái bằng và tóc cắt sát chừng hai tuần nên tỉa lại.

## Đưa thợ xem, thẻ outfit

- Vẽ trên máy bằng canvas (`drawBarberCard`, `drawLookCard` trong `lib/clothing-card.ts`), 1080 × 1350. Ba tấm thẻ (cầm máy, đưa thợ, outfit) dùng chung trang `components/clothing-card-page.tsx`: mở trang là vẽ, đổi màu thì tấm cũ đứng yên tới khi tấm mới xong, bảng gửi của máy chỉ mở khi người dùng bấm.
- Thẻ outfit có tên bộ, người mẫu ba góc, từng món có tên và các màu làm nên bộ. Bộ chưa có người mẫu, hoặc đã bỏ bớt phụ kiện đang có trên hình, thì thẻ dùng hình ghép phẳng để không vẽ sai món.
- Phối đồ có dòng “Làm thẻ từ bộ này” khi bản đang phối đã đủ áo, phần dưới và giày. Đồ tự chụp lên thẻ bằng đúng ảnh đã tách nền trên máy.

## Câu lệnh cho AI

- `lib/clothing-prompt.mjs` ghép dáng, đồ, tóc và nền thành một đoạn chữ tiếng Việt. App không gọi công cụ nào, không gửi ảnh hay dữ liệu; người dùng tự chép và tự dán.
- Người trong câu luôn là “một người mẫu nữ/nam trưởng thành”, không gọi tên nhóm nhạc hay người thật, luôn kết bằng “không chữ, không logo”. Thẻ ảnh treo túi không đưa vào câu vì dễ sinh ra gương mặt của ai đó.
- Nền trơn lấy theo màu trang của bộ; áo dài có thêm hiên nhà ngày Tết; dáng soi gương thì đổi sang căn phòng.

## Rút một thẻ

- `lib/clothing-draw.mjs`: bốc một bộ có người mẫu của đúng bên đang xem, rồi chọn một dáng và một kiểu tóc trong những gợi ý của chính bộ đó. Bộ lệch hẳn với trời của ngày đang xem thì không ra; áo dài chỉ ra trong mùa Tết; mười hai bộ vừa ra thì tạm nghỉ.
- Không đếm lượt, không điểm, không chuỗi ngày. Ba thẻ lật bằng cách co ngang rồi mở ra; người chọn bớt chuyển động thì thẻ nằm yên. Mở một thẻ ra xem rồi lùi về thì vẫn là ba thẻ đó.

## Lùi về đúng chỗ

Trang của bộ, kiểu tóc và dáng chụp mở chồng lên nhau được (bộ → tóc → bộ khác). `Under` trong `components/clothing-workspace.tsx` giữ bộ, gu, dáng, kiểu tóc và chỗ đang đọc của từng lớp, nên lùi mấy lần vẫn về đúng trang trước. Phụ kiện vừa chọn thêm trên trang của bộ cũng còn nguyên.

## Khi thêm kiểu tóc mới

Thêm một mục vào `CLOTHING_HAIR`, ba tệp hình, một dòng trong `RULES`. `tests/clothing-hair.test.mjs` kiểm độ dài câu, cỡ tệp, mỗi bộ còn ít nhất ba kiểu, mỗi kiểu có ít nhất bốn bộ để mặc cùng. Cơ thể và khung xương mặt mẫu là dữ liệu MakeHuman, CC0 1.0 (`public/licenses/clothing-figures.txt`).

Người mẫu của 88 bộ (`mac-thu`) và của 20 dáng chụp (`dang`) dùng cùng gương mặt mờ và cùng bộ tóc này. Kính đặt tựa trên sống mũi. Mỗi bộ mang kiểu tóc đứng đầu gợi ý của chính bộ đó (hàm `hairFor`), riêng hai bộ áo dài đội nón lá thì để tóc thẳng mượt. Đổi luật gợi ý thì hình người mẫu không tự đổi theo, cần dựng lại bằng xưởng người mẫu.

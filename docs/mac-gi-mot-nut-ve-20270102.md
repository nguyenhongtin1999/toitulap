# Một nút trở về, về đúng chỗ đang đọc (02/01/2027)

Người dùng yêu cầu: “Kiểm tra các thao tác mở chuyển trang và về lại trang, thao tác cuộn đến/về lại trang xem có bị lỗi gì không và có giữ về lại đúng nơi trang trước đó hay không. Kiểm tra các nút ‘Trở về’ có trong trang để loại bỏ chúng và sử dụng một nút ‘trở về’ duy nhất là ở trên thanh tiêu đề trên cùng.”

## Lỗi tìm thấy

Đi thử 154 lối mở trang ở bên nữ, từ mọi mục và mọi trang con:

1. **71 trang con có hai nút trở về làm hai việc khác nhau.** Nút trong trang về trang trước, nút trên thanh tiêu đề nhảy thẳng về trang chính. 9 trang chỉ có nút trong trang.
2. **21 lần về sai trang.** Mỗi lúc trang chỉ nhớ một bộ, một gu, một bài. Mở tiếp trang thứ ba là quên trang thứ nhất.
3. **23 lần về đúng trang nhưng sai chỗ cuộn, 14 lần hàng ngang về đầu.** Trang cũ bị gỡ đi rồi dựng lại từ đầu.
4. Vuốt từ mép trái ở trang con thì văng khỏi Mặc gì. Sang Giặt đồ, Soạn đồ rồi về thì lệch khoảng 66 px.
5. Mở kết quả tìm rồi trở về thì mất từ khoá.

## Cách làm mới

- **Một đường đi** (`lib/clothing-trail.ts`). Mỗi trang mở ra là một bậc có lựa chọn riêng của nó, nằm đè lên trang trước. Trở về là gỡ bậc trên cùng. Mọi lối đi trong `clothing-workspace.tsx` đều qua `open()`, `amend()`, `back()`, `dock()`.
- **Trang bên dưới còn nguyên trong cây** (`components/clothing-trail.tsx`), chỉ khuất mắt (`.cl-page[data-under]`), không vẽ lại và không bấm được. Sáu trang gần nhất nằm sẵn, xa hơn thì dựng lại theo bậc đã nhớ.
- **Chỗ đứng**: lúc rời trang ghi chỗ cuộn, các hàng ngang và vị trí của nút vừa bấm. Lúc về, nếu phía trên vừa thêm hay bớt thì trang tự bù để nút đó nằm đúng chỗ cũ. `holdScroll` giữ thêm vài nhịp cho đà cuộn trên iPhone, người dùng chạm vào là thôi.
- **Nút trên thanh tiêu đề** nhận việc qua `onBackChange`. Vuốt mép trái, nút lùi của Android và phím Esc làm đúng một việc đó.
- **Thanh dưới**: mục đã mở thì về chỗ đang xem dở, bấm lần nữa thì lên đầu trang. Khám phá là gốc.

## Khi thêm trang mới

- Không đặt nút trở về, nút đóng trang hay “Về …” trong trang. Nút đóng của bảng nhỏ (`LifeDialog`) thì vẫn có.
- Trang làm theo từng bước dùng `useBackStep(on, back)`: nút trên thanh tiêu đề lùi một bước, hết bước mới rời trang. Cần nhớ chỗ cuộn của từng bước thì thêm `useStepPlace(depth)`.
- Trang có bảng riêng mở qua portal dùng `usePageCovered()` để cất bảng khi trang bị che.
- Nút dẫn sang một nội dung khác cùng loại (“Gu tiếp theo”, “Công thức kế tiếp”, “Xem cả N bài”) mở trang mới. Nút chỉ đổi cách xem (“Dáng khác”, “Kiểu khác”, “Tháng trước”) sửa ngay trang đang xem bằng `amend()`.

## Khoá

`tests/clothing-trail.test.mjs` (đường đi), `tests/clothing-back.test.mjs` (không còn nút trong trang, thanh tiêu đề, trang bị che, và một chuyến đi thật qua cả trang). Trong những bài thử cả trang, `tests/clothing-trail-fixture.ts` dựng nút của thanh tiêu đề.

Trình duyệt dùng để đi thử là Chromium cỡ iPhone, 320, 360, 375 và 414 px. Chưa thử được trên Safari thật.

## Tốc độ

Đo trên máy giả lập chậm gấp bốn lần, từ lúc bấm tới lúc thấy trang: mở một bộ từ trang chính 302 ms (bản trước 268 ms), trở về trang chính 263 ms (bản trước 621 ms). Chỗ cuộn được đặt lại trong `queueMicrotask`, sau khi thanh tiêu đề thêm bớt nút trở về, nên máy chỉ dàn trang một lần. Đo trong `useLayoutEffect` thì phải dàn hai lần và chậm thêm khoảng hai phần ba.

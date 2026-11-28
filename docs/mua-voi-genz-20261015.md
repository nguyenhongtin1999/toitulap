# Mua vội — thiết kế GenZ

Ngày cập nhật: 15/10/2026. Tiếp nối bản v233 của Tôi Tự Lập.

## Thiết kế và hành vi

- Lối vào `pausebuy` là trang “Đừng mua vội”, tên ngắn “Mua vội”. Trang có bố cục riêng, tiếp tục dùng thông tin món định mua đã lưu chung với Ví.
- Bìa xanh nhạt “Thích rồi. Nghĩ chút.”, túi mua sắm lilac, ví lime và móc tạm dừng 3D. Bảng màu cobalt/vàng/pastel, nền giấy và viền sticker đồng bộ với các trang vừa cập nhật.
- Phần nhập tên, giá món và mức chi một ngày/một bữa được phân rõ. Mức chi có thể để trống; không có số trung bình hay giá mẫu tự điền.
- Hai thẻ kết quả dùng phép tính `purchaseComparison` hiện có. Phân biệt chưa nhập, giá 0 đồng và mẫu số 0. Tỷ lệ dương dưới 0,1 hiển thị `<0,1`, tránh làm tròn thành số 0. Trang không đưa ra kết luận mua dựa vào tỷ lệ.
- “Lưu vào danh sách Để sau” chỉ thêm một món chưa mua với ưu tiên later, giữ giá đã nhập và kiểm tra tên trùng như luồng cũ. Có thông báo ngay trong trang khi lưu thành công. Nội dung này không làm đổi số dư hay các khoản thu/chi.
- Khi lưu thông tin so sánh lỗi, phần đang gõ được giữ, có nhãn chưa lưu và nút thử lại. Khi bản trong Ví đã đổi, người dùng xem bản đang lưu và chọn rõ phần muốn giữ. Các bản nhập tạm được đặt theo key tài khoản khi mở trang.
- Cụm “Trước khi chốt” có ba câu hỏi ngắn, mở theo nhu cầu; không tạo điểm, dấu hoàn thành hoặc kết luận tài chính.
- Món từ dữ liệu phiên bản cũ chỉ được lấy vào khi người dùng chọn và tên món hiện tại còn trống.

## Kiểm tra

- TypeScript và kiểm tra diff: đạt.
- 60 bài kiểm tra hiện có: wallet-os, everyday, day-activity và app-navigation — đạt.
- 56 trạng thái render, 17 thao tác thành phần và 12 trường hợp số học: trống, thiếu giá, thiếu một/hai mức chi, giá 0, mẫu số 0, số lẻ, tỷ lệ rất nhỏ, giá lớn, tên dài và ký tự HTML. Kiểm tra lưu Để sau, tên trùng, món đã xóa, lỗi lưu, thử lại, bản so sánh đổi và nhập dữ liệu cũ.
- Render không tự lưu hoặc thông báo; phép lưu món giữ trạng thái chưa mua; cập nhật compare giữ nguyên balance, lines, bill, outing, fund và end. Các đường dẫn ảnh đều có tệp, không có nút lồng nhau.
- 60 cặp màu chữ/nền Sáng/Tối: tỷ lệ thấp nhất 5,70:1. CSS chỉ áp dụng trong trang Mua vội và hỗ trợ giảm chuyển động.
- Chưa kiểm tra bố cục bằng trình duyệt thực hoặc Safari/iPhone vì môi trường hiện không có control-browser. Kiểm tra render/thành phần không thay thế kiểm tra trên thiết bị.

## Minh hoạ

Tạo mới bằng công cụ tạo ảnh tích hợp; ảnh Soạn đồ là tham chiếu chất liệu. Tệp production: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/pause-buy-art/shopping-pause-v1.png`, RGBA 1254 × 1254, alpha 0–255, 1.638.386 byte. Minh hoạ trang trí không biểu thị một lần mua, thanh toán hoặc số tiền tiết kiệm thực.

Prompt cuối cùng:

```
Use case: stylized-concept. Asset type: production transparent 3D illustration for the Vietnamese Gen Z mini app 'Đừng mua vội', a calm purchase comparison tool within Tôi Tự Lập. Input image 1 is a style reference only, not an edit target: match the tactile soft 3D materials, ivory die-cut sticker border, soft upper-left studio light and cobalt/lilac/lemon/lime/peach palette. Primary request: a polished compact still life about pausing before buying. A dominant pale lilac paper shopping bag with thick cobalt blue rope handles; a small pale lime folded wallet with a cobalt snap lies in front; one blank warm cream paper price tag tied to the bag, and a round lemon yellow pause charm showing only two simple raised cobalt vertical pause bars. The wallet is closed. Composition: grouped square three-quarter view, shopping bag occupies about 65% of the silhouette; every prop belongs to the single cluster, all handles and the charm fully visible, compact clean silhouette and narrow transparent padding; readable at 150 pixels. Materials: smooth matte paper bag, soft tactile wallet, ceramic-like rounded pause charm, subtle silver eyelet on the blank tag. Genuine transparent background. Give the entire group one clean continuous opaque warm ivory die-cut edge and subtle contained shadows. Constraints: no floor, no scene, no scenery, no phone or screen, no letters, no text, no prices, no currency, no numbers, no sale symbol or percent, no timer, no logos, no check marks, no sparkles, no watermark. The asset is decorative and must not imply a real purchase, payment or saving.
```


# Soạn lời — thiết kế GenZ

Ngày cập nhật: 15/10/2026. Phát triển từ bản v232 của Tôi Tự Lập.

## Thiết kế và hành vi

- Bìa peach “Lời của bạn. Rõ ý hơn.”, cụm hội thoại, phong bì và bút 3D. Bảng màu cobalt/lilac/vàng/lime, viền sticker và nền giấy đồng bộ với các trang vừa cập nhật.
- Ba thẻ mở nhanh Nhắc nhẹ, Báo chậm, Nhờ hỗ trợ. Mỗi thẻ chỉ mở mẫu để xem, sau đó người dùng chọn dùng mẫu.
- Mẫu xem trước có tiêu đề, nguồn thật và khung riêng. Thêm vào cuối giữ nguyên từng ký tự của bản cũ; thay bản đang viết cần xác nhận riêng; hoàn tác tiếp tục dùng cơ chế kiểm tra bản lưu hiện tại.
- Trình soạn dạng giấy có dòng nhẹ, chữ nhập 16px, nút sao chép cobalt và bộ đếm ký tự thật. Khi lưu lỗi, tiêu đề và chú thích chuyển sang trạng thái chưa lưu, giữ nguyên phần đang gõ và nút thử lưu lại.
- Bộ chọn đủ 9 tình huống có minh hoạ, 3 bước chọn tình huống/thêm ý chính/chọn cách nói. Hai cách nói Mềm và rõ, Thẳng và ngắn giữ nguyên. Chọn tình huống chỉ cập nhật trường tình huống, không thay nội dung bản nháp.
- Giữ các trường dữ liệu, quy tắc bảo vệ bản nháp, giới hạn 3.000 ký tự, lưu theo tài khoản và các lối mở từ Hôm nay/Việc/Trợ lý. Người dùng sao chép và tự chọn nơi gửi.

## Kiểm tra

- TypeScript: đạt.
- 33 bài kiểm tra hiện có: writing-handoff, life-tools, quick-start — đạt.
- 84 trạng thái render và 26 thao tác trong bộ kiểm tra thành phần tạm: 9 tình huống × 2 cách nói, Sáng/Tối; đang mở, xung đột, 3.000 ký tự, mẫu xem trước, xác nhận thay, bản lưu đã đổi, lỗi lưu, hoàn tác. Kiểm tra mở mẫu, xác nhận/huỷ thay, nối chính xác, chặn quá dài/bản cũ, giữ và sao chép phần đang gõ, thử lưu lại. Render không lưu hoặc thông báo ngầm; các đường dẫn ảnh đều tồn tại, không có nút lồng nhau.
- 60 cặp chữ/nền sáng–tối: tỷ lệ thấp nhất 5,70:1. CSS giới hạn trong Soạn lời, hỗ trợ giảm chuyển động.
- Bộ kiểm tra render/thao tác không thay thế kiểm tra bố cục thực tế. Chưa kiểm tra bằng Safari/iPhone hoặc trình duyệt vì môi trường hiện không có control-browser.

## Minh hoạ

Tạo mới bằng công cụ tạo ảnh tích hợp, dùng ảnh Soạn đồ làm tham chiếu chất liệu. Tệp production: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/writing-art/messages-v1.png`, RGBA 1254 × 1254, alpha 0–255, 1.551.986 byte. Minh hoạ chỉ trang trí.

Prompt cuối cùng:

```
Use case: stylized-concept. Asset type: production transparent 3D sticker illustration for the Vietnamese Gen Z mini app 'Soạn lời' (writing personal messages) in the established Tôi Tự Lập app. Input image 1 is a style reference only, not an edit target. Match the tactile, rounded soft 3D materials, clean ivory die-cut edge, upper-left studio light and cobalt/lilac/lemon/lime/peach palette, with the same professional finish. Primary request: a compact coherent conversation and writing still life. A dominant open pale lilac envelope with a blank warm cream note peeking out. Two chunky rounded speech bubbles overlap above and behind the envelope, one cobalt blue and one pale lemon yellow, both completely blank. A cobalt blue pen with a tiny silver tip leans diagonally along the front lower edge; one small peach binder clip on the cream note. Composition: one grouped square three-quarter view, envelope about 55% of the silhouette, speech bubble silhouettes recognizable and with short tails, no scattered props. All objects fully visible, narrow transparent padding, readable at 150 pixels. Lighting/mood: thoughtful, playful and polished; small contained shadows and tactile matte surfaces. Genuine transparent background. One clean continuous opaque warm ivory die-cut border surrounding the group, with a subtle contained shadow. No floor, no room, no scene, no letters, no text, no numbers, no dots in bubbles, no UI, no phone screen, no logos, no watermark, no check marks, no sparkles or edge speckles. Illustration is decorative, not a representation of a sent message.
```


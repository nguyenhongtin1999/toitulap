# Bìa Giặt đồ: kích thước v490 trên bố cục hiện tại

Theo yêu cầu mới, lấy nguyên sáu quy tắc CSS của v490 (d70756f9ea1ba42554e93af5f3d2a74677432a72) cho bìa, lưới minh họa, tiêu đề, mô tả, sticker và khoảng cách tới nhóm công cụ.

Thay đổi chỉ nằm trong CSS bìa. Giữ bố cục thẻ hiện tại, mô hình, công cụ và phần theo dõi từng món thu gọn phía dưới. Không đổi dữ liệu hay hành vi lưu.

Kiểm tra: 5 kiểm thử giao diện/CSS hiện có đạt; TypeScript, kiểm tra nội dung và build Worker đạt. Bản xem trước ở khung 430px: bìa rộng 374px, cao 186px; ảnh máy giặt rộng 112px; tiêu đề 26,4px; sticker 70%; không tràn ngang toàn trang. Chưa kiểm tra trên iPhone/Safari thật.

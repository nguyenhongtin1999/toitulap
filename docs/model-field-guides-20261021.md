# Cẩm nang trong ba mô hình

Triển khai kế hoạch đã duyệt: dùng mô hình để giải thích kiến thức và thao tác đời sống. Thêm thư viện “Chạm để hiểu.” trong khối máy giặt, tủ quần áo và vali. Giữ nguyên các thành phần còn lại của Mặc gì; binding của mô hình chỉ bổ sung đường mở Tủ đồ / Phối đồ hiện có.

## Nội dung

| Nơi mở | Ba bài |
| --- | --- |
| Giặt đồ → khối máy giặt | Chất giặt cho vào đâu?; Giặt, giũ, vắt hay sấy?; Nhiều chất giặt hơn có tốt? |
| Mặc gì → khối tủ quần áo | Áo này treo hay gấp?; Lấy áo mà không bới cả chồng; Một chiếc quần, ba cách mặc |
| Soạn đồ → khối vali, hoặc trang chưa tạo chuyến | Xếp sao để dễ lấy đồ?; Gấp hay cuộn áo thun?; Túi cho đêm đầu chuyển trọ |

Mỗi bài có bốn bước, hình tương ứng, giải thích “Vì sao?”, phạm vi áp dụng và nguồn. Ngăn chất giặt có từng khoang có thể chọn; ví dụ treo/gấp phân biệt áo len dệt kim và áo khoác len dệt thoi; ví dụ lấy sạc và lấy áo cho tách lớp minh hoạ. Bài phối đồ dùng cùng một quần navy và các hình trang phục hiện có.

Điều khiển bước bằng nút, phím mũi tên hoặc vùng chạm có nhãn. Tự chuyển là lựa chọn do người xem bật, mỗi sáu giây, dừng ở bước cuối; thao tác tay dừng tự chuyển. Dừng khi đóng, ẩn trang, reader ra khỏi vùng xem, model bị suspended hoặc hệ thống yêu cầu giảm chuyển động. Mặc gì còn tôn trọng lựa chọn tắt chuyển động sẵn có. Panel dùng LifeDialog hiện có để đóng bằng X, Escape và Trở về / cử chỉ trở về của ứng dụng.

## Trạng thái và dữ liệu

- Việc xem, chuyển bước và tách lớp chỉ thay đổi trạng thái minh hoạ trong reader.
- Không ghi tủ đồ, trạng thái giặt, danh sách soạn đồ, đồng hồ hay Việc. Mô hình phía sau nghỉ khi reader mở.
- “Lưu bài” là dấu trang trên thiết bị, khóa `ttl-model-guide-bookmarks-v1`, chỉ chứa các ID bài hợp lệ; đây không phải tiến độ hoàn thành hay dữ liệu đồng bộ tài khoản. Có lọc bài đã lưu trong từng khối.
- Lỗi lưu không đổi trạng thái hiển thị thành đã lưu. Đọc lại dữ liệu mới nhất trước khi ghi, đồng bộ các instance bằng sự kiện và theo dõi thay đổi từ tab khác.
- Sao chép là thao tác người dùng yêu cầu, gồm nội dung, giải thích từng bước, phạm vi và liên kết nguồn. Nút công cụ liên quan mở luồng đong, phơi, tủ đồ, phối đồ, soạn đồ hoặc thêm món hiện có; không tự lưu kết quả.
- Không có endpoint, thư viện bên ngoài, tài nguyên hình từ xa, thay đổi schema hoặc phụ thuộc mới.

## Phạm vi kiến thức

Sơ đồ máy giặt là ngăn thủ công mẫu; vị trí/ký hiệu phải đối chiếu máy thật. Không suy liều chất giặt từ số món hoặc lượng bọt, không coi MAX là liều chung. Giũ, vắt và làm khô được giải thích riêng.

Ví dụ len không áp dụng một cách treo/gấp cho mọi vật liệu. Trang phục chỉ minh hoạ cách ghép, không suy độ vừa. Vali giải thích nhóm đồ và đường lấy, không đo sức chứa, độ nhăn hay cân nặng. Bài chuyển trọ là nội dung biên soạn để người xem điều chỉnh.

Nguồn đã đối chiếu ngày 21/10/2026: Samsung (ngăn chất giặt, lượng chất giặt, chu trình), Woolmark (cất đồ len) và REI (tổ chức hành lý). URL được lưu trong `content/model-guides.ts`, xuất hiện ngay trong reader.

## Kiểm tra

- 53 kiểm thử liên quan đã qua: reader mới; máy giặt; tủ quần áo; vali SVG / 3D; các trang Mặc gì và Giặt đồ; LifeDialog. Sau tinh chỉnh hình và chú thích, bốn kiểm thử của reader được chạy lại và qua.
- React DOM thật trong Linkedom: 9 bài / 36 bước, chọn khoang, phím cho vùng chạm, tách lớp, giới hạn bước, tự chuyển và hủy, giảm chuyển động, lưu/mở lại/lỗi lưu, sao chép, focus, Escape, system Back và công cụ liên quan.
- Kiểm thử tích hợp: đọc bài không ghi nguồn; mô hình nền dừng vẽ/chạy và tiếp tục khi đóng; hành vi hiện có vẫn qua.
- Kết xuất và xem 32 khung SVG trực tiếp bằng Inkscape; bốn khung phối đồ dùng OutfitCanvas hiện có và được kiểm tra markup. Đây không phải ảnh chụp trang web.
- Kiểm tra phạm vi CSS, bảng màu sáng/tối và tương phản chữ; biên dịch reader cho Safari 17. Bản dựng dự án chạy TypeScript và kiểm định đầu ra trước khi đóng gói.
- Giới hạn: phiên trình duyệt kiểm tra bị chặn bởi chính sách công cụ, nên chưa xác nhận bố cục bằng trình duyệt thật hoặc thao tác trên iPhone. Các kiểm thử DOM không thay thế kiểm tra WebGL, bố cục và cử chỉ trên thiết bị thật. Chưa có thử nghiệm mức tiếp thu kiến thức với người dùng.

## Rà soát tiếp theo

- Đưa các nút bước trước / sau, xem lại, tự chuyển, lưu và sao chép vào footer riêng của LifeDialog. Nội dung cuộn độc lập; bỏ cơ chế sticky trong thân bài. Mỗi lần đổi bài/bước đưa thân bài về đầu để nhìn lại minh hoạ. Đây là hành vi đã kiểm tra trong DOM, chưa được xác nhận bố cục trên iPhone.
- Tăng cỡ chữ hướng dẫn, nhãn bước và tên bài; các nút điều khiển chính có vùng chạm tối thiểu 44px. Vẫn dùng ba cột cho thư viện bài và bốn nút bước.
- Thêm nút tách lớp / đặt lại hình cho các bước lấy áo, lấy sạc có tương tác đó. Nút và vùng chạm trong SVG dùng chung trạng thái; bước gấp gọn và gom túi không hiện nút tách lớp.
- Sửa minh hoạ nhóm áo: nhấc đúng chiếc áo trên cùng, giữ nguyên tổng bốn áo và không để lại bản sao ở vị trí cũ. Đã xem hai ảnh SVG kết xuất trước/sau khi lấy áo.
- Nội dung sao chép giữ cả phần “Vì sao?”. Kết quả sao chép đến chậm không hiện thông báo trong bài khác. Phím mũi tên kèm Alt/Ctrl/Meta vẫn dành cho điều hướng hệ thống.
- Chạy lại 53 kiểm thử liên quan: tất cả qua, gồm các tình huống mới ở trên. TypeScript qua; bước dựng và kiểm định gói tiếp tục dùng quy trình chuẩn của dự án.
- Thay đổi giới hạn ở reader dùng chung, một cảnh minh hoạ, kiểm thử và tài liệu này. Không sửa nội dung chín bài hoặc các phần khác của Mặc gì, Giặt đồ và Soạn đồ.

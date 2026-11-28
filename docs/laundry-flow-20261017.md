# Giặt đồ — nối công cụ và hoàn thiện Trở về

Ngày 17/10/2026. Phát triển từ v300; giữ bìa, sáu minh hoạ, bố cục Aurora/Glass và header của ứng dụng.

## Hành vi

- Kết quả mẻ giặt có lối mở xử lý vết bẩn và chọn cách phơi/sấy. Việc chọn công cụ là thao tác người dùng, không tự xác nhận đã giặt hoặc xử lý xong.
- Mỗi tình huống vết bẩn có một bước tiếp theo phù hợp. Với nhánh phơi, nút ghi rõ chỉ dùng khi vết đã hết; đích đến nhắc lại chưa sấy/ủi nếu còn thấy vết.

| Tình huống | Công cụ tiếp theo |
| --- | --- |
| Dầu, cà phê, máu mới, bùn, sốt, cổ/tay áo | Cách phơi khi vết đã hết |
| Mùi ẩm, vệt cặn | Kiểm tra máy giặt |
| Mực, lem màu, đốm mốc | Chuẩn bị lời dặn tiệm giặt |
| Áo len co/giãn hoặc trường hợp chưa nhận ra | Đọc lại nhãn |

- Từ gửi tiệm có thể mở nhãn chăm sóc rồi trở lại; số món, giá và lời dặn vẫn ở trong bản nháp.
- Có nút Trở lại phần đang xem ở công cụ được mở tiếp. Ghi nhớ đúng thẻ vết bẩn, tìm kiếm/bộ lọc và vị trí cuộn; không dựng lại biểu mẫu từ đầu khi trở về.
- Vuốt Back trong hai công cụ bốn bước sẽ lùi câu hỏi. Từ kết quả sẽ trở lại câu hỏi cuối; ở bước đầu sẽ về công cụ nguồn hoặc đóng nếu được mở trực tiếp. Nút X đóng toàn bộ công cụ, không bắt bấm nhiều lần. Escape giữ hành vi đóng hiện có.
- LifeDialog thêm onBack tuỳ chọn dành cho trường hợp có tiến trình nội bộ. Không truyền onBack thì vẫn đóng như trước; vẫn chặn Back trong trạng thái closing. Không đổi thiết kế header dùng chung.
- Giao nhận có năm điều cần chốt trong phần thu gọn, để vùng nhập lời dặn nằm gần hơn. Không bớt nội dung kiểm tra hoặc tự ghi nhận đã giao/nhận.

## Hẹn giờ

- Mốc đã Áp dụng được lưu riêng với số giây còn lại trong kho trạng thái công cụ hiện có trên thiết bị. Ví dụ chọn 90 phút, hết giờ rồi Bật lại sẽ là 90 phút.
- Dữ liệu cũ thiếu mốc dùng mặc định 35 phút. Giá trị sai, chuỗi, số thập phân hoặc ngoài 1–240 phút không được nhận làm mốc.
- Tạm dừng rồi tiếp tục giữ số giây còn lại; không thay bằng cả chu trình. Hai lối bắt đầu (nút hẹn giờ và thao tác nhanh) dùng cùng mốc khi cần bật lại.
- Khôi phục dữ liệu không tự bắt đầu bộ đếm. Không thay đổi giới hạn không kết nối máy hoặc không bảo đảm báo khi tab đóng.

## Kiểm tra

- Logic và hành vi thực của app/page.tsx được chạy với đồng hồ/setter giả: áp dụng, khôi phục, bật lại và tiếp tục phần thời gian còn lại.
- SSR/controller kiểm tra 194 lần dựng và 109 thao tác của Laundry: chuỗi mẻ → phơi → mẻ; vết mực → tiệm → nhãn → tiệm → đúng vết mực; bước lùi, X đóng, chống thêm trùng nguồn khi bấm lặp, bản nháp được giữ và gán lại scrollTop.
- Chạy LifeDialog thật với mock portal/hook để xác minh Back nội bộ khác X, callback mới nhất, mặc định cũ và chặn lúc closing. Không thay bằng kiểm tra chuỗi nguồn cho hành vi này.
- Hồi quy điều hướng, gesture, Sức khoẻ và Cần mua. CSS chỉ thuộc Laundry, biên dịch Safari 16; sáu ảnh vẫn đúng định dạng/kích thước/dung lượng.
- TypeScript noEmit và build trước khi xuất bản. Không có control-browser nên chưa kiểm tra vị trí cuộn, focus, bàn phím và tương tác Safari thực tế trên điện thoại. Kiểm tra scroll trong test dùng phần tử giả, không chứng minh layout trình duyệt.

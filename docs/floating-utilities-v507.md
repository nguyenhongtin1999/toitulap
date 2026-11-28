# Bỏ thanh ngang che nội dung ở hàng tiện ích

## Phạm vi

Sửa bố cục Nhà ở, Tâm trạng và Đi lại theo ba ảnh người dùng gửi. Giữ ba nút tiện ích ở bên phải, dock điều hướng và toàn bộ hành vi hiện có.

## Nguyên nhân và thay đổi

Cả ba vùng `.mini-app-scroll` chỉ cao `calc(100% - 150px)`, kết thúc sớm tại hàng nút tiện ích. Phần còn lại lộ nền toàn ứng dụng, tạo một thanh ngang rộng che ngang nội dung. Đi lại còn có lớp nền gradient phủ toàn chiều ngang footer.

- Cho vùng cuộn cao 100% để nội dung tiếp tục phía sau các nút nổi.
- Thêm đệm cuộn cuối trang 170px cộng safe-area để các mục cuối có thể cuộn lên khỏi dock và hàng tiện ích.
- Bỏ gradient footer Đi lại ở cả lớp OS và lớp Gen Z.
- Giới hạn vùng chứa tiện ích Nhà ở/Tâm trạng theo chiều rộng thực của nhóm nút, đặt bên phải và không nhận pointer ở phần trống. Chỉ các nút và dock nhận tương tác.
- Không sửa dữ liệu, tác vụ, panel, nội dung trang hoặc kích thước/màu/vị trí các nút.

## Kiểm tra

- 7 kiểm tra sẵn có của `house-genz.test.mjs` và `app-viewport.test.mjs`: đạt.
- Bốn CSS thay đổi biên dịch qua Lightning CSS với đích Safari 17: đạt.
- Trình duyệt khung điện thoại 410px: vùng cuộn và màn hình đều cao 888px; scrollWidth và clientWidth đều 410px ở cả ba trang.
- Tại phần trống bên trái hàng tiện ích, hit-test trả về nội dung trong vùng cuộn; kiểm tra lại trong cả giao diện sáng và tối đều đạt.
- Nhấp đủ 9 nút tìm kiếm, trung tâm điều khiển và chuyển mini app trên ba trang: mở đúng panel. Dock Nhà ở chuyển sang Decor và trở về Góc sống đúng.
- Cuộn từ phần trống đến cuối trang: đạt. Mục cuối nằm phía trên hàng tiện ích:

| Trang | Mép dưới mục cuối | Mép trên hàng tiện ích |
| --- | ---: | ---: |
| Tâm trạng | 709,59px | 771,50px |
| Nhà ở | 709,52px | 773,00px |
| Đi lại | 626,58px | 771,61px |

Ảnh kiểm chứng: `floating-utilities-v507-mood.jpg`, `floating-utilities-v507-house.jpg`, `floating-utilities-v507-transport.jpg`.

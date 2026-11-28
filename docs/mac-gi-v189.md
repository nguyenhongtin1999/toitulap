# Mặc gì — v189

V188 bị người dùng bác bỏ. Bản làm lại tập trung vào chọn bộ phù hợp với buổi sắp tới, tủ gồm món người dùng thực sự ghi và hình ảnh mặc minh hoạ. Không thay đổi onboarding.

## Giao diện

- Bỏ phần Đồ quen / Gu mới, mood và các mảng trang trí tạp chí ở màn chính.
- Đặt hoàn cảnh trước, ảnh trang phục bên dưới. Hai lối Gợi ý phối / Từ đồ của tôi.
- Người đã thêm món riêng được mở lối Từ đồ của tôi mặc định; có thể chuyển lại.
- Ảnh mặc và ảnh các món giữ hai vai trò khác nhau; ảnh mặc là minh hoạ, không phải thử đồ trên cơ thể.
- Bộ đang phối, thời tiết, tủ đồ và mẹo theo hoàn cảnh nằm sau phần chọn bộ, giảm thiết lập trước khi xem.
- Giữ Sáng/Tối và chrome chung; dock Gợi ý / Phối đồ / Tủ đồ / Đã lưu, chỉ hai nút tiện ích nổi.

## Tính năng và dữ liệu

- Thêm và sửa món riêng bằng tên, nhóm đồ, màu gần đúng, trạng thái và ảnh không bắt buộc.
- Tủ nhanh giữ tối đa 16 món riêng thường mặc. Các món đã đánh dấu từ danh mục v188 vẫn được giữ ở khu mở rộng.
- Ảnh xử lý thành thumbnail trên thiết bị, không tự xoá nền. JPG/PNG/WebP được nhận; HEIC thử giải mã theo khả năng trình duyệt, báo lỗi rõ nếu không đọc được.
- Gợi ý từ tủ chỉ dùng món đã đánh dấu sẵn sàng; xử lý váy liền và chân váy đúng cách, không chèn món không được khai báo.
- Món được bản phối đang mở hoặc đã lưu tham chiếu không thể bị bỏ hay đổi nhóm âm thầm.
- Tên riêng, ảnh và bản phối dùng nhóm clothing hiện có. Lưu local theo owner; bật đồng bộ là lựa chọn riêng. Khi đã bật, nút lưu ảnh và mô tả nêu rõ ảnh sẽ được gửi vào tài khoản.
- Schema giữ version 1 và thêm trường optional. Bản v188, ID look, mục ghim và bản phối cũ vẫn hợp lệ.
- Thời tiết dùng loader Open-Meteo chung của app, chọn một trong sáu thành phố hiện được hỗ trợ. Không tự lấy GPS.
- Bản cũ, sai thành phố, khác ngày và lỗi kết nối không được dùng như số liệu hiện tại. Kiểm tra lại độ mới ngay lúc bấm áp dụng.
- Ngày mặc vẫn là dự định trong Mặc gì, không tự tạo sự kiện hoặc thông báo.

## Kiểm tra và giới hạn

TypeScript, các kiểm tra Mặc gì, dữ liệu riêng, backward compatibility, bản sao, account consent / owner isolation và thời tiết đã chạy. Toàn dự án đạt 842/843; một kiểm tra Checklist cũ vẫn thất bại như bản v187/v188. Không có control-browser trong môi trường Sites: chưa kiểm tra bố cục và thao tác trực tiếp trên Safari/iPhone, không tuyên bố nghiệm thu thị giác trên thiết bị.

Tham khảo workflow từ nguồn sản phẩm chính thức:
- https://whering.co.uk/how-it-works
- https://www.myindyx.com/how-it-works

## Ảnh dự án và prompt

Tạo bằng công cụ ImageGen tích hợp, không dùng CLI fallback. Ảnh mô tả nhân vật hư cấu và được ghi là ảnh minh hoạ trong UI. Bản WebP phục vụ app được chuyển kích thước giữ nguyên tỷ lệ xuống cạnh ngang 720px, quality 83.

### clean

Tệp: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/clothing-assets/clean-wear-v189.webp`

Prompt:

> Use case: photorealistic-natural. Asset type: vertical full-body outfit reference photo for a Vietnamese everyday clothing app, never a UI mockup. A Vietnamese young adult man, 24 years old, walking naturally on a quiet tree-lined university sidewalk in southern Vietnam. Off-white short-sleeve cotton crew-neck t-shirt, charcoal straight loose trousers, simple white sneakers, compact black crossbody bag. No outer layer. Photography: natural street-style editorial photography, credible everyday proportions, candid expression, realistic textured skin and cotton fabric, soft shaded daylight in a tropical city, subtle neutral color grading. Composition: one adult person centered, complete head to both shoes visible with comfortable margins, 4:5 portrait composition, enough space for the actual outfit, eye-level 50mm photography. Subject is a fictional model, not a real named person. Avoid luxury runway fashion, winter clothing, logos, text, watermarks, collages, stickers, strange hands, oversaturated colors, glamour beauty retouching and artificial plastic skin. Only a single photographic image, not a layout.

### office

Tệp: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/clothing-assets/office-wear-v189.webp`

Prompt:

> Use case: photorealistic-natural. Asset type: vertical full-body outfit reference photo for a Vietnamese everyday clothing app, never a UI mockup. A Vietnamese young adult woman, 25 years old, standing naturally near the shaded entrance of a modest contemporary office in Vietnam. Light blue button-up shirt with sleeves loosely rolled, navy straight-leg trousers, black loafers, medium black tote bag. No jacket, no glasses, no flashy jewelry. Photography: natural street-style editorial photography, credible everyday proportions, candid expression, realistic textured skin and cotton fabric, soft shaded daylight in a tropical city, subtle neutral color grading. Composition: one adult person centered, complete head to both shoes visible with comfortable margins, 4:5 portrait composition, enough space for the actual outfit, eye-level 50mm photography. Subject is a fictional model, not a real named person. Avoid luxury runway fashion, winter clothing, logos, text, watermarks, collages, stickers, strange hands, oversaturated colors, glamour beauty retouching and artificial plastic skin. Only a single photographic image, not a layout.

### denim

Tệp: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/clothing-assets/denim-wear-v189.webp`

Prompt:

> Use case: photorealistic-natural. Asset type: vertical full-body outfit reference photo for a Vietnamese everyday clothing app, never a UI mockup. A Vietnamese young adult man, 23 years old, outside a small Vietnamese neighborhood cafe. Open short-sleeve indigo denim shirt over plain white t-shirt, cream straight loose trousers, black sneakers, plain cream canvas tote. Relaxed walking pose, warm muted cafe background. Photography: natural street-style editorial photography, credible everyday proportions, candid expression, realistic textured skin and cotton fabric, soft shaded daylight in a tropical city, subtle neutral color grading. Composition: one adult person centered, complete head to both shoes visible with comfortable margins, 4:5 portrait composition, enough space for the actual outfit, eye-level 50mm photography. Subject is a fictional model, not a real named person. Avoid luxury runway fashion, winter clothing, logos, text, watermarks, collages, stickers, strange hands, oversaturated colors, glamour beauty retouching and artificial plastic skin. Only a single photographic image, not a layout.

### soft

Tệp: `/workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/clothing-assets/soft-wear-v189.webp`

Prompt:

> Use case: photorealistic-natural. Asset type: vertical full-body outfit reference photo for a Vietnamese everyday clothing app, never a UI mockup. A Vietnamese young adult woman, 24 years old, casually walking on a leafy pedestrian lane near a Vietnamese cafe. Light blue short-sleeve cotton midi dress, white low-top sneakers, cream canvas tote. Comfortable ordinary clothing, easy relaxed natural pose. Photography: natural street-style editorial photography, credible everyday proportions, candid expression, realistic textured skin and cotton fabric, soft shaded daylight in a tropical city, subtle neutral color grading. Composition: one adult person centered, complete head to both shoes visible with comfortable margins, 4:5 portrait composition, enough space for the actual outfit, eye-level 50mm photography. Subject is a fictional model, not a real named person. Avoid luxury runway fashion, winter clothing, logos, text, watermarks, collages, stickers, strange hands, oversaturated colors, glamour beauty retouching and artificial plastic skin. Only a single photographic image, not a layout.

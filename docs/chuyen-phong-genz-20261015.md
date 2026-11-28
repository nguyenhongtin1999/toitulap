# Chuyển phòng — thiết kế GenZ, 15/10/2026

Nâng cấp từ v238. Giữ ba phần So sánh phòng, Chuẩn bị chuyển và Bàn giao, đồng bộ hệ minh hoạ 3D, giấy màu và thẻ pastel của các trang vừa hoàn thiện.

## Thiết kế

- Bìa xanh pastel “Chỗ mới. Nhịp mới.” với thùng đồ, chăn xanh, cây và chìa khoá 3D. Hai ô nhìn nhanh lấy số phòng đã ghi, phòng đang dùng để lập kế hoạch và ngày dự kiến từ dữ liệu hiện tại; không tạo điểm hoặc xếp hạng phòng.
- Ba thẻ điều hướng có minh hoạ và số thứ tự. Người dùng mở bất kỳ phần nào, không phải hoàn tất theo thứ tự. Hai phần Chuẩn bị chuyển và Bàn giao có bìa chương gọn riêng.
- Màn chưa có phòng có thẻ minh hoạ, lời gợi ý và các loại thông tin có thể ghi. Bảng so sánh có hướng dẫn cuộn ngang, cột tiêu chí giữ lại khi cuộn, nhãn phù hợp/chưa phù hợp/chưa kiểm tra tách rõ. Ô chưa biết, tiền cọc và tổng chi tháng giữ ý nghĩa hiện tại.
- Ngày chuyển, phần chi phí và đồ cần bổ sung được chia rõ bằng tiêu đề, minh hoạ và nền giấy. Tổng tiền đã biết nằm trong thẻ vàng; khoản cọc chờ nhận tiếp tục được tách ra và không trừ khỏi số cần chuẩn bị. Các khoản có dấu màu phân loại nhưng giữ nguyên nội dung và thao tác sửa/xoá.
- Ba lối nối Soạn đồ, Soạn lời và Bàn giao có minh hoạ riêng. Hai phần xuất văn bản dùng thẻ giấy, vẫn mở bản xem trước để sao chép/tải bằng luồng hiện tại.
- Checklist bàn giao có vùng chạm 44px, nhãn riêng của người dùng và trạng thái chọn rõ. Năm hộp thoại sửa/xoá/xem trước cùng hộp chọn món cần mua nhận class thiết kế riêng; cơ chế focus, đóng và xác nhận giữ nguyên.
- Sáng/tối, focus bàn phím, hai cơ chế giảm chuyển động và bố cục nhỏ qua container query. Trạng thái lưu, đồng bộ và xung đột vẫn ở vị trí cũ, không bị ẩn sau bìa.

## Giới hạn thay đổi

Thêm thuộc tính className tuỳ chọn vào EverydayShell. Mặc định không đổi class đầu ra; các công cụ khác không nhận thiết kế Chuyển phòng. Chỉ ẩn tiêu đề lặp của shell khi phần nội dung đã mở và có tiêu đề bìa thay thế; khi đang tải hoặc có xung đột, tiêu đề và thông báo cũ vẫn hiện.

Đối chiếu nguyên văn với commit v238: khối state, effect mở phòng từ liên kết, phép tính, lưu và xoá giữ nguyên; 54 biểu thức callback JSX, toàn bộ props AmountInput, Metric và TextExport giữ nguyên. Các tệp moving.ts, moving-math.mjs, moving-records.mjs, life-workspace.tsx, life-dialog.tsx, shopping-handoff.tsx và app/page.tsx không đổi.

Không đổi schema, giới hạn, đồng ý đồng bộ, dữ liệu hoặc nội dung tài chính. Các bước xem trước/chọn khoản đưa sang Ví, chọn món sang Cần mua, chọn mục sang Việc và bản nháp báo chuyển vẫn do người dùng quyết định. Dấu tích bàn giao vẫn là ghi nhận riêng, không xác nhận thay người còn lại.

## Kiểm tra

- TypeScript và 55 bài kiểm tra hiện có về dữ liệu chuyển phòng, số tiền, cọc chờ nhận, handoff sang Ví, consent/backup, soạn lời, điều hướng và bản xuất đã qua.
- 33 trạng thái render ngữ nghĩa với context dữ liệu mẫu: ba phần ở hai giao diện với 0/1/6 phòng, trạng thái đang tải/xung đột, bảy minh hoạ và bốn biến thể shell dùng chung. Mẫu đầy có 30 mục bàn giao, các khoản chưa biết, khoản đã chi và cọc chưa nhận. Render không tự ghi dữ liệu hay điều hướng; không có button lồng button. Chín callback của điều hướng mới trả đúng ba đích.
- Đối chiếu 54 callback hiện tại, props phép tính/biểu mẫu/xuất văn bản và nguồn lưu trữ. Context mẫu chỉ dùng kiểm tra trình bày; không thay thế kiểm tra provider, đồng bộ hoặc tương tác thật.
- 68 cặp màu chữ/nền đạt tối thiểu 5,70:1. CSS chỉ áp dụng trong class của Chuyển phòng và hộp thoại tương ứng; có hai cơ chế giảm chuyển động, không có chuyển động lặp vô hạn.
- Full build và kiểm tra toàn vẹn gói triển khai được thực hiện trước khi lưu phiên bản.
- Không có công cụ trình duyệt được hỗ trợ trong phiên này: chưa kiểm tra bố cục, cuộn ngang, bàn phím, focus hộp thoại hoặc cử chỉ trực tiếp trên Safari/iPhone. Không dùng render ngữ nghĩa để thay cho kiểm tra hiển thị thật.

## Minh hoạ

Góc đồ chuyển phòng được tạo bằng imagegen tích hợp, nền trong suốt. Ảnh Ghi nhanh chỉ tham chiếu phong cách và bảng màu; các minh hoạ công cụ là SVG trong mã, không thể hiện xác nhận hoặc dữ liệu thật.

- Tệp: /workspace/scratch/f65f8d0e4ab0/toi-tu-lap/public/moving-art/new-chapter-v1.png
- 1254 × 1254 px, RGBA, alpha 0–255, 1.440.450 byte.
- Prompt cuối:

```text
Use case: stylized-concept. Asset type: one transparent premium 3D cover illustration for the Vietnamese Gen Z life app Tôi Tự Lập, page Chuyển phòng (moving to a new rented room). The attached notebook image is ONLY a style and color reference: warm ivory die-cut outline, matte tactile sculpted 3D material, refined rounded forms, soft studio light, cobalt, lilac and butter yellow. Create an entirely new subject: a compact cohesive moving-day still life with two cardboard moving boxes (a warm cream open box in front with simple folded flaps, a smaller lilac closed box behind), a neat cobalt-blue soft folded blanket draped partly over the front box, a small yellow house key with a plain cream key tag resting in front, and a tiny green potted plant peeking from the open box. Clear readable box silhouettes, few well-chosen objects, no clutter or people. Three-quarter view slightly from above, entire group visible and balanced as one die-cut sticker on a square canvas, generous transparent margin all around, subtle local contact shadow within footprint. Soft satin tactile material, high-end editorial app illustration, charming and professional, consistent with the reference. No text, words, lettering, numbers, brands, shipping labels, arrows, checkmarks, UI controls, paperwork, badges or watermark. Transparent alpha outside the silhouette, no background rectangle or scenery. Illustration, not an interface mockup.
```


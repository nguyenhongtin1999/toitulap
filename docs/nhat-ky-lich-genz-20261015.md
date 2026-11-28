# Nhật ký và Lịch · thiết kế Gen Z

Nguồn tiếp tục từ v230, commit `2076fbc97e8ce1a3dbf0099f6dc998301f81f11f`.

## Nhật ký

Bìa lilac dùng minh hoạ sổ, bút và máy ảnh, sticker “Giữ lại” và ngày thật được hiển thị bằng HTML. Nút “Ghi chú riêng” ở bìa mở trình chỉnh sửa của đúng ngày; thao tác này chưa lưu dữ liệu. Dòng hoạt động dùng thẻ giấy, minh hoạ theo công cụ nguồn, nhãn tự ghi/từ ứng dụng và thời điểm thực tế. Giữ lọc theo buổi, bản chưa ghi giờ, phân trang, câu hỏi tuỳ chọn, sửa câu trả lời, ghi chú riêng, nguồn dữ liệu và thao tác xoá từng mốc.

Câu hỏi nhìn lại dùng ảnh minh hoạ từ cùng hệ công cụ của Hôm nay/Ví/Tâm trạng. Các câu hợp lệ theo ngày và giờ vẫn được chọn bằng thuật toán cũ; không hiển thị câu mới cho ngày tương lai.

## Lịch

Thẻ tháng màu vàng có minh hoạ lịch để bàn không chứa chữ/số. Lưới tháng, năm, ngày được chọn, ngày hiện tại, lời nhắc và dấu hoạt động đều là HTML lấy từ dữ liệu thật. Lịch bắt đầu từ thứ Hai, giữ lịch lặp và bỏ qua tháng không có ngày 29–31 tương ứng.

Danh sách lời nhắc và nút “Thêm mốc” được đưa lên trước phần nhật ký. “Nhật ký ngày này” là một mục có thể mở riêng, theo đúng ngày được chọn; khi đổi ngày, mục này bắt đầu đóng. Việc xem/sửa/xác nhận đã xem lời nhắc, quản lý, giờ yên lặng, xuất ICS và chuyển mốc cũ dùng các hàm/callback hiện có.

## Giao diện và dữ liệu

Dùng cùng cobalt, vàng, lilac, lime, peach, sky, viền trắng và bóng lệch như Mặc gì/Ví/Tâm trạng/Hôm nay. Nền chức năng và trình chỉnh sửa có Sáng/Tối; các thẻ pastel giữ chữ đen. Bố cục hẹp có quy tắc container riêng. Nút điều hướng và thao tác chính có vùng chạm tối thiểu 44px; lưới ngày giữ bảy cột với chiều cao ô 48px. Hỗ trợ bàn phím và cả hai lựa chọn giảm chuyển động.

Không đổi schema, thuật toán hoạt động, lịch lặp, đồng bộ, chủ sở hữu, nội dung bản ghi hoặc nguồn tham khảo. Không tự tạo việc, đánh dấu bữa đã ăn, tự lưu khi mở trang, tạo chuỗi ngày/điểm hoặc suy đoán hoạt động từ ngày đến hạn. Giữ xử lý bản dữ liệu cần đối chiếu và kiểm tra bản sửa cũ.

## Kiểm tra

- TypeScript đạt.
- 54 kiểm tra hiện có về hoạt động, nhịp ngày, lịch, lời nhắc, ICS, dữ liệu và UI Hôm nay đạt.
- 78 trường hợp React SSR kiểm tra hai theme, năm tháng (gồm năm nhuận và giao năm), sáu trạng thái lịch và tám trạng thái nhật ký. Không có thao tác lưu ngầm; lời nhắc xuất hiện trước nhật ký; nguồn ảnh đều có thật; không có nút lồng nhau.
- 62 cặp tương phản chữ trong hai theme đạt tối thiểu 5.70:1.
- Hai minh hoạ mới đã được xem, giữ kênh alpha và được đưa vào dự án. Tất cả stylesheet mới được giới hạn trong Nhật ký/Lịch/trình chỉnh sửa của chúng.
- Bố cục và thao tác Safari/iPhone chưa được kiểm tra trực tiếp: môi trường managed không có control-browser. Kiểm tra SSR, mã nguồn và tương phản không thay thế kiểm tra trình duyệt.

## Minh hoạ

Tệp trong dự án: `public/record-art/journal-desk-v1.png` và `public/record-art/calendar-desk-v1.png`. Tạo bằng ImageGen tích hợp; bản gốc được giữ và bản dùng trong dự án không thay đổi nội dung/kênh alpha. Ảnh Hôm nay `public/today-art/day-desk-v2.png` chỉ làm tham chiếu phong cách.

### Prompt Nhật ký

Use case: stylized-concept. Asset type: one production transparent 3D sticker illustration for the Nhật ký (Journal) mini-app in Vietnamese lifestyle app Tôi Tự Lập, to appear at 140px in a lilac card. Input image: art-direction reference only, not an edit target. Match its premium soft 3D clay and rubber, restrained realistic material details, pastel/cobalt/yellow palette, clean ivory die-cut edge and studio light. Create a completely new subject: one compact coherent arrangement of a lilac-covered open notebook with blank warm-cream pages, a peach pen laid across the notebook, a small sky-blue instant camera with a clear cobalt circular lens, and a yellow flower-shaped page tab. Notebook is largest; camera and pen distinct and readable; exactly these four items, all in frame. Square close crop, three-quarter view from slightly above, overlapping sculptural forms with small transparent margin, large silhouettes suitable for mobile. Real depth, gentle bevels, subtle highlights, clean crafted finish, soft upper-left light and gentle contact shadows. Palette #345bdd #ffd51e #ddd1fc #dbe6ad #f6d4ce #bedcff #fffdf7. Transparent alpha all around the cluster, no floor, environment, canvas, solid background or checkerboard. An opaque smooth ivory sticker edge follows the outer group silhouette, with clean edges and no scattered opaque specks. All pages and camera surfaces are blank: no letters, text, numbers, photos, faces, logo, watermark, UI, diagrams or extra props. Illustration only, not a mockup or layout.

### Prompt Lịch

Use case: stylized-concept. Asset type: one production transparent 3D sticker illustration for the Lịch (Calendar) mini-app in Vietnamese lifestyle app Tôi Tự Lập, to appear at 110px in a yellow month heading. Input image: art-direction reference only, not an edit target. Match its premium soft 3D clay and rubber, clean ivory die-cut sticker edge, pastel/cobalt/yellow palette and studio light. Create a completely new subject: one compact sculptural cluster with a small sky-blue tabletop flip calendar on a cobalt A-frame stand, two lilac binding rings, a peach pen leaning across the side, and a warm-yellow flower-shaped blank memo clip. Calendar sheet is entirely blank with no dates, numbers, lettering, grid or marks; the functional calendar will be real interface text elsewhere. Calendar is dominant, pen and flower clip readable, all items completely in frame. Square close crop, three-quarter view slightly from above, large clean silhouettes for mobile use, small transparent margin. Gentle bevels, convincing depth, soft upper-left studio light and contact shadows, polished crafted finish. Palette #345bdd #ffd51e #ddd1fc #f6d4ce #bedcff #fffdf7. Genuinely transparent alpha everywhere surrounding the grouping, no floor, backdrop, environment, canvas or checkerboard. Smooth opaque ivory die-cut edge around the cluster, no opaque scattered specks. No clock, phone, alarm, people, faces, hands, letters, numbers, watermarks, logo, extra props, UI or mockup. Illustration asset only.


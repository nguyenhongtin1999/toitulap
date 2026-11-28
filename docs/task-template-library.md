# Việc — hai tab riêng và bìa kế hoạch dùng chung

## Hai tab trong trang Việc

Tiêu đề “Chọn việc của bạn” lớn và đậm hơn. “Việc của tôi” và “Mẫu việc” là hai tab với tablist, tabpanel, aria-selected và hỗ trợ phím trái/phải, Home/End. Mỗi lần chỉ hiện một trang; trang kia hidden và inert, giữ bản nháp, tìm kiếm, bộ lọc và tiến độ mở bước trong phiên. Người chưa có dữ liệu bắt đầu ở thư viện; người có dữ liệu bắt đầu ở Việc của tôi. Trạng thái trống có nút mở thư viện. Lưu mẫu thành công chuyển về tab cá nhân và mở đúng kế hoạch.

Đã bỏ nút “Ghi một dòng”, các lối tạo từ trạng thái trống và khả năng tạo bản ghi mới qua editor trong Việc. InitialCapture chỉ được xử lý trong ứng dụng Ghi chú. Việc vẫn sửa, hoàn thành, đổi ngày, khôi phục các bản ghi sẵn có; không xoá hoặc chuyển dữ liệu người dùng. Ứng dụng Ghi chú giữ nút “Ghi mới” và luồng viết riêng, không nhận thêm thư viện.

TaskSearchField dùng placeholder “Tìm kiếm” và nhãn truy cập riêng cho việc cá nhân/mẫu việc. Trong Việc của tôi, ô tìm kiếm nằm trước dải danh mục; ứng dụng Ghi chú giữ thứ tự riêng. Thư viện bỏ tiêu đề và mô tả lặp phía trên tìm kiếm, dùng tiêu đề kết quả “Gợi ý việc dành cho bạn” khi chưa lọc. CSS đủ phạm vi để không bị kiểu input/label và focus của biểu mẫu chung ghi đè. Icon và nút xoá có kích thước ổn định; input co theo phần còn lại, không thêm nền hay viền riêng bên trong.

TaskChoiceRail dùng chung cho hai dải danh mục. Giới hạn cuộn trong chiều ngang, kiểm lại kích thước khi hiện tab, thay đổi chữ và tải font; mép chỉ mờ khi còn nội dung khuất. Mục chọn hoặc được focus được cuộn ngang vào vùng nhìn mà không dùng scrollIntoView để kéo cả trang. ResizeObserver và requestAnimationFrame được dọn khi tab ẩn hoặc component tháo.

Tìm kiếm không dấu và sáu nhóm lọc thư viện. Chọn mẫu mở phần chỉnh ngay trong trang, không có LifeDialog hoặc lớp overlay bao quanh thư viện. Người dùng đổi tên, sửa chữ và ghi chú, bỏ bước, chỉ chọn bước đầu hoặc chọn các bước chưa có. Thanh tiêu đề có hai nút bên trái: Home để thoát về màn hình chính, trở về để đóng bản chọn và focus lại đúng mẫu. Nút trở về bị vô hiệu khi không có bản chọn phía trước; không đóng ứng dụng thay Home. Callback được đăng ký chỉ khi bản chọn đang hiện, cập nhật theo nháp và dọn khi đổi tab hoặc tháo component. Không còn nút “Về thư viện” trong nội dung. Bộ lọc, tìm kiếm và bản nháp được giữ trong phiên khi trở về. Nút thêm bị khoá khi chưa chọn bước; lỗi lưu giữ lựa chọn để thử lại. Tất cả bản nháp vẫn tách theo khoá tài khoản TaskBoard hiện có.

Lưu thành công mới mở đúng kế hoạch theo mã lượt thêm. Thông báo “Xem kế hoạch” cũng dùng mã này, không tìm bằng tên; các lượt trùng tên không lẫn nhau. “Xem lại danh sách” bỏ phần xem riêng. Kế hoạch đang xem vẫn hiện khi bước cuối được hoàn thành.

## Thiết kế

TaskPlanCover là thành phần bìa dùng chung cho thẻ mẫu, bản chọn và kế hoạch đã lưu. Hướng thiết kế là bìa tạp chí bỏ túi: chữ đậm, số thứ tự danh mục và minh hoạ đồ hoạ có nét mực. Toàn bộ 30 mẫu được trình bày một cột theo kiểu bìa rộng của mẫu “Chốt bài để nộp”: tiêu đề, mô tả và ảnh; bên dưới là bước đầu và nút mở. Bản chọn có kết quả, kế hoạch đã lưu có tiến độ và các bước thực tế.

Sáu bảng màu bìa xoay có chủ đích: cobalt, lime, orchid, peach, ice và ink. Danh mục có ba kiểu bìa: minh hoạ, ảnh và chữ. Ba minh hoạ mới riêng của Việc mô tả đồ học/làm, góc nhà và ví tiền, dùng nét mực và mảng màu phẳng thay cho sticker 3D. Các nhóm ăn uống, cuộc sống, thiết bị và đi lại giữ ảnh phù hợp sẵn có; không sửa asset dùng chung của trang khác. Mẫu chưa có ảnh đúng chủ đề dùng chữ và số thứ tự. Số này theo thứ tự thư viện, không phải ngày, bước hay thành tích.

Bìa kế hoạch dùng tên và kết quả đã lưu của người dùng. Số bước ở bìa mẫu là tổng gợi ý, tiến độ ở kế hoạch chỉ tính các bước thực sự đã thêm và còn giữ. Nút hoàn thành, mở lại, chi tiết, chọn ngày, tạm cất, xoá và khôi phục vẫn tác động vào đúng ID từng bước. Ghi chú dài nằm trong details, ngày chỉ hiện khi có hoặc do người dùng chọn.

Thư viện luôn một cột. Tên bìa 1.75rem, chữ đọc chính 1rem, nhãn dùng thường 0.875rem, chữ phụ 0.75rem. Các vùng chạm tối thiểu 2.75rem; toàn bộ thẻ là một nút, dấu cộng trong thẻ không phải nút lồng. Bìa không đặt chiều cao cố định hoặc cắt chữ. Dưới 18rem, bìa chuyển về xếp dọc và nút chi tiết bước xuống hàng riêng. Màu phần làm việc, ghi chú và điều khiển có biến thể sáng/tối. Đổi tab, mở bước, tiến độ, phản hồi nhấn và cuộn tới mục được chọn tôn trọng chế độ giảm chuyển động.

## Nội dung 30 mẫu

Sáu nhóm, mỗi nhóm năm mẫu; 93 bước, mỗi mẫu 2–4 bước. ID mẫu và nhóm được giữ. Toàn bộ 30 tiêu đề và lợi ích được rút gọn; 30 bước đầu được viết lại cho rõ thao tác bắt đầu. Sáu bước khác được chỉnh ở phần mang cơm, huỷ gói, sao lưu điện thoại và thu xếp nghỉ.

Mỗi mẫu đã được rà theo tình huống thật, lợi ích đủ cụ thể và bước cuối dùng được: có phòng được đối chiếu, đồ đã chuyển, bữa đã chuẩn bị, khoản đã tính, hồ sơ đã gửi hoặc lời nhờ đã rõ. Không ép làm thêm nhật ký, tạo danh sách mới, viết cảm xúc hoặc đạt một thời lượng chỉ để đủ bước. Kế hoạch nghỉ, đi chơi, dời hẹn, chờ mua hoặc bỏ mua có quyền dừng và đổi lựa chọn. Các bước không phù hợp được bỏ trước khi thêm.

Mẫu mang cơm kiểm cách bảo quản trước khi chọn món; phần dọn điện thoại kiểm bản sao và phân biệt bản trên máy với dữ liệu đồng bộ. Mẫu gói trả phí tìm đúng bên thu phí, đọc điều kiện và kiểm trạng thái; không hứa hoàn tiền. Mẫu giấy tờ dựa vào yêu cầu nơi tiếp nhận, không áp một danh sách cố định cho mọi thủ tục. Tài khoản chỉ ghi việc cần kiểm, không ghi mật khẩu, OTP hoặc mã dự phòng.

Nguồn đối chiếu ngày 2026-10-05:

- [Apple Support — Huỷ đăng ký khỏi Apple](https://support.apple.com/vi-vn/118428): đọc toàn văn về đúng tài khoản, bên thu phí và trạng thái đăng ký.
- [Google Play Help — Huỷ, tạm dừng hoặc thay đổi gói](https://support.google.com/googleplay/answer/7018481?hl=vi): đọc toàn văn; gỡ ứng dụng không phải huỷ đăng ký, điều kiện thay đổi tuỳ loại gói.
- [Google Photos Help — Giải phóng dung lượng thiết bị](https://support.google.com/photos/answer/6128843?co=GENIE.Platform%3DAndroid&hl=vi): đọc toàn văn về xác minh sao lưu và quyền xem bản trên mạng, phân biệt xoá bản trên thiết bị.
- [USDA FSIS — Keeping Bag Lunches Safe](https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/keeping-bag-lunches-safe): kết quả tìm kiếm chính thức hỗ trợ túi cách nhiệt và ít nhất hai nguồn lạnh cho thực phẩm cần lạnh. Trang toàn văn trả 403, các trang hỏi đáp liên quan bị timeout; không ghi nhận là đã đọc toàn văn.
- [Cổng Dịch vụ công Quốc gia](https://vpcp.dichvucong.gov.vn/p/home/dvc-huong-dan-cong-dan-doanh-nghiep.html): xem trang hướng dẫn và đối chiếu mục tra cứu thủ tục. Nội dung mẫu chỉ hướng tới kênh chính thức và yêu cầu của đúng thủ tục, không khẳng định hồ sơ, phí hoặc điều kiện pháp lý cụ thể.
- Tham khảo trước đó còn áp dụng: [Google Account Help — Tăng cường bảo mật](https://support.google.com/accounts/answer/46526?hl=vi), [Google Gemini Help — Trung tâm quyền riêng tư](https://support.google.com/gemini/answer/13594961?hl=vi). Mẫu AI kiểm quy định nơi học/làm, không áp chính sách Gemini cho mọi công cụ.

## Dữ liệu và tương thích

Lưu qua saveQuickTasks và kho tài khoản hiện có. Toàn bộ lô được chuẩn bị, kiểm định dạng và giới hạn rồi ghi một lần. Không đổi bảng, schema, cấu hình đăng nhập, kho lưu trữ hoặc tự viết lại bản ghi cũ.

Metadata plan giữ mã lượt thêm, ID mẫu, nhóm, tên đã chỉnh, kết quả và vị trí gốc của từng bước. Cập nhật danh mục không đổi tên, ghi chú hoặc nội dung của kế hoạch đã lưu. Số bước không bị đánh lại khi lọc theo ngày. Trong danh sách đang làm thông thường, bước đã xong vẫn ở cùng kế hoạch còn việc chưa làm; kế hoạch xong nằm ở Đã xong. Xem riêng kế hoạch hiện cả bước đã xong và tạm cất, loại bước đã xoá hoặc chuyển thành ghi chú. Nếu không còn kế hoạch, giữ trạng thái trống và không mở kế hoạch khác.

Bản v74 không lưu mã lượt thêm: bộ đọc tương thích chỉ nhận footer nguồn gốc hợp lệ theo danh mục v74. Bản cùng tên và mẫu cũ được trình bày thành nhóm nguồn vì không đủ dữ liệu phân biệt lượt thêm. Bộ đọc không viết dữ liệu. Chỉ khi người dùng lưu sửa bước cũ mới chuyển footer nhận diện sang metadata, giữ ghi chú thực.

Hoàn tác thêm mẫu chỉ gỡ lô còn nguyên. Nếu có bước đã sửa, hoàn thành, đổi ngày, tạm cất, xoá hoặc không còn, giữ dữ liệu và báo chưa hoàn tác. Các công cụ Soạn lời, Bữa ăn, Chia tiền và Soạn đồ mở luồng cũ; thao tác mở không gửi tin hoặc giao dịch.

## Kiểm tra

39 kiểm tra tập trung đã đạt: danh mục, ảnh tồn tại, chọn bước, tìm kiếm tiếng Việt, lô thêm và lỗi lưu, giới hạn, trùng mã, hoàn tác, tách lượt thêm, tiến độ, lọc ngày, kế hoạch v74 và vòng đồng bộ/xuất nhập. Bộ kiểm tra toàn dự án và Worker build được chạy trong quy trình xuất bản.

Kết xuất React kiểm 30 thẻ và ảnh, 30 callback mở, 120 callback chọn/sửa ở bản chọn và 120 callback ở kế hoạch. Kiểm tra tab với bản trống, kế hoạch đã lưu và ghi chú riêng xác nhận mỗi lần chỉ một tabpanel hiện, không có nút lồng nhau hay chức năng tạo ghi nhanh trong Việc. Ứng dụng Ghi chú không nhận thư viện. Tên kế hoạch và chữ có dấu & được kết xuất đúng; tiến độ hoàn thành vẫn hiện trong phần xem riêng.

Đối chiếu 30 định nghĩa danh mục từ bản trước với bộ trình bày mới xác nhận kế hoạch vẫn giữ tên, mục tiêu, tiêu đề bước và ghi chú của bản trước; không biến chúng thành nội dung danh mục mới. Kiểm tra tương phản chữ khai báo trên sáu bảng màu bìa và phần làm việc sáng/tối đạt ít nhất 4.5:1. Số danh mục lớn là trang trí và được ẩn với trình đọc màn hình.

Đây là kiểm tra cấu trúc, callback và màu khai báo; không phải kiểm tra bố cục trình duyệt hay ảnh chụp điện thoại. Kỹ năng control-browser không có trong phiên. [Quy trình preview Managed Linux](skill://sites@openai-curated-remote/root/.codex/plugins/cache/openai-curated-remote/sites/0.1.75/skills/sites-building/references/preview/managed-linux.md) yêu cầu “If it is unavailable, do not improvise another browser-control path.” Chưa xác nhận bố cục thực ở mức phóng chữ 200% hoặc chụp giao diện; không dùng ảnh asset hay React SSR để giả làm ảnh chụp.

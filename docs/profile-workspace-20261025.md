# Trang cá nhân Tôi — Không gian chia sẻ & lưu giữ

## Trình bày

Trang Tôi dùng phong cách scrapbook pastel, bìa polaroid, avatar nổi trên mép bìa, nút Trang trí Avatar và các nhãn sở thích. Có 5 bảng màu, 8 cảm xúc và 16 sở thích gợi ý; người dùng thêm nhãn riêng, tối đa 6 nhãn. Ảnh đại diện chia sẻ và ảnh bìa được chọn rõ ràng trong “Dấu ấn của tôi”. Không tự đưa ảnh/hồ sơ riêng cũ lên trang chia sẻ.

Nổi bật hiển thị tối đa 6 khoảnh khắc được ghim. Góc riêng có lối vào Bộ sưu tập và Đã lưu gọn cạnh nhau. Bạn bè và Nhóm dùng chức năng hiện có. Năm tab Khoảnh khắc, Không gian, Ảnh, Ghi chép và Về tôi cuộn ngang theo chiều rộng tự nhiên, không ép chữ; có mép mờ theo hướng còn nội dung. Phím mũi tên/Home/End đổi tab và đưa tab được chọn vào tầm nhìn theo chiều ngang, không kéo trang lên/xuống. Những việc đã hoàn thành được giữ trong Về tôi. Khảo sát không còn lối vào trên trang Tôi; mục trong Cài đặt và dữ liệu khảo sát vẫn giữ nguyên.

Không gian hiện là thư viện mô hình trang trí riêng: phông nền, bệ và điểm nhấn được áp dụng cho từng đồ vật. Người dùng mở trang hướng dẫn gốc bằng nút riêng; thư viện không gắn giao diện học hay đọc/ghi dữ liệu các công cụ. Dải nhóm gọn có Tất cả, Ăn uống, Chăm đồ và Di chuyển. Bộ sưu tập và Đã lưu vẫn ở Góc riêng. Bộ lọc Tất cả/Chỉ mình tôi dùng hai nút chọn trong cùng một khung trung tính, giữ nguyên bộ lọc private phía máy chủ và đặt nút làm mới riêng bên cạnh.

Khi mở Bộ sưu tập từ trang Tôi rồi trở về, giữ lại mục đang chọn và vị trí cuộn của hồ sơ. Kiểm tra 320px/390px: thanh mục rộng nội dung 513px, chữ 14px, khoảng cách 20px; không tràn trang hoặc ép nhãn. Hai lựa chọn bộ lọc vừa khung cùng nút làm mới. Phím End cuộn đến Về tôi mà vị trí cuộn dọc vẫn giữ nguyên. 9 kiểm tra hồ sơ/điều hướng và TypeScript đạt.

Người dùng tạo kỷ niệm, trạng thái hoặc bài viết ngay tại trang Tôi. Mỗi nội dung có tối đa 3 ảnh, cảm xúc, ngày kỷ niệm, chủ đề và quyền xem Chỉ mình tôi / Bạn bè / Công khai. Quyền mặc định của nội dung mới là Chỉ mình tôi. Sửa và xoá có bảng riêng; đóng bản nháp đã thay đổi yêu cầu chọn viết tiếp hoặc bỏ. Thanh lưu tách khỏi vùng cuộn để không bị khuất. Bản xem thử không giả vờ lưu lên tài khoản.

## Dữ liệu và quyền xem

Migration 0006 được tạo từ db/schema.ts bằng drizzle-kit; không sửa migrations cũ. community_posts được mở rộng để giữ một nguồn nội dung duy nhất: kind, mood, occurred_on, photos_json, pinned. community_profiles có các trường giới thiệu/chủ đề/ảnh với profile_audience mặc định private. Dữ liệu cũ không bị chuyển thành hồ sơ công khai.

Ảnh nằm trong R2; account_files lưu chủ sở hữu và community_media giữ quan hệ ảnh/nội dung. Tệp chỉ được đọc qua API kiểm tra quyền ở mỗi lần tải, với no-store/private và Vary Cookie/Authorization. Ảnh chưa gắn nội dung chỉ chủ tài khoản đọc được. Gắn ảnh kiểm tra quyền sở hữu, giới hạn ba ảnh và quan hệ đang dùng trong cùng giao dịch. Ảnh của avatar/bìa không được dùng lại làm ảnh nội dung. Ảnh bỏ khỏi bài và ảnh của bài bị xoá được dọn. Client tạo lại JPEG, bỏ EXIF, giới hạn cạnh 1600px và dưới 1MB; server kiểm tra dung lượng, chữ ký nội dung và loại ảnh.

Trang /u/:id đọc hồ sơ và nội dung theo quyền của người đang xem. /profiles/:id?preview=public chỉ hạ quyền xuống người chưa kết nối. Phản hồi ẩn trường hồ sơ riêng và chỉ đếm nội dung người xem được phép thấy. Quyền hồ sơ tách khỏi quyền từng khoảnh khắc. Bộ sưu tập, Đã lưu, ghi chép, vị trí và lựa chọn hỗ trợ riêng không được đưa vào API chia sẻ.

Bảng tin Explore loại nội dung private, kể cả của chính tác giả. Scope mine có lọc ảnh hoặc nội dung private trước phân trang; tổng và nổi bật lấy từ toàn bộ lịch sử có quyền xem. Quyền nhóm độc lập với bạn bè; gỡ kết nối/thành viên làm mất quyền tải ảnh ngay. Chỉ hành động sửa mới với visibilityChange=true cho phép đổi quyền xem; client cũ vẫn bị chặn thay đổi đối tượng xem vô tình. Hồ sơ dùng updated_at để phát hiện xung đột chỉnh sửa, kể cả đổi tên bằng luồng cộng đồng cũ.

Ảnh và cảm xúc được hiển thị trong Explore và ảnh thu nhỏ của Đã lưu. Các mini app vẫn không vào mục Đã lưu. Site giữ nguyên audience custom; lựa chọn Công khai trong nội dung không mở rộng quyền truy cập hosting.

## Kiểm tra

81 ca trong account, community, activity, interactions, profile-space, profile-community, saved-library, system-back đạt. Gồm riêng tư, sửa quyền, thu hồi kết nối/nhóm, giả mạo chủ tài khoản, tệp giả ảnh, gắn ảnh sai chủ, dùng lại ảnh, xoá ảnh, giới hạn ghim, lọc ảnh trước phân trang, xung đột hồ sơ và che dữ liệu khi xem trang chia sẻ.

Giao diện kiểm tra ở 320px/390px và khung desktop, sáng/tối: khoảnh khắc, ảnh, ghi chép, giới thiệu, bảng tạo, cảm xúc, quyền xem, ghim, cảnh báo bản nháp, Đã lưu và Bộ sưu tập. Trang chia sẻ được kiểm tra bằng hồ sơ QA chỉ có trong D1/R2 cục bộ, gồm bìa, ảnh, trạng thái, ghim và nội dung private không hiện ra. Không đăng nhập, đăng nội dung hoặc sửa dữ liệu tài khoản thật khi QA.

Hướng thiết kế tham khảo tài liệu chính thức về collage của Pinterest và việc đưa lựa chọn đối tượng xem/sở thích lên trước trong luồng tạo và trang cá nhân của Meta. Không dùng số liệu nghiên cứu khu vực để đại diện cho người trẻ Việt Nam.

- https://newsroom.pinterest.com/en-gb/news/introducing-new-ways-to-create-and-share-collages/
- https://about.fb.com/news/2025/12/making-it-easier-to-create-discover-and-share-content-on-facebook/

## Khả năng đọc và thao tác trên mobile

Nút Trang trí Avatar thay vùng hỏi “Hôm nay bạn thế nào?” cạnh avatar, mở đúng bộ chọn khung hiện có và nhận lại focus khi trở về. Bỏ lối vào trùng trong Hồ sơ riêng. Nội dung phía dưới thẻ hồ sơ giữ cỡ chính 15–16px, tiêu đề phần 18px và nhãn phụ 12–14px. Bộ sưu tập/Đã lưu có minh hoạ phía trên, tên và mô tả bên dưới. Bốn tab giữ trên một hàng ở 320px. Bảng tạo/chỉnh sửa, nội dung bài và ghi chép dùng cùng thang chữ, ô nhập tối thiểu 16px.

Theo vùng khoanh trong ảnh phản hồi, thẻ hồ sơ riêng được khôi phục về kích thước và bố cục v454: bìa 142px, avatar 84px (76px ở màn hình hẹp), tên 27px (25px ở màn hình hẹp), hai nút hành động cùng hàng cao 40px, thống kê số 21px và nhãn 10px. Dùng lại trực tiếp các quy tắc gốc trong profile-social.css; các quy tắc phóng lớn chỉ áp dụng cho trang chia sẻ hoặc phần nội dung tương ứng. Nút Trang trí Avatar được thu gọn theo vị trí cạnh avatar, giữ chức năng mới. Không thay đổi dữ liệu hoặc thiết kế các phần phía dưới.

Hàng trạng thái tài khoản dưới thẻ hồ sơ đã được bỏ khỏi trang Tôi; quản lý tài khoản vẫn qua Cài đặt và hoạt động. Nổi bật cách thẻ hồ sơ 20px. Nút Trang trí Avatar dùng biểu tượng bảng màu kèm nét lấp lánh, nhãn chữ và mũi tên nhỏ, không có nền hoặc viền; giữ bộ chọn khung và điều hướng trở về hiện có.

Nút Thêm là thẻ đầu dãy, dùng chung kích thước 140 × 176px và bo góc 15px với các khoảnh khắc đã ghim. Thiết kế trung tính với viền nét đứt xám 1px, nền nhẹ, dấu cộng trong vòng tròn nhỏ và một nhãn Thêm; không có mô tả phụ. Bỏ dấu cộng trùng ở tiêu đề. Thẻ xuất hiện cả khi chưa ghim nội dung; thao tác vẫn mở bảng tạo kỷ niệm với lựa chọn ghim được bật sẵn.

Kiểm tra thực tế 390px tối, 320px sáng: chiều rộng tài liệu bằng viewport, không tràn ngang; tab và nhãn thư viện vừa khung. Xác nhận nút Trang trí Avatar mở/đóng đúng màn hình, phần Về tôi 16px, bảng tạo khoảnh khắc có footer cố định trong tầm nhìn. 12 kiểm tra avatar, profile-community và system-back đạt; TypeScript đạt. Không lưu thay đổi hồ sơ hoặc dữ liệu người dùng khi QA.


## Thư viện mô hình — 26/10/2026

`lib/profile-models.ts` là danh mục và kiểu đích điều hướng. `ProfileSpacePanel` trình bày thư viện; `ProfileModelViewer` chỉ tải mô hình được chọn. Script `scripts/render-profile-model-previews.mjs` tái tạo 5 ảnh SVG từ mã mô hình hiện có (hình tủ quần áo dùng chính WardrobeFallback). Đường dẫn ảnh đặt trong `public/profile-models`. Khung thẻ dùng pastel riêng theo mô hình, tự đổi màu tối; lọc ngang không co chữ; Vali nằm trong thẻ ngang.

Mở mô hình không ghi dữ liệu. Khi người dùng chủ động chuyển trạng thái món đồ hoặc xếp hành trang, thao tác đi qua LifeWorkspace và báo lỗi khi lưu thất bại. Dùng một món để phối tiếp tuân theo holdClothingPiece để giữ các ràng buộc đồ sẵn sàng và các món đang khoá. LifeDialog giữ focus, phím Escape, cử chỉ Back và huỷ mô hình khi đóng. Các trình vẽ giữ nguyên cơ chế dừng khi không nhìn thấy/đóng tab và fallback khi WebGL không khả dụng.

Kiểm tra cập nhật thư viện: TypeScript và 63 kiểm tra hiện có (trang cá nhân, Back, ràng buộc phối đồ và 5 mô hình) đạt. Browser QA đã xác nhận bộ lọc trả đúng nhóm, 320px/390px không tràn thẻ/chữ, các mô hình mở/đóng được, ngăn mát chuyển từ 0 sang 1, Tủ lạnh mở đúng Pantry và Máy giặt mở đúng Đong nước giặt. Giao diện tối giữ chữ và trạng thái chọn rõ. Trình duyệt QA không hỗ trợ WebGL cho các mô hình dùng GPU; đã kiểm tra đường minh hoạ dự phòng cùng điều khiển gốc, các kiểm tra hình học/biên native vẫn đạt. Không thay dữ liệu tài khoản thật trong QA.


## Không gian trưng bày — cập nhật sau v461

Bỏ thẻ “Nhà nhỏ, khám phá lớn.” và dòng diễn giải tương tác. Dải nhóm đổi thành một hàng chọn 4 mục gọn. Thẻ chỉ giữ ảnh mô hình, tên và nhóm; không có bệ trưng bày hoặc điểm nhấn rời.

Không gian dùng ProfileModelDisplay với tư thế trưng bày cố định, góc nhìn có thể xoay, không gắn các thành phần hướng dẫn hay callbacks thao tác đồ dùng. Không gọi useLife, không đọc tủ đồ/hành trang và không ghi dữ liệu công cụ. Các trình vẽ 3D được tái sử dụng riêng ở mức hình học; máy giặt dùng SVG phối cảnh có thể xoay. Khi 3D không khả dụng, ảnh trưng bày vẫn hiển thị và mọi tuỳ chọn trang trí vẫn dùng được.

Người dùng đổi trực tiếp màu thân và mẫu in của cả 5 mô hình. Tủ lạnh mini dùng 8 màu/6 mẫu hiện có; Máy giặt dùng 8 màu/6 mẫu; Vali dùng 12 màu/6 mẫu. Bếp nhỏ giữ 4 màu vốn có, thêm 6 mẫu cùng ngôn ngữ với Máy giặt; Tủ quần áo có gỗ tự nhiên và 7 màu pastel, cùng 6 mẫu. Mẫu bếp và tủ quần áo nằm trên hai mặt cánh tủ, gắn với bản lề trong cả bản native và SVG. Họa tiết lặp theo ô vuông để không bị kéo dài trên cánh tủ cao. Vật liệu in có cache giới hạn 3 texture, bỏ kết quả tải cũ và giải phóng cả texture đến muộn sau khi đóng.

Phông nền vẫn có 6 lựa chọn, được thu gọn trong một mục mở rộng. Bỏ toàn bộ bệ và điểm nhấn ở thẻ lẫn panel. Dữ liệu cũ giữ phông nền hợp lệ, loại bỏ trường bệ/điểm nhấn và thêm màu/mẫu mặc định đúng loại mô hình. Áp dụng ghi riêng theo owner vào localStorage của Không gian; không thay đổi màu, bài học hay dữ liệu tại các mini app gốc. Ảnh thư viện phản ánh màu/mẫu đã áp dụng, kể cả khi WebGL không khả dụng.

Thanh góc nhìn có xoay trái/phải, thu nhỏ, mức phần trăm, phóng to và đặt lại. Máy giặt dùng 7 mức zoom có sẵn (100–262%, mở ở 138%); các mô hình còn lại dùng 80–250%. Dùng lại bộ xử lý chạm kéo/pinch hiện có, hỗ trợ phím +/- và Home, wheel khi giữ Ctrl/Cmd. Kéo dọc một ngón vẫn cuộn trang. Không ghi zoom vào trạng thái mô hình. Bản SVG dự phòng cũng thu phóng được; nút xoay chỉ bật khi có bộ dựng hỗ trợ.


Nút “Hướng dẫn & thực hành” mở trang gốc (Ăn uống/Giặt đồ/Mặc gì/Soạn đồ) và đưa đúng mô hình vào tầm nhìn. Không tự bắt đầu bài học hay ghi trạng thái. Nút Back trở lại Không gian như cơ chế điều hướng hiện có.


Kiểm tra bản trưng bày: TypeScript và 12 kiểm tra liên quan đạt. Browser QA ở 320px (thư viện rộng 292px) và 390px (356px) không tràn dải nhóm, thẻ hay panel. Các panel không còn thành phần thực hành/cập nhật đồ dùng; đã mở cả 5 mô hình. Máy giặt thay đổi phối cảnh khi xoay; trang trí Hồng đào/Bệ vuông/Bông hoa đã áp dụng và xuất hiện lại ở thư viện cùng cửa sổ mới. Đã kiểm tra giao diện tối; cả 5 nút hướng dẫn đến đúng trang và mô hình, Back giữ tab Không gian. Trình duyệt QA thiếu WebGL, nên 4 mô hình GPU được kiểm tra bằng ảnh trưng bày dự phòng; không xác nhận kết xuất GPU trên thiết bị thật. Không thay dữ liệu tài khoản thật trong QA.


## Kiểm tra cập nhật màu và thu phóng — 26/10/2026

TypeScript đạt. 10 kiểm tra mới/cập nhật về danh mục, chuyển dữ liệu cũ, cách ly người dùng, mặt in, normal/UV, cache và giải phóng texture đạt. Kiểm tra hiện có về Tủ quần áo, Bếp nhỏ, cánh tủ, Vali và camera Máy giặt đã chạy; một snapshot SVG Máy giặt ở bước thêm xà phòng không khớp từ baseline (cả 6 tệp phụ thuộc và tệp kiểm tra đều không thay đổi). Không thay snapshot để che sai lệch này. Các kiểm tra camera/gesture/UI Máy giặt đạt.

Browser QA: 320 px sáng và 390 px tối, tài liệu rộng đúng viewport, thanh camera và các lưới màu/mẫu vừa khung. Đã đổi, áp dụng và mở lại cấu hình của Tủ lạnh, Máy giặt, Bếp nhỏ, Tủ quần áo và Vali; khung mới đọc lại cấu hình đã lưu. Tủ lạnh xác nhận giới hạn 80/250%, nút vô hiệu hoá đúng biên và Home/đặt lại về 100%; Máy giặt mở 138%, đổi được 162%, xoay vẫn giữ màu và mẫu. Vali phóng lên 120%. Mẫu Bếp nhỏ và Tủ quần áo đều xuất hiện trên 2 mặt cánh. Không còn bệ, điểm nhấn hoặc điều khiển hướng dẫn trong khung trưng bày. Viewer chờ cấu hình của owner đọc xong trước khi khởi tạo bản nháp, tránh hiện mặc định khi mở nhanh. Trình duyệt kiểm tra không hỗ trợ WebGL, nên 4 mô hình GPU được kiểm tra bằng SVG dự phòng; hình học, gắn mặt in và vòng đời native được kiểm tra bằng Node, chưa xác nhận kết xuất GPU trên thiết bị thật.

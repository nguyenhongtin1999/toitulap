# Bếp cơ bản và nấu ăn

Nguồn: `Toi-Tu-Lap-Dac-ta-bep-co-ban-va-nau-an(1).docx`, SHA256 `871c184c23c10d3b79435b3a1a14c68e138209a7a9d5519dfc804ec9c0e59e60`.

Bản nền là v480, commit `604f6b393e3fc9199e8527d4d32a45096a358e26`. Giữ bảy mục của Ăn uống, kho Pantry hiện có và phạm vi lưu đã được người dùng chọn. Không tạo một mini app hoặc một kho hàng bếp cạnh Tủ lạnh.

## Phạm vi tích hợp

| Phần trong tài liệu | Thực hiện trong ứng dụng |
| --- | --- |
| Dụng cụ và tương thích | Panel Bếp của bạn với 14 nhóm dụng cụ; trạng thái chưa chọn, đã có, dùng chung, cần bổ sung và để sau. Ghi nhãn, người giữ, khả năng dùng lúc nấu; đổi loại bếp làm kết luận tương thích cũ không còn được dùng. Chỉ dụng cụ người dùng chọn mới gửi sang danh sách mua. |
| Lượng và danh tính | Mã nguyên liệu và tên thay thế chính xác, không dùng khớp chuỗi con. Tách gạo/cơm, đậu khô/đậu chín, đậu hũ/đậu hũ chiên sẵn. Lô giữ lượng có cấu trúc hoặc null, nghĩa ngày, chữ trên nhãn, sự cố và bản lượng chữ cũ. |
| Ghép bữa | Tối đa ba gợi ý đầu tiên, chọn một hoặc hai công thức, lô dùng để đối chiếu, ngày và bữa. Cộng nhu cầu của các món trước khi đối chiếu. Chưa biết lượng không chuyển thành 0. Xác nhận đủ một nguyên liệu được ghi là xác nhận của người dùng, không tạo số tồn. |
| Khẩu phần | Một phép tính lượng dùng chung với Bếp nhỏ, luôn tính từ bản gốc. Đơn vị nguyên quả theo quy tắc từng công thức; tách lượng chế biến và lượng mua. Giữ lựa chọn cũ 7–8 người và giải thích giới hạn 1–6 của thực hành. |
| Công thức và thực hành | Giữ 24 món cũ, thêm năm thẻ có cùng lượng và nguồn với năm bài Bếp nhỏ. Ánh xạ đúng năm món; các món khác mở bài mẫu của cách nấu với giải thích, món không dùng nhiệt giữ hướng dẫn chữ. Việc mở bài mới có lựa chọn giữ bài đang dở. |
| Nấu theo kế hoạch | Bản nấu chụp phiên bản và khẩu phần; chia mẻ chảo, xếp lần lượt và tắt trước khi món khác dùng bếp. Dung tích lấy từ nguồn khẩu phần của mô hình. Đồng hồ theo deadline, có dừng và cộng thời gian; hết giờ nhắc kiểm tra, không tự chuyển bước hoặc xác nhận chín. |
| Ghi thực tế | Ghi lượng dùng rồi hoàn tác đúng một lần. Xem hết hướng dẫn, tập xong mô hình, đã nấu, đã ăn, đã dùng một phần để dành là các sự kiện riêng. Không tự trừ hàng tồn từ dấu đã ăn. |
| Phần để dành | Mẻ nấu ghi tổng, dùng ngay, cất và bỏ; kiểm tra tổng phần. Tách phần thực sự lấy ra, lưu các lần cất, hâm, chuyển đông, chuyển hộp, dùng, bỏ và sự cố. Điều chỉnh giờ nấu có lý do; chuyển hộp không gia hạn mốc. |
| Quy tắc cơm | Chỉ tạo gợi ý theo quy tắc cơm khi đủ mốc và không có sự cố. Mốc sản phẩm neo 24 giờ từ giờ nấu; lần hâm và chuyển đông giữ lịch sử. Chưa tự sinh hạn dùng cho các món khác. |
| Đi chợ | Bản xem trước gắn bữa và revision, biên nhận thao tác chống lặp; gộp cùng mã và đơn vị, giữ giá theo đơn vị gốc, nguồn khác và trạng thái đã mua. Có câu hỏi kế hoạch cất/dùng cho đồ gần ngày; thiếu câu trả lời giữ ở Để sau. |
| Sau khi mua | Chỉ thực phẩm phù hợp mới được đề nghị ghi lô thực nhận. Nhiều món của cùng lần mua có thể vào một khoản Ví với số thực trả do người dùng nhập; không lấy giá ước tính làm giao dịch. Các món đã liên kết khoản Ví không được ghi lặp. |
| Nguồn liên quan | Việc mở đúng bữa hoặc phần người dùng chọn theo dõi. Đã lưu và Bộ sưu tập dùng thẻ gốc, tham chiếu có loại và trạng thái mất nguồn; công thức vẫn dùng RecipeCard. Cò Vàng đọc tóm tắt theo quyền hiện có. Nút sang Chuyển phòng chỉ mở nguồn, không tự đổi nội quy. Không thêm nút giữ nội dung trên thanh tiêu đề. |
| Dữ liệu cũ và riêng tư | Giữ ID, ghi chú, lượng chữ, ngày, favorites, nước và các cài đặt cũ. Dữ liệu mở rộng nằm trong nhóm Pantry/Shopping/Finance, dùng cùng xuất nhập, xóa và lựa chọn đồng bộ. Checkpoint mô hình tiếp tục chỉ trên thiết bị. Không đưa nội dung bếp lên hồ sơ công khai. |

Ảnh nhãn thiết bị chưa có luồng tải lên mới trong phạm vi này; giao diện không đưa ra nút tải lên giả. Không thêm thiết bị IoT hoặc hứa chuông nền khi đóng trình duyệt.

## Ranh giới ghi dữ liệu

Mỗi thao tác ghi một nhóm có đủ nguồn và biên nhận trong cùng bản ghi. Ghi shopping, ghi lô thực nhận và ghi Ví là ba bước riêng có xác nhận, không báo một giao dịch xuyên nhóm đã hoàn tất khi mới ghi được một phần.

`useKitchenLife` gửi cùng bản nền đã được hiển thị; Life provider từ chối bản cũ cả trong cùng cửa sổ và khi một thao tác khác đã ghi trước khi React vẽ lại. Lỗi ghi giữ bản nhập để thử lại. Bản ghép bữa giữ đủ tên, ghi chú, trạng thái, khẩu phần và snapshot nguồn khi đóng/mở lại. Dữ liệu không hợp lệ được giữ để tải bản gốc, không ghi đè thành nhóm rỗng.

## Nguồn và giới hạn kiểm chứng

Các nguồn Health Canada, BfR, WHO, FoodSafety.gov và FSA được đối chiếu ngày 29/10/2026; đường dẫn nằm trong `content/kitchen-upgrade.ts`. Đây là nội dung tham khảo do ứng dụng biên soạn, không phải chứng nhận thực phẩm hoặc một lần thử nấu thực tế. Giá món chỉ là ước tính; giá người dùng ghi luôn có trường ngày và nơi bán riêng.

`tests/kitchen-domain.test.mjs` bao phủ các tình huống dữ liệu T01–T23 và phần biên dịch CSS của T24, cùng các trường hợp chia phần, thời gian, đơn vị và thao tác lặp. `tests/kitchen-ui.test.mjs` chạy hành động của các bộ điều khiển thực, bao gồm lỗi lưu, giữ nháp, số người, mua, nấu, phần để dành và khoản Ví.

Kiểm thử bộ điều khiển không thay thế kiểm thử layout và trình duyệt thật. Trong đợt chỉnh giao diện sau v481, đã mở bản thử bằng Chrome, kiểm tra hai panel ở khung 320, 390 và 430 px, giao diện sáng/tối, cuộn tới cuối và khung thấp 480 px. Nội dung cuộn riêng; tiêu đề, đóng và thanh hành động nằm ngoài vùng cuộn. Đã kiểm tra mở phần thiếu, chọn món và không tràn ngang ở khung hẹp. Chưa xác minh Safari/iPhone vật lý, bàn phím phần mềm, chữ lớn, mọi lựa chọn giảm chuyển động hoặc GPU thật. T24 và toàn bộ tài liệu vẫn chưa được đánh dấu nghiệm thu hoàn tất.

## Kiểm tra phát hành

Chạy TypeScript, kiểm tra nội dung và bản dựng Vinext/Worker trước; sau đó chạy `node --test tests/*.test.mjs` trên đúng đầu ra vừa dựng. Hai kiểm thử `rendered-html` yêu cầu có thư mục `dist`; chạy trước build không có ý nghĩa kiểm chứng đầu ra. Giữ log cuối ngoài nguồn và chỉ đóng gói sau khi các bước đều thành công.

## Chỉnh vị trí và panel bếp

Hai khối “Bếp vừa với mình” và “Một chút kinh nghiệm cho căn bếp” được đặt sau nội dung chính của từng mục, không chen trước các widget, mô hình hoặc thư viện. Khối công cụ dùng hai thẻ pastel với lối tiếp tục nháp riêng; kinh nghiệm là dải thẻ cuộn ngang. Panel Bếp của bạn chia điều kiện nơi ở và dụng cụ, có bộ lọc theo trạng thái. Panel Ghép một bữa chia thông tin bữa, chọn món và đối chiếu lượng; lưu và chuẩn bị nấu nằm ở chân panel. Các bước ghi dữ liệu giữ nguyên xác nhận và cơ chế chống ghi trùng.

Vùng cuộn có flex co lại, min-height bằng 0 và overflow-y auto. Việc đưa bản xem trước vào tầm nhìn chỉ cuộn vùng nội dung; khung đo lại khi trang hoặc visual viewport dịch chuyển. Mở panel bếp không kéo cuộn trang khi đặt focus ban đầu.

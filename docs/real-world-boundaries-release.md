# Nâng cấp ranh giới thực tế và kết quả có căn cứ

Ngày 29/09/2026 (Việt Nam). Kế thừa bản chạy v66, commit 70ce6634d73c898bfad2cfdf34e8f8af0ec22535. Phạm vi: triển khai kết luận rà soát DX01–DX48 lên các luồng hiện có, không xây các dịch vụ bên ngoài hoặc nội dung chuyên sâu đang hoãn.

## Thay đổi sử dụng được

- Trợ lý phân biệt yêu cầu làm việc ngoài đời với nhu cầu chuẩn bị. Nhờ dọn/giặt, nấu/mua, xếp đồ, chuyển tiền, gửi tin, gọi/đặt dịch vụ, nộp hồ sơ, kiểm tra thiết bị hoặc giải quyết quan hệ sẽ nhận giới hạn cụ thể và một công cụ có thể dùng. Đây vẫn là bộ điều hướng bằng quy tắc và mẫu, không có AI máy chủ được kích hoạt ngầm.
- Sửa “cháy ví” bị nhận nhầm thành tình huống cháy; dấu hiệu nguy hiểm cụ thể vẫn được ưu tiên.
- Hẹn giờ giặt chỉ thông báo hết thời lượng đặt, không khẳng định máy giặt đã kết thúc. Hướng dẫn giặt và dọn không bảo đảm đúng/hoàn tất trong một thời lượng cố định.
- Kênh trợ giúp mở panel thật, có số 112 dành cho khẩn cấp tại Việt Nam, nguồn Chính phủ, ngày đối chiếu và nút mở trình gọi do người dùng chọn. Không gọi tự động, không báo kết nối hay gửi vị trí. Việc không khẩn cấp có hướng dẫn tìm đúng đầu mối, không giả có dịch vụ nhận việc.
- Các nút tải giấy tờ, quy ước ở ghép và hướng dẫn sự cố tạo bản TXT chứa nội dung thật; bỏ thông báo giả đã lưu ngoại tuyến. Tải tệp không được coi là đã lưu vào thư mục thiết bị cho tới khi người dùng kiểm tra.
- Phiếu sự cố và tiến độ thể hiện ai cung cấp thông tin: người dùng tự đánh dấu hoặc tự ghi nhận đang an toàn. Hoàn tất các bước không tự xác nhận an toàn hoặc đóng sự cố.
- Để sau ở gợi ý việc không báo đã dời sang tối khi chưa sửa lịch. Lưu phiếu kiểm tra kết quả lưu và đồng bộ thay vì chỉ hiện toast.
- Phần trăm sức được ghi rõ là tự ước lượng. Các công cụ hiển thị ghi chú nguồn dữ liệu ngắn đúng ngữ cảnh, không thêm màn cảnh báo bắt buộc.
- Bếp: ngày muốn kiểm tra không làm nguyên liệu tự biến mất khỏi kho/gợi ý hoặc bị kết luận hỏng. Gợi ý ghi rõ nguyên liệu đến ngày kiểm tra. Chỉ món được ghi đã ăn mới ảnh hưởng ưu tiên đổi món; món lặp được xếp sau khi muốn đổi, không bị cấm.
- Hộp sửa Soạn đồ/Bếp/Soạn lời giữ mở khi chưa lưu được; lựa chọn đủ dùng chỉ xác nhận sau lưu. Ghi từng nhóm công cụ vào bản mới nhất để tránh ghi đè nhóm khác từ cửa sổ cũ; sửa cùng nhóm từ bản cũ bị từ chối rõ ràng. Bản trên thiết bị sai định dạng được giữ, không tự thay bằng mặc định.
- Lưu khách trả trạng thái thất bại khi bộ nhớ từ chối, và có thể thử lại cùng nội dung sau khi bộ nhớ hoạt động. Hồ sơ không báo đã lưu nếu bước lưu trên thiết bị thất bại.

## Quy tắc nội dung đang áp dụng

| Nhóm đề xuất | Xử lý trong dự án |
|---|---|
| DX01–DX04 | Tiếp tục dùng “Bếp của bạn”, nơi bảo quản theo nhãn và ngày muốn kiểm tra; sửa thuật toán kiểm tra/ngày ăn lại. Không chẩn đoán dinh dưỡng. |
| DX05–DX10 | Giữ bảng tính từ đầu vào, không chia đều ngân sách sinh hoạt; giữ dự kiến thu/chi, so sánh phòng, chuẩn bị bàn giao đã có ở v66; không định giá thị trường hoặc bảo đảm hoàn cọc. |
| DX11–DX14 | Ngày nhẹ do người dùng bật, không xóa hạn/việc; sức tự ước lượng; không phát hành công cụ “chống trộm” giả. |
| DX15–DX20 | Ngoại tuyến là bản tải; nhắc trong app/lịch xuất; nội dung sức khỏe, OCR/hợp đồng chuyên sâu và hướng dẫn chưa duyệt tiếp tục hoãn. |
| DX21–DX22 | Đồng bộ tài khoản cơ bản và từng nhóm tự chọn hiện có được giữ; không mở paywall, đổi giá hoặc kích hoạt phí theo giả thuyết tài liệu. |
| DX23–DX26 | Không chặn công cụ bởi phiếu sự cố chưa đóng; kênh chính thức có nguồn; không suy từ im lặng; lịch/mức tiền là lựa chọn. |
| DX27–DX30 | Loại đua top tiết kiệm khỏi phạm vi phát triển; hoãn cộng đồng mở/chợ khóa học/kinh tế vật phẩm. Giữ tiện ích và UI người dùng đã chọn, không tự gỡ nhạc/mascot/avatar. |
| DX31–DX36 | Tái sử dụng công cụ và mẫu hiện có; giữ bản nguồn lịch sử; không biến tiêu đề tài liệu thành bằng chứng phần mềm đã đạt chuẩn. |
| DX37–DX48 | Áp dụng ranh giới hành động, xuất kết quả thật, trạng thái tự ghi nhận và chặn báo lưu thành công giả như danh sách trên. |

93 mục nguồn có trường scope_review với lựa chọn giữ/thu hẹp/gộp/hoãn/bỏ cơ chế. source_text được giữ nguyên để đối chiếu, không biến quyết định phạm vi thành trạng thái đã triển khai. Nội dung y tế/pháp lý/an toàn cần chuyên môn không tự chuyển sang published; giữ cổng biên tập hiện có.

## Dữ liệu và kiểm chứng

Không đổi schema D1, tài khoản, Firebase, DNS, SMS, gói thanh toán hoặc người có quyền xem Site. Giữ các khóa dữ liệu, các dấu tích và lựa chọn trước đây; trường safe cũ vẫn đọc được nhưng nhãn nói rõ người dùng tự ghi nhận. Bộ đếm giờ không được coi là cảm biến thiết bị.

Kiểm tra: TypeScript; build Worker; toàn bộ bộ kiểm thử hiện có và các tình huống mới về ranh giới, ngày kiểm tra thực phẩm, món dự định/đã ăn, xuất bản ghi, ghi hai cửa sổ, bản dữ liệu hỏng và lỗi bộ nhớ. Không dùng mô phỏng Firebase làm bằng chứng SMS/Google thật đã được cấu hình.

Không có skill điều khiển trình duyệt phù hợp trong phiên này nên chưa nghiệm thu tương tác trực quan hoặc trên điện thoại thật. Không đổi đường kiểm thử sang URL sản xuất để vượt giới hạn đó. Các thành phần dùng style sáng/tối và dialog hiện có, bổ sung liên kết vào vòng focus bàn phím.

Nguồn số 112 dùng trực tiếp trong panel, đã đối chiếu 29/09/2026: https://xaydungchinhsach.chinhphu.vn/tong-dai-so-112-tiep-nhan-24-7-cac-thong-tin-ve-su-co-thien-tai-tham-hoa-119250902150528929.htm.

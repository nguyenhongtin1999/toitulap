# Checklist: ghi nhận kiểm tra và kết quả thực tế

Theo phương án người dùng duyệt ngày 08/10/2026. Giữ tiêu đề phụ **Theo dõi tiến độ**, thư viện hai cột, hai nút đầu trang và các phần đã bỏ ở v125.

## Hành vi

- Không tự ghi `confirmedAt` sau khi đánh dấu hết. `reviewedAt` chỉ ghi thời điểm xem đủ các mục; không đại diện hoàn thành công việc hay sự kiện ngoài ứng dụng.
- Mỗi lựa chọn mới nhớ thời điểm theo từng mục. Mục kiểm tra trực tiếp có ghi chú ngắn tùy chọn, được giữ cùng lượt và sao lưu.
- 38 mục được nối với tám loại kết quả. 33 mục cần lưu nội dung thực tế thay cho dấu tích; năm mục bổ sung kết quả tùy chọn mà vẫn xác nhận kiểm tra tổng quát riêng.
- Việc: chọn việc có sẵn, tạo kết quả cần làm, chọn tối đa ba ưu tiên, dời ngày hoặc tạm cất. Không tự đánh dấu xong.
- Lịch: tạo lời nhắc có ngày/giờ hoặc chọn đúng lần của lời nhắc đã có. “Đã xem lời nhắc” không xác nhận đã thực hiện công việc hoặc đã đến cuộc hẹn. Thông báo chỉ xuất hiện trong ứng dụng khi ứng dụng mở; không tạo thông báo hệ điều hành.
- Đi chợ: lưu từng món, số lượng và đơn vị. Món trùng cùng đơn vị giữ số lượng đang có, không cộng hay ghi đè. Chưa xác nhận đã mua.
- Thực đơn: chọn công thức hoặc món riêng cho ngày/bữa; có thể liên kết thêm bữa. Chưa xác nhận đã ăn.
- So sánh phòng: cập nhật đúng phòng liên kết hoặc chọn phòng/tạo phòng mới. Phí và cọc chưa biết giữ trống; không suy ra bằng 0.
- Soạn đồ: người dùng chọn và xác nhận đúng một món thuộc danh sách/chuyến đã chọn. Không tự đánh dấu cả nhóm hoặc khôi phục chuyến vào danh sách đang mở. Chuyển danh sách từ phiếu cuộc hẹn vẫn tạo món chưa quyết định, có liên kết trở lại Checklist.
- Giấy tờ: chọn giấy tờ, đối chiếu và lưu ngày. Không tự tạo lời nhắc hoặc suy ra hiệu lực giấy tờ.
- Ghi nhanh: lưu nội dung thực tế thành ghi chú chưa đưa vào Việc và không tự đặt hạn, hoặc chọn ghi chú đang có. Liên kết ghi chú có sẵn giữ nguyên nội dung, ngày, trạng thái và số bản ghi.

## Theo dõi

Kết quả lưu bản chụp mô tả, thời điểm, ID và dấu nhận diện nội dung của bản ghi. Mỗi mục có nút mở đúng bản ghi, trạng thái hiện tại và nơi lưu. Thay đổi trạng thái xong/mua/ăn/xếp được phản ánh hai chiều; đổi nội dung hoặc mất bản ghi hiển thị yêu cầu xem lại. Ghi nhận bản hiện tại là thao tác riêng, không chỉnh bản ghi nguồn.

Liên kết Ghi nhanh mở trực tiếp ghi chú đã lưu. Khi ghi chú chuyển thành việc hoặc việc chuyển lại thành ghi chú, cả nút hành động và nút mở kết quả theo nơi hiện tại của cùng bản ghi; không tạo bản sao hay thay đổi nội dung khi mở.

Nếu bản ghi không có trong dữ liệu hiện tại, mục đang dùng có nút “Chọn lại kết quả”. Người dùng kiểm tra công cụ hoặc thiết bị đã lưu rồi tự chọn kết quả thay thế. Chỉ khi lưu thành công, tập liên kết của mục mới được thay; các bản ghi nguồn cũ không bị xóa. Lượt trong lịch sử giữ chế độ chỉ xem. Khi có cả bản ghi thay đổi và bản ghi thiếu, ưu tiên chọn lại kết quả; không hiển thị nút ghi nhận bản hiện tại chưa đủ dữ liệu.

Số kết quả và phần còn chờ được tính theo ID, không đếm trùng các liên kết cùng bản ghi. Tiến độ xem mục vẫn tách khỏi số kết quả và công việc còn chờ. Lượt xem đủ không biến mất khỏi thư viện. Các câu khảo sát “Chưa” tiếp tục có bước tiếp theo; toàn bộ “Không áp dụng” không trở thành việc đã thực hiện.

Lượt cũ giữ nguyên nội dung và dấu tích. Dấu tích cũ ở mục cần lưu kết quả không được coi là có bản ghi thực tế. Các mục mới, ghi chú và liên kết dùng trường tùy chọn trên định dạng v1, giữ tương thích sao lưu và tài khoản.

## Lưu dữ liệu

Dùng hàm lưu Việc hiện có và `LifeWorkspace.set` cho công cụ. Giữ phạm vi chủ sở hữu, xung đột và lựa chọn đồng bộ từng công cụ. Không mở thêm quyền đồng bộ. Kiểm tra dung lượng Checklist và bản ghi nguồn trước khi viết; từ chối bản nguồn đã đổi kể từ lúc mở phần nhập. ID tạo mới ổn định theo lượt/mục/nội dung để thử lại không tạo trùng.

Chỉ ghi liên kết sau khi công cụ báo lưu thành công. Nếu công cụ lưu được nhưng liên kết lỗi, giữ kết quả chờ ghi liên kết và thử lại phần liên kết; không tạo lại kết quả. Lỗi hiển thị tại mục và giữ nội dung đang nhập. Thông báo lưu trên thiết bị, đang đồng bộ và lỗi đồng bộ được phân biệt.

## Kiểm tra

`tests/checklist-outcomes.test.mjs` kiểm tra các kết quả thực tế, dấu tích cũ, xác nhận trực tiếp, lựa chọn ngày Việt Nam, lượt lịch lặp, chống trùng, bản nguồn thay đổi, dung lượng, ghi chú/sao lưu và phạm vi chuyến/phòng.

`tests/checklist-outcomes-ui.test.mjs` render cả tám dạng nhập và kiểm tra điều khiển hành động, kết quả còn chờ/mất nguồn, cùng mở đúng bản ghi chỉ sau khi bấm.

Chạy toàn bộ kiểm thử hiện có và TypeScript; xây dựng và kiểm tra gói xuất bản trước khi triển khai. Không có kiểm tra trực tiếp trên iPhone trong môi trường này.

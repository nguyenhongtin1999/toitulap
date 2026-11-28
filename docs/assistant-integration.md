# Cò Vàng: dữ liệu, điều hướng và tích hợp AI

Cò Vàng dùng giao diện mới và một lớp ngữ cảnh chỉ đọc để hỗ trợ theo bản ghi thực tế. Luồng trò chuyện thông thường chạy bằng nội dung và quy tắc trong ứng dụng. Riêng phần phân tích checklist có adapter kiểm tra quyền Plus/Pro hoặc Admin đã xác minh phía máy chủ. Theo yêu cầu hiện tại, chưa có dịch vụ thì trả bản phân tích giả lập từ đúng lượt, có nhãn rõ ràng và nút thích/không thích/làm lại; có dịch vụ thì cần đồng ý trước khi gửi OpenAI. Admin có quyền tương đương Pro, thành viên khác cần gói còn hiệu lực; xem [Phân tích checklist](checklist-ai-20261009.md). Header, Dynamic Island, điều hướng, dữ liệu và lịch sử trò chuyện hiện có được giữ.

## Các lớp đã triển khai

- `assistant-catalog.mjs`: danh mục 26 mini app cùng Checklist, Tiện ích, Âm nhạc, Thư viện, Cài đặt và Thông báo. Danh mục xác định tên, tình huống, nhóm dữ liệu và hành động mở được phép.
- `assistant-context.mjs`: ảnh chụp dữ liệu của chủ tài khoản đang mở, giờ Việt Nam, các nguồn, căn cứ, số đếm và gợi ý. Không tự đọc storage, sửa bản ghi hoặc gọi mạng.
- `assistant-daily.mjs`: dùng chung `rhythmContext` và `rhythmCountdown` với Hôm nay để chọn khung giờ, lịch sinh hoạt riêng và tối đa ba lựa chọn có thể mở ngay. Chỉ giữ mô hình hiển thị tối thiểu, không sao chép toàn bộ lịch sinh hoạt hoặc khảo sát.
- `assistant-records.mjs`: tìm tên bản ghi theo yêu cầu đọc rõ ràng như “Tìm việc nộp hồ sơ thực tập” hoặc “Xem bữa bánh bao”. Đối chiếu tối đa ba kết quả từ những nguồn được bật, không tự chọn một mục khi trùng tên.
- `assistant-engine.mjs`: câu trả lời có tiêu đề, tối đa bốn bước, căn cứ và hành động tiếp theo. Lựa chọn tổng quát được ghi là gợi ý; dữ liệu chưa có, bị tắt, chưa tải hoặc xung đột không được suy thành hoạt động đã diễn ra.
- `assistant-navigation.mjs`: kiểm tra hành động và đối chiếu ID với bản ghi còn tồn tại trước khi mở nội dung. Việc bị xóa mở trang công cụ thông thường. Các mini app dùng luồng trở về sẵn có.
- `assistant-conversation.mjs`: nối các câu ngắn đã hỗ trợ như “Bước tiếp theo là gì?”, “Vì sao chọn việc này?”, “Cập nhật lại”, “Mang đi” với câu chuyện của cuộc trò chuyện hiện tại. Nút dưới một câu trả lời cũ dùng nhánh của chính câu trả lời đó. Câu hỏi rõ một chủ đề mới thay thế chủ đề cũ; không dùng các cuộc trò chuyện khác làm ngữ cảnh.
- `assistant-protocol.mjs` và `assistant-provider.ts`: hợp đồng yêu cầu/phản hồi cho API tương lai, kiểm tra nguồn và thời điểm ngữ cảnh, hỗ trợ hủy yêu cầu.
- `CoachWorkspace`: tám cách hỗ trợ, gợi ý thực tế, câu trả lời có cấu trúc, bản chuẩn bị có thể sửa, lịch sử và kết nối ứng dụng.

## Phạm vi dữ liệu hiện tại

| Nhóm người dùng có thể tắt | Dữ liệu tham chiếu |
| --- | --- |
| Việc, lịch & Checklist | Việc được đưa vào kế hoạch, ngày dự kiến, lời nhắc tới mốc, tiến độ lượt kiểm tra hiện tại; số ghi chú đang giữ. |
| Các công cụ đời sống | Bảng tiền tự nhập, khoản chưa đánh dấu trả, danh sách mua, bữa dự kiến, đồ đang có, trạng thái soạn đồ, bước dọn nhà, sự hiện diện của bản nháp Soạn lời, mốc giấy tờ, phòng và bàn giao đã ghi; hẹn giờ giặt, quy ước ở ghép và số phiếu sự cố đang giữ. |
| Hoạt động & lựa chọn | Hoạt động đã xác nhận trong ngày, trả lời khảo sát, nhãn cảm nhận, lượng nước tự ghi, cách hỗ trợ hiện tại, số mục đã lưu, trạng thái và số bài nhạc. Tắt sử dụng lịch sử hoạt động trong hồ sơ ngăn việc dùng lịch sử và khảo sát để cá nhân hóa; bản ghi hiện tại vẫn tuân theo công tắc nhóm. |
| Bạn bè & nhóm | Chỉ số hoạt động và bài mới từ API cộng đồng hiện có, thuộc phạm vi tài khoản được phép xem; chỉ dùng kết quả còn mới và không lỗi. |

Tất cả trang đều có đường mở trực tiếp, nhưng những công cụ chỉ giữ bản tạm trong lượt mở như Mặc gì, Đi lại, phiếu khám chưa có dữ liệu lưu chung để Cò Vàng đọc lại. Giao diện ghi rõ khi chưa có bản ghi. Không tạo dữ liệu mẫu để giả làm trạng thái người dùng.

Nội dung nhật ký riêng, toàn văn bản nháp tin nhắn, số giấy tờ, ghi chú giấy tờ, danh bạ, tên bạn bè, nội dung bài đăng, tệp đính kèm và thông tin đăng nhập không được đưa vào ngữ cảnh. Các con số là bản ghi trong app, không phải số dư ngân hàng, đo lường sức khỏe hay hoạt động ngoài đời được tự xác minh.

## Thao tác và bảo toàn dữ liệu

`open_app` chỉ điều hướng. `prepare_action` tạo bản có thể sửa qua SmartStart hiện có: việc, ghi chú, lời nhắc, mua sắm, soạn đồ, dọn nhà, chia tiền hoặc soạn lời. Người dùng phải bấm xác nhận để lưu; soạn lời chỉ chuẩn bị để sao chép và tự gửi. Không có quyền tự gửi tin, mua hàng, chuyển tiền hoặc xóa dữ liệu.

Lịch sử dùng tiếp khóa `ttl-os-coach-history-v1`, giới hạn cũ và cơ chế đồng bộ tài khoản hiện có. Phần căn cứ cùng lựa chọn nhóm dữ liệu là trường bổ sung tương thích. `replyTo` tùy chọn trên tin người dùng lưu ID câu trả lời được chọn; bộ nối lần theo các câu trả lời trước trong cùng cuộc trò chuyện, kể cả sau khi tải lại. Nếu câu cha không còn trong giới hạn lịch sử, hỏi lại thay vì lấy nhầm một chủ đề khác. Đổi chủ tài khoản chặn ngữ cảnh cũ; bản xung đột không được dùng làm căn cứ cho phần liên quan. Bản ghi đã lưu trước khi tắt một nhóm vẫn nằm trong lịch sử, đúng thông báo trong giao diện.

Tiến độ kế hoạch lấy từ những bước thật còn giữ, gộp theo ID lần nhập riêng. Bước đã xóa không tính vào tổng; bước tạm cất không được tự mở lại; ghi chú riêng của bước không vào ngữ cảnh. Dùng lại `taskPlanMeta` để giữ ý nghĩa của các mẫu cũ và tên người dùng đã sửa. Câu hỏi tiếp nối đối chiếu lại dữ liệu hiện tại, kể cả khi bước đang nói tới đã hoàn thành hoặc thay đổi ngày. Bản chuẩn bị đang mở được giữ khi người dùng hỏi thêm; câu hỏi mơ hồ không tạo lại một bản chuẩn bị mới.

`detail.progress` là trường tùy chọn tương thích trong `ttl-assistant.v1`. Các số đếm phải hợp lệ và phản hồi từ provider phải khớp kế hoạch trong những căn cứ đã cho phép. Nút “Rà lại dữ liệu” tạo câu trả lời mới từ bản ghi hiện tại; không ngầm kết nối AI hay tự đánh dấu hoàn thành. Bộ nối câu ngắn là quy tắc cục bộ, không phải khả năng hiểu ngôn ngữ tự do của một mô hình AI.

“Lúc này nên chọn gì?” hiển thị các thẻ lựa chọn ngay trong câu trả lời. Khung giờ dùng giờ Việt Nam, có xét giờ thức dậy, ca đêm và khoảng ngủ người dùng đã lưu nếu nguồn được bật. Lựa chọn bữa ăn đối chiếu đúng buổi và trạng thái đã ăn; bản ghi bữa chính vẫn được ưu tiên trong giới hạn căn cứ khi có nhiều bữa phụ. Ý định buổi tối không được đếm thành hoạt động đã hoàn thành. Lựa chọn khảo sát chỉ dùng khi bật lịch sử và nhóm Hoạt động & lựa chọn; xác nhận ở thời điểm sau chưa được dùng cho câu trả lời hiện tại.

“Trước khi ra ngoài cần nhớ gì?” gom tối đa ba mục từ giờ bắt đầu/lời nhắc thực, món đang soạn và mốc giấy tờ. Khoảng thời gian còn lại được ghi rõ tại lúc trả lời, không phải đồng hồ cập nhật trực tiếp; “Cập nhật lại” tính lại từ dữ liệu mới. Không tự đoán giờ đi làm, giao thông, giá món ăn, địa điểm hay hoạt động chưa ghi. Thẻ chỉ mở công cụ/bản ghi; không tự thêm việc, xác nhận đã xếp đồ hoặc phát nhạc.

`detail.choices` là trường tùy chọn tương thích: tối đa ba thẻ gồm tiêu đề, mô tả, hành động đã đăng ký và nguồn nằm trong `detail.sourceIds`. Nguồn trống được ghi “Gợi ý”; nguồn có dữ liệu được ghi “Từ bản ghi”. `context.daily` cho API tương lai được loại nếu nguồn cá nhân hóa không nằm trong yêu cầu. Xác nhận bữa ăn/ý định tối chỉ gửi khi nguồn Nhật ký được phép; mốc hẹn chỉ gửi khi nguồn của mốc được phép. Provider không được trả ID bản ghi ngoài những căn cứ, bước kế hoạch hoặc mốc hẹn đã cho phép, kể cả trong thẻ lựa chọn.

## Tìm và hỏi tiếp về bản ghi đã lưu

Tìm theo tên hỗ trợ Việc/kế hoạch, lời nhắc, bữa ăn/đồ ăn đang có, món đang soạn, giấy tờ còn giữ và khoản chi. Chỉ tìm trong tên và đọc các trường trạng thái tối thiểu. Không tìm nội dung nhật ký, ghi chú riêng, toàn văn bản nháp, số giấy tờ, nơi cất hoặc tệp đính kèm. Kế hoạch dùng metadata đã xác minh, bao gồm footer nguồn của mẫu cũ, để giữ tiến độ đúng nghĩa.

Yêu cầu đọc có tiền tố “Tìm”, “Xem”, “Mở”, “Tra cứu” hoặc “Đối chiếu”, kèm loại mục và tên cụ thể hoặc tên trong dấu nháy. Tìm có thể không phân biệt dấu tiếng Việt. Không hiểu ngôn ngữ tự do, không tìm ngữ nghĩa bằng AI, không tạo mục mới nếu không có tên khớp. Yêu cầu tạo/sửa vẫn dùng luồng bản chuẩn bị cũ. Tình huống nguy hiểm và ranh giới thao tác giữ ưu tiên hiện tại.

Kết quả cho biết đúng ngày và trạng thái tự ghi, gồm việc đã xong/tạm cất, bữa đã ăn/dự kiến, lời nhắc đã tắt và khoản đã đánh dấu trả. Không gộp hai bản ghi cùng tên. Nếu có nhiều hơn ba kết quả, hiển thị ba và mời thêm từ đặc trưng; yêu cầu “Ngắn hơn” vẫn giữ các lựa chọn để tránh ngầm chọn mục đầu tiên. Tìm tên kế hoạch gộp theo ID từng lần nhập, không gộp hai lần có cùng tên. Tìm tên một bước mở chính bước đó, giữ tiến độ toàn kế hoạch.

Khi câu trả lời chỉ có một bản ghi, câu hỏi tiếp nối dùng ID đó. Đổi tên vẫn đọc đúng mục; xóa hoặc loại khỏi danh sách đang mở trả trạng thái không còn tìm được, không thay bằng mục cùng tên. Nút dưới câu trả lời cũ giữ nhánh tương ứng, kể cả sau khi tải lại lịch sử. Tắt nguồn, xung đột và đổi chủ tài khoản chặn việc dùng lại nội dung cũ. Chỉ điều hướng; không tự khôi phục lời nhắc, đánh dấu hoàn thành, trả tiền hoặc sửa dữ liệu.

Các kết quả tìm được đặt trước trong giới hạn căn cứ hiện tại (48 cho app, 16 cho yêu cầu API). `lookup` chỉ là mô hình tạm khi gửi câu hỏi, không thêm khóa storage/schema và không gửi toàn bộ chỉ mục dữ liệu tới provider. API tương lai tiếp tục nhận căn cứ từ các nguồn được chọn và kiểm tra ID phản hồi qua hợp đồng hiện có.

Khi có nhiều kết quả, mỗi thẻ có hai nút riêng: “Hỏi Cò Vàng” chọn bản ghi để trao đổi trong hội thoại, và nút mở công cụ. `assistantRecordSelection` lấy lại hành động từ câu trả lời được chỉ định, kiểm tra kiểu mục/nguồn và chỉ số 0–2. Mỗi lựa chọn lưu `selectedChoice` cùng `replyTo` trên tin nhắn người dùng; đây là tham chiếu đến thẻ đã hiển thị, không phải quyền đọc một ID tự nhập. Câu trả lời đọc lại nguồn hiện tại theo ID, không dùng lại trạng thái/tiêu đề trên thẻ cũ. Đổi tên, đánh dấu xong, tắt nguồn, xung đột, đổi tài khoản hoặc xóa mục đều được đối chiếu lại. Nếu mục đã xóa, các lượt hỏi tiếp vẫn giữ tham chiếu đã chọn, không chuyển sang bản cùng tên. Nếu câu trả lời gốc không còn trong lịch sử, yêu cầu chọn/tìm lại thay vì suy ra từ tên. Câu hỏi về chủ đề mới bỏ lựa chọn trước đó.

Yêu cầu API tương lai có `context.focusFactId` tùy chọn, chỉ trỏ đến căn cứ thực sự nằm trong `context.facts` của các nguồn được phép và mục đang được đối chiếu. Tin nhắn có tiêu đề tự tạo từ lựa chọn được loại khỏi ngữ cảnh API khi nguồn của thẻ không được chọn hoặc câu trả lời gốc không còn. Không gửi toàn bộ thẻ/ID chọn hay bổ sung API bên ngoài. Khóa lịch sử cũ và các tin nhắn chưa có `selectedChoice` vẫn tương thích.

## Kết nối API ở giai đoạn sau

1. Thêm adapter phía máy chủ thực hiện `AssistantProvider.generate(request, {signal})`. Khóa API thuộc cấu hình bí mật phía máy chủ, không được đưa vào bundle trình duyệt hoặc repository.
2. Thêm lựa chọn đồng ý riêng cho việc gửi nội dung tới dịch vụ AI. Các công tắc đọc dữ liệu trong app hiện tại không thay cho sự đồng ý này. Xác thực tài khoản phía máy chủ; không tin owner hay quyền ghi do mô hình trả về.
3. Lấy ngữ cảnh mới ngay khi gửi và gọi `createAssistantRequest`. Hợp đồng `ttl-assistant.v1` giới hạn tin nhắn 500 ký tự, tối đa tám lượt hội thoại, 16 căn cứ và các nguồn được chọn còn sử dụng được. Câu trả lời cũ dựa vào nguồn đã tắt hoặc không được chọn, và câu trả lời cũ không rõ nguồn, bị loại khỏi hội thoại gửi đi. Văn bản do người dùng chủ động nhắn cần nằm trong phạm vi đồng ý gửi tới AI.
4. Gọi `runAssistantProvider`. Hủy khi đổi chủ tài khoản, rời cuộc trò chuyện hoặc gửi yêu cầu mới; chỉ nhận phản hồi khớp ngữ cảnh đã gửi. Hiển thị rõ đang chờ, lỗi, thử lại; không biến lỗi thành câu trả lời có vẻ đã dùng AI.
5. Sau kiểm tra phản hồi, chỉ hiển thị hành động được đăng ký. Kiểm tra lại bản ghi và chủ tài khoản ngay lúc người dùng mở hoặc xác nhận. API không có quyền thực hiện thao tác ghi ngoài luồng xác nhận hiện có.
6. Muốn đọc thêm dữ liệu: bổ sung nguồn tối thiểu và trạng thái vào builder, gán công tắc nhóm, kiểm tra phạm vi tài khoản, dữ liệu trống, xung đột, dữ liệu nhạy cảm và điều hướng. Không đưa toàn bộ LifeValues hoặc storage vào prompt.

## Kiểm tra

### Chỉnh sửa và xác nhận bản chuẩn bị — 08/10/2026

Form dùng `quickPreparationErrors` để ghi hướng dẫn ngay cạnh ô chưa hợp lệ và gắn `aria-invalid`/`aria-describedby` với ID riêng của mỗi form. Lưu bị chặn khi nội dung trống, ngày/giờ sai, số người/số ngày không nguyên hoặc vượt giới hạn, tên món/bản nháp quá dài hay góc Nhà không có trong danh sách. Ngày dự kiến của Việc vẫn tùy chọn; hóa đơn 0đ vẫn là số tiền hợp lệ. Giới hạn tên chuyến đồng bộ 80 ký tự với định dạng lưu; xác nhận Soạn đồ và Lịch dùng cùng kiểm tra trường. Kiểm tra bản trùng, dung lượng, xung đột và chủ tài khoản hiện tại vẫn chạy ở luồng lưu cũ.

Trong Trợ lý, phần xác nhận có icon và tên công cụ sẽ giữ nội dung; các nút xếp một cột, nút tải ở cạnh sao chép. Soạn lời/Chia tiền ghi lưu là tùy chọn; thao tác chính vẫn là sao chép. Nhà dùng nhãn “Chọn & mở các bước” để mô tả việc xác nhận góc dọn. Sửa một ô xóa lỗi/biên nhận cũ và vô hiệu hóa kết quả clipboard đang chờ của bản trước. Cảnh báo từ việc phân tích ngày/giờ chỉ được bỏ khi sửa trường lịch, như hành vi cũ; không tự dùng ngày mặc định để bỏ qua câu nhập không hợp lệ.

Kiểm tra phản hồi từng trường, biên lưu 80/150 ký tự, số tiền 0đ, tám loại form hợp lệ và tám form thiếu/sai dữ liệu; React phía máy chủ kiểm tra hướng dẫn có đích mô tả, trạng thái nút, bản nháp được giữ và biên nhận đã lưu. Không tự ghi, điều hướng hay gửi tin khi render/mở lại. Chưa xác nhận bố cục, bàn phím và thao tác trên iPhone thật vì URL xem trước bị chính sách chặn.

### Nguồn của câu trả lời và dữ liệu hiện tại — 08/10/2026

Mỗi câu trả lời có phần “Nguồn tham chiếu” thu gọn. Khi mở, phần này ghi đầy đủ ngày/giờ trả lời theo giờ Việt Nam, giữ danh sách nguồn đã lưu cùng câu trả lời và ghi rõ các trạng thái bên dưới là hiện tại. Có bản ghi, chưa có dữ liệu, tắt tham chiếu, xung đột, chưa cập nhật và đang mở được trình bày riêng. Trạng thái mới không được diễn giải thành trạng thái dữ liệu tại thời điểm câu trả lời cũ. Công cụ không có nguồn đọc dùng mô tả biên soạn sẵn trong catalog.

`coach-sources.mjs` chỉ tạo mô hình hiển thị tối đa sáu công cụ hợp lệ; hành động lấy từ catalog. Dữ liệu đang mở, đã tắt hoặc bị chặn không hiển thị summary cũ. Nút mở công cụ vẫn dùng điều hướng chỉ đọc hiện có. Nút “Cập nhật câu trả lời này” gửi yêu cầu cập nhật vào nhánh của đúng câu trả lời được chọn, với ngữ cảnh mới và các quyền hiện tại; không hiện cho bản chuẩn bị, không tự gửi khi mở phần nguồn và không ghi bản mới vào công cụ.

Phần nguồn đã mở giữ theo cuộc trò chuyện/chủ tài khoản trong cache phiên. Không thêm snapshot dữ liệu hoặc trạng thái giao diện vào lịch sử lưu hay hợp đồng AI. Kiểm tra gồm sáu trạng thái nguồn ở cả Sáng/Tối, ngày của câu trả lời cũ, ẩn summary khi dữ liệu chưa sẵn sàng/đã tắt, các đích mở hợp lệ, cập nhật theo nhánh và mở lại phiên. Chưa xác nhận bố cục trực quan hoặc thao tác trên iPhone thật vì URL xem trước bị chính sách chặn.

### Bắt đầu và chọn cách hỗ trợ — 08/10/2026

Màn hình bắt đầu ưu tiên hai gợi ý đầu; các lựa chọn chung bổ sung ở disclosure “gợi ý khác” bản địa. Nhắc việc từ `context.alerts` khi dữ liệu đã sẵn sàng, gợi ý Sự Cố/Sức khỏe và gợi ý có icon an toàn luôn ở ngoài phần thu gọn, kể cả khi đứng sau hai mục đầu. `coach-start.mjs` chỉ chia phần trình bày, giữ nguyên thứ tự trong từng phần, nội dung, nguồn và prompt; không chọn hộ, gửi câu hỏi hoặc ghi bản mới.

Tám cách hỗ trợ có mô tả ngắn, icon riêng và nhãn Đang chọn cạnh mục hiện tại. ID, prompt và hành vi chế độ giữ nguyên. Đổi cách hỗ trợ đặt lại phần gợi ý bổ sung về thu gọn; khi bắt đầu cuộc mới, bộ chọn đóng như trước. Phần gợi ý đã mở giữ trong cùng cache giao diện theo cuộc trò chuyện/chủ tài khoản, không thêm vào lịch sử lưu hoặc yêu cầu AI. Bố cục, font và disclosure dùng cùng biến màu Sáng/Tối của Trợ lý.

Kiểm tra giữ đủ prompt và thứ tự, nhắc việc thật ở vị trí sau, không thu gọn nội dung an toàn, trạng thái chưa sẵn sàng, danh sách ngắn và mở lại phiên. React phía máy chủ kiểm tra tám mô tả, nhãn lựa chọn, nội dung mở rộng và nhắc khoản tới ngày. Chưa xác nhận bố cục trực quan hoặc thao tác disclosure trên iPhone thật vì URL xem trước bị chính sách chặn.

### Chọn công cụ trong Trợ lý — 08/10/2026

Danh sách 31 công cụ được gom theo bảy nhóm hiện có, với icon thật của ứng dụng và các hàng gọn trong cùng nhóm. Kết quả cuộn trong vùng riêng có tên cho trình đọc màn hình; ô tìm kiếm, nhóm lọc và số kết quả ở phía trên, không kéo dài theo toàn bộ danh sách. Dùng cùng biến màu Sáng/Tối và font tối thiểu 14px cho nội dung cần đọc. Nút đóng hoặc Escape trả focus về nút mở công cụ; Escape trong quá trình ghép chữ hoặc ở select bản địa được giữ cho điều khiển đó.

`coach-tools.mjs` chỉ tìm trong tên/mô tả/từ khóa biên soạn sẵn. Các từ không cần đúng thứ tự; hỗ trợ tiếng Việt không dấu, dấu câu và khoảng trắng. Không tìm ghi chú, nhật ký hay các bản ghi riêng. Kết quả dùng đúng hành động allowlist của catalog. Chỉ các trạng thái đang mở, thiếu số liệu mới, tắt tham chiếu hoặc cần chọn bản lưu có thêm nhãn; tắt dữ liệu không khóa việc mở công cụ.

Vị trí cuộn kết quả giữ cùng bộ lọc trong bộ nhớ phiên, theo cuộc trò chuyện/chủ tài khoản. Đổi tìm kiếm hoặc nhóm lọc cuộn lại đầu; rời công cụ rồi quay lại giữ vị trí đã xem. Sự kiện cuộn từ panel đã đóng không đặt lại vị trí. Không thêm dữ liệu vào lịch sử lưu, storage hoặc yêu cầu AI. Kiểm tra tìm kiếm, đủ 31 đích, nhóm lọc, các trạng thái nguồn và cache phiên; React phía máy chủ kiểm tra cấu trúc điều khiển. Chưa xác nhận bố cục trực quan hoặc thao tác cuộn/focus trên iPhone thật do URL xem trước bị chính sách chặn.

### Biên nhận và nơi đến sau khi lưu — 08/10/2026

Bản chuẩn bị ghi rõ “Chưa lưu · bạn có thể sửa”; bản đã xác nhận có nhãn tên công cụ và dấu kiểm. Sao chép Soạn lời không được diễn giải thành gửi tin hoặc lưu bản nháp; sao chép bảng chia tiền không được diễn giải thành lưu vào Ví. Kết quả clipboard đến muộn không ghi đè trạng thái sau khi đã lưu, hoàn tác, chuẩn bị bản khác hoặc rời form.

`quick-receipt.mjs` tạo các đường dẫn nằm trong allowlist hiện có. Lời nhắc và việc nhận ID đúng từ thao tác lưu thành công; nút mở lại chuyển tới mục đó qua bộ điều hướng đối chiếu dữ liệu sống. Đổi tên không làm mất đích; xóa mục thì mở trang chung, không tạo lại hoặc chọn mục khác cùng tên. Nhà mở các bước của góc vừa xác nhận khi lưu & mở; lần mở lại dùng góc đang chọn trong dữ liệu sống để seed điều hướng sẵn có không chọn lại góc cũ. Khi góc/chế độ đã thay đổi, biên nhận báo rõ nút mở lựa chọn hiện tại. Ví mở bảng chia tiền; Soạn lời mở bản nháp hiện có mà không gán lại tình huống. Ghi nhanh, Cần mua và Soạn đồ mở công cụ tương ứng.

Đường dẫn biên nhận chỉ giữ trong bộ nhớ phiên theo cuộc trò chuyện/chủ tài khoản như bản chuẩn bị đang chỉnh. Mở lại không ghi dữ liệu; hoàn tác và chuẩn bị bản khác bỏ đường dẫn cũ. Không đổi định dạng lịch sử, quyền đọc nguồn, cơ chế đồng bộ hay yêu cầu AI. Kiểm tra gồm tám loại bản đã lưu, ID thật sau thao tác lưu, đổi tên/xóa, fallback an toàn, biên nhận sao chép và 13 trạng thái render form. Chưa xác nhận bố cục trực quan hoặc thao tác trên iPhone thật do URL xem trước bị chính sách chặn.

### Hội thoại dài và thứ bậc hành động — 08/10/2026

Câu trả lời mới nhất hiển thị đầy đủ; câu cũ có thể thu gọn theo tiêu đề và thời điểm tạo theo giờ Việt Nam, có cả năm. Disclosure dùng `details/summary` bản địa, không có nút lồng trong summary. Nội dung, lựa chọn, nguồn, bản chuẩn bị và các nút hỏi tiếp vẫn được giữ bên trong, cùng tham chiếu nhánh hiện có. Câu sự cố, hành động mở Sự Cố/Sức khỏe và bản chuẩn bị đang mở không tự thu gọn.

Các câu đã mở lại được giữ bằng ID trong trạng thái giao diện của phiên hiện tại, tách theo cuộc trò chuyện/chủ tài khoản như bộ lọc công cụ; không thêm dữ liệu vào lịch sử lưu hay yêu cầu AI. “Xem bản chuẩn bị” là thao tác chính khi câu trả lời có bản cần duyệt; nút mở công cụ đi sau, không thay cho xác nhận lưu. Các nút hành động dùng lưới thích ứng và xếp một cột trên màn hình hẹp, cùng biến màu Sáng/Tối của Trợ lý.

React phía máy chủ kiểm tra câu cũ/câu mới, trạng thái mở lại, bản chuẩn bị cũ đang chỉnh, hướng dẫn sự cố và nhánh cũ có đồng thời hành động/bản chuẩn bị. Kiểm tra phiên xác nhận trạng thái mở câu cũ vẫn đi cùng bộ lọc khi quay lại và không nằm trong lịch sử lưu. Chưa kiểm tra trực quan hoặc thao tác disclosure trên thiết bị thật vì URL xem trước bị chính sách chặn.

### Quay lại cuộc trò chuyện — 07/10/2026

Mở một cuộc trò chuyện trong lịch sử cuộn đến câu trả lời gần nhất. Chọn lại cuộc đang mở và mở lại cùng một bản chuẩn bị vẫn tạo yêu cầu cuộn mới. Sau khi rời Trợ lý sang công cụ, các phần đang mở, từ khóa/nhóm tìm công cụ và bản chuẩn bị đang chỉnh được khôi phục trong cùng phiên. Nút quay lại dùng vị trí của chuỗi điều hướng hiện có; mở Trợ lý từ Dock sau Checklist hoặc Tiện ích dùng vị trí riêng của cuộc trò chuyện, không khôi phục chuỗi điều hướng đã thoát. Danh sách công cụ hiển thị số kết quả và có nút xóa bộ lọc.

`coach-session.mjs` chỉ giữ trạng thái giao diện trong bộ nhớ, theo chủ tài khoản và cuộc trò chuyện, tối đa bằng giới hạn lịch sử cộng cuộc mới chưa gửi. Không có khóa lưu mới hay dữ liệu bổ sung vào yêu cầu AI. Đổi chủ tài khoản xóa bộ nhớ và từ chối callback cũ; xóa cuộc trò chuyện hoặc cắt tin nhắn khỏi giới hạn lịch sử cũng bỏ bản chuẩn bị tương ứng. Bắt đầu cuộc mới đặt lại giao diện ngay cả khi đang ở cuộc mới chưa gửi. Tải lại trang mở lịch sử đã lưu với trạng thái giao diện mới.

Thu gọn bản chuẩn bị trong hội thoại giữ nội dung đã chỉnh. Form được khôi phục giữ cả trạng thái đã lưu và lỗi gần nhất; việc mở lại không thực hiện thao tác ghi. Riêng Lưu & mở Soạn đồ/chọn góc Nhà ghi nhận trạng thái trước khi điều hướng để tránh việc unmount làm mất biên nhận. Hoàn tác vẫn đối chiếu dữ liệu hiện tại theo các điều kiện sẵn có trước khi ghi.

Kiểm tra bổ sung gồm chuyển công cụ và quay lại, trở về từ hai trang Home qua Dock, tách trạng thái từng cuộc trò chuyện, đổi chủ tài khoản/callback cũ, xóa/cắt lịch sử và giới hạn bộ nhớ. React phía máy chủ kiểm tra bộ lọc được khôi phục và năm trạng thái bản chuẩn bị (đang chỉnh, đã lưu, Soạn đồ/Nhà đã lưu, lỗi lưu); ngữ cảnh cô lập từ chối mọi thao tác ghi khi khôi phục. Chưa xác nhận bố cục trực quan hay tương tác trên thiết bị thật vì URL trình duyệt xem trước bị chính sách chặn.

### Lịch sử và nhập tin — 07/10/2026

Lịch sử mở trong sheet theo cùng bảng màu Sáng/Tối của Trợ lý. Nút trò chuyện mới, tìm kiếm và số kết quả được giữ phía trên vùng cuộn. Các cuộc trò chuyện được nhóm theo ngày Việt Nam (Hôm nay, Hôm qua, 7 ngày gần đây, Trước đó); cuộc đang mở có nhãn riêng. Chọn, hủy/xác nhận xóa và đóng sheet giữ vòng focus bàn phím.

`coach-history-view.mjs` tạo chỉ mục tạm từ các tin nhắn còn được giữ, gồm cả các bước và lựa chọn đã hiển thị. Tìm kiếm không phân biệt dấu tiếng Việt, hỗ trợ chữ Đ viết hoa và hiện đoạn chứa từ khóa. Không thêm khóa dữ liệu, không lập chỉ mục bản nháp chưa gửi, không tìm sang ứng dụng khác và không sửa bản ghi khi tìm. Các giới hạn, định dạng lịch sử và đồng bộ tài khoản hiện có được giữ.

Ô nhập hiển thị số ký tự từ 400/500. Trên thiết bị có con trỏ cảm ứng, Enter giữ xuống dòng; trên bàn phím máy tính, Enter gửi và Shift+Enter xuống dòng. Gửi bằng bàn phím tuân cùng điều kiện sẵn sàng như nút Gửi, và tránh gửi trong quá trình ghép chữ.

`coach-dictation.mjs` sở hữu riêng callback của mỗi phiên micro. Gửi tin, đổi cuộc trò chuyện, mở lịch sử, rời Trợ lý, đổi tài khoản hoặc khóa màn hình sẽ hủy phiên cũ. Kết quả đã xếp hàng của phiên bị hủy không được chèn vào bản nháp mới. Lỗi mở micro đồng bộ được xử lý; dừng micro thủ công vẫn nhận phần lời nói cuối trước khi kết thúc.

Kiểm tra bổ sung gồm tìm một tin nhắn ở giữa sau khi tải lại lịch sử, nhóm ngày qua nửa đêm Việt Nam/đổi tháng, callback micro đến muộn và lỗi mở micro. Các trạng thái render Trợ lý, nhóm lịch sử, ô nhập và các liên kết ứng dụng được kiểm tra cùng TypeScript và bản dựng. Trình duyệt kiểm tra không mở được URL xem trước do chính sách URL; chưa xác nhận bố cục trực quan hay bàn phím/micro trên iPhone thật trong đợt này.

`assistant-context.test.mjs` kiểm tra dữ liệu thật, bản trống, phạm vi đọc, bản xung đột, điều hướng, ranh giới thao tác và tương thích lịch sử. `assistant-conversation.test.mjs` kiểm tra tiến độ kế hoạch, các lần nhập riêng, bước đã xóa/tạm cất/hoàn thành, nhánh câu trả lời cũ sau khi tải lại, câu hỏi tiếp nối, tắt nguồn dữ liệu và giữ bản chuẩn bị. `assistant-daily.test.mjs` kiểm tra các khung giờ, ca đêm, giờ sinh hoạt riêng, bữa đã ăn, ý định tối, mốc hẹn và hành động trước khi ra ngoài, nguồn bị tắt/xung đột cùng tương thích lịch sử. `assistant-records.test.mjs` kiểm tra tìm theo tên, tiếng Việt, kế hoạch, trùng tên, dữ liệu nhạy cảm, quyền đọc, đổi tên/xóa và nhánh lịch sử. `assistant-ui.test.mjs` dựng React phía máy chủ cho các trạng thái vào trang, hội thoại, lựa chọn theo giờ/tìm bản ghi, tiến độ và bản chuẩn bị; kiểm tra đường asset, cấu trúc điều khiển, mở đúng thẻ và hợp đồng provider/hủy yêu cầu. Đây là kiểm tra ngữ nghĩa, không thay cho kiểm tra bố cục trực tiếp trong trình duyệt.

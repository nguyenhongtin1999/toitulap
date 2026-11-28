# Đợt phát triển đầu tiên · Tôi Tự Lập

Ngày: 28/09/2026. Bản nền đã xác nhận: Site v62, commit `72d2eae31e5b70e0039bd90138fefabdc201961d`. Đây là đợt triển khai đầu theo kế hoạch, không phải nghiệm thu toàn bộ năm chặng.

## Phạm vi bàn giao

| Phần | Đã triển khai | Phần tiếp theo |
|---|---|---|
| Nguồn nội dung | 24 mục có canonical ID, trích đoạn và dòng nguồn trong kho biên tập; 8 mục riêng được đưa vào app | Biên tập/duyệt 16 bản nháp còn lại, rà nội dung Sự Cố cũ |
| Soạn đồ nhanh | Thời lượng 1–30 ngày, mục đích/thời tiết tùy chọn, ba vòng, sáu trạng thái, sửa/thêm/bỏ/khôi phục, hoàn tác, xác nhận đủ để đi | Nhiều chuyến lưu song song, các lớp nhu cầu chuyên biệt sau duyệt |
| Soạn lời | Bốn tình huống, hai giọng, xem trước gợi ý, sửa bản nháp, sao chép; không gửi tin nhắn | Bộ mẫu riêng và theo dõi lời hẹn |
| Dọn một vùng | Bốn vùng, bản nhẹ, tích bước, tiêu chí đủ xong và xác nhận kết quả, lưu tiếp | Thử người dùng để tinh chỉnh thời lượng/năng lượng |
| Khám phá | Tám bài, tìm kiếm có/không dấu, lọc nhóm, lưu bài, checklist, danh sách mua đồ chỉnh được, mở công cụ đúng tình huống | Router 100 ca, cá nhân hóa, mở rộng 24 bài |
| Việc | Handoff có sửa/chọn/xác nhận, chống bấm lặp, thông báo kết quả và hoàn tác | Luồng Việc đầy đủ sửa/hoãn/xóa, mục tiêu 7 ngày |
| Dữ liệu | Bản thiết bị theo chủ sở hữu, đồng ý đồng bộ theo từng nhóm mới, kiểm tra trên server, xuất/xóa cập nhật | Chính sách đồng bộ cho tất cả khóa cũ, phục hồi JSON có xem trước, xóa danh tính Firebase |

Tám bài: HOME-01, HOME-02, FOOD-01, FOOD-02, WORK-01, WORK-02, TALK-01, LEARN-01. `content/guides.ts` là danh mục duy nhất được import vào giao diện mới. `content/editorial-catalog.json` giữ nguồn đầy đủ nhưng không import vào client. Trạng thái `reviewed_for_stage_2` ghi nhận biên tập kỹ thuật của đợt này, không đại diện cho duyệt chuyên môn y tế/pháp lý.

## Quy trình nội dung

Mỗi bài xuất bản có ID cố định, source ID, version, ngày biên tập, 3 câu đọc nhanh, tối đa 4 bước, bản nhẹ, tiêu chí đủ xong, lưu ý và CTA trỏ đến công cụ/biến thể hợp lệ. Chỉnh ID có thể làm mất liên kết với dấu tích đã lưu, vì vậy giữ ID ổn định khi sửa văn bản.

Chạy `node scripts/validate-content.mjs`; bộ build cũng chạy gate này. Bài thiếu nguồn, chưa qua trạng thái biên tập, trùng ID, thiếu trường hoặc route không hợp lệ sẽ chặn build. Khi xuất bản thêm nội dung phải nâng phạm vi gate và hồ sơ nghiệm thu cùng lúc. Bản cập nhật nguồn 01 vẫn chưa có; không suy diễn.

## Lưu trữ và chuyển dữ liệu

- Khách: bốn nhóm mới chỉ lưu trên trình duyệt. Thành viên: mặc định vẫn chỉ lưu trên trình duyệt, theo ID tài khoản.
- Khóa bản thiết bị: `ttl-life-device-v1:<owner>`. `owner` là `guest` hoặc ID tài khoản app. Đây là phân vùng dữ liệu, không phải mã hóa; người dùng chung hồ sơ trình duyệt có thể truy cập bộ nhớ máy. Đăng xuất không xóa bản này.
- Bốn khóa tài khoản: `ttl-life-packing-v1`, `ttl-life-writing-v1`, `ttl-life-home-v1`, `ttl-life-guides-v1`. `ttl-life-consent-v1` giữ lựa chọn riêng cho từng nhóm. D1 dùng bảng account_data và revision hiện có; không cần migration database mới.
- Bật đồng bộ có bước xác nhận phạm vi. API từ chối ghi nhóm chưa đồng ý. Dừng đồng bộ gửi xóa bản nhóm trên tài khoản, giữ bản thiết bị. Lựa chọn chưa gửi thành công được lưu lại để thử tiếp sau khi mở trang.
- Hai bản khác nhau khi mở trang phải được người dùng lựa chọn; không quyết định từ đồng hồ thiết bị. Khi có thay đổi đồng thời, API vẫn trả 409 thay vì tự ghi đè. Chọn bản tài khoản trong xử lý xung đột cập nhật cả cache thiết bị của nhóm đã đồng bộ, giữ nguyên nhóm riêng chưa đồng bộ.
- Bản nháp tin nhắn cũ được sao chép một lần khi chưa có bản mới. Các món soạn đồ cũ có bước nhập rõ ràng. Tiến độ dọn cũ hiển thị riêng vì bộ bước đã thay đổi. Khóa cũ vẫn giữ nguyên.
- Khi tự chọn nhập dữ liệu khách lúc hoàn tất đăng ký, bản công cụ khách được sao chép sang vùng thiết bị của tài khoản mới; chưa bật đồng bộ nhóm mới.
- Chuyển sang Việc có màn xem trước; màn này nói rõ thành viên sẽ lưu những việc được chọn vào tài khoản theo cơ chế Việc hiện có.
- Xuất dữ liệu tổng gồm dữ liệu tài khoản hiện có và bản công cụ trên thiết bị hiện tại. Xóa dữ liệu app xóa khóa mới trên tài khoản và bản thiết bị hiện tại; không xóa danh tính Firebase, bản riêng trên thiết bị khác hoặc tệp đã tải.

**Giới hạn:** các khóa cũ như tool-state, phiếu Sự Cố và lịch/Việc vẫn dùng chính sách đồng bộ cũ. Đợt này không tuyên bố đã hoàn tất quyền đồng bộ cho mọi phần của app. Bản thiết bị không bảo đảm tải lại toàn bộ website khi mất mạng; chưa có restore JSON tự động. Không gọi đăng nhập thật/SMS hoặc thay DNS, nhà cung cấp, Blaze, ngân sách trong đợt này.

## Kiểm tra và phát hành

- Test mô hình: đổi thời lượng/các lớp gợi ý, giữ sửa/bỏ món, không tự hoàn thành, giọng tin nhắn, kiểm tra định dạng.
- Test D1/API dùng SQLite và phản hồi danh tính Google mô phỏng riêng: đồng ý theo nhóm, hai tài khoản độc lập, từ chối tài khoản giả, xung đột revision, xóa khi dừng đồng bộ.
- Test cache: phân vùng khách/thành viên, chọn bản remote thắng timestamp, giữ nhóm chỉ lưu thiết bị, lưu lựa chọn đồng bộ chưa gửi, export/delete đúng phạm vi.
- Có kiểm tra trực quan màn Khám phá sáng trong khung ứng dụng. Kết nối lại cửa sổ trình duyệt bị chính sách môi trường chặn; chưa xác nhận trọn luồng tương tác mới ở dark mode, bàn phím iOS/Android và đăng nhập thật trên hai thiết bị. Cần thử thực tế các mục này trước khi mở Beta rộng.
- Chạy typecheck, gate nội dung, build production và bộ test hồi quy trước khi xuất bản. Kết quả từng lần nằm trong log phát hành; không coi build thành công là bằng chứng cho các mục thử thực tế còn thiếu.

## Khôi phục

Mốc rollback giao diện: v62 / commit nền ở đầu tài liệu. Dữ liệu cũ không bị đổi schema hoặc xóa. Nếu quay về v62, không gọi xóa dữ liệu mới: giữ bốn nhóm để nâng cấp lại đọc được. Do code v62 không biết khóa mới, cần xuất bản dự phòng trước khi tiếp tục dùng v62 lâu dài và đánh giá thao tác normalize của bản cũ. Không rollback database hoặc xóa tài khoản để khôi phục UI.

## Chặng sau

Ưu tiên kiểm thử trực tiếp các hành trình, sửa phản hồi trước; sau đó hoàn thiện router an toàn, rà Sự Cố/nhóm dữ liệu cũ, mở 16 nội dung còn lại và luồng Việc/mục tiêu. AI thật, push nền, SMS/billing, Plus/Pro và nghiên cứu Beta có các cổng nghiệm thu riêng trong kế hoạch.

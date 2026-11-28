// Ready-to-use checklists and short self-review surveys. A check means the user reviewed the item;
// no financial, medical or account action is performed by this library.
const template=(id,title,description,group,cadence,style,minutes,tool,items)=>({id,title,description,group,cadence,style,minutes,tool,items:items.map((label,i)=>({id:`${id}-${i+1}`,label}))});
const survey=(...args)=>({...template(...args),kind:'survey'});
export const CHECKLIST_SEARCH_ALIASES={
 'life-pulse':'khảo sát nhịp sống kiểm tra bản thân', 'workspace-ready':'khảo sát bàn làm việc',
 'home-ready':'khảo sát nhà phòng trọ', 'spending-pulse':'khảo sát chi tiêu tiền bạc',
 'day-start':'buổi sáng bắt đầu ngày', 'leave-home':'đi làm đi học ra ngoài chống quên',
 'close-day':'buổi tối ngày mai', 'work-start':'đi làm văn phòng công việc',
 'study-session':'đi học ôn thi học tập', 'quick-meal':'nấu ăn ăn uống',
 'weekly-reset':'dọn phòng vệ sinh', 'money-week':'chi tiêu tài chính ngân sách',
 'meal-week':'đi chợ mua thực phẩm', 'weekly-review':'deadline hạn chót',
 'documents-check':'giấy tờ hồ sơ căn cước', 'trip-bag':'du lịch đi công tác hành lý',
 'moving-room':'ra riêng chuyển trọ', 'view-room':'thuê trọ thuê nhà',
 'interview':'xin việc phỏng vấn', 'before-send':'email tin nhắn nộp bài',
 'care-day':'sức khỏe bị mệt ở một mình', 'account-check':'lừa đảo an toàn số',
};
export const CHECKLIST_GROUPS=['Đời sống','Nhà & bếp','Công việc','Tiền bạc','Cá nhân','An toàn'];
export const CHECKLIST_CADENCES={day:'Mỗi ngày',week:'Mỗi tuần',month:'Mỗi tháng',once:'Khi cần'};
export const CHECKLIST_TEMPLATES=[
 template('day-start','Bắt đầu ngày, nhẹ thôi.','Nhớ điều cần nhất trước khi ngày cuốn đi.','Đời sống','day','widget',2,'today',[
  'Xem lịch và chọn một việc quan trọng hôm nay','Kiểm tra món đồ cần mang theo','Chừa một khoảng cho bữa ăn và nghỉ ngơi']),
 template('leave-home','Trước khi ra khỏi cửa','Một lượt nhìn lại, đỡ phải quay về.','Đời sống','day','card',2,'pack',[
  'Chìa khóa, điện thoại và ví đã ở trong túi','Mang giấy tờ hoặc đồ cần cho lịch hôm nay','Kiểm tra vòi nước, bếp và thiết bị cần tắt','Đóng cửa, kiểm tra khóa','Xem thời tiết và cách di chuyển']),
 template('close-day','Khép ngày, mở ngày mai','Cất vài việc nhỏ để sáng mai nhẹ hơn.','Đời sống','day','lined',5,'calendar',[
  'Nhìn lại việc chưa xong, chọn để mai hoặc bỏ','Ghi điều ngày mai cần nhớ','Soạn túi và trang phục cần dùng','Cắm sạc thiết bị ở nơi thoáng, an toàn']),
 template('work-start','Vào việc có điểm bắt đầu','Bớt mở nhiều thứ cùng lúc.','Công việc','day','focus',3,'tasks',[
  'Xem cuộc hẹn và hạn gần nhất','Chọn một kết quả cụ thể cần làm','Mở đúng tài liệu và dụng cụ','Tắt thông báo không cần trong lúc tập trung']),
 template('study-session','Một phiên học có đích','Chuẩn bị vừa đủ để bắt đầu học.','Công việc','day','widget',3,'focus',[
  'Chọn một phần sẽ học trong phiên này','Đặt sẵn tài liệu và chỗ ghi chú','Viết điều muốn hiểu hoặc làm được','Chọn lúc dừng và nghỉ']),
 template('quick-meal','Bữa ăn không cuống','Nhìn đồ đang có rồi mới quyết định nấu.','Nhà & bếp','day','card',3,'meal',[
  'Xem nguyên liệu đang có, ưu tiên món cần dùng sớm','Kiểm tra tình trạng thực phẩm trước khi dùng','Chọn một món vừa với thời gian hiện có','Rửa tay, chuẩn bị dụng cụ sạch','Cất phần còn lại phù hợp sau bữa ăn']),
 template('weekly-reset','Dọn một vòng, nhẹ cả tuần.','Lịch, phòng và vài điều còn lăn tăn.','Nhà & bếp','week','planner',10,'homecare',[
  'Xem lịch tuần tới và các mốc cần nhớ','Chọn một vùng trong phòng để dọn','Kiểm tra đồ giặt và đồ sắp hết','Gom giấy tờ, hóa đơn về một chỗ','Chừa một khoảng nghỉ trong tuần']),
 template('money-week','Tiền tuần này đi đâu?','Một lần kiểm tra trước khi mua thêm.','Tiền bạc','week','widget',5,'money',[
  'Ghi lại những khoản đã chi còn bỏ sót','Xem khoản còn lại cho tuần','Kiểm tra hóa đơn sắp đến hạn','Để riêng khoản thiết yếu theo khả năng','Xem lại món muốn mua: cần ngay hay có thể đợi']),
 template('meal-week','Bếp đủ cho vài bữa','Mua vừa đủ, dùng hết đồ đang có.','Nhà & bếp','week','card',7,'meal',[
  'Kiểm tra đồ trong tủ lạnh và ngăn dự trữ','Chọn vài bữa phù hợp lịch tuần','Ghi món còn thiếu và lượng cần','Sắp đồ cần dùng sớm ra chỗ dễ thấy']),
 template('weekly-review','Tuần tới, đừng ôm hết','Chốt việc cần làm và điều có thể dời.','Công việc','week','newspaper',7,'tasks',[
  'Xem những việc đang dở','Chọn tối đa ba kết quả cần ưu tiên','Ghi hạn và buổi hẹn đã biết','Dời hoặc bỏ một việc không còn cần','Chừa thời gian cho việc phát sinh']),
 template('weekly-rest','Một khoảng cho bản thân','Lịch nghỉ cũng đáng được nhớ.','Cá nhân','week','soft',3,'mood',[
  'Chọn một khoảng rảnh thật sự trong tuần','Chọn điều giúp mình dễ chịu','Nhắn một người muốn hỏi thăm, nếu thấy phù hợp','Xem điều đang làm mình quá tải và có thể giảm']),
 template('roommates','Ở chung, nói rõ vài điều','Một lượt trao đổi để việc nhỏ không dồn lại.','Đời sống','week','card',5,'roommate',[
  'Kiểm tra tiền chung hoặc hóa đơn cần đối chiếu','Nhắc lịch việc nhà đã thống nhất','Nói rõ một điều đang bất tiện','Chốt việc cụ thể và thời điểm phù hợp']),
 template('monthly-bills','Đầu tháng, nhớ khoản này','Kiểm tra trước khi tự quyết định thanh toán.','Tiền bạc','month','planner',7,'money',[
  'Đối chiếu tiền trọ và các hóa đơn đang có','Xem ngày đến hạn của từng khoản','Kiểm tra dịch vụ đang gia hạn','Dự tính khoản cần thiết trong tháng','Cất lại xác nhận cho khoản đã tự thanh toán']),
 template('documents-check','Giấy tờ ở đúng chỗ','Biết mình có gì, thiếu gì và cất ở đâu.','Cá nhân','month','folder',5,'documents',[
  'Kiểm tra giấy tờ thường dùng đang ở đâu','Xem thời hạn ghi trên giấy tờ hoặc hồ sơ','Ghi hồ sơ cần bổ sung cho việc sắp tới','Kiểm tra nơi lưu bản sao riêng tư']),
 template('digital-care','Dọn góc số của mình','Giảm lộn xộn, giữ thứ đáng giữ.','An toàn','month','focus',10,'documents',[
  'Kiểm tra bản sao lưu của tệp quan trọng','Xem thiết bị đang đăng nhập tài khoản','Kiểm tra lại quyền truy cập của ứng dụng không còn dùng','Xóa hoặc lưu riêng tệp chứa thông tin cá nhân','Ghi lại cách khôi phục tài khoản ở nơi riêng tư']),
 template('view-room','Đi xem phòng, nhớ hỏi','Ghi lại để so sánh các phòng sau đó.','Nhà & bếp','once','ticket',10,'moving',[
  'Hỏi rõ tiền thuê và các khoản phát sinh','Quan sát khóa cửa, lối ra và không gian chung','Kiểm tra nước, ánh sáng và chỗ đặt đồ','Hỏi quy định giờ giấc, khách và ở ghép','Đọc điều khoản, ghi câu chưa rõ trước khi quyết định','Chụp hoặc ghi tình trạng phòng khi được phép']),
 template('moving-room','Trước ngày chuyển phòng','Chuẩn bị đồ, nơi mới và việc bàn giao.','Nhà & bếp','once','card',15,'moving',[
  'Chốt thời gian chuyển và cách vận chuyển','Gom giấy tờ và đồ quan trọng riêng','Phân loại đồ mang đi, cho hoặc bỏ','Chụp lại tình trạng phòng và đồng hồ khi bàn giao','Đối chiếu khoản cọc và chi phí theo thỏa thuận','Chuẩn bị đồ dùng cho đêm đầu ở nơi mới']),
 template('trip-bag','Đi xa, túi đã đủ?','Một lượt kiểm tra trước chuyến đi.','Đời sống','once','widget',7,'pack',[
  'Kiểm tra lịch trình và thông tin đặt chỗ','Mang giấy tờ cần cho chuyến đi','Soạn đồ theo số ngày và thời tiết','Mang đồ cá nhân thường dùng','Chuẩn bị cách liên lạc và nguồn sạc','Kiểm tra việc cần xử lý ở nhà trước khi đi']),
 template('interview','Trước buổi phỏng vấn','Chuẩn bị điều cần nói và cần hỏi.','Công việc','once','newspaper',10,'message',[
  'Xem lại vị trí và thông tin đơn vị','Chuẩn bị hồ sơ hoặc sản phẩm cần giới thiệu','Ghi vài ví dụ về kinh nghiệm của mình','Soạn câu hỏi muốn hỏi nhà tuyển dụng','Kiểm tra giờ, địa điểm hoặc đường dẫn cuộc gọi']),
 template('before-send','Trước khi bấm gửi','Chậm vài giây để đỡ sửa lại.','Công việc','once','focus',2,'message',[
  'Đúng người nhận và đúng cuộc trò chuyện','Nội dung có việc cần làm và thời điểm rõ','Tệp đính kèm đúng bản cần gửi','Không có thông tin riêng tư gửi nhầm']),
 template('buy-smart','Mua món này có hợp?','Kiểm tra nhu cầu trước khi tự quyết định.','Tiền bạc','once','card',3,'pausebuy',[
  'Món này giải quyết nhu cầu gì của mình','Đã có món tương tự hoặc cách thay thế chưa','Tính tổng chi phí, gồm phụ phí đã biết','Xem thông tin người bán và điều kiện đổi trả','Chọn mua, đợi hoặc bỏ qua theo khả năng']),
 template('rainy-trip','Ra ngoài ngày mưa','Chuẩn bị một chút trước khi đi.','An toàn','once','dark',3,'transport',[
  'Xem dự báo và thông báo ở khu vực sẽ đi','Chuẩn bị áo mưa, bảo vệ giấy tờ và thiết bị','Kiểm tra lộ trình và phương án khác','Nhắn lại lịch hẹn nếu cần dời']),
 template('care-day','Một ngày cần chậm lại','Ghi việc thiết yếu khi đang mệt.','Cá nhân','once','soft',3,'health',[
  'Báo lại lịch hoặc việc cần dời','Chuẩn bị nước, bữa ăn và đồ cá nhân cần dùng','Để thông tin người có thể giúp ở chỗ dễ tìm','Ghi điều cần hỏi người có chuyên môn, nếu có']),
 template('account-check','Trước khi mở liên kết lạ','Kiểm tra rồi mới tiếp tục.','An toàn','once','widget',2,'incident',[
  'Xem đúng địa chỉ trang hoặc ứng dụng mình cần','Đối chiếu yêu cầu qua kênh chính thức tự mở','Dừng lại nếu bị thúc ép chuyển tiền hoặc cung cấp mã','Mở Trung tâm Sự Cố nếu vẫn nghi ngờ']),
 survey('life-pulse','Nhìn lại nhịp tuần này','Một lượt tự nhìn lại. Câu trả lời chỉ để bạn tham khảo.','Cá nhân','week','soft',2,'mood',[
  'Tôi có thời gian nghỉ phù hợp với nhu cầu của mình?','Tôi đã dành thời gian cho một điều mình thích?','Tôi có người có thể trò chuyện khi cần?','Khối lượng việc tuần này vừa sức với tôi?']),
 survey('workspace-ready','Góc làm việc sẵn sàng?','Kiểm tra không gian trước một phiên tập trung.','Công việc','day','focus',2,'focus',[
  'Tài liệu và dụng cụ cần dùng đã ở gần?','Ánh sáng và chỗ ngồi phù hợp với mình?','Tôi đã giảm những thông báo không cần?','Tôi biết kết quả mình muốn hoàn thành?']),
 survey('home-ready','Phòng đã sẵn sàng?','Kiểm tra lại vài điều trước khi yên tâm ở nhà.','Nhà & bếp','week','card',3,'homecare',[
  'Lối đi và cửa ra vào đang thông thoáng?','Đồ thiết yếu cho vài ngày tới đã đủ?','Tôi biết nơi cất đồ và giấy tờ quan trọng?','Việc cần sửa hoặc xử lý đã được ghi lại?']),
 survey('spending-pulse','Chi tiêu đang vừa sức?','Nhìn lại kế hoạch theo khả năng của bạn.','Tiền bạc','month','widget',3,'money',[
  'Tôi đã biết những khoản cần trả tháng này?','Tôi đã đối chiếu các khoản chi gần đây?','Kế hoạch mua sắp tới nằm trong khả năng của tôi?','Tôi đã tính một khoản cho việc phát sinh nếu có thể?']),
 {...template('week-ahead','Tuần tới có lịch gì?','Một lần kiểm tra lịch trước khi bước vào tuần mới.','Đời sống','week','folder',2,'calendar',[
  'Mở lịch để xem các mốc trong bảy ngày tới','Đối chiếu giờ và địa điểm của lịch đã có','Ghi điều cần chuẩn bị cho mốc gần nhất']),kind:'reminder'},
 {...template('check-due','Kiểm tra hạn cần nhớ','Dành một lượt xem lại hạn bạn đã ghi.','Cá nhân','month','lined',3,'documents',[
  'Mở Giấy tờ để xem các ngày cần kiểm tra','Đối chiếu hạn với giấy tờ hoặc nơi tiếp nhận','Ghi bước chuẩn bị nếu có mốc sắp đến']),kind:'reminder'},
 {...template('before-appointment','Trước một cuộc hẹn','Mẫu chuẩn bị cho cuộc hẹn bạn tự chọn.','Công việc','once','ticket',3,'calendar',[
  'Xác nhận ngày, giờ và địa điểm trong lịch của mình','Kiểm tra đồ hoặc tài liệu cần mang','Chừa thời gian đi lại theo tình hình thực tế']),kind:'event'},
 {...template('before-occasion','Sắp có một dịp riêng','Chuẩn bị vừa đủ cho sinh nhật, buổi gặp hoặc ngày kỷ niệm.','Đời sống','once','soft',3,'calendar',[
  'Xem lại thời gian và người mình muốn gặp','Chọn việc cần chuẩn bị theo khả năng','Ghi điều cần nhớ vào lịch nếu muốn']),kind:'event'},
];

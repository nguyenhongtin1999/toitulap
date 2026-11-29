// Bài đọc ngắn đi kèm các phần mới (ported and shortened from the package's ARTICLES). Each one is
// read inside the screen it explains. Reviewed 2026-11-30; the workout article follows WHO 2020.
export type LifeArticle = { id: string; title: string; minutes: number; paras: string[]; tips: string[]; source?: { label: string; url: string } };

export const LIFE_ARTICLES: LifeArticle[] = [
  { id: 'cai-thoi-quen', title: 'Cai một thói quen: chuỗi ngày sạch quan trọng hơn sự hoàn hảo', minutes: 3, paras: [
    'Phần lớn các lần cai bỏ dở không vì một lần trượt, mà vì cảm giác “đã lỡ rồi thì thôi” ngay sau đó. Điều giúp bạn đi tiếp là quay lại nhịp sạch từ hôm sau. Vì vậy app đếm hai con số: chuỗi hiện tại (tính lại khi trượt) và tổng ngày sạch (không bao giờ mất).',
    'Cơn thèm thường đến thành đợt rồi yếu dần. Khi nó tới, uống một ly nước, đổi chỗ ngồi, ra ban công hoặc rửa mặt và chờ nó qua. Mỗi lần vượt qua, bấm “Vượt qua cơn thèm” để thấy mình đã thắng bao nhiêu lần.',
    'Đừng quên mặt tiền bạc: 25.000 đ mỗi ngày là khoảng 750.000 đ mỗi tháng. Khi ghi số tiền mỗi ngày, app quy đổi ngày sạch thành tiền đã để dành được.',
  ], tips: ['Đếm tổng ngày sạch, không chỉ chuỗi', 'Trượt thì ghi lại và bắt đầu từ mai', 'Ghi số tiền mỗi ngày để thấy khoản để dành'] },
  { id: 'man-hinh', title: 'Giờ dùng điện thoại: biết con số thật là bước đầu lấy lại buổi tối', minutes: 2, paras: [
    'Nhiều người đoán thấp thời gian mình dùng điện thoại. Con số thật có sẵn trong máy: iPhone có Thời gian sử dụng, Android có Sức khoẻ kỹ thuật số. Xem một lần để có mốc xuất phát, không phải để tự trách.',
    'Giới hạn tốt là giới hạn giảm dần. Đang dùng 6 giờ mỗi ngày thì đặt mốc 5 giờ trước, đừng nhảy thẳng xuống 3 giờ rồi bỏ sau ba hôm.',
    'Ba thay đổi ít tốn ý chí nhất: tắt thông báo của app không quan trọng, sạc điện thoại ngoài phòng ngủ, và có một giờ không điện thoại cố định như bữa tối.',
  ], tips: ['Xem số liệu thật trong máy', 'Hạ giới hạn từng bậc', 'Sạc máy ngoài phòng ngủ'] },
  { id: 'pin-co-the', title: 'Pin cơ thể: ghi năng lượng sáng, chiều, tối để hiểu nhịp của mình', minutes: 2, paras: [
    'Năng lượng trong ngày không phẳng. Có người tỉnh nhất buổi sáng, có người chỉ vào guồng sau bữa trưa. Ghi mức pin 1–5 cho ba buổi trong vài tuần là bạn thấy quy luật của chính mình.',
    'Khi đã thấy quy luật, xếp việc khó vào buổi pin cao, việc nhẹ vào buổi pin thấp. Không cần thêm giờ, chỉ cần đổi thứ tự cho khớp với cơ thể.',
    'Pin còn đi theo giấc ngủ. Khi có đủ dữ liệu, Gợi ý thông minh trên Hôm nay sẽ so pin sau đêm ngủ đủ và đêm ngủ ít của chính bạn.',
  ], tips: ['Ghi đều 2–3 tuần', 'Việc khó vào giờ pin cao', 'Đối chiếu với giấc ngủ'] },
  { id: 'tap-luyen', title: 'Bắt đầu tập luyện khi sống một mình: ít nhưng đều', minutes: 3, paras: [
    'Tổ chức Y tế Thế giới (hướng dẫn 2020) khuyến nghị người trưởng thành vận động cường độ vừa 150–300 phút mỗi tuần, hoặc 75–150 phút cường độ cao, cùng ít nhất 2 ngày tập cho các nhóm cơ chính. Vận động ít còn hơn không vận động.',
    'Sống một mình không ai nhắc đi tập, nên lịch phải tự chạy: cố định thứ và giờ như một cuộc hẹn, bắt đầu nhỏ tới mức khó từ chối, như 20 phút đi bộ hay 25 phút tập tại nhà. Tháng đầu, mục tiêu là không bỏ buổi đã xếp.',
    'Để sẵn giày và đồ tập từ tối hôm trước, đừng xếp quá 4 buổi mỗi tuần trong tháng đầu, và sau 4 tuần đều đặn mới tăng thời lượng. Lỡ một buổi thì tập bù trong tuần. Nếu có bệnh nền hoặc đang điều trị, hỏi bác sĩ trước khi tăng cường độ.',
  ], tips: ['Xếp lịch cố định như cuộc hẹn', 'Bắt đầu nhỏ, giữ đều 4 tuần', 'Tăng dần sau khi đã quen'], source: { label: 'WHO: Hướng dẫn về hoạt động thể chất và ít vận động (tóm tắt, 2020)', url: 'https://www.who.int/europe/publications/i/item/9789240014886' } },
  { id: 'du-an', title: 'Dự án cá nhân: chia mốc nhỏ để việc lớn không nằm mãi trong đầu', minutes: 2, paras: [
    '“Học tiếng Anh”, “làm lại góc làm việc” thường bị bỏ không vì khó, mà vì chúng là một khối mơ hồ: không biết bắt đầu từ đâu nên ngày nào cũng để mai.',
    'Đặt một hạn chót thật, chia thành 3–5 mốc theo giai đoạn, rồi dưới mỗi mốc ghi việc con làm được trong 30–60 phút, như “đăng ký lớp” hay “học xong bài 1–3”.',
    'Mỗi tuần tick vài việc là thanh tiến độ nhích lên rõ. Xong trọn một dự án nhỏ cho bạn bằng chứng để dám bắt đầu dự án lớn hơn.',
  ], tips: ['Có hạn chót thật', '3–5 mốc theo giai đoạn', 'Việc con làm được trong một buổi'] },
  { id: 'tam-nhin', title: 'Bảng tầm nhìn năm: một câu cho cả năm và vài mục tiêu quan trọng', minutes: 2, paras: [
    'Mục tiêu năm mới hay bị quên vì chúng nằm trong một ghi chú không ai mở lại. Bảng tầm nhìn đặt bức tranh của năm cạnh con số tiến độ thật.',
    'Công thức gọn: một câu cho năm (ngắn, đọc lên thấy mình trong đó), rồi ghim 2–4 mục tiêu quan trọng nhất. Ít thôi, bảng tầm nhìn là la bàn, không phải danh sách việc.',
    'Phần còn lại là góc cảm hứng: một câu nói, hình dung về cuộc sống bạn hướng tới, một chuyến đi. Những ngày nản, mở bảng ra thay vì cố lấy động lực từ ý chí.',
  ], tips: ['Một câu cho cả năm', 'Chỉ 2–4 mục tiêu chính', 'Thêm vài mục cảm hứng'] },
  { id: 'lo-trinh-30', title: 'Lộ trình 30 ngày: mỗi ngày đúng một việc chính', minutes: 2, paras: [
    'Người mới sống một mình hay cố đổi mọi thứ cùng lúc: tập thể dục, tiết kiệm, dọn nhà, học nấu ăn, rồi kiệt sức sau một tuần. Lộ trình chia nhỏ thành mỗi ngày đúng một việc.',
    'Ba mươi việc đi lần lượt qua thói quen, tiền bạc, sức khoẻ, nhà cửa, học tập và các mối quan hệ. Ngày mở theo ngày thật; lỡ ngày thì làm bù theo thứ tự.',
    'Nhiều việc app tự ghi nhận từ dữ liệu bạn nhập đúng ngày đó. Việc nào không tự nhận ra được thì bấm “Đánh dấu xong” kèm vài chữ ghi chú.',
  ], tips: ['Mở app buổi sáng, đọc việc của ngày', 'Làm xong ghi ngay', 'Lỡ ngày thì làm bù theo thứ tự'] },
  { id: 'nhin-lai-nam', title: 'Nhìn lại năm và tổng kết cuối năm trong một buổi', minutes: 3, paras: [
    'Cuối năm không cần ngồi cả ngày. Bắt đầu bằng con số: app đã tính sẵn số ngày điểm danh, thu chi 12 tháng, sách đã đọc, buổi tập và mục tiêu đã đạt.',
    'Sau đó làm phần việc: chốt sổ tiền bạc, dọn nhà lớn theo từng phòng, rà quà Tết và các ngày quan trọng sắp tới. Mỗi việc nhỏ đều có ô đánh dấu để làm dần trong tháng 12.',
    'Cuối cùng đặt tầm nhìn cho năm mới: một câu và vài mục tiêu trên bảng tầm nhìn. Đọc lại đoạn tóm tắt năm của mình trước khi viết, bạn sẽ thấy rõ điều muốn giữ và điều muốn đổi.',
  ], tips: ['Đọc số liệu trước, đánh giá sau', 'Dọn nhà mỗi tối một phòng', 'Đặt tầm nhìn năm mới trước Tết'] },
  { id: 'doc-du-lieu', title: 'Đọc dữ liệu của chính bạn: khi con số biết nói', minutes: 2, paras: [
    'Giờ ngủ, ly nước, khoản chi, lượt điểm danh tưởng rời rạc nhưng khi đặt cạnh nhau chúng kể một câu chuyện thật, ví dụ sau đêm ngủ ít bạn làm được ít thói quen hơn.',
    'Gợi ý thông minh trên Hôm nay làm việc đối chiếu này trên máy của bạn: giấc ngủ với điểm danh hôm sau, nhóm chi tháng này với cùng kỳ tháng trước, nước uống cả tuần.',
    'Mỗi lần chỉ chọn một việc để sửa. Thấy chi ăn uống tăng thì tuần này chỉ tập trung vào ăn uống. Sửa từng chỗ một, sau vài tháng nhịp sống tự khác.',
  ], tips: ['Ghi đều để có đủ dữ liệu', 'Mỗi lần sửa một việc', 'Xem lại sau 2–3 tuần'] },
  { id: 'diem-tu-lap', title: 'Điểm Tự Lập: một con số để nhìn cả tuần', minutes: 2, paras: [
    'Điểm Tự Lập gộp năm mảng: thói quen, tiền bạc, nhà cửa, sức khoẻ, học và đọc. Mảng bạn chưa dùng không bị tính, trọng số chia lại cho các mảng còn lại.',
    'Con số không đánh giá con người bạn. Nó giúp nhìn nhịp tuần này so với tuần trước, và chỉ ra mảng nên chăm thêm.',
    'Thử thách theo tuần lấy đúng mảng yếu nhất làm việc của tuần. Đạt 70 điểm ở mảng đó là xong một tuần thử thách.',
  ], tips: ['So với chính mình tuần trước', 'Chăm mảng yếu nhất trước', 'Nhận thử thách tuần nếu thấy vừa sức'] },
  { id: 'quy-du-phong', title: 'Quỹ dự phòng 3–6 tháng chi tiêu', minutes: 2, paras: [
    'Sống một mình thì không có thu nhập thứ hai trong nhà để dựa vào khi mất việc, ốm lâu hay xe hỏng nặng. Quỹ dự phòng là khoản để sẵn cho đúng những lúc đó.',
    'Thước đo hay dùng là số tháng chi tiêu thiết yếu mà quỹ gánh được: 1 tháng để bắt đầu, 3 tháng là mức an toàn phổ biến, 6 tháng cho người thu nhập không đều. Lấy chi tiêu trung bình 3 tháng gần nhất nhân lên là có mốc.',
    'Nạp một khoản cố định ngay khi có thu nhập, để ở nơi rút được ngay nhưng không tiện tay tiêu. Khi phải dùng thì đừng áy náy, đó là việc của nó. Đây là gợi ý chung, không phải tư vấn tài chính cá nhân.',
  ], tips: ['Tính theo chi tiêu thật 3 tháng', 'Nạp tự động mỗi kỳ lương', 'Dùng xong thì nạp lại dần'] },
  { id: 'tra-no', title: 'Trả nợ: quả cầu tuyết hay tuyết lở?', minutes: 2, paras: [
    'Khi có nhiều khoản nợ, câu hỏi là dồn tiền vào khoản nào trước. Quả cầu tuyết trả khoản nhỏ nhất trước: thắng sớm, có thêm động lực. Tuyết lở trả khoản lãi cao nhất trước: tổng tiền lãi ít nhất.',
    'Khi lãi suất các khoản gần nhau, chênh lệch tiền lãi thường không lớn và quả cầu tuyết thắng nhờ tâm lý. Khi một khoản lãi cao hẳn, như dư nợ thẻ tín dụng, trả khoản đó trước thường có lợi hơn.',
    'Ghi lãi suất từng khoản trong Ví > Nợ để so thứ tự trả theo hai cách. Mọi khoản vẫn phải trả tối thiểu đúng hạn, tiền dư mới dồn vào khoản ưu tiên.',
  ], tips: ['Ghi lãi suất từng khoản', 'Trả tối thiểu mọi khoản đúng hạn', 'Dồn tiền dư vào một khoản'] },
  { id: 'ngay-quan-trong', title: 'Không quên ngày quan trọng: tử tế là một hệ thống', minutes: 2, paras: [
    'Quên sinh nhật bố mẹ hiếm khi vì không quan tâm, mà vì trí nhớ xử lý ngày tháng rất tệ khi bận rộn. Người sống xa nhà càng dễ lỡ.',
    'Dành một buổi ghi hết sinh nhật, ngày giỗ, ngày kỷ niệm vào Giữ liên lạc, kể cả ngày âm lịch. Ngày cần quà thì nhắc trước 5–7 ngày, ngày chỉ cần lời chúc thì nhắc đúng ngày.',
    'Khi ngày quan trọng còn dưới 30 ngày, sổ quà sẽ gợi ý lên ý tưởng quà và ngân sách. Chuẩn bị sớm thường rẻ và chu đáo hơn mua vội sát ngày.',
  ], tips: ['Ghi một lần, nhắc mãi', 'Nhắc trước cho ngày cần quà', 'Ghi ý tưởng quà ngay khi nghĩ ra'] },
  { id: 'dau-thang', title: 'Nghi thức đầu tháng: 10 phút cho một tháng nhẹ đầu', minutes: 2, paras: [
    'Đầu tháng là lúc dễ đặt lại nhịp nhất. Bốn bước nhỏ: nhìn lại tháng trước, kiểm tra ngân sách tháng mới, rà hoá đơn sắp đến và chọn một trọng tâm.',
    'Nhìn lại không để tự trách. Chỉ cần biết thu bao nhiêu, chi bao nhiêu, nhóm nào chi nhiều nhất và đã điểm danh bao nhiêu lần.',
    'Trọng tâm nên là một câu ngắn, làm được: “nấu ở nhà 5 ngày mỗi tuần”, “ngủ trước 23 giờ”. Cuối tháng đọc lại để xem mình đã giữ được bao nhiêu.',
  ], tips: ['Làm trong 7 ngày đầu tháng', 'Một trọng tâm thôi', 'Đọc lại trọng tâm cũ trước khi viết mới'] },
];
export const articleById = (id: string) => LIFE_ARTICLES.find(a => a.id === id) ?? null;

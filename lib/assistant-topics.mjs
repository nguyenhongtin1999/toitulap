import {foldText} from './everyday-math.mjs';
import {assistantApp} from './assistant-catalog.mjs';

/* Đợt 2 (N1): những chủ đề người dùng hay hỏi nhưng trước đây rơi vào câu chung.
 * Mỗi chủ đề nối với công cụ đã có trong app, kèm câu trả lời ngắn và bước đầu tiên.
 * Thông tin thủ tục (căn cước, giấy phép lái xe, tạm trú, BHYT) và số tổng đài đã được đối chiếu
 * với nguồn chính thức và báo chí tháng 12/2026; khi quy định đổi, sửa tại đây và trong bài kiểm tra. */

const open=(id,label,variant)=>({...assistantApp(id).action,...(label?{label}:{}),...(variant?{variant}:{})});
const incident=(incidentId,label)=>({label,appId:'incident',incidentId});
const COMMAND=/^(?:them|tao|ghi|luu|nhac|soan|viet|dat|mo|tim)\b/;

/** "Ghi chi 45k ăn trưa" → {amount:45000,value:'45.000 đ',note:'ăn trưa'}. Chỉ để hiển thị, không ghi vào Ví. */
export function assistantAmount(text){
 const m=/(\d{1,3}(?:[.,]\d{3})+|\d+(?:[.,]\d+)?)\s*(k|nghìn|ngàn|nghin|ngan|tr|triệu|trieu|đ|đồng|dong|vnđ|vnd)?(?=\s|$|[,.;?!])/iu.exec(String(text));
 if(!m)return {amount:0,value:'',note:''};
 const unit=(m[2]||'').toLowerCase(),raw=/^\d{1,3}(?:[.,]\d{3})+$/.test(m[1])?Number(m[1].replace(/[.,]/g,'')):Number(m[1].replace(',','.'));
 const scale=/^(k|nghìn|ngàn|nghin|ngan)$/.test(unit)?1000:/^(tr|triệu|trieu)$/.test(unit)?1_000_000:1;
 const amount=Number.isFinite(raw)?Math.round(raw*scale):0;
 const note=String(text).slice(m.index+m[0].length).replace(/^[\s,:;.-]+|[\s.!?]+$/g,'').slice(0,80);
 return {amount:amount>0?amount:0,value:amount>0?money(amount):'',note};
}
const money=amount=>amount.toLocaleString('vi-VN')+' đ';
/** Chia số tiền muốn để dành theo tuần, làm tròn lên nghìn đồng. */
export function assistantWeeklySaving(amount,weeks){return Math.ceil(amount/weeks/1000)*1000;}

export const ASSISTANT_TOPICS=[
 {id:'lostdocs',match:/(?:mat|roi|danh roi|that lac|bi trom|bi moc|bi giat) (?:cai |chiec |the )?(?:can cuoc|cccd|cmnd|bang lai|giay phep lai xe|gplx|giay to|ho chieu)/,
  title:'Mất giấy tờ: làm từng việc một',mode:'incident',
  copy:'Nếu mất cùng ví hoặc điện thoại, khóa thẻ và tài khoản liên quan trước. Sau đó báo mất đúng nơi và lập danh sách giấy tờ cần làm lại; thẻ căn cước có thể đăng ký cấp lại trên VNeID. Hướng dẫn “Mất giấy tờ” trong Trung tâm Sự Cố có từng bước.',
  steps:['Khóa thẻ và tài khoản liên quan','Trình báo hoặc xác nhận mất đúng nơi','Lập danh sách giấy tờ cần làm lại'],
  actions:[incident('lost-documents','Mở hướng dẫn Mất giấy tờ')]},
 {id:'scam',match:/(?:bi lua|lua dao).*(?:chuyen|tien|tai khoan|ngan hang)|(?:chuyen|tien|tai khoan).*(?:bi lua|lua dao)|chuyen (?:khoan |tien )?nham|giao dich la|bi tru tien/,
  title:'Bị lừa hoặc chuyển nhầm tiền: làm ngay',mode:'incident',
  copy:'Chụp lại tin nhắn, số tài khoản và biên lai làm bằng chứng, khóa tài khoản liên quan nếu cần, rồi gọi tổng đài chính thức của ngân hàng (số in sau thẻ hoặc trong ứng dụng ngân hàng) để báo và đề nghị tra soát. Bị lừa thì trình báo thêm ở cơ quan công an gần nhất. Không đưa mã OTP, mật khẩu, và không trả phí cho ai hứa lấy lại tiền.',
  steps:['Chụp lại bằng chứng','Khóa tài khoản liên quan','Gọi kênh chính thức của ngân hàng'],
  actions:[incident('scam','Mở hướng dẫn Chuyển nhầm, bị lừa tiền')]},
 {id:'power',match:/mat dien(?! thoai)|cup dien|chap dien|nhay (?:aptomat|cau dao)|aptomat|cau dao/,
  title:'Mất điện: xem từng bước',mode:'incident',
  copy:'Xem cả khu hay chỉ phòng bạn mất điện. Nếu chỉ phòng bạn, kiểm tra cầu dao hoặc aptomat. Có mùi khét, khói hay tia lửa thì rời phòng và gọi 114, không tự sửa. Báo chủ nhà hoặc điện lực khu vực khi chưa rõ nguyên nhân.',
  steps:['Xem cả khu hay chỉ phòng mình','Kiểm tra cầu dao, aptomat','Báo chủ nhà hoặc điện lực khu vực'],
  actions:[incident('power','Mở hướng dẫn Hỏng điện nước'),open('fixes','Mở Gỡ rối nhanh')]},
 {id:'leak',match:/(?:ro|ri) nuoc|(?:ong|voi|duong) nuoc (?:bi )?(?:ro|ri|vo|bung|thung|nut)|nuoc (?:bi )?(?:ro|ri) (?:ra|xuong|tu)|thung ong/,
  title:'Rò nước: chặn trước, sửa sau',mode:'incident',
  copy:'Khóa van gần chỗ rò hoặc van tổng, lau khô và để đồ điện, ổ cắm tránh xa chỗ nước. Nếu nước chảy gần ổ điện, chỉ ngắt cầu dao khi làm được an toàn. Chụp ảnh chỗ rò rồi báo chủ nhà hoặc thợ.',
  steps:['Khóa van gần nhất hoặc van tổng','Để đồ điện tránh xa chỗ nước','Chụp ảnh rồi báo chủ nhà hoặc thợ'],
  actions:[incident('power','Mở hướng dẫn Hỏng điện nước'),open('fixes','Mở Gỡ rối nhanh')]},
 {id:'idcard',match:/(?:gia han|cap doi|\bdoi|het han|\blam|\bcap|o dau|thu tuc)\b.*(?:can cuoc|cccd|cmnd)|(?:can cuoc|cccd|cmnd)\b.*(?:gia han|cap doi|\bdoi\b|het han|\blam\b|o dau|thu tuc|the nao|bao lau|online)/,
  title:'Làm hoặc đổi thẻ căn cước',mode:'prepare',
  copy:'Thẻ căn cước không “gia hạn”: khi thẻ hết hạn hoặc cần đổi thông tin thì làm thủ tục cấp đổi. Từ 15/3/2026, bạn có thể đăng ký cấp, cấp đổi hoặc cấp lại thẻ trên VNeID (mục Thủ tục hành chính, chọn Cấp, quản lý Căn cước) hoặc Cổng Dịch vụ công quốc gia, rồi đến cơ quan Công an theo lịch hẹn để thu ảnh, vân tay. Cũng có thể nộp trực tiếp tại điểm tiếp nhận của Công an.',
  steps:['Xem ngày hết hạn ghi trên thẻ','Đăng ký trên VNeID hoặc Cổng Dịch vụ công','Đến Công an theo lịch hẹn để thu ảnh, vân tay'],
  actions:[open('documents','Lưu hạn thẻ trong Giấy tờ')]},
 {id:'license',match:/(?:\bdoi|gia han|het han|cap doi)\b.*(?:bang lai|giay phep lai xe|gplx)|(?:bang lai|giay phep lai xe|gplx)\b.*(?:\bdoi\b|gia han|het han|cap doi)/,
  title:'Đổi giấy phép lái xe',mode:'prepare',
  copy:'Từ 01/7/2026, việc đổi giấy phép lái xe theo Thông tư 108/2026/TT-BCA của Bộ Công an. Bạn có thể nộp trực tuyến qua Cổng Dịch vụ công quốc gia hoặc VNeID, hoặc nộp tại Phòng Cảnh sát giao thông hay điểm tiếp nhận của Công an cấp xã. Bằng giấy còn hạn không bắt buộc phải đổi.',
  steps:['Xem hạng và ngày hết hạn trên bằng','Chuẩn bị giấy khám sức khoẻ nếu thủ tục yêu cầu','Nộp trực tuyến hoặc tại điểm tiếp nhận'],
  actions:[open('documents','Lưu hạn bằng trong Giấy tờ')]},
 {id:'residence',match:/tam tru/,
  title:'Đăng ký tạm trú',mode:'prepare',
  copy:'Đăng ký tạm trú làm ở Công an cấp xã nơi bạn ở mới, có thể nộp trực tuyến qua Cổng Dịch vụ công quốc gia hoặc VNeID. Chuẩn bị tờ khai CT01 và giấy tờ chứng minh chỗ ở hợp pháp; nếu thuê trọ, hợp đồng thuê không cần công chứng. Hồ sơ đủ được giải quyết trong 3 ngày làm việc. Giấy tờ có checklist “Đăng ký tạm trú”.',
  steps:['Tờ khai CT01','Giấy tờ chứng minh chỗ ở hợp pháp','Ý kiến chủ nhà nếu bạn không phải chủ hộ'],
  actions:[open('documents','Mở checklist trong Giấy tờ')]},
 {id:'health-insurance',match:/(?:\bdong|\bmua|gia han|tham gia|het han|\bnop|o dau)\b.*(?:bao hiem y te|bhyt)|(?:bao hiem y te|bhyt)\b.*(?:\bdong\b|\bmua\b|gia han|tham gia|het han|o dau|the nao|\bnop\b)/,
  title:'Đóng bảo hiểm y tế',mode:'help',
  copy:'Cách đóng tùy bạn thuộc nhóm nào: người đi làm có hợp đồng thường được nơi làm việc đóng cùng, học sinh, sinh viên đóng qua trường, còn lại tham gia theo hộ gia đình. BHYT hộ gia đình có thể gia hạn trên VssID, ứng dụng ngân hàng, hoặc tại đại lý thu, bưu điện, cơ quan bảo hiểm xã hội nơi cư trú. Cẩn thận cuộc gọi tự xưng cán bộ bảo hiểm xin số căn cước hay thông tin cá nhân.',
  steps:['Xem mình thuộc nhóm đóng nào','Gia hạn trên VssID hoặc tại đại lý thu','Lưu hạn thẻ để không bị gián đoạn'],
  actions:[open('documents','Lưu thẻ BHYT trong Giấy tờ')]},
 {id:'overspend',match:/tieu (?:qua tay|hoang|lo tay|vuot|nhieu qua|het (?:tien|luong|sach))|chi tieu (?:qua tay|qua muc|nhieu qua|vuot)|hay tieu|khong giu duoc tien|cham tien|vung ve/,
  title:'Tiêu quá tay: kéo lại từ hôm nay',mode:'review',sources:['money'],
  copy:'Không cần bù hết ngay. Xem lại các khoản đã chi trong Ví để biết tiền đi đâu, chia số còn lại cho những ngày còn lại của kỳ, và để món định mua qua “Đừng mua vội” trước khi chốt.',
  steps:['Xem lại các khoản đã chi trong kỳ','Chia số tiền còn lại cho số ngày còn lại','Hoãn món chưa cần qua “Đừng mua vội”'],
  actions:[open('money','Xem Dòng tiền trong Ví','cash'),open('pausebuy','Mở Đừng mua vội')],followUps:['Lương về rồi chia tiền thế nào?']},
 {id:'outing',match:/choi (?:re|tiet kiem|it tien|khong ton)|di choi (?:o dau|dau)|di dau choi|cuoi tuan (?:di dau|nen di dau|choi gi|lam gi cho vui|lam gi cho do chan)/,
  title:'Cuối tuần vui mà nhẹ ví',mode:'choose',
  copy:'Chọn hoạt động gần nhà như đi bộ công viên, ghé thư viện hay bảo tàng, đạp xe hoặc nấu ăn cùng bạn. Đặt trước mức chi cho cả buổi; Ví có công cụ tính trước buổi đi chơi và phần mỗi người.',
  steps:['Chọn hoạt động gần nhà','Đặt trước mức chi cho cả buổi','Chia phần mỗi người nếu đi nhóm'],
  actions:[open('money','Tính trước buổi đi chơi','outing')]},
 {id:'saving',match:/(?:tiet kiem|de danh|danh dum)(?! (?:dien|nuoc|thoi gian|xang|pin|dung luong))/,
  title:'Để dành tiền theo từng tuần',mode:'prepare',sources:['money'],
  copy:'Chọn số tiền và hạn muốn đạt, chia ra mỗi tuần, rồi tách phần đó ngay khi nhận tiền thay vì chờ cuối tháng. Quỹ nhỏ trong Ví giúp ghi lại số đã để dành.',
  steps:text=>{const {amount}=assistantAmount(text);return amount>=10_000?[10,20].map(weeks=>'Trong '+weeks+' tuần: '+money(assistantWeeklySaving(amount,weeks))+' mỗi tuần').concat('Tách phần để dành ngay khi nhận tiền'):['Chọn số tiền và hạn muốn đạt','Chia đều theo tuần','Tách phần để dành ngay khi nhận tiền'];},
  actions:[open('money','Mở Quỹ nhỏ trong Ví','fund')],followUps:['Tháng này mình tiêu quá tay, làm sao?']},
 {id:'compound',match:/lai kep|lai cong don|lai me de lai con/,
  title:'Lãi kép là gì',mode:'help',
  copy:'Lãi kép là khi tiền lãi được cộng vào gốc, kỳ sau lãi tính trên cả phần đã cộng. Ví dụ giả sử gửi 10.000.000 đ với lãi 6% mỗi năm: sau năm thứ nhất có 10.600.000 đ, sau năm thứ hai có 11.236.000 đ, nhiều hơn 11.200.000 đ nếu chỉ tính lãi trên gốc. Lãi suất thật tùy ngân hàng và kỳ hạn; ví dụ này không phải lời khuyên đầu tư.',
  steps:['Năm thứ nhất: 10.000.000 đ + 600.000 đ = 10.600.000 đ','Năm thứ hai: 10.600.000 đ + 636.000 đ = 11.236.000 đ'],
  actions:[open('money','Mở Quỹ nhỏ trong Ví','fund')]},
 {id:'wake',match:/day som|thuc day som|kho day|ngu nuong|hay day muon|tat bao thuc/,
  title:'Dậy sớm hơn, từng chút một',mode:'prepare',
  copy:'Lùi giờ dậy khoảng 15 phút sau mỗi vài ngày thay vì đổi một lần, giữ giờ đi ngủ đều đặn, và để báo thức xa giường để phải ngồi dậy mới tắt được. Có thể đặt lời nhắc đi ngủ cho buổi tối.',
  steps:['Lùi giờ dậy 15 phút sau mỗi vài ngày','Giữ giờ đi ngủ đều đặn','Để báo thức xa giường'],
  actions:[open('habits','Mở Thói quen')],followUps:['Nhắc tôi đi ngủ lúc 23:00 mỗi ngày']},
 {id:'phone',match:/luot (?:dien thoai|mang|facebook|tiktok|mxh|mang xa hoi|video)|nghien (?:dien thoai|mang|tiktok|facebook|game)|bot (?:dung |xem )?dien thoai|(?:xem|dung|cam) dien thoai (?:qua nhieu|nhieu qua|ca ngay)/,
  title:'Bớt lướt điện thoại mà không gồng',mode:'prepare',
  copy:'Bắt đầu với một khung giờ trong ngày: để điện thoại xa tầm tay, tắt thông báo không cần thiết, rồi mở Việc, chạm Bắt đầu và chọn 25 phút cho việc đang làm. Khi muốn lướt, đợi hết lượt rồi hẵng mở.',
  steps:['Chọn một khung giờ để thử','Để điện thoại xa tầm tay, tắt thông báo phụ','Bắt đầu một việc trong 25 phút'],
  actions:[open('tasks','Mở Việc'),open('habits','Mở Thói quen')]},
 {id:'smoking',match:/thuoc la|hut thuoc|cai thuoc\b|\bvape\b/,
  title:'Bỏ thuốc lá, từng bước',mode:'prepare',
  copy:'Chọn một ngày bắt đầu, dọn thuốc và bật lửa khỏi chỗ quen để, và ghi lại lúc dễ thèm để thay bằng việc khác như uống nước hay đi bộ vài phút. Tổng đài tư vấn cai nghiện thuốc lá miễn phí 1800 6606 của Bệnh viện Bạch Mai có thể hỗ trợ thêm.',
  steps:['Chọn một ngày bắt đầu','Dọn thuốc, bật lửa khỏi chỗ quen để','Ghi lúc dễ thèm và việc thay thế'],
  actions:[open('habits','Mở Thói quen')]},
 {id:'time',match:/quan ly thoi gian|sap xep thoi gian|khong du thoi gian|tri hoan|lam viec hieu qua|dung gio hon/,
  title:'Quản lý thời gian, bắt đầu từ hôm nay',mode:'split',
  copy:'Chọn 1 đến 3 việc quan trọng nhất trong ngày, làm việc khó nhất vào lúc tỉnh táo nhất, và chia việc lớn thành bước nhỏ. Trang Việc giúp chọn việc nào trước; chạm Bắt đầu ở một việc để có đồng hồ 2 hoặc 25 phút.',
  steps:['Chọn 1 đến 3 việc quan trọng nhất','Làm việc khó vào lúc tỉnh táo nhất','Chia việc lớn thành bước nhỏ'],
  actions:[open('tasks','Mở Việc')],followUps:['Việc nào nên làm trước?']},
 {id:'rice',match:/nau com|com (?:bi )?(?:khe|nhao|song|chay|kho)/,
  title:'Nấu cơm ngon, không bị khê',mode:'help',
  copy:'Cơm khê thường do ít nước hoặc nồi để chế độ nấu quá lâu. Vo gạo nhẹ tay, đong nước theo vạch của nồi (gạo mới cần ít nước hơn gạo cũ), và khi nồi chuyển sang giữ ấm thì để thêm khoảng 10 phút rồi mới mở và xới đều.',
  steps:['Vo gạo nhẹ tay','Đong nước theo vạch của nồi','Để thêm 10 phút ở chế độ giữ ấm rồi xới'],
  actions:[open('meal','Mở Bếp của bạn')]},
 {id:'saying-no',match:/noi khong|khong dam tu choi|kho tu choi|ngai tu choi/,
  title:'Nói không mà vẫn giữ quan hệ tốt',mode:'write',
  copy:'Cảm ơn trước, nói rõ lý do ngắn gọn, rồi đưa phương án khác như thời điểm khác hoặc phần bạn làm được. Không cần xin lỗi nhiều lần. Mình có thể soạn sẵn một lời từ chối để bạn sửa rồi tự gửi.',
  steps:['Cảm ơn trước','Nói lý do ngắn gọn','Đưa phương án khác'],
  actions:[open('message','Soạn lời từ chối','decline')],followUps:['Soạn lời từ chối khéo']},
 {id:'start',match:/tap trung|pomodoro|\bfocus\b|(?:hen|dat|bam|bat) gio (?:de )?(?:lam|hoc)|dong ho (?:dem|hen gio)/,
  title:'Bắt đầu một việc, có đồng hồ đi cùng',mode:'help',
  copy:'Mở Việc, chạm Bắt đầu ở một việc rồi chọn 2 phút nếu đang ngại, hoặc 25 phút để làm một mạch. Đồng hồ chạy ngay trên đầu app; hết giờ, app hỏi việc tới đâu.',
  steps:['Chọn một việc trong trang Việc','Chạm Bắt đầu, chọn 2 hoặc 25 phút','Để điện thoại xa tầm tay, tắt thông báo phụ'],
  actions:[open('tasks','Mở Việc')],followUps:['Việc nào nên làm trước?']},
];

/** Chủ đề khớp với câu hỏi; câu bắt đầu bằng lệnh (thêm, ghi, soạn…) vẫn đi đường cũ. */
export function assistantTopic(text){
 const q=foldText(String(text||'')).trim();
 if(!q||COMMAND.test(q))return null;
 const topic=ASSISTANT_TOPICS.find(item=>item.match.test(q));
 if(!topic)return null;
 return {...topic,steps:typeof topic.steps==='function'?topic.steps(text):topic.steps||[],followUps:topic.followUps||[],sources:topic.sources||[]};
}

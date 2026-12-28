import {HOME_APP_NAME} from './app-names.mjs';
import {COMMUNITY_OPEN} from './launch-locks.ts';
import {liveAppId} from './retired-apps.mjs';
// Canonical destinations for authored assistance and future AI tool calls.
// Every action is an allowlisted in-app destination, never a URL or executable code.
export const ASSISTANT_SCOPES = [
 {id:'plans',title:'Việc, lịch & Checklist',note:'Việc đang giữ, ngày bạn chọn, tiến độ kiểm tra.'},
 {id:'life',title:'Các công cụ đời sống',note:`Bữa ăn, mua sắm, Ví, ${HOME_APP_NAME}, soạn đồ và hồ sơ.`},
 {id:'wellbeing',title:'Hoạt động & lựa chọn của bạn',note:'Câu trả lời đã xác nhận, hoạt động trong ngày, sở thích đã chọn. Không đọc nội dung nhật ký riêng.'},
 {id:'community',title:'Bạn bè & nhóm',note:'Chỉ số hoạt động tài khoản của bạn được phép xem. Không đọc tin nhắn riêng.'},
];
export const ASSISTANT_MODES = [
 {id:'help',title:'Gỡ rối',note:'Tìm chỗ bắt đầu khi đang vướng.',icon:'sparkles',prompt:'Tôi đang vướng một chuyện'},
 {id:'choose',title:'Chọn nhanh',note:'So vài phương án để chốt một.',icon:'compass',prompt:'Giúp tôi chốt một lựa chọn'},
 {id:'prepare',title:'Chuẩn bị',note:'Rà những gì cần trước khi làm.',icon:'backpack',prompt:'Tôi cần chuẩn bị một việc'},
 {id:'write',title:'Soạn lời',note:'Viết bản nháp, bạn sửa và tự gửi.',icon:'message',prompt:'Tôi chưa biết nhắn thế nào'},
 {id:'split',title:'Chia nhỏ',note:'Tìm một bước vừa sức cho việc khó.',icon:'list',prompt:'Chọn một bước cho việc đang giữ'},
 {id:'check',title:'Rà lại',note:'Kiểm tra đủ trước khi quyết định.',icon:'check',prompt:'Có gì cần kiểm tra trước khi làm?'},
 {id:'review',title:'Nhìn lại',note:'Xem những gì bạn đã ghi nhận.',icon:'history',prompt:'Hôm nay tôi đã làm gì?'},
 {id:'incident',title:'Sự cố',note:'Mở hướng xử lý cho chuyện khẩn.',icon:'shield',prompt:'Tôi cần xử lý một sự cố'},
];
const app=(id,title,group,icon,prompt,note,keywords,scope='life',variant)=>({id,title,group,icon,prompt,note,keywords,scope,action:{label:'Mở '+title,appId:id,...(variant?{variant}:{})}});
const screen=(id,title,group,icon,prompt,note,keywords,destination,scope=null)=>({id,title,group,icon,prompt,note,keywords,scope,action:{label:'Mở '+title,destination}});
export const ASSISTANT_APPS = [
 app('today','Hôm nay','Ngày của bạn','sun','Lúc này nên chọn gì?','Gợi ý theo giờ và lịch sinh hoạt bạn chọn.',['hom nay','goi y theo gio'],'plans'),
 app('tasks','Việc','Ngày của bạn','list','Việc nào nên làm trước?','Chọn việc đã giữ hoặc một mẫu cần làm.',['viec','cong viec','deadline','chia nho','tap trung','pomodoro','focus'],'plans'),
 screen('checklist','Checklist','Ngày của bạn','check','Tôi cần kiểm tra những gì?','Rà đủ các mục, khảo sát và mốc cần nhớ.',['checklist','kiem tra','khao sat'],'checklist','plans'),
 app('calendar','Lịch','Ngày của bạn','calendar','Tôi có lịch gì cần nhớ?','Ngày, giờ và lời nhắc đã lưu.',['lich','loi nhac','cuoc hen'],'plans'),
 app('journal','Nhật ký','Ngày của bạn','history','Hôm nay tôi đã làm gì?','Xem các hoạt động đã ghi nhận trong ngày.',['nhat ky','nhin lai','hoat dong'],'wellbeing'),
 app('notes','Ghi nhanh','Ngày của bạn','file','Mở các ghi chú đang giữ','Giữ ý tưởng và điều chưa cần biến thành việc.',['ghi nhanh','ghi chu','y tuong'],'plans'),
 app('reflect','Ký ức & bài học','Ngày của bạn','history','Ngày này năm xưa mình làm gì?','Ký ức có ảnh, thư gửi tương lai, nhật ký quyết định và tổng kết tuần.',['ky uc','ky niem','thu tuong lai','quyet dinh','tong ket tuan','nhin lai'],null),
 app('meal','Ăn uống','Đời sống','meal','Ăn gì cho đỡ phải nghĩ?','Chọn bữa, đồ đang có và thực đơn.',['an uong','an sang','an trua','an toi','an gi','do an']),
 app('shopping','Cần mua','Đời sống','basket','Có món nào cần mua không?','Các món chưa mua, theo mức cần thiết bạn chọn.',['can mua','mua sam','danh sach mua']),
 app('money','Ví','Đời sống','wallet','Xem tiền và khoản chi cần chú ý','Khoản cần dành, đã trả và chưa có số tiền.',['vi','tien','chi tieu','ngan sach','luong']),
 app('pausebuy','Đừng mua vội','Đời sống','receipt','Mua món này hay để sau?','So giá món định mua với mức chi của bạn.',['dung mua voi','mua hay','chot don','nen mua']),
 app('homecare',HOME_APP_NAME,'Đời sống','house','Phòng bừa, bắt đầu từ đâu?','Góc đang dọn, đồ thiết yếu và decor.',['nha o','nha','nha de tho','don phong','don nha','decor','bep']),
 app('pets','Thú cưng','Đời sống','heart','Tôi muốn chăm thú cưng gọn hơn','Ghi nhịp chăm, mốc cần nhớ và dặn khi đi vắng.',['thu cung','nuoi meo','nuoi cho','thu y','cham be'],null),
 app('fixes','Gỡ rối nhanh','Đời sống','sparkles','Đồ trong nhà trục trặc, thử gì trước?','Các bài ngắn cho Wi-Fi, đồng hồ nước, đổi số điện thoại, in mất chữ…',['go roi nhanh','truc trac','wifi','router','doi so dien thoai','dong ho nuoc','bon cau','pdf nang','son tuong','do rem','giay uot'],null),
 app('growth','Học & mục tiêu','Đời sống','book','Hôm nay ôn thẻ hay đọc tiếp cuốn nào?','Sách đang đọc, khoá học, thẻ ghi nhớ, mục tiêu và thử thách.',['hoc','doc sach','the ghi nho','muc tieu','thu thach','khoa hoc'],null),
 app('habits','Thói quen','Đời sống','calendar','Hôm nay còn thói quen nào chưa làm?','Thói quen đang theo dõi, chuỗi ngày và mục tiêu tuần.',['thoi quen','diem danh','chuoi ngay','habit','muc tieu tuan'],null),
 app('progress','Điểm Tự Lập','Đời sống','check','Tuần này mình sống đều tới đâu?','Điểm tuần gộp thói quen, tiền, việc nhà, sức khoẻ và học; huy hiệu và cấp độ.',['diem tu lap','diem tuan','huy hieu','cap do','tien do','thanh tich'],null),
 app('moving','Chuyển phòng','Đời sống','house','Tôi cần chuẩn bị chuyển phòng','Phòng đang cân nhắc, chi phí và bàn giao.',['chuyen phong','chuyen nha','tim tro','ra rieng']),
 app('roommate','Ở ghép','Đời sống','users','Ở ghép cần thống nhất gì?','Thỏa thuận sinh hoạt và chuyện khó nói.',['o ghep','song chung','ban cung phong']),
 app('clothing','Mặc gì','Đời sống','shirt','Hôm nay mặc gì?','Chọn trang phục theo dịp, phối đồ và tủ đồ.',['mac gi','trang phuc','phoi do','outfit']),
 app('laundry','Giặt đồ','Đời sống','shirt','Mẻ đồ này nên giặt thế nào?','Rà nhãn giặt, tách đồ và hẹn giờ.',['giat do','giat ao','quan ao ban','nhan giat']),
 app('transport','Đi lại','Ra ngoài','bus','Chuẩn bị cho chuyến đi hôm nay','Phương tiện, chi phí và tình huống trên đường.',['di lai','xe may','xe buyt','xang','chuyen di']),
 app('pack','Soạn đồ','Ra ngoài','backpack','Danh sách mang theo còn thiếu gì?','Danh sách đang soạn, từng món bạn đánh dấu.',['soan do','mang theo','hanh ly','du lich','ve que']),
 app('documents','Giấy tờ','Ra ngoài','file','Giấy tờ nào cần xem lại?','Giấy tờ đang giữ và mốc bạn đã ghi.',['giay to','ho so','cccd','thu tuc']),
 app('message','Soạn lời','Kết nối','message','Soạn một tin nhắn khó nói','Bản nháp có thể sửa; bạn chọn lúc gửi.',['soan loi','soan tin','tin nhan','nhan sao']),
 app('people','Giữ liên lạc','Kết nối','message','Hôm nay nên hỏi thăm ai?','Người thân, lần liên lạc gần nhất, sinh nhật và ngày giỗ (cả âm lịch).',['giu lien lac','hoi tham','sinh nhat','ngay gio','am lich','ky niem'],null),
 COMMUNITY_OPEN?app('explore','Khám phá','Kết nối','compass','Bạn bè và nhóm có gì mới?','Cộng đồng, cẩm nang, video và giải trí.',['kham pha','ban be','nhom','cong dong','group'],'community')
  :app('explore','Khám phá','Kết nối','compass','Khám phá có gì để đọc và xem?','Bài đọc ngắn, cẩm nang, video và podcast.',['kham pha','bai doc','cam nang','video','podcast'],'community'),
 app('profile','Tôi','Kết nối','user','Xem hồ sơ và lựa chọn của tôi','Hồ sơ riêng, điều đã lưu và cách hỗ trợ bạn chọn.',['ho so ca nhan','trang ca nhan'],'wellbeing'),
 app('coach','Trợ lý','Kết nối','bird','Tôi đang vướng một chuyện','Trò chuyện và chuẩn bị bước tiếp theo.',['co vang','tro ly'],'plans'),
 app('mood','Tâm trạng','Khoảng nghỉ','smile','Tôi muốn nhẹ đầu một chút','Thư giãn, ghi cảm nhận hoặc trò chuyện cùng người thân.',['tam trang','stress','buon','met','thu gian','kho ngu'],'wellbeing'),
 app('health','Sức khoẻ','Khoảng nghỉ','heart','Tôi muốn chuẩn bị đi khám','Công cụ chăm sóc và câu hỏi để trao đổi khi đi khám.',['suc khoe','di kham','bhyt'],'wellbeing'),
 app('mentalMath','Tính nhẩm','Khoảng nghỉ','lightbulb','Thử một lượt tính nhẩm','Một lượt ngắn để đổi không khí.',['tinh nham','luyen toan']),
 app('incident','Sự Cố','An toàn','shield','Tôi cần xử lý một sự cố','Tìm bước an toàn và kênh trợ giúp phù hợp.',['su co','lua dao','mat dien thoai','mat chia'],'life'),
 screen('utilities','Tiện ích','Trong ứng dụng','grid','Mở các tiện ích','Thời tiết, lịch, ghi chú và nhạc.',['tien ich','thoi tiet'],'utilities'),
 screen('music','Âm nhạc','Trong ứng dụng','music','Nghe nhạc đã thêm vào app','Mở máy phát và thư viện nhạc của bạn.',['nghe nhac','am nhac','playlist'],'music','wellbeing'),
 screen('library','Thư viện ứng dụng','Trong ứng dụng','grid','Tôi muốn tìm một công cụ','Toàn bộ ứng dụng trong Tôi Tự Lập.',['thu vien ung dung','cong cu'],'library'),
 screen('settings','Cài đặt & hoạt động','Trong ứng dụng','settings','Mở cài đặt và quyền riêng tư','Quản lý giao diện, dữ liệu và quyền.',['cai dat','quyen rieng tu','dong bo'],'settings'),
 screen('notifications','Thông báo','Trong ứng dụng','bell','Xem thông báo của tôi','Những thông báo chưa xem trong ứng dụng.',['thong bao'],'notifications'),
];
export const ASSISTANT_GROUPS = [...new Set(ASSISTANT_APPS.map(app=>app.group))];
export const ASSISTANT_APP_IDS = new Set(ASSISTANT_APPS.filter(app=>app.action.appId).map(app=>app.id));
export const ASSISTANT_DESTINATIONS = new Set(ASSISTANT_APPS.filter(app=>app.action.destination).map(app=>app.action.destination));
/** Cuộc trò chuyện cũ có thể còn nhắc tới trang đã gỡ: vẫn hợp lệ, khi mở thì sang trang thay thế. */
export const knownAssistantApp = id=>ASSISTANT_APPS.some(app=>app.id===liveAppId(id));
export const assistantApp = id=>ASSISTANT_APPS.find(app=>app.id===id);
export const assistantPreferences = value=>Object.fromEntries(ASSISTANT_SCOPES.map(scope=>[scope.id,value?.[scope.id]!==false]));

// Khám phá · Phần bên trong các bài của túi Đi làm. Tên, lời mở đầu và ba điều để nhớ ở content/explore-catalog.ts.
// Theo Bộ luật Lao động (văn bản hợp nhất trên Công báo số 131, 28/2/2026), Luật 52/2026/QH16 có hiệu lực từ 1/3/2027, và lương tối thiểu từ 1/1/2027 ở lib/min-wage.ts.
import type {Find} from '../lib/explore-finds.ts';
import {MIN_HOURLY,WAGE_ZONES,WAGE_ZONE_LIST} from '../lib/min-wage.ts';

const LABOUR=['Công báo số 131: Bộ luật Lao động, văn bản hợp nhất','https://congbaocdn.chinhphu.vn/180507251028987904/2026/3/5/468971-1772684381_v1_1772690833_signed.pdf'] as const;
const LABOUR_2027=['LuatVietnam: Luật 52/2026/QH16 sửa Bộ luật Lao động, hiệu lực 1/3/2027','https://luatvietnam.vn/lao-dong/luat-so-52-2026-qh16-sua-doi-bo-luat-lao-dong-luat-luu-tru-luat-binh-dang-gioi-luat-chu-thap-do-luat-viec-lam-459088-d1.html'] as const;
const WAGE_2027=MIN_HOURLY.find(table=>table.from==='2027-01-01')!;
const vnd=(value:number)=>value.toLocaleString('vi-VN')+'đ';

export const WORK_FINDS:Record<string,Find>={
 'editorial:shift-pay':{look:'strong',cover:{kind:'big',big:vnd(WAGE_2027.hourly[0]),say:'là mức thấp nhất cho một giờ làm ở Vùng I, từ 1/1/2027'},read:'ghi-chep-thu-nhap',blocks:[
  {type:'calc',calc:'shift'},
  {type:'bars',title:'Một giờ làm ít nhất, từ 1/1/2027',rows:WAGE_ZONES.map((zone,index)=>({name:'Vùng '+zone,show:vnd(WAGE_2027.hourly[index]),part:Math.round(WAGE_2027.hourly[index]/WAGE_2027.hourly[0]*100)/100}))},
  {type:'text',title:'Mình thuộc vùng nào?',text:'Tính theo phường, xã nơi bạn đi làm, không theo nơi bạn ở. Các phường trung tâm Hà Nội, TP.HCM thuộc Vùng I. Danh sách đầy đủ nằm ở nguồn cuối bài.'},
  {type:'messages',title:'Hỏi lại cho khéo',tones:['Hỏi trước','Nói rõ'],cases:[{name:'Lương ca',texts:['Dạ anh/chị cho em hỏi, từ 1/1 lương giờ của mình có đổi theo mức tối thiểu mới không ạ?','Dạ em xem lại thì từ 1/1/2027, lương tối thiểu một giờ ở khu vực mình là …đ. Ca của em đang tính …đ, anh/chị điều chỉnh giúp em nhé ạ.']}]},
  {type:'text',title:'Làm bán thời gian có được tính không?',text:'Có, miễn là làm theo hợp đồng lao động. Hợp đồng dưới một tháng thì thoả thuận miệng cũng được, từ một tháng trở lên phải có văn bản.'},
 ],sources:[['LuatVietnam: lương tối thiểu tháng và giờ từ 1/1/2027 (Nghị định 399/2026)','https://luatvietnam.vn/chinh-sach-moi-hang-thang/chinh-sach-moi-co-hieu-luc-thang-01-2027-559-117713-article.html'],['Cổng Chính phủ: phường, xã nào thuộc vùng nào từ 1/1/2027',WAGE_ZONE_LIST],LABOUR]},
 'editorial:overtime':{look:'strong',wide:true,cover:{kind:'sum',say:'cho 3 giờ tối ngày thường, lương 10 triệu'},blocks:[
  {type:'calc',calc:'overtime'},
  {type:'bars',title:'Một giờ làm thêm được nhân lên',rows:[{name:'Ngày thường',show:'150%',part:.38},{name:'Ngày nghỉ hằng tuần',show:'200%',part:.51},{name:'Lễ, Tết',show:'300%',part:.77},{name:'Lễ, Tết, sau 22 giờ',show:'390%',part:1}]},
  {type:'pairs',title:'Luật chặn ở đâu',heads:['Chuyện gì','Giới hạn'],rows:[['Bạn không đồng ý','Công ty không được xếp bạn làm thêm, trừ vài trường hợp khẩn cấp'],['Trong một ngày','Giờ làm thêm không quá nửa số giờ bình thường'],['Trong một năm','200 giờ, vài ngành được tới 300 giờ']]},
  {type:'text',title:'Từ 1/3/2027 có thêm hai ngày lễ',text:'Ngày 27/7 và ngày 24/11 trở thành ngày nghỉ hưởng nguyên lương, nâng tổng số lên 13 ngày một năm. Đi làm vào hai ngày đó cũng được tính như ngày lễ.'},
 ],sources:[LABOUR,LABOUR_2027]},
 'editorial:trial-pay':{look:'page',cover:{kind:'big',big:'85%',say:'lương chính thức là mức thử việc thấp nhất'},blocks:[
  {type:'calc',calc:'trial'},
  {type:'pairs',title:'Hết thử việc thì sao?',heads:['Kết quả','Chuyện phải xảy ra'],rows:[['Đạt','Ký hợp đồng, hoặc hợp đồng đang có chạy tiếp'],['Không đạt','Bạn được báo rõ, và nhận đủ lương những ngày đã làm'],['Bạn thấy không hợp','Nghỉ ngay được, không cần báo trước, không phải đền']]},
  {type:'list',title:'Thấy mấy điều này thì hỏi lại',items:['Thử việc không lương, hoặc gọi là học việc mà làm như nhân viên.','Hết hạn rồi lại bắt thử lần hai cho cùng một việc.','Bắt đặt cọc tiền, giữ bằng gốc hay căn cước gốc.']},
 ],sources:[LABOUR]},
 'editorial:job-scam':{look:'paper',cover:{kind:'quote',say:'“Nộp 500K tiền đồng phục là mai đi làm liền.”',chips:['Việc thật','Bẫy']},blocks:[
  {type:'flip',answers:['Đi tiếp được','Có bẫy'],cards:[
   {from:'Quán mới mở',say:'Hồ sơ em ổn rồi. Nộp 500K tiền đồng phục với phí giữ chỗ là mai đi làm liền.',right:1,why:'Người xin việc không phải trả chi phí tuyển dụng, và nơi thuê không được bắt đặt cọc tiền. Đóng xong là họ biến mất.'},
   {from:'Việc online',say:'Ngồi nhà thả tim, chốt đơn giúp sàn, mỗi ngày 500K. Nạp trước 200K để mở nhiệm vụ.',right:1,why:'Vài lần đầu họ trả thật để bạn tin. Rồi nhiệm vụ sau đòi nạp nhiều hơn, và tiền không rút ra được nữa.'},
   {from:'Nhân sự công ty',say:'Mời em phỏng vấn 9 giờ thứ Tư tại văn phòng. Địa chỉ và mô tả việc có trên trang tuyển dụng của bên chị.',right:0,why:'Có địa chỉ, có tin trên trang chính thức, không xin tiền. Vẫn nên gọi số trên trang đó để hỏi lại giờ hẹn.'},
   {from:'Nhóm việc làm',say:'Lương 30 triệu ở nước ngoài, bao vé, không cần bằng cấp, đi ngay trong tuần này.',right:1,why:'Việc nhẹ lương cao ở nước ngoài là mồi quen của các đường dây mua bán người. Đừng đi, cũng đừng rủ bạn đi.'},
   {from:'Chỗ vừa nhận bạn',say:'Để công ty giữ bản gốc bằng đại học với căn cước tới hết thử việc nha em.',right:1,why:'Nơi thuê lao động không được giữ bản chính giấy tờ, văn bằng của bạn. Đưa bản sao là đủ.'},
   {from:'Phụ huynh tìm gia sư',say:'Em cài ứng dụng này rồi vay thử một khoản để chị xem uy tín, xong chị trả liền.',right:1,why:'Khoản vay đứng tên bạn, còn tiền thì người khác cầm. Nhiều sinh viên tìm việc gia sư mắc nợ vì chiêu này trong năm 2026.'},
  ]},
  {type:'list',title:'Kiểm tra trong năm phút',items:['Tìm tên công ty kèm hai chữ “lừa đảo”.','Tra mã số thuế trên trang của cơ quan thuế.','Gọi số trên trang chính thức, không gọi số trong tin nhắn.','Hỏi thẳng: ký hợp đồng ngày nào, ai trả lương, trả ngày mấy.']},
  {type:'facts',title:'Báo tin lừa đảo',rows:[{big:'156',name:'Gọi, hoặc nhắn tin miễn phí',text:'Soạn LD, số điện thoại lừa đảo, nội dung, rồi gửi 156 hoặc 5656.',tel:'156'}]},
 ],sources:[LABOUR,['Tạp chí Luật sư Việt Nam: sinh viên tìm việc gia sư mắc nợ vay','https://lsvn.vn/canh-bao-sinh-vien-sap-bay-tuyen-gia-su-online-mac-no-khoan-vay-lai-suat-cao-a180702.html'],['CafeF: mua bán người núp bóng tuyển dụng','https://cafef.vn/canh-giac-voi-thu-doan-mua-ban-nguoi-nup-bong-tuyen-dung-viec-lam-188260901120028281.chn'],['Tiền Phong: bẫy việc nhẹ lương cao với tân sinh viên 2026','https://tienphong.vn/tan-sinh-vien-va-nhung-cam-bay-mua-nhap-hoc-post1871429.tpo']]},
 'editorial:interview-answers':{look:'page',cover:{kind:'chat',lines:['Điểm yếu của em là gì?','Dạ, em hay ôm việc…']},read:'giao-tiep-kho',blocks:[
  {type:'messages',tones:['Chưa đi làm','Đã đi làm'],cases:[
   {name:'Giới thiệu bản thân',texts:['Dạ em là …, vừa học xong …. Ở trường em lo phần … cho câu lạc bộ, sau ba tháng có thêm … người tham gia. Em nộp vào đây vì việc này cần đúng phần đó.','Dạ em là …, đã làm … năm mảng …. Ở chỗ gần nhất em phụ trách …, kết quả rõ nhất là …. Em muốn đi sâu vào … nên nộp vị trí này.']},
   {name:'Điểm yếu của bạn',texts:['Dạ em hay ôm việc một mình. Làm đồ án vừa rồi em tập chia việc ra bảng, ai nhận phần nào ghi tên phần đó, và nhóm xong trước hạn hai ngày.','Dạ em từng báo tin xấu hơi trễ. Giờ em tự đặt lệ: thấy có nguy cơ trễ là nhắn ngay trong ngày, kèm một cách gỡ.']},
   {name:'Sao nghỉ chỗ cũ?',texts:['Dạ việc đó là em làm thêm lúc còn học. Giờ học xong nên em tìm việc toàn thời gian ạ.','Dạ em học được nhiều ở đó. Phần em muốn làm lâu dài là …, mà ở chỗ cũ không còn dịp để làm sâu hơn.']},
   {name:'Muốn lương bao nhiêu?',texts:['Dạ em tìm hiểu thì vị trí này khoảng … tới … triệu. Em mong ở giữa khoảng đó, và muốn hỏi thêm về lương thử việc ạ.','Dạ em mong từ … tới … triệu, tính theo lương gross. Phần thưởng và bảo hiểm bên mình tính thế nào ạ?']},
   {name:'Sao chọn chỗ này?',texts:['Dạ em dùng … của bên mình từ năm …, thấy phần … làm rất kỹ. Em muốn học cách làm ra nó.','Dạ em thấy bên mình đang mở thêm …. Đúng mảng em từng làm ở …, nên em nghĩ mình giúp được ngay.']},
   {name:'Có hỏi gì không?',texts:['Dạ ba tháng đầu, anh/chị mong người mới làm được việc gì nhất ạ? Ai sẽ là người chỉ việc cho em?','Dạ một ngày của vị trí này thường ra sao ạ? Người làm trước em chuyển đi vì lý do gì?']},
  ]},
  {type:'list',title:'Một tiếng trước giờ hẹn',items:['Đọc lại tin tuyển dụng, gạch ra ba việc chính.','Gặp tại chỗ thì tới sớm mười phút, gặp online thì thử mạng và micro.','Mang theo bản in hồ sơ, sổ và bút.']},
 ]},
 'editorial:contract-lines':{look:'page',cover:{kind:'rows',rows:['Lương, ngày trả','Giờ làm, ngày nghỉ','Bảo hiểm'],done:1},read:'giay-to-quan-trong',blocks:[
  {type:'tick',title:'Đã thấy trong hợp đồng',copy:'Hợp đồng lao động phải có đủ:',says:['Đọc từng dòng, thấy mới đánh dấu.','Dòng nào mơ hồ thì hỏi luôn tại chỗ.','Đủ chín dòng. Đọc lại một lượt rồi hãy ký.'],groups:[
   {name:'Ai và việc gì',items:['Tên công ty, người ký và chức danh','Công việc và nơi làm việc','Thời hạn: từ ngày nào tới ngày nào']},
   {name:'Tiền',items:['Mức lương, phụ cấp, ngày trả, cách trả','Khi nào được xét tăng lương','Bảo hiểm xã hội, y tế, thất nghiệp']},
   {name:'Giờ giấc và an toàn',items:['Giờ làm, giờ nghỉ, ngày phép','Đồ bảo hộ, nếu việc cần','Đào tạo: ai trả tiền, có phải ở lại bao lâu không']},
  ]},
  {type:'pairs',title:'Gặp mấy dòng này thì khoan ký',heads:['Trong hợp đồng','Luật nói'],versus:true,rows:[['Nộp bằng gốc, căn cước gốc','Không ai được giữ bản chính của bạn'],['Đặt cọc tiền để được nhận việc','Không được bắt bảo đảm bằng tiền hay tài sản'],['Thử việc hưởng 70% lương','Ít nhất phải 85%'],['Làm lâu dài mà chỉ thoả thuận miệng','Từ một tháng trở lên phải có văn bản, hoặc hợp đồng điện tử']]},
 ],sources:[LABOUR]},
 'editorial:quit-well':{look:'ink',wide:true,cover:{kind:'big',big:'30 ngày',say:'báo trước, nếu hợp đồng từ 1 tới 3 năm'},read:'giao-tiep-kho',blocks:[
  {type:'calc',calc:'quit'},
  {type:'messages',title:'Nói sao cho êm',tones:['Nói trực tiếp','Gửi thư'],cases:[
   {name:'Xin nghỉ',texts:['Anh/chị ơi, em xin nói chuyện riêng mười phút. Em quyết định nghỉ từ ngày …, em báo sớm để mình kịp sắp người. Phần việc của em, em sẽ bàn giao xong trước ngày đó.','Kính gửi anh/chị …, em xin chấm dứt hợp đồng lao động từ ngày …, báo trước … ngày. Em sẽ bàn giao … cho … trước ngày …. Nhờ công ty chốt giúp em lương, ngày phép còn lại và bảo hiểm. Em cảm ơn anh/chị đã chỉ việc cho em thời gian qua.']},
   {name:'Được mời ở lại',texts:['Em cảm ơn anh/chị đã giữ em. Em nghĩ kỹ rồi và vẫn xin nghỉ ạ. Em sẽ làm trọn tới ngày cuối.','Em cảm ơn anh/chị về đề nghị mới. Em đã cân nhắc và vẫn xin nghỉ từ ngày …. Em mong còn dịp làm việc chung.']},
  ]},
  {type:'list',title:'Nghỉ ngay được, không cần báo trước, khi',items:['Không được trả đủ lương, hoặc lương trả trễ hạn.','Không được làm đúng việc, đúng nơi đã thoả thuận.','Bị ngược đãi, nhục mạ hoặc quấy rối tình dục.','Nơi tuyển nói sai sự thật về công việc.']},
 ],sources:[LABOUR]},
};

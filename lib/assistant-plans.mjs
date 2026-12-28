import {foldText} from './everyday-math.mjs';

/* Mẫu 298 và 301: câu trả lời dài chia thành nhiều phần, mỗi chủ đề dùng một kiểu riêng.
 * - tree (298, Sơ đồ nhánh): chủ đề chia theo nhóm việc, xem toàn cảnh rồi mở từng nhánh.
 * - timed (301, Thời gian từng phần): chủ đề làm trong một buổi, mỗi phần có thời lượng ước chừng.
 * Đây là gợi ý chung soạn sẵn, không dùng dữ liệu của bạn; không ghi giá tiền hay quy định pháp lý cụ thể. */

export const ASSISTANT_OUTLINE_LAYOUTS=['tree','timed'];
export const ASSISTANT_OUTLINE_MAX_PARTS=5;
export const ASSISTANT_OUTLINE_MAX_ITEMS=5;

/** Hình 3D cho từng phần; chỉ các tên trong danh sách này được hiển thị. */
export const ASSISTANT_OUTLINE_ART={
 alarm:'/fix-art/t-alarm.webp',backpack:'/fix-art/t-backpack.webp',book:'/fix-art/t-book.webp',calendar:'/fix-art/t-calendar.webp',
 clean:'/fix-art/t-clean.webp',course:'/fix-art/t-course.webp',documents:'/fix-art/t-documents.webp',goals:'/fix-art/t-goals.webp',
 groceries:'/fix-art/t-groceries.webp',key:'/fix-art/t-key.webp',lunchbox:'/fix-art/t-lunchbox.webp','moving-box':'/fix-art/t-moving-box.webp',
 notepad:'/fix-art/t-notepad.webp',online:'/fix-art/t-online.webp',planner:'/fix-art/t-planner.webp',rent:'/fix-art/t-rent.webp',
 room:'/fix-art/t-room.webp',safety:'/fix-art/t-safety.webp','shared-bill':'/fix-art/t-shared-bill.webp',shirt:'/fix-art/t-shirt.webp',
 wastebasket:'/fix-art/t-wastebasket.webp',weekender:'/fix-art/t-weekender.webp','work-desk':'/fix-art/t-work-desk.webp',
 messages:'/writing-art/messages-v1.webp',
};
/** @param {string|undefined} key */
export const assistantOutlineArt=key=>key&&Object.hasOwn(ASSISTANT_OUTLINE_ART,key)?ASSISTANT_OUTLINE_ART[key]:null;

/** “40 phút”, “1 giờ”, “2,5 giờ”, “2 giờ 20 phút”. */
export function outlineMinutesLabel(minutes){
 const m=Math.max(0,Math.round(Number(minutes)||0));
 if(m<60)return m+' phút';
 const h=Math.floor(m/60),rest=m%60;
 return rest===0?h+' giờ':rest===30?h+',5 giờ':h+' giờ '+rest+' phút';
}
/** @param {{parts:{minutes?:number}[]}} outline */
export const outlineTotalMinutes=outline=>outline.parts.reduce((sum,part)=>sum+(part.minutes||0),0);

const part=(title,art,items,minutes)=>({title,art,items,...(minutes?{minutes}:{})});

/** Nội dung soạn sẵn. topic: chủ đề; ask: câu hỏi cần kế hoạch (không phải lệnh tạo việc hay nhắc). */
export const ASSISTANT_PLANS=[
 {
  id:'moving',layout:'tree',root:'Chuyển trọ',art:'moving-box',mode:'prepare',
  topic:/chuyen (tro|phong|nha)|don (tro|phong|nha) (moi|di cho khac)/,
  title:'Kế hoạch chuyển trọ',
  copy:'Mình chia việc chuyển trọ thành 5 nhánh. Chạm từng nhánh để xem việc trong đó; làm nhánh nào trước cũng được.',
  parts:[
   part('Trước ngày chuyển','calendar',['Báo chủ trọ cũ và hẹn ngày trả phòng','Chụp ảnh phòng cũ để đối chiếu khi trả cọc','Hẹn xe chở đồ hoặc người giúp','Chuẩn bị thùng giấy, băng keo']),
   part('Đóng gói','weekender',['Quần áo vào túi lớn','Đồ dễ vỡ bọc giấy báo hoặc khăn','Giấy tờ, sạc, thuốc để riêng một túi mang theo người','Ghi tên nhóm đồ lên từng thùng']),
   part('Ngày chuyển','planner',['Dọn nốt đồ nhỏ trước khi xe tới','Chất đồ nặng trước, đồ dễ vỡ sau cùng','Rà lại phòng cũ: tủ, ngăn kéo, nhà tắm','Ở phòng mới: thử điện, nước, khóa cửa']),
   part('Chi phí','shared-bill',['Hỏi trước giá xe và phí bốc vác','Để riêng tiền cọc phòng mới','Ghi các khoản đã chi vào Ví','Hỏi ngày nhận lại cọc phòng cũ']),
   part('Sau khi chuyển','key',['Đổi địa chỉ nhận hàng','Hỏi chủ trọ mới về việc đăng ký tạm trú','Lưu số chủ trọ mới','Ghi chỉ số điện, nước lúc nhận phòng']),
  ],
  actions:[{app:'moving',label:'Mở Chuyển phòng'},{app:'message',label:'Soạn tin báo chủ trọ',variant:'move'}],
  followUps:['Soạn tin báo chủ trọ trả phòng','Nhắc tôi 20h tối nay gọi xe chuyển đồ'],
 },
 {
  id:'interview',layout:'tree',root:'Phỏng vấn',art:'work-desk',mode:'prepare',
  topic:/phong van/,
  title:'Chuẩn bị cho buổi phỏng vấn',
  copy:'Mình chia phần chuẩn bị thành 5 nhánh. Chạm từng nhánh để xem; nếu còn ít thời gian, ưu tiên nhánh Câu trả lời và Ngày phỏng vấn.',
  parts:[
   part('Tìm hiểu trước','online',['Đọc lại mô tả công việc, gạch các yêu cầu chính','Xem nơi tuyển dụng làm gì, sản phẩm nào','Ghi giờ hẹn, địa chỉ hoặc đường dẫn và người liên hệ']),
   part('Câu trả lời','notepad',['Giới thiệu bản thân trong khoảng một phút','Chuẩn bị 2–3 ví dụ về việc đã làm','Nghĩ trước về điểm mạnh và điều đang cải thiện','Soạn 2 câu muốn hỏi lại nhà tuyển dụng']),
   part('Đồ mang theo','backpack',['CV in sẵn và bản trên điện thoại','Giấy tờ được yêu cầu, nếu có','Bút, sổ nhỏ, sạc dự phòng','Trang phục gọn, hợp với nơi làm việc']),
   part('Ngày phỏng vấn','alarm',['Đến sớm khoảng 10–15 phút','Phỏng vấn online: thử mạng, mic, camera trước','Tắt chuông điện thoại','Ghi tên người phỏng vấn']),
   part('Sau buổi phỏng vấn','messages',['Ghi lại các câu đã được hỏi','Gửi lời cảm ơn ngắn nếu phù hợp','Hẹn ngày hỏi lại kết quả theo mốc bên tuyển dụng nói']),
  ],
  actions:[{app:'calendar',label:'Đặt lời nhắc ngày phỏng vấn'},{app:'message',label:'Soạn lời cảm ơn',variant:'work'}],
  followUps:['Nhắc tôi 7h sáng mai đi phỏng vấn','Soạn lời cảm ơn sau phỏng vấn'],
 },
 {
  id:'living-alone',layout:'tree',root:'Ra ở riêng',art:'room',mode:'prepare',
  topic:/(ra|o) rieng|song (mot minh|rieng)|thue (tro|phong) lan dau|lan dau (thue|o) (tro|rieng)/,
  title:'Lần đầu ra ở riêng',
  copy:'Mình gom những điều cần lo khi ra ở riêng thành 5 nhánh. Chạm từng nhánh để xem; không cần xong hết trong tuần đầu.',
  parts:[
   part('Chỗ ở','rent',['Đọc kỹ hợp đồng trước khi ký','Hỏi rõ tiền điện, nước, rác, mạng tính thế nào','Chụp ảnh tình trạng phòng lúc nhận','Hỏi giờ giấc và nội quy của khu']),
   part('Tiền','shared-bill',['Chia tiền phòng, ăn uống, đi lại thành từng khoản','Để riêng một khoản dự phòng','Ghi chi tiêu vài tuần đầu để biết mức thật','Đặt nhắc ngày đóng tiền phòng']),
   part('Đồ dùng','groceries',['Đồ ngủ, móc áo, đồ vệ sinh cá nhân trước','Vài món bếp cơ bản','Món khác mua dần khi thật cần']),
   part('Giấy tờ','documents',['Giữ hợp đồng thuê và biên nhận tiền cọc','Cất bản chụp giấy tờ tùy thân ở nơi an toàn','Hỏi chủ trọ về việc đăng ký tạm trú']),
   part('An toàn','safety',['Lưu số chủ trọ và người thân','Biết chỗ cầu dao điện','Khóa cửa khi ra ngoài và khi ngủ','Gửi chìa dự phòng cho người tin cậy']),
  ],
  actions:[{app:'moving',label:'Mở Chuyển phòng'},{app:'money',label:'Mở Ví',variant:'budget'}],
  followUps:['Nhắc tôi đóng tiền phòng ngày 5 hằng tháng','Giấy tờ nào cần xem lại?'],
 },
 {
  id:'cleaning',layout:'timed',root:'Dọn phòng',mode:'split',
  topic:/don (phong|nha|dep)|tong ve sinh/,
  title:'Dọn phòng trong một buổi',
  copy:'Mình chia buổi dọn thành 5 phần, kèm thời gian ước chừng. Làm theo thứ tự này đỡ phải dọn lại; dừng ở phần nào cũng được.',
  parts:[
   part('Gom rác, đồ giặt','wastebasket',['Một túi rác, một giỏ đồ giặt','Gom chai lọ, giấy vụn quanh phòng','Mang rác ra ngoài luôn'],10),
   part('Bàn và kệ','work-desk',['Dọn mặt bàn, chỉ giữ đồ hay dùng','Lau bụi bàn và kệ','Gom giấy tờ lẻ vào một bìa'],20),
   part('Giường, quần áo','shirt',['Thay ga gối nếu đến lúc','Gấp hoặc treo quần áo đang để ngoài','Cất đồ ít mặc vào một chỗ'],20),
   part('Nhà tắm, góc bếp','clean',['Cọ bồn rửa và vòi','Lau mặt bếp, đổ rác bếp','Treo khăn cho khô'],15),
   part('Sàn nhà','room',['Quét từ trong ra cửa','Lau sàn rồi chờ khô','Kê lại đồ cho lối đi thoáng'],20),
  ],
  actions:[{app:'homecare',label:'Dọn một vùng'},{app:'tasks',label:'Mở Việc để bắt đầu'}],
  followUps:['Nhắc tôi 9h sáng mai dọn phòng','Tôi cần một khoảng tập trung'],
 },
 {
  id:'study',layout:'timed',root:'Ôn thi',mode:'split',
  topic:/on (thi|bai|tap)|hoc thi|chuan bi thi/,
  title:'Một buổi ôn thi',
  copy:'Mình chia buổi ôn thành 5 phần, kèm thời gian ước chừng. Thời gian chỉ để tham khảo; phần khó có thể kéo dài hơn.',
  parts:[
   part('Chuẩn bị chỗ ngồi','course',['Dọn bàn, để sẵn nước','Để điện thoại xa hoặc bật chế độ tập trung','Chọn 2–3 chủ đề cho buổi này'],10),
   part('Xem tổng quát','notepad',['Đọc lướt đề cương hoặc mục lục','Đánh dấu phần chưa chắc'],25),
   part('Phần khó nhất','book',['Học các phần đã đánh dấu','Tự giải thích lại bằng lời của mình','Nghỉ khoảng 10 phút ở giữa'],50),
   part('Làm thử','goals',['Làm đề cũ hoặc câu hỏi cuối chương','Bấm giờ như khi thi','Xem lại câu làm sai'],40),
   part('Tóm lại','planner',['Ghi 5 ý chính lên một trang','Ghi phần cần ôn ở buổi sau'],15),
  ],
  actions:[{app:'tasks',label:'Mở Việc để bắt đầu'},{app:'calendar',label:'Đặt lịch buổi ôn sau'}],
  followUps:['Tôi cần một khoảng tập trung','Nhắc tôi 19h tối mai ôn tiếp'],
 },
 {
  id:'meal-prep',layout:'timed',root:'Nấu sẵn',mode:'split',
  topic:/nau san|nau (truoc|mot lan) cho (ca )?tuan|chuan bi (do an|bua an) cho (ca )?tuan|meal prep/,
  title:'Nấu sẵn đồ ăn cho mấy ngày',
  copy:'Mình chia buổi nấu sẵn thành 4 phần, kèm thời gian ước chừng. Nấu ít món, dễ hâm lại sẽ đỡ mệt hơn.',
  parts:[
   part('Chọn món','notepad',['Chọn 2–3 món dễ hâm lại','Xem đồ đang có trong bếp','Ghi danh sách cần mua'],15),
   part('Đi chợ','groceries',['Mua theo danh sách','Ưu tiên rau củ để được lâu'],45),
   part('Sơ chế và nấu','alarm',['Rửa, cắt rau củ; ướp thịt cá','Nấu món lâu chín trước','Tranh thủ nấu cơm, luộc rau cùng lúc'],90),
   part('Chia hộp, cất','lunchbox',['Để nguội bớt rồi chia hộp','Ghi ngày nấu lên hộp','Ăn món dễ hỏng trước'],20),
  ],
  actions:[{app:'meal',label:'Mở Bếp của bạn'},{app:'shopping',label:'Mở Cần mua'}],
  followUps:['Có món nào cần mua không?','Nhắc tôi 8h sáng chủ nhật đi chợ'],
 },
];

/* Câu hỏi muốn có kế hoạch; lệnh “thêm, tạo, ghi, nhắc, soạn…” vẫn đi đường chuẩn bị nhanh như trước. */
const ASK=/^chuan bi\b|lam gi|lam the nao|the nao|ra sao|bat dau tu dau|ke hoach|lo trinh|can gi|can lam|can chuan bi|chuan bi gi|chuan bi (cho|truoc)|nhung gi|bao lau|goi y|nen lam|giup (toi|minh|em) (len|lap|chia)|len (ke hoach|lich)|\bchia\b.*\b(phan|buoc)\b/;
const COMMAND=/^(them|tao|ghi|luu|nhac|soan|viet|dat|mo|tim)\b/;

/** Chủ đề có kế hoạch chia phần cho câu hỏi này, hoặc null. */
export function assistantPlan(text){
 const q=foldText(String(text||'')).trim();
 if(!q||COMMAND.test(q))return null;
 if(!ASK.test(q)&&!/\?\s*$/.test(String(text)))return null;
 return ASSISTANT_PLANS.find(plan=>plan.topic.test(q))||null;
}

/** Bản dữ liệu gắn vào câu trả lời; “short” chỉ giữ hai việc đầu của mỗi phần. */
export function assistantPlanOutline(plan,short=false){
 return {layout:plan.layout,root:plan.root,...(plan.art?{art:plan.art}:{}),general:true,
  parts:plan.parts.map(p=>({title:p.title,...(p.art?{art:p.art}:{}),items:short?p.items.slice(0,2):[...p.items],...(p.minutes?{minutes:p.minutes}:{})}))};
}

/** Kiểm tra dữ liệu chia phần khi đọc lại từ lịch sử. */
export function validAssistantOutline(outline){
 const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
 const text=(v,n)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
 const keys=(v,allowed)=>Object.keys(v).every(k=>allowed.includes(k));
 const art=v=>v===undefined||typeof v==='string'&&Object.hasOwn(ASSISTANT_OUTLINE_ART,v);
 if(!object(outline)||!keys(outline,['layout','root','art','parts','general'])||!ASSISTANT_OUTLINE_LAYOUTS.includes(outline.layout)||!text(outline.root,40)||!art(outline.art))return false;
 if(outline.general!==undefined&&outline.general!==true)return false;
 if(!Array.isArray(outline.parts)||outline.parts.length<2||outline.parts.length>ASSISTANT_OUTLINE_MAX_PARTS)return false;
 const timed=outline.layout==='timed';
 return outline.parts.every(p=>object(p)&&keys(p,['title','art','items','minutes'])&&text(p.title,40)&&art(p.art)&&
  Array.isArray(p.items)&&p.items.length>=1&&p.items.length<=ASSISTANT_OUTLINE_MAX_ITEMS&&p.items.every(item=>text(item,120))&&
  (timed?Number.isInteger(p.minutes)&&p.minutes>=1&&p.minutes<=600:p.minutes===undefined));
}

/** Dòng chữ cho sao chép và tải lịch sử. */
export function assistantOutlineLines(outline){
 const lines=[];
 if(outline.layout==='timed')lines.push('Tổng thời gian khoảng '+outlineMinutesLabel(outlineTotalMinutes(outline)));
 for(const p of outline.parts){
  lines.push(p.title+(p.minutes?' ('+outlineMinutesLabel(p.minutes)+')':'')+':');
  for(const item of p.items)lines.push('- '+item);
 }
 return lines;
}

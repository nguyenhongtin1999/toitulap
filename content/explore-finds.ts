// Khám phá · Phần bên trong từng bài: khối tính thử, thẻ lật, danh sách, tin nhắn mẫu… Tên, lời mở đầu và ba điều để nhớ ở content/explore-catalog.ts.
// Ba túi Đi làm, Sức khoẻ, Tết nằm ở tệp riêng: content/explore-work.ts, content/explore-health.ts, content/explore-tet.ts.
// Viết lại từ các nguồn ghi ở `sources`, đối chiếu tháng 12/2026. Số tiền trong ví dụ là ví dụ; giá điện, thuế và số hỗ trợ lấy từ nơi app đang dùng chung.
import type {Find} from '../lib/explore-finds.ts';
import {MOOD_HELPLINES} from './mood-catalog.ts';
import {TET_FINDS} from './explore-tet.ts';
import {WORK_FINDS} from './explore-work.ts';
import {HEALTH_FINDS} from './explore-health.ts';

export const FINDS_REVIEWED='12/2026';
const line=(id:string)=>MOOD_HELPLINES.find(item=>item.id===id)!;
const SCALE=['Đúng','Sai'] as const;
const FSIS=['Bộ Nông nghiệp Mỹ (FSIS): đồ ăn thừa và an toàn thực phẩm (tiếng Anh)','https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/leftovers-and-food-safety'] as const;
const COLD=['FoodSafety.gov: bảng thời gian giữ lạnh (tiếng Anh)','https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts'] as const;
const CDC_FOOD=['CDC: phòng ngộ độc thực phẩm (tiếng Anh)','https://www.cdc.gov/food-safety/prevention/index.html'] as const;
const WHO_KEYS=['WHO: Năm chìa khoá an toàn thực phẩm (tiếng Anh)','https://www.who.int/activities/promoting-safe-food-handling'] as const;
const CDC_SLEEP=['CDC: Bao nhiêu giờ ngủ là đủ (tiếng Anh)','https://www.cdc.gov/sleep/about/'] as const;
const POWER=['SGGP: chi tiết giá bán lẻ điện từ 1/11/2026','https://www.sggp.org.vn/chi-tiet-gia-ban-le-dien-ap-dung-tu-ngay-1-11-2026-post880092.html'] as const;
const POWER_FINE=['Cổng PBGDPL Cần Thơ: thu tiền điện của người thuê cao hơn quy định (Nghị định 133/2026)','https://pbgdpl.cantho.gov.vn/nguoi-cho-thue-nha-thu-tien-dien-cua-nguoi-thue-nha-cao-hon-quy-dinh-co-the-bi-phat-den-30-trieu-dong'] as const;

export const FINDS:Record<string,Find>={
 // ---------------------------------------------------------------- Bữa ăn
 'editorial:one-pan':{look:'strong',cover:{kind:'pills',pills:['Cơm nguội','Trứng','Cà chua']},read:'mon-mot-chao-20-phut',blocks:[
  {type:'combine',combine:'pan'},
  {type:'list',title:'Thiếu một nhóm thì thay bằng gì',items:['Hết tinh bột: ăn món xào với bắp luộc hoặc khoai.','Hết đạm: thêm một nắm đậu phộng rang hoặc rong biển.','Hết rau tươi: rau đông lạnh cho thẳng vào chảo, khỏi rã đông.']},
 ]},
 'editorial:two-hours':{look:'strong',wide:true,cover:{kind:'big',big:'2 giờ',say:'là hạn của đồ ăn để ngoài tủ lạnh'},read:'an-toan-thuc-pham',blocks:[
  {type:'calc',calc:'leftover'},
  {type:'bars',title:'Trong ngăn mát, nên ăn trong',rows:[{name:'Gà, cá, thịt xay còn sống',show:'1–2 ngày',part:.12},{name:'Cơm, món mặn đã nấu',show:'3–4 ngày',part:.24},{name:'Thịt heo, bò nguyên miếng còn sống',show:'3–5 ngày',part:.30},{name:'Trứng luộc',show:'1 tuần',part:.42},{name:'Trứng sống còn vỏ',show:'3–5 tuần',part:1}]},
  {type:'text',title:'Đang nóng có cất được không?',text:'Được. Chia ra hộp nông cho mau nguội rồi cho vào ngăn mát luôn. Đợi nguội hẳn ngoài bàn mới là lúc dễ quá hạn.'},
 ],sources:[FSIS,COLD]},
 'editorial:fridge-facts':{look:'page',cover:{kind:'quote',say:'“Đồ nóng phải để nguội hẳn rồi mới cất.”',chips:SCALE},read:'sap-xep-tu-lanh-nho',blocks:[
  {type:'flip',answers:SCALE,cards:[
   {say:'Đồ nóng phải để nguội hẳn rồi mới cất tủ lạnh.',right:1,why:'Chia vào hộp nông rồi cất luôn. Để ngoài đợi nguội hẳn rất dễ quá mốc 2 giờ.'},
   {say:'Thịt gà nên rửa dưới vòi trước khi nấu.',right:1,why:'Nước bắn mang vi khuẩn ra bồn rửa, thớt và rau sống. Nấu chín kỹ mới diệt được chúng.'},
   {say:'Không có mùi lạ nghĩa là còn ăn được.',right:1,why:'Vi khuẩn gây ngộ độc thường không làm đồ ăn đổi mùi hay đổi màu. Nhìn số ngày, đừng tin mũi.'},
   {say:'Để thịt rã đông trên bàn từ sáng tới chiều.',right:1,why:'Mặt ngoài đã ấm khi bên trong còn đá. Rã trong ngăn mát, ngâm nước lạnh cả túi kín, hoặc lò vi sóng rồi nấu ngay.'},
   {say:'Ngăn mát nên lạnh dưới 5°C.',right:0,why:'Dưới 5°C vi khuẩn mọc chậm hẳn. Đặt một nhiệt kế nhỏ trong ngăn mát một ngày là biết tủ nhà mình đã đủ lạnh chưa.'},
  ]},
  {type:'list',title:'Ngăn nào để gì',items:['Ngăn trên: đồ đã nấu, sữa chua.','Ngăn giữa: trứng, sữa đã mở.','Ngăn dưới cùng: thịt cá sống trong hộp kín.','Cửa tủ: nước chấm, nước uống. Đây là chỗ ấm nhất.']},
 ],sources:[FSIS,CDC_FOOD,WHO_KEYS]},
 'editorial:cook-or-buy':{look:'paper',cover:{kind:'sum',say:'dư mỗi tháng khi đổi 5 bữa một tuần'},blocks:[
  {type:'calc',calc:'cook'},
  {type:'text',title:'Đừng tính thiếu',text:'Gas, điện, gia vị thêm vài nghìn mỗi bữa. Nấu hai phần một lần thì tiền đó chia đôi, công rửa chén cũng vậy.'},
 ]},
 'editorial:pantry-12':{look:'page',cover:{kind:'rows',rows:['Gạo','Trứng','Đậu hũ'],done:2},read:'gia-vi-co-ban-cach-nem',blocks:[
  {type:'tick',title:'Nhà mình đang có',copy:'Cần mua thêm cho bếp:',says:['Mở tủ ra xem rồi chạm vào món đang có.','Phần chưa đánh dấu là danh sách đi chợ.','Đủ cả mười hai. Tối nay nấu gì cũng được.'],groups:[
   {name:'Để ngoài',items:['Gạo','Mì gói, bún khô hoặc nui','Cá hộp hoặc thịt hộp','Hành, tỏi']},
   {name:'Ngăn mát',items:['Trứng','Đậu hũ','Cà rốt, bắp cải']},
   {name:'Ngăn đá',items:['Thịt chia sẵn từng phần một bữa','Rau đông lạnh']},
   {name:'Gia vị',items:['Nước mắm','Dầu ăn','Muối, đường, tiêu']},
  ]},
  {type:'list',title:'Từ mười hai món này ra được',items:['Cơm chiên trứng cà rốt.','Đậu hũ chiên, bắp cải luộc chấm nước mắm.','Nui xào cá hộp.','Canh trứng, cơm và thịt rim.']},
 ]},
 'editorial:five-fists':{look:'strong',wide:true,cover:{kind:'big',big:'5 nắm',say:'rau quả một ngày, mỗi nắm chừng 80 g'},blocks:[
  {type:'tick',title:'Hôm nay ăn được mấy nắm?',daily:true,says:['Chạm vào nắm đã ăn. Sang ngày mới tự đếm lại.','Tối nay thêm một đĩa rau là gần đủ.','Đủ năm nắm rồi.'],groups:[{items:['Sáng: một quả chuối','Trưa: một nắm rau luộc','Xế: nửa quả ổi hoặc hai quả quýt','Tối: một tô canh rau','Tối: vài lát dưa leo, cà chua']}]},
  {type:'pairs',title:'Cái nào tính, cái nào không',heads:['Không tính','Tính'],versus:true,rows:[['Khoai tây, khoai lang, khoai mì','Rau luộc, canh rau, rau trộn'],['Nước ép thêm đường','Trái cây nguyên miếng'],['Mứt, trái cây ngâm đường','Rau đông lạnh, nấu lên như rau tươi']]},
 ],sources:[['WHO: chế độ ăn lành mạnh (tiếng Anh)','https://www.who.int/news-room/fact-sheets/detail/healthy-diet']]},
 'editorial:first-meal':{art:'/explore-finds/chencom.webp',look:'ink',cover:{kind:'pills',pills:['Gần hết pin','Còn một nửa','Còn đầy']},read:'mon-mot-chao-20-phut',blocks:[
  {type:'choose',ask:'Tối nay bạn còn bao nhiêu sức?',options:[
   {name:'Gần hết pin',head:'Cơm, trứng luộc, dưa leo',text:'12 phút, không cần chảo.',steps:['Nước sôi thì thả trứng, bấm giờ 9 phút.','Trong lúc đợi, thái dưa leo.','Dằm trứng với nước mắm, ăn cùng cơm nóng.']},
   {name:'Còn một nửa',head:'Đậu hũ chiên và canh rau',text:'20 phút, một chảo một nồi.',steps:['Áp chảo đậu hũ vàng hai mặt.','Nước sôi thả rau, thêm vài lát hành.','Nêm canh nhạt thôi, có nước mắm để chấm.']},
   {name:'Còn đầy',head:'Thịt kho trứng cho hai ngày',text:'45 phút, mai khỏi nấu.',steps:['Ướp thịt với nước mắm, đường, tỏi 15 phút.','Kho lửa nhỏ 30 phút, thả trứng luộc vào.','Múc phần của mai ra hộp nông, cất tủ ngay tối đó.']},
  ]},
 ]},

 // ---------------------------------------------------------------- Nhà cửa
 'editorial:ten-minute-rescue':{look:'strong',cover:{kind:'big',big:'10:00',say:'năm chặng, mỗi chặng 2 phút'},read:'don-nha-15-phut',blocks:[
  {type:'timer',done:'Xong. Pha nước rồi mở cửa thôi.',steps:[
   {name:'Gom đồ',text:'Cầm một cái giỏ, nhặt mọi thứ sai chỗ bỏ vào. Chưa cần cất.',seconds:120},
   {name:'Chén, ly',text:'Dồn hết vào bồn, xả nước ngâm. Lau khô mặt bếp.',seconds:120},
   {name:'Mặt bàn',text:'Lau bàn, bệ cửa, bồn rửa mặt bằng một khăn ẩm.',seconds:120},
   {name:'Nhà tắm',text:'Đổ rác, lau gương, treo khăn sạch, đậy nắp bồn cầu.',seconds:120},
   {name:'Sàn và mùi',text:'Quét lối đi, mở cửa sổ, giũ thẳng ga giường.',seconds:120},
  ]},
 ]},
 'editorial:never-mix':{look:'ink',wide:true,cover:{kind:'swap',from:'Javel + giấm = sạch hơn',to:'Javel + giấm = khí clo'},read:'chat-tay-rua-dung-viec',blocks:[
  {type:'danger',rows:[
   {a:'Nước tẩy Javel',b:'Giấm, chanh, nước tẩy bồn cầu',out:'Khí clo',text:'Cay mắt, ho, khó thở. Nhà tắm càng kín càng nguy hiểm.'},
   {a:'Nước tẩy Javel',b:'Nước lau kính có amoniac',out:'Khí cloramin',text:'Ho, chảy nước mắt, tức ngực. Nước tiểu cũng có amoniac, nên xả sạch bồn cầu trước.'},
   {a:'Nước tẩy Javel',b:'Bất kỳ chai tẩy nào khác',out:'Đừng thử',text:'Không chắc trong chai có gì thì coi như không trộn được. Javel chỉ pha với nước.'},
  ]},
  {type:'list',title:'Lỡ trộn rồi thì',items:['Ra khỏi phòng ngay, đừng cúi xuống lau.','Mở cửa cho thoáng nếu với tới mà không phải hít thêm.','Khó thở hoặc tức ngực không giảm: gọi 113 hoặc 115.']},
 ],sources:[['Sở Y tế bang Washington: nguy hiểm khi trộn javel (tiếng Anh)','https://doh.wa.gov/community-and-environment/contaminants/bleach-mixing-dangers'],['Bộ Y tế Canada: không trộn javel với chất tẩy khác (tiếng Anh)','https://recalls-rappels.canada.ca/en/alert-recall/reduce-your-risk-toxic-gases-never-mix-bleach-other-cleaning-products']]},
 'editorial:room-power':{look:'strong',wide:true,cover:{kind:'sum',say:'thu dư mỗi tháng: 2 người, 150 kWh, giá 4.000đ'},read:'tien-dien-phong-tro',blocks:[
  {type:'calc',calc:'power'},
  {type:'messages',title:'Hỏi chủ nhà thế nào cho khéo',tones:['Hỏi trước','Nói rõ'],cases:[{name:'Tiền điện',texts:['Dạ anh/chị cho em hỏi tiền điện phòng em đang tính theo giá nào ạ? Em thấy từ 1/11 có biểu giá mới nên muốn hiểu cho đúng.','Dạ em xem lại thì tiền điện phòng em đang cao hơn giá bán lẻ điện sinh hoạt. Anh/chị tính lại giúp em theo biểu giá mới, và khai số người ở với điện lực giúp em nhé ạ.']}]},
  {type:'text',title:'Quy định nói gì',text:'Người cho thuê chỉ được thu theo giá bán lẻ điện sinh hoạt. Thu cao hơn có thể bị phạt 20 đến 30 triệu đồng và phải trả lại phần thu dư. Chưa khai số người thì tính theo giá bậc 3.'},
 ],sources:[POWER,POWER_FINE]},
 'editorial:sixty-percent':{look:'page',cover:{kind:'big',big:'60%',say:'là mốc ẩm nên giữ phòng ở dưới'},read:'mua-mua-chong-am-moc',blocks:[
  {type:'choose',ask:'Phòng bạn đang gặp chuyện nào?',options:[
   {name:'Đồ phơi mãi không khô',head:'Phơi thưa, quạt thổi ngang',steps:['Vắt thêm một lượt trước khi phơi.','Mỗi món cách nhau một bàn tay.','Quạt thổi ngang dây, không thổi thẳng xuống.','Đồ còn ẩm thì chưa cất vào tủ.']},
   {name:'Tường lốm đốm mốc',head:'Lau, để khô, rồi tìm chỗ thấm',steps:['Đeo khẩu trang và găng tay.','Lau bằng nước pha chất tẩy rửa, để khô hẳn.','Kê tủ cách tường vài phân.','Mốc trở lại hoặc lan rộng: chụp ảnh, báo chủ nhà tìm chỗ thấm.']},
   {name:'Sàn đổ mồ hôi ngày nồm',head:'Đóng cửa, bật hút ẩm',steps:['Ngày nồm, mở cửa là rước thêm hơi nước vào.','Bật máy lạnh ở chế độ Dry hoặc máy hút ẩm.','Lau sàn bằng khăn khô, đừng dùng khăn ướt.']},
   {name:'Nhà tắm lúc nào cũng ướt',head:'Cho hơi nước một lối ra',steps:['Tắm xong mở cửa hoặc bật quạt hút 20 phút.','Gạt nước trên tường và sàn, mất một phút.','Khăn tắm treo chỗ có gió, đừng vắt chồng lên nhau.']},
  ]},
  {type:'facts',title:'Hai con số để nhớ',rows:[{big:'60%',name:'Độ ẩm nên giữ ở dưới mốc này',text:'Đẹp nhất là từ 30 đến 50%.'},{big:'48 giờ',name:'Đồ ướt phải khô trong khoảng này',text:'Khô trong 24 đến 48 giờ thì mốc thường chưa kịp mọc.'}]},
 ],sources:[['EPA: hướng dẫn ngắn về nấm mốc, độ ẩm và nhà ở (tiếng Anh)','https://www.epa.gov/mold/brief-guide-mold-moisture-and-your-home']]},
 'editorial:cleaning-myths':{look:'paper',cover:{kind:'quote',say:'“Giấm trộn baking soda sạch gấp đôi.”',chips:SCALE},read:'chat-tay-rua-dung-viec',blocks:[
  {type:'flip',answers:SCALE,cards:[
   {say:'Giấm trộn baking soda thì tẩy sạch gấp đôi.',right:1,why:'Hai thứ triệt tiêu nhau, còn lại gần như nước và bọt. Dùng riêng: baking soda để chà, giấm để tẩy cặn vôi.'},
   {say:'Vết máu phải giặt nước nóng mới ra.',right:1,why:'Nước nóng làm protein trong máu bám chặt vào vải. Xả nước lạnh trước, càng sớm càng tốt.'},
   {say:'Để máy lạnh 16°C thì phòng mát nhanh hơn.',right:1,why:'Máy không thổi lạnh hơn, chỉ chạy lâu hơn và tốn điện hơn. Để 26 đến 28°C rồi bật thêm quạt.'},
   {say:'Phơi nắng gối, nệm giúp bớt ẩm và bớt mùi.',right:0,why:'Nắng và gió làm khô, mà khô thì mốc và mạt bụi khó sống. Lật mặt sau một, hai giờ.'},
   {say:'Càng nhiều nước rửa chén thì chén càng sạch.',right:1,why:'Phần dư chỉ làm bạn xả lâu hơn, tốn nước hơn. Vài giọt pha loãng trong thau là đủ cho một bữa.'},
   {say:'Lau nhà nên bắt đầu từ cửa ra vào.',right:1,why:'Bắt đầu từ góc xa nhất rồi lùi dần ra cửa, để không giẫm lên chỗ vừa lau.'},
  ]},
 ],sources:[['Bộ Năng lượng Mỹ: đặt nhiệt độ máy lạnh (tiếng Anh)','https://www.energy.gov/energysaver/thermostats']]},
 'editorial:move-in-photos':{look:'page',cover:{kind:'rows',rows:['Số công tơ điện','Ổ khoá, chìa','Tường, trần'],done:1},blocks:[
  {type:'tick',title:'Đã chụp',says:['Đứng giữa phòng, chụp bốn góc trước.','Chụp gần chỗ trầy, chỗ ố, để thấy rõ.','Đủ bộ. Gửi chủ nhà ngay hôm nay.'],groups:[
   {name:'Cả phòng',items:['Bốn góc phòng','Trần nhà: vết ố, vết nứt','Sàn: gạch nứt, mẻ']},
   {name:'Cửa',items:['Cửa chính, ổ khoá, số chìa đã nhận','Cửa sổ, chấn song, rèm']},
   {name:'Điện nước',items:['Số trên công tơ điện','Số trên đồng hồ nước','Vòi nước, bồn rửa khi đang chảy','Ổ cắm, công tắc, bình nóng lạnh']},
   {name:'Đồ có sẵn',items:['Máy lạnh, tủ lạnh, quạt','Giường, tủ, bàn: chỗ trầy xước','Bồn cầu, gương, vòi sen']},
  ]},
  {type:'messages',title:'Gửi kèm một câu',tones:['Gửi ảnh'],cases:[{name:'Gửi chủ nhà',texts:['Dạ em gửi anh/chị ảnh hiện trạng phòng lúc em nhận hôm nay. Số điện đầu kỳ là …, số nước là …. Có gì chưa đúng anh/chị nhắn lại giúp em nhé ạ.']}]},
 ]},
 'editorial:one-corner':{art:'/explore-finds/denban.webp',look:'page',cover:{kind:'big',big:'5:00',say:'cho đúng một chiếc bàn'},read:'don-nha-15-phut',blocks:[
  {type:'timer',done:'Góc này xong rồi. Phần còn lại để hôm khác.',steps:[
   {name:'Cất ba món',text:'Tìm ba món đang nằm sai chỗ trên bàn, trả về chỗ của nó.',seconds:90},
   {name:'Lau mặt bàn',text:'Nhấc hết đồ lên, lau một lượt bằng khăn ẩm.',seconds:120},
   {name:'Để lại món cần',text:'Chỉ đặt lại thứ bạn dùng hôm nay. Phần dư cho vào ngăn kéo.',seconds:90},
  ]},
 ]},

 // ---------------------------------------------------------------- Tiền bạc
 'editorial:price-in-hours':{look:'strong',cover:{kind:'sum',say:'làm để mua món 1 triệu, nếu lương 9 triệu'},blocks:[
  {type:'calc',calc:'hours'},
  {type:'text',title:'Câu hỏi thật',text:'Nếu có người trả đúng số tiền đó cho từng ấy giờ làm, và bạn được chọn giữa tiền với món đồ, bạn lấy cái nào?'},
 ]},
 'editorial:runway':{look:'strong',wide:true,cover:{kind:'big',big:'3 tháng',say:'là mốc nhiều người chọn cho quỹ phòng thân'},read:'quy-khan-cap',blocks:[
  {type:'calc',calc:'runway'},
  {type:'list',title:'Một tháng sống hết gồm những gì',items:['Tiền nhà, điện, nước, mạng.','Ăn uống, đi lại, thuốc men.','Khoản phải trả đều: nợ, học phí, gửi về nhà.','Không tính: mua sắm, du lịch, quán xá.']},
 ]},
 'editorial:card-minimum':{look:'ink',cover:{kind:'sum',say:'mới hết nợ 10 triệu, nếu trả tối thiểu'},read:'snowball-hay-avalanche',blocks:[
  {type:'calc',calc:'card'},
  {type:'text',title:'Vì sao lâu vậy?',text:'Mức tối thiểu tính theo phần trăm dư nợ. Nợ giảm thì số phải trả cũng giảm theo, nên phần lớn tiền bạn đóng chỉ đủ trả lãi.'},
 ]},
 'editorial:cheap-or-costly':{look:'page',cover:{kind:'quote',say:'“Mua thêm 60K để được miễn phí ship 20K.”',chips:['Rẻ thật','Đắt ngầm']},read:'dich-vu-dang-ky-ra-soat',blocks:[
  {type:'flip',answers:['Rẻ thật','Đắt ngầm'],cards:[
   {say:'Mua thêm món 60.000đ để được miễn phí ship 20.000đ.',right:1,why:'Bạn trả 60 nghìn để khỏi trả 20 nghìn. Trừ khi món thêm vốn đã nằm trong danh sách cần mua.'},
   {say:'Đôi giày 900.000đ đi được ba năm, thay vì đôi 300.000đ hỏng sau sáu tháng.',right:0,why:'900 nghìn chia 36 tháng là 25 nghìn mỗi tháng. Đôi kia 50 nghìn mỗi tháng, mà phải đi mua sáu lần.'},
   {say:'Dùng thử miễn phí 7 ngày, có nhập thẻ.',right:1,why:'Quên huỷ một lần là mất cả tháng tiền. Đăng ký xong đặt luôn lời nhắc huỷ vào ngày thứ sáu.'},
   {say:'Bao gạo 5 kg rẻ hơn mua lẻ từng ký.',right:0,why:'Miễn là ăn hết khi gạo còn ngon. Một người nấu mỗi ngày dùng hết trong khoảng một, hai tháng.'},
   {say:'Trả góp 0%, phí chuyển đổi 3%.',right:1,why:'Món 10 triệu thành 10 triệu 300. Hỏi đủ ba thứ: phí chuyển đổi, giá trả thẳng, phí khi trả trước hạn.'},
   {say:'Áo giảm 50%, bạn chưa từng định mua.',right:1,why:'Không mua thì giảm được 100%.'},
  ]},
 ]},
 'editorial:ask-money-back':{look:'paper',cover:{kind:'chat',lines:['Hôm qua 640K chia 4 là 160K nha','Ok gửi liền!']},blocks:[
  {type:'messages',tones:['Nhẹ nhàng','Nói rõ'],cases:[
   {name:'Tiền ăn chung',texts:['Hôm qua ăn hết 640K, chia 4 là 160K mỗi người nha. Lúc nào tiện chuyển mình với.','Bill hôm qua 640K, mỗi người 160K. Mọi người chuyển giúp mình trước tối nay để mình chốt sổ luôn cho gọn nhé.']},
   {name:'Mượn đã lâu',texts:['Bạn ơi, hồi tháng 10 mình có chuyển bạn 500K, chắc bạn quên mất. Tuần này bạn gửi lại mình được không?','Khoản 500K hồi tháng 10 mình cần dùng cuối tuần này. Bạn chuyển lại trước thứ Sáu giúp mình nhé.']},
   {name:'Hẹn rồi lại quên',texts:['Mình nhắc lại khoản 500K bạn hẹn đầu tháng nha. Bạn chọn giúp mình một ngày chắc chắn, mình ghi lại.','Khoản 500K đã trễ hai lần hẹn. Mình cần bạn chuyển hôm nay, hoặc nói rõ ngày nào bạn trả được.']},
   {name:'Bạn đang kẹt',texts:['Mình hiểu tháng này bạn kẹt. Hay mình chia làm hai lần, mỗi lần 250K, bắt đầu từ ngày bạn có lương nhé?','Mình chia khoản 500K thành hai lần: 250K ngày 5 và 250K ngày 20. Bạn xác nhận giúp mình một câu là được.']},
  ]},
  {type:'pairs',title:'Ba chỗ hay làm câu nhắc khó nghe',heads:['Dễ khó chịu','Đổi thành'],versus:true,rows:[['“Sao mãi chưa trả vậy?”','“Khoản 500K hôm 12/10, tuần này bạn gửi mình nhé.”'],['Nhắc giữa nhóm đông người','Nhắn riêng'],['“Khi nào có thì trả”','“Mình cần trước thứ Sáu”']]},
 ]},
 'editorial:take-home-2026':{look:'page',cover:{kind:'sum',say:'về tay từ mức gross 20 triệu'},blocks:[
  {type:'calc',calc:'salary'},
  {type:'list',title:'Ba câu nên hỏi khi nhận lời mời làm việc',items:['Con số này là gross hay net?','Bảo hiểm đóng trên cả lương hay chỉ một phần?','Thử việc mấy tháng, được bao nhiêu phần trăm?']},
  {type:'facts',title:'Mấy con số của năm 2027',rows:[{big:'15,5 triệu',name:'Giảm trừ cho bản thân mỗi tháng',text:'Giữ nguyên như năm 2026.'},{big:'6,2 triệu',name:'Giảm trừ cho mỗi người phụ thuộc',text:'Phải đăng ký với công ty hoặc cơ quan thuế.'},{big:'50,6 triệu',name:'Mức lương cao nhất tính bảo hiểm xã hội, y tế',text:'Lương cao hơn thì hai khoản này không tăng thêm.'}]},
  {type:'text',title:'Tính theo đâu?',text:'Luật Thuế thu nhập cá nhân số 109/2025/QH15 với biểu thuế 5 bậc, và mức giảm trừ theo Nghị quyết 110/2025/UBTVQH15. Cả hai vẫn áp dụng trong năm 2027.'},
 ],sources:[['Thư viện Pháp luật: tính thuế 2027 từ tiền lương','https://thuvienphapluat.vn/phap-luat-doanh-nghiep/bai-viet/cach-tinh-thue-tncn-2027-tu-tien-luong-tien-cong-va-vi-du-minh-hoa-16208.html'],['Luật Việt An: thuế thu nhập cá nhân áp dụng năm 2027','https://luatvietan.vn/cac-quy-dinh-moi-ve-thue-thu-nhap-ca-nhan.html']]},

 // ---------------------------------------------------------------- Ở ghép
 'editorial:roommate-talk':{look:'strong',cover:{kind:'chat',lines:['Tối nay ai ăn sau rửa giúp nha','Ok để mình!']},read:'giao-tiep-kho',blocks:[
  {type:'messages',tones:['Nhắc nhẹ','Nói thẳng','Lần thứ ba'],cases:[
   {name:'Chén dơ',texts:['Bồn rửa đang hơi ngộp nè. Tối nay ai ăn sau rửa giúp một lượt nha, mai tới lượt mình.','Chén để qua đêm là sáng mình không nấu được. Từ giờ ai ăn xong rửa luôn trong tối đó nhé.','Chuyện chén dơ mình nhắc vài lần mà chưa đổi. Tối nay 8 giờ cả phòng ngồi 10 phút chốt lại lịch rửa nha.']},
   {name:'Ồn ban đêm',texts:['Mai mình dậy 6 giờ, sau 11 giờ bạn đeo tai nghe giúp mình nha. Cảm ơn nhiều!','Sau 11 giờ mình cần ngủ. Bạn đeo tai nghe hoặc ra ngoài gọi điện giúp mình nhé.','Tuần này mình mất ngủ ba đêm vì tiếng ồn. Mình muốn chốt giờ yên lặng từ 11 giờ tới 6 giờ, bạn thấy được không?']},
   {name:'Trễ tiền điện',texts:['Điện tháng này 386K, mỗi người 193K nha. Hạn ngày 10, bạn chuyển mình trước ngày 8 giúp với.','Mai là hạn đóng điện, mình còn thiếu phần của bạn 193K. Bạn chuyển trong tối nay nhé.','Ba tháng liền mình ứng trước tiền điện. Từ tháng sau mình lập quỹ chung, mỗi người góp 300K đầu tháng, dư thì chuyển qua tháng kế nha.']},
   {name:'Dẫn bạn về',texts:['Có ai ghé chơi thì bạn nhắn mình trước một tiếng nha, để mình còn dọn góc của mình.','Có người ngủ lại thì mình cần biết trước một ngày. Bạn nhắn vào nhóm giúp mình nhé.','Tháng này có người ngủ lại bảy đêm, mình thấy không thoải mái. Mình chốt tối đa mấy đêm một tháng đi, bạn thấy sao?']},
   {name:'Dùng đồ của mình',texts:['Chai dầu gội của mình dạo này hết nhanh ghê. Hay mình mua chung một chai lớn?','Đồ trên kệ của mình, bạn hỏi trước khi dùng giúp mình nhé.','Mình nhắc chuyện dùng đồ rồi mà vẫn vậy. Từ nay mình dán tên từng kệ, đồ dùng chung để riêng một giỏ nha.']},
  ]},
  {type:'list',title:'Công thức ba câu cho mọi chuyện khó nói',items:['Chuyện gì đang xảy ra, nói bằng việc và con số.','Nó ảnh hưởng tới mình thế nào.','Từ giờ mình muốn gì, và hỏi lại ý của bạn ấy.']},
 ]},
 'editorial:split-rent':{look:'strong',wide:true,cover:{kind:'big',big:'½ + ½',say:'nửa chia đều, nửa theo diện tích phòng'},read:'chia-tien-o-ghep',blocks:[
  {type:'calc',calc:'split'},
  {type:'text',title:'Phòng có thêm tiện nghi thì sao?',text:'Phòng có nhà tắm riêng hay ban công thì cộng thêm một chút cho phòng đó, ví dụ 5 đến 10%, rồi trừ đều cho các phòng còn lại. Con số nào cũng được, miễn cả nhà gật.'},
 ]},
 'editorial:first-week-rules':{look:'page',cover:{kind:'rows',rows:['Giờ yên lặng','Khách ngủ lại','Lịch đổ rác'],done:2},read:'chia-tien-o-ghep',blocks:[
  {type:'tick',title:'Đã chốt',copy:'Nhà mình chốt 10 điều này nha:',says:['Ngồi chung một buổi là xong cả mười.','Điều nào chưa thống nhất thì để lại, mai nói tiếp.','Chốt đủ mười điều. Ghim vào nhóm chat thôi.'],groups:[
   {name:'Tiền',items:['Tiền nhà: ai đứng ra đóng, ngày mấy','Điện, nước, mạng: chia theo người hay theo phòng','Đồ dùng chung: góp quỹ hay mua xoay vòng']},
   {name:'Giờ giấc',items:['Giờ yên lặng buổi tối','Khách ở lại: báo trước bao lâu, tối đa mấy đêm','Giờ nấu ăn, giờ giặt đồ']},
   {name:'Việc nhà',items:['Lịch dọn nhà tắm, đổ rác','Chén dơ: rửa trong bao lâu']},
   {name:'Khi có chuyện',items:['Muốn dọn đi thì báo trước mấy tuần, tiền cọc tính sao','Khó chịu thì nói ở đâu: nhóm chat hay gặp mặt']},
  ]},
 ]},
 'editorial:who-pays':{look:'paper',cover:{kind:'quote',say:'Bạn cùng phòng làm bể nồi chung.',chips:['Chia đều','Một người']},blocks:[
  {type:'flip',answers:['Chia đều','Một người','Chủ nhà'],cards:[
   {say:'Bóng đèn phòng khách bị cháy.',right:0,why:'Chỗ dùng chung thì cả nhà chịu. Lấy từ quỹ chung là gọn nhất.'},
   {say:'Bạn cùng phòng làm bể cái nồi mua chung.',right:1,why:'Ai làm hỏng thì mua lại món tương đương. Nồi đã quá cũ thì bàn nhau góp thêm.'},
   {say:'Ống nước trong tường bị rò, nhà đã cũ.',right:2,why:'Hư hỏng không phải do người thuê gây ra thì thường chủ nhà sửa. Chụp ảnh, nhắn báo ngay để có mốc ngày.'},
   {say:'Máy lạnh đặt trong phòng riêng của một người.',right:1,why:'Ai dùng nấy trả. Gắn công tơ phụ, hoặc ước theo số giờ bật mỗi tối.'},
   {say:'Gạo, nước mắm, dầu ăn, ai cũng nấu.',right:0,why:'Góp quỹ đồ chung đầu tháng, hết thì mua, khỏi nhớ ai mua lần trước.'},
   {say:'Người yêu của một bạn ở lại nửa tháng.',right:1,why:'Người dẫn khách góp thêm phần điện nước. Nên chốt trước số đêm được ở lại.'},
  ]},
  {type:'text',text:'Đây là cách nhiều nhà hay chia, không phải luật. Hợp đồng của bạn ghi khác thì theo hợp đồng.'},
 ]},
 'editorial:share-or-solo':{look:'ink',cover:{kind:'pills',pills:['Ở ghép','hay','Ở riêng']},blocks:[
  {type:'tally',sides:['Ở riêng','Ở ghép'],asks:[
   {ask:'Nếu ở riêng, tiền nhà chiếm bao nhiêu thu nhập?',answers:['Dưới một phần ba','Hơn một phần ba']},
   {ask:'Về tới nhà, bạn muốn gì?',answers:['Yên một mình','Có người nói chuyện']},
   {ask:'Đồ để không đúng chỗ, bạn thấy sao?',answers:['Bứt rứt cả buổi','Kệ, lát dọn']},
   {ask:'Giờ ngủ của bạn thế nào?',answers:['Sớm và cần yên','Thoải mái, dễ ngủ']},
   {ask:'Đã có người hợp để ở cùng chưa?',answers:['Chưa có ai','Có rồi']},
  ],ends:['Bạn nghiêng về ở riêng. Nếu tiền nhà vượt một phần ba thu nhập, thử ở ghép sáu tháng để gom đủ cọc rồi hãy tách.','Bạn nghiêng về ở ghép. Hỏi trước bảy câu, chốt luật ngay tuần đầu, và giữ một góc chỉ của riêng mình.']},
 ]},
 'editorial:seven-questions':{look:'page',cover:{kind:'big',big:'7 câu',say:'hỏi trong một ly cà phê'},blocks:[
  {type:'asks',title:'Hỏi, rồi nghe cả cách trả lời',copy:'Trước khi ở chung, tụi mình trả lời nhau mấy câu này nha:',rows:[
   ['Bạn thường ngủ và dậy lúc mấy giờ?','Lệch nhau ba, bốn tiếng thì đêm nào cũng có người khó chịu.'],
   ['Một tuần bạn dọn nhà mấy lần?','Ai cũng nói mình sạch. Con số mới so được với nhau.'],
   ['Một tháng có mấy lần bạn dẫn người về?','Hỏi thêm: có ngủ lại không, ngủ mấy đêm.'],
   ['Bạn thường đóng tiền nhà ngày mấy?','Người nói được ngay một ngày cụ thể thường là người đóng đều.'],
   ['Bạn có hút thuốc hay nuôi thú cưng không?','Hai chuyện khó thương lượng nhất sau khi đã dọn vào.'],
   ['Lần ở chung trước, vì sao bạn dọn đi?','Nghe cách họ kể về người cũ.'],
   ['Muốn dọn đi thì báo trước bao lâu?','Ít nhất một tháng, để người ở lại kịp tìm người mới.'],
  ]},
 ]},

 // ---------------------------------------------------------------- Tâm trạng
 'editorial:one-minute-breath':{look:'strong',cover:{kind:'big',big:'1 phút',say:'sáu nhịp thở chậm'},blocks:[
  {type:'breath',rounds:6,done:'Xong một phút. Ở lại thêm một vòng cũng được.'},
  {type:'text',text:'Đây là nhịp thở đều 5 giây vào, 5 giây ra. Thấy dễ chịu thì làm thêm vài phút. Thấy khó chịu thì dừng lại ngay, không cần cố.'},
 ],sources:[['NHS: bài thở khi căng thẳng (tiếng Anh)','https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/']]},
 'editorial:five-senses':{look:'page',cover:{kind:'nums',nums:['5','4','3','2','1']},blocks:[
  {type:'count',done:'Bạn đang ở đây rồi. Chọn một việc nhỏ để làm tiếp nhé.',steps:[
   {name:'thứ bạn nhìn thấy',hint:'Gọi tên cụ thể: cái ly xanh, vết nứt trên tường.'},
   {name:'thứ bạn chạm được',hint:'Mặt bàn, vải áo, sàn nhà dưới chân.'},
   {name:'thứ bạn nghe thấy',hint:'Tiếng quạt, xe ngoài đường, hơi thở của mình.'},
   {name:'mùi bạn ngửi thấy',hint:'Cà phê, áo mới giặt. Không có thì nhớ lại một mùi quen.'},
   {name:'vị trong miệng',hint:'Một ngụm nước cũng được.'},
  ]},
 ],sources:[['WHO: Làm điều quan trọng lúc căng thẳng (có bản tiếng Việt)','https://www.who.int/publications/i/item/9789240003927']]},
 'editorial:what-to-say':{look:'paper',cover:{kind:'swap',from:'“Cố lên!”',to:'“Mình ở đây.”'},read:'giu-lien-lac-khi-song-mot-minh',blocks:[
  {type:'pairs',heads:['Dễ làm bạn ấy im luôn','Thử nói'],versus:true,rows:[
   ['“Có gì đâu mà buồn.”','“Nghe mệt thật. Kể mình nghe thêm được không?”'],
   ['“Cố lên!”','“Mình ở đây. Bạn cần mình nghe, hay cùng nghĩ cách?”'],
   ['“Hồi đó mình còn khổ hơn.”','“Chắc tuần này nặng lắm.”'],
   ['“Cần gì cứ nói nha.”','“7 giờ tối mình mang đồ ăn qua, được không?”'],
   ['“Quên đi cho rồi.”','“Không cần ổn ngay đâu.”'],
  ]},
  {type:'text',title:'Khi chuyện nặng hơn một ngày buồn',text:`Nếu bạn ấy nói không muốn sống nữa, hãy hỏi thẳng, ở lại cùng và gọi thêm một người đáng tin. Có nguy hiểm ngay thì gọi 115. ${line('ngaymai').name} ${line('ngaymai').display} cũng nghe người thân của người đang khó khăn. Đừng giữ chuyện này một mình.`},
 ]},
 'editorial:low-battery':{look:'ink',cover:{kind:'rows',rows:['Uống một ly nước','Rửa mặt','Dời một việc'],done:1},read:'tam-trang-giac-ngu',blocks:[
  {type:'tick',title:'Hôm nay mình đã',daily:true,says:['Chọn việc nhẹ nhất. Một việc là đủ.','Vậy là được rồi. Nghỉ cũng tính là một việc.','Hôm nay bạn chăm mình rất kỹ.'],groups:[{items:['Uống một ly nước','Ăn gì đó, món gì cũng được','Rửa mặt hoặc tắm nước ấm','Mở cửa sổ, hoặc ra ngoài 5 phút','Nhắn cho một người: “Nay mình hơi mệt”','Dời một việc chưa gấp sang mai']}]},
 ]},
 'editorial:twenty-outside':{look:'strong',wide:true,cover:{kind:'big',big:'20 phút',say:'chỗ có cây, không điện thoại'},blocks:[
  {type:'choose',ask:'Quanh bạn đang có gì?',options:[
   {name:'Công viên',head:'Đi một vòng rồi ngồi',steps:['Chọn chiếc ghế có bóng cây.','Cất điện thoại vào túi.','Ngồi tới khi hết 20 phút, nhìn gì cũng được.']},
   {name:'Quán có cây',head:'Ngồi ngoài sân',steps:['Chọn bàn cạnh cây, không cạnh màn hình.','Uống nước, chưa mở máy trong 20 phút đầu.']},
   {name:'Chỉ có hẻm',head:'Đi con đường nhiều cây nhất',steps:['Vòng xa hơn thường ngày một chút.','Để ý ba cái cây bạn chưa từng nhìn kỹ.']},
   {name:'Đang mưa',head:'Kéo ghế lại cửa sổ',steps:['Mở cửa nghe mưa, nhìn ra xa.','Có chậu cây thì tưới, lau lá.']},
  ]},
  {type:'text',title:'Nghiên cứu nói gì',text:'Mỗi tuần ba lần, người tham gia ra chỗ có thiên nhiên ít nhất 10 phút, không chạy bộ, không điện thoại, không đọc sách. Hormone cortisol trong nước bọt giảm nhanh nhất ở khoảng 20 đến 30 phút.'},
 ],sources:[['Frontiers: 20 phút với thiên nhiên giảm căng thẳng (tiếng Anh)','https://www.frontiersin.org/news/2019/04/09/20-minute-nature-pill-relieves-stress']]},
 'editorial:two-weeks':{look:'page',cover:{kind:'big',big:'2 tuần',say:'gần như ngày nào cũng buồn'},read:'tam-trang-giac-ngu',blocks:[
  {type:'list',title:'Dấu hiệu WHO nhắc tới, khi kéo dài hai tuần',items:['Buồn, trống rỗng, hoặc mất hứng với điều từng thích, gần như cả ngày.','Khó tập trung, thấy tuyệt vọng hoặc vô dụng.','Ngủ, ăn khác hẳn lúc bình thường.','Rất mệt dù không làm gì nhiều.']},
  {type:'text',text:'Danh sách này không phải bài chẩn đoán. Thấy giống mình thì đó là lý do đủ tốt để đi khám, không cần đợi nặng hơn.'},
  {type:'facts',title:'Gọi cho ai',rows:[
   {big:line('115').display,name:'Khi có nguy hiểm ngay lúc này',text:'Gọi được cả ngày lẫn đêm. Từ 1/11/2026 gọi 113 cũng được.',tel:line('115').tel},
   {big:line('ngaymai').display,name:line('ngaymai').name,text:`Lắng nghe miễn phí, ${line('ngaymai').when.replace(' · ',', ')}.`,tel:line('ngaymai').tel},
   {big:line('111').display,name:'Dành cho người chưa đủ 16 tuổi',text:'Tổng đài quốc gia bảo vệ trẻ em, miễn phí, trực cả ngày đêm.',tel:line('111').tel},
  ]},
  {type:'messages',title:'Không biết mở lời thế nào',tones:['Với người thân','Với bác sĩ'],cases:[{name:'Mở lời',texts:['Dạo này con thấy không ổn, gần như ngày nào cũng buồn. Con muốn đi khám, ba mẹ đi cùng con được không?','Khoảng hai tuần nay tôi buồn gần như cả ngày, khó ngủ và không tập trung được. Tôi muốn được khám.']}]},
 ],sources:[['WHO: trầm cảm (tiếng Anh)','https://www.who.int/news-room/fact-sheets/detail/depression']]},

 // ---------------------------------------------------------------- Nếp sống
 'editorial:bedtime':{look:'strong',cover:{kind:'sum',say:'lên giường, nếu mai dậy 6 rưỡi'},read:'ngu-du-giac',blocks:[
  {type:'calc',calc:'bedtime'},
  {type:'text',title:'Ngủ mấy tiếng là đủ?',text:'Người từ 18 đến 60 tuổi cần ít nhất 7 tiếng mỗi đêm. Tuổi 13 đến 17 cần 8 đến 10 tiếng.'},
 ],sources:[CDC_SLEEP]},
 'editorial:screen-days':{look:'strong',wide:true,cover:{kind:'sum',say:'mỗi năm, nếu cầm máy 5 giờ một ngày'},read:'thoi-gian-man-hinh',blocks:[
  {type:'calc',calc:'screen'},
  {type:'list',title:'Xem con số thật ở đâu',items:['iPhone: Cài đặt, Thời gian sử dụng.','Android: Cài đặt, Sức khoẻ kỹ thuật số.','Nhìn trung bình cả tuần, đừng nhìn một ngày.']},
 ]},
 'editorial:habit-myths':{look:'page',cover:{kind:'quote',say:'“21 ngày là đủ để thành thói quen.”',chips:SCALE},read:'cuu-chuoi-thoi-quen',blocks:[
  {type:'flip',answers:SCALE,cards:[
   {say:'21 ngày là đủ để thành thói quen.',right:1,why:'Nghiên cứu ở University College London: trung bình 66 ngày. Người nhanh mất 18, người chậm mất 254.'},
   {say:'Lỡ một ngày là phải làm lại từ đầu.',right:1,why:'Cũng nghiên cứu đó: bỏ một ngày gần như không ảnh hưởng. Hôm sau làm tiếp là được.'},
   {say:'Gắn việc mới vào một việc cũ thì dễ thành nếp hơn.',right:0,why:'“Đánh răng xong thì uống một ly nước.” Cùng một tín hiệu, lặp lại nhiều lần, là cách thói quen hình thành.'},
   {say:'Phải có động lực rồi mới bắt đầu được.',right:1,why:'Động lực lên xuống theo ngày. Việc đủ nhỏ thì ngày không có động lực vẫn làm được.'},
   {say:'Việc đơn giản vào nếp nhanh hơn việc khó.',right:0,why:'Uống một ly nước mỗi sáng vào nếp nhanh hơn nhiều so với 50 cái gập bụng.'},
  ]},
  {type:'bars',title:'Mất bao lâu để thành nếp',rows:[{name:'Người nhanh nhất',show:'18 ngày',part:.07},{name:'Trung bình',show:'66 ngày',part:.26},{name:'Người chậm nhất',show:'254 ngày',part:1}]},
 ],sources:[['UCL: mất bao lâu để tạo một thói quen (tiếng Anh)','https://www.ucl.ac.uk/news/2009/aug/how-long-does-it-take-form-habit'],['Đại học Surrey: có thật là 66 ngày? (tiếng Anh)','https://www.surrey.ac.uk/news/does-it-really-take-66-days-form-habit-we-asked-expert-dr-pippa-lally']]},
 'editorial:why-delay':{look:'ink',cover:{kind:'pills',pills:['Việc to quá','Sợ làm dở','Chán']},blocks:[
  {type:'choose',ask:'Nghĩ tới việc đó, câu nào giống bạn nhất?',options:[
   {name:'Chưa biết bắt đầu từ đâu',head:'Viết đúng một dòng: động tác đầu tiên',text:'Không phải cả kế hoạch. Chỉ một động tác làm được trong 2 phút: mở tệp ra, tìm số điện thoại, lấy giấy bút.'},
   {name:'Sợ làm không tốt',head:'Làm bản xấu trước',text:'Đặt 15 phút và cố tình làm một bản dở. Sửa một bản dở dễ hơn nhiều so với nhìn trang trắng.'},
   {name:'Chán, không muốn đụng',head:'Ghép với thứ bạn thích',text:'Chỉ nghe podcast đó khi rửa chén. Chỉ uống ly trà ngon khi ngồi vào việc này.'},
   {name:'Việc to quá',head:'Cắt còn một miếng 25 phút',text:'Chọn một phần có điểm dừng rõ. Xong miếng đó là xong hôm nay, không tính phần còn lại.'},
   {name:'Mệt, hết sức rồi',head:'Nghỉ thật đã',text:'Ăn hoặc ngủ trước. Ghi ra một giờ cụ thể để quay lại, rồi đóng máy mà không áy náy.'},
  ]},
 ]},
 'editorial:two-minutes':{look:'page',cover:{kind:'swap',from:'Đọc sách mỗi tối',to:'Đọc một trang'},read:'cuu-chuoi-thoi-quen',blocks:[
  {type:'combine',combine:'promise'},
  {type:'pairs',title:'Vài bản 2 phút để tham khảo',heads:['Định làm','Bản 2 phút'],rows:[['Tập thể dục','Mang giày, xuống tới cổng'],['Đọc sách trước khi ngủ','Đọc một trang'],['Dọn cả phòng','Dọn mỗi mặt bàn'],['Học tiếng Anh','Nhại lại ba câu trong phim'],['Ghi chi tiêu','Ghi khoản lớn nhất hôm nay'],['Ngủ sớm','Cắm sạc điện thoại ở xa giường']]},
 ]},
 'editorial:sunday-twenty':{look:'paper',cover:{kind:'big',big:'20:00',say:'năm chặng cho cả tuần'},read:'tong-ket-tuan',blocks:[
  {type:'timer',done:'Xong. Tối nay còn lại là của bạn.',steps:[
   {name:'Nhìn lịch',text:'Ghi ra những việc có giờ cố định trong tuần: họp, học, hẹn.',seconds:240},
   {name:'Một việc chính',text:'Việc nào làm xong thì cả tuần thấy nhẹ? Chọn đúng một.',seconds:240},
   {name:'Quần áo',text:'Lấy sẵn đồ cho thứ Hai, xem món nào cần giặt.',seconds:240},
   {name:'Ba bữa tối',text:'Nghĩ sẵn ba bữa, ghi đồ cần mua.',seconds:240},
   {name:'Cửa ra vào',text:'Chìa khoá, thẻ, sạc, tai nghe để chung một chỗ gần cửa.',seconds:240},
  ]},
 ]},

 // ---------------------------------------------------------------- Chuyện tự lập
 'editorial:real-or-scam':{look:'strong',cover:{kind:'quote',say:'“Bạn được hoàn thuế 2.350.000đ. Nhập số thẻ để nhận.”',chips:['Thật','Giả']},blocks:[
  {type:'flip',answers:['Thật','Giả'],cards:[
   {from:'VNeID',say:'Tài khoản định danh mức 2 của bạn bị lỗi. Cập nhật ngay trong hôm nay theo đường dẫn kèm theo.',right:1,why:'VNeID chỉ cập nhật trong chính ứng dụng, hoặc tại công an phường, xã. Không bấm đường dẫn, không cài tệp lạ.'},
   {from:'Thuế',say:'Bạn được hoàn thuế 2.350.000đ. Bấm vào để nhập số thẻ nhận tiền.',right:1,why:'Cơ quan thuế không hỏi số thẻ hay mã OTP qua tin nhắn. Muốn biết có được hoàn không, tự mở ứng dụng eTax Mobile.'},
   {from:'Ngân hàng',say:'Mã OTP của bạn là ••••••. Không chia sẻ mã này cho bất kỳ ai, kể cả nhân viên ngân hàng.',right:0,why:'Tin OTP thật luôn dặn đừng đưa mã cho ai. Nhưng nếu bạn không hề bấm gì mà mã tự tới, có người đang thử vào tài khoản: đổi mật khẩu ngay.'},
   {from:'Người giao hàng',say:'Đơn của bạn tới rồi mà bạn không có nhà. Chuyển trước 25K tiền ship giúp mình nha.',right:1,why:'Mở ứng dụng mua hàng xem có đơn nào đang giao không. Chưa thấy hàng, chưa có mã đơn thì chưa chuyển tiền.'},
   {from:'Bưu điện',say:'Hộ chiếu của bạn đã tới. Kết bạn số này và gửi ảnh CCCD hai mặt để nhận.',right:1,why:'Kiểu này đang bị cảnh báo ở nhiều nơi. Không gửi ảnh CCCD hay mã QR trên thẻ cho người lạ, gọi thẳng bưu cục để hỏi mã đơn.'},
   {from:'Điện lực',say:'Tiền điện tháng này là 386.000đ, hạn thanh toán ngày 10. Xem chi tiết trong ứng dụng chăm sóc khách hàng.',right:0,why:'Không đòi bấm đường dẫn, không giục trong vài phút, và số tiền xem lại được trong ứng dụng. Dù vậy, vẫn nên tự mở ứng dụng để trả.'},
  ]},
  {type:'list',title:'Ba câu tự hỏi trước khi bấm',items:['Nó có đang giục mình làm ngay không?','Nó có xin mã, xin ảnh CCCD hay xin tiền không?','Mình tự mở ứng dụng chính thức kiểm tra được không?']},
  {type:'facts',title:'Báo tin lừa đảo',rows:[{big:'156',name:'Gọi, hoặc nhắn tin miễn phí',text:'Soạn LD, số điện thoại lừa đảo, nội dung, rồi gửi 156 hoặc 5656.',tel:'156'}]},
 ],sources:[['Luật sư Việt Nam: Bộ Công an cảnh báo giả mạo VNeID','https://lsvn.vn/bo-cong-an-canh-bao-thu-doan-lua-dao-moi-gia-mao-he-thong-dinh-danh-dien-tu-vneid-a182112.html'],['Đà Nẵng: giả nhân viên bưu điện giao hộ chiếu','https://danang.gov.vn/vi/w/canh-bao-thu-doan-gia-danh-nhan-vien-buu-dien-giao-ho-chieu-de-lua-dao-chiem-doat-tai-san'],['Viettel Store: cú pháp LD gửi 156 hoặc 5656','https://viettelstore.vn/tin-tuc/bao-cao-so-dien-thoai-lua-dao']]},
 'editorial:move-out-cost':{look:'strong',wide:true,cover:{kind:'sum',say:'cho căn phòng 3,5 triệu một tháng'},read:'song-mot-minh',blocks:[
  {type:'calc',calc:'moveout'},
  {type:'list',title:'Sắm trước, sắm sau',items:['Tuần đầu: nệm, gối, quạt, nồi, chảo, hai bộ chén đũa.','Tháng đầu: thùng rác, giá phơi, ổ cắm dài, kệ nhỏ.','Từ từ: bàn đẹp, đèn, thảm, đồ trang trí.']},
 ]},
 'editorial:room-viewing':{look:'page',cover:{kind:'rows',rows:['Mở thử vòi nước','Đo sóng điện thoại','Hỏi giá điện'],done:1},read:'song-mot-minh',blocks:[
  {type:'tick',title:'Đã xem',copy:'Đi xem phòng nhớ ngó:',says:['Cứ đi một vòng, thấy gì chạm nấy.','Mở, bật, cắm thử. Đừng chỉ nhìn.','Đủ mười lăm điều. Về nhà hẵng quyết.'],groups:[
   {name:'Ngoài đường',items:['Hẻm có ngập không, tối có đèn không','Chỗ để xe: ai giữ, mất phí không','Lối thoát khi cháy, cửa mở được từ bên trong']},
   {name:'Trong phòng',items:['Mở hết vòi nước, xả thử bồn cầu','Cắm sạc vào từng ổ điện','Trần, góc tường: vết thấm, vết mốc','Đóng cửa sổ, nghe thử tiếng ồn','Khoá cửa chính, chốt cửa sổ','Sóng điện thoại, mạng nhà nào kéo được']},
   {name:'Hỏi chủ nhà',items:['Giá điện, giá nước tính thế nào','Phí xe, rác, mạng mỗi tháng','Cọc mấy tháng, khi nào được trả','Giờ giấc, khách, nấu ăn, thú cưng','Có làm đăng ký tạm trú không','Muốn tăng giá thì báo trước bao lâu']},
  ]},
 ]},
 'editorial:before-deposit':{look:'paper',cover:{kind:'big',big:'8 dòng',say:'trên tờ giấy nhận cọc'},read:'giay-to-quan-trong',blocks:[
  {type:'tick',title:'Giấy đã có',says:['Đọc từng dòng, có mới đánh dấu.','Thiếu dòng nào thì xin ghi thêm ngay tại chỗ.','Đủ tám dòng. Chụp lại tờ giấy rồi hãy chuyển tiền.'],groups:[{items:['Họ tên, số điện thoại của hai bên','Địa chỉ, tầng, số phòng','Số tiền cọc, viết bằng số và bằng chữ','Cọc để làm gì: giữ chỗ hay bảo đảm hợp đồng','Ngày ký hợp đồng, ngày nhận phòng','Giá thuê và các khoản phí đã thoả thuận','Khi nào mất cọc, khi nào được trả lại','Chữ ký hai bên, mỗi bên giữ một bản']}]},
  {type:'pairs',title:'Luật nói gì, nếu hai bên không ghi khác',heads:['Chuyện xảy ra','Tiền cọc'],rows:[['Bạn đổi ý, không thuê nữa','Chủ nhà được giữ cọc'],['Chủ nhà đổi ý, không cho thuê','Trả lại cọc, thêm một khoản bằng tiền cọc'],['Đã ký hợp đồng thuê','Trả lại, hoặc trừ vào tiền nhà']]},
 ],sources:[['Cổng Chính phủ: Bộ luật Dân sự 2015, Điều 328 về đặt cọc','https://vanban.chinhphu.vn/?docid=183188&pageid=27160']]},
 'editorial:first-messages':{look:'page',cover:{kind:'chat',lines:['Dạ phòng còn trống không ạ?','Còn em nha']},read:'giao-tiep-kho',blocks:[
  {type:'messages',tones:['Ngắn gọn','Đủ ý'],cases:[
   {name:'Hỏi phòng trọ',texts:['Dạ em chào anh/chị, phòng đăng cho thuê ở … còn trống không ạ? Chiều mai em qua xem được không ạ?','Dạ em chào anh/chị, em thấy tin cho thuê phòng ở …, giá …. Em ở một mình, cần dọn vào khoảng ngày …. Anh/chị cho em hỏi giá điện nước tính sao, cọc mấy tháng, và chiều mai em qua xem được không ạ?']},
   {name:'Báo đồ hỏng',texts:['Dạ vòi nước nhà tắm phòng … bị rỉ từ sáng nay, em gửi ảnh kèm. Anh/chị cho thợ qua giúp em ạ.','Dạ phòng … có vòi nước nhà tắm bị rỉ từ sáng nay, em đã khoá van tạm, ảnh em gửi kèm. Em ở nhà sau 6 giờ tối, anh/chị hẹn thợ hôm nào tiện thì báo em nhé ạ.']},
   {name:'Xin nghỉ ốm',texts:['Em chào anh/chị, sáng nay em sốt nên xin nghỉ hôm nay ạ.','Em chào anh/chị, sáng nay em sốt nên xin nghỉ hôm nay. Việc … em đã gửi bản mới nhất vào nhóm, có gì gấp anh/chị gọi em. Chiều em báo lại tình hình ạ.']},
   {name:'Trả phòng',texts:['Dạ em xin báo trả phòng … vào ngày …, trước 30 ngày như hợp đồng ạ.','Dạ em xin báo trả phòng … vào ngày …, trước 30 ngày như hợp đồng. Anh/chị cho em hẹn một buổi kiểm tra phòng, chốt số điện nước và nhận lại cọc ạ.']},
   {name:'Gọi thợ',texts:['Dạ anh sửa máy lạnh phải không ạ? Máy nhà em chảy nước, em ở …. Anh cho em xin phí kiểm tra với ạ.','Dạ máy lạnh nhà em chảy nước trong phòng, dùng khoảng ba năm, em ở …. Anh cho em xin phí kiểm tra, phí vệ sinh, và báo giá trước khi thay đồ nha anh.']},
   {name:'Tới trễ',texts:['Mình tới trễ 15 phút, xin lỗi bạn nha. Bạn gọi món trước đi.','Mình kẹt xe, chắc 7 giờ 15 mới tới. Xin lỗi bạn nhiều. Bạn vào trước, gọi món giúp mình, phần nước để mình mời.']},
  ]},
 ]},
 'editorial:emergency-numbers':{look:'ink',cover:{kind:'nums',nums:['113','114','115','112']},blocks:[
  {type:'flip',answers:['113','114','115','112'],cards:[
   {say:'Có người đang cạy cửa phòng kế bên.',right:0,why:'113, công an: trộm cướp, đánh nhau, bị đe doạ. Khoá cửa, nói nhỏ, đọc địa chỉ trước.'},
   {say:'Khói bốc ra từ hộp điện dưới cầu thang.',right:1,why:'114, cứu hoả và cứu nạn: cháy, mắc kẹt, đuối nước. Thoát ra ngoài trước rồi mới gọi.'},
   {say:'Bạn cùng phòng ngất, gọi không tỉnh.',right:2,why:'115, cấp cứu y tế. Nói còn thở hay không. Để loa ngoài và làm theo hướng dẫn trong máy.'},
   {say:'Bão lớn, một nhóm người mất liên lạc ngoài biển.',right:3,why:'112, tìm kiếm cứu nạn khi thiên tai, sự cố lớn, có người mất tích.'},
  ]},
  {type:'facts',title:'Chạm để gọi, đều miễn phí',rows:[{big:'113',name:'Công an',text:'Từ 1/11/2026, gọi 113 cũng được nối tới bên cấp cứu y tế.',tel:'113'},{big:'114',name:'Cháy, mắc kẹt, đuối nước',tel:'114'},{big:'115',name:'Cấp cứu y tế',tel:'115'},{big:'112',name:'Thiên tai, mất tích',tel:'112'}]},
  {type:'messages',title:'Viết sẵn địa chỉ trong ghi chú',tones:['Mẫu để đọc'],cases:[{name:'Địa chỉ',texts:['Tôi đang ở phòng …, số nhà …, hẻm …, đường …, phường …. Gần …. Số điện thoại của tôi là ….']}]},
 ],sources:[['Thông tư 42/2026/TT-BYT: tiếp nhận cấp cứu qua 113','https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/42-byt.signed.pdf'],['Đại biểu Nhân dân: TP.HCM tích hợp 113, 114, 115','https://daibieunhandan.vn/tp-ho-chi-minh-tich-hop-tong-dai-khan-cap-113-114-115-thanh-tong-dai-113-10441635.html'],['Thư viện Pháp luật: số 112 dùng để làm gì','https://thuvienphapluat.vn/phap-luat/112-la-so-dien-thoai-gi-so-dien-thoai-112-goi-cho-ai-goi-cho-so-112-co-mat-phi-khong-theo-nghi-dinh-225537-268000.html']]},

 ...WORK_FINDS,
 ...HEALTH_FINDS,
 ...TET_FINDS,
};

export type TopicRoom={/** Món dùng được ngay ở đầu trang. */hero:string;/** Bài liên quan trong Thư viện. */read:readonly string[];/** Hướng dẫn từng bước trong Cẩm nang. */guides?:readonly string[];/** Món của túi khác cũng hợp với túi này. */also?:readonly string[]};
export const TOPIC_ROOMS:Record<string,TopicRoom>={
 'Bữa ăn':{hero:'editorial:one-pan',read:['mon-mot-chao-20-phut','an-toan-thuc-pham','sap-xep-tu-lanh-nho','gia-vi-co-ban-cach-nem']},
 'Nhà cửa':{hero:'editorial:ten-minute-rescue',read:['don-nha-15-phut','chat-tay-rua-dung-viec','tien-dien-phong-tro','mua-mua-chong-am-moc']},
 'Tiền bạc':{hero:'editorial:price-in-hours',read:['quy-khan-cap','quy-tac-50-30-20','snowball-hay-avalanche','dich-vu-dang-ky-ra-soat']},
 'Ở ghép':{hero:'editorial:roommate-talk',read:['chia-tien-o-ghep','giao-tiep-kho']},
 'Tâm trạng':{hero:'editorial:one-minute-breath',read:['tam-trang-giac-ngu','giu-lien-lac-khi-song-mot-minh']},
 'Nếp sống':{hero:'editorial:bedtime',read:['ngu-du-giac','cuu-chuoi-thoi-quen','thoi-gian-man-hinh','tong-ket-tuan']},
 'Chuyện tự lập':{hero:'editorial:real-or-scam',read:['song-mot-minh','lo-trinh-30-ngay','giay-to-quan-trong','hop-so-cuu-nho']},
 'Đi làm':{hero:'editorial:shift-pay',read:['hoc-ky-nang-moi','quan-ly-thoi-gian','pomodoro','giao-tiep-kho'],guides:['cnt_work_report_delay_v1','cnt_work_notes_to_actions_v1','cnt_daily_income_plan_v1'],also:['editorial:take-home-2026','editorial:price-in-hours','editorial:why-delay','video:desk-setup','podcast:spend-on-self']},
 'Sức khoẻ':{hero:'editorial:desk-stretch',read:['ngu-du-giac','uong-du-nuoc','van-dong-30-phut','lich-kham-dinh-ky','the-khan-cap','uong-thuoc-dung-buoi','an-toan-thuc-pham','tap-luyen-tai-nha','pin-co-the-nang-luong','tam-trang-giac-ngu','cai-thoi-quen-xau'],guides:['cnt_health_sick_alone_v1','cnt_health_first_aid_kit_v1','cnt_daily_gentle_day_v1'],also:['editorial:bedtime','editorial:five-fists','editorial:one-minute-breath','video:young-minds','podcast:grownup-overload']},
 'Tết':{hero:'editorial:lucky-money',read:['tet-don-nha-7-ngay','chuan-bi-chuyen-di-khong-sot-do','an-toan-dien-gas','cuoi-nam-tong-ket-don-dep'],also:['editorial:real-or-scam','editorial:runway','podcast:lonely-grownup']},
};

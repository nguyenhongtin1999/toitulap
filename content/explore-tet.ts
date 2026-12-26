// Khám phá · Phần bên trong các bài của túi Tết. Tên, lời mở đầu và ba điều để nhớ ở content/explore-catalog.ts.
// Rà cho Tết Đinh Mùi 2027 (mùng 1 là 6/2/2027, tháng Chạp chỉ có 29 ngày). Năm sau xem lại đêm giao thừa, cảnh báo vé xe và nguồn, rồi thêm năm vào TET_READY (lib/explore-season.ts).
import type {Find} from '../lib/explore-finds.ts';
import {MOOD_HELPLINES} from './mood-catalog.ts';

const NGAY_MAI=MOOD_HELPLINES.find(item=>item.id==='ngaymai')!;
const GO=['Đi tiếp được','Dừng lại'] as const;

export const TET_FINDS:Record<string,Find>={
 'editorial:lucky-money':{look:'strong',cover:{kind:'sum',say:'là tổng cho 8 bé với ông bà, ba mẹ'},read:'ngan-sach-chuyen-di',blocks:[
  {type:'calc',calc:'lixi'},
  {type:'pairs',title:'Mấy lúc hay lúng túng',heads:['Chuyện gặp','Cứ làm vầy'],rows:[
   ['Hết bao giữa chừng','Chuyển khoản kèm một câu chúc, hoặc xin một bao của chủ nhà'],
   ['Bạn lì xì con mình trước','Lì xì lại con bạn ấy đúng mức đó'],
   ['Mình còn đi học','Không cần lì xì ai. Rót trà, phụ bếp là đủ quý'],
   ['Năm nay kẹt tiền','Gói 10K, 20K cho vui. Người ta nhớ lời chúc, ít nhớ mệnh giá'],
  ]},
  {type:'list',title:'Đổi tiền mới sao cho khỏi mất',items:['Hỏi ngân hàng bạn đang dùng trước, càng sát Tết càng khó đổi.','Đừng chuyển khoản cho người nhận đổi tiền trên mạng. Kiểu lừa này nằm trong cảnh báo của công an trước Tết 2027.','Không có tiền mới thì chọn tờ sạch, vuốt phẳng. Bao đẹp che được hết.']},
 ],sources:[['An ninh Thủ đô: 8 bẫy lừa đảo trực tuyến dịp Tết 2027','https://anninhthudo.vn/canh-bao-8-bay-lua-dao-truc-tuyen-dip-tet-nguyen-dan-2027-post681540.antd']]},
 'editorial:lock-up-home':{look:'strong',wide:true,cover:{kind:'big',big:'12 việc',say:'trước khi khoá cửa về quê'},read:'chuan-bi-chuyen-di-khong-sot-do',blocks:[
  {type:'tick',title:'Đã xong',yearly:true,copy:'Trước khi khoá phòng về quê:',says:['Bắt đầu từ bếp, đi dần ra cửa.','Còn vài việc nữa là đi được.','Đủ mười hai. Khoá cửa thôi, đi bình an nha.'],groups:[
   {name:'Bếp',items:['Khoá van bình gas','Dọn tủ lạnh, bỏ món không để được lâu','Đổ hết rác, rửa thùng']},
   {name:'Điện và nước',items:['Rút phích mọi thứ, trừ tủ lạnh nếu còn đồ','Ngắt cầu dao những nhánh không dùng','Khoá van nước, mở thử từng vòi']},
   {name:'Trong phòng',items:['Dập hết nhang, nến','Rút sạc xe điện, sạc dự phòng','Mang theo giấy tờ, đồ quý, hoặc cất chỗ kín']},
   {name:'Trước khi ra cửa',items:['Chốt cửa sổ, cửa ban công','Báo chủ nhà ngày đi, ngày về','Chụp số công tơ điện và ổ khoá cửa']},
  ]},
  {type:'list',title:'Về lại phòng, khoan bật đèn',items:['Mở cửa cho thoáng trước. Nghe mùi gas thì khoá van, đừng đụng công tắc nào.','Xả vòi nước một phút rồi mới dùng.','Đồ trong tủ lạnh có mùi lạ, hoặc nghi cúp điện lâu, thì bỏ.']},
 ],sources:[['Đại biểu Nhân dân: Công an TP.HCM nhắc ngắt cầu dao, khoá van gas trước khi về quê','https://daibieunhandan.vn/tp-ho-chi-minh-chu-dong-phong-ngua-chay-no-dip-tet-10406470.html'],['Cổng thông tin Hà Tĩnh: an toàn khi sạc xe điện, pin lithium','https://hatinh.gov.vn/vi/bai-viet/khuyen-cao-an-toan-pccc-doi-voi-pin-lithium']]},
 'editorial:tet-tickets':{look:'paper',cover:{kind:'quote',say:'“Còn 2 vé cuối, chuyển cọc liền nha!”',chips:['Đi tiếp','Dừng lại']},blocks:[
  {type:'flip',answers:GO,cards:[
   {from:'Trang vé mới lập',say:'Còn 2 vé cuối cho tối 27 Tết. Chuyển cọc trong 10 phút em giữ chỗ cho nha!',right:1,why:'Giục chuyển tiền để giữ chỗ là chiêu được nhắc nhiều nhất trước Tết 2027. Vé thật không hết hạn trong mười phút.'},
   {from:'Đường sắt Việt Nam',say:'Bạn tự gõ dsvn.vn, chọn chỗ, trả tiền, rồi nhận mã đặt chỗ và vé điện tử qua email.',right:0,why:'Đây là trang bán vé của ngành đường sắt. Có mã rồi thì tra lại trên chính trang đó: tên, ngày, toa, ghế.'},
   {from:'Người lạ trong nhóm',say:'Mình bận không về được, nhượng lại vé đúng giá gốc. Gửi ảnh vé cho bạn xem trước nè.',right:1,why:'Ảnh vé sửa được trong vài phút. Muốn mua lại thì hai bên cùng ra phòng vé hoặc đại lý chính thức làm thủ tục sang tên.'},
   {from:'Đại lý trên mạng',say:'Có mã đặt chỗ rồi đó anh. Anh chuyển nốt tiền, lát em xuất vé sau.',right:1,why:'Mã đặt chỗ chưa phải là vé. Chưa xuất vé thì mã tự huỷ sau một thời gian, nhiều người ra tới sân bay mới biết.'},
   {from:'Tổng đài nhà xe',say:'Bạn gọi vào số ghi trên trang của hãng. Họ đọc giờ xe, giá vé, hẹn bạn ra quầy lấy vé.',right:0,why:'Bạn là người gọi đi, vào đúng số của hãng, và trả tiền ở quầy. Nhớ giữ cuống vé hoặc tin nhắn có mã.'},
   {from:'Quảng cáo',say:'Vé máy bay Tết giảm 50%, chỉ hôm nay. Nhắn số thẻ và mã OTP cho em để giữ giá.',right:1,why:'Mã OTP chỉ nhập trên trang của ngân hàng, không nhắn cho ai. Rẻ bất thường giữa mùa cao điểm cũng là dấu hiệu trang giả.'},
  ]},
  {type:'list',title:'Lỡ chuyển tiền rồi',items:['Gọi ngay ngân hàng của bạn, báo giao dịch lừa đảo và nhờ chặn.','Chụp lại trang bán vé, tin nhắn, số tài khoản nhận tiền.','Báo công an phường, xã nơi bạn ở, hoặc gọi 113.']},
 ],sources:[['CafeF: Công an Phú Thọ cảnh báo vé giả dịp Tết Đinh Mùi 2027','https://cafef.vn/nguoi-dan-ve-que-an-tet-dinh-mui-2027-chu-y-thong-bao-moi-nhat-tu-co-quan-cong-an-188261218101449822.chn'],['Pháp Luật TP.HCM: mua vé và nhận nhượng vé sao cho an toàn','https://plo.vn/cong-an-canh-bao-thu-doan-lua-dao-ve-may-bay-tau-xe-online-dip-cuoi-nam-post893129.html'],['Báo Công an Nhân dân: mã đặt chỗ chưa xuất vé sẽ tự huỷ','https://baomoi.com/canh-giac-voi-chieu-lua-ban-ve-may-bay-tau-xe-online-dip-cuoi-nam-c54374302.epi']]},
 'editorial:tet-relatives':{look:'page',cover:{kind:'chat',lines:['Lương tháng mấy chục rồi con?','Dạ, đủ lì xì ạ!']},read:'giao-tiep-kho',blocks:[
  {type:'messages',tones:['Vui vẻ','Nhẹ nhàng','Khép lại'],cases:[
   {name:'Lương bao nhiêu?',texts:['Dạ đủ lì xì cho cả nhà, mà chưa đủ khao cả xóm ạ!','Dạ con đủ sống, để dành được chút đỉnh cô ạ. Nhà mình năm nay làm ăn sao rồi cô?','Dạ chuyện lương con xin giữ cho riêng mình. Cô ăn miếng mứt gừng này đi, mẹ con mới sên đó.']},
   {name:'Bao giờ cưới?',texts:['Dạ con đang đợi cô làm mai đó, mà nói trước là con kén lắm nha!','Dạ khi nào có người hợp, con báo cô đầu tiên. Năm nay con lo công việc trước đã ạ.','Dạ chuyện này bữa nay con chưa muốn nói. Để con rót thêm trà cho cô.']},
   {name:'Sao dạo này tròn ra?',texts:['Dạ tại bánh chưng nhà mình ngon quá mà cô!','Dạ con vẫn khoẻ ạ. Cô dạo này ngủ được không cô?','Dạ con không thích nói chuyện cân nặng lắm. Mình nói chuyện khác nha cô.']},
   {name:'Khi nào mua nhà?',texts:['Dạ con mua được cái nồi cơm điện rồi đó cô, từ từ tới cái nhà!','Dạ con đang để dành dần, chưa vội ạ.','Dạ con có tính riêng của con rồi. Khi nào xong con mời cô tới chơi.']},
   {name:'Con nhà người ta',texts:['Dạ anh ấy giỏi thật, để con xin bí quyết, năm sau con khoe lại!','Dạ mỗi người một đường cô ạ. Đường của con cũng vui lắm.','Dạ so vậy con hơi buồn. Cô hỏi con năm qua làm được gì đi, con kể cho nghe.']},
  ]},
  {type:'text',title:'Khi câu hỏi làm bạn đau thật',text:'Không phải câu nào cũng đáng cười cho qua. Bạn được phép đứng dậy, ra sân hít thở mười phút, hoặc nhờ ba mẹ, anh chị đỡ lời giúp một câu.'},
 ]},
 'editorial:tet-food':{look:'page',cover:{kind:'quote',say:'“Giò từ 27 Tết, giờ còn ăn được không?”',chips:['Còn','Bỏ']},read:'an-toan-thuc-pham',blocks:[
  {type:'calc',calc:'tetfood'},
  {type:'list',title:'Thấy vậy là bỏ, đừng tiếc',items:['Bánh lên mốc, dù chỉ một góc. Độc tố của mốc lan xa hơn chỗ mắt nhìn thấy.','Giò chả nhớt tay hoặc có mùi chua.','Đồ hút chân không mà bao bị phồng lên.']},
  {type:'list',title:'Cất sao cho được lâu',items:['Chia hộp nhỏ, mỗi bữa mở đúng một hộp.','Rã đông trong ngăn mát, đừng để trên bàn cả buổi.','Dưa hành, củ kiệu: gắp bằng đũa sạch, đậy kín, để ngăn mát. Nổi váng thì bỏ.','Mứt: đậy kín để chỗ khô, cho vào tủ lạnh dễ hút ẩm.']},
  {type:'text',title:'Đun sôi lại có cứu được không?',text:'Không. Đun sôi diệt được vi khuẩn, còn độc tố chúng để lại thì không mất. Đồ đã hỏng thì nấu lại kiểu gì cũng nên bỏ.'},
 ],sources:[['Sức khoẻ & Đời sống: cách bảo quản các món ăn ngày Tết','https://suckhoedoisong.vn/cach-bao-quan-cac-mon-an-ngay-tet-dam-bao-an-toan-thuc-pham-16924020223072068.htm'],['Phòng khám Viện Y học ứng dụng Việt Nam: bánh chưng, giò chả để được bao lâu','https://viamclinic.vn/bai-viet/cach-bao-quan-thuc-pham-ngay-tet-de-tranh-ngo-doc/'],['Nông sản Việt: cất giò chả ngăn mát, ngăn đá','https://nongsanviet.nongnghiepmoitruong.vn/nhung-cach-bao-quan-thuc-pham-tet-hieu-qua-tranh-hu-hong-gay-ngo-doc-d419633.html'],['FoodSafety.gov: bảng thời gian giữ lạnh (tiếng Anh)','https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts']]},
 'editorial:tet-in-city':{look:'ink',cover:{kind:'big',big:'3 ngày',say:'phố vắng, một mình vẫn vui'},read:'giu-lien-lac-khi-song-mot-minh',blocks:[
  {type:'choose',ask:'Bạn đang tính cho ngày nào?',options:[
   {name:'Trước 29 Tết',head:'Trữ đủ cho ba ngày phố ngủ',steps:['Gạo, trứng, rau củ, nước uống: đủ ăn ba ngày.','Đổi bình gas, đổ xăng, rút sẵn ít tiền mặt.','Ghi số thợ khoá, thợ nước, và một nhà thuốc trực Tết.','Hỏi xem trong dãy ai cũng ở lại, lập một nhóm nhỏ.']},
   {name:'Đêm giao thừa',head:'Có hẹn thì đỡ tủi',text:'Năm nay tháng Chạp thiếu, không có 30 Tết. Giao thừa là tối thứ Sáu, 5/2.',steps:['Dọn phòng, tắm nước ấm, mặc bộ đồ bạn thích.','Ăn một bữa có món của nhà.','Gọi về trước nửa đêm, sát giờ mạng hay nghẽn.']},
   {name:'Mùng 1',head:'Đường vắng nhất trong năm',steps:['Dậy muộn một bữa, không ai trách.','Đạp xe hoặc đi bộ một vòng khu trung tâm.','Nhắn chúc năm người, gọi thật cho một người.']},
   {name:'Mùng 2, mùng 3',head:'Rủ một người, hoặc chiều mình',steps:['Rủ bạn cùng cảnh nấu chung một nồi lẩu.','Đi chùa, nhà sách, rạp phim: xem trước giờ mở cửa.','Viết ba điều muốn giữ và một điều muốn bỏ trong năm mới.']},
  ]},
  {type:'text',title:'Thấy tủi thân thì sao?',text:`Buồn đêm giao thừa là chuyện rất thường. Nhắn cho một người: “Nay mình ở lại một mình, gọi mình một chút nha”. Nếu nặng lòng nhiều ngày liền thì tìm người giúp: ${NGAY_MAI.name} ${NGAY_MAI.display} lắng nghe miễn phí, dịp lễ nhớ xem lại giờ trực.`},
 ]},
 'editorial:tet-bonus':{look:'paper',cover:{kind:'sum',say:'mỗi ngày, tới khi có lương lại'},read:'quy-khan-cap',blocks:[
  {type:'calc',calc:'tetbonus'},
  {type:'text',title:'Vì sao hay hụt sau Tết?',text:'Nhiều nơi trả lương tháng Giêng sớm, ngay trước kỳ nghỉ. Vậy là từ lần lãnh đó tới lần sau có khi năm, sáu tuần, dài hơn một tháng thường.'},
  {type:'pairs',title:'Khoản nào trước, khoản nào sau',heads:['Lo trước','Để sau'],rows:[['Tiền nhà, điện, nước','Bộ quần áo thứ hai, thứ ba'],['Vé đi và cả vé về','Đồ trang trí dùng một lần'],['Khoản nợ tới hạn','Trả góp món mới'],['Quà cho ba mẹ','Quà cho người lâu không gặp']]},
 ]},
 'editorial:tet-for-one':{look:'page',cover:{kind:'pills',pills:['Bắc','Trung','Nam']},read:'nau-mot-lan-an-hai-bua',blocks:[
  {type:'choose',ask:'Bạn nhớ mâm Tết miền nào?',options:[
   {name:'Miền Bắc',head:'Bánh chưng, giò lụa, canh miến',text:'Khoảng 35 phút.',steps:['Hấp một góc bánh chưng 10 phút, hoặc rán vàng hai mặt.','Nấu miến với gà xé, một nắm mộc nhĩ, nấm hương.','Thái 100 g giò lụa, bày kèm dưa hành và đĩa su hào xào.']},
   {name:'Miền Trung',head:'Bánh tét, thịt ngâm mắm, dưa món',text:'Thịt ngâm làm trước hai, ba ngày.',steps:['Luộc chín 300 g thịt ba chỉ, để ráo và nguội hẳn.','Nấu sôi nước mắm với đường, để nguội rồi ngâm thịt, cất ngăn mát.','Thái mỏng, ăn với bánh tét chiên, dưa món và một tô canh rau.']},
   {name:'Miền Nam',head:'Thịt kho trứng, canh khổ qua, củ kiệu',text:'Khoảng một tiếng, phần lớn là để nồi tự kho.',steps:['Kho 300 g thịt ba rọi với hai quả trứng luộc và nước dừa, lửa nhỏ.','Khổ qua cắt khoanh, nhồi thịt xay, nấu canh tới khi thịt chín kỹ.','Bày củ kiệu, vài con tôm khô, ăn với cơm trắng.']},
   {name:'Không muốn nấu',head:'Mâm mười phút',text:'Đồ mua sẵn, chỉ hâm và bày.',steps:['Mua trước nửa cái bánh, 100 g chả, một hũ dưa muối.','Hấp bánh, thái chả, gọt thêm một đĩa dưa hấu.','Bật đèn vàng, mở nhạc xuân, ngồi xuống ăn chậm.']},
  ]},
  {type:'list',title:'Đi chợ một lần, trước 28 Tết',items:['Bánh chưng hoặc bánh tét: nửa cái.','Giò hoặc chả: 100 đến 200 g.','Trứng, rau lá, vài củ cà rốt.','Dưa hành hoặc củ kiệu: một hũ nhỏ.','Trái để được lâu: bưởi, quýt, dưa hấu.']},
 ]},
};

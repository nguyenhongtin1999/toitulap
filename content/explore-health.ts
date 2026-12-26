// Khám phá · Phần bên trong các bài của túi Sức khoẻ. Tên, lời mở đầu và ba điều để nhớ ở content/explore-catalog.ts.
// Nội dung để tự chăm và biết lúc cần đi khám, không thay cho chẩn đoán. Nguồn ghi ở từng bài, đối chiếu tháng 12/2026.
import type {Find} from '../lib/explore-finds.ts';

const SCALE=['Đúng','Sai'] as const;
const DENGUE=['Bộ Y tế: chẩn đoán, điều trị sốt xuất huyết (Quyết định 2760/QĐ-BYT)','https://cdn.haiphong.gov.vn/gov-hpg/SiteFolders/Root/6458/tintuc/2024/6/cap-nhat-chan-doan-va-dieu-tri-dhf-qd-2670-2023.pdf'] as const;

export const HEALTH_FINDS:Record<string,Find>={
 'editorial:desk-stretch':{look:'strong',cover:{kind:'big',big:'3:00',say:'sáu động tác, ngay tại bàn'},read:'van-dong-30-phut',blocks:[
  {type:'timer',done:'Xong ba phút. Uống một ly nước rồi làm tiếp.',steps:[
   {name:'Vươn tay',text:'Đan hai tay, lật lòng bàn tay lên trần nhà, vươn cao. Thở chậm.',seconds:30},
   {name:'Nghiêng đầu',text:'Nghiêng tai về phía vai, giữ 5 giây rồi đổi bên. Vai thả lỏng.',seconds:30},
   {name:'Quay cổ',text:'Nhìn qua vai trái, giữ 5 giây, rồi qua vai phải. Quay chậm, không xoay tròn.',seconds:30},
   {name:'Mở ngực',text:'Kéo hai vai ra sau, dang tay sang hai bên, đẩy nhẹ ngực về trước.',seconds:30},
   {name:'Xoay lưng',text:'Khoanh tay chạm vai, giữ yên hông, xoay người sang trái rồi sang phải.',seconds:30},
   {name:'Đứng, ngồi',text:'Đứng lên không vịn tay, rồi ngồi xuống thật chậm. Làm vài lần.',seconds:30},
  ]},
  {type:'text',title:'Mắt cũng cần nghỉ',text:'Cứ 20 phút nhìn màn hình thì nhìn ra xa chừng 6 mét trong 20 giây. Nhìn cái cây ngoài cửa sổ là vừa đẹp.'},
  {type:'list',title:'Đau kiểu này thì đi khám',items:['Đau lan xuống tay hoặc chân, kèm tê hay yếu.','Đau sau khi té, va đập mạnh.','Đau kèm sốt, hoặc sụt cân không rõ lý do.','Kéo dài vài tuần dù đã nghỉ và vận động nhẹ.']},
 ],sources:[['NHS: các động tác ngồi tại ghế (tiếng Anh)','https://www.nhs.uk/live-well/exercise/sitting-exercises/'],['NHS: các động tác giãn cơ (tiếng Anh)','https://www.nhs.uk/live-well/exercise/flexibility-exercises/']]},
 'editorial:caffeine-count':{look:'strong',wide:true,cover:{kind:'sum',say:'là 2 ly cà phê cộng 1 ly trà sữa'},read:'ngu-du-giac',blocks:[
  {type:'calc',calc:'caffeine'},
  {type:'bars',title:'Mỗi ly có chừng',rows:[{name:'Cà phê pha giấy lọc, 200 ml',show:'90 mg',part:1},{name:'Espresso, 60 ml',show:'80 mg',part:.89},{name:'Nước tăng lực, lon 250 ml',show:'80 mg',part:.89},{name:'Trà, 220 ml',show:'50 mg',part:.56},{name:'Cola, lon 355 ml',show:'40 mg',part:.44}]},
  {type:'text',title:'Uống sát giờ ngủ thì sao?',text:'Với một số người, chỉ 100 mg gần giờ đi ngủ, tức hơn một ly, đã đủ làm khó ngủ hơn. Thử dời ly cuối lên buổi sáng một tuần xem khác không.'},
 ],sources:[['EFSA: caffeine (tiếng Anh)','https://www.efsa.europa.eu/en/topics/topic/caffeine'],['EUFIC: lượng caffeine trong từng loại nước (tiếng Anh)','https://eufic.org/en/whats-in-food/article/efsa-opinion-on-the-safety-of-caffeine']]},
 'editorial:fever-signs':{look:'page',cover:{kind:'pills',pills:['Mới sốt','Ngày thứ ba','Có dấu hiệu lạ']},read:'the-khan-cap',blocks:[
  {type:'choose',ask:'Bây giờ bạn đang thế nào?',options:[
   {name:'Mới sốt, còn tỉnh táo',head:'Ở nhà theo dõi được',steps:['Uống nước, oresol hoặc nước trái cây, từng ngụm nhỏ.','Cần hạ sốt thì dùng paracetamol, đúng liều trên nhãn.','Vài giờ đo lại một lần, ghi ra.','Nhờ một người nhắn hỏi thăm lúc tối.']},
   {name:'Sốt tới ngày thứ ba',head:'Đi khám ngay hôm nay',text:'Với sốt xuất huyết, từ ngày thứ 3 tới ngày thứ 7 là lúc dễ trở nặng, kể cả khi đã hạ sốt.',steps:['Tới trạm y tế hoặc phòng khám gần nhất, hỏi có cần thử máu không.','Kể rõ: sốt từ hôm nào, đã uống thuốc gì.']},
   {name:'Có dấu hiệu lạ',head:'Tới bệnh viện ngay',text:'Chỉ cần một trong các dấu hiệu này, dù sốt đã giảm:',steps:['Đau bụng nhiều, nôn nhiều, không ăn uống được.','Chảy máu mũi, chân răng, hoặc ra máu bất thường.','Tay chân lạnh và ẩm, mệt lả, bứt rứt.','Hơn 6 giờ không đi tiểu.']},
   {name:'Lơ mơ, khó thở, co giật',head:'Gọi 115',text:'Đừng tự chạy xe. Mở sẵn cửa phòng, gọi người ở gần nhất qua với bạn.'},
  ]},
  {type:'pairs',title:'Hạ sốt bằng gì',heads:['Khoan đã','Nên làm'],versus:true,rows:[['Aspirin, ibuprofen, analgin khi chưa loại trừ sốt xuất huyết','Paracetamol loại một hoạt chất, theo nhãn'],['Trùm chăn cho ra mồ hôi','Mặc thoáng, uống thêm nước'],['Tự truyền dịch tại nhà','Oresol, pha đúng lượng nước ghi trên gói']]},
 ],sources:[DENGUE,['WHO: sốt xuất huyết (tiếng Anh)','https://www.who.int/news-room/fact-sheets/detail/dengue-and-severe-dengue']]},
 'editorial:first-aid-myths':{look:'paper',cover:{kind:'quote',say:'“Bỏng thì bôi kem đánh răng cho mát.”',chips:SCALE},read:'hop-so-cuu-nho',blocks:[
  {type:'flip',answers:SCALE,cards:[
   {say:'Bỏng thì bôi kem đánh răng cho mát.',right:1,why:'Xả dưới vòi nước mát 20 phút. Kem đánh răng, bơ, dầu giữ nhiệt lại trong da, còn đá lạnh làm vết bỏng nặng thêm.'},
   {say:'Chảy máu cam thì ngửa đầu ra sau.',right:1,why:'Ngửa đầu là máu chảy xuống họng. Cúi nhẹ về trước, bóp phần mềm của mũi 10 đến 15 phút, thở bằng miệng.'},
   {say:'Đứt tay thì ấn chặt lên vết thương và giữ yên.',right:0,why:'Ấn bằng khăn sạch tới khi ngừng chảy, có khi mất 10 phút. Đừng cứ vài giây lại mở ra xem.'},
   {say:'Vết bỏng phồng nước thì chọc cho xẹp.',right:1,why:'Bóng nước tự vỡ khi tới lúc. Chọc ra là mở đường cho nhiễm trùng.'},
   {say:'Bạn mình bị hóc nhưng còn ho được thì để bạn ho tiếp.',right:0,why:'Ho là cách đẩy dị vật ra tốt nhất. Không ho, không nói được nữa thì vỗ mạnh giữa hai bả vai và nhờ người gọi 115.'},
   {say:'Thò tay vào miệng người bị hóc để móc ra.',right:1,why:'Không nhìn thấy dị vật thì đừng móc, dễ đẩy nó xuống sâu hơn. Để bạn ấy ho, hoặc vỗ lưng.'},
  ]},
  {type:'list',title:'Bỏng cỡ nào thì đi viện',items:['Rộng hơn bàn tay của người bị bỏng.','Ở mặt, bàn tay, khớp, vùng kín.','Trắng bệch, cháy sém, hoặc do hoá chất, điện giật.','Bị bỏng là em bé hoặc người lớn tuổi.']},
 ],sources:[['NHS: bỏng (tiếng Anh)','https://www.nhs.uk/conditions/burns-and-scalds/'],['NHS: sơ cứu cơ bản (tiếng Anh)','https://www.nhs.uk/conditions/first-aid'],['Hội Bác sĩ Cấp cứu Mỹ: cách sơ cứu mới, có chảy máu cam (tiếng Anh)','https://acep.org/acep-news/acep-in-the-news-redirects/What-are-the-new-first-aid-rules']]},
 'editorial:tell-doctor':{look:'page',cover:{kind:'chat',lines:['Em thấy trong người sao?','Dạ, em ghi sẵn đây ạ.']},read:'lich-kham-dinh-ky',blocks:[
  {type:'messages',tones:['Nói ngắn','Nói đủ'],cases:[
   {name:'Kể triệu chứng',texts:['Dạ em bị … từ … hôm nay, nặng nhất lúc …. Em đã uống …, đỡ được một chút.','Dạ em bị …, bắt đầu từ …, tới nay nặng hơn. Khó chịu nhất khi …, dễ chịu hơn khi …. Em đang uống …, dị ứng với …. Trong nhà có người từng bị …. Em lo nhất là ….']},
   {name:'Xem kết quả',texts:['Dạ kết quả này nghĩa là sao ạ? Em cần làm gì tiếp theo?','Dạ con số nào trong này cần để ý nhất ạ? Bao lâu nữa em nên thử lại? Trong lúc chờ, thấy dấu hiệu nào thì em phải quay lại ngay?']},
   {name:'Được kê thuốc',texts:['Dạ thuốc này uống trước hay sau ăn, uống mấy ngày ạ?','Dạ em đang dùng …, uống chung có sao không ạ? Quên một liều thì làm gì? Uống vào thấy sao thì em phải ngưng và gọi lại?']},
   {name:'Hỏi chi phí',texts:['Dạ bảo hiểm y tế trả phần nào cho em ạ?','Dạ xét nghiệm này có cần làm ngay không, hết khoảng bao nhiêu, bảo hiểm y tế trả phần nào ạ? Để lần sau làm thì có sao không?']},
  ]},
  {type:'tick',title:'Trong túi đã có',says:['Soạn từ tối hôm trước cho khỏi quên.','Gần đủ rồi.','Đủ hết. Mai chỉ việc đi.'],groups:[{items:['Căn cước gắn chip, hoặc ứng dụng VNeID','Đơn thuốc và kết quả cũ','Tên các thuốc đang uống, kể cả vitamin','Nước uống, sạc điện thoại','Số của một người nhận máy khi cần']}]},
 ]},
 'editorial:yearly-checks':{look:'page',cover:{kind:'rows',rows:['Khám tổng quát','Khám răng','Chích cúm'],done:1},read:'lich-kham-dinh-ky',blocks:[
  {type:'tick',title:'Năm nay đã xong',yearly:true,copy:'Cần làm cho sức khoẻ năm nay:',says:['Chọn một việc dễ nhất để đặt lịch trước.','Còn vài việc. Mỗi tháng một việc cũng được.','Đủ cả. Hẹn năm sau, đúng tháng này.'],groups:[
   {name:'Đi khám',items:['Khám tổng quát, đo huyết áp','Khám răng, lấy vôi','Đo mắt, thử lại kính']},
   {name:'Chích ngừa, hỏi bác sĩ',items:['Cúm: mỗi năm một mũi','Uốn ván: nhắc lại mỗi 10 năm','Viêm gan B: đã đủ mũi chưa','HPV: hỏi xem còn hợp tuổi không']},
   {name:'Ghi lại',items:['Nhóm máu, dị ứng vào Thẻ khẩn cấp','Kết quả năm nay vào Sổ sức khoẻ']},
  ]},
  {type:'text',title:'Khám miễn phí ở đâu?',text:'Chỉ thị 17/CT-TTg yêu cầu các địa phương tổ chức khám định kỳ hoặc khám sàng lọc miễn phí từ năm 2026. Hỏi trạm y tế phường, xã nơi bạn đang ở để biết lịch; TP.HCM khám cho cả người tạm trú. Kết quả vào sổ sức khoẻ điện tử trên VNeID.'},
 ],sources:[['Báo Đấu thầu: Chỉ thị 17/CT-TTg về khám sức khoẻ miễn phí từ 2026','https://baodauthau.vn/tu-nam-2026-to-chuc-kham-suc-khoe-dinh-ky-mien-phi-cho-nguoi-dan-post198296.html'],['Tuổi Trẻ: kết quả khám miễn phí được đưa lên VNeID','https://tuoitre.vn/bo-y-te-phe-duyet-ke-hoach-trien-khai-kham-suc-khoe-mien-phi-cho-nguoi-dan-20260506181123183.htm'],['CDC: người lớn nên chích ngừa gì (tiếng Anh)','https://www.cdc.gov/vaccines/imz-schedules/adult-easyread.html']]},
 'editorial:medicine-mix':{look:'ink',wide:true,cover:{kind:'swap',from:'Viên hạ sốt + gói cảm cúm',to:'Hai lần paracetamol'},read:'uong-thuoc-dung-buoi',blocks:[
  {type:'danger',rows:[
   {a:'Viên hạ sốt paracetamol',b:'Gói bột, viên trị cảm cúm',out:'Uống gấp đôi mà không biết',text:'Nhiều thuốc cảm đã có sẵn paracetamol. Quá liều thì hại gan, mà lúc đầu thường không thấy gì.'},
   {a:'Đang sốt chưa rõ vì sao',b:'Aspirin, ibuprofen hoặc analgin',out:'Dễ chảy máu',text:'Nếu là sốt xuất huyết, các thuốc này có thể gây xuất huyết. Bộ Y tế chỉ cho hạ sốt bằng paracetamol.'},
   {a:'Kháng sinh còn thừa',b:'Lần ốm này',out:'Không đúng bệnh',text:'Cảm và cúm do virus gây ra, kháng sinh không có tác dụng. Uống bừa chỉ làm vi khuẩn quen thuốc.'},
  ]},
  {type:'list',title:'Đọc vỏ hộp theo thứ tự này',items:['Hoạt chất: tên chung của thuốc, hay in nhỏ dưới tên bán.','Hàm lượng mỗi viên, và số viên tối đa trong một ngày.','Ai không được dùng, không dùng chung với thuốc gì.','Hạn dùng, và ngày bạn mở nắp.']},
  {type:'text',title:'Lỡ uống quá liều',text:'Uống quá số viên ghi trên nhãn thì gọi 115 hoặc tới bệnh viện ngay, mang theo vỏ thuốc. Đi cả khi chưa thấy khó chịu, vì có thuốc hại gan âm thầm.'},
 ],sources:[['NHS: hỏi đáp về paracetamol cho người lớn (tiếng Anh)','https://www.nhs.uk/medicines/paracetamol-for-adults/common-questions-about-paracetamol-for-adults/'],DENGUE,['FDA: dùng thuốc cho khôn ngoan (tiếng Anh)','https://www.fda.gov/consumers/women/use-medicines-wisely']]},
};

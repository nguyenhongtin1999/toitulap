import {HOME_APP_NAME} from '../lib/app-names.mjs';
export type GuideExample={title:string;text:string};
export type GuideRef={title:string;url:string};
export type Guide = {id:string;sourceId:string;version:number;title:string;category:string;duration:string;target:string;variant:string;cta:string;summary:string[];steps:string[];how?:string[];tips?:string[];mistakes?:string[];example?:GuideExample;refs?:GuideRef[];light:string;done:string;caution:string;status:'published';reviewedAt:string;source:{document:string;line:number}};

// Biên soạn lại toàn bộ Cẩm nang ngày 14/12/2026: mỗi bài có cách làm cho từng bước, mẹo hay, lỗi hay gặp và một ví dụ mẫu.
// Số khẩn cấp, thủ tục cư trú, căn cước và khuyến cáo phòng cháy đã đối chiếu nguồn năm 2026 (xem refs của từng bài).
const REVIEWED='2026-12-14';
const NEW_SOURCE={document:'Biên soạn 14/12/2026',line:1};
type GuideInput=Omit<Guide,'steps'|'how'|'status'|'reviewedAt'>&{steps:[string,string][]};
const guide=({steps,...g}:GuideInput):Guide=>({...g,steps:steps.map(s=>s[0]),how:steps.map(s=>s[1]),status:'published',reviewedAt:REVIEWED});

export const GUIDES:Guide[] = [
guide({
  id:"cnt_home_reset_one_zone_v1",sourceId:"HOME-01",version:3,
  title:"Dành 10 phút cho một góc",category:HOME_APP_NAME,duration:"10 phút",
  target:"homecare",variant:"desk",cta:"Chọn một góc",
  summary:[
    "Chọn một vùng nhỏ bạn dùng hằng ngày: mặt bàn, đầu giường hoặc kệ cạnh cửa.",
    "Hẹn giờ 10 phút; hết giờ thì dừng, kể cả khi chưa xong.",
    "Mục tiêu là dùng được ngay, không cần đẹp như ảnh trên mạng."
  ],
  steps:[
    ["Chọn góc và hẹn giờ 10 phút","Chọn vùng rộng cỡ một mặt bàn, nơi bạn dùng nhiều nhất. Hẹn giờ để biết việc này có điểm kết thúc."],
    ["Gom rác trước","Cầm một túi rác đi một vòng: vỏ hộp, giấy, hóa đơn cũ. Bỏ rác nhanh nhất và thấy khác biệt rõ nhất."],
    ["Bỏ đồ sai chỗ vào một giỏ","Món nào thuộc chỗ khác thì bỏ vào một giỏ, chưa cần mang đi cất. Cất từng món sẽ khiến bạn đi lòng vòng và hết giờ."],
    ["Lau mặt phẳng","Khi mặt bàn đã trống, lau nhanh bằng khăn ẩm. Một mặt phẳng sạch làm cả góc trông gọn hẳn."],
    ["Đặt lại món dùng hằng ngày","Chỉ đặt lại thứ dùng mỗi ngày. Món ít dùng cho vào ngăn kéo hoặc hộp."]
  ],
  tips:[
    "Chụp một ảnh trước và sau; nhìn lại sẽ thấy 10 phút làm được nhiều hơn bạn nghĩ.",
    "Bật một bài nhạc dài khoảng 10 phút thay cho đồng hồ để bớt nặng nề.",
    "Để cố định một giỏ “đồ sai chỗ”; cuối ngày cất một lượt."
  ],
  mistakes:[
    "Kéo hết đồ ra sàn rồi hết sức, để lại chỗ còn bừa hơn lúc đầu.",
    "Dừng lại đọc giấy tờ cũ hoặc xem ảnh trong lúc dọn.",
    "Mua hộp đựng trước khi biết mình cần cất bao nhiêu đồ."
  ],
  example:{title:"10 phút cho bàn làm việc",text:"Phút 0–2: gom rác, mang cốc bẩn ra bếp\nPhút 2–5: sách vở, dây sạc, giấy tờ vào giỏ\nPhút 5–7: lau mặt bàn\nPhút 7–10: đặt lại laptop, đèn, một cây bút; còn lại cho vào ngăn kéo"},
  light:"Chỉ bỏ rác và cất ba món trên mặt bàn.",
  done:"Có một khoảng trống dùng được ngay; không cần hoàn hảo.",
  caution:"Giữ phạm vi một góc, không mở rộng thành dọn cả phòng. Nếu gặp nấm mốc, côn trùng hoặc dây điện hở, dừng lại và xử lý riêng.",
  source:{document:"Bản cập nhật 09",line:181}
}),
guide({
  id:"cnt_home_landing_zone_v1",sourceId:"HOME-02",version:2,
  title:"Tạo chỗ cố định cho chìa khóa và giấy tờ",category:HOME_APP_NAME,duration:"15 phút",
  target:"homecare",variant:"entry",cta:"Tạo điểm đặt đồ",
  summary:[
    "Chọn một chỗ gần cửa ra vào nhưng không nhìn thấy từ bên ngoài.",
    "Mỗi món có một vị trí riêng: chìa khóa, ví, tai nghe, thẻ gửi xe.",
    "Về nhà là đặt ngay vào chỗ đó; sau vài tuần sẽ thành phản xạ."
  ],
  steps:[
    ["Chọn vị trí gần cửa","Chọn mặt tủ, kệ nhỏ hoặc mảng tường cạnh cửa, nơi bạn đi qua mỗi lần ra vào. Tránh chỗ người ngoài nhìn thấy qua cửa sổ hoặc khe cửa."],
    ["Đặt khay và móc treo","Một khay nhỏ cho ví và tai nghe, một móc cho chìa khóa. Đĩa nhỏ hay hộp bánh cũ cũng dùng được."],
    ["Làm một túi “mang theo”","Túi nhỏ đựng thứ hay quên: khẩu trang, sạc dự phòng, ô gấp. Sáng ra chỉ cần cầm túi."],
    ["Kiểm tra lối đi và an toàn","Khay không cản cửa. Chìa khóa không treo sát cửa đến mức thò tay qua khe là lấy được."],
    ["Tập thói quen “về là đặt”","Hai tuần đầu, dán một mẩu giấy nhắc ở chỗ đó. Về nhà, đặt đồ xuống trước khi làm việc khác."]
  ],
  tips:[
    "Làm thêm một chìa dự phòng và gửi người bạn tin, đừng giấu dưới thảm.",
    "Gắn thẻ định vị Bluetooth vào chùm chìa khóa nếu bạn hay quên.",
    "Đặt khay ngang tầm tay để không phải cúi."
  ],
  mistakes:[
    "Chọn chỗ đẹp nhưng không nằm trên đường đi, nên chẳng bao giờ dùng.",
    "Treo chìa khóa sát cửa, người ngoài thò tay qua khe là lấy được.",
    "Dồn cả căn cước, sổ tiết kiệm, hợp đồng vào túi mang theo hằng ngày."
  ],
  example:{title:"Bố trí một kệ cạnh cửa",text:"Móc trên: chìa nhà, chìa xe\nKhay giữa: ví, tai nghe, thẻ gửi xe\nTúi treo: khẩu trang, sạc dự phòng, ô gấp\nGiấy tờ gốc: cất trong tủ, không để ở đây"},
  light:"Chỉ chọn một móc cố định cho chìa khóa.",
  done:"Bạn biết đặt và lấy chìa khóa ở đâu mà không phải tìm.",
  caution:"Giấy tờ gốc quan trọng như căn cước, hộ chiếu, hợp đồng nên cất trong tủ có khóa, không để ở khay ra vào. Không ghi địa chỉ nhà lên chùm chìa khóa.",
  source:{document:"Bản cập nhật 09",line:200}
}),
guide({
  id:"cnt_safety_room_fire_v1",sourceId:"SAFE-01",version:1,
  title:"Phòng cháy trong phòng trọ: điện, gas và sạc xe",category:"An toàn",duration:"15 phút",
  target:"incident",variant:"incident",cta:"Mở Trung tâm Sự Cố",
  summary:[
    "Nguy cơ cháy trong phòng trọ thường đến từ điện, gas và việc sạc pin.",
    "Không sạc xe điện, pin dự phòng qua đêm khi không có người trông.",
    "Biết đường thoát và số 114 trước khi cần đến."
  ],
  steps:[
    ["Kiểm tra ổ cắm và dây điện","Tìm ổ cắm lỏng, nóng, cháy xém hoặc dây nứt vỏ rồi báo chủ nhà sửa. Không cắm nhiều thiết bị công suất lớn vào cùng một ổ nối."],
    ["Sạc xe và pin an toàn","Dùng đúng bộ sạc của xe, chờ pin nguội khoảng 20 phút sau khi chạy rồi mới sạc. Không sạc qua đêm khi không có ai trông."],
    ["Dùng gas đúng cách","Đặt bình gas đứng, nơi thoáng, cách bếp ít nhất 1,5 m. Nấu xong khóa van bình trước rồi mới tắt bếp."],
    ["Đi thử đường thoát nạn","Đi từ phòng ra ngoài theo cầu thang, cửa thoát. Để chìa khóa ở chỗ cố định, lấy được cả khi mất điện."],
    ["Chuẩn bị đồ thoát nạn","Để sẵn đèn pin và một chiếc khăn gần cửa. Hỏi chủ nhà chỗ đặt bình chữa cháy và cầu dao tổng."]
  ],
  tips:[
    "Lắp một đầu báo khói dùng pin trong phòng; cảnh báo sớm vài phút là đủ để thoát.",
    "Rút sạc khỏi ổ khi pin đã đầy.",
    "Khi có cháy: bò thấp dưới khói, sờ tay nắm cửa trước khi mở, không dùng thang máy."
  ],
  mistakes:[
    "Sạc xe điện trong phòng ngủ hoặc ngay lối thoát duy nhất.",
    "Bật đèn, bật quạt để kiểm tra khi ngửi thấy mùi gas.",
    "Quay lại lấy đồ khi đám cháy đã lan."
  ],
  example:{title:"Khi ngửi thấy mùi gas",text:"1. Bình tĩnh, báo người xung quanh\n2. Che mũi bằng khăn ướt, khóa van bình gas\n3. Mở cửa sổ, cửa ra vào\n4. Không bật hay tắt công tắc, quạt; không dùng lửa hay điện thoại trong phòng\n5. Ra chỗ an toàn rồi mới gọi 114 và đại lý gas\n6. Chỉ quay vào khi đã được xác nhận an toàn"},
  refs:[
    {title:"Cục Cảnh sát PCCC và CNCH khuyến cáo an toàn khi dùng gas (LSVN, 26/11/2026)",url:"https://lsvn.vn/cuc-canh-sat-pccc-va-cnch-khuyen-cao-an-toan-trong-su-dung-gas-a183076.html"},
    {title:"Cảnh sát PCCC: không sạc xe điện, pin dự phòng qua đêm khi không có người trông (Báo Lào Cai)",url:"https://baolaocai.vn/lien-tiep-xay-ra-chay-chung-cu-canh-sat-pccc-ra-canh-bao-quan-trong-post909795.html"},
    {title:"Cục Cảnh sát PCCC: chờ pin nguội khoảng 20 phút rồi mới sạc (VOV)",url:"https://vov.vn/tin-nong/nong-24h-cuu-chu-tich-da-nang-phu-nhan-toi-danh-noi-khong-co-thuc-quyen-1045610.vov"}
  ],
  light:"Tối nay rút sạc khi pin đầy, không để qua đêm.",
  done:"Bạn biết đường thoát, cách xử lý khi có mùi gas và không còn sạc qua đêm.",
  caution:"Khi có cháy, ưu tiên thoát ra ngoài rồi gọi 114. Không tự chữa cháy khi lửa đã lớn hoặc khói dày. Sửa điện, gas phải do người có chuyên môn làm.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_food_shop_3days_v1",sourceId:"FOOD-01",version:2,
  title:"Lập danh sách mua đồ cho ba ngày",category:"Bữa ăn",duration:"10 phút",
  target:"list",variant:"shopping",cta:"Soạn danh sách mua",
  summary:[
    "Đếm số bữa thực sự ăn ở nhà trong ba ngày tới.",
    "Chọn 2–3 món dùng chung nguyên liệu để mua ít mà nấu được nhiều.",
    "Mở tủ lạnh trước khi viết để không mua trùng."
  ],
  steps:[
    ["Đếm số bữa ăn ở nhà","Ghi rõ bữa nào ăn ngoài, bữa nào mang cơm. Ba ngày thường chỉ còn 3–5 bữa cần nấu."],
    ["Kiểm tra tủ lạnh và kệ bếp","Ghi món sắp hết hạn để nấu trước. Xem lại gạo, dầu ăn, nước mắm, trứng."],
    ["Chọn món dùng chung nguyên liệu","Ví dụ một khay thịt băm: hôm đầu nấu canh, hôm sau rang cà chua. Rau ăn lá dùng trước, củ quả để sau."],
    ["Viết danh sách theo khu","Gom theo nhóm: rau quả, thịt cá, đồ khô. Đi chợ hay siêu thị đều nhanh hơn, ít quên hơn."],
    ["Thêm một món dự phòng","Trứng, mì hoặc đồ hộp cho hôm mệt không muốn nấu, để không phải gọi đồ ăn ngoài."]
  ],
  tips:[
    "Rau ăn lá chỉ mua đủ 1–2 ngày; cà rốt, bí, khoai giữ được lâu hơn.",
    "Ghi lượng cụ thể như “300 g thịt”, “1 bó rau” thay vì chỉ ghi tên.",
    "Chụp ảnh tủ lạnh trước khi đi để xem lại khi đứng ở quầy."
  ],
  mistakes:[
    "Đi chợ lúc đói và mua theo cảm hứng.",
    "Lên bảy món khác nhau cho ba ngày, dư nguyên liệu lẻ.",
    "Quên gia vị cơ bản, về nhà mới biết đã hết."
  ],
  example:{title:"Danh sách cho 4 bữa ở nhà",text:"Rau quả: 1 bó cải, 3 quả cà chua, 2 củ cà rốt\nThịt cá: 300 g thịt băm, 1 vỉ trứng\nĐồ khô: 1 gói mì dự phòng\nĐã có: gạo, dầu ăn, nước mắm\nMón: canh cải thịt băm, thịt rang cà chua, trứng chiên, mì trứng"},
  light:"Chỉ chuẩn bị cho bữa tối mai.",
  done:"Có một danh sách đủ cho các bữa đã chọn, mang đi mua được ngay.",
  caution:"Tự kiểm tra dị ứng và nhu cầu ăn uống của bạn. Thịt cá tươi nên cất tủ lạnh ngay khi về. App không báo giá thị trường.",
  source:{document:"Bản cập nhật 09",line:126}
}),
guide({
  id:"cnt_food_kitchen_reset_10m_v1",sourceId:"FOOD-02",version:3,
  title:"Dành 10 phút cho góc bếp",category:"Bữa ăn",duration:"10 phút",
  target:"homecare",variant:"kitchen",cta:"Dọn một vùng bếp",
  summary:[
    "Bỏ rác và cất đồ ăn trước, vì đó là thứ dễ gây mùi nhất.",
    "Gom chén bát bẩn về bồn rửa, để dao sắc riêng.",
    "Chỉ lau vùng sẽ dùng cho bữa sau."
  ],
  steps:[
    ["Bỏ rác, cất đồ ăn thừa","Đồ ăn còn dùng được cho vào hộp có nắp, cất tủ lạnh. Buộc túi rác có thức ăn mang ra ngoài."],
    ["Gom chén bát về bồn rửa","Xếp theo loại: ly, chén, nồi. Ngâm nồi bám dính bằng nước ấm. Dao để riêng, không thả vào chậu nước."],
    ["Lau mặt bếp đã nguội","Lau từ chỗ sạch đến chỗ bẩn, gom vụn về một phía. Bếp còn nóng thì để lần sau."],
    ["Rửa nhanh hoặc xếp gọn","Còn thời gian thì rửa ly và chén trước vì nhanh nhất. Không kịp thì xếp gọn vào bồn."],
    ["Dừng khi hết 10 phút","Bồn rửa và vùng chuẩn bị dùng được là đủ. Lau tủ, cọ bếp để buổi khác."]
  ],
  tips:[
    "Rửa chảo khi còn ấm (không nóng bỏng), vết bám trôi nhanh hơn.",
    "Để khăn lau và nước rửa chén ngay cạnh bồn, không phải đi tìm.",
    "Đổ rác bếp mỗi tối dù túi chưa đầy, tránh kiến và gián."
  ],
  mistakes:[
    "Trộn nước tẩy javel với chất tẩy có axit hoặc amoniac, có thể sinh khí độc.",
    "Thả dao vào chậu nước đục, thò tay vào dễ bị đứt.",
    "Để đồ ăn thừa ở nhiệt độ phòng qua đêm."
  ],
  example:{title:"Thứ tự 10 phút sau bữa tối",text:"1. Cất đồ ăn thừa vào hộp, bỏ tủ lạnh\n2. Buộc túi rác, để ở cửa\n3. Ngâm nồi, xếp chén vào bồn\n4. Lau bếp và thớt\n5. Rửa ly, chén nếu còn giờ"},
  light:"Chỉ bỏ rác và làm trống bồn rửa.",
  done:"Bồn rửa và vùng chuẩn bị dùng được cho bữa sau.",
  caution:"Nếu ngửi thấy mùi gas, thấy khói hoặc dây điện chập, dừng dọn và xử lý an toàn trước. Không trộn các loại chất tẩy, không lau thiết bị còn nóng hoặc đang cắm điện.",
  source:{document:"Bản cập nhật 09",line:151}
}),
guide({
  id:"cnt_health_sick_alone_v1",sourceId:"HEALTH-01",version:1,
  title:"Ốm một mình: tự chăm và biết lúc cần đi khám",category:"Sức khoẻ",duration:"5 phút chuẩn bị",
  target:"health",variant:"health",cta:"Mở Sức khoẻ",
  summary:[
    "Khi ốm một mình, việc chính là nghỉ, uống đủ nước và theo dõi dấu hiệu.",
    "Báo cho một người biết bạn đang ốm để có người hỏi thăm.",
    "Biết trước dấu hiệu phải đi khám ngay hoặc gọi cấp cứu."
  ],
  steps:[
    ["Báo một người tin cậy","Nhắn bạn bè hoặc người thân: bạn ốm, đang ở đâu, hẹn nhắn lại lúc mấy giờ. Đến giờ không thấy tin, họ biết cần hỏi thăm."],
    ["Ghi lại triệu chứng","Ghi giờ bắt đầu sốt, nhiệt độ đo được, triệu chứng và thuốc đã dùng. Bác sĩ sẽ hỏi đúng những điều này."],
    ["Uống nước, ăn nhẹ, nghỉ","Để chai nước cạnh giường, uống từng ngụm thường xuyên. Ăn cháo, súp, trái cây mềm; đặt đồ ăn giao tận nơi nếu cần."],
    ["Dùng thuốc đúng hướng dẫn","Chỉ dùng thuốc quen dùng, theo đúng hướng dẫn trên hộp hoặc của dược sĩ, bác sĩ. Không tự dùng kháng sinh."],
    ["Theo dõi dấu hiệu nguy hiểm","Đọc danh sách ở phần Ví dụ mẫu. Có một dấu hiệu là đi khám hoặc gọi cấp cứu ngay, đừng chờ sáng mai."]
  ],
  tips:[
    "Lưu sẵn địa chỉ phòng và số chủ nhà trong điện thoại, phòng khi cần người đến giúp.",
    "Sốt cao thì gửi chìa dự phòng cho người tin cậy hoặc để họ biết cách vào phòng.",
    "Vào mùa sốt xuất huyết, sốt cao đột ngột thì nên đi xét nghiệm sớm."
  ],
  mistakes:[
    "Thấy hết sốt là coi như khỏi; với sốt xuất huyết, giai đoạn nguy hiểm thường đến khi sốt giảm, khoảng ngày 3–7.",
    "Tự dùng aspirin hoặc ibuprofen khi chưa loại trừ sốt xuất huyết.",
    "Chờ quá lâu vì ngại đi khám một mình."
  ],
  example:{title:"Dấu hiệu không được chờ",text:"Gọi cấp cứu (115 hoặc 113):\n• Khó thở, đau tức ngực\n• Lú lẫn, li bì, co giật, khó đánh thức\n• Méo miệng, yếu hoặc tê nửa người, nói khó\n• Tay chân lạnh ẩm, vã mồ hôi, choáng\n\nĐến cơ sở y tế ngay:\n• Sốt cao quá 3 ngày hoặc ngày càng mệt\n• Nôn nhiều, không uống được, rất ít đi tiểu\n• Đau bụng nhiều, chảy máu cam hoặc chân răng, phân đen\n• Sốt kèm cứng cổ hoặc nổi chấm đỏ dưới da"},
  refs:[
    {title:"Thông tư 42/2026/TT-BYT: tiếp nhận yêu cầu cấp cứu qua 113 từ 1/11/2026",url:"https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/42-byt.signed.pdf"},
    {title:"Vinmec: khuyến cáo khi điều trị sốt xuất huyết tại nhà",url:"https://www.vinmec.com/vi/tin-tuc/thong-tin-suc-khoe/khuyen-cao-khi-dieu-tri-sot-xuat-huyet-tai-nha"}
  ],
  light:"Nhắn một người: “Mình đang ốm, tối nay mình nhắn lại nhé.”",
  done:"Có người biết bạn đang ốm, và bạn biết khi nào phải đi khám.",
  caution:"Nội dung giúp bạn tự chăm sóc, không thay cho khám và chẩn đoán. Liều thuốc theo hướng dẫn trên nhãn hoặc của bác sĩ, dược sĩ. Có dấu hiệu nguy hiểm, gọi 113 hoặc 115.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_work_report_delay_v1",sourceId:"WORK-01",version:2,
  title:"Báo trễ có trách nhiệm",category:"Công việc",duration:"5 phút",
  target:"message",variant:"work",cta:"Soạn tin báo trễ",
  summary:[
    "Báo ngay khi biết sẽ trễ, đừng đợi đến sát hạn.",
    "Nói rõ phần nào chậm, lý do một câu và ảnh hưởng ra sao.",
    "Đưa mốc mới thực tế hoặc đề xuất cách xử lý khác."
  ],
  steps:[
    ["Xác định phần đang chậm","Viết cụ thể chậm cả việc hay một phần. “Số liệu xong, phần nhận xét còn thiếu” rõ hơn “em chưa xong”."],
    ["Ước mốc mới có dư phòng","Tính thời gian còn cần rồi cộng thêm khoảng một phần tư. Hứa sớm rồi trễ lần hai còn tệ hơn."],
    ["Đề xuất phương án","Đưa 1–2 lựa chọn: gửi trước phần đã xong, nhờ thêm người hoặc thu gọn phạm vi. Có lựa chọn thì người nhận quyết nhanh hơn."],
    ["Gửi ngắn gọn, đúng người","Gửi trực tiếp cho người cần biết, qua kênh họ hay đọc. Đọc lại một lần: không đổ lỗi, không giải thích dài."]
  ],
  tips:[
    "Báo càng sớm, người khác càng có thời gian xoay xở.",
    "Xin lỗi một câu là đủ; phần còn lại dành cho giải pháp.",
    "Xong việc thì báo lại ngay để khép lại."
  ],
  mistakes:[
    "Im lặng đến hạn rồi mới báo.",
    "Kể dài lý do cá nhân thay vì nói phương án.",
    "Đưa mốc mới quá lạc quan rồi lại trễ."
  ],
  example:{title:"Tin nhắn gửi trưởng nhóm",text:"Chào anh Minh, em báo sớm: báo cáo tháng sẽ trễ so với hạn 15h hôm nay. Phần số liệu đã xong, phần nhận xét em cần thêm khoảng nửa ngày vì dữ liệu kho về muộn.\nEm đề xuất gửi trước phần số liệu lúc 15h, phần nhận xét trước 10h sáng mai. Anh thấy vậy có ổn không ạ?"},
  light:"Báo một phần đang chậm và xin chốt lại mốc.",
  done:"Có tin nhắn nói rõ tình trạng, mốc mới và bước tiếp theo.",
  caution:"Tránh hứa mốc chưa chắc hoặc đổ lỗi cho người khác. Bạn tự quyết định gửi; app không gửi thay.",
  source:{document:"Bản cập nhật 09",line:263}
}),
guide({
  id:"cnt_work_notes_to_actions_v1",sourceId:"WORK-02",version:2,
  title:"Biến ghi chú họp thành ba hành động",category:"Công việc",duration:"10 phút",
  target:"tasks",variant:"work",cta:"Xem trước các việc",
  summary:[
    "Làm ngay sau buổi họp, khi bạn còn nhớ rõ.",
    "Tách ba loại: quyết định, việc cần làm, thông tin để biết.",
    "Mỗi việc bắt đầu bằng động từ và có tiêu chí “xong”."
  ],
  steps:[
    ["Đánh dấu ba loại dòng","Đọc lại ghi chú, đánh Q cho quyết định, V cho việc, T cho thông tin. Đa số sẽ là T, cứ để đó."],
    ["Lọc việc của chính bạn","Chỉ giữ việc có tên bạn hoặc bạn đã nhận. Việc của người khác thì ghi tên họ, không tự ôm."],
    ["Viết lại bằng động từ","“Ngân sách” thành “Gửi bảng ngân sách quý 1 cho chị Lan”. Động từ cho biết bắt đầu từ đâu."],
    ["Ghi thế nào là xong","Thêm một vế như “đủ 3 phương án” hoặc “được chị Lan xác nhận”. Tiêu chí rõ giúp không làm quá tay."],
    ["Chỉ đặt hạn khi có hạn thật","Hạn có người đang chờ thì ghi vào. Hạn tự đặt cho đẹp thường chỉ thành áp lực."]
  ],
  tips:[
    "Gửi tóm tắt quyết định cho cả nhóm trong ngày để mọi người hiểu giống nhau.",
    "Việc dưới 2 phút thì làm luôn, không cần ghi.",
    "Hơn ba việc thì chọn ba việc quan trọng nhất trước."
  ],
  mistakes:[
    "Chép nguyên ghi chú họp vào danh sách việc.",
    "Viết việc mơ hồ như “xem lại”, “tìm hiểu”.",
    "Nhận thêm việc trong họp mà không hỏi ưu tiên so với việc đang làm."
  ],
  example:{title:"Từ ghi chú đến ba việc",text:"Ghi chú: “Q: chốt ra mắt 20/1. T: khách cũ phản hồi tốt. V: Hà làm banner, mình lo email.”\n\nViệc của mình:\n1. Soạn email ra mắt — xong khi có bản nháp gửi chị Lan, trước thứ Năm\n2. Xin danh sách khách cũ từ Hà — xong khi có tệp\n3. Hẹn 15 phút duyệt email với chị Lan"},
  light:"Chọn một hành động quan trọng nhất.",
  done:"Có tối đa ba hành động rõ ràng, do bạn chọn.",
  caution:"Không biến mọi dòng ghi chú thành việc và không tự giao việc cho người khác. Việc chỉ vào danh sách khi bạn xác nhận.",
  source:{document:"Bản cập nhật 09",line:281}
}),
guide({
  id:"cnt_papers_temporary_residence_v1",sourceId:"DOC-01",version:1,
  title:"Đăng ký tạm trú khi thuê phòng",category:"Giấy tờ",duration:"20 phút",
  target:"documents",variant:"documents",cta:"Mở Giấy tờ",
  summary:[
    "Sống ở chỗ thuê ngoài xã, phường nơi thường trú từ 30 ngày trở lên thì phải đăng ký tạm trú.",
    "Làm được trên ứng dụng VNeID (tài khoản mức 2) hoặc tại Công an cấp xã nơi thuê.",
    "Cần chủ nhà đồng ý và giấy tờ chứng minh chỗ ở, như hợp đồng thuê."
  ],
  steps:[
    ["Kiểm tra bạn có cần đăng ký","Chuyển đến chỗ thuê ở xã, phường khác nơi thường trú và sống từ 30 ngày trở lên thì cần đăng ký. Hỏi chủ nhà xem đã đăng ký giúp chưa."],
    ["Chuẩn bị giấy tờ","Hợp đồng thuê hoặc giấy tờ chứng minh chỗ ở hợp pháp, cùng sự đồng ý của chủ nhà. Giấy tờ đã có trên hệ thống dữ liệu thì không phải nộp lại."],
    ["Nộp hồ sơ trên VNeID","Mở VNeID, chọn Thủ tục hành chính, Đăng ký tạm trú, tạo yêu cầu mới, khai nơi ở và đính kèm giấy tờ theo hướng dẫn. Chưa có VNeID mức 2 thì đến Công an cấp xã."],
    ["Theo dõi kết quả","Hồ sơ đầy đủ được giải quyết trong 3 ngày làm việc. Kết quả báo qua VNeID hoặc tin nhắn; xem lại ở mục thông tin cư trú."],
    ["Ghi hạn và gia hạn đúng lúc","Tạm trú có thời hạn tối đa 2 năm và gia hạn được nhiều lần. Ghi ngày hết hạn, làm gia hạn trước khi hết."]
  ],
  tips:[
    "Hỏi chủ nhà trước khi ký hợp đồng: họ có hỗ trợ đăng ký tạm trú không.",
    "Chụp hợp đồng thuê đủ các trang, rõ nét để đính kèm.",
    "Chuyển sang chỗ ở mới thì đăng ký tạm trú lại tại nơi mới."
  ],
  mistakes:[
    "Nghĩ ở trọ thì không cần đăng ký.",
    "Nộp qua đường link lạ hoặc thuê “dịch vụ làm hộ” trên mạng, lộ thông tin cá nhân.",
    "Dùng mẫu tờ khai cũ; từ 1/7/2026, mẫu CT01 theo Thông tư 116/2026/TT-BCA."
  ],
  example:{title:"Tin nhắn hỏi chủ nhà",text:"Cô ơi, cháu chuẩn bị đăng ký tạm trú cho phòng 302 trên VNeID. Cô giúp cháu xác nhận đồng ý cho cháu đăng ký (ký tờ khai hoặc xác nhận trên VNeID nếu hệ thống yêu cầu), và cho cháu xin ảnh hợp đồng bản cô giữ nếu cần nhé. Cháu cảm ơn cô."},
  refs:[
    {title:"Điều kiện, hồ sơ, thủ tục đăng ký tạm trú theo Luật Cư trú (Thư viện Pháp luật)",url:"https://thuvienphapluat.vn/phap-luat/dieu-kien-dang-ky-tam-tru-ho-so-thu-tuc-dang-ky-tam-tru-596.html"},
    {title:"Hướng dẫn thủ tục đăng ký tạm trú tại Công an cấp xã (Báo Lào Cai)",url:"https://baolaocai.vn/huong-dan-thu-tuc-dang-ky-tam-tru-tai-cong-an-cap-xa-post912742.html"},
    {title:"Thông tư 116/2026/TT-BCA hướng dẫn Luật Cư trú, hiệu lực 1/7/2026 (LuatVietnam)",url:"https://luatvietnam.vn/tu-phap/thong-tu-116-2026-tt-bca-quy-dinh-chi-tiet-va-bien-phap-thi-hanh-luat-cu-tru-440199-d1.html"}
  ],
  light:"Hỏi chủ nhà hôm nay: phòng mình đã đăng ký tạm trú chưa?",
  done:"Bạn đã nộp hồ sơ hoặc biết chính xác cần chuẩn bị gì.",
  caution:"Thủ tục và biểu mẫu có thể thay đổi; làm theo hướng dẫn trên VNeID, Cổng Dịch vụ công hoặc của Công an cấp xã. Không đăng ký tạm trú theo quy định có thể bị xử phạt hành chính. Thông tin cập nhật đến 14/12/2026.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_communication_shared_space_v1",sourceId:"TALK-01",version:2,
  title:"Nhắc bạn cùng phòng dọn khu vực chung",category:"Giao tiếp",duration:"5 phút",
  target:"message",variant:"roommate",cta:"Soạn câu của tôi",
  summary:[
    "Nói một việc cụ thể, không gom cả danh sách lỗi.",
    "Nói ảnh hưởng tới bạn thay vì nhận xét tính cách người kia.",
    "Kết bằng một đề nghị rõ và hỏi ý họ."
  ],
  steps:[
    ["Chọn đúng một chuyện","Chọn chuyện làm bạn khó chịu nhất hoặc lặp lại nhiều nhất, như chén bát để qua đêm. Chuyện khác để lần sau."],
    ["Tả sự việc, không phán xét","“Chén bát để trong bồn từ tối qua” thay vì “Bạn bừa bộn quá”. Sự việc thì khó cãi, phán xét thì dễ cãi."],
    ["Nói ảnh hưởng tới bạn","“Sáng mình không có chỗ rửa đồ để nấu” giúp người kia hiểu vì sao việc này quan trọng."],
    ["Đề nghị rồi hỏi lại","Đưa một đề nghị cụ thể như “rửa trong tối hôm đó”, rồi hỏi “bạn thấy sao?”. Câu hỏi mở đường cho họ góp ý."],
    ["Chọn lúc cả hai bình tĩnh","Tránh nói khi đang bực hoặc khi họ vừa đi làm về. Nói trực tiếp hay nhắn tin đều được, miễn là riêng tư."]
  ],
  tips:[
    "Mở đầu bằng một điều tích cực có thật, như cảm ơn lần trước họ đổ rác giúp.",
    "Nói “mình” thay vì “bạn luôn”, “bạn chẳng bao giờ”.",
    "Họ đồng ý thì cảm ơn và ghi lại điều đã thống nhất."
  ],
  mistakes:[
    "Nhắc trong nhóm chat chung khiến người kia bẽ mặt.",
    "Lôi chuyện cũ từ tháng trước ra cùng lúc.",
    "Nói bóng gió hoặc dán giấy nhắc thay vì nói thẳng."
  ],
  example:{title:"Tin nhắn nhắc nhẹ",text:"Tối nay rảnh nói chuyện chút không? Mấy hôm nay chén bát hay để trong bồn qua đêm, sáng mình không có chỗ rửa đồ để nấu cơm mang đi làm. Mình đề nghị ai ăn xong thì rửa trong tối hôm đó, được không? Nếu bạn bận, mình đổi ca đổ rác để bù cũng được."},
  light:"Chỉ nói một chuyện trong lần này.",
  done:"Có lời nhắc rõ việc, không công kích.",
  caution:"Nếu có đe dọa, bạo lực hoặc bạn thấy không an toàn, ưu tiên rời khỏi tình huống và tìm trợ giúp thay vì tiếp tục đối thoại. Khi nguy hiểm, gọi 113.",
  source:{document:"Bản cập nhật 09",line:431}
}),
guide({
  id:"cnt_safety_scam_calls_v1",sourceId:"SAFE-02",version:1,
  title:"Nhận ra cuộc gọi, tin nhắn lừa đảo",category:"An toàn",duration:"10 phút",
  target:"incident",variant:"incident",cta:"Mở Trung tâm Sự Cố",
  summary:[
    "Kẻ lừa đảo tạo cảm giác gấp, sợ hoặc được lợi để bạn làm theo ngay.",
    "Công an, tòa án không làm việc qua điện thoại hay mạng xã hội để yêu cầu chuyển tiền, cài ứng dụng.",
    "Không ai có quyền hỏi mã OTP hay mật khẩu của bạn, kể cả “nhân viên ngân hàng”."
  ],
  steps:[
    ["Nhận ra dấu hiệu","Gọi bạn là nghi phạm, báo trúng thưởng, nhờ chuyển tiền gấp, gửi link lạ, hỏi OTP, bảo cài ứng dụng ngoài kho chính thức. Một dấu hiệu là đủ để dừng."],
    ["Dừng và ngắt liên lạc","Không tranh luận, không làm theo. Cúp máy, không bấm link, không quét mã QR lạ."],
    ["Tự xác minh bằng kênh khác","Gọi lại số người thân bạn đã lưu, hoặc tổng đài in trên thẻ ngân hàng. Cuộc gọi video trông như người quen cũng có thể là giả."],
    ["Báo cáo số lừa đảo","Gọi 156, hoặc nhắn theo cú pháp LD số_điện_thoại nội_dung gửi 156 hoặc 5656. Báo cáo miễn phí."],
    ["Nếu đã chuyển tiền hay lộ OTP","Gọi ngay tổng đài ngân hàng để khóa tài khoản, thẻ; đổi mật khẩu; giữ tin nhắn, sao kê; đến công an gần nhất trình báo."]
  ],
  tips:[
    "Bật xác thực hai lớp cho Zalo, Facebook và email.",
    "Hẹn với người thân một câu hỏi riêng để xác minh khi có cuộc gọi lạ xin tiền.",
    "Ứng dụng ngân hàng hiện cảnh báo khi chuyển tiền đến tài khoản đáng ngờ thì dừng lại kiểm tra."
  ],
  mistakes:[
    "Đọc OTP cho “nhân viên ngân hàng” để “hủy giao dịch”.",
    "Cài ứng dụng “dịch vụ công”, “VNeID” từ link gửi qua tin nhắn.",
    "Sau khi bị lừa, tin người hứa “lấy lại tiền” nếu chuyển thêm phí: đó là lừa đảo lần hai."
  ],
  example:{title:"Tin nhắn báo cáo số lừa đảo",text:"LD 0912345678 gia danh cong an yeu cau chuyen tien\n\nGửi đến 156 hoặc 5656 (miễn phí).\nHoặc gọi 156 để báo trực tiếp."},
  refs:[
    {title:"Tổng đài 156 tiếp nhận phản ánh cuộc gọi lừa đảo, cuộc gọi rác (Tuổi Trẻ)",url:"https://tuoitre.vn/phan-anh-ve-cuoc-goi-lua-dao-cuoc-goi-rac-cu-goi-156-20221031192001952.htm"},
    {title:"Cú pháp LD gửi 156 hoặc 5656 để báo số lừa đảo (Viettel Store, 1/2026)",url:"https://viettelstore.vn/tin-tuc/bao-cao-so-dien-thoai-lua-dao"},
    {title:"Bộ Công an: điều tra, xác minh không thông qua mạng xã hội (Nhân Dân)",url:"https://nhandan.vn/ocop/canh-giac-truoc-cac-cuoc-goi-gia-danh-cong-an-de-lua-dao-chiem-doat-tien-post732057.html"}
  ],
  light:"Nhớ một câu: không chuyển tiền, không đọc OTP cho người gọi đến.",
  done:"Bạn biết dừng, xác minh và báo cáo khi gặp cuộc gọi đáng ngờ.",
  caution:"Không gửi ảnh căn cước, số tài khoản, OTP cho người lạ. Đã mất tiền thì báo ngân hàng và công an càng sớm càng tốt; cẩn thận với người hứa lấy lại tiền vì đó có thể là lừa đảo lần hai.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_learning_pick_10m_skill_v1",sourceId:"LEARN-01",version:2,
  title:"Chọn một kỹ năng để học 10 phút mỗi ngày",category:"Kỹ năng",duration:"10 phút",
  target:"tasks",variant:"learning",cta:"Chuẩn bị bước học đầu tiên",
  summary:[
    "Chọn kỹ năng gắn với một việc thật bạn muốn làm được.",
    "Học bằng cách làm ra thứ nhỏ, không chỉ xem video.",
    "Gắn 10 phút học vào một thói quen có sẵn."
  ],
  steps:[
    ["Bắt đầu từ một vấn đề thật","“Muốn tự làm bảng chi tiêu” dẫn đến học bảng tính cơ bản. Kỹ năng có mục đích dễ giữ hơn kỹ năng “nên học”."],
    ["Đặt đầu ra cho 7 ngày","Viết một thứ làm được sau một tuần: bảng tính có công thức tổng, đoạn video 30 giây, 20 câu giao tiếp."],
    ["Gắn vào thói quen có sẵn","Học ngay sau một việc bạn luôn làm, như sau bữa tối hay lúc đi xe buýt. Không cần lịch mới."],
    ["Chuẩn bị sẵn bước đầu","Tải sẵn tài liệu, mở sẵn tệp. Bước đầu càng dễ, càng ít lý do để hoãn."],
    ["Ghi lại thứ đã làm","Sau mỗi lần, ghi một dòng “hôm nay làm được gì”. Nhìn sản phẩm có động lực hơn đếm số phút."]
  ],
  tips:[
    "Làm trước, bí đâu tra đó.",
    "Lỡ một ngày thì quay lại hôm sau, không cần học bù.",
    "Sau 7 ngày, tự hỏi có muốn tiếp tục không; đổi kỹ năng không phải là thất bại."
  ],
  mistakes:[
    "Đăng ký cùng lúc ba khóa học.",
    "Dành cả buổi đầu để chọn khóa học, chọn ứng dụng.",
    "Chỉ xem video hướng dẫn mà không tự làm."
  ],
  example:{title:"7 ngày học bảng tính",text:"Mục tiêu: bảng chi tiêu tháng có tổng tự động\nNgày 1: tạo bảng 3 cột: ngày, khoản, số tiền\nNgày 2: hàm SUM\nNgày 3: lọc theo khoản\nNgày 4: tô màu khoản lớn\nNgày 5: biểu đồ cột\nNgày 6: nhập chi tiêu tuần này\nNgày 7: sửa một chỗ chưa ưng"},
  light:"Thử ba buổi trong bảy ngày, đổi lịch khi cần.",
  done:"Biết một bước có thể làm ngay hôm nay.",
  caution:"Không cần học nhiều kỹ năng cùng lúc hay giữ chuỗi ngày hoàn hảo. Nghỉ một hôm không làm mất những gì bạn đã học.",
  source:{document:"Bản cập nhật 09",line:559}
}),
guide({
  id:"cnt_health_first_aid_kit_v1",sourceId:"HEALTH-02",version:1,
  title:"Chuẩn bị hộp thuốc và đồ sơ cứu",category:"Sức khoẻ",duration:"20 phút",
  target:"list",variant:"kit",cta:"Soạn danh sách chuẩn bị",
  summary:[
    "Một hộp nhỏ đủ xử lý vết thương nhẹ, sốt và mệt thông thường.",
    "Ưu tiên đồ sơ cứu; thuốc chỉ chọn loại bạn đã quen dùng hoặc được dược sĩ tư vấn.",
    "Kiểm tra hạn dùng sáu tháng một lần."
  ],
  steps:[
    ["Chọn hộp và chỗ để","Dùng hộp nhựa có nắp, để nơi khô ráo, thoáng mát, dễ lấy. Tránh nhà tắm và gần bếp vì ẩm, nóng."],
    ["Gom đồ sơ cứu cơ bản","Băng cá nhân, gạc vô trùng, băng cuộn, băng dính y tế, nước muối sinh lý, dung dịch sát khuẩn, kéo nhỏ, nhíp, găng tay dùng một lần."],
    ["Thêm dụng cụ theo dõi","Nhiệt kế điện tử và vài gói oresol. Oresol phải pha đúng lượng nước ghi trên gói."],
    ["Chọn thuốc thông dụng có tư vấn","Thuốc hạ sốt, giảm đau loại bạn từng dùng mà không dị ứng. Chưa chắc thì hỏi dược sĩ, và giữ nguyên hộp có tờ hướng dẫn."],
    ["Ghi hạn dùng, hẹn ngày kiểm tra","Dán lên nắp hộp một tờ ghi các món và hạn dùng sớm nhất. Sáu tháng mở ra kiểm tra một lần."]
  ],
  tips:[
    "Thêm một tờ ghi dị ứng thuốc, nhóm máu (nếu biết) và số người cần báo.",
    "Giữ thuốc trong vỉ, hộp gốc để biết tên và hạn dùng.",
    "Đi xa thì mang theo một túi nhỏ cùng loại."
  ],
  mistakes:[
    "Trữ kháng sinh để tự uống khi ốm.",
    "Bóc thuốc khỏi vỉ, bỏ hộp nên không biết hạn và liều.",
    "Đổ cồn hoặc oxy già thẳng vào vết thương; vết xước nhỏ chỉ cần rửa bằng nước sạch hoặc nước muối sinh lý."
  ],
  example:{title:"Hộp sơ cứu cho một người",text:"Băng cá nhân các cỡ\nGạc vô trùng, băng cuộn, băng dính y tế\nNước muối sinh lý 0,9%\nDung dịch sát khuẩn\nKéo nhỏ, nhíp, găng tay dùng một lần\nNhiệt kế điện tử\nOresol (vài gói)\nThuốc hạ sốt quen dùng (giữ hộp gốc)\nThuốc riêng đang dùng theo đơn\nTờ ghi: dị ứng, số người cần báo"},
  light:"Mua một hộp băng cá nhân và một chai nước muối sinh lý.",
  done:"Có một hộp sơ cứu gọn, biết để ở đâu và khi nào kiểm tra lại.",
  caution:"Danh sách để chuẩn bị, không phải đơn thuốc. Dùng thuốc theo hướng dẫn trên nhãn hoặc của bác sĩ, dược sĩ, nhất là khi đang mang thai, có bệnh nền hoặc đang dùng thuốc khác. Vết thương sâu, chảy máu không cầm được hoặc bỏng rộng cần đi cấp cứu.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_money_recurring_review_v1",sourceId:"MONEY-02",version:2,
  title:"Kiểm tra các khoản tự gia hạn",category:"Tiền và mua sắm",duration:"15 phút",
  target:"list",variant:"recurring",cta:"Ghi năm khoản cần kiểm tra",
  summary:[
    "Tìm các khoản trừ tiền định kỳ trong sao kê và mục đăng ký trên điện thoại.",
    "Với mỗi khoản, xem ngày gia hạn, mức phí và bạn còn dùng không.",
    "Quyết định giữ, đổi gói hoặc tự hủy trên kênh chính thức."
  ],
  steps:[
    ["Liệt kê từ sao kê 2–3 tháng","Mở ứng dụng ngân hàng, ví điện tử và mục đăng ký trên App Store hoặc Google Play. Ghi các khoản lặp lại: nhạc, phim, lưu trữ, gói cước."],
    ["Đánh dấu mức độ dùng","Chia ba nhóm: dùng hằng tuần, thỉnh thoảng, gần như không. Nhóm cuối là chỗ tiết kiệm dễ nhất."],
    ["Xem ngày và phí trên kênh chính thức","Tự mở ứng dụng hoặc website của dịch vụ để xem ngày gia hạn. Không bấm link trong tin nhắn hay email lạ."],
    ["Quyết định cho từng khoản","Giữ, chuyển gói rẻ hơn, dùng gói chia sẻ hoặc hủy. Trước khi hủy, tải về dữ liệu bạn cần giữ."],
    ["Đặt nhắc trước ngày gia hạn","Khoản còn phân vân thì đặt lịch nhắc trước ngày gia hạn 2–3 ngày để quyết định lại."]
  ],
  tips:[
    "Hủy gia hạn thường vẫn dùng được đến hết kỳ đã trả.",
    "Gói năm rẻ hơn tính theo tháng, nhưng chỉ đáng khi bạn chắc sẽ dùng cả năm.",
    "Gom các dịch vụ về một thẻ để dễ theo dõi."
  ],
  mistakes:[
    "Đăng ký dùng thử miễn phí rồi quên hủy trước ngày tính phí.",
    "Hủy trên trang giả mạo gửi qua tin nhắn.",
    "Xóa ứng dụng mà không hủy đăng ký nên vẫn bị trừ tiền."
  ],
  example:{title:"Năm khoản cần kiểm tra",text:"Nghe nhạc — 15/1 — giữ (dùng hằng ngày)\nXem phim — 22/1 — chuyển gói chia sẻ\nLưu trữ ảnh — 3/2 — giữ\nỨng dụng tập luyện — 10/2 — tự hủy (không dùng)\nGói cước data — ngày 28 hằng tháng — xem gói thấp hơn"},
  light:"Chỉ kiểm tra một khoản lớn nhất hôm nay.",
  done:"Biết khoản nào giữ, khoản nào cần tự kiểm tra lại hoặc hủy.",
  caution:"Không nhập mật khẩu, OTP hoặc số thẻ vào trang lạ. App không truy cập dịch vụ của bạn và không tự hủy đăng ký; dấu tích chỉ ghi nhận bạn đã kiểm tra.",
  source:{document:"Bản cập nhật 09",line:97}
}),
guide({
  id:"cnt_papers_keep_documents_v1",sourceId:"DOC-02",version:1,
  title:"Cất giữ và sao lưu giấy tờ quan trọng",category:"Giấy tờ",duration:"30 phút",
  target:"documents",variant:"documents",cta:"Mở Giấy tờ",
  summary:[
    "Gom bản gốc vào một túi chống nước, cất ở chỗ cố định trong tủ.",
    "Tích hợp giấy tờ lên VNeID và giữ bản chụp ở nơi lưu trữ có khóa.",
    "Mỗi lần gửi bản chụp cho ai, ghi rõ mục đích sử dụng lên ảnh."
  ],
  steps:[
    ["Liệt kê giấy tờ bạn có","Căn cước, hộ chiếu, bằng lái, thẻ bảo hiểm y tế, bằng cấp, hợp đồng thuê nhà, hợp đồng lao động, sổ tiết kiệm."],
    ["Gom bản gốc vào một túi","Dùng túi hoặc cặp chống nước, cất trong tủ có khóa. Chỉ mang theo người những gì dùng hằng ngày."],
    ["Tích hợp lên VNeID","Với tài khoản VNeID mức 2, tích hợp bằng lái, thẻ bảo hiểm y tế và các giấy tờ hệ thống hỗ trợ để dùng bản điện tử."],
    ["Lưu bản chụp an toàn","Chụp hai mặt, rõ nét. Lưu vào thư mục có mật khẩu hoặc dịch vụ lưu trữ có xác thực hai lớp, không để lẫn trong album ảnh."],
    ["Ghi ngày hết hạn","Hộ chiếu, hợp đồng thuê, thẻ bảo hiểm và một số hạng bằng lái có thời hạn. Ghi lại và đặt nhắc trước vài tháng."]
  ],
  tips:[
    "Cho một người tin cậy biết bạn cất giấy tờ ở đâu.",
    "Giữ riêng một danh sách số giấy tờ (không kèm ảnh) để báo mất nhanh hơn.",
    "Khi giấy tờ đã có trên VNeID, nhiều thủ tục không cần nộp lại bản giấy."
  ],
  mistakes:[
    "Gửi ảnh hai mặt căn cước cho người lạ hoặc vào nhóm chat.",
    "Cất toàn bộ bản gốc trong ví mang theo hằng ngày.",
    "Để ảnh giấy tờ trong album tự đồng bộ hoặc trên máy không cài khóa màn hình."
  ],
  example:{title:"Ghi chú lên bản chụp giấy tờ",text:"“Bản chụp chỉ dùng để làm hợp đồng thuê phòng 302, ngày 14/12/2026”\n\nViết ngang qua ảnh, tránh che số giấy tờ và ảnh chân dung nếu bên nhận cần đối chiếu."},
  refs:[
    {title:"Công an khuyến cáo không gửi ảnh căn cước, thông tin tài khoản cho người lạ (CafeF, 7/2026)",url:"https://cafef.vn/cong-an-thong-bao-hinh-anh-khong-nen-gui-qua-zalo-messenger-sms-188260730224632301.chn"}
  ],
  light:"Gom các bản gốc không dùng hằng ngày vào một túi, cất vào tủ.",
  done:"Bản gốc ở một chỗ, có bản điện tử và biết giấy tờ nào sắp hết hạn.",
  caution:"Không gửi ảnh giấy tờ, số tài khoản hay mã OTP cho người lạ qua điện thoại, tin nhắn, mạng xã hội. Chỉ tải VNeID từ App Store hoặc Google Play.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_rent_shared_chores_agreement_v1",sourceId:"RENT-02",version:2,
  title:"Chốt cách chia việc ở ghép",category:HOME_APP_NAME,duration:"15 phút",
  target:"tasks",variant:"chores",cta:"Chọn việc muốn theo dõi",
  summary:[
    "Chia theo khu vực và tần suất, không so ai sạch hơn ai.",
    "Mỗi việc ghi người làm và thế nào là “đủ sạch”.",
    "Thử một tuần rồi cùng ngồi lại chỉnh."
  ],
  steps:[
    ["Liệt kê việc chung","Thường gồm đổ rác, rửa chén chung, lau bếp, nhà vệ sinh, quét lau sàn, mua đồ dùng chung. Hỏi mọi người còn thiếu gì."],
    ["Chọn cách chia","Luân phiên theo tuần thì công bằng; phụ trách cố định thì hợp người thích một việc. Có thể kết hợp: rác luân phiên, nhà vệ sinh cố định."],
    ["Thống nhất “đủ sạch”","Viết tiêu chí ngắn: “bồn rửa trống trước khi ngủ”, “đổ rác khi đầy hoặc 2 ngày một lần”. Tiêu chí rõ thì bớt tranh cãi."],
    ["Ghi bảng ở chỗ ai cũng thấy","Dán ở tủ lạnh hoặc ghim trong nhóm chat. Ghi cả cách đổi ca khi ai đó bận."],
    ["Hẹn ngày xem lại","Sau một tuần, mỗi người nói một điều ổn và một điều muốn chỉnh. Sửa bảng, không truy lỗi."]
  ],
  tips:[
    "Việc ít ai thích như nhà vệ sinh nên luân phiên, hoặc đổi lấy việc nhẹ hơn nhưng nhiều lần hơn.",
    "Một quỹ chung nhỏ cho nước rửa chén, giấy vệ sinh giúp tránh chuyện “lần này ai mua”.",
    "Bảng ghi theo tên việc, không ghi tên người làm sai."
  ],
  mistakes:[
    "Chỉ thống nhất miệng, một tuần sau mỗi người nhớ một kiểu.",
    "Đặt tiêu chuẩn theo người kỹ tính nhất nhà.",
    "Không có cách đổi ca khi ai đó đi vắng."
  ],
  example:{title:"Bảng chia việc cho 3 người",text:"Đổ rác (khi đầy hoặc 2 ngày/lần): luân phiên An → Bình → Chi theo tuần\nBếp: ai nấu người đó lau\nNhà vệ sinh (cọ thứ Bảy): luân phiên theo tuần\nĐồ dùng chung: quỹ 50.000 đ/người/tháng, Bình giữ\nXem lại: tối Chủ nhật tuần sau"},
  light:"Chỉ chốt rác và bếp cho tuần đầu.",
  done:"Có bản chia việc để mọi người cùng xem và sửa.",
  caution:"Đây là bản nháp riêng, chưa gửi cho người ở cùng. App không giao việc cho người khác và không chấm điểm ai. Nếu cuộc trao đổi không an toàn, dừng lại và tìm người hỗ trợ phù hợp.",
  source:{document:"Bản cập nhật 09",line:241}
}),
guide({
  id:"cnt_mind_ask_one_support_v1",sourceId:"MIND-02",version:2,
  title:"Nhờ một người giúp một việc cụ thể",category:"Giao tiếp",duration:"5 phút",
  target:"message",variant:"support",cta:"Soạn lời nhờ",
  summary:[
    "Chọn người bạn thấy an toàn và có khả năng giúp việc đó.",
    "Nhờ một việc cụ thể, có thời gian rõ ràng.",
    "Cho người kia quyền từ chối; bạn vẫn có thể hỏi người khác."
  ],
  steps:[
    ["Gọi tên việc cần giúp","“Đưa mình đi khám sáng thứ Bảy” dễ nhận lời hơn “dạo này mình mệt quá”. Việc càng cụ thể, người kia càng biết mình giúp được không."],
    ["Chọn người phù hợp","Nghĩ xem ai ở gần, ai rảnh lúc đó, ai từng giúp việc tương tự. Không nhất thiết phải là người thân nhất."],
    ["Nói rõ thời gian và mức độ","Ghi khi nào, mất bao lâu, như “khoảng 2 tiếng, sáng thứ Bảy”. Người được nhờ sẽ yên tâm hơn."],
    ["Mở lối từ chối","Thêm một câu như “không tiện thì cứ nói, mình hỏi người khác”. Nhờ vậy cả hai đều thoải mái."],
    ["Cảm ơn và báo lại","Dù họ nhận lời hay không, cảm ơn họ đã đọc. Được giúp xong thì kể lại kết quả để giữ mối quan hệ ấm."]
  ],
  tips:[
    "Nhờ sớm, đừng đợi sát giờ.",
    "Nếu ngại, bắt đầu từ việc nhỏ như nhờ mua giúp hộp sữa.",
    "Sẵn lòng giúp lại khi họ cần, nhưng không cần “trả” ngay."
  ],
  mistakes:[
    "Kể dài hoàn cảnh mà không nói rõ cần giúp gì.",
    "Hiểu lời từ chối là họ không quý mình.",
    "Nhờ nhiều việc trong cùng một tin nhắn."
  ],
  example:{title:"Lời nhờ ngắn",text:"Chào Linh, sáng thứ Bảy này khoảng 8h, bạn có thể chở mình đi khám ở bệnh viện gần nhà không? Đi về chắc tầm 2 tiếng. Nếu bạn bận thì cứ nói thật nhé, mình hỏi người khác được. Cảm ơn bạn nhiều!"},
  light:"Chỉ viết: “Bạn có thể giúp mình một việc cụ thể hôm nay không?”",
  done:"Có một lời nhờ ngắn, rõ việc, rõ thời gian.",
  caution:"Không dùng lời nhờ để tiếp tục liên lạc với người khiến bạn sợ hoặc kiểm soát bạn. App không tự gửi tin nhắn và không phải công cụ hỗ trợ khẩn cấp; khi nguy hiểm, gọi 113.",
  source:{document:"Bản cập nhật 09",line:408}
}),
guide({
  id:"cnt_safety_emergency_numbers_v1",sourceId:"SAFE-03",version:1,
  title:"Gọi số khẩn cấp: gọi số nào, nói gì",category:"An toàn",duration:"5 phút",
  target:"incident",variant:"incident",cta:"Mở Trung tâm Sự Cố",
  summary:[
    "113 công an, 114 cháy và cứu nạn, 115 cấp cứu y tế, 112 tìm kiếm cứu nạn khi thiên tai, sự cố.",
    "Từ 1/11/2026, gọi 113 cũng được chuyển đến nhân viên y tế điều phối cấp cứu; 114, 115 vẫn gọi được.",
    "Gọi miễn phí. Nói địa chỉ trước tiên."
  ],
  steps:[
    ["Lưu số và liên hệ khẩn cấp","Lưu 113, 114, 115 trong danh bạ. Cài liên hệ khẩn cấp trên điện thoại để người khác gọi được cả khi màn hình đang khóa."],
    ["Biết số nào cho việc gì","Trộm cướp, đánh nhau, bị đe dọa: 113. Cháy, mắc kẹt, đuối nước: 114. Ốm nặng, tai nạn: 115 hoặc 113. Thiên tai, mất tích: 112."],
    ["Lưu sẵn địa chỉ chính xác","Ghi số nhà, ngõ, tên khu trọ và một mốc dễ tìm như cửa hàng gần đó. Để trong ghi chú, lúc hoảng chỉ cần đọc."],
    ["Khi gọi: địa chỉ trước","Nói địa chỉ, chuyện gì xảy ra, bao nhiêu người cần giúp, tình trạng hiện tại. Trả lời câu hỏi của tổng đài viên, đừng cúp máy trước."],
    ["Trong lúc chờ","Để điện thoại gần mình để tổng đài gọi lại được. Nhờ một người ra đầu ngõ đón, mở cổng, bật đèn."]
  ],
  tips:[
    "Ghi thêm số chủ nhà và một hàng xóm vào danh bạ.",
    "Chỉ cho bạn cùng phòng cách gọi liên hệ khẩn cấp từ màn hình khóa của bạn.",
    "Học sơ cứu cơ bản ở một lớp có người hướng dẫn, nhiều tình huống cần làm ngay trước khi xe đến."
  ],
  mistakes:[
    "Hoảng nên kể chuyện trước mà quên nói địa chỉ.",
    "Cúp máy ngay sau khi nói xong.",
    "Gọi thử, gọi đùa vào số khẩn cấp: chiếm đường dây của người cần và có thể bị xử phạt."
  ],
  example:{title:"Mẫu nói khi gọi",text:"“Địa chỉ: phòng 302, nhà số 15, ngõ 42 đường Hoa Sữa, gần tiệm thuốc Minh Châu.\nChuyện xảy ra: bạn cùng phòng ngất, gọi không tỉnh, vẫn thở.\nSố người cần giúp: 1.\nSố điện thoại của tôi: 09xx xxx xxx.”"},
  refs:[
    {title:"Thông tư 42/2026/TT-BYT về tiếp nhận thông tin cấp cứu ngoại viện qua 113",url:"https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/42-byt.signed.pdf"},
    {title:"TP.HCM tích hợp 113, 114, 115 thành Tổng đài 113 (Đại biểu Nhân dân, 3/11/2026)",url:"https://daibieunhandan.vn/tp-ho-chi-minh-tich-hop-tong-dai-khan-cap-113-114-115-thanh-tong-dai-113-10441635.html"},
    {title:"Số 112 và cước gọi các số khẩn cấp (Thư viện Pháp luật, 5/2026)",url:"https://thuvienphapluat.vn/phap-luat/112-la-so-dien-thoai-gi-so-dien-thoai-112-goi-cho-ai-goi-cho-so-112-co-mat-phi-khong-theo-nghi-dinh-225537-268000.html"}
  ],
  light:"Lưu 113, 114, 115 vào danh bạ ngay bây giờ.",
  done:"Bạn biết gọi số nào, nói gì và đã lưu sẵn địa chỉ.",
  caution:"Khi có nguy hiểm, gọi ngay, không cần đọc hết hướng dẫn. Các số khẩn cấp đang được tích hợp dần về 113; thông tin cập nhật đến 14/12/2026.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_communication_decline_lending_v1",sourceId:"TALK-02",version:2,
  title:"Từ chối cho mượn tiền hoặc đồ",category:"Giao tiếp",duration:"3 phút",
  target:"message",variant:"decline",cta:"Soạn câu từ chối",
  summary:[
    "Câu từ chối ngắn, rõ, không cần lý do dài.",
    "Không cần nói số dư hay chuyện tài chính riêng.",
    "Bị hỏi lại, bạn có thể nhắc lại đúng câu cũ."
  ],
  steps:[
    ["Quyết định trước khi trả lời","Tự hỏi: nếu không lấy lại được, mình có ổn không? Câu trả lời là không thì từ chối."],
    ["Chọn câu ngắn","Mềm: “Lần này mình không giúp được khoản này.” Dứt khoát: “Mình không cho mượn tiền.” Một câu là đủ."],
    ["Bỏ lời hứa mơ hồ","Tránh “để mình xem”, “tháng sau nhé” nếu bạn không định cho mượn. Hứa mơ hồ khiến người kia chờ và hỏi lại."],
    ["Gợi ý hướng khác nếu muốn","Có thể gợi ý hỏi gia đình, quỹ hỗ trợ của trường hoặc công ty. Không bắt buộc."],
    ["Giữ câu trả lời khi bị nài","Nhắc lại câu cũ, giọng bình tĩnh. Bạn không cần thuyết phục người kia đồng ý với lý do của mình."]
  ],
  tips:[
    "Trả lời sớm để người kia kịp tìm nguồn khác.",
    "Một quy tắc chung như “mình không cho mượn tiền” giúp dễ nói mà không nhắm vào ai.",
    "Nếu vẫn muốn giúp, tặng một khoản nhỏ không cần trả thay vì cho mượn khoản lớn."
  ],
  mistakes:[
    "Bịa lý do phức tạp rồi bị lộ.",
    "Chuyển một nửa số tiền cho đỡ ngại, rồi khó đòi.",
    "Gửi ảnh số dư để chứng minh mình không có tiền."
  ],
  example:{title:"Ba cách nói",text:"Mềm: “Mình hiểu bạn đang kẹt, nhưng lần này mình không cho mượn được. Mong bạn sớm xoay xở được nhé.”\nDứt khoát: “Mình không cho mượn tiền, kể cả với bạn thân.”\nVới đồ: “Máy ảnh này mình không cho mượn, mình cần giữ nó cẩn thận.”"},
  light:"“Mình không cho mượn khoản hoặc món đồ này được.”",
  done:"Có câu từ chối đúng với quyết định của bạn.",
  caution:"Nếu bị đe dọa hay ép buộc, ưu tiên rời khỏi tình huống và tìm hỗ trợ. Không đưa OTP, mật khẩu hay thông tin tài khoản để giải thích. Tài khoản người quen nhắn mượn tiền với giọng lạ thì gọi điện xác minh, vì tài khoản có thể đã bị chiếm.",
  source:{document:"Bản cập nhật 09",line:446}
}),
guide({
  id:"cnt_mobility_solo_trip_check_v1",sourceId:"MOVE-02",version:2,
  title:"Chuẩn bị chuyến đi một mình",category:"An toàn",duration:"15 phút",
  target:"pack",variant:"solo",cta:"Mở Soạn đồ nhanh",
  summary:[
    "Biết đường đi, đường về và giờ chuyến cuối trước khi đi.",
    "Pin đầy, có sạc dự phòng và bản đồ dùng được khi mất mạng.",
    "Một người tin cậy biết bạn đi đâu và khi nào về."
  ],
  steps:[
    ["Lưu điểm đến và đường về","Lưu địa chỉ chỗ ở, điểm hẹn trong ứng dụng bản đồ. Kiểm tra giờ chuyến xe cuối để không bị kẹt."],
    ["Tải bản đồ ngoại tuyến","Nhiều ứng dụng bản đồ cho tải trước một khu vực. Rất có ích ở nơi sóng yếu hoặc khi hết data."],
    ["Chuẩn bị pin và liên lạc","Sạc đầy điện thoại và sạc dự phòng. Ghi một hai số quan trọng ra giấy, phòng khi máy hết pin."],
    ["Chia sẻ kế hoạch với người tin cậy","Gửi lịch trình, nơi ở và giờ dự kiến về. Hẹn giờ nhắn “đã đến” để họ biết khi nào cần hỏi thăm."],
    ["Có phương án dự phòng","Biết một cách về khác nếu lỡ chuyến: xe công nghệ, taxi, chỗ nghỉ gần đó. Để riêng một ít tiền mặt ngoài ví."]
  ],
  tips:[
    "Kích hoạt VNeID mức 2: căn cước điện tử dùng được ở nhiều nơi khi lỡ quên thẻ.",
    "Đến nơi lạ lúc trời còn sáng nếu được.",
    "Đi xe công nghệ thì đối chiếu biển số, tên tài xế trước khi lên."
  ],
  mistakes:[
    "Đăng vị trí và lịch trình công khai theo thời gian thực.",
    "Để tiền, thẻ, giấy tờ chung một chỗ.",
    "Tin vào sóng điện thoại ở nơi chưa từng đến."
  ],
  example:{title:"Tin nhắn chia sẻ kế hoạch",text:"Mình đi Đà Lạt từ 20 đến 22/12, xe khách 21h tối 20.\nỞ: homestay gần chợ, mình gửi định vị khi đến.\nVề: xe 13h ngày 22, khoảng 21h tới nhà.\nMỗi tối mình nhắn một tin. Đến 22h chưa thấy tin thì gọi mình nhé."},
  light:"Chỉ kiểm tra đường về, pin và một liên hệ tin cậy.",
  done:"Có cách đi, cách về và một phương án dự phòng.",
  caution:"Không đăng công khai vị trí hoặc thời gian vắng nhà. Gặp nguy hiểm, gọi 113 (công an) hoặc 115 (cấp cứu). App không theo dõi vị trí và không liên lạc thay bạn.",
  source:{document:"Bản cập nhật 09",line:537}
}),
guide({
  id:"cnt_papers_lost_wallet_phone_v1",sourceId:"DOC-03",version:1,
  title:"Mất ví hoặc điện thoại: việc cần làm trong giờ đầu",category:"Giấy tờ",duration:"30 phút",
  target:"incident",variant:"incident",cta:"Mở Trung tâm Sự Cố",
  summary:[
    "Khóa tiền trước: thẻ ngân hàng, ví điện tử, ứng dụng ngân hàng trên máy bị mất.",
    "Khóa SIM và điện thoại từ xa để người khác không nhận được OTP.",
    "Sau đó mới làm lại giấy tờ; căn cước cấp lại được trên VNeID."
  ],
  steps:[
    ["Khóa thẻ và tài khoản","Gọi tổng đài ngân hàng (số in sau thẻ hoặc trên website chính thức) hoặc khóa thẻ trong ứng dụng trên máy khác. Làm với từng ngân hàng và ví điện tử."],
    ["Khóa SIM","Gọi tổng đài nhà mạng từ máy khác để tạm khóa SIM, tránh kẻ gian nhận OTP. Sau đó ra cửa hàng nhà mạng làm lại SIM."],
    ["Khóa hoặc xóa điện thoại từ xa","Dùng Tìm iPhone (iCloud) hoặc Tìm thiết bị (Google) để định vị, khóa máy, hiện số liên lạc; không lấy lại được thì xóa dữ liệu."],
    ["Đổi mật khẩu quan trọng","Email, Zalo, Facebook, ứng dụng ngân hàng. Báo bạn bè cảnh giác với tin nhắn mượn tiền từ tài khoản của bạn."],
    ["Trình báo và làm lại giấy tờ","Bị trộm, cướp thì trình báo công an. Căn cước làm lại trên VNeID hoặc Cổng Dịch vụ công, rồi đến cơ quan công an theo lịch hẹn để chụp ảnh, lấy vân tay."]
  ],
  tips:[
    "Lưu số tổng đài ngân hàng, nhà mạng ở một chỗ ngoài điện thoại, hoặc nhờ người thân giữ.",
    "Bật sẵn tính năng Tìm thiết bị và khóa màn hình bằng mật mã.",
    "Vài ngày sau, xem sao kê để phát hiện giao dịch lạ."
  ],
  mistakes:[
    "Đi tìm ví mấy tiếng rồi mới khóa thẻ.",
    "Bấm link trong tin “đã tìm thấy điện thoại của bạn”, thường là bẫy lấy tài khoản iCloud hoặc Google.",
    "Đăng ảnh giấy tờ bị mất lên mạng xã hội để tìm, lộ thêm thông tin."
  ],
  example:{title:"Thứ tự gọi trong 30 phút đầu",text:"1. Tổng đài ngân hàng: khóa thẻ ghi nợ, thẻ tín dụng\n2. Ví điện tử: khóa tài khoản trong ứng dụng trên máy khác\n3. Nhà mạng: tạm khóa SIM\n4. iCloud hoặc Google: khóa máy, hiện số liên lạc\n5. Đổi mật khẩu email, Zalo\n6. Báo bạn bè: tài khoản có thể bị dùng để mượn tiền"},
  refs:[
    {title:"Từ 15/3/2026, cấp lại thẻ căn cước trực tuyến qua VNeID (Báo Văn hóa)",url:"https://baovanhoa.vn/doi-song/3-truong-hop-duoc-cap-lai-cccd-truc-tuyen-nguoi-dan-can-biet-212710.html"},
    {title:"Hướng dẫn làm lại thẻ căn cước trên ứng dụng VNeID (LSVN)",url:"https://lsvn.vn/huong-dan-lam-lai-the-can-cuoc-0-dong-tren-ung-dung-vneid-a181447.html"}
  ],
  light:"Lưu số tổng đài ngân hàng và nhà mạng vào một chỗ ngoài điện thoại.",
  done:"Thẻ, SIM, điện thoại đã khóa; bạn biết bước làm lại giấy tờ.",
  caution:"Chỉ dùng số tổng đài in trên thẻ hoặc trên website chính thức; không gọi số lạ tự xưng là ngân hàng. Bị cướp hoặc đe dọa, gọi 113. Thủ tục cấp lại có thể thay đổi; làm theo hướng dẫn trên VNeID.",
  source:NEW_SOURCE
}),
guide({
  id:"cnt_learning_micro_project_7d_v1",sourceId:"LEARN-02",version:2,
  title:"Làm một dự án nhỏ trong bảy ngày",category:"Kỹ năng",duration:"15 phút lập kế hoạch",
  target:"tasks",variant:"project",cta:"Xem trước các bước vào Việc",
  summary:[
    "Chọn một sản phẩm nhỏ có thể xem lại: bài viết, món ăn, video ngắn.",
    "Mỗi ngày làm một phần nhìn thấy được, khoảng 10–20 phút.",
    "Ngày cuối sửa vừa đủ rồi lưu lại, không cần hoàn hảo."
  ],
  steps:[
    ["Chọn đầu ra thật nhỏ","“Một trang giới thiệu bản thân” tốt hơn “một website”. Làm 7 ngày chưa xong thì thu nhỏ tiếp."],
    ["Chia thành 7 chặng","Ngày 1 chuẩn bị, ngày 2–5 làm từng phần, ngày 6 ghép lại, ngày 7 sửa và lưu. Mỗi chặng ghi một câu."],
    ["Làm bản thô trước","Bản đầu được phép xấu. Có bản thô mới có cái để sửa."],
    ["Đổi nhịp khi cần","Lỡ một ngày thì dồn chặng hoặc bỏ bớt phần phụ. Kế hoạch phục vụ bạn, không phải ngược lại."],
    ["Ngày cuối: sửa một điểm rồi lưu","Chọn điểm cần sửa nhất, sửa xong thì dừng. Lưu bản cuối kèm vài dòng: học được gì, lần sau làm khác gì."]
  ],
  tips:[
    "Chọn dự án dùng đúng kỹ năng bạn đang học để luyện có mục đích.",
    "Cho một người xem bản thô để nhận góp ý sớm.",
    "Chụp lại mỗi ngày; cuối tuần sẽ thấy tiến bộ rõ."
  ],
  mistakes:[
    "Chọn dự án quá lớn rồi bỏ dở ở ngày thứ ba.",
    "Sửa mãi phần đầu, không bao giờ tới phần cuối.",
    "Đợi đủ cảm hứng mới bắt đầu."
  ],
  example:{title:"7 chặng làm video 30 giây về góc phòng",text:"Ngày 1: viết 3 câu muốn nói\nNgày 2: quay 6 cảnh ngắn\nNgày 3: chọn nhạc được phép dùng\nNgày 4: ghép bản thô\nNgày 5: thêm chữ\nNgày 6: cắt còn 30 giây\nNgày 7: chỉnh âm lượng, lưu bản cuối"},
  light:"Rút còn ba chặng: chọn đầu ra, làm bản thô, sửa một điểm.",
  done:"Có một sản phẩm nhỏ để xem lại, không cần đăng công khai.",
  caution:"Đây là kế hoạch gợi ý, không có chuỗi ngày bắt buộc. App không tự đặt ngày, gửi lời nhắc hay chia sẻ sản phẩm. Chuyển sang Việc tạo bản sao do bạn xác nhận.",
  source:{document:"Bản cập nhật 09",line:578}
}),
guide({
  id:"cnt_daily_quick_note_v1",sourceId:"A12",version:2,
  title:"Cất ý này xuống trước đã",category:"Kỹ năng",duration:"5 phút",
  target:"notes",variant:"notes",cta:"Ghi nhanh",
  summary:[
    "Khi đầu óc rối, viết ra giúp nhẹ đầu hơn là cố nhớ.",
    "Viết nhanh, không cần câu cú hay thứ tự.",
    "Chỉ ý cần làm mới thành việc; còn lại cứ để đó."
  ],
  steps:[
    ["Viết hết ra trong 3 phút","Viết mọi thứ đang lởn vởn: việc cần làm, điều lo, ý tưởng, thứ cần mua. Mỗi ý một dòng, viết tắt cũng được."],
    ["Đánh dấu loại ý","Thêm chữ đầu dòng: V (việc), M (mua), Ý (ý tưởng), L (lo). Không cần sắp xếp lại."],
    ["Làm ngay một việc nhỏ","Tìm việc dưới 5 phút, như nhắn xác nhận một cuộc hẹn. Làm xong sẽ thấy nhẹ hẳn."],
    ["Chuyển việc thật sang danh sách","Chỉ việc có ngày hoặc có người đang chờ mới chuyển sang Việc. Ý tưởng cứ để trong ghi chú."],
    ["Với điều lo: ghi một bước kế","Viết cạnh nỗi lo một hành động nhỏ, như “hỏi chủ nhà về tiền điện”. Chưa có bước nào thì ghi “xem lại thứ Sáu”."]
  ],
  tips:[
    "Làm vào buổi tối trước khi ngủ, đầu óc dễ nghỉ hơn.",
    "Dùng một chỗ ghi duy nhất để không phải tìm nhiều nơi.",
    "Mỗi tuần xem lại một lần và xóa ý không còn cần."
  ],
  mistakes:[
    "Cố sắp xếp cho đẹp ngay khi đang viết.",
    "Biến mọi ý thành việc phải làm.",
    "Ghi rải rác ở nhiều ứng dụng rồi quên chỗ."
  ],
  example:{title:"Một lần xả đầu buổi tối",text:"V – nộp tiền điện trước ngày 20\nM – nước rửa chén, pin AA\nÝ – học nấu canh chua\nL – sợ trễ hạn báo cáo → bước kế: sáng mai hỏi anh Minh mốc cụ thể\nV – nhắn Linh xác nhận thứ Bảy (làm ngay)"},
  light:"Viết một từ khóa rồi đóng lại.",
  done:"Các ý đã nằm ở một chỗ để tìm lại, đầu óc nhẹ hơn.",
  caution:"Ghi chú này không tự tạo lời nhắc. Nếu lo lắng kéo dài và ảnh hưởng giấc ngủ hay sinh hoạt, hãy nói chuyện với người tin cậy hoặc chuyên gia.",
  source:{document:"doi-song-2026-09-28.md",line:25}
}),
guide({
  id:"cnt_daily_shopping_v1",sourceId:"A26",version:2,
  title:"Món nào cần trước?",category:"Tiền và mua sắm",duration:"5 phút",
  target:"shopping",variant:"all",cta:"Mở danh sách mua",
  summary:[
    "Danh sách mua không phải danh sách phải mua hết.",
    "Chia món thành Cần ngay, Nên có và Để sau.",
    "Biết tổng nhóm Cần ngay trước khi ra cửa hàng."
  ],
  steps:[
    ["Ghi hết món đang nghĩ tới","Gồm cả món muốn mua lẫn món đang hết. Chưa cần biết giá."],
    ["Chia ba mức","Cần ngay: hết là ảnh hưởng sinh hoạt, như gạo, thuốc đang dùng. Nên có: làm cuộc sống tiện hơn. Để sau: muốn nhưng chờ được."],
    ["Điền giá món đã biết","Xem giá trên ứng dụng bán hàng hoặc lần mua trước. Món chưa biết giá cứ để trống; tổng sẽ ghi rõ còn thiếu."],
    ["So với tiền đang có","Tổng Cần ngay vượt ngân sách thì tìm món thay bằng loại rẻ hơn hoặc mua lượng nhỏ hơn."],
    ["Chốt đợt mua này","Mua nhóm Cần ngay trước. Món Để sau giữ lại, một tuần sau xem lại; nhiều món sẽ không còn muốn nữa."]
  ],
  tips:[
    "Với món giá trị lớn mà không cần ngay, chờ thêm 24 giờ rồi mới quyết.",
    "Xem nhà có món tương tự chưa trước khi mua.",
    "Gộp đơn để được miễn phí giao hàng, nhưng đừng thêm món không cần chỉ để đủ mức."
  ],
  mistakes:[
    "Mua món Để sau chỉ vì đang giảm giá.",
    "Không ghi giá nên vượt ngân sách lúc thanh toán.",
    "Xếp mọi thứ vào Cần ngay."
  ],
  example:{title:"Danh sách đã chia mức",text:"Cần ngay: gạo 5 kg, nước giặt, thuốc dị ứng đang dùng\nNên có: hộp đựng thực phẩm, móc treo đồ\nĐể sau: tai nghe mới, đèn bàn\nTổng Cần ngay: đã biết giá 1 món, còn 2 món chưa có giá"},
  light:"Chọn một món cần nhất hôm nay.",
  done:"Biết mình mua gì trước và tổng nào còn thiếu giá.",
  caution:"Mức Cần ngay, Nên có, Để sau do bạn chọn theo hoàn cảnh; app không quyết định thay bạn.",
  source:{document:"doi-song-2026-09-28.md",line:53}
}),
guide({
  id:"cnt_daily_income_plan_v1",sourceId:"M02",version:2,
  title:"Lương về, chia cho dễ thở",category:"Tiền và mua sắm",duration:"15 phút",
  target:"money",variant:"budget",cta:"Lập phương án tiền",
  summary:[
    "Bắt đầu từ số tiền thực nhận, không tính khoản chưa về.",
    "Để riêng các khoản bắt buộc trước: nhà, điện nước, nợ đến hạn.",
    "Phần còn lại chia theo ưu tiên của bạn, có một khoản dự phòng."
  ],
  steps:[
    ["Ghi tiền thực có và ngày lương sau","Ghi số tiền đã về tài khoản, không tính thưởng hay khoản được hứa. Ghi số ngày đến kỳ lương sau."],
    ["Tách khoản bắt buộc","Tiền nhà, điện nước, internet, trả góp đến hạn, học phí. Chuyển trước sang một tài khoản hoặc ví riêng nếu được."],
    ["Chia tiền ăn, đi lại theo tuần","Chia tổng cho số tuần để biết mỗi tuần được tiêu bao nhiêu. Theo tuần dễ kiểm soát hơn theo tháng."],
    ["Để một khoản dự phòng","Dù nhỏ, để riêng một phần cho việc bất ngờ như ốm, hỏng xe, để không phải vay khi có chuyện."],
    ["Xem phần còn lại và chỉnh","Thiếu thì xem khoản nào giảm được trước. Dư thì quyết định để dành hay dùng cho mục tiêu."]
  ],
  tips:[
    "Chuyển tiền tiết kiệm ngay ngày lương về, trước khi tiêu.",
    "Khoản theo năm như bảo hiểm, phí gia hạn thì chia nhỏ để dành mỗi tháng.",
    "Mỗi tối liếc số dư ví tiêu hằng ngày trong 10 giây."
  ],
  mistakes:[
    "Tính cả khoản chưa nhận vào ngân sách.",
    "Không để dự phòng rồi phải vay khi có việc gấp.",
    "Chia quá chặt, không có tiền cho niềm vui nhỏ, rồi bỏ cuộc."
  ],
  example:{title:"Chia 9.000.000 đ cho 30 ngày",text:"Bắt buộc: phòng 2.500.000, điện nước mạng 500.000, trả góp 800.000\nĂn uống: 3.000.000 (khoảng 700.000 mỗi tuần)\nĐi lại: 600.000\nDự phòng: 600.000\nCá nhân, gặp bạn: 1.000.000\nCòn lại: 0, chia vừa đủ"},
  light:"Chỉ ghi số tiền thực có và một khoản sắp đến hạn.",
  done:"Bạn nhìn thấy khoản đã dành và khoản còn phải cân nhắc.",
  caution:"Kết quả dựa trên số bạn nhập; không phải giao dịch hay lời khuyên vay, đầu tư. Cân nhắc kỹ trước các khoản vay qua ứng dụng, nhất là khi lãi và phí không rõ ràng.",
  source:{document:"doi-song-2026-09-28.md",line:75}
}),
guide({
  id:"cnt_daily_outing_cost_v1",sourceId:"M04",version:2,
  title:"Biết khoảng tiền trước khi rủ",category:"Tiền và mua sắm",duration:"5 phút",
  target:"money",variant:"outing",cta:"Tính buổi đi chơi",
  summary:[
    "Buổi đi chơi dễ chốt hơn khi mọi người biết trước khoảng tiền.",
    "Tính các khoản chính: ăn uống, vé, di chuyển.",
    "Nói rõ khoản chưa chắc và cách chia ngay từ đầu."
  ],
  steps:[
    ["Chốt số người dự kiến","Số người ảnh hưởng cách đi và món ăn. Chưa chắc thì tính theo hai mức."],
    ["Liệt kê khoản chính","Ăn uống, vé vào cửa, gửi xe, xăng hoặc xe công nghệ. Xem menu, giá vé trên trang chính thức."],
    ["Cộng thêm phần dư","Cộng khoảng 10–20% cho đồ uống thêm, phí phát sinh. Dư một chút dễ chịu hơn thiếu."],
    ["Tính phần mỗi người","Khoản chung chia theo đầu người; khoản riêng như đồ uống thì ai gọi người đó trả."],
    ["Gửi dự tính trước khi chốt","Gửi khoảng tiền vào nhóm để ai thấy quá sức có thể nói sớm hoặc gợi ý chỗ khác."]
  ],
  tips:[
    "Đưa hai phương án: tiết kiệm và thoải mái, để cả nhóm chọn.",
    "Một người giữ hóa đơn, chia lại sau bằng công cụ chia hóa đơn.",
    "Hỏi trước có ai ăn chay hoặc dị ứng để chọn quán."
  ],
  mistakes:[
    "Rủ trước rồi mới biết chỗ đó đắt, ai cũng ngại nói.",
    "Quên tiền gửi xe, phí phục vụ.",
    "Mặc định chia đều khi có người chỉ uống nước."
  ],
  example:{title:"Dự tính đi ăn lẩu 5 người",text:"Lẩu: khoảng 1.000.000 – 1.200.000\nNước: khoảng 150.000\nGửi xe: 5 × 5.000 = 25.000\nTổng: 1.175.000 – 1.375.000\nMỗi người: khoảng 240.000 – 280.000\nĐồ uống riêng: ai gọi người đó trả"},
  light:"Chỉ tính hai khoản lớn nhất.",
  done:"Có một dự tính và biết khoản nào chưa tính.",
  caution:"Đây là ước tính do bạn nhập, không phải báo giá của địa điểm.",
  source:{document:"doi-song-2026-09-28.md",line:89}
}),
guide({
  id:"cnt_daily_split_bill_v1",sourceId:"M06",version:2,
  title:"Chia hóa đơn cho rõ",category:"Tiền và mua sắm",duration:"5 phút",
  target:"money",variant:"bill",cta:"Chia hóa đơn",
  summary:[
    "Chọn cách chia trước khi tính: đều, theo món hay theo tỷ lệ.",
    "Tách món chung và món riêng.",
    "Đối chiếu tổng các phần với hóa đơn trước khi gửi."
  ],
  steps:[
    ["Chụp hóa đơn","Chụp rõ từng dòng, gồm phí phục vụ, VAT, giảm giá. Gửi ảnh vào nhóm để ai cũng kiểm tra được."],
    ["Chọn cách chia","Chia đều khi ăn chung. Theo món khi gọi riêng. Kết hợp: món chung chia đều, món riêng tính riêng."],
    ["Phân bổ phí và giảm giá","Phí phục vụ, VAT, giảm giá chia theo tỷ lệ phần của mỗi người. Ai ăn nhiều chịu phí nhiều hơn một chút."],
    ["Đối chiếu tổng","Cộng phần của mọi người phải bằng tổng hóa đơn. Lệch vài trăm đồng do làm tròn thì thống nhất ai chịu."],
    ["Gửi bảng chia và tài khoản","Gửi bảng kèm số tài khoản hoặc mã QR của người đã trả. Ghi hạn chuyển, ví dụ trong ngày."]
  ],
  tips:[
    "Người trả trước nên là người thoải mái nhắc nhẹ.",
    "Làm tròn lên đến nghìn đồng cho dễ chuyển.",
    "Đánh dấu ai đã chuyển để không nhắc nhầm."
  ],
  mistakes:[
    "Quên phí phục vụ hoặc VAT, người trả trước bị thiệt.",
    "Chia đều khi có người chỉ gọi một ly nước.",
    "Nhắc tiền nhiều lần trong nhóm đông người."
  ],
  example:{title:"Chia hóa đơn 4 người",text:"Tổng hóa đơn: 860.000 (đã gồm VAT)\nMón chung (2 đĩa): 400.000, mỗi người 100.000\nMón riêng: An 120.000, Bình 90.000, Chi 150.000, Dũng 100.000\nPhải trả: An 220.000, Bình 190.000, Chi 250.000, Dũng 200.000\nCộng: 860.000, khớp hóa đơn. An đã trả, mọi người chuyển cho An trong tối nay."},
  light:"Nhập tổng, chia đều, rồi sửa phần riêng nếu cần.",
  done:"Tổng phần của mọi người khớp tổng hóa đơn.",
  caution:"Nhập tên chỉ để tạo bảng tính riêng, không gửi yêu cầu thanh toán. Kiểm tra đúng tên và số tài khoản người nhận trước khi chuyển.",
  source:{document:"doi-song-2026-09-28.md",line:101}
}),
guide({
  id:"cnt_daily_move_message_v1",sourceId:"R03",version:2,
  title:"Báo chuyển phòng rõ ràng",category:HOME_APP_NAME,duration:"10 phút",
  target:"message",variant:"move",cta:"Soạn tin báo chuyển",
  summary:[
    "Đọc lại hợp đồng để biết phải báo trước bao nhiêu ngày.",
    "Báo bằng tin nhắn hoặc văn bản để có dấu thời gian.",
    "Nêu ngày dự kiến trả phòng và đề nghị hẹn bàn giao."
  ],
  steps:[
    ["Xem điều khoản báo trước","Tìm trong hợp đồng: số ngày phải báo trước, điều kiện hoàn cọc, cách tính điện nước tháng cuối. Hợp đồng không ghi thì hỏi chủ nhà sớm."],
    ["Chọn ngày trả phòng","Tính ngược từ ngày vào chỗ mới, để dư 1–2 ngày cho dọn dẹp và bàn giao."],
    ["Soạn tin ngắn, đủ ý","Gồm phòng nào, ngày dự kiến trả, đề nghị lịch xem phòng để bàn giao, và hỏi về hoàn cọc."],
    ["Gửi qua kênh có lưu vết","Gửi Zalo, SMS hoặc email và chụp màn hình lưu lại. Nếu nói trực tiếp, nhắn lại tóm tắt sau đó."],
    ["Ghi lại câu trả lời","Ghi ngày giờ chủ nhà xác nhận và điều đã thống nhất để đối chiếu khi bàn giao."]
  ],
  tips:[
    "Báo sớm hơn mức tối thiểu thì dễ thương lượng hoàn cọc hơn.",
    "Đề nghị cho người thuê mới đến xem phòng, đôi bên cùng lợi.",
    "Giữ giọng lịch sự kể cả khi đang có bất đồng."
  ],
  mistakes:[
    "Chỉ báo miệng, sau này không có bằng chứng ngày báo.",
    "Không hỏi rõ cách tính điện nước tháng cuối.",
    "Chuyển hết đồ đi trước buổi bàn giao, mất dịp đối chiếu hiện trạng cùng chủ nhà."
  ],
  example:{title:"Tin báo chuyển phòng",text:"Chào cô Hạnh, cháu là Nam phòng 302. Cháu xin báo trước sẽ trả phòng vào ngày 31/1. Cô cho cháu hẹn một buổi trong tuần cuối tháng để cùng xem phòng và chốt điện nước nhé. Cháu cũng muốn hỏi về việc hoàn tiền cọc theo hợp đồng. Cháu cảm ơn cô ạ."},
  light:"Soạn trước một câu báo ý định; ngày cụ thể bổ sung sau.",
  done:"Có tin nhắn đúng thông tin, đúng điều bạn muốn đề nghị.",
  caution:"Bản mẫu không xác định quyền hoàn cọc hay thời hạn pháp lý; hãy đối chiếu hợp đồng của bạn. Khi tranh chấp, giữ lại tin nhắn, ảnh và tìm hỗ trợ pháp lý phù hợp.",
  source:{document:"doi-song-2026-09-28.md",line:195}
}),
guide({
  id:"cnt_daily_guest_reset_v1",sourceId:"H07",version:2,
  title:"Có khách, dọn một khoảng thôi",category:HOME_APP_NAME,duration:"15 phút",
  target:"homecare",variant:"guest",cta:"Dọn chỗ đón khách",
  summary:[
    "Khách chủ yếu thấy lối vào, chỗ ngồi và nhà vệ sinh.",
    "Dọn theo thứ tự đó, đủ dùng thì dừng.",
    "Đồ chưa kịp cất thì gom vào một giỏ, để sau."
  ],
  steps:[
    ["Dọn lối vào","Xếp dép gọn, treo áo khoác lên. Lối vào gọn tạo cảm giác cả nhà gọn."],
    ["Làm trống chỗ ngồi","Gom đồ trên ghế, sofa, bàn vào một giỏ và đưa sang phòng khác. Lau nhanh mặt bàn."],
    ["Xem nhà vệ sinh","Đổ rác, thay khăn tay, để sẵn giấy vệ sinh và xà phòng. Xả nước, lau bồn rửa."],
    ["Đổ rác, mở cửa sổ","Đổ rác bếp để không có mùi. Mở cửa sổ 5 phút cho thoáng."],
    ["Chuẩn bị nước uống","Rửa sẵn vài cái ly, có nước lọc hoặc trà để không phải lục tìm khi khách đến."]
  ],
  tips:[
    "Chưa kịp dọn phòng ngủ thì đóng cửa lại, hoàn toàn bình thường.",
    "Bật đèn vàng và mở cửa sổ, căn phòng trông dễ chịu hẳn.",
    "Để sẵn một giỏ “khách đến” trong tủ để gom đồ thật nhanh."
  ],
  mistakes:[
    "Bắt đầu lau kính hay xếp tủ quần áo khi chỉ còn 15 phút.",
    "Xịt nhiều nước thơm thay vì đổ rác và mở cửa.",
    "Quên kiểm tra giấy vệ sinh."
  ],
  example:{title:"15 phút trước khi bạn đến",text:"Phút 0–3: dép, áo khoác ở lối vào\nPhút 3–8: gom đồ trên sofa và bàn vào giỏ, lau bàn\nPhút 8–12: nhà vệ sinh: rác, giấy, khăn tay\nPhút 12–15: đổ rác bếp, mở cửa sổ, rửa 4 cái ly"},
  light:"Chừa một chỗ ngồi và một lối đi.",
  done:"Chỗ khách cần dùng đã sẵn sàng.",
  caution:"Đây là dọn nhanh, không thay cách xử lý hóa chất, nấm mốc hay sự cố điện nước.",
  source:{document:"doi-song-2026-09-28.md",line:173}
}),
guide({
  id:"cnt_daily_gentle_day_v1",sourceId:"B05",version:2,
  title:"Hôm nay, nhìn ít việc hơn",category:"Sức khoẻ",duration:"5 phút",
  target:"today",variant:"light",cta:"Chọn nhịp nhẹ",
  summary:[
    "Có những ngày năng lượng thấp; làm ít đi là lựa chọn hợp lý.",
    "Chọn một việc thật cần hôm nay, việc khác dời có ngày cụ thể.",
    "Chăm phần cơ bản cho cơ thể: ăn, uống nước, nghỉ."
  ],
  steps:[
    ["Gọi tên mức năng lượng","Tự hỏi: hôm nay mình còn khoảng mấy phần sức, ví dụ 3 trên 10. Biết mức đó giúp chọn việc vừa sức."],
    ["Chọn một việc cần nhất","Việc có hạn hôm nay hoặc có người đang chờ. Không có việc nào như vậy thì hôm nay có thể chỉ nghỉ."],
    ["Dời việc khác, ghi ngày cụ thể","Thay vì để việc treo lơ lửng, ghi “để thứ Năm”. Biết khi nào làm thì đầu óc bớt lo."],
    ["Báo người cần biết","Việc dời ảnh hưởng ai thì nhắn ngắn cho họ. Một tin nhắn sớm tốt hơn im lặng rồi trễ hạn."],
    ["Chăm phần cơ bản","Uống nước, ăn một bữa đơn giản, tắm, đi ngủ sớm hơn. Đó cũng là việc quan trọng."]
  ],
  tips:[
    "Chia việc cần làm thành bước nhỏ nhất, như “mở tệp” thay vì “viết báo cáo”.",
    "Ra ngoài đón nắng hoặc đi bộ quanh nhà 5 phút nếu được.",
    "Ngày mai nhìn lại mà không tự trách."
  ],
  mistakes:[
    "Cố làm đủ danh sách như ngày khỏe rồi càng kiệt sức.",
    "Dời việc mà không ghi ngày, việc cứ treo mãi.",
    "Bỏ bữa vì “không còn sức nấu”."
  ],
  example:{title:"Kế hoạch cho ngày mệt",text:"Năng lượng: 3/10\nViệc cần nhất: nộp bảng chấm công trước 17h\nDời: dọn tủ → thứ Bảy; gọi ngân hàng → thứ Năm\nBáo: nhắn nhóm học là tối nay mình nghỉ buổi họp\nChăm mình: cơm hộp, 2 chai nước, ngủ trước 23h"},
  light:"Chỉ cất điều đang vướng vào Ghi nhanh rồi nghỉ.",
  done:"Bạn đã chọn lượng việc vừa sức cho hôm nay.",
  caution:"Nếu mệt mỏi, buồn bã hoặc mất hứng thú kéo dài hơn hai tuần, hoặc có ý nghĩ làm hại bản thân, hãy nói với người tin cậy và gặp bác sĩ hoặc chuyên gia tâm lý. Khi nguy cấp, gọi 113 hoặc 115.",
  source:{document:"doi-song-2026-09-28.md",line:365}
}),
guide({
  id:"cnt_move_cost_plan_v1",sourceId:"R01",version:2,
  title:"Tính tiền cần chuẩn bị khi chuyển phòng",category:HOME_APP_NAME,duration:"15 phút",
  target:"moving",variant:"plan",cta:"Mở bảng chuyển phòng",
  summary:[
    "Tách ba nhóm: tiền chi hẳn, tiền cọc phải đặt, tiền cọc cũ chờ nhận lại.",
    "Khoản chưa rõ giá cứ để trống, không đoán bừa.",
    "Không tính trước tiền cọc cũ vào số tiền đang có."
  ],
  steps:[
    ["Hỏi rõ tiền phòng mới","Tiền thuê tháng đầu, tiền cọc mấy tháng, phí dịch vụ, cách tính điện nước, gửi xe, internet. Hỏi cả ngày phải trả tháng đầu."],
    ["Cộng chi phí chuyển","Xe chở đồ hoặc dịch vụ chuyển nhà, dọn vệ sinh phòng mới, đồ cần mua thêm như rèm, ổ khóa."],
    ["Tính khoản còn trả ở phòng cũ","Điện nước, tiền phòng ngày lẻ, các khoản phí; đối chiếu với tiền cọc cũ sẽ được trả lại."],
    ["Tính khoảng hở tiền","Thường bạn phải đặt cọc phòng mới trước khi nhận lại cọc cũ. Số cần có trong tay là tổng chi cộng cọc mới."],
    ["Đánh dấu đã chi, đã nhận","Cập nhật khi thực trả hoặc thực nhận. Chuyển khoản ghi nội dung rõ để dễ đối chiếu."]
  ],
  tips:[
    "Hỏi chủ nhà mới có thể đặt cọc một phần trước, phần còn lại khi dọn vào không.",
    "Xin báo giá chuyển nhà ít nhất hai nơi; hỏi rõ phí tầng cao, phí chờ.",
    "Giữ ảnh biên nhận cọc và hợp đồng."
  ],
  mistakes:[
    "Coi tiền cọc cũ như tiền đang có, đến lúc đặt cọc mới thì thiếu.",
    "Quên khoản phát sinh như thay khóa, dọn vệ sinh, đồ cần mua.",
    "Chuyển cọc giữ phòng khi chưa xem phòng thật hoặc chưa xác minh chủ nhà."
  ],
  example:{title:"Bảng dự tính chuyển phòng",text:"Phòng mới: thuê tháng đầu 3.000.000 + cọc 1 tháng 3.000.000\nChuyển đồ: 600.000 (đã hỏi giá 2 nơi)\nĐồ mua thêm (rèm, khóa): chưa rõ giá\nPhòng cũ: điện nước còn lại khoảng 300.000\nCần có trong tay: 6.900.000 (chưa tính đồ mua thêm)\nChờ nhận lại: cọc cũ 2.500.000"},
  light:"Chỉ ghi khoản lớn nhất bạn đã biết.",
  done:"Bạn thấy số cần chuẩn bị và phần chưa biết, không tính trước tiền chưa nhận.",
  caution:"Các con số là dự tính bạn nhập. Tiền cọc cần đặt và tiền cọc chờ nhận không phải tiền đã mất hay tiền đang có. Không chuyển cọc khi chưa xác minh người cho thuê.",
  source:{document:"doi-song-2026-09-28.md",line:183}
}),
guide({
  id:"cnt_room_questions_v1",sourceId:"R04",version:2,
  title:"Đi xem phòng: ghi điều đã biết",category:HOME_APP_NAME,duration:"20 phút mỗi phòng",
  target:"moving",variant:"rooms",cta:"So sánh những phòng đang xem",
  summary:[
    "Viết trước 3 điều quan trọng nhất với bạn để phòng đẹp không làm bạn quên.",
    "Hỏi riêng tiền thuê, phụ phí, tiền cọc và điều kiện hoàn cọc.",
    "Điều chưa kiểm tra thì ghi “chưa biết”, đừng mặc định là ổn."
  ],
  steps:[
    ["Đặt tên ngắn cho từng phòng","Ví dụ “Phòng gác xép gần chợ”. Chụp biển số nhà và từng góc phòng để nhớ lại."],
    ["Hỏi và ghi các khoản tiền","Giá thuê, tiền cọc, điện nước tính thế nào, phí dịch vụ, gửi xe, internet. Hỏi rõ điều kiện trả lại cọc."],
    ["Kiểm tra tại chỗ","Mở vòi xem nước, bật đèn, quạt, điều hòa. Nhìn trần, tường tìm vết ẩm mốc. Thử khóa cửa, cửa sổ."],
    ["Xem xung quanh","Đường đi làm giờ cao điểm, tiếng ồn, chỗ để xe, lối thoát nạn, giờ đóng cổng. Ghé lại buổi tối nếu được."],
    ["So sánh rồi mới quyết","Đặt các phòng cạnh nhau theo 3 điều quan trọng của bạn. Chưa chắc thì hẹn xem lại, đừng vội cọc."]
  ],
  tips:[
    "Hỏi người đang thuê hoặc hàng xóm về chủ nhà và an ninh khu.",
    "Xin xem mẫu hợp đồng trước khi đặt cọc.",
    "Mang theo sạc điện thoại để thử vài ổ cắm."
  ],
  mistakes:[
    "Đặt cọc ngay vì sợ người khác lấy mất.",
    "Chỉ xem phòng ban ngày, bỏ qua tiếng ồn và an ninh buổi tối.",
    "Không hỏi giá điện, sau đó tiền điện cao hơn dự tính."
  ],
  example:{title:"Ghi chú cho một phòng",text:"Phòng gác xép gần chợ: 3.200.000/tháng\nCọc: 1 tháng, hoàn khi báo trước 30 ngày (chủ nhà nói, chưa có văn bản)\nĐiện: 4.000 đ/số; nước: 100.000/người\nỔn: sáng, cách chỗ làm 15 phút\nChưa biết: tiếng ồn buổi tối, lối thoát nạn\nCần hỏi tiếp: giờ đóng cổng"},
  light:"Chỉ ghi một phòng và một điều cần hỏi tiếp.",
  done:"Có bảng so sánh riêng, nêu rõ điều còn cần kiểm tra.",
  caution:"Bảng không xác minh người cho thuê, giá thị trường hay tính pháp lý. Không chuyển tiền cọc khi chưa xem phòng thật và chưa xác minh người cho thuê là chủ nhà hoặc người được ủy quyền.",
  source:{document:"doi-song-2026-09-28.md",line:201}
}),
guide({
  id:"cnt_room_handover_notes_v1",sourceId:"R02",version:2,
  title:"Chuẩn bị bàn giao và đối chiếu cọc",category:HOME_APP_NAME,duration:"30 phút",
  target:"moving",variant:"handover",cta:"Mở ghi chú bàn giao",
  summary:[
    "Đọc lại hợp đồng về hoàn cọc và hiện trạng phòng.",
    "Chụp ảnh, quay video phòng và chỉ số điện nước khi bàn giao.",
    "Ghi điều đã thống nhất bằng tin nhắn hoặc biên bản có chữ ký."
  ],
  steps:[
    ["Hẹn ngày giờ bàn giao","Hẹn lúc trời sáng, đủ thời gian xem từng góc. Mời chủ nhà hoặc người được ủy quyền có mặt."],
    ["Dọn và sửa hư hỏng nhỏ","Lau dọn, gỡ đinh, vá lỗ nhỏ nếu có. Phòng sạch thì dễ thống nhất hoàn cọc hơn."],
    ["Ghi hiện trạng có bằng chứng","Quay video toàn phòng, chụp rõ số trên đồng hồ điện nước. So với ảnh lúc nhận phòng nếu có."],
    ["Đối chiếu các khoản","Tiền điện nước cuối, phí còn lại, khoản trừ nếu có hư hỏng. Hỏi rõ lý do từng khoản trừ."],
    ["Chốt bằng văn bản","Ghi số tiền cọc được hoàn, ngày chuyển và những gì còn chờ. Nhờ chủ nhà xác nhận qua tin nhắn hoặc ký biên bản."]
  ],
  tips:[
    "Trả đủ chìa khóa và ghi số chìa đã trả.",
    "Ở chỗ mới từ 30 ngày trở lên thì đăng ký tạm trú tại nơi mới.",
    "Giữ ảnh và tin nhắn ít nhất đến khi nhận đủ tiền cọc."
  ],
  mistakes:[
    "Trả chìa và rời đi trước khi chốt số tiền hoàn cọc.",
    "Không chụp chỉ số điện nước ngày bàn giao.",
    "Đồng ý miệng một khoản trừ mà không hỏi lý do."
  ],
  example:{title:"Tin nhắn chốt sau bàn giao",text:"Cháu xác nhận lại sau buổi bàn giao hôm nay 31/1:\n- Điện: 1.245 số, nước: 312 khối\n- Tiền điện nước cuối: 285.000\n- Cọc hoàn lại: 2.500.000 − 285.000 = 2.215.000\n- Cô chuyển trước ngày 5/2 vào tài khoản của cháu\n- Đã trả 2 chìa phòng, 1 thẻ từ\nCô xác nhận giúp cháu nhé."},
  light:"Ghi một điều cần đối chiếu và lúc muốn hỏi.",
  done:"Có ghi chú và bằng chứng để trao đổi tiếp, biết mục nào còn chờ.",
  caution:"Đây là checklist chuẩn bị, không phải biên bản pháp lý hay bảo đảm hoàn cọc. Khi tranh chấp, giữ bằng chứng và tìm hỗ trợ pháp lý phù hợp.",
  source:{document:"doi-song-2026-09-28.md",line:189}
})
];

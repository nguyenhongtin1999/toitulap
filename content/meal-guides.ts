export type MealMiniAppId = 'recipes'|'plan'|'pantry'|'nutrition'|'water'|'shopping'|'saved';
export type MealGuide = {
  id:string; app:MealMiniAppId; title:string; subtitle:string; emoji:string;
  sections:{title:string;text:string}[]; checklist:string[]; source?:'diet'|'safety'|'label';
};

export const MEAL_COVERS:Record<MealMiniAppId,{image:string;alt:string;eyebrow:string;title:string;description:string}> = {
  recipes:{image:'/meal-assets/noodles.webp',alt:'Một tô bún nóng với rau và nước dùng',eyebrow:'MÓN DỄ NẤU',title:'Bữa ngon bắt đầu từ món quen',description:'Chọn theo thời gian, nguyên liệu và túi tiền của bạn.'},
  plan:{image:'/meal-assets/bowl.webp',alt:'Một món ăn được bày trong tô trên bàn',eyebrow:'TỪNG BỮA, TỪNG NGÀY',title:'Hôm nay mình ăn gì?',description:'Chọn trước vài bữa. Để phần còn lại linh hoạt.'},
  pantry:{image:'/meal-assets/produce.webp',alt:'Chanh, hành và tỏi tại một sạp chợ Hà Nội',eyebrow:'NGUYÊN LIỆU ĐANG CÓ',title:'Nhìn lại bếp trước khi mua',description:'Ghi lượng, nơi cất và ngày muốn kiểm tra.'},
  nutrition:{image:'/meal-assets/bowl.webp',alt:'Một tô salad minh họa món ăn nhiều loại nguyên liệu',eyebrow:'HIỂU BỮA ĂN CỦA MÌNH',title:'Đa dạng hơn, không cầu kỳ hơn',description:'Nhìn nhóm thực phẩm, đọc nhãn và đổi món.'},
  water:{image:'/meal-assets/water.jpg',alt:'Một ly nước uống trên bàn',eyebrow:'THÓI QUEN NHỎ',title:'Một ngụm, rồi ghi lại',description:'Ghi đúng lượng bạn đã uống. Mốc riêng do bạn chọn.'},
  shopping:{image:'/meal-assets/produce.webp',alt:'Một sạp chợ với chanh, hành và tỏi',eyebrow:'MUA ĐÚNG PHẦN CẦN',title:'Đi chợ với một danh sách gọn',description:'Kiểm tra tủ lạnh, chọn nguyên liệu, rồi mới mua.'},
  saved:{image:'/meal-assets/rolls.webp',alt:'Gỏi cuốn tôm được bày trên đĩa',eyebrow:'MÓN MUỐN NẤU LẠI',title:'Giữ những bữa bạn thích',description:'Từ công thức đã lưu đến một bữa được chọn.'}
};

export const MEAL_COLLECTIONS = [
  {id:'morning',title:'Sáng vội, vẫn có bữa',note:'4 ý tưởng bữa sáng · 5–10 phút theo công thức.',image:'/meal-discovery/yogurt-banana-v1.webp',alt:'Ảnh minh hoạ một tô sữa chua, yến mạch và chuối cho bữa sáng',recipes:['yenmach','banhmi','yenmach-sua-chua','banhmi-ca']},
  {id:'budget',title:'Ví nhẹ, bữa vẫn xịn',note:'Món quen ước tính không quá 25.000đ / người.',image:'/meal-discovery/rice-egg-v1.webp',alt:'Ảnh minh hoạ bữa cơm trứng cà chua và rau',recipes:['com-trung','dauhu','yenmach','banhmi','canh','khoai','micai','chao-trung','com-nam','nui-ca-chua','sup-khoai','bun-trung']},
  {id:'onepot',title:'Nấu gọn, chill lâu',note:'Nhóm món nấu bằng nồi, cho hôm muốn bớt bày biện.',image:'/meal-discovery/mint-pot-v1.webp',alt:'Minh hoạ 3D nồi mì xanh bạc hà với đậu hũ và rau',recipes:['bun-trung','micai','chao-trung','chao-ga','sup-khoai','canh-bi']},
  {id:'noheat',title:'Hôm nay, bếp nghỉ phép',note:'4 món từ nguyên liệu dùng được ngay theo nhãn.',image:'/meal-discovery/lilac-bowl-v1.webp',alt:'Minh hoạ 3D tô sữa chua, chuối và yến mạch cùng muỗng hồng',recipes:['suachua','yenmach-sua-chua','salad-dau','banhmi-ca']},
  {id:'plant',title:'Đậu & rau, lên món!',note:'8 ý tưởng không thịt trong công thức, vẫn nhiều cách phối.',image:'/meal-discovery/tofu-tomato-v1.webp',alt:'Ảnh minh hoạ đậu hũ sốt cà chua ăn cùng cơm và rau',recipes:['dauhu','canh','micai','com-nam','salad-dau','cuon-dau','nui-ca-chua','bap-dau']}
] as const;

// Short editorial guides, not clinical or personalized advice. Health/safety
// passages have primary-source links in the reader. Reviewed 2026-10-01.
export const MEAL_GUIDES:MealGuide[] = [
  {id:'first-cook',app:'recipes',emoji:'🍳',title:'Mới nấu? Bắt đầu từ đây',subtitle:'Một món quen, ít nguyên liệu, đúng dụng cụ.',sections:[
    {title:'Chọn món vừa sức',text:'Bắt đầu với trứng cà chua, canh đậu hũ hoặc yến mạch. Xem dụng cụ và toàn bộ các bước trước khi mua nguyên liệu.'},
    {title:'Chuẩn bị trước khi bật bếp',text:'Đặt nguyên liệu đã rửa, dụng cụ sạch và gia vị cạnh nhau. Công thức ghi lượng tham khảo cho một người, không phải khẩu phần bắt buộc.'},
    {title:'Thêm vào bữa, không tự ghi đã ăn',text:'Nút “Chọn cho một bữa” chỉ lưu dự định. Sau khi ăn, bạn mới đánh dấu trong Thực đơn.'}],checklist:['Đọc nguyên liệu và dụng cụ','Đối chiếu thành phần cần tránh','Chọn ngày và buổi muốn ăn']},
  {id:'swap-ingredients',app:'recipes',emoji:'🥘',title:'Đổi nguyên liệu cho dễ nấu',subtitle:'Đổi vị, nhưng không coi hai món là giống nhau.',sections:[
    {title:'Đổi phần rau',text:'Có thể đổi loại rau bạn thích; cách sơ chế và thời gian nấu phải phù hợp với loại mới.'},
    {title:'Đổi nguồn đạm',text:'Trứng, đậu hũ, cá và thịt cần cách nấu khác nhau. Đổi nguyên liệu không có nghĩa là tương đương dinh dưỡng.'},
    {title:'Ghi lại phiên bản của bạn',text:'Ghi món và nguyên liệu thực tế trong Thực đơn. Khi sửa nguyên liệu, app không tiếp tục gán nhóm món của công thức cũ.'}],checklist:['Kiểm tra nguyên liệu thay thế','Đọc nhãn nước chấm, gia vị','Ghi đúng món thực tế']},
  {id:'recipe-estimates',app:'recipes',emoji:'🧾',title:'Giá & thời gian đọc thế nào?',subtitle:'Ước tính để lên bữa, không phải báo giá.',sections:[
    {title:'Chi phí theo một người',text:'Chi phí món là con số biên tập để tham khảo, chưa gồm mọi gia vị. Giá ở chợ, cửa hàng và lượng mua thực tế có thể khác.'},
    {title:'Thời gian phụ thuộc bếp',text:'Khả năng nấu, sơ chế và thiết bị ảnh hưởng thời gian. Số phút không xác nhận thực phẩm đã chín an toàn.'},
    {title:'Mua theo nhu cầu thật',text:'Danh sách thiếu đối chiếu tên trong kho, không đo lượng còn lại. Kiểm tra số lượng trước khi thêm vào Đi chợ.'}],checklist:['Xem lượng cho 1 người','Kiểm tra số lượng đang có','Sửa giá thực tế trong Cần mua gì']},
  {id:'three-day-plan',app:'plan',emoji:'📅',title:'Lên 3 ngày thay vì cả tuần',subtitle:'Một cách bắt đầu nhẹ đầu hơn.',sections:[
    {title:'Chốt những bữa chắc lịch',text:'Chọn vài bữa bạn biết sẽ ăn ở nhà. Để trống các buổi đi làm, đi học hoặc ăn cùng người khác nếu chưa chắc.'},
    {title:'Dùng chung nguyên liệu',text:'Ví dụ: cà chua dùng cho trứng và đậu hũ; rau dùng cho canh và cơm. Mua lượng phù hợp với nhu cầu và điều kiện bảo quản.'},
    {title:'Luôn có món dự phòng',text:'Giữ một công thức ít bước trong Đã lưu. Khi lịch thay đổi, sửa bữa đã chọn thay vì cố theo thực đơn cũ.'}],checklist:['Chọn ngày có thể nấu','Kiểm tra nguyên liệu trùng nhau','Giữ một món dự phòng']},
  {id:'bring-lunch',app:'plan',emoji:'🍱',title:'Chuẩn bị bữa mang theo',subtitle:'Hộp, cách giữ lạnh và nơi ăn đều quan trọng.',sections:[
    {title:'Chọn món dễ đóng hộp',text:'Cơm, một món đạm và rau là một ý tưởng sắp xếp; tự điều chỉnh lượng theo nhu cầu. Ghi điều cần nhớ vào bữa đã chọn.'},
    {title:'Có nơi bảo quản phù hợp?',text:'Thực phẩm dễ hỏng cần được giữ lạnh kịp thời. Không để ở nhiệt độ phòng cả buổi chỉ vì hộp đã đóng kín.'},
    {title:'Kiểm tra trước khi mang',text:'Đối chiếu hướng dẫn bảo quản và hâm nóng theo thực phẩm. Hộp không rò nước giúp tách thức ăn với vật dụng khác.'}],checklist:['Chuẩn bị hộp sạch','Có phương án giữ lạnh','Xem hướng dẫn hâm nóng'],source:'safety'},
  {id:'flexible-day',app:'plan',emoji:'📝',title:'Phân biệt chọn bữa & đã ăn',subtitle:'Để nhật ký phản ánh đúng ngày của bạn.',sections:[
    {title:'Đã chọn là dự định',text:'Một bữa vừa lưu chưa được cộng vào phần “đã ăn” trong Dinh dưỡng. Bạn có thể đổi món hoặc ngày bất cứ lúc nào.'},
    {title:'Đã ăn là xác nhận của bạn',text:'Đánh dấu sau khi thực sự ăn. Ghi nhầm thì chạm lại để chuyển về đã chọn; không cần xóa cả bữa.'},
    {title:'Món ghi tay vẫn được giữ',text:'App lưu món tự ghi, nhưng không suy đoán nhóm thực phẩm, calo hoặc khẩu phần của món đó.'}],checklist:['Ghi đúng ngày và buổi','Chỉ đánh dấu sau khi ăn','Sửa ghi chú khi đổi món']},
  {id:'cold-storage',app:'pantry',emoji:'🧊',title:'Giữ lạnh & cất đúng chỗ',subtitle:'Ngày nhắc không thay điều kiện bảo quản.',sections:[
    {title:'Đọc nhãn trước',text:'Theo điều kiện bảo quản của từng sản phẩm. Ghi nơi cất và ngày mở vào ghi chú lượng nếu bạn muốn nhớ.'},
    {title:'Tách sống và chín',text:'Giữ thực phẩm sống riêng với đồ ăn sẵn; đựng kín để tránh rò nước. Không dùng chung dụng cụ bẩn.'},
    {title:'Làm lạnh kịp thời',text:'FDA khuyến nghị cất lạnh thực phẩm dễ hỏng trong 2 giờ; trong 1 giờ nếu môi trường trên khoảng 32°C. Đây không phải thời hạn dùng của mọi món.'}],checklist:['Xem nhãn và bao bì','Tách thực phẩm sống','Cất lạnh kịp thời'],source:'safety'},
  {id:'pantry-check',app:'pantry',emoji:'🔎',title:'Một lượt kiểm tra tủ lạnh',subtitle:'Đỡ mua trùng, biết món nào cần xem lại.',sections:[
    {title:'Kiểm tra lượng thật',text:'App chỉ biết thông tin bạn ghi. Đối chiếu lượng còn lại trước khi chọn món hoặc đi chợ.'},
    {title:'Ngày muốn kiểm tra',text:'Đây là lời nhắc do bạn đặt, không kết luận món đã hỏng hay còn an toàn. Đối chiếu nhãn và lịch sử bảo quản.'},
    {title:'Dùng hết thì đánh dấu',text:'Món đã dùng hết không còn được tính là nguyên liệu đang có. Trong lịch sử bạn vẫn có thể sửa hoặc khôi phục.'}],checklist:['Xem lượng đang có','Xem ngày cần kiểm tra','Đánh dấu phần đã dùng hết']},
  {id:'defrost',app:'pantry',emoji:'❄️',title:'Rã đông không để trên bàn',subtitle:'Chọn cách phù hợp trước khi bắt đầu.',sections:[
    {title:'Chọn cách rã đông',text:'Theo FDA, có thể rã đông trong ngăn mát, bằng nước lạnh hoặc bằng lò vi sóng. Không rã đông ở nhiệt độ phòng.'},
    {title:'Nấu ngay khi cần',text:'Sau khi rã đông bằng nước lạnh hoặc lò vi sóng, nấu ngay. Thực hiện đúng hướng dẫn của thực phẩm và thiết bị.'},
    {title:'App không theo dõi nhiệt độ',text:'Tủ lạnh trong app là sổ ghi nguyên liệu, không kết nối cảm biến và không xác nhận an toàn.'}],checklist:['Chọn cách rã đông','Tách khỏi đồ ăn sẵn','Đối chiếu hướng dẫn nấu'],source:'safety'},
  {id:'variety',app:'nutrition',emoji:'🥗',title:'Đa dạng không phải đủ chất',subtitle:'Một nhóm món là gợi ý, không phải kết luận.',sections:[
    {title:'Đổi trong và giữa các nhóm',text:'WHO nhấn mạnh ăn đa dạng. Luân phiên rau, trái cây, ngũ cốc và các nguồn đạm phù hợp thay vì chỉ lặp một món.'},
    {title:'Nhìn lại, không chấm điểm',text:'App đếm bữa có nhóm món trong công thức. Con số này không đo lượng, vitamin, calo hay mức đáp ứng nhu cầu.'},
    {title:'Có nhu cầu riêng?',text:'Bệnh lý, dị ứng và nhu cầu đặc biệt cần hướng dẫn cá nhân. Không dùng nhật ký này như thực đơn điều trị.'}],checklist:['Xem nhóm món đã ghi','Thử một nguyên liệu khác','Điều chỉnh theo nhu cầu riêng'],source:'diet'},
  {id:'read-label',app:'nutrition',emoji:'🏷️',title:'Đọc nhãn từ lượng tham chiếu',subtitle:'Một khẩu phần có thể khác cả gói.',sections:[
    {title:'Xem lượng ghi trên bảng',text:'Đọc đơn vị tham chiếu của sản phẩm. Với nhãn theo khẩu phần, xem số khẩu phần trong gói; khẩu phần trên nhãn không phải lượng bắt buộc phải ăn.'},
    {title:'So sánh cùng lượng',text:'Chỉ so sánh hai bảng khi đã xét cùng lượng. Quan tâm chất xơ, đường bổ sung, natri và chất béo bão hòa khi những mục này được ghi.'},
    {title:'Xem cả thành phần',text:'Bảng dinh dưỡng không thay danh sách thành phần, thông tin dị ứng và hướng dẫn bảo quản. Nhãn tại từng nơi có thể trình bày khác nhau.'}],checklist:['Xem lượng tham chiếu','So sánh cùng lượng','Đọc thành phần và bảo quản'],source:'label'},
  {id:'everyday-swaps',app:'nutrition',emoji:'🥬',title:'Đổi nhỏ trong bữa quen',subtitle:'Không cần theo một “chế độ” mới.',sections:[
    {title:'Thêm sự đa dạng',text:'Thử thêm một loại rau hoặc chọn trái cây nguyên miếng. Đậu và ngũ cốc nguyên hạt cũng là những lựa chọn để đổi món.'},
    {title:'Chú ý gia vị',text:'WHO khuyến khích hạn chế muối và đường tự do. Đọc nhãn, nêm vừa khẩu vị và xem phần nước chấm mình thực sự dùng.'},
    {title:'Giữ món bạn yêu thích',text:'Không cần gắn nhãn một món là “tốt” hoặc “xấu”. Xem bữa ăn trong bối cảnh nhiều ngày và nhu cầu của mình.'}],checklist:['Chọn một thay đổi nhỏ','Xem nhãn và gia vị','Giữ bữa ăn phù hợp với mình'],source:'diet'},
  {id:'water-log',app:'water',emoji:'💧',title:'Ghi đúng lượng đã uống',subtitle:'Không cộng lượng chỉ mới rót ra ly.',sections:[
    {title:'Biết dung tích ly',text:'Nếu chưa biết, dùng chai hoặc cốc có vạch để ước lượng. Chọn lượng phù hợp với phần bạn thực sự uống.'},
    {title:'Ghi sau khi uống',text:'Nút thêm là một lần xác nhận, không phải đo từ điện thoại. Ghi nhầm thì xóa lần đó hoặc dùng Hoàn tác.'},
    {title:'Ghi trong ngày hiện tại',text:'Tổng hôm nay chỉ cộng những lần thuộc hôm nay. App không tự suy ra lượng uống ở những ngày bạn chưa ghi.'}],checklist:['Xem dung tích ly','Ghi phần đã uống','Sửa lần ghi nhầm']},
  {id:'water-routine',app:'water',emoji:'🌿',title:'Gắn việc ghi với một thói quen',subtitle:'Một cách nhớ đơn giản, không tạo áp lực.',sections:[
    {title:'Chọn một thời điểm dễ nhớ',text:'Ví dụ, sau khi đã uống trong giờ nghỉ thì mở app ghi lượng. Đây là gợi ý ghi chép, không phải lịch uống bắt buộc.'},
    {title:'Mốc riêng không phải toa y tế',text:'Bạn có thể để mốc bằng 0 nếu không muốn đặt. Nếu được hướng dẫn hạn chế nước, hãy theo hướng dẫn chuyên môn.'},
    {title:'Không có nhắc nền',text:'App không gửi nhắc uống nước khi đóng và không đồng bộ với Apple Health. Không dựa vào app để theo dõi tình trạng y tế.'}],checklist:['Chọn cách ghi dễ nhớ','Đặt mốc riêng nếu muốn','Không thay hướng dẫn y tế']},
  {id:'water-glass',app:'water',emoji:'🥛',title:'Ly nhỏ, chai lớn: tránh ghi trùng',subtitle:'Một lượng chỉ ghi một lần.',sections:[
    {title:'Chọn một đơn vị để ghi',text:'Nếu uống dần từ chai, ghi từng phần đã uống hoặc ghi tổng sau cùng; không làm cả hai.'},
    {title:'Đối chiếu nhật ký',text:'Xem danh sách các lần uống dưới vòng tổng. Xóa đúng dòng khi phát hiện nhập trùng.'},
    {title:'Dùng lượng khác',text:'Ô “Lượng khác” cho phép ghi số ml riêng của bạn. Giá trị mỗi lần là 1–2.000 ml, giới hạn kỹ thuật chứ không phải khuyến nghị uống.'}],checklist:['Ghi theo ly hoặc chai','Không ghi cả hai lần','Kiểm tra tổng sau khi sửa']},
  {id:'smart-list',app:'shopping',emoji:'🛒',title:'Đi chợ từ bữa đã chọn',subtitle:'Mua theo món, không theo cảm hứng.',sections:[
    {title:'Nhìn lại tủ lạnh',text:'Kiểm tra nguyên liệu, lượng còn và điều kiện bảo quản trước khi lên danh sách. App đối chiếu tên, không đo lượng.'},
    {title:'Chọn phần cần mua',text:'Trong công thức, mở “Phần cần mua” rồi bỏ chọn những thứ thực tế đã đủ. Tên đang cần mua không được thêm trùng.'},
    {title:'Ghi giá khi có thông tin',text:'Dùng Cần mua gì để sửa số lượng, đơn vị và giá thực tế. Tổng giá đã ghi không bao gồm món chưa có giá.'}],checklist:['Chọn bữa','Kiểm tra nguyên liệu đang có','Chỉ thêm phần thật sự cần']},
  {id:'shop-label',app:'shopping',emoji:'🔖',title:'Trước khi cho vào giỏ',subtitle:'Nhãn, lượng mua và nhu cầu của bạn.',sections:[
    {title:'Kiểm tra sản phẩm',text:'Đọc tên, thành phần, thông tin cần tránh và điều kiện bảo quản. Một ảnh món ăn không thay việc xem sản phẩm thực tế.'},
    {title:'So sánh cùng lượng',text:'Xem khối lượng và lượng tham chiếu trên bảng dinh dưỡng. Hai gói khác kích thước có thể không so sánh trực tiếp bằng con số đầu tiên.'},
    {title:'Chọn lượng sẽ dùng',text:'Đối chiếu với những bữa đã chọn và khả năng bảo quản. Mua ít hơn nếu kế hoạch chưa chắc chắn.'}],checklist:['Xem thành phần','Xem lượng trong gói','Mua lượng phù hợp'],source:'label'},
  {id:'shop-home',app:'shopping',emoji:'🧺',title:'Mang đồ chợ về: làm gì trước?',subtitle:'Đã mua và đã cất là hai việc riêng.',sections:[
    {title:'Đánh dấu hàng đã nhận',text:'Chỉ đánh dấu đã mua sau khi thực sự nhận hàng. Chạm lại trong mục Đã mua nếu ghi nhầm.'},
    {title:'Cất đúng điều kiện',text:'Tách thực phẩm sống với đồ ăn sẵn và cất thực phẩm dễ hỏng kịp thời theo nhãn. Không để túi chợ trên bàn quá lâu.'},
    {title:'Ghi lại lượng thực có',text:'Đánh dấu mua không tự nhập vào tủ lạnh. Ghi lượng và nơi cất theo hàng thực nhận, không theo lượng dự định mua.'}],checklist:['Kiểm tra hàng thực nhận','Cất đúng nơi theo nhãn','Cập nhật lượng trong tủ lạnh'],source:'safety'},
  {id:'saved-three',app:'saved',emoji:'⭐',title:'Giữ 3 món làm “phao”',subtitle:'Một món nhanh, một món quen, một món đổi vị.',sections:[
    {title:'Món cho ngày bận',text:'Lưu một công thức ít bước, phù hợp dụng cụ bạn có. Xem nguyên liệu cần chuẩn bị trước.'},
    {title:'Món muốn nấu lại',text:'Dùng biểu tượng dấu trang trong thư viện hoặc công thức. Bỏ lưu không xóa những bữa đã ghi.'},
    {title:'Món để đổi vị',text:'Thêm một công thức khác món thường ăn. “Đã lưu” vẫn áp dụng bộ lọc thời gian, ngân sách và nguyên liệu muốn tránh.'}],checklist:['Lưu một món nhanh','Lưu một món quen','Lưu một món đổi vị']},
  {id:'saved-to-plan',app:'saved',emoji:'🍽️',title:'Từ dấu trang tới một bữa',subtitle:'Lưu công thức chưa tự đưa vào thực đơn.',sections:[
    {title:'Mở món đã lưu',text:'Xem lại nguyên liệu, dụng cụ và các bước nấu; thông tin của bữa sau có thể khác lần trước.'},
    {title:'Chọn ngày và buổi',text:'Chạm “Chọn cho một bữa”, kiểm tra ngày, buổi và ghi chú rồi lưu. Không có bữa nào được thêm chỉ vì bạn lưu công thức.'},
    {title:'Sau khi ăn',text:'Đánh dấu bữa đã ăn trong Thực đơn. Nếu thay nguyên liệu, ghi phiên bản thực tế để tránh tổng hợp sai nhóm món.'}],checklist:['Mở công thức','Chọn ngày và buổi','Xác nhận sau khi ăn']},
  {id:'saved-filters',app:'saved',emoji:'🔍',title:'Vì sao không thấy món đã lưu?',subtitle:'Món vẫn được giữ dù đang bị lọc.',sections:[
    {title:'Xem từ khóa',text:'Xóa từ khóa nếu tên món hoặc nguyên liệu không khớp tìm kiếm hiện tại.'},
    {title:'Xem lựa chọn chung',text:'Mở Trung tâm điều khiển để xem thời gian, ngân sách, Không thịt và nguyên liệu muốn tránh. Bộ lọc không xóa dấu trang.'},
    {title:'Không phải kiểm tra dị ứng',text:'Lọc tên món không xác nhận sản phẩm không có thành phần gây dị ứng hoặc nhiễm chéo. Luôn đối chiếu nhãn và thực tế.'}],checklist:['Xóa từ khóa tìm kiếm','Kiểm tra bộ lọc','Đối chiếu thành phần thực tế']}
];

export const GUIDE_SOURCES = {
  diet:{title:'WHO · Chế độ ăn lành mạnh',url:'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'},
  safety:{title:'FDA · Xử lý thực phẩm an toàn',url:'https://www.fda.gov/food/buy-store-serve-safe-food/safe-food-handling'},
  label:{title:'FDA · Hiểu bảng thông tin dinh dưỡng',url:'https://www.fda.gov/food/nutrition-facts-label/how-understand-and-use-nutrition-facts-label'}
} as const;

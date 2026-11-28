export const TASK_TEMPLATE_CATEGORIES=[
 {id:'home',label:'Chỗ ở',note:'Phòng trọ & sinh hoạt'},
 {id:'meal',label:'Ăn uống',note:'Bữa ăn & đi chợ'},
 {id:'money',label:'Tiền bạc',note:'Khoản chi & mua sắm'},
 {id:'work',label:'Học & làm',note:'Bài nộp & công việc'},
 {id:'people',label:'Cuộc sống',note:'Kết nối & thời gian riêng'},
 {id:'digital',label:'Thiết bị & đi lại',note:'Tài khoản, giấy tờ & những chuyến đi'},
] as const;
export type TaskTemplateCategory=typeof TASK_TEMPLATE_CATEGORIES[number]['id'];
export type TaskTemplate={
 id:string;category:TaskTemplateCategory;title:string;benefit:string;when:string;outcome:string;tag:string;
 photo?:string;photoPosition?:string;
 tool?:'meal'|'message'|'money'|'pack';toolLabel?:string;toolView?:string;
 steps:{title:string;notes:string}[];
};

// Optional, edited starting points. Steps produce usable results rather than
// made-up deadlines, savings, durations or recurring obligations.
export const TASK_TEMPLATES:TaskTemplate[]=[
 {id:'home-rental',category:'home',title:'Tìm trọ, tính đủ chi phí',benefit:'So tiền phòng, phí đi kèm và đường đi trước khi chốt.',when:'Sắp ra riêng, chuyển trọ hoặc đổi ký túc xá.',outcome:'Có phòng phù hợp và các khoản, điều kiện đã hỏi rõ.',tag:'Trước khi đặt cọc',photo:'/house-assets/living.webp',steps:[
  {title:'Lọc phòng theo tổng khoản phải trả',notes:'Tính cả điện, nước, gửi xe và phí khác. Chọn vài phòng có thông tin rõ, trong mức chi và thuận đường học hoặc làm.'},
  {title:'Đến xem phòng và kiểm tra chỗ sinh hoạt',notes:'Thử nước, cửa khoá, sóng điện thoại; xem chỗ nấu, phơi, để xe và tiếng ồn. Hỏi người ở đó nếu thuận tiện, chụp ảnh khi được đồng ý.'},
  {title:'Hỏi và giữ lại điều kiện thuê bằng văn bản',notes:'Làm rõ cọc, hoàn cọc, cách tính điện nước, báo chuyển đi và người chịu phí sửa. Đọc bản thoả thuận trước khi quyết định; đừng chuyển tiền chỉ vì bị giục.'},
  {title:'Chọn phòng sau khi đối chiếu các điểm còn thiếu',notes:'So tổng khoản phải trả, đường đi và điều kiện ở. Hỏi lại điều chưa rõ; nếu chưa có phòng phù hợp thì tiếp tục tìm, không cần chốt bằng mọi giá.'},
 ]},
 {id:'home-move',category:'home',title:'Chuyển trọ gọn một lượt',benefit:'Bàn giao rõ, đồ không thất lạc, tối đầu có chỗ ngủ.',when:'Đã biết chỗ chuyển đến và cần sắp xếp đồ.',outcome:'Đồ đã đến chỗ mới, bàn giao xong và có chỗ ngủ.',tag:'Chuyến chuyển nhà',photo:'/house-assets/entry.webp',tool:'pack',toolLabel:'Soạn danh sách đồ',steps:[
  {title:'Chốt giờ nhận phòng và xe chuyển đồ',notes:'Xác nhận người bàn giao, giờ vào phòng và lượng đồ. Nếu thuê xe, hỏi giá cuối cùng và phần bốc xếp trước khi chốt.'},
  {title:'Đóng đồ theo nhóm, để riêng túi đêm đầu',notes:'Ghi tên nhóm ngoài thùng. Túi lấy trước có đồ ngủ, vệ sinh, sạc và vật dụng cá nhân cần dùng; đồ dễ vỡ bọc riêng.'},
  {title:'Đối chiếu phòng, chìa khoá và chỉ số bàn giao',notes:'Cùng người phụ trách kiểm đồ, tình trạng phòng và chỉ số điện nước nếu có. Giữ ảnh và xác nhận; kiểm lại chỗ cũ trước khi rời đi.'},
  {title:'Mở túi thiết yếu và sắp chỗ ngủ trước',notes:'Kiểm đủ các thùng đã chuyển, lấy nước uống và sạc. Các món decor và thùng ít dùng có thể mở sau.'},
 ]},
 {id:'home-roommate',category:'home',title:'Ở chung, rõ tiền & việc',benefit:'Cùng chốt cách chia tiền và việc nhà, bớt phải nhắc nhau.',when:'Mới ở chung hoặc một chuyện sinh hoạt đang gây vướng.',outcome:'Có thoả thuận ngắn cả phòng cùng đồng ý.',tag:'Tiền chung • việc nhà',photo:'/house-assets/living.webp',tool:'message',toolLabel:'Soạn lời mở chuyện',steps:[
  {title:'Hẹn nói về chuyện đang vướng',notes:'Chọn chuyện cụ thể như tiền điện, bát đĩa, tiếng ồn hoặc khách đến. Hỏi lúc mọi người tiện trao đổi, không tự đặt luật cho cả phòng.'},
  {title:'Cùng chốt cách chia tiền và phần việc',notes:'Thống nhất ai thanh toán, chia theo cách nào, ai làm phần nào và đổi ca ra sao khi bận. Chỉ chốt những điều cả phòng thật sự nhận lời.'},
  {title:'Gửi lại thoả thuận trong nhóm phòng',notes:'Giữ bản ngắn mọi người xem được. Khi có điều không hợp, trao đổi lại thay vì mặc định thoả thuận cũ phải dùng mãi.'},
 ]},
 {id:'home-corner',category:'home',title:'Dọn lại góc bàn',benefit:'Có chỗ ngồi học, làm việc mà không cần tổng vệ sinh.',when:'Bàn học hoặc bàn làm việc đang bị đồ chiếm chỗ.',outcome:'Bàn đã dùng được, đồ thường dùng dễ lấy.',tag:'Một góc dùng được',photo:'/house-assets/desk.webp',steps:[
  {title:'Mang đồ thừa ra khỏi mặt bàn',notes:'Mang cốc và rác đi, trả đồ về chỗ cũ. Món chưa quyết định để riêng; chỉ xử lý góc bàn đang cần dùng.'},
  {title:'Lau mặt bàn và xử lý dây đang vướng',notes:'Dọn phần sẽ ngồi làm; sắp dây gọn, giữ lối lấy đồ và ổ cắm dễ tiếp cận. Không cần mua thêm hộp hay decor.'},
  {title:'Đặt lại đồ cần dùng và thử ngồi làm',notes:'Chừa chỗ cho máy, vở hoặc dụng cụ đang dùng. Thử lấy đồ, chỉnh đèn hay ghế nếu thấy chưa tiện.'},
 ]},
 {id:'home-fix',category:'home',title:'Báo sửa phòng, đủ thông tin',benefit:'Người sửa biết hỏng gì, ở đâu và khi nào bạn ở nhà.',when:'Có hỏng hóc cần báo chủ nhà hoặc ban quản lý.',outcome:'Yêu cầu đã gửi, có phản hồi hoặc mốc liên hệ lại.',tag:'Báo đúng chỗ',photo:'/house-assets/bath.webp',tool:'message',toolLabel:'Soạn tin báo sửa',steps:[
  {title:'Chụp chỗ hỏng, ghi hiện tượng',notes:'Ghi vị trí, lúc bắt đầu và ảnh hưởng. Chỉ quan sát từ chỗ an toàn; không tự tháo thiết bị điện. Có nguy cơ tức thời thì liên hệ hỗ trợ ngay.'},
  {title:'Gửi tin báo kèm khoảng giờ có thể phối hợp',notes:'Nêu phòng, vấn đề, ảnh và điều cần hỗ trợ. Với tình huống có nguy cơ tức thời, liên hệ người phụ trách ngay thay vì chờ làm hết mẫu.'},
  {title:'Xác nhận người xử lý, lịch và chi phí nếu có',notes:'Giữ phản hồi đã thống nhất. Nếu chưa được trả lời, chọn lúc hỏi lại; sau khi sửa hãy thử sử dụng và báo phần vẫn còn lỗi.'},
 ]},
 {id:'meal-pantry',category:'meal',title:'Tối nay nấu từ đồ sẵn có',benefit:'Chốt một bữa từ đồ trong bếp, chỉ mua phần còn thiếu.',when:'Đến bữa, trong bếp còn đồ nhưng chưa biết nấu gì.',outcome:'Một bữa tối đã chuẩn bị xong với đồ phù hợp.',tag:'Tủ lạnh trước',photo:'/house-assets/kitchen.webp',photoPosition:'58% 52%',tool:'meal',toolLabel:'Tìm món với nguyên liệu',toolView:'recipes',steps:[
  {title:'Rà nguyên liệu còn dùng được',notes:'Kiểm đồ trong tủ lạnh, đồ khô và gia vị theo lượng cần ăn. Bỏ phần có dấu hiệu hỏng hoặc không rõ tình trạng bảo quản.'},
  {title:'Chọn món quen, bổ sung đúng phần thiếu',notes:'Có thể cơm và một món, mì hoặc món trộn bạn biết làm. Chọn theo dụng cụ trong bếp; mua thêm chỉ khi cần cho bữa này.'},
  {title:'Nấu và dọn bữa theo món đã chọn',notes:'Làm theo công thức phù hợp, chuẩn bị bát đũa và ăn. Nếu không còn sức nấu, đổi sang bữa mua sẵn cũng được; sửa bước này cho đúng cách bạn chọn.'},
 ]},
 {id:'meal-three',category:'meal',title:'Chốt sẵn 3 bữa ngày bận',benefit:'Đến bữa có lựa chọn sẵn, không phải nghĩ lại từ đầu.',when:'Có vài buổi học hoặc ca làm nối nhau sắp tới.',outcome:'Ba bữa có món dự kiến và nguyên liệu đã sẵn.',tag:'Chuẩn bị vừa đủ',photo:'/meal-assets/bowl.webp',tool:'meal',toolLabel:'Xem món dễ chuẩn bị',toolView:'recipes',steps:[
  {title:'Chọn món theo ba bữa sắp tới',notes:'Dùng lịch học hoặc ca làm thật để chọn bữa tiện nấu. Có thể xen bữa mua sẵn; không cần nấu cả ba bữa cùng lúc.'},
  {title:'Mua phần nguyên liệu còn thiếu',notes:'Đối chiếu đồ trong bếp, số người ăn và lượng cần dùng. Bỏ món không nằm trong ba bữa này khỏi danh sách mua.'},
  {title:'Sắp đồ theo bữa và giữ thực đơn dễ xem',notes:'Bảo quản theo loại thực phẩm và hướng dẫn phù hợp. Ghi bữa nào ăn món gì; chỉ sơ chế phần bạn biết bảo quản an toàn.'},
 ]},
 {id:'meal-lunchbox',category:'meal',title:'Chuẩn bị cơm mang đi',benefit:'Có bữa mang theo và cách giữ món phù hợp đến giờ ăn.',when:'Muốn mang cơm và nơi đến có điều kiện giữ bữa phù hợp.',outcome:'Bữa ăn, hộp và đồ dùng đã trong túi mang theo.',tag:'Hộp • thìa • túi',photo:'/meal-assets/breakfast.webp',tool:'pack',toolLabel:'Kiểm đồ mang cùng',steps:[
  {title:'Kiểm cách giữ bữa ở nơi đến',notes:'Xem có tủ lạnh và nơi hâm không. Món cần lạnh dùng túi cách nhiệt với nguồn lạnh; không giữ được phù hợp thì mua bữa ở nơi đến.'},
  {title:'Chuẩn bị món và hộp mang theo',notes:'Nấu món quen, dùng hộp sạch kín. Món cần lạnh giữ trong tủ lạnh trước khi mang; món giữ nóng dùng hộp cách nhiệt phù hợp.'},
  {title:'Rà túi cơm trước lúc đi',notes:'Cho hộp, thìa đũa và khăn vào túi. Với bữa cần lạnh, dùng túi cách nhiệt có ít nhất hai nguồn lạnh; đến nơi thì cất vào tủ lạnh nếu có.'},
 ]},
 {id:'meal-market',category:'meal',title:'Đi chợ đúng thứ cần',benefit:'Mua theo bữa sẽ ăn, tránh mua trùng rồi bỏ quên.',when:'Sắp đi chợ, siêu thị hoặc đặt thực phẩm.',outcome:'Đồ cần cho các bữa đã mua và cất đúng chỗ.',tag:'Đủ dùng, không mua trùng',photo:'/meal-assets/produce.webp',steps:[
  {title:'Rà bếp, chốt danh sách theo bữa',notes:'Chọn bữa và số người ăn, trừ đồ còn dùng được trong tủ. Ghi lượng cần mua và nhóm món theo quầy cho dễ lấy.'},
  {title:'Mua theo danh sách và kiểm giá thực tế',notes:'So lượng, giá và tình trạng món tại nơi mua. Món chưa có có thể thay bằng nguyên liệu phù hợp hoặc để lại.'},
  {title:'Kiểm đồ nhận và cất theo loại thực phẩm',notes:'Rà món thiếu hoặc không đúng, giữ hoá đơn nếu cần phản hồi. Sắp đồ cần dùng trước ở chỗ dễ thấy, bảo quản theo hướng dẫn phù hợp.'},
 ]},
 {id:'meal-no-cook',category:'meal',title:'Chọn bữa khi không muốn nấu',benefit:'Chọn một bữa hợp túi tiền, bớt lướt quán mãi.',when:'Bận, mệt hoặc không có bếp.',outcome:'Có bữa ăn đã nhận, đúng lựa chọn và mức chi của bạn.',tag:'Hôm nay ăn tiện',photo:'/meal-assets/noodles.webp',steps:[
  {title:'Chọn bữa, kiểm giá cuối',notes:'Chọn quán quen và món hợp mình. So giá cuối gồm phí giao, nơi nhận và phần ăn; không mua thêm chỉ để đạt ưu đãi.'},
  {title:'Mua bữa và kiểm món khi nhận',notes:'Bạn tự đặt hoặc mua tại nơi bán. Rà phần ăn, món cần tránh theo nhu cầu của mình; nếu đơn sai, phản hồi với nơi bán qua kênh đang dùng.'},
 ]},
 {id:'money-month',category:'money',title:'Giữ tiền cho khoản cần trả',benefit:'Thấy khoản phải giữ trước khi chi cho những thứ khác.',when:'Mới nhận lương, trợ cấp hoặc muốn rà phần còn lại.',outcome:'Khoản cần trả và phần có thể chi đã rõ hơn.',tag:'Tiền phòng trước',steps:[
  {title:'Đối chiếu tiền có và khoản chưa trả',notes:'Mở số dư, hoá đơn và lịch của mình. Rà tiền phòng, điện nước, học phí hoặc khoản đã hẹn; khoản chưa rõ để riêng và hỏi lại.'},
  {title:'Tách phần dành cho khoản bắt buộc',notes:'Chọn cách giữ phù hợp: nhóm trong Ví, ghi chú hoặc nơi bạn quản lý tiền. Không mặc định một tỷ lệ chi tiêu hợp với mọi người.'},
  {title:'Thanh toán khoản tới hạn và giữ xác nhận',notes:'Đối chiếu người nhận, số tiền và nội dung trước khi trả. Với khoản chưa tới hạn, tự chọn ngày xem lại; mẫu không tự giao dịch hoặc nhắc bạn.'},
 ]},
 {id:'money-split',category:'money',title:'Chia tiền sau cuộc hẹn',benefit:'Rõ ai ứng, ai dùng và khoản của mình cần xử lý.',when:'Một buổi ăn, chuyến đi hoặc đơn chung đã có chi phí.',outcome:'Bản chia đã đối chiếu và khoản của bạn đã xử lý.',tag:'Công bằng, dễ đối chiếu',tool:'money',toolLabel:'Mở Chia tiền',toolView:'bill',steps:[
  {title:'Gom hoá đơn và tiền đã ứng',notes:'Dùng chi phí thật của buổi ăn hoặc chuyến đi. Tách phần dùng riêng, phần chung và người trả; không tính ước lượng thành khoản đã chi.'},
  {title:'Tính phần chia theo cách nhóm đồng ý',notes:'Chia đều hoặc theo phần dùng thực tế. Đối chiếu tổng để không sót khoản hay tính hai lần; hỏi lại phần còn chưa rõ.'},
  {title:'Gửi bản chia và xử lý khoản của mình',notes:'Để mọi người kiểm lại trước khi chốt. Khi chuyển khoản, xác nhận người nhận; giữ xác nhận và đánh dấu đúng khoản đã trả, không tự coi người khác đã thanh toán.'},
 ]},
 {id:'money-subscriptions',category:'money',title:'Dừng gói đang trả phí',benefit:'Xử lý gói không dùng và kiểm rõ trạng thái gia hạn.',when:'Có app hoặc dịch vụ tự gia hạn không còn cần.',outcome:'Gói đã chọn có trạng thái giữ hoặc ngừng rõ ràng.',tag:'Trước lần gia hạn',steps:[
  {title:'Tìm gói tại nơi đang thu phí',notes:'Rà biên nhận hoặc giao dịch để biết bên thu phí. Mở mục đăng ký của tài khoản hoặc dịch vụ đó, xem giá và mốc gia hạn thật.'},
  {title:'Huỷ hoặc đổi gói không còn cần',notes:'Thao tác tại nơi thu phí và đọc điều kiện trước khi xác nhận. Gói dùng chung thì hỏi người liên quan; xoá app không phải thao tác huỷ đăng ký.'},
  {title:'Kiểm trạng thái và giữ xác nhận thay đổi',notes:'Xem dịch vụ có ghi ngừng gia hạn hay trạng thái mới chưa. Ghi mốc còn được sử dụng nếu hiển thị, không tự đoán có hoàn tiền.'},
 ]},
 {id:'money-buy',category:'money',title:'Mua món lớn cho đáng',benefit:'So nhu cầu, tổng giá và điều kiện trước khi xuống tiền.',when:'Cân nhắc laptop, đồ gia dụng hoặc món đáng kể với mình.',outcome:'Có lựa chọn mua, đợi hoặc bỏ với thông tin đã kiểm.',tag:'Nhu cầu trước, sale sau',steps:[
  {title:'Chốt nhu cầu và mức chi',notes:'Nêu món này sẽ dùng cho việc gì và tính năng cần có. Xem đồ đang có, sửa hoặc mượn có đáp ứng được không trước khi mua.'},
  {title:'So vài lựa chọn và điều kiện mua thực tế',notes:'Đối chiếu tổng giá, phí, thông số cần dùng, bảo hành và đổi trả. Kiểm người bán; không đặt cọc chỉ vì bị giục chốt sale.'},
  {title:'Chốt mua, chờ hoặc bỏ và lưu thông tin cần dùng',notes:'Nếu mua, kiểm đơn trước khi tự thanh toán, giữ hoá đơn và điều kiện đã xác nhận. Nếu chờ hoặc bỏ, không cần thêm một nhiệm vụ mua cho đủ kế hoạch.'},
 ]},
 {id:'money-small',category:'money',title:'Xử lý đơn cần đổi trả',benefit:'Biết điều kiện của đơn, giữ đủ thông tin để xử lý.',when:'Đơn mua có vấn đề và nơi bán cho phép yêu cầu trả.',outcome:'Yêu cầu đã xử lý theo phản hồi và trạng thái đã kiểm.',tag:'Đơn hàng thực tế',steps:[
  {title:'Đọc điều kiện đổi trả của đơn',notes:'Kiểm thời hạn, tình trạng hàng được nhận và cách gửi yêu cầu. Chưa rõ thì hỏi nơi bán; không mặc định đơn nào cũng được hoàn tiền.'},
  {title:'Gửi yêu cầu với ảnh và lý do đúng thực tế',notes:'Giữ ảnh sản phẩm, bao bì và trao đổi cần thiết. Gửi qua kênh của đơn hàng, không cung cấp OTP hoặc mật khẩu cho người tự xưng hỗ trợ.'},
  {title:'Đóng gói và bàn giao theo hướng dẫn được chấp nhận',notes:'Chỉ gửi khi đã rõ cách trả, phí và địa chỉ. Giữ mã hoặc biên nhận bàn giao; nếu yêu cầu bị từ chối, bỏ bước không còn phù hợp.'},
  {title:'Kiểm trạng thái xử lý hoặc hoàn tiền',notes:'Đối chiếu trạng thái trong dịch vụ và giao dịch thật của mình. Nếu còn vướng, dùng biên nhận để hỏi hỗ trợ theo quy trình của nơi bán.'},
 ]},
 {id:'work-cv',category:'work',title:'Gửi hồ sơ cho việc muốn thử',benefit:'Một hồ sơ sát vị trí, gửi tới đúng kênh tuyển.',when:'Đã thấy vị trí thực tập hoặc việc làm muốn thử.',outcome:'Hồ sơ đã kiểm và gửi qua kênh tuyển xác minh được.',tag:'Một vị trí, một hồ sơ',photo:'/checklist-art/focus-v1.webp',steps:[
  {title:'Kiểm tin tuyển và cách nộp',notes:'Đối chiếu với kênh tuyển của đơn vị, yêu cầu tệp và mốc nộp. Hỏi phần còn thiếu; không chuyển tiền chỉ vì lời hứa nhận việc.'},
  {title:'Sửa CV theo trải nghiệm thật liên quan',notes:'Ưu tiên dự án, việc học hoặc việc từng làm đúng yêu cầu. Nêu việc bạn đã làm và kết quả có thật, không thêm kỹ năng hoặc số liệu chưa có.'},
  {title:'Xuất và mở thử các tệp cần nộp',notes:'So lỗi chữ, liên hệ và đường dẫn portfolio nếu có. Đặt tên tệp rõ; thử quyền xem và chỉ gửi các tài liệu được yêu cầu.'},
  {title:'Nộp hồ sơ và giữ xác nhận',notes:'Bạn tự gửi sau khi rà người nhận, vị trí và tệp. Lưu bản đã gửi hoặc xác nhận; nếu muốn theo dõi phản hồi, tự chọn mốc xem lại.'},
 ]},
 {id:'work-interview',category:'work',title:'Chuẩn bị buổi phỏng vấn',benefit:'Thông tin buổi gặp, câu chuyện thật và đồ cần dùng đã sẵn.',when:'Đã nhận được lịch phỏng vấn xác minh được.',outcome:'Có phần trả lời đã thử và đồ, thông tin buổi gặp sẵn.',tag:'Tự tin từ chuẩn bị',photo:'/clothing-assets/office.webp',steps:[
  {title:'Chốt giờ, nơi và hình thức gặp',notes:'Đối chiếu lời mời với kênh tuyển. Online thì thử đường dẫn, mic và camera; gặp trực tiếp thì xem cách đến và người liên hệ.'},
  {title:'Tập nói phần giới thiệu và ví dụ sát vai trò',notes:'Thử kể thành lời một vài trải nghiệm thật: bối cảnh, phần bạn làm và kết quả. Giữ cách nói tự nhiên, không cần học thuộc đáp án.'},
  {title:'Chuẩn bị câu hỏi, tài liệu và đồ cần dùng',notes:'Chọn điều muốn biết về nhiệm vụ và cách làm việc. Rà tài liệu được yêu cầu, trang phục phù hợp và thông tin liên hệ khi cần.'},
 ]},
 {id:'work-deadline',category:'work',title:'Chốt bài để nộp',benefit:'Đi từ bản đang kẹt tới bản đủ yêu cầu và đã gửi.',when:'Có bài hoặc đầu việc cụ thể cần hoàn tất.',outcome:'Có bản đáp ứng phần đã thống nhất và đã gửi.',tag:'Từ bản thô đến bản nộp',photo:'/checklist-art/focus-v1.webp',steps:[
  {title:'Mở yêu cầu, chốt phần phải giao',notes:'Kiểm cần giao gì, định dạng, người nhận và mốc thật. Phần không khả thi thì trao đổi lại sớm thay vì tự ôm thêm.'},
  {title:'Làm bản thô đủ các phần chính',notes:'Đi theo dàn ý hoặc cấu trúc cần giao. Đánh dấu chỗ chưa rõ để hỏi, đừng dừng toàn bộ vì một đoạn chưa đẹp.'},
  {title:'Bổ sung chỗ thiếu và kiểm lại bản xuất',notes:'So với yêu cầu, kiểm số liệu, nguồn, lỗi chữ và tệp. Ưu tiên phần ảnh hưởng tới việc dùng hoặc đánh giá trước phần trang trí.'},
  {title:'Gửi bản cuối và giữ xác nhận nộp',notes:'Rà đúng người nhận, kênh và phiên bản. Mở lại tệp đã gửi nếu hệ thống cho phép; giữ xác nhận để biết bài đã được tiếp nhận.'},
 ]},
 {id:'work-group',category:'work',title:'Làm bài nhóm, ghép được bản',benefit:'Rõ phần từng người, có bản chung và người nộp.',when:'Sắp làm bài, dự án học tập hoặc thuyết trình nhóm.',outcome:'Có bản chung đã rà và người phụ trách nộp rõ ràng.',tag:'Rõ phần • ghép được',photo:'/house-assets/desk.webp',tool:'message',toolLabel:'Soạn lời chốt phần nhóm',steps:[
  {title:'Cùng chốt đầu ra và người nhận phần',notes:'Đọc yêu cầu, chia theo phần sẽ giao. Mỗi người xác nhận việc và mốc làm được; tránh phân công chung chung như “tìm tài liệu”.'},
  {title:'Tạo tệp chung và hoàn thành phần mình nhận',notes:'Thống nhất nơi lưu, quyền truy cập và bố cục. Đưa phần của mình cùng nguồn vào bản chung; báo sớm nếu vướng để nhóm phối hợp.'},
  {title:'Ghép bài, rà nguồn và thử trình bày nếu có',notes:'Cắt ý trùng, nối phần rời và đối chiếu tiêu chí. Với thuyết trình, thử nói và chuyển phần; ghi rõ người sửa chỗ còn thiếu.'},
  {title:'Chốt bản và xác nhận người nộp',notes:'Cùng rà tệp cuối, chọn người nộp và giữ xác nhận. Không mặc định một thành viên khác đã gửi khi nhóm chưa biết.'},
 ]},
 {id:'work-ai',category:'work',title:'Dùng AI cho phần được phép',benefit:'Bớt một công đoạn, giữ được chất lượng bản sử dụng.',when:'Có một phần học hoặc làm được phép dùng AI hỗ trợ.',outcome:'Có bản đã kiểm và sửa phù hợp mục đích thực tế.',tag:'Gợi ý rồi kiểm lại',steps:[
  {title:'Giao một phần rõ cho AI',notes:'Nêu mục đích, người đọc và dạng đầu ra. Kiểm quy định nơi học hoặc làm; chỉ chia sẻ tài liệu được phép, không đưa dữ liệu riêng hay tài liệu mật.'},
  {title:'Đối chiếu thông tin với tài liệu gốc',notes:'Mở nguồn để kiểm số, tên, trích dẫn và kết luận. Trích dẫn do AI tạo chưa phải nguồn đã xác minh; bỏ phần không kiểm được.'},
  {title:'Sửa và dùng bản mình đã đọc hiểu',notes:'Viết lại phần chưa tự nhiên, rà yêu cầu và chỉ sử dụng nội dung bạn kiểm được. Tuân thủ cách ghi nhận việc dùng AI nếu nơi học hoặc làm yêu cầu.'},
 ]},
 {id:'people-low-energy',category:'people',title:'Thu xếp một tối được nghỉ',benefit:'Lo phần thiết yếu, dời việc có thể đợi rồi nghỉ.',when:'Một ngày mệt, có vài chuyện đang giữ trong đầu.',outcome:'Điều thiết yếu đã lo, phần có thể đợi đã thu xếp.',tag:'Một tối vừa sức',photo:'/assets/mood-corner.webp',steps:[
  {title:'Chọn phần thiết yếu cho tối nay',notes:'Có thể là một bữa quen, vệ sinh hoặc đồ cho sáng mai. Chỉ giữ điều thật sự cần; không biến tối nghỉ thành buổi dọn nhà.'},
  {title:'Báo lại việc cần dời nếu có người đang chờ',notes:'Chỉ dời phần có thể đợi và nêu mốc mình đáp ứng được. Nếu không có ai bị ảnh hưởng, có thể bỏ bước này.'},
  {title:'Dừng việc chưa cần và nghỉ',notes:'Nghe nhạc, xem phim, nằm yên hoặc ngủ theo ý mình. Không cần ghi cảm xúc hay đạt thời lượng; có thể bỏ bước này khỏi kế hoạch nếu việc đánh dấu gây phiền.'},
 ]},
 {id:'people-no',category:'people',title:'Từ chối mà vẫn rõ ý',benefit:'Trả lời đúng giới hạn, không nhận thêm vì ngại.',when:'Có lời nhờ hoặc lời mời không hợp khả năng hiện tại.',outcome:'Có câu trả lời đúng giới hạn đã tự gửi khi sẵn sàng.',tag:'Rõ ý, vừa lời',tool:'message',toolLabel:'Soạn lời từ chối',steps:[
  {title:'Soạn lời nói rõ phần không nhận',notes:'Có thể viết: “Lần này mình không nhận thêm được vì có phần đã hẹn.” Nêu lý do ngắn nếu muốn, không cần bù bằng một lời hứa mới.'},
  {title:'Rà ý rồi trả lời qua kênh phù hợp',notes:'Chỉ thêm phương án khác nếu thật sự làm được và muốn làm. Bạn tự gửi khi sẵn sàng; mẫu không liên hệ người nhận thay bạn.'},
 ]},
 {id:'people-help',category:'people',title:'Nhờ giúp đúng chỗ đang kẹt',benefit:'Một câu hỏi cụ thể giúp người kia trả lời dễ hơn.',when:'Có câu hỏi hoặc đầu việc đang cần một người hỗ trợ.',outcome:'Lời nhờ đã gửi, phần cần hỗ trợ rõ và dễ trả lời.',tag:'Một yêu cầu cụ thể',photo:'/assets/mood-friends.webp',tool:'message',toolLabel:'Soạn lời nhờ hỗ trợ',steps:[
  {title:'Nêu đúng phần cần người kia xem',notes:'Gửi bối cảnh, điều đã thử và một câu hỏi rõ. Kèm đúng đoạn, ảnh hoặc tệp cần thiết; bỏ thông tin riêng không liên quan.'},
  {title:'Gửi cho người phù hợp và thống nhất cách hỗ trợ',notes:'Nêu mốc thật nếu có và để người nhận có thể hẹn lúc khác hoặc từ chối. Khi nhận phản hồi, áp dụng phần phù hợp rồi báo lại kết quả nếu cần.'},
 ]},
 {id:'people-family',category:'people',title:'Hẹn gặp, chốt được lịch',benefit:'Biến “hôm nào gặp” thành một buổi cả hai thấy tiện.',when:'Muốn gặp bạn hoặc người thân sau một thời gian bận.',outcome:'Buổi gặp có giờ, nơi và người tham gia đã xác nhận.',tag:'Có hẹn thật',photo:'/assets/mood-friends.webp',tool:'message',toolLabel:'Soạn lời rủ gặp',steps:[
  {title:'Rủ gặp với vài lựa chọn tiện',notes:'Gợi ý hoạt động và vài khoảng giờ bạn rảnh. Chọn theo mức chi, đường đi; đợi người kia nhận lời trước khi đặt chỗ.'},
  {title:'Chốt giờ, nơi và cách đến cùng nhau',notes:'Đối chiếu giờ mở và điều kiện chỗ đến nếu cần. Đặt chỗ chỉ khi cả hai đồng ý; giữ lại thông tin hẹn dễ xem.'},
  {title:'Đi buổi hẹn hoặc báo đổi khi có việc',notes:'Nếu lịch thay đổi, báo người kia sớm và cùng chọn phương án khác. Không cần giữ một buổi gặp chỉ để hoàn thành kế hoạch.'},
 ]},
 {id:'people-weekend',category:'people',title:'Đi chơi theo ý mình',benefit:'Thử một chỗ hoặc hoạt động thích, không ghép kín lịch.',when:'Có khoảng rảnh và muốn ra ngoài theo ý mình.',outcome:'Đã thử một hoạt động phù hợp sức và mức chi.',tag:'Đi vì mình muốn',photo:'/house-assets/balcony.webp',steps:[
  {title:'Chọn một chỗ mình muốn thử',notes:'Có thể nhà sách, triển lãm, quán quen, công viên hoặc workshop. Chọn vì mình thích hoặc tò mò, không cần chạy theo lịch của người khác.'},
  {title:'Kiểm thông tin thực tế và chuẩn bị cách đi',notes:'Xem giờ mở, vé hoặc đặt chỗ qua kênh của nơi đến. Tính cả đường đi và phần chi thêm; chọn phương án ở nhà nếu không còn phù hợp.'},
  {title:'Đi trải nghiệm, giữ quyền đổi kế hoạch',notes:'Mang đồ cần dùng và dành khoảng vừa với mình. Có thể rời sớm hoặc đổi hoạt động; không cần viết review hay làm đủ mọi chỗ.'},
 ]},
 {id:'digital-security',category:'digital',title:'Giữ chắc tài khoản chính',benefit:'Rà đăng nhập, quyền truy cập và đường khôi phục.',when:'Muốn xem lại email hoặc tài khoản chính của mình.',outcome:'Truy cập và cách bảo vệ, khôi phục đã được kiểm.',tag:'Email • mạng xã hội',steps:[
  {title:'Mở bảo mật, rà các lượt truy cập',notes:'Trong dịch vụ chính thức, kiểm thiết bị đăng nhập và ứng dụng được cấp quyền. Thấy truy cập lạ thì làm theo hướng dẫn của dịch vụ.'},
  {title:'Kiểm phương thức đăng nhập và xác thực bổ sung',notes:'Dùng mật khẩu riêng hoặc khoá truy cập nếu dịch vụ hỗ trợ. Kiểm hoặc bật xác thực hai bước phù hợp; với tài khoản cơ quan, theo chính sách đơn vị.'},
  {title:'Kiểm cách khôi phục và giữ dự phòng an toàn',notes:'Xác nhận email, số khôi phục thuộc về mình trong dịch vụ. Không ghi mật khẩu, OTP hay mã dự phòng vào kế hoạch này.'},
 ]},
 {id:'digital-phone',category:'digital',title:'Dọn chỗ trên điện thoại',benefit:'Xử lý nhóm chiếm chỗ, giữ được tệp còn cần.',when:'Máy báo đầy hoặc khó lưu ảnh, tải tệp mới.',outcome:'Nhóm đồ dư đã dọn, tệp cần giữ đã kiểm bản sao.',tag:'Dọn có kiểm tra',steps:[
  {title:'Xem nhóm nào đang chiếm chỗ',notes:'Mở dung lượng trong cài đặt, chọn video lớn, tệp tải dư hoặc app không dùng. Chưa rõ dữ liệu sẽ mất gì thì giữ lại để kiểm trước.'},
  {title:'Sao lưu phần cần giữ, mở thử bản sao',notes:'Kiểm tài khoản và mở thử ảnh hoặc tệp ở nơi sao lưu. Nếu cần xem khi mất mạng, giữ một bản tải phù hợp; chưa chắc bản sao đủ thì giữ bản gốc.'},
  {title:'Gỡ phần dư, kiểm lại dung lượng',notes:'Đọc cảnh báo trước khi xoá. Phân biệt xoá bản trên máy với xoá khỏi nơi đồng bộ; chỉ xử lý phần đã kiểm và xem lại dung lượng trống.'},
 ]},
 {id:'digital-papers',category:'digital',title:'Chuẩn bị đúng giấy tờ',benefit:'Theo yêu cầu nơi tiếp nhận, giảm một chuyến đi thừa.',when:'Có một thủ tục hoặc buổi hẹn giấy tờ cụ thể.',outcome:'Hồ sơ đã đối chiếu, nộp và có thông tin theo dõi.',tag:'Theo nơi tiếp nhận',photo:'/paper-assets/folio-cover.webp',steps:[
  {title:'Tra đúng thủ tục và nơi nhận',notes:'Xem kênh chính thức của cơ quan tiếp nhận: hồ sơ, cách nộp, phí và lịch hẹn nếu có. Không dùng một danh sách truyền miệng cho mọi thủ tục.'},
  {title:'Chuẩn bị và kiểm hồ sơ theo danh sách đó',notes:'So tên, thông tin và tệp; chỉ làm bản sao hoặc biểu mẫu được yêu cầu. Trong mẫu này chỉ ghi tên giấy tờ, không điền số định danh hay ảnh giấy tờ riêng.'},
  {title:'Nộp hồ sơ và giữ biên nhận hoặc mã theo dõi',notes:'Kiểm đúng kênh, địa chỉ và hẹn nếu được yêu cầu. Nếu phải bổ sung, làm theo phản hồi chính thức; không mặc định nộp là đã được duyệt.'},
 ]},
 {id:'outside-rain',category:'digital',title:'Đi hôm mưa, giữ đồ khô',benefit:'Chuẩn bị đồ và cách đi phù hợp chuyến đang cần.',when:'Cần đi học, đi làm hoặc có hẹn khi thời tiết không ổn.',outcome:'Đồ đã sẵn, chuyến đi hoặc cách đổi hẹn đã rõ.',tag:'Giữ đồ khỏi ướt',photo:'/transport-assets/commute-cover.webp',tool:'pack',toolLabel:'Rà đồ trước khi đi',steps:[
  {title:'Xem dự báo, kiểm tuyến sẽ đi',notes:'Kiểm nơi đến, giờ đi và tình hình đường thực tế. Tránh tuyến biết đang ngập hoặc nguy hiểm; đổi cách đi hoặc hẹn khi cần.'},
  {title:'Cho đồ che mưa và đồ cần khô vào túi',notes:'Chọn áo mưa hoặc ô phù hợp phương tiện. Giữ điện thoại, giấy tờ và đồ cần dùng trong cách chống ướt phù hợp.'},
  {title:'Kiểm tình hình trước lúc đi và báo thay đổi nếu có',notes:'Chừa khoảng đi phù hợp lịch thật. Nếu điều kiện không ổn, báo người đang hẹn và chọn cách khác; không cần đi chỉ để hoàn thành một bước.'},
 ]},
 {id:'outside-trip',category:'digital',title:'Soạn túi cho chuyến ngắn',benefit:'Mang theo lịch thật, đồ thiết yếu dễ lấy khi cần.',when:'Sắp về quê, ngủ ngoài vài hôm hoặc đi chơi ngắn.',outcome:'Túi đã đóng, thông tin chuyến và đồ thiết yếu đủ.',tag:'Mang đúng chuyến',photo:'/departure-assets/everyday-outfit.webp',tool:'pack',toolLabel:'Lập danh sách mang theo',steps:[
  {title:'Kiểm vé, lịch và nơi sẽ ở',notes:'Đối chiếu số ngày, hoạt động, chỗ ở, yêu cầu phương tiện và dự báo gần giờ đi. Chọn đồ theo chuyến này, không theo danh sách dài mặc định.'},
  {title:'Đóng quần áo và đồ cá nhân vừa với lịch',notes:'Chọn món dùng chung được, theo điều kiện giặt và nơi ở. Giữ giấy tờ, vé, sạc và đồ cá nhân cần thiết ở chỗ dễ lấy.'},
  {title:'Rà túi và lưu thông tin chuyến để xem khi mạng kém',notes:'Đánh dấu đồ đã cho vào túi, kiểm còn món đang sạc hay dùng dở không. Giữ thông tin riêng ở nơi phù hợp; trong mẫu chỉ ghi tên đồ cần nhớ.'},
 ]},
];

export const TASK_TEMPLATE_STARTERS=['meal-pantry','work-deadline','home-corner'] as const;
const browseFirst=['work-deadline','meal-pantry','money-month','home-corner','people-weekend','digital-security'];
export const TASK_TEMPLATE_BROWSE=[
 ...browseFirst.map(id=>TASK_TEMPLATES.find(template=>template.id===id)!),
 ...Array.from({length:5},(_,index)=>TASK_TEMPLATE_CATEGORIES.map(category=>TASK_TEMPLATES.filter(template=>template.category===category.id)[index])).flat().filter(template=>!browseFirst.includes(template.id)),
];

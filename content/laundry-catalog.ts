/** Editorial guidance checked against the linked primary sources on 2026-11-01. */
export const LAUNDRY_SOURCES={
 doseManual:{name:'Bosch · Liều và ký hiệu ngăn chất giặt',url:'https://www.bosch-home.co.uk/en/c/spotlight/blt55846b6b9ca90629'},
 filterManual:{name:'Samsung · Lọc xả và phạm vi từng model',url:'https://www.samsung.com/nz/support/home-appliances/debris-filter-cleaning/'},
 hygieneBranch:{name:'CDC · Vệ sinh và làm khô đồ giặt',url:'https://www.cdc.gov/hygiene/about/when-and-how-to-clean-and-disinfect-your-home.html'},
 labels:{name:'GINETEX · Đọc nhãn chăm sóc',url:'https://www.ginetex.net/GB/labelling/care-symbols.asp'},
 load:{name:'LG Việt Nam · Chọn mẻ và dùng máy',url:'https://www.lg.com/vn/lg-experience/goi-y-va-meo/cach-su-dung-may-giat-tu-dong/'},
 detergent:{name:'LG Việt Nam · Chất giặt và lượng đồ',url:'https://www.lg.com/vn/lg-experience/goi-y-va-meo/meo-giat-quan-ao/'},
 maintenance:{name:'LG Việt Nam · Bảo dưỡng máy',url:'https://www.lg.com/vn/lg-experience-coding/huong-dan-mua-may-giat/'},
 stains:{name:'ACI · Xử lý từng loại vết bẩn',url:'https://www.cleaninginstitute.org/cleaning-tips/clothes/stain-removal-guide'},
 bleach:{name:'ACI · Dùng chất tẩy đúng cách',url:'https://www.cleaninginstitute.org/cleaning-tips/clothes/detergents/how-use-bleach'},
 oil:{name:'Tide · Dầu mỡ bám trên vải',url:'https://tide.com/en-us/how-to-wash-clothes/how-to-remove-stains/grease-stains'},
 coffee:{name:'Tide · Kiểm tra vết cà phê trước khi sấy',url:'https://tide.com/en-us/how-to-wash-clothes/how-to-remove-stains/coffee-stains'},
 ink:{name:'Tide · Các loại mực và thử độ bền màu',url:'https://tide.com/en-us/how-to-wash-clothes/how-to-remove-stains/ink-stains'},
 odor:{name:'Electrolux Việt Nam · Mùi ẩm và cặn giặt',url:'https://www.electrolux.vn/blog/cach-khu-mui-hoi-quan-ao/'},
 drying:{name:'Electrolux Việt Nam · Phơi trong mùa ẩm',url:'https://www.electrolux.vn/blog/cach-lam-quan-ao-nhanh-kho/'},
 wool:{name:'Woolmark · Giặt đồ len',url:'https://www.woolmark.com/vi/care/how-to-wash-wool-sweater/'},
 woolDry:{name:'Woolmark · Phơi đồ len',url:'https://www.woolmark.com/care/how-to-dry-wool/'},
 basics:{name:'ACI · Đọc liều trên đúng sản phẩm giặt',url:'https://www.cleaninginstitute.org/cleaning-tips/clothes/laundry-basics'},
 sorting:{name:'UNIQLO Việt Nam · Tách màu và đọc nhãn',url:'https://www.uniqlo.com/vn/vi/special-feature/sustainability/repair-your-lifewear/product-care-label'},
 sports:{name:'Nike · Chăm đồ tập và vải co giãn',url:'https://www.nike.com/a/take-care-workout-clothes'},
 denim:{name:'Levi’s · Chăm và giặt denim',url:'https://help.levi.com/hc/en-us/articles/15463553339917-Denim-care-and-washing'},
 printing:{name:'VisualPrint · Chăm đồ có hình in',url:'https://visualprint.nl/en/care-instructions/'},
 routine:{name:'ACI · Khi nào cần giặt lại',url:'https://www.cleaninginstitute.org/cleaning-tips/clothes/laundry-basics/do-i-need-wash'},
 bedding:{name:'Samsung Việt Nam · Giặt chăn và dùng máy',url:'https://www.samsung.com/vn/home-appliances/faq-washer/'},
 silk:{name:'UNIQLO · Chăm đồ lụa theo nhãn',url:'https://faq-eu.uniqlo.com/articles/en_US/Knowledge/Silky-Care-Guide-EU'},
 door:{name:'Samsung Việt Nam · Cửa máy đang khoá',url:'https://www.samsung.com/vn/support/home-appliances/how-can-i-open-the-door-of-my-washing-machine-during-operation/'},
 drainHelp:{name:'Samsung · Máy không xả nước',url:'https://www.samsung.com/us/support/troubleshoot/TSG10007110/'},
 fillHelp:{name:'Samsung · Kiểm tra cấp / xả nước',url:'https://www.samsung.com/my/support/home-appliances/what-to-do-when-my-washing-machine-does-not-fill-up-or-drain/'},
 spinHelp:{name:'Samsung · Máy không vắt',url:'https://www.samsung.com/uk/support/home-appliances/what-to-do-if-your-washing-machine-is-not-spinning/'},
 lintHelp:{name:'LG · Khăn giấy và xơ bám đồ',url:'https://www.lg.com/us/support/help-library/lg-front-load-washing-machine-foreign-objects-there-are-foreign-objects-stuck-on-the-laundry-CT10000012-20154629490059'},
 lintSort:{name:'Whirlpool · Tách đồ dễ bám / nhả xơ',url:'https://producthelp.whirlpool.com/Laundry/Washers/Top_Load_Washer/Cleaning_Performance/Lint_on_Clothing'},
 lintRemove:{name:'Whirlpool · Gỡ xơ rời bằng cây lăn bụi',url:'https://www.whirlpool.com/blog/washers-and-dryers/how-to-remove-lint-from-clothes.html'},
 dryerUse:{name:'Electrolux Việt Nam · Sấy theo nhãn và tải máy',url:'https://www.electrolux.vn/blog/cach-su-dung-may-say-quan-ao/'},
} as const;
export type LaundrySourceId=keyof typeof LAUNDRY_SOURCES;
export const LAUNDRY_TOOLS=[
 {id:'plan',title:'Món này giặt thế nào?',note:'Tra theo nhóm đồ, nhãn và cách giặt bạn đang dùng.',tag:'CHỌN CÁCH GIẶT',tone:'sky'},
 {id:'stains',title:'Cứu vết bẩn',note:'14 tình huống, có bước làm và điểm dừng.',tag:'XỬ LÝ NGAY',tone:'peach'},
 {id:'labels',title:'Đọc nhãn giặt',note:'14 ký hiệu dễ nhầm khi giặt, sấy, ủi.',tag:'XEM TRƯỚC KHI LÀM',tone:'lilac'},
 {id:'dry',title:'Phơi mùa mưa',note:'Chọn cách phơi cho chỗ ở của bạn.',tag:'PHÒNG TRỌ · BAN CÔNG',tone:'sage'},
 {id:'machine',title:'Máy sạch, đồ đỡ hôi',note:'Máy riêng, máy dùng chung và lỗi hay gặp.',tag:'CHĂM MÁY',tone:'sky'},
 {id:'service',title:'Mang đồ ra tiệm',note:'Tính phí, đếm món và chuẩn bị lời dặn.',tag:'TÍNH TRƯỚC KHI GỬI',tone:'lilac'},
 {id:'mix',title:'Giặt chung được không?',note:'Đối chiếu hai món trước khi ghép thành mẻ.',tag:'TÁCH ĐÚNG · BỚT LEM MÀU',tone:'sky'},
 {id:'dose',title:'Đong nước giặt',note:'Lấy liều từ chai đang dùng, đổi ml sang nắp và tính phí mỗi mẻ.',tag:'ĐÚNG LIỀU · ĐỠ LÃNG PHÍ',tone:'sage'},
 {id:'care',title:'Chăm đúng từng món',note:'8 nhóm đồ hay dùng, mỗi nhóm có cách làm và điều cần tránh.',tag:'TỦ ĐỒ ĐI HỌC · ĐI LÀM',tone:'peach'},
 {id:'receipts',title:'Phiếu gửi & nhận đồ',note:'Ghi lại món đã gửi, đối chiếu món nhận và giữ lời dặn.',tag:'ĐẾM LÚC GỬI · KIỂM LÚC NHẬN',tone:'lilac'},
 {id:'urgent',title:'Cần đồ mặc gấp',note:'Chọn theo tình trạng thật, biết bước nên làm và khi cần đồ dự phòng.',tag:'ĐI HỌC · ĐI LÀM · CÓ HẸN',tone:'peach'},
 {id:'rescue',title:'Máy dừng giữa chừng',note:'Cửa khoá, không cấp / xả nước, không vắt hoặc mất điện.',tag:'XEM DẤU HIỆU · BÁO ĐÚNG VIỆC',tone:'sky'},
 {id:'compare',title:'Máy chung hay tiệm?',note:'So tổng chi phí cho cùng một mẻ đồ bằng giá thật bạn nhập.',tag:'TÍNH CẢ PHÍ CÒN THIẾU',tone:'sage'},
] as const;
export type LaundryPanel=typeof LAUNDRY_TOOLS[number]['id']|'sources';
export const LAUNDRY_FABRICS=[['daily','Áo quần thường ngày'],['printed','Áo in hình'],['denim','Quần jean / denim'],['sport','Đồ thể thao'],['wool','Len / đồ đan'],['delicate','Lụa / đồ mỏng dễ hỏng'],['towels','Khăn tắm'],['bedding','Ga / vỏ gối']] as const;
export const LAUNDRY_LABELS=[['unknown','Chưa đọc được nhãn'],['machine','Nhãn cho giặt máy'],['hand','Nhãn yêu cầu giặt tay'],['no-water','Nhãn cấm giặt nước']] as const;
export const LAUNDRY_COLORS=[['light','Trắng / sáng màu'],['dark','Tối màu, đã giặt trước đó'],['new','Mới mua / chưa biết có ra màu']] as const;
export const LAUNDRY_MACHINES=[['front','Máy cửa ngang'],['top','Máy cửa trên'],['shared','Máy chung ở trọ / KTX'],['hand','Giặt bằng tay']] as const;
export const LAUNDRY_SYMBOLS=[
 {id:'wash30',name:'Chậu có số 30',meaning:'Giặt tối đa 30°C; không phải bắt buộc giặt ở 30°C.',kind:'wash',detail:'30'},
 {id:'mild',name:'Một gạch dưới chậu',meaning:'Giặt nhẹ, giảm lượng đồ và chọn chế độ nhẹ.',kind:'wash',detail:'bar'},
 {id:'very-mild',name:'Hai gạch dưới chậu',meaning:'Giặt rất nhẹ; không dùng chu trình mạnh.',kind:'wash',detail:'double'},
 {id:'hand',name:'Bàn tay trong chậu',meaning:'Giặt tay theo nhãn; không tự thay bằng chế độ máy.',kind:'hand',detail:''},
 {id:'no-water',name:'Chậu bị gạch chéo',meaning:'Không giặt nước. Hỏi nơi chăm đồ chuyên nghiệp.',kind:'wash',detail:'cross'},
 {id:'bleach',name:'Tam giác trống',meaning:'Có thể tẩy khi chất tẩy phù hợp với món đồ.',kind:'bleach',detail:''},
 {id:'oxygen',name:'Tam giác có hai vạch',meaning:'Chỉ tẩy oxy; không dùng tẩy clo / Javel.',kind:'bleach',detail:'oxygen'},
 {id:'no-bleach',name:'Tam giác bị gạch chéo',meaning:'Không dùng chất tẩy, kể cả tẩy oxy.',kind:'bleach',detail:'cross'},
 {id:'low-dry',name:'Vuông, tròn và một chấm',meaning:'Sấy nhiệt thấp theo nhãn và hướng dẫn máy.',kind:'dryer',detail:'dot'},
 {id:'no-dry',name:'Vuông có tròn bị gạch',meaning:'Không sấy lồng. Xem chỉ dẫn phơi kèm theo.',kind:'dryer',detail:'cross'},
 {id:'flat',name:'Vuông có vạch ngang',meaning:'Phơi nằm ngang trên mặt thoáng.',kind:'flat',detail:''},
 {id:'shade',name:'Vạch chéo ở góc vuông',meaning:'Phơi trong bóng râm; xem thêm tư thế phơi.',kind:'shade',detail:''},
 {id:'no-iron',name:'Bàn ủi bị gạch chéo',meaning:'Không là / ủi món đồ này.',kind:'iron',detail:'cross'},
 {id:'professional',name:'Vòng tròn có P / F / W',meaning:'Chỉ dẫn cho tiệm chuyên nghiệp, không phải công thức dùng dung môi tại nhà.',kind:'professional',detail:'P'},
] as const;
export type LaundrySymbol=typeof LAUNDRY_SYMBOLS[number];
export type LaundryGuide={id:string;title:string;category:'Ăn uống'|'Đi lại'|'Sau khi giặt';hint:string;steps:string[];avoid:string;stop:string;sources:LaundrySourceId[]};
export const LAUNDRY_STAINS:LaundryGuide[]=[
 {id:'oil',title:'Dầu ăn, mỡ thức ăn',category:'Ăn uống',hint:'Vết sẫm, hơi trong, dính dầu.',steps:['Dùng giấy trắng thấm phần dầu dư, không miết lan ra.','Thoa nước giặt được phép dùng trực tiếp lên vết; chờ đúng thời gian trên chai.','Giặt theo nhãn áo với đúng liều chất giặt; đừng tăng liều cho cả mẻ.','Soi lại vết trước khi sấy / ủi. Còn vết dầu: chưa dùng nhiệt, xem lại hướng dẫn xử lý.'],avoid:'Không đổ nước rửa chén vào máy giặt để xử lý cả mẻ.',stop:'Dừng nếu vùng thử bị bạc màu hoặc vải thay đổi bề mặt.',sources:['oil']},
 {id:'coffee',title:'Cà phê, trà, trà sữa',category:'Ăn uống',hint:'Xử lý cả phần sữa / đường nếu có.',steps:['Thấm nước dư bằng khăn trắng, không chà lan.','Xả nước mát qua chỗ bẩn.','Dùng nước giặt hoặc chất xử lý được nhãn cho phép; chờ theo hướng dẫn trên chai.','Giặt lại. Còn quầng: chưa sấy / ủi; không thử tẩy liên tiếp.'],avoid:'Không chà lan ra vùng sạch.',stop:'Vải nhạy màu hoặc không rõ nhãn: hỏi tiệm trước.',sources:['stains','coffee']},
 {id:'blood',title:'Vết máu mới',category:'Đi lại',hint:'Làm trước khi vết khô lại.',steps:['Xả hoặc ngâm vết mới trong nước lạnh.','Giặt theo nhãn bằng chất giặt phù hợp.','Kiểm tra trước khi sấy / ủi. Máu đã khô không dùng hướng dẫn vết mới này.'],avoid:'Không dùng nước nóng để xử lý vết máu mới.',stop:'Đồ không giặt nước được: đem tiệm.',sources:['stains']},
 {id:'mud',title:'Bùn bắn khi đi mưa',category:'Đi lại',hint:'Bùn khác với vết đồ uống.',steps:['Để bùn khô, phủi nhẹ đất rời.','Xử lý phần còn lại bằng nước giặt dùng được trực tiếp trên vải; chờ theo nhãn chai.','Giặt theo nhãn. Còn vết: chưa sấy / ủi, xem lại cách xử lý thay vì chà mạnh.'],avoid:'Không vò bùn ướt lan rộng.',stop:'Không chải mạnh đồ mỏng.',sources:['stains']},
 {id:'sauce',title:'Nước sốt, tương, đồ ăn',category:'Ăn uống',hint:'Còn phần thức ăn bám trên áo.',steps:['Gỡ phần thức ăn, xả mát từ mặt sau vết.','Xử lý trước bằng nước giặt phù hợp, rồi giặt lại.'],avoid:'Không ủi khi còn vết.',stop:'Màu lan hoặc vải đổi khác: dừng.',sources:['stains']},
 {id:'ink',title:'Mực bút bi / bút lông',category:'Đi lại',hint:'Mỗi loại mực cần cách xử lý khác nhau.',steps:['Lót giấy trắng dưới vết, thấm mực dư; không vò.','Xác định loại mực và kiểm tra nhãn. Chỉ dùng chất xử lý ghi rõ phù hợp loại vải, thử chỗ khuất trước.','Mực không rõ loại hoặc đồ có giá trị: mang tiệm, nói rõ những chất đã thử.'],avoid:'Không tự đổ axeton, cồn hoặc nước tẩy lên đồ khi chưa biết vải.',stop:'Dừng ngay nếu khăn thử dính màu của áo. Không sấy để cố làm mực bay đi.',sources:['ink']},
 {id:'collar',title:'Cổ áo, tay áo bám bẩn',category:'Sau khi giặt',hint:'Bẩn tập trung, giặt cả mẻ vẫn còn.',steps:['Xử lý đúng vùng bằng chất giặt dùng được trên vải.','Giặt theo nhãn, xem lại trước khi ủi.'],avoid:'Không chà cứng làm sờn cổ áo.',stop:'Bề mặt xơ hoặc màu nhạt đi: dừng.',sources:['stains']},
 {id:'transfer',title:'Áo bị lem màu sau giặt',category:'Sau khi giặt',hint:'Áo sáng nhận màu từ món khác.',steps:['Tách món bị lem và món ra màu khỏi mẻ.','Đọc cả nhãn vải lẫn chất xử lý lem màu trước khi dùng.','Nếu đồ màu, đồ mỏng hoặc không rõ vải, hỏi tiệm trước khi thử tẩy.'],avoid:'Không dùng Javel chỉ vì áo trông gần màu trắng.',stop:'Tẩy có thể làm mất cả màu gốc; không có cách chắc chắn cứu mọi món.',sources:['bleach','labels']},
 {id:'odor',title:'Giặt rồi vẫn có mùi ẩm',category:'Sau khi giặt',hint:'Đồ để lâu trong máy hoặc phơi chậm khô.',steps:['Sờ cạp, túi và đường may: nếu còn ẩm, chưa cất vào tủ.','Giặt lại theo nhãn với đúng liều chất giặt; không tăng nước xả để che mùi.','Lấy đồ ra khi máy kết thúc, phơi cách nhau ở chỗ có luồng khí.','Mẻ nào cũng có mùi: kiểm tra lồng, ngăn giặt và cặn bám; vệ sinh theo sách máy.'],avoid:'Không cất đồ còn ẩm ở cạp, túi hoặc đường may dày.',stop:'Nếu vải đã mục hoặc có nhiều đốm mốc, hỏi nơi chăm đồ trước khi tiếp tục.',sources:['odor']},
 {id:'residue',title:'Vệt trắng / cặn trên đồ tối',category:'Sau khi giặt',hint:'Có thể là cặn giặt, chưa phải bạc màu.',steps:['Xem lại liều, loại chất giặt và lượng đồ của mẻ vừa rồi.','Nếu nhãn cho phép, xả lại và quan sát khi khô.','Mẻ sau đo theo nắp / vạch của đúng sản phẩm; không ước bằng nắp chai khác.'],avoid:'Không cho thêm chất giặt để chữa cặn.',stop:'Vệt không đổi sau xả có thể là mất màu; đừng tẩy thử liên tiếp.',sources:['detergent']},
 {id:'mildew',title:'Đốm mốc / thâm kim',category:'Sau khi giặt',hint:'Khác với chỉ có mùi ẩm.',steps:['Để riêng, kiểm tra nhãn trước khi chọn chất xử lý.','Nếu dùng chất tẩy, chỉ dùng loại được cả vải và sản phẩm cho phép.'],avoid:'Không trộn các chất tẩy.',stop:'Vải mốc nặng có thể không cứu được.',sources:['stains','bleach']},
 {id:'shrink',title:'Áo len co / giãn sau giặt',category:'Sau khi giặt',hint:'Đừng thử thêm nhiệt để sửa form.',steps:['Ngừng sấy nóng và vắt xoắn.','Đỡ toàn bộ thân áo; chỉnh nhẹ về dáng tự nhiên, phơi nằm ngang nếu nhãn cho phép.','Đồ đã co rõ: nhờ nơi chăm đồ đánh giá; không có mẹo chắc chắn trả về kích thước cũ.'],avoid:'Không kéo mạnh cổ, vai hoặc ngâm thêm theo mẹo chưa kiểm chứng.',stop:'Vải bị xù, dính bết hoặc biến dạng: ngừng thử tại nhà.',sources:['wool','woolDry']},
 {id:'tissue',title:'Khăn giấy vụn bám cả mẻ',category:'Sau khi giặt',hint:'Nhìn như bụi trắng, còn mảnh giấy trong túi.',steps:['Lấy đồ ra khi máy đã kết thúc; nhặt mảnh giấy lớn khỏi túi và lồng.','Làm khô theo nhãn, đặt đồ trên mặt phẳng rồi lăn nhẹ bằng cây lăn bụi dành cho quần áo; thử chỗ khuất trước.','Mảnh giấy còn trong máy: làm sạch phần người dùng được phép theo sách máy trước mẻ tiếp theo.'],avoid:'Không đổ thêm nước giặt để mong giấy tan hết, không chạy sấy chỉ để gỡ giấy khi nhãn chưa cho phép.',stop:'Xơ không rời mà kéo theo sợi vải: ngừng giật / chà. Máy xả kém thì chuyển sang kiểm tra máy.',sources:['lintHelp','lintSort','lintRemove']},
 {id:'lint',title:'Xơ bám hay áo bị xù lông?',category:'Sau khi giặt',hint:'Xơ rời khác với hạt xù còn dính vào sợi áo.',steps:['Xem gần bề mặt: xơ nằm rời trên áo có thể là từ khăn / giấy; hạt dính chặt có thể là sợi áo xù lên.','Với xơ rời, đặt đồ khô trên mặt phẳng và thử cây lăn bụi quần áo ở chỗ khuất rồi lăn nhẹ. Không kéo hạt còn dính vào áo.','Mẻ sau tách khăn bông khỏi đồ dễ bắt xơ; để đồ có chỗ chuyển động trong lồng.'],avoid:'Không dùng dao cạo hoặc giật mạnh để chữa mọi loại xơ / xù.',stop:'Bề mặt bị mỏng, móc sợi hoặc thủng: dừng, hỏi nơi bán / nơi chăm đồ.',sources:['lintHelp','lintSort','lintRemove']},
];

export const LAUNDRY_MACHINE_CHECKS={
 front:{title:'Máy cửa ngang',items:['Đọc mục vệ sinh của đúng mã máy.','Lấy hết quần áo khỏi lồng.','Vệ sinh ngăn giặt, mép gioăng theo hướng dẫn.','Chạy chương trình vệ sinh với đúng sản phẩm / liều được hãng cho phép.','Lau khô, để máy thoáng khi an toàn với trẻ nhỏ và thú cưng.']},
 top:{title:'Máy cửa trên',items:['Đọc hướng dẫn của đúng mã máy.','Để trống lồng.','Làm sạch bộ lọc xơ vải tháo được theo sách máy.','Chạy chế độ vệ sinh theo chỉ dẫn của hãng.','Lau mép lồng, nắp và để thoáng khi an toàn.']},
 shared:{title:'Máy chung ở trọ / KTX',items:['Xem lồng trống, không còn đồ / vật lạ.','Kiểm tra mức bẩn, mùi và ngăn giặt trước khi dùng.','Đọc nội quy: giờ dùng, loại chất giặt, lượng đồ tối đa.','Nếu máy bẩn hoặc bất thường, báo người quản lý trước.','Chỉ tự làm phần vệ sinh người dùng được phép; không tháo máy chung.']},
} as const;
export const LAUNDRY_MACHINE_ISSUES=[
 {id:'foam',title:'Bọt nhiều, giặt lâu bất thường',action:'Kiểm tra đúng loại chất giặt và liều. Làm theo hướng dẫn máy về xả / xử lý bọt; không thêm nước xả hay chất tẩy.',source:'detergent'},
 {id:'smell',title:'Máy có mùi, đồ bị ám mùi',action:'Kiểm tra lồng và ngăn giặt. Vệ sinh phần người dùng được phép theo sách máy; nếu còn mùi, nhờ quản lý hoặc kỹ thuật kiểm tra.',source:'maintenance'},
 {id:'drawer',title:'Ngăn I, II, bông hoa là gì?',action:'II thường là giặt chính; I là giặt sơ; bông hoa là nước xả. Xem sách máy và không vượt vạch MAX.',source:'load'},
 {id:'load',title:'Đồ nhồi chặt, giặt không sạch',action:'Chia mẻ và dùng mức tải của đúng chương trình; số kg trên máy không áp dụng cho mọi chế độ. Chăn quá cồng kềnh nên hỏi tiệm.',source:'load'},
 {id:'filter',title:'Muốn mở lọc / tháo bộ phận',action:'Tra đúng mã máy trước. Không mở lọc khi máy đang chạy hoặc nước còn nóng; phần không được sách hướng dẫn thì nhờ kỹ thuật.',source:'maintenance'},
] as const;
export const LAUNDRY_SERVICE_CHECKS=['Hỏi cách cân, số kg tối thiểu và cách làm tròn kg.','Hỏi phí riêng cho chăn, áo khoác, sấy, giao nhận.','Chụp / đếm món, báo vết bẩn và chỗ đã sờn trước khi giao.','Dặn tách đồ dễ ra màu; đưa nhãn của đồ cần chăm riêng.','Chốt ngày nhận và xin báo giá trước khi tẩy hay xử lý thêm.'];

/** Short editorial support for persisted real runs. Checked 01/11/2026; not machine certification. */
export const LAUNDRY_FLOW_GUIDES=[
 {id:'sort',title:'Cùng màu vẫn cần cùng cách chăm',body:'Đọc nhãn của từng món. Món chỉ giặt tay hoặc cấm giặt nước không vào máy chỉ vì đã có túi. Món mới có thể ra màu nên để riêng khi chưa rõ; một lần xả không xác nhận bền màu.',sources:['labels','sorting']},
 {id:'bags',title:'Túi vừa với món',body:'Túi mềm giúp giữ món nhỏ. Món có dây cần khoảng trống phù hợp; món có form cần được đỡ, không ép gập. Túi không thay hướng dẫn trên nhãn hoặc tải của chương trình.',sources:['labels','load']},
 {id:'dose',title:'Đọc liều, nhận đúng ngăn',body:'Đối chiếu tải, độ bẩn và độ cứng nước theo nhãn chai. I thường là giặt sơ, II giặt chính, hình hoa là nước xả; tra đúng sách máy vì vị trí có thể khác. Vạch MAX không phải liều luôn cần dùng.',sources:['doseManual']},
 {id:'dry',title:'Khô rồi mới xem bước cất',body:'Đỡ và phơi phẳng đồ len dệt kim theo nhãn để tránh giãn khi còn nặng nước. Kiểm tra riêng từng món; nếu còn vết, còn ẩm hoặc cần chăm thì giữ việc đó trước khi cất.',sources:['woolDry','labels']},
 {id:'care',title:'Chăm đúng máy đang dùng',body:'Việc sau mẻ, vệ sinh lồng và xử lý lọc là ba việc riêng. Chưa rõ model không áp một cách tháo lọc hoặc một lịch chung. Máy dùng chung: trao đổi với quản lý. Theo sách máy về điện, nước nóng và cách lắp lại.',sources:['filterManual']},
 {id:'hygiene',title:'Khi đồ cần vệ sinh riêng',body:'Để món có yêu cầu vệ sinh đặc biệt ngoài gợi ý ghép thông thường. Theo nhãn đồ, sản phẩm và hướng dẫn phù hợp hoàn cảnh; làm khô hoàn toàn. Ứng dụng không tự đưa liều khử khuẩn hay thu thập chi tiết sức khoẻ.',sources:['hygieneBranch']},
] as const;

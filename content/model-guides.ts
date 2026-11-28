export type ModelGuideKind='laundry'|'wardrobe'|'packing';
export type ModelGuideStep={label:string;title:string;text:string;why:string};
export type ModelGuideLesson={id:string;kind:ModelGuideKind;title:string;short:string;context:string;scope:string;scene:'season'|'putaway'|'drawer'|'cycle'|'dose'|'hang'|'store'|'outfit'|'access'|'fold'|'arrival';steps:ModelGuideStep[];sources:string[];additionalTools?:{label:string;target:string}[];tool:{label:string;target:string}};
export const MODEL_GUIDE_SOURCES:Record<string,{name:string;url:string}>={
 drawer:{name:'Samsung · Các ngăn chất giặt',url:'https://www.samsung.com/uk/support/home-appliances/how-do-i-use-the-detergent-drawer-compartments-in-my-washing-machine/'},
 dose:{name:'Samsung · Dùng chất giặt',url:'https://www.samsung.com/us/support/answer/ANS10001018/'},
 cycle:{name:'Samsung · Chu trình và cài đặt',url:'https://www.samsung.com/us/support/answer/ANS10001016/'},
 wool:{name:'Woolmark · Chăm và cất đồ len',url:'https://www.woolmark.com/care/care-for-wool/'},
 pack:{name:'REI · Tổ chức hành lý',url:'https://www.rei.com/learn/expert-advice/traveling-light.html'},
};
export const MODEL_GUIDE_CHECKED='21/10/2026';
export const MODEL_GUIDE_LESSONS:ModelGuideLesson[]=[
 {id:'washer-drawer',kind:'laundry',scene:'drawer',title:'Chất giặt cho vào đâu?',short:'Nhận đúng ngăn',context:'Ví dụ máy cửa trước · ngăn đong thủ công',scope:'Vị trí các khoang thay đổi theo máy. Đối chiếu tên/ký hiệu trên máy của bạn; ngăn tự cấp dùng cách nạp riêng.',sources:['drawer'],tool:{label:'Đong lượng theo chai',target:'dose'},steps:[
  {label:'Giặt chính',title:'Chất giặt dùng cho lượt giặt chính',text:'Khoang ký hiệu II đang được đánh dấu là ngăn giặt chính trong sơ đồ mẫu. Chạm từng khoang để nhận diện.',why:'Tìm đúng tên/ký hiệu trên máy thật trước khi đổ. Không lấy vị trí bên trái của sơ đồ làm quy tắc cho mọi máy.'},
  {label:'Nước xả',title:'Nước xả có khoang riêng',text:'Khoang nhỏ có vạch MAX trong ví dụ dành cho nước xả. Đong theo sản phẩm và không vượt vạch.',why:'MAX là giới hạn chứa của khoang, không phải lượng luôn cần dùng cho mỗi mẻ.'},
  {label:'Giặt sơ',title:'Ngăn dành cho bước giặt sơ',text:'Khoang còn lại phục vụ bước giặt sơ khi chương trình và hướng dẫn của máy có dùng bước này.',why:'Không cần đổ chất giặt vào cả hai ngăn chỉ vì nhìn thấy hai khoang.'},
  {label:'Máy của tôi',title:'Nhận diện trước khi dùng',text:'Tìm khoang giặt chính, nước xả và giặt sơ bằng tên/ký hiệu. Nếu máy tự cấp, xem hướng dẫn nạp của đúng máy.',why:'Một số ngăn là bình chứa cho nhiều lần giặt. Cách nạp của chúng khác ngăn đong từng mẻ.'},
 ]},
 {id:'washer-cycle',kind:'laundry',scene:'cycle',title:'Giặt, giũ, vắt hay sấy?',short:'Hiểu từng giai đoạn',context:'Minh hoạ nguyên lý · không phải chu trình máy thật',scope:'Máy giặt không có chức năng sấy vẫn cần phơi hoặc dùng máy sấy phù hợp nhãn đồ.',sources:['cycle'],tool:{label:'Xem cách phơi phù hợp',target:'dry'},steps:[
  {label:'Giặt',title:'Nước, chất giặt và chuyển động',text:'Hình cho thấy đồ được đảo trong nước có chất giặt. Đây là bước làm sạch của ví dụ.',why:'Tên và cách chạy chương trình khác nhau giữa các máy; không suy thời gian thật từ chuyển động minh hoạ.'},
  {label:'Giũ',title:'Đưa chất giặt còn lại ra khỏi đồ',text:'Nước giũ thay phần nước giặt. Quan sát nước trong hơn và các mũi tên đổi nước.',why:'Giũ và vắt làm những việc khác nhau; chỉ vắt không thay cho lượt giũ cần thiết.'},
  {label:'Vắt',title:'Quay để giảm lượng nước trong vải',text:'Lồng quay, nước được đưa ra ngoài. Sau bước này, quần áo vẫn có thể còn ẩm.',why:'Đồ đã vắt chưa đồng nghĩa khô để cất. Tốc độ vắt phải phù hợp nhãn và hướng dẫn máy.'},
  {label:'Làm khô',title:'Phơi hoặc sấy theo nhãn',text:'Ví dụ chuyển sang giá phơi; lựa chọn sấy chỉ áp dụng khi thiết bị và nhãn đồ cho phép.',why:'Sấy là chức năng riêng. Không kéo dài bước vắt để coi như đã sấy đồ.'},
 ]},
 {id:'washer-dose',kind:'laundry',scene:'dose',title:'Nhiều chất giặt hơn có tốt?',short:'Hiểu liều và vạch MAX',context:'Ví dụ minh hoạ · không suy liều từ số món',scope:'Chọn đúng loại chất giặt cho máy. Lượng dùng lấy từ hướng dẫn của chai cho mẻ tương ứng, không từ hình bọt.',sources:['dose'],tool:{label:'Tính ml và số nắp',target:'dose'},steps:[
  {label:'Đọc chai',title:'Tìm lượng dành cho mẻ đang giặt',text:'Đọc mức dùng trên bao bì, xét đúng điều kiện mà sản phẩm nêu. Chưa có thông tin thì chưa tự đặt ra số ml.',why:'Hai sản phẩm có thể khác độ đậm đặc. Một nắp của chai này không phải một nắp của mọi chai.'},
  {label:'Đong',title:'Dùng nắp có vạch hoặc cốc đong',text:'Khi đã biết lượng ml và sức chứa nắp, công cụ đong sẽ giúp đổi sang số nắp đầy và phần còn lại.',why:'Một nắp không có vạch hoặc chưa biết dung tích không đủ để quy đổi chính xác.'},
  {label:'Dùng dư',title:'Đừng tăng liều chỉ để mong sạch hơn',text:'Bọt trong hình chỉ minh hoạ việc dùng dư. Chất giặt dư có thể để lại tích tụ trong máy.',why:'Lượng bọt nhìn thấy không phải phép đo độ sạch. Theo lượng trên sản phẩm thay vì đổ thêm theo cảm giác.'},
  {label:'MAX',title:'Vạch giới hạn không phải liều chung',text:'Dù cần dùng lượng nào, không vượt MAX của khoang. Đối chiếu hướng dẫn máy nếu lượng đã chọn không phù hợp khoang.',why:'Giới hạn khoang và liều cho mẻ là hai thông tin cần kiểm tra riêng.'},
 ]},
 {id:'closet-hang',additionalTools:[{label:'Xem nhãn của món trong tủ',target:'label'}],kind:'wardrobe',scene:'hang',title:'Áo này treo hay gấp?',short:'Giữ form theo loại đồ',context:'Ví dụ đồ len · dệt kim và dệt thoi',scope:'Hình biến dạng chỉ giải thích nguyên lý. Nhãn và kết cấu món thật quyết định cách chăm; không áp một cách cho mọi chất liệu.',sources:['wool'],tool:{label:'Mở tủ đồ của bạn',target:'closet'},steps:[
  {label:'Nhận diện',title:'Cùng là len, cách cất có thể khác',text:'Chọn áo len dệt kim hoặc áo khoác len dệt thoi trong hình để đối chiếu hai cách cất.',why:'Kết cấu món đồ quan trọng. Chỉ nhìn màu hoặc tên “áo len” chưa đủ để chọn cách treo.'},
  {label:'Treo',title:'Chú ý lực kéo ở thân và vai áo dệt kim',text:'Mũi tên cho thấy phần thân kéo xuống và điểm tì ở vai trong ví dụ treo áo len dệt kim.',why:'Với ví dụ này, ưu tiên gấp nhẹ để cất. Hình không dự báo mức giãn của áo thật.'},
  {label:'Gấp',title:'Đỡ áo trên mặt phẳng rồi gấp nhẹ',text:'Đặt phẳng, gập tay và hai bên vào trong, rồi gấp thân vừa ngăn. Tránh ép áo thành khối quá chặt.',why:'Bề mặt ngăn đỡ món đồ thay vì để toàn bộ trọng lượng dồn lên móc.'},
  {label:'Đối chiếu',title:'Đồ dệt thoi có cách treo phù hợp',text:'Áo khoác len dệt thoi trong ví dụ được treo bằng móc có dáng hoặc đệm phù hợp.',why:'Không suy “mọi đồ len đều phải gấp”. Quay lại nhãn và kết cấu của món bạn đang có.'},
 ]},
 {id:'closet-store',kind:'wardrobe',scene:'store',title:'Lấy áo mà không bới cả chồng',short:'Gấp và chia nhóm dễ lấy',context:'Ví dụ áo thun khô · một ngăn kéo nhỏ',scope:'Đây là phương án bố trí để thử với ngăn của bạn. Chọn cách cất phù hợp chất liệu và kích thước thực tế.',sources:[],tool:{label:'Xem các món trong tủ',target:'closet'},steps:[
  {label:'Xếp chồng',title:'Món nằm dưới cần mở nhiều lớp',text:'Chạm chiếc áo ở giữa chồng. Hình tách những lớp phía trên để thấy đường lấy món đó.',why:'Nếu thường lấy nhiều món ở giữa, một chồng cao khiến bạn phải sắp lại nhiều hơn.'},
  {label:'Gấp gọn',title:'Tạo một hình gấp vừa ngăn',text:'Với áo thun mẫu: đặt phẳng, gập hai bên và tay vào trong, gấp thân thành đoạn vừa ngăn.',why:'Giữ cách gấp đủ nhẹ. Không cố ép mọi loại áo theo đúng kích thước của ví dụ.'},
  {label:'Chia nhóm',title:'Thử đặt thành các nhóm thấp',text:'Chọn một áo trong nhóm nhỏ. Mỗi nhóm ít lớp hơn và nhìn thấy được phần nhận diện của từng món.',why:'Có thể dùng khoảng chia hoặc hộp sẵn có; không cần mua một bộ hộp mới để bắt đầu.'},
  {label:'Lấy thử',title:'Lấy một món rồi cất lại',text:'Kéo hộp mở ra để nhìn nhóm phía sau, lấy thử rồi đẩy lại. Chọn chiều cao hộp và đường kéo phù hợp ngăn thật.',why:'Một phương án dễ lấy với ngăn này có thể không hợp ngăn khác. Điều chỉnh theo lần dùng thử.'},
 ]},
 {id:'closet-outfit',kind:'wardrobe',scene:'outfit',title:'Một chiếc quần, ba cách mặc',short:'Đổi từng món, hiểu cách ghép',context:'Ba bản phối tham khảo · cùng quần xanh navy',scope:'Đối chiếu yêu cầu nơi đến và độ thoải mái khi mặc thật. Minh hoạ không đánh giá độ vừa trên cơ thể.',sources:[],tool:{label:'Mở Phối đồ để thử',target:'mix'},steps:[
  {label:'Giữ quần',title:'Bắt đầu từ một món bạn muốn giữ',text:'Cả ba ví dụ đều dùng cùng quần navy. Các thay đổi sau đây nằm ở áo, giày, túi hoặc lớp ngoài.',why:'Giữ một món giúp bạn nhìn rõ mỗi thay đổi tác động thế nào lên cả bộ.'},
  {label:'Đi làm',title:'Thử sơ mi và một đôi giày phù hợp nơi đến',text:'Ví dụ ghép sơ mi xanh nhạt, loafer và tote. Kiểm tra dress code thực tế trước khi chọn.',why:'Đây là một phương án để tham khảo, không phải quy định chung cho mọi nơi làm việc.'},
  {label:'Cuối tuần',title:'Đổi sang áo thun và sneaker',text:'Quần vẫn giữ nguyên; thay áo, giày và túi để xem một phương án khác cho buổi đi chơi.',why:'Hãy nhìn lại cả bộ sau mỗi thay đổi, thay vì cho rằng phải thay toàn bộ tủ để có cách mặc mới.'},
  {label:'Di chuyển',title:'Thử một lớp ngoài có thể tháo',text:'Ví dụ thêm lớp khoác olive trên áo trắng, đi cùng giày quen và balô. Thêm lớp khi điều kiện thực tế cần.',why:'Thử ngồi, bước và mang túi với đồ thật. Có thể bỏ lớp ngoài khi nóng hoặc thấy vướng.'},
 ]},
 {id:'closet-season',kind:'wardrobe',scene:'season',title:'Hộp đồ trái mùa',short:'Đặt tên để tìm lại',context:'Ba món mẫu · không dùng tủ cá nhân',scope:'Chỉ mô phỏng chia nhóm và nhận diện. Đồ thật cần sạch, khô và được cất theo nhãn, điều kiện nơi ở.',sources:['wool'],tool:{label:'Ghi một hộp trái mùa',target:'season'},steps:[
  {label:'Xem lại',title:'Chọn nhóm sẽ cất lâu hơn',text:'Đối chiếu từng món mẫu. Món còn ẩm hoặc cần chăm được tách khỏi nhóm chuẩn bị cất.',why:'Mô hình không kiểm tra độ khô, mốc hoặc chất liệu của đồ thật.'},
  {label:'Ghi nhãn',title:'Một tên dễ nhớ cho hộp',text:'Ví dụ: “Áo khoác trái mùa”. Ghi thêm nơi đặt hộp và mô tả nhóm bên trong nếu cần.',why:'Tên nhóm mô tả không tự tạo thêm trang phục trong tủ.'},
  {label:'Thử lấy',title:'Thử mở, lấy rồi trả lại',text:'Đặt hộp mẫu ở vị trí nhìn được và thử lấy một món. Nếu phải dỡ nhiều lớp, đổi cách bố trí.',why:'Không cố chất đầy; sức chứa và tầm với cần tự kiểm tra ở nơi cất thật.'},
  {label:'Áp dụng',title:'Ghi hộp của bạn khi muốn',text:'Mở Nơi cất để tự đặt tên hộp và chọn vị trí. Xem xong bài không tạo hộp hay chuyển món thật.',why:'Mỗi thay đổi vào tủ đều qua thao tác bạn chọn riêng.'},
 ]},
 {id:'closet-putaway',kind:'wardrobe',scene:'putaway',title:'Cất đồ sau giặt',short:'Khô, cần chăm hay đã cất?',context:'Ba món mẫu · xác nhận theo từng món',scope:'Đồ mẫu không đại diện kết quả giặt thật. Không tự đánh dấu món cá nhân khi kết thúc bài.',sources:[],tool:{label:'Mở cất đồ trong tủ của tôi',target:'putaway'},steps:[
  {label:'Phân biệt',title:'Ba món ở ba tình trạng',text:'Áo xanh còn ẩm, áo kem đã khô nhưng cần ủi, áo hồng đã được kiểm tra và có thể mặc.',why:'Máy dừng hoặc tiệm trả đồ chưa xác nhận món đã khô và sẵn sàng.'},
  {label:'Giữ việc',title:'Món cần chăm vẫn ở hàng chờ',text:'Áo còn ẩm cần được làm khô phù hợp nhãn. Áo cần ủi giữ việc đang chờ, mở đúng nhãn và thiết bị.',why:'Không bỏ việc sửa hoặc chăm khác chỉ vì một bước đã hoàn tất.'},
  {label:'Chọn món',title:'Chỉ cất áo mẫu đã kiểm tra',text:'Chọn áo hồng, chọn ngăn rồi xác nhận đã cất. Hai món còn lại chưa đổi tình trạng.',why:'Sẵn sàng mặc và đã cất đúng chỗ là hai thông tin khác nhau.'},
  {label:'Tủ thật',title:'Tự xác nhận món ngoài đời',text:'Mở bước cất đồ, chọn một món của bạn và tự kiểm tra trước khi lưu.',why:'Bài thực hành không phải bằng chứng bạn đã cất quần áo thật.'},
 ]},
 {id:'case-access',kind:'packing',scene:'access',title:'Xếp sao để dễ lấy đồ?',short:'So hai cách đặt cùng một món',context:'Ví dụ cần lấy sạc giữa đường',scope:'Bố trí là minh hoạ theo lúc cần dùng. Không đo sức chứa, cân nặng hoặc kết luận vali thật đóng vừa.',sources:['pack'],tool:{label:'Tiếp tục soạn đồ',target:'pack'},steps:[
  {label:'Để sâu',title:'Sạc bị che dưới nhiều lớp',text:'Chạm sạc trong hình. Các lớp phía trên được tách ra để thấy những gì phải mở trước khi lấy.',why:'Xếp vừa vào vali chưa giải quyết được việc lấy món đang cần giữa đường.'},
  {label:'Gom nhóm',title:'Gom sạc và dây vào một túi nhỏ',text:'Sạc trong ví dụ được gom cùng dây, rồi đặt tại vùng có thể tiếp cận khi mở hành lý.',why:'Dùng túi sẵn có phù hợp cũng được. Mục đích là tìm đúng nhóm mà không phải bới mọi món.'},
  {label:'Mang theo',title:'Món cần dùng giữa đường có thể ở túi mang theo',text:'Sơ đồ tách balô/túi cá nhân khỏi vali. Chạm nhóm phụ kiện để thấy đường lấy ngắn hơn.',why:'Chọn nơi đặt theo lúc cần dùng và cách bạn đi lại; không dồn mọi món vào vali.'},
  {label:'Đối chiếu',title:'Thử hỏi lại với từng món quan trọng',text:'“Tôi cần lấy món này khi nào?” Dùng câu trả lời để chọn nhóm và nơi cất thực tế.',why:'Với chuyến bay, mở quy định hiện hành của hãng về pin và đồ hạn chế trước khi quyết định nơi mang.'},
 ]},
 {id:'case-fold',kind:'packing',scene:'fold',title:'Gấp hay cuộn áo thun?',short:'Xem từng thao tác với áo mẫu',context:'Ví dụ áo thun khô · không dùng cho mọi loại đồ',scope:'Không có một cách luôn ít nhăn hoặc tiết kiệm chỗ hơn với mọi chất liệu. Kiểm tra nhãn và thử với món thật.',sources:['pack'],tool:{label:'Trở về xếp đồ',target:'pack'},steps:[
  {label:'Trải phẳng',title:'Dàn áo trước khi gấp',text:'Đặt áo thun trên mặt phẳng, dàn thân và tay. Nhìn vùng cổ để nhận ra hướng đặt trong hình.',why:'Bắt đầu từ hình áo rõ ràng giúp bạn theo dõi đúng phần tay, hai bên và gấu áo.'},
  {label:'Hai bên',title:'Gập tay và hai bên vào trong',text:'Gập lần lượt hai bên để tạo một dải thân gọn. Mũi tên chỉ hướng gập của áo mẫu.',why:'Chiều rộng dải gấp phụ thuộc món đồ và túi/ngăn bạn dùng; không cần đúng một số centimet.'},
  {label:'Gấp',title:'Gấp thân thành đoạn vừa ngăn',text:'Đưa gấu về phía thân trên, gấp tiếp khi cần để đặt vào nhóm quần áo.',why:'Thử lấy một món khỏi nhóm sau khi xếp; nếu phải bới nhiều, điều chỉnh cách chia nhóm.'},
  {label:'Cuộn',title:'Thử cuộn từ gấu của dải áo',text:'Từ dải áo đã gập hai bên, cuộn từ gấu về phía cổ với độ chặt vừa phải.',why:'So với cách gấp bằng chính áo của bạn. Hình minh hoạ không chứng minh mức tiết kiệm chỗ hoặc độ nhăn.'},
 ]},
 {id:'case-arrival',kind:'packing',scene:'arrival',title:'Túi cho đêm đầu chuyển trọ',short:'Dùng được trước khi mở hết đồ',context:'Ví dụ chuyển chỗ ở · tự bỏ món không cần',scope:'Đây là nhóm gợi ý, không tự thêm đồ hoặc đánh dấu đã xếp trong danh sách của bạn.',sources:[],tool:{label:'Thêm món cần mang',target:'add'},steps:[
  {label:'Dùng trước',title:'Tách phần dùng ngay khi tới nơi',text:'Ví dụ gồm đồ ngủ, vệ sinh cá nhân, sạc và chìa khóa/thẻ nhận phòng khi có.',why:'Chọn từ nhu cầu của chính bạn; không cần soạn đủ mọi món trong hình.'},
  {label:'Chia túi',title:'Để đồ cá nhân trong một túi nhỏ riêng',text:'Gom sản phẩm vệ sinh và đóng kín phù hợp trước khi đặt cạnh quần áo sạch.',why:'Giữ nhóm dễ nhận biết và hạn chế để các sản phẩm rò trực tiếp lên vải.'},
  {label:'Dễ lấy',title:'Để nhóm đêm đầu ở nơi mở được ngay',text:'Hình đặt nhóm này tách khỏi phần vali nhiều lớp. Giữ vật ra vào ở chỗ bạn dễ kiểm soát.',why:'Đến nơi muộn vẫn có thể lấy đồ cần dùng trước khi sắp toàn bộ phòng.'},
  {label:'Tự sửa',title:'Đối chiếu nơi mới đã có gì',text:'Bỏ món đã có sẵn, thêm món bạn cần. Khi muốn ghi lại, dùng danh sách Soạn đồ hiện có.',why:'Xem xong bài chỉ có nghĩa đã xem hướng dẫn; bạn vẫn tự kiểm tra đồ mang ngoài đời.'},
 ]},
];
export const modelGuideLessons=(kind:ModelGuideKind)=>MODEL_GUIDE_LESSONS.filter(lesson=>lesson.kind===kind);

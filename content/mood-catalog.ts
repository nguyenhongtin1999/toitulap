import {Smile,Wind,Waves,NotebookPen,Headphones,Sprout,Users,PartyPopper,BookOpen,type LucideIcon} from 'lucide-react';
export type MoodView='home'|'feelings'|'relax'|'release'|'atmosphere'|'step'|'friends'|'joy'|'guides'|'peace';
export type MoodTool={id:Exclude<MoodView,'home'>;title:string;note:string;Icon:LucideIcon;tone:string;keywords?:string[]};
export const MOOD_TOOLS:MoodTool[]=[
 {id:'feelings',title:'Cảm xúc',note:'Gọi tên điều đang có',Icon:Smile,tone:'pink',keywords:['vui','bình yên','mệt','căng','buồn','cô đơn','bực','lẫn lộn','check-in']},
 {id:'relax',title:'Thả lỏng',note:'Thở nhẹ, trở về hiện tại',Icon:Wind,tone:'mint',keywords:['stress','căng thẳng','xả stress','bài thở','thư giãn']},
 {id:'release',title:'Xả lòng',note:'Viết điều khó nói',Icon:NotebookPen,tone:'peach',keywords:['buồn','bực','nhớ nhà','giải toả','nhật ký','lá thư','xả stress']},
 {id:'peace',title:'Góc Bình Yên',note:'Thở, thiền, phiên ngủ ngon',Icon:Waves,tone:'blue',keywords:['bình yên','thiền','ngủ ngon','thở 4-7-8','thở hộp','tĩnh tâm','mất ngủ','lo âu','buông bỏ']},
 {id:'atmosphere',title:'Không khí',note:'Một góc dễ chịu',Icon:Headphones,tone:'violet',keywords:['âm thanh','mưa','nhớ nhà','phòng trọ','thư giãn']},
 {id:'step',title:'Một bước',note:'Bắt đầu vừa sức',Icon:Sprout,tone:'green',keywords:['động lực','mệt','ít sức','quá tải','bắt đầu']},
 {id:'friends',title:'Cùng bạn',note:'Lắng nghe và kết nối',Icon:Users,tone:'blue',keywords:['cô đơn','bạn bè','lời nhắn','lời hẹn','trò chuyện']},
 {id:'joy',title:'Góc vui',note:'Niềm vui thật nhỏ',Icon:PartyPopper,tone:'yellow',keywords:['trò chơi','thư giãn','năng lượng tích cực']},
 {id:'guides',title:'Cẩm nang',note:'Hiểu mình, hiểu nhau',Icon:BookOpen,tone:'rose',keywords:['hỗ trợ','stress','cẩm nang']},
];
export const MOODS=[
 {id:'joy',label:'Vui',emoji:'☀️',need:'Giữ lại điều dễ chịu',action:'Ghi một điều hôm nay khiến bạn mỉm cười. Bạn có thể kể với một người muốn nghe.',target:'joy' as MoodView},
 {id:'steady',label:'Bình yên',emoji:'🌿',need:'Giữ nhịp vừa sức',action:'Chọn một việc nhỏ rồi chừa một khoảng nghỉ. Không cần làm đầy cả ngày.',target:'step' as MoodView},
 {id:'tired',label:'Mệt',emoji:'🌙',need:'Cho mình một khoảng nghỉ',action:'Thử ngồi thoải mái, uống nước nếu muốn và giảm bớt một việc chưa gấp.',target:'relax' as MoodView},
 {id:'tense',label:'Căng',emoji:'🫧',need:'Chậm lại một chút',action:'Thử thở theo nhịp thoải mái hoặc chú ý vài vật xung quanh. Bạn có thể dừng bất cứ lúc nào.',target:'relax' as MoodView},
 {id:'sad',label:'Buồn',emoji:'🌧️',need:'Một chỗ để nói thật',action:'Bạn không cần vội vui lên. Viết vài dòng hoặc tìm một người bạn tin tưởng để trò chuyện.',target:'release' as MoodView},
 {id:'lonely',label:'Cô đơn',emoji:'🧸',need:'Một kết nối nhẹ nhàng',action:'Thử một lời hỏi thăm, một cuộc gọi ngắn hoặc lời hẹn không tạo áp lực.',target:'friends' as MoodView},
 {id:'angry',label:'Bực',emoji:'🔥',need:'Khoảng cách trước khi trả lời',action:'Nếu có thể, tạm rời cuộc tranh luận. Viết điều muốn nói và xem lại khi thấy sẵn sàng.',target:'release' as MoodView},
 {id:'mixed',label:'Lẫn lộn',emoji:'🎨',need:'Được phép chưa rõ',action:'Có thể có nhiều cảm xúc cùng lúc. Bắt đầu với: “Lúc này mình đang…” rồi chọn một nhu cầu nhỏ.',target:'feelings' as MoodView},
];
export const MOOD_SOURCES=[
 {id:'who',name:'WHO · Doing What Matters in Times of Stress',url:'https://www.who.int/publications/i/item/9789240003927',note:'Tài liệu kỹ năng tự hỗ trợ khi căng thẳng; trang nguồn có bản tiếng Việt.'},
 {id:'nhs',name:'NHS · Breathing exercises for stress',url:'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/breathing-exercises-for-stress/',note:'Thở nhẹ, thoải mái, không ép nhịp; hướng dẫn gợi ý thực hành ít nhất 5 phút.'},
 {id:'wellbeing',name:'NHS · 5 steps to mental wellbeing',url:'https://www.nhs.uk/mental-health/self-help/guides-tools-and-activities/five-steps-to-mental-wellbeing/',note:'Đọc thêm về kết nối, học điều mới, quan tâm người khác và chú ý hiện tại.'},
 {id:'stress',name:'NHS · Every Mind Matters: Stress',url:'https://www.nhs.uk/every-mind-matters/mental-health-issues/stress/',note:'Chia việc lớn thành bước nhỏ, lên kế hoạch, nói chuyện với người tin cậy; khi nào nên tìm hỗ trợ.'},
 {id:'whomh',name:'WHO · Mental health (fact sheet)',url:'https://www.who.int/news-room/fact-sheets/detail/mental-health-strengthening-our-response',note:'Tổng quan về sức khoẻ tâm thần và các hình thức hỗ trợ trong cộng đồng.'},
];
/** Số hỗ trợ trong Tâm trạng. Đối chiếu ngày 13/12/2026; giờ trực có thể thay đổi, kiểm tra lại trước mỗi lần phát hành. */
export const MOOD_HELPLINES_CHECKED='13/12/2026';
export const MOOD_HELPLINES=[
 {id:'115',name:'Cấp cứu 115',tel:'115',display:'115',when:'24/7',note:'Khi có nguy hiểm đến tính mạng hoặc bạn không thể giữ an toàn cho mình ngay lúc này. Từ 01/11/2026 cũng có thể gọi 113.',source:''},
 {id:'ngaymai',name:'Đường dây nóng Ngày Mai',tel:'0963061414',display:'096 306 1414',when:'13:00–20:30 · thứ Tư đến Chủ nhật',note:'Lắng nghe và sơ cứu cảm xúc miễn phí cho người đang buồn chán kéo dài, trầm cảm và người thân của họ.',source:'https://befrienders.org/find-support-now/hotlinen-gaymai/'},
 {id:'111',name:'Tổng đài quốc gia bảo vệ trẻ em',tel:'111',display:'111',when:'24/7 · miễn phí',note:'Dành cho trẻ em, người chưa đủ 16 tuổi và người lớn đang lo cho một em nhỏ.',source:'https://findahelpline.com/organizations/t-ng-dai-di-n-tho-i-qu-c-gia-b-o-v-tr-em-national-child-helpline'},
];
export type MoodGuide={id:string;category:'Cảm xúc'|'Thư giãn'|'Động lực'|'Bạn bè';title:string;summary:string;steps:string[];source?:'who'|'nhs'|'wellbeing'|'stress'|'whomh';target:MoodView};
export const MOOD_GUIDES:MoodGuide[]=[
 {id:'name',category:'Cảm xúc',title:'Cảm xúc không cần được chấm điểm',summary:'Nhận ra điều đang có, trước khi tìm cách thay đổi.',steps:['Thử gọi tên một hoặc vài cảm xúc bằng từ của bạn.','Hỏi: mình đang cần nghỉ, được nghe, rõ ràng hơn hay có một việc cụ thể?','Bạn có thể để trống. Không có lựa chọn “đúng” hoặc “sai”.'],source:'who',target:'feelings'},
 {id:'room',category:'Cảm xúc',title:'Không phải lúc nào cũng cần vui',summary:'Cho phép một ngày buồn hoặc một lúc chưa ổn.',steps:['Bạn có thể ghi “mình đang buồn” mà không cần biện minh.','Chọn một việc chăm sóc bản thân vừa sức, không buộc phải thay đổi cảm xúc ngay.','Nếu tình trạng kéo dài, ảnh hưởng sinh hoạt hoặc khiến bạn lo, hãy tìm hỗ trợ chuyên môn.'],source:'who',target:'release'},
 {id:'anger',category:'Cảm xúc',title:'Bực mình trước khi nhắn trả lời',summary:'Tạo một khoảng dừng để chọn lời mình muốn nói.',steps:['Tạm rời cuộc trao đổi nếu có thể và nếu an toàn.','Viết bản chưa gửi: việc gì xảy ra, mình cảm thấy gì, mình cần gì.','Xem lại lời nhắn khi sẵn sàng; nói rõ nhu cầu thay vì đoán ý hoặc gán lỗi.'],source:'who',target:'release'},
 {id:'home',category:'Cảm xúc',title:'Nhớ nhà khi sống xa',summary:'Một kết nối quen thuộc, không cần cuộc gọi dài.',steps:['Chọn một món ăn, bài hát hoặc thói quen gợi cảm giác thân thuộc.','Nếu muốn, hỏi người thân xem lúc nào tiện nói chuyện.','Giữ một nghi thức nhỏ của riêng bạn, như bữa tối hoặc một dòng nhật ký.'],source:'wellbeing',target:'atmosphere'},
 {id:'breathe',category:'Thư giãn',title:'Thở nhẹ theo nhịp của mình',summary:'Tư thế thoải mái, không nín thở, không cố hít sâu.',steps:['Ngồi hoặc đứng ở tư thế dễ chịu; nới quần áo nếu cần.','Thở vào và ra nhẹ nhàng. Bộ đếm chỉ là gợi ý, không cần đuổi theo.','Thử 5 phút nếu thấy phù hợp. Nếu chóng mặt, khó chịu hoặc khó thở, dừng bài tập và trở về nhịp tự nhiên.'],source:'nhs',target:'relax'},
 {id:'ground',category:'Thư giãn',title:'Chú ý điều ở quanh mình',summary:'Một khoảng nghỉ ngắn với những điều đang hiện diện.',steps:['Nhìn một vật và nhận ra màu sắc hoặc hình dáng của nó.','Cảm nhận bàn chân, ghế hoặc đồ vật đang chạm vào bạn.','Lắng nghe một âm thanh xung quanh, rồi chọn việc tiếp theo thật nhỏ. Có thể bỏ qua bất kỳ bước nào.'],source:'who',target:'relax'},
 {id:'quiet',category:'Thư giãn',title:'Góc dễ chịu trong phòng trọ',summary:'Không cần mua thêm đồ hoặc có phòng riêng.',steps:['Dọn một khoảng đủ để ngồi và để nước trong tầm tay.','Điều chỉnh đèn, rèm hoặc màn hình nếu thấy dễ chịu hơn.','Nếu bật âm thanh, giữ nhỏ; hỏi người cùng phòng trước khi mở loa.'],target:'atmosphere'},
 {id:'screen',category:'Thư giãn',title:'Nghỉ khỏi dòng tin một chút',summary:'Tự chọn khoảng nghỉ, không biến nghỉ thành một nhiệm vụ.',steps:['Đặt điện thoại xuống trong vài phút nếu tình huống cho phép.','Nhìn ra xa hoặc đổi tư thế thoải mái.','Khi quay lại, chọn một việc mình muốn làm trước khi mở thêm nội dung.'],target:'joy'},
 {id:'small',category:'Động lực',title:'Bắt đầu bằng một bước nhỏ',summary:'Một hành động đủ cụ thể để làm lúc ít sức.',steps:['Chọn điều có ý nghĩa với bạn hôm nay, thay vì điều người khác đang làm.','Thu nhỏ việc đến mức có thể bắt đầu: mở tài liệu, đặt áo ra hoặc rửa một chiếc cốc.','Sau đó chọn tiếp tục hay nghỉ. Một bước nhỏ vẫn là một bước.'],source:'who',target:'step'},
 {id:'compare',category:'Động lực',title:'Khi thấy mình chậm hơn người khác',summary:'Trở về hoàn cảnh và ưu tiên của mình.',steps:['Ghi một điều mình đã làm, dù không nổi bật.','Chọn một việc phụ thuộc vào mình thay vì mục tiêu so sánh.','Để những việc chưa gấp sang hôm khác nếu cần.'],target:'step'},
 {id:'restart',category:'Động lực',title:'Một ngày không như dự định',summary:'Bạn vẫn có thể chọn phần tiếp theo của ngày.',steps:['Thử ghi điều đã xảy ra mà không tự gọi mình bằng một nhãn xấu.','Chọn một việc có thể bỏ bớt và một việc muốn giữ.','Nghỉ hoặc bắt đầu lại đều là lựa chọn của bạn.'],target:'step'},
 {id:'ask',category:'Bạn bè',title:'Hỏi trước khi đưa lời khuyên',summary:'Người bạn cần được nghe hay muốn cùng tìm cách?',steps:['Hỏi: “Bạn muốn mình nghe, hay cùng nghĩ một cách xử lý?”','Nghe hết, tránh so sánh nỗi buồn hoặc vội bảo “đừng nghĩ nữa”.','Tôn trọng việc họ chưa muốn kể; không hỏi dồn.'],source:'wellbeing',target:'friends'},
 {id:'invite',category:'Bạn bè',title:'Một lời hẹn không tạo áp lực',summary:'Rõ thời gian, chi phí và quyền từ chối.',steps:['Gợi ý một việc nhẹ: đi dạo, ăn tại nhà hoặc gọi ngắn.','Nói rõ khoảng thời gian và chi phí dự tính; hỏi xem điều đó có vừa sức không.','Cho bạn một lối từ chối dễ dàng, không cần giải thích.'],source:'wellbeing',target:'friends'},
 {id:'boundary',category:'Bạn bè',title:'Quan tâm và giữ giới hạn',summary:'Bạn có thể thương bạn bè mà vẫn cần nghỉ.',steps:['Nói rõ lúc mình có thể nghe và lúc cần nghỉ.','Không hứa luôn sẵn sàng nếu không làm được.','Nếu câu chuyện vượt khả năng của mình, cùng tìm người tin cậy hoặc hỗ trợ chuyên môn.'],target:'friends'},
 {id:'celebrate',category:'Bạn bè',title:'Mừng một việc nhỏ của bạn',summary:'Khen điều cụ thể, không ép họ phải làm hơn.',steps:['Nhắc điều bạn đã thấy họ cố gắng làm.','Hỏi xem họ muốn mừng bằng cách nào.','Một lời nhắn hoặc ngồi cùng nhau cũng đủ, không cần tốn tiền.'],source:'wellbeing',target:'friends'},
 {id:'hard',category:'Cảm xúc',title:'Khi cần thêm người hỗ trợ',summary:'Không cần tự chịu đựng một mình.',steps:['Nếu cảm xúc làm bạn khó sinh hoạt hoặc kéo dài, cân nhắc gặp chuyên gia sức khỏe tâm thần ở cơ sở y tế.','Nếu có thể, nói với một người tin cậy và nhờ họ đi cùng khi tìm hỗ trợ.','Nếu bạn không thể giữ an toàn cho mình hoặc có nguy hiểm ngay lúc này, tìm sự hỗ trợ trực tiếp khẩn cấp; mở Sức khoẻ để xem hướng dẫn cấp cứu.'],source:'whomh',target:'guides'},
 {id:'overload',category:'Động lực',title:'Nhiều việc cùng chen vào đầu',summary:'Tách việc gấp, việc có thể đợi và phần cần giúp.',steps:['Viết tên những việc đang chen vào đầu, nếu việc viết phù hợp với bạn.','Chọn một việc cần xử lý trước và thu nhỏ bước đầu. Không cần giải quyết cả danh sách ngay.','Một việc có thể hoãn hoặc nhờ giúp cũng là một quyết định cụ thể.'],source:'stress',target:'step'},
 {id:'afterwork',category:'Thư giãn',title:'Khoảng chuyển nhịp sau tan ca',summary:'Có một chút thời gian giữa công việc và tối của mình.',steps:['Chỉ bắt đầu khi đã đến chỗ an toàn, không thực hành khi đang lái xe.','Đặt đồ xuống, đổi tư thế và chọn một nhu cầu đơn giản như ăn, tắm hoặc nghỉ.','Nếu việc còn vướng, ghi một dòng cho lần quay lại. Chưa cần mở tất cả tin nhắn.'],target:'atmosphere'},
 {id:'thinking',category:'Cảm xúc',title:'Khi một chuyện cứ quay lại trong đầu',summary:'Ghi điều biết, điều chưa rõ và điều mình làm được.',steps:['Tách điều đã xảy ra với dự đoán hoặc điều chưa được xác nhận.','Ghi một câu hỏi cần làm rõ hoặc một việc trong khả năng của mình.','Nếu chưa thể xử lý, bạn có thể ghi lại và chọn nghỉ. Nếu nó ảnh hưởng sinh hoạt hoặc khiến bạn lo, tìm hỗ trợ chuyên môn.'],source:'who',target:'release'},
 {id:'workreply',category:'Bạn bè',title:'Tin nhắn công việc ngoài giờ',summary:'Nói rõ lúc mình có thể phản hồi.',steps:['Xem mức độ gấp theo trách nhiệm và thỏa thuận thực tế của bạn.','Nếu có thể chờ, nói lúc mình sẽ xem và việc nào cần làm rõ trước.','Dùng câu ngắn: “Mình đã thấy tin. Mình có thể xem vào…”. Chỉ hẹn thời điểm mình làm được.'],target:'friends'},
 {id:'awkward',category:'Bạn bè',title:'Ngại mở lời ở một buổi gặp',summary:'Một câu hỏi nhỏ, có quyền im lặng và bỏ qua.',steps:['Bắt đầu từ điều chung đang có: món ăn, hoạt động hoặc một sở thích.','Hỏi một câu, nghe câu trả lời rồi chia sẻ một chút của mình nếu muốn.','Không cần hỏi chuyện tình cảm, tiền bạc hay chuyện riêng. Người kia có thể không muốn trò chuyện lúc đó.'],source:'wellbeing',target:'friends'},
 {id:'badnews',category:'Cảm xúc',title:'Sau một tin không như mong muốn',summary:'Chưa cần quyết định mọi thứ ngay.',steps:['Cho mình thời gian nhận ra điều đang cảm thấy. Không cần tìm mặt tích cực ngay.','Tách việc cần làm hôm nay khỏi những quyết định còn có thể chờ.','Nếu muốn, nhờ một người tin cậy ngồi cùng hoặc giúp một phần việc cụ thể.'],source:'who',target:'release'},
 {id:'roommates',category:'Thư giãn',title:'Góc riêng khi đang ở ghép',summary:'Một thay đổi nhỏ có sự đồng thuận.',steps:['Nói điều cụ thể mình muốn: nhỏ âm lượng, đổi đèn hoặc một khoảng yên tĩnh.','Hỏi điều người cùng phòng thấy tiện; không tự thay đổi phần dùng chung.','Chọn một phương án cả hai có thể làm, rồi trao đổi lại nếu chưa hợp.'],target:'atmosphere'},
 {id:'repair',category:'Bạn bè',title:'Nhận lỗi mà không tự hạ thấp mình',summary:'Nhận hành động cụ thể, nghe ảnh hưởng và sửa một phần.',steps:['Chọn lúc cả hai có thể trao đổi và hỏi trước.','Nói rõ điều mình đã làm, không gán lỗi cho người kia trong lời nhận lỗi.','Đề xuất một việc có thể sửa. Tôn trọng việc người kia cần thêm thời gian hoặc chưa muốn nối lại.'],target:'friends'},
 {id:'lowbudget',category:'Bạn bè',title:'Một cuộc gặp vừa túi tiền',summary:'Chi phí được nói trước để cả hai thoải mái.',steps:['Nói khoảng chi mình thấy vừa sức, không cần giải thích hoàn cảnh tài chính riêng.','Gợi ý gọi ngắn, đi dạo ở nơi an toàn hoặc dùng bữa có sẵn tại nhà.','Thống nhất trước khoản phát sinh và cách chia nếu có. Ai cũng có thể chọn hôm khác.'],target:'friends'},
 {id:'alone',category:'Cảm xúc',title:'Kết nối khi sống một mình',summary:'Chọn cách liên hệ và người mình thấy phù hợp.',steps:['Thử liên hệ một người quen hoặc một hoạt động chung mình thích.','Có thể rủ dùng bữa hay gọi ngắn vào lúc cả hai tiện.','Một lời nhắn là khởi đầu; chọn kiểu gặp hoặc trò chuyện hợp với hoàn cảnh.'],source:'wellbeing',target:'friends'},
 {id:'learn',category:'Động lực',title:'Học một điều vì mình thích',summary:'Không cần biến sở thích thành cuộc thi.',steps:['Chọn một điều tò mò: món ăn, cách vẽ hoặc một kỹ năng nhỏ.','Thử một phần vừa sức, không cần mua khóa học hoặc đạt chứng chỉ.','Giữ điều mình thích và đổi cách thử nếu chưa hợp.'],source:'wellbeing',target:'joy'},
 {id:'give',category:'Bạn bè',title:'Một việc tử tế trong khả năng',summary:'Quan tâm cụ thể, có sự đồng ý và giới hạn.',steps:['Hỏi xem người kia có muốn được giúp không.','Chọn một việc nhỏ mình làm được, như lắng nghe hoặc chia sẻ điều hữu ích.','Nhận ra sức mình trước khi hứa thêm.'],source:'wellbeing',target:'friends'},
];
export const FRIEND_MESSAGES=[
 {id:'listen',label:'Muốn lắng nghe',text:'Nếu bạn muốn kể, mình có thể nghe. Bạn muốn mình chỉ lắng nghe hay cùng nghĩ cách? Nếu chưa muốn nói cũng không sao.'},
 {id:'invite',label:'Hẹn nhẹ nhàng',text:'Mình muốn rủ bạn dành một chút thời gian cùng nhau. Đi dạo hoặc gọi ngắn có hợp với bạn không? Nếu hôm nay chưa tiện thì để hôm khác nhé.'},
 {id:'encourage',label:'Tiếp sức',text:'Mình thấy bạn đã cố gắng với việc này. Bạn không cần giải quyết tất cả hôm nay. Có phần nhỏ nào mình giúp được không?'},
 {id:'rest',label:'Bạn đang mệt',text:'Nếu bạn đang mệt, mình không cần bạn trả lời ngay. Bạn muốn một chút yên tĩnh hay có người ngồi cùng? Mình tôn trọng lựa chọn của bạn.'},
 {id:'celebrate',label:'Mừng cùng bạn',text:'Mình vui khi nghe điều này! Bạn muốn mừng bằng cách nào? Một cuộc gọi, bữa ăn đơn giản hay chỉ một lời chúc đều được.'},
 {id:'boundary',label:'Giữ giới hạn',text:'Mình muốn nghe bạn, nhưng lúc này mình cần nghỉ một chút. Mình có thể nói chuyện vào lúc khác; bạn thấy thời gian nào phù hợp?'},
 {id:'homesick',label:'Hỏi thăm nhà',text:'Hôm nay mình hơi nhớ nhà nên muốn hỏi thăm một chút. Lúc nào mọi người tiện nói chuyện? Nếu đang bận thì mình hẹn lúc khác nhé.'},
 {id:'afterwork',label:'Sau tan ca',text:'Bạn tan ca chưa? Hôm nay bạn muốn kể chuyện, ngồi yên hay dành thời gian riêng? Nếu muốn có người ở cạnh thì mình cùng chọn lúc tiện nhé.'},
 {id:'repair',label:'Sau hiểu lầm',text:'Mình muốn nói lại chuyện vừa rồi và nghe phần của bạn. Có điều trong cách mình nói chưa phù hợp. Khi bạn sẵn sàng, mình có thể cùng trao đổi không?'},
 {id:'budget',label:'Hẹn vừa túi',text:'Lần này mình muốn chọn một buổi gặp ít chi phí. Gọi ngắn, đi dạo hoặc ăn đơn giản ở nhà có hợp với bạn không? Mình cùng nói rõ khoản dự tính trước nhé.'},
 {id:'thank',label:'Cảm ơn cụ thể',text:'Cảm ơn bạn đã dành thời gian nghe mình. Việc đó có ý nghĩa với mình. Nếu có điều gì mình làm được để bạn thoải mái hơn, bạn cứ nói nhé.'},
 {id:'quiet',label:'Cần yên tĩnh',text:'Lúc này mình cần một khoảng yên tĩnh nên có thể trả lời chậm. Mình sẽ xem lại khi có sức hơn. Cảm ơn bạn đã để mình có khoảng riêng.'},
];
export const CONVERSATIONS=['Một việc nhỏ gần đây khiến bạn dễ chịu là gì?','Bạn muốn hôm nay yên tĩnh hay nhiều năng lượng hơn?','Có món ăn hoặc nơi nào khiến bạn thấy thân thuộc?','Một điều bạn muốn thử mà chưa cần làm giỏi?','Hôm nay bạn muốn được nghe, được giúp hay chỉ có người ở cạnh?','Nếu có 30 phút rảnh không cần chi tiền, bạn muốn làm gì?','Một bài hát bạn muốn chia sẻ lúc này?','Có điều gì mình làm để cuộc gặp này dễ chịu hơn cho bạn?','Bạn thích một cuộc gặp có kế hoạch hay để tự nhiên hơn?','Một thói quen nhỏ ở nhà bạn muốn giữ khi sống xa?','Một món bạn muốn cùng thử nấu?','Có chủ đề nào hôm nay bạn muốn bỏ qua không?','Gần đây bạn tò mò muốn học điều gì?','Bạn muốn tụi mình đổi hoạt động hay ngồi thêm một chút?','Một điều cụ thể bạn muốn được giúp lúc này?','Mình có thể cảm ơn bạn vì điều gì trong buổi hôm nay?'];
export const SMALL_STEPS=[
 {minutes:2,title:'Đặt một cốc nước gần mình',note:'Chỉ cần chuẩn bị, uống theo nhu cầu.'},
 {minutes:2,title:'Mở thứ mình cần bắt đầu',note:'Mở tài liệu hoặc đặt đồ ra. Chưa cần làm hết.'},
 {minutes:2,title:'Dọn một khoảng bằng bàn tay',note:'Một góc bàn nhỏ là đủ.'},
 {minutes:5,title:'Chuẩn bị đồ cho lần ra ngoài tới',note:'Chọn áo, chìa khóa hoặc một món cần mang.'},
 {minutes:5,title:'Viết ba dòng để hiểu việc cần làm',note:'Việc gì? Bước đầu là gì? Có thể để gì sau?'},
 {minutes:5,title:'Hỏi thăm một người mình quý',note:'Một lời nhắn có thể lưu nháp; không cần gửi ngay.'},
 {minutes:10,title:'Làm một phần việc đang chờ',note:'Chọn một phần rõ ràng và dừng khi cần.'},
 {minutes:10,title:'Chuẩn bị một bữa đơn giản',note:'Chọn món vừa với đồ và sức mình đang có.'},
 {minutes:10,title:'Sắp xếp chỗ nghỉ dễ chịu hơn',note:'Đổi một điều nhỏ ở chỗ ngồi hoặc góc phòng.'},
 {minutes:2,title:'Ghi tên một việc có thể để sau',note:'Chọn hoãn một việc chưa gấp, không phải bỏ hết.'},
 {minutes:2,title:'Đặt chìa khóa về chỗ quen',note:'Một việc nhỏ để lần ra cửa tới dễ hơn.'},
 {minutes:2,title:'Chọn một khoảng nghỉ cho mình',note:'Ngồi yên hoặc đổi tư thế ở nơi an toàn.'},
 {minutes:5,title:'Soạn lời hỏi thăm nhà',note:'Giữ bản nháp và tự chọn lúc gửi.'},
 {minutes:5,title:'Ghi câu hỏi cần làm rõ',note:'Tách điều biết và điều mình đang đoán.'},
 {minutes:5,title:'Chọn một bài hát cho buổi tối',note:'Hỏi trước nếu nghe bằng loa chung.'},
 {minutes:10,title:'Thử một phần sở thích mới',note:'Vẽ vài nét, đọc một đoạn hoặc thử một công thức.'},
 {minutes:10,title:'Chuẩn bị phần việc cho ngày mai',note:'Chỉ chuẩn bị bước đầu, chưa cần làm hết.'},
 {minutes:10,title:'Dành thời gian với một người bạn',note:'Hỏi lúc nào tiện và điều cả hai muốn làm.'},
];
export const JOY_CARDS=[
 {title:'Tìm một màu',emoji:'🎨',text:'Nhìn quanh và tìm ba thứ có cùng một màu. Chọn thứ bạn thích nhất.'},
 {title:'Một bài hát quen',emoji:'🎵',text:'Chọn một bài mình thích. Nếu nghe cùng người khác, hỏi họ muốn nghe gì.'},
 {title:'Một điều dễ chịu',emoji:'🌷',text:'Ghi một điều vừa dễ chịu với mình, dù rất nhỏ. Nếu chưa có, có thể để trống.'},
 {title:'Nghỉ bằng đôi mắt',emoji:'☁️',text:'Nếu tiện, nhìn ra cửa sổ hoặc nhìn một vật ở xa. Không cần tìm một cảm xúc đặc biệt.'},
 {title:'Vẽ linh tinh',emoji:'🖍️',text:'Lấy giấy và vẽ vài nét tùy thích. Bản vẽ không cần đẹp và không phải để chấm điểm.'},
 {title:'Cùng một câu hỏi',emoji:'🧸',text:'Chọn một câu hỏi nhẹ cho bạn bè. Mỗi người đều có thể bỏ qua hoặc đổi câu.'},
 {title:'Một tấm ảnh của đồ vật',emoji:'📷',text:'Chọn một đồ vật mình thích và lưu một tấm ảnh bằng máy ảnh của bạn. Hỏi trước nếu có người khác trong ảnh.'},
 {title:'Giai điệu chuyền nhau',emoji:'🎧',text:'Mỗi người chọn một bài mình muốn nghe. Có thể không giải thích vì sao và bỏ qua lượt.'},
 {title:'Một món từ nhà',emoji:'🍲',text:'Kể về món quen hoặc chọn một bữa đơn giản. Kỷ niệm không cần giống nhau.'},
 {title:'Đổi một góc nhỏ',emoji:'🪴',text:'Sắp lại một đồ vật ở chỗ mình được quyền thay đổi. Không cần mua thêm thứ gì.'},
 {title:'Một lời cảm ơn cụ thể',emoji:'💌',text:'Nhớ một việc ai đó đã làm cho mình. Có thể viết thành bản nháp rồi tự quyết định có gửi không.'},
 {title:'Những lựa chọn của tối nay',emoji:'🌙',text:'Chọn một điều muốn làm và một điều có thể bỏ qua. Buổi tối không cần kín lịch.'},
];

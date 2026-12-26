// Khám phá · Phần bên trong từng video và podcast: câu nói trên mặt thẻ, những đoạn nhảy thẳng tới được, câu để tự hỏi, và bài trong app làm được ngay sau đó.
// Giờ của từng đoạn lấy từ mục lục của tác giả hoặc từ lời nói trong video; tên đoạn do app đặt. Tên, độ dài và lời giới thiệu ở content/explore-catalog.ts.
import type {FindLook} from '../lib/explore-finds.ts';

/** Một đoạn trong video: giờ bắt đầu (phút:giây) và đoạn đó nói về gì. */
export type Moment=readonly [at:string,name:string];
export type MediaInside={/** Câu đứng ngay dưới số phút trên mặt thẻ. */hook:string;look:FindLook;/** Bài trong Khám phá làm được ngay sau khi xem, nghe. */pair:string;moments?:readonly Moment[];/** Ý chính, khi video không chia đoạn. */points?:readonly string[];/** Hai câu để tự hỏi sau khi nghe. */asks?:readonly [string,string]};

export const MEDIA:Record<string,MediaInside>={
 'video:easy-cooking':{hook:'cho người chưa biết hôm nay nấu gì',look:'strong',pair:'editorial:one-pan',moments:[['2:12','Một bữa cần có những gì'],['3:44','Chọn món theo đồ đang giảm giá'],['4:48','Mua gì cho rẻ: mùa nào thức nấy'],['5:50','Món nào nấu chung được với nhau'],['8:32','Mẹo chảo inox đỡ dính']]},
 'video:clean-right':{hook:'lau nước không thôi thì chưa sạch',look:'page',pair:'editorial:cleaning-myths',moments:[['1:14','Vì sao lau nước không thì chưa sạch'],['3:44','Pha một bình xịt đa năng'],['5:27','Lau bàn theo thứ tự nào'],['6:55','Vết cứng đầu và khe hẹp'],['8:07','Chỗ tay hay chạm mà quên lau'],['8:53','Quét và lau sàn không cần xô']]},
 'video:six-jars':{hook:'6 triệu một tháng chia vào sáu hũ',look:'paper',pair:'editorial:runway',moments:[['1:15','Cách không phải ghi từng khoản'],['2:02','Hũ dự phòng, để ra trước tiên'],['5:10','Hũ bắt buộc, đóng ngay đầu tháng'],['7:23','Chia phần còn lại cho bốn hũ'],['12:21','Hũ tiêu xài thoải mái']]},
 'video:share-or-solo':{hook:'ba câu tự hỏi trước khi chọn',look:'page',pair:'editorial:share-or-solo',moments:[['1:12','Tính thử tiền của hai cách ở'],['4:02','Hợp chơi chưa chắc hợp ở'],['5:58','Cái bẫy của ở riêng'],['9:41','Có nên đặt luật từ ngày đầu'],['10:32','Ai nên ở ghép, ai hợp ở một mình'],['12:39','Ba câu tự hỏi trước khi chọn']]},
 'video:young-minds':{hook:'không ổn cũng là chuyện bình thường',look:'ink',pair:'editorial:two-weeks',points:['Không ổn cũng là chuyện bình thường.','Nói ra thì chẳng có gì phải ngại.','Không ai phải tự mình vượt qua hết.']},
 'video:planner':{hook:'cách chia một ngày trên giấy',look:'strong',pair:'editorial:sunday-twenty',moments:[['1:56','Nhìn qua cả cuốn sổ'],['2:58','Những phần chính của một trang'],['4:13','Cách dùng từng phần'],['11:31','Tóm tắt lại']]},
 'video:rent-tips':{hook:'nhìn lối thoát hiểm trước tiên',look:'page',pair:'editorial:room-viewing',moments:[['0:35','Bắt đầu tìm từ đâu'],['2:42','Lối thoát hiểm'],['5:07','Vị trí'],['7:54','Chất lượng phòng'],['11:45','Trước khi ký hợp đồng']]},
 'video:kitchen-basics':{hook:'căn bếp đầu tiên nên sắm gì',look:'paper',pair:'editorial:pantry-12',moments:[['1:34','Nồi và chảo'],['6:59','Dao, kéo và thớt'],['10:07','Những dụng cụ còn lại']]},
 'video:laundry-care':{hook:'giặt đúng thì đồ mặc được lâu',look:'strong',pair:'editorial:sixty-percent',moments:[['4:43','Phân loại trước khi giặt'],['6:57','Món nào cần túi lưới'],['10:56','Tránh lem màu'],['11:31','Chỉnh máy giặt'],['16:21','Giữ máy giặt thơm'],['18:59','Phơi và sấy cho bền']]},
 'video:money':{hook:'để ý tới tiền thì điều gì thay đổi',look:'ink',pair:'editorial:price-in-hours',points:['Có kế hoạch chi tiêu thì được tự do hơn, không phải ít đi.','Hai người quản tiền chung thì tin nhau hơn.','Hiểu tiền rồi mới tiêu cho khôn.','Ước mơ nào cũng cần một khoản tiền có tên.','Biết quý thứ đang có thì rộng rãi hơn.']},
 'video:desk-setup':{hook:'ghế, màn hình, bàn phím, từng món một',look:'page',pair:'editorial:two-minutes',moments:[['0:35','Cái bàn thế nào là chuẩn'],['3:56','Chỉnh ghế'],['9:18','Chỉnh màn hình'],['11:48','Bàn phím và chuột'],['13:51','Thứ làm mình chậm lại'],['19:32','Thứ giúp làm nhanh hơn']]},
 'video:hidden-rent':{hook:'ngoài tiền phòng còn tốn những gì',look:'strong',pair:'editorial:move-out-cost',moments:[['1:54','Quỹ khẩn cấp trước khi thuê'],['8:44','Chi phí lúc mới dọn vào'],['13:37','Làm việc với môi giới, đặt cọc'],['15:18','Đọc kỹ hợp đồng'],['21:19','Khoản ẩn dễ bỏ qua'],['27:38','Ở ghép và chia tiền nhà']]},

 'podcast:present':{hook:'cho hôm thấy tuổi chạy nhanh quá',look:'strong',pair:'editorial:first-messages',asks:['Điều gì ở tuổi này làm bạn sợ nhất?','Việc nào năm ngoái chưa làm nổi mà giờ bạn làm được?']},
 'podcast:grownup-market':{hook:'vừa đủ lúc xếp đồ vào tủ lạnh',look:'page',pair:'editorial:fridge-facts',asks:['Món nào bạn mua về rồi hay bỏ quên?','Lần tới đi chợ, bạn thử bớt món nào?']},
 'podcast:tun':{hook:'cho tối lòng hơi nặng',look:'paper',pair:'editorial:one-minute-breath',asks:['Hôm nay điều gì làm bạn thấy nặng nhất?','Ai là người bạn muốn kể chuyện này đầu tiên?']},
 'podcast:grownup-cleaning':{hook:'bật lên rồi dọn cho xong một góc',look:'strong',pair:'editorial:one-corner',asks:['Góc nào trong phòng bạn né lâu nhất?','Món nào cả năm nay chưa đụng tới?']},
 'podcast:grownup-friends':{hook:'lớn rồi thì làm quen từ đâu',look:'page',pair:'editorial:roommate-talk',asks:['Người bạn gần đây nhất, bạn quen ở đâu?','Tuần này bạn rủ được ai ăn một bữa?']},
 'podcast:why-we-delay':{hook:'vì sao cứ để mai rồi tính',look:'strong',pair:'editorial:why-delay',asks:['Việc nào bạn né suốt tuần này?','Nếu chỉ làm 2 phút thì bạn làm phần nào?']},
 'podcast:spend-on-self':{hook:'mua khoá học vì cần hay vì sợ',look:'page',pair:'editorial:cheap-or-costly',asks:['Khoá học gần nhất đã mua, bạn học tới đâu rồi?','Kỹ năng nào đang thật sự cản bạn ở chỗ làm?']},
 'podcast:grownup-solo':{hook:'cho tuần đầu ở phòng mới',look:'paper',pair:'editorial:move-out-cost',asks:['Điều gì ở nhà cũ bạn muốn mang theo?','Sáng đầu tiên ở phòng riêng, bạn muốn làm gì?']},
 'podcast:lonely-grownup':{hook:'cho tối về phòng thấy im quá',look:'strong',pair:'editorial:twenty-outside',asks:['Lúc nào trong ngày bạn thấy một mình nhất?','Có ai lâu rồi bạn chưa nhắn không?']},
 'podcast:grownup-overload':{hook:'cho hôm lướt tới mỏi tay',look:'page',pair:'editorial:screen-days',asks:['Ứng dụng nào bạn mở mà không biết để làm gì?','Tối nay khi ngủ, bạn để điện thoại ở đâu?']},
};

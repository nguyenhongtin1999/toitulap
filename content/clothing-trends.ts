import type {ClothingWearer} from './clothing-catalog';

// Những gu người trẻ đang mặc, viết lại từ các nguồn ghi ở `sources`, đọc ngày 27/12/2026. Gu nào không ghi nguồn là gu quen lâu nay.
// Tên sáu nhóm nhạc chỉ dùng để gọi tên phong cách: không ảnh, không logo, không nói như đồ chính thức của nhóm.
// Mỗi gu trả lời đúng bốn câu: trông thế nào, vì sao đang được mặc, bắt đầu từ món nào đang có, hay sai ở đâu. Không xếp hạng, không mời mua.
type ClothingTone='sky'|'lilac'|'pink'|'lime'|'peach'|'rose'|'sun'|'mint';
export type ClothingBranch={id:string;title:string;say:string};
export type ClothingTrend={id:string;/** Nhóm bày trên thẻ “Đang hot”: Douyin đứng riêng trên cùng, rồi tới sáu nhóm nhạc K-pop; không ghi gì là những gu khác. */part?:'douyin'|'kpop';/** Trùng với `style` của các bộ mẫu trong gu này. */style:string;title:string;who?:ClothingWearer;tone:ClothingTone;/** Màu nền bên đồ nam khi khác bên đồ nữ. */toneNam?:ClothingTone;say:string;why:string;start:Record<ClothingWearer,string>;avoid:string;/** Món nhìn vào là nhận ra gu, vẽ trong bảng chọn gu. */mark:Record<ClothingWearer,string>;/** Món làm nên gu này: món đồ hoặc phụ kiện. */keys:Record<ClothingWearer,string[]>;/** Những nhánh nhỏ trong gu, khớp với `branch` của bộ mẫu. */branches?:Record<ClothingWearer,ClothingBranch[]>;/** Bài cẩm nang đọc kèm. */guide?:string;/** Từ người ta hay gõ khi tìm gu này. */words?:string;sources:{label:string;url:string;/** Nguồn chỉ nói về một bên. */who?:ClothingWearer}[]};
const both=<T>(value:T):Record<ClothingWearer,T>=>({nam:value,nu:value}),KIDAT={label:'Kidat, xu hướng của Gen Z, cập nhật 12/2026',url:'https://kidat.in/blog/gen-z-fashion-trends/'};
export const CLOTHING_TRENDS:ClothingTrend[]=[
 {id:'douyin',part:'douyin',style:'Douyin',title:'Douyin',tone:'rose',toneNam:'sky',say:'Trên gọn dưới rộng, nền trầm, một món nổi.',
  why:'Kiểu mặc từ các video phối đồ trên Douyin, bản TikTok của Trung Quốc. Màu be, nâu, đen, trắng làm nền, chỉ một món nổi, rồi chồng thêm một lớp mỏng.',
  start:{nam:'Áo thun trơn sơ vin vào chiếc quần rộng nhất bạn có, khoác hờ sơ mi mở cúc.',nu:'Áo ngắn gọn với quần ống rộng đen, khoác thêm chiếc cardigan đang có.'},avoid:'Dáng rộng cả trên lẫn dưới, hai ba màu nổi, lớp chồng quá dày: dính một trong ba là bộ bị nặng.',
  mark:{nam:'leather-black',nu:'biker-black'},keys:{nam:['polo-brown','wide-black','leather-black','boot-black','belt-wide'],nu:['biker-black','cardigan-pink','skirt-mini-white','boot-tall','hairclip-snap']},
  branches:{nam:[{id:'sach',title:'Gọn sạch',say:'Polo, áo len, quần xếp ly. Đi học, đi làm đều được.'},{id:'lop',title:'Nhiều lớp',say:'Khoác mỏng để mở, áo trong trơn.'},{id:'ngau',title:'Ngầu',say:'Da, phao, áo sát nách, thêm chút bạc.'}],nu:[{id:'ty-ty',title:'Tỷ tỷ',say:'Be, nâu, đen. May gọn, dáng dài, ít trang sức.'},{id:'ngot',title:'Ngọt',say:'Hồng, kem, trắng. Cardigan ngắn, váy xếp ly, tất cao.'},{id:'ca-tinh',title:'Cá tính',say:'Áo da, áo lông, blazer rộng, váy ngắn, bốt cao.'}]},
  guide:'phoi-douyin',words:'trung quốc tỷ tỷ tỉ tỉ tiktok xiaohongshu',
  sources:[{label:'Lemon8 Việt Nam, đồ Douyin hằng ngày, 21/12/2026',url:'https://www.lemon8-app.com/discover/douyin%20outfit%20h%E1%BA%B1ng%20ng%C3%A0y?region=vn',who:'nu'},{label:'Nobi Fashion, đồ nam kiểu Douyin, 9/2026',url:'https://nobifashion.vn/blog/thoi-trang-nam-mua-he-outfit-douyin-nang-dong-ca-tinh-hot-nhat',who:'nam'},{label:'Ecochic, phối đồ mùa đông kiểu Douyin, 12/2026',url:'https://web.ecochic.vn/vi/phoi-do-mua-dong-douyin',who:'nu'}]},
 {id:'aespa',part:'kpop',style:'aespa',title:'aespa',tone:'lilac',say:'Đen và bạc, một món da hay ánh kim.',
  why:'Nhóm gắn với kiểu Y3K: đen, bạc, da bóng, dây lưng to, bốt. Tháng 6/2026, Lemonade thêm nơ, mũ nồi, màu kẹo cạnh những bộ đen kiểu nhà binh.',
  start:{nam:'Mặc đen từ áo tới giày, thêm đúng một món màu bạc.',nu:'Mặc đen từ áo tới giày, thêm chiếc túi hoặc khuyên màu bạc.'},avoid:'Da bóng, ánh kim và rằn ri cùng lúc thì thành đồ diễn. Một món bóng, còn lại để mờ.',
  mark:{nam:'cargo-black',nu:'skirt-leather'},keys:{nam:['tank-black','cargo-black','boot-lace','belt-wide','glasses-sport'],nu:['biker-black','skirt-leather','cargo-camo','choker-black','beret-black']},guide:'di-concert',words:'kpop k-pop idol hàn quốc nhóm nhạc karina winter giselle ningning y3k',
  sources:[{label:'Vogue Singapore, aespa trong Lemonade, 6/2026',url:'https://vogue.sg/aespa-lemonade-fashion/'},{label:'Marie Claire Đài Loan, aespa hồi Whiplash, 2024',url:'https://www.marieclaire.com.tw/fashion/news/82398'}]},
 {id:'newjeans',part:'kpop',style:'NewJeans',title:'NewJeans',tone:'sky',say:'Áo đấu, áo in hình, quần thật rộng.',
  why:'Đồ rộng của tuổi học trò: áo đấu, thun in hình, jean và quần túi hộp quét gót, sneaker, thêm mũ bucket hay kẹp tóc màu.',
  start:{nam:'Áo thun in hình bạn thích nhất với chiếc jean rộng nhất.',nu:'Áo thun in hình với jean rộng, kẹp thêm hai chiếc kẹp màu lên mái.'},avoid:'Áo đã có hình to thì quần để trơn. Hai món cùng in hình là rối.',
  mark:both('tee-print-white'),keys:{nam:['tee-print-white','jogger-grey','varsity-navy','bucket-denim','headphones'],nu:['tee-print-white','sweat-grey','skirt-denim','hairclip-snap','leg-warmer']},guide:'di-concert',words:'kpop k-pop idol hàn quốc nhóm nhạc hanni minji danielle haerin hyein new jeans',
  sources:[{label:'Vogue Singapore, NewJeans trong How Sweet, 2024',url:'https://vogue.sg/newjeans-how-sweet/'}]},
 {id:'le-sserafim',part:'kpop',style:'LE SSERAFIM',title:'LE SSERAFIM',tone:'sun',say:'Đồ tập gặp đồ da.',
  why:'Thể thao và sang trọng nằm chung một bộ: áo ôm, quần nỉ, áo đấu ở bên này, da đen và bốt ở bên kia.',
  start:{nam:'Áo da hoặc bomber khoác ngoài áo thun trắng và quần nỉ.',nu:'Áo hai dây với quần nỉ, khoác thêm áo da khi ra khỏi phòng tập.'},avoid:'Quần nỉ giãn gối, áo nhăn thì trông như vừa ngủ dậy. Đồ tập phải phẳng và sạch.',
  mark:both('bomber-olive'),keys:{nam:['bomber-olive','jogger-grey','tank-white','boot-lace','cap-black'],nu:['bomber-olive','jogger-grey','cami-white','skirt-leather','earring-hoop']},guide:'di-concert',words:'kpop k-pop idol hàn quốc nhóm nhạc lesserafim le sserafim sakura chaewon yunjin kazuha eunchae',
  sources:[{label:'Star News Korea, Kazuha ở sân bay, 2/2026',url:'https://www.starnewskorea.com/vi/star/2026/02/13/2026021310405089813'},{label:'The Honey Pop, đồ trong MV của nhóm, 2023',url:'https://thehoneypop.com/2023/05/26/build-an-outfit-based-on-eve-psyche-the-bluebeards-wife-mv-by-le-sserafim'}]},
 {id:'ive',part:'kpop',style:'IVE',title:'IVE',tone:'mint',say:'Tiểu thư trường học: kẻ ô, nơ, cà vạt.',
  why:'Đồ đi học may đẹp hơn một chút: bộ kẻ ô, sơ mi xanh với gile và cà vạt đen, blazer, nơ và bốt.',
  start:{nam:'Sơ mi dài tay với chiếc quần ống rộng, thắt cà vạt lỏng một nấc.',nu:'Sơ mi trắng với chân váy ngắn, thêm cà vạt mượn trong nhà.'},avoid:'Nơ, cà vạt, kẻ ô, tất cao dồn vào một bộ thì thành đồng phục hoá trang. Chọn hai.',
  mark:{nam:'vest-black',nu:'dress-pinafore'},keys:{nam:['shirt-long-white','vest-black','wide-grey','tie-stripe','glasses-black'],nu:['dress-pinafore','skirt-tartan','tweed-cream','headband-black','sock-knee-black']},guide:'ca-vat',words:'kpop k-pop idol hàn quốc nhóm nhạc wonyoung yujin liz rei gaeul leeseo',
  sources:[{label:'Fimela, đồ ra phố của IVE, 4/2025',url:'https://www.fimela.com/entertainment/read/5944398/upgrade-gaya-sehari-hari-intip-inspirasi-street-style-ive-biar-makin-fashionable'}]},
 {id:'blackpink',part:'kpop',style:'BLACKPINK',title:'BLACKPINK',tone:'pink',say:'Đen may gọn, jean, thắt lưng to bản.',
  why:'Hai nửa rõ ràng: đồ đen may gọn khi đi sự kiện, còn ngoài đời là áo ôm, jean, thắt lưng to bản và kính râm, tông trung tính.',
  start:{nam:'Áo đen trơn với jean, thêm chiếc thắt lưng to nhất trong nhà.',nu:'Áo đen ôm với jean rộng, thêm thắt lưng và kính râm gọng nhỏ.'},avoid:'Thắt lưng to, kính to, túi to cùng lúc thì không biết nhìn vào đâu.',
  mark:{nam:'blazer-black',nu:'cardigan-pink'},keys:{nam:['blazer-black','jean-wide-blue','wide-black','belt-wide','glasses-oval'],nu:['cami-black','blazer-black','dress-bow','belt-wide','glasses-oval']},guide:'di-concert',words:'kpop k-pop idol hàn quốc nhóm nhạc jennie lisa rose jisoo black pink',
  sources:[{label:'Tiền Phong, BLACKPINK ở Coachella, 4/2026',url:'https://tienphong.vn/blackpink-do-bo-coachella-2026-lisa-gay-chan-dong-jennie-rose-mac-an-toan-post1835656.html'},{label:'Tiền Phong, Jennie mặc đen đi sự kiện, 2026',url:'https://tienphong.vn/dien-mao-jennie-blackpink-gay-sot-post1846558.tpo'}]},
 {id:'bts',part:'kpop',style:'BTS',title:'BTS',tone:'lime',say:'Đồ da, nhiều lớp, cà vạt thả lỏng.',
  why:'Lưu diễn 2026 nhiều đồ da, khoá bạc và lớp chồng lệch nhau. Ngoài đời là sơ mi, cà vạt lỏng, jean rộng, khăn len và kính gọng mảnh.',
  start:{nam:'Sơ mi sọc với jean rộng, thắt cà vạt rồi kéo lỏng xuống.',nu:'Mượn chiếc sơ mi rộng, thắt cà vạt lỏng, mặc với jean rộng.'},avoid:'Cà vạt thắt chặt thì thành đi họp. Kéo xuống một gang tay, mở cúc cổ.',
  mark:both('shirt-stripe'),keys:{nam:['leather-black','shirt-stripe','trench-beige','tie-black','photocard'],nu:['shirt-stripe','jean-wide-blue','biker-black','tie-black','charm-bear']},guide:'ca-vat',words:'kpop k-pop idol hàn quốc nhóm nhạc jungkook jimin suga jin rm jhope taehyung bangtan army',
  sources:[{label:'Vogue Singapore, BTS lưu diễn Arirang, 12/2026',url:'https://vogue.sg/bts-arirang-world-tour-looks/'},{label:'The Star, BTS mặc áo đấu khi lưu diễn, 7/2026',url:'https://www.thestar.com.my/lifestyle/style/2026/07/18/can-football-jersey-tour-looks-from-bts-elevate-blokecore-in-k-fashion'}]},
 {id:'clean-fit',style:'Clean fit',title:'Clean fit',tone:'sky',say:'Ít món, phom vừa, màu nhạt.',
  why:'Năm sáu món hợp nhau, mặc đi mặc lại cả tuần, đang được thích hơn việc chạy theo từng mốt ngắn. Áo trơn, quần ống đứng, giày sạch là đủ.',
  start:{nam:'Lấy chiếc áo trơn phẳng nhất trong tủ, sơ vin, thêm thắt lưng cùng màu giày.',nu:'Lấy chiếc áo trơn phẳng nhất trong tủ, sơ vin nửa vạt rồi kẹp tóc gọn lên.'},avoid:'Áo nhăn, giày bẩn là mất hết chất. Phụ kiện dừng ở hai món.',
  mark:both('shirt-stripe'),keys:{nam:['shirt-stripe','trouser-cream','sneaker-brown','belt-brown','watch-gold'],nu:['shirt-stripe','trouser-cream','sneaker-brown','claw-tortoise','watch-gold']},sources:[KIDAT]},
 {id:'acubi',style:'Acubi',title:'Acubi',tone:'lilac',say:'Xám, đen, rêu, nâu. Trên gọn, dưới rộng.',
  why:'Kiểu mặc từ Hàn Quốc, gần với Y2K nhưng giản dị hơn. Toàn màu trầm nên món nào trong tủ cũng ghép được với nhau.',
  start:{nam:'Áo thun đen vừa người với chiếc quần rộng nhất bạn có, thêm một sợi dây bạc.',nu:'Áo thun đen vừa người với quần rộng hoặc chân váy dài, thêm tai nghe hay mũ len.'},avoid:'Rộng cả trên lẫn dưới thì quần áo nuốt mất người. Giữ một nửa vừa vặn.',
  mark:both('jean-wide-grey'),keys:{nam:['tee-black','jean-wide-grey','sneaker-silver','chain-silver','headphones'],nu:['tee-black','skirt-long-silver','sneaker-silver','headphones','ring-stack']},sources:[{label:'Cardina, Acubi là gì, 4/2026',url:'https://cardina.vn/blogs/phoi-do/acubi-style-la-gi'}]},
 {id:'y2k',style:'Y2K',title:'Y2K đời mới',tone:'pink',say:'Một món nghịch, phần còn lại để yên.',
  why:'Những món đầu năm 2000 còn đáng giữ là áo ngắn ôm, quần ống rộng, kính gọng nhỏ và khăn bandana. Mỗi lần mặc chỉ để một hai món nổi.',
  start:{nam:'Áo in hình với jean rộng, nhét nửa vạt cho thắt lưng lộ ra.',nu:'Baby tee với jean rộng, treo thêm một chiếc charm vào túi.'},avoid:'Đeo hết mọi thứ cùng lúc thì thành đồ hoá trang.',
  mark:{nam:'tee-print-black',nu:'baby-tee-white'},keys:{nam:['tee-print-black','jean-wide-blue','belt-eyelet','glasses-oval','sneaker-silver'],nu:['baby-tee-white','jean-wide-blue','skirt-plaid','charm-star','glasses-oval']},sources:[{label:'Teeworld, Y2K năm 2026, 3/2026',url:'https://teeworld.vn/blog/xu-huong-y2k-2026-gen-z-mac-gi-de-khong-loi-thoi'}]},
 {id:'bong-da',style:'Bóng đá',title:'Áo bóng đá xuống phố',tone:'lime',say:'Áo đấu đi cà phê, đi dạo, đi xem phim.',
  why:'Mùa World Cup 2026 kéo áo đấu ra khỏi sân. Áo rộng mặc với jean hoặc quần baggy và sneaker, trời mát thì thêm lớp khoác nhẹ.',
  start:{nam:'Áo đấu rộng hơn một cỡ với chiếc jean bạn hay mặc nhất.',nu:'Áo đấu với chân váy dài hoặc jean, buộc vạt áo sang một bên.'},avoid:'Đừng mặc cả bộ áo, quần, tất, giày đá bóng, trông như vừa rời sân.',
  mark:both('jersey-red'),keys:{nam:['jersey-red','jersey-green','jort-blue','sneaker-brown','sock-stripe'],nu:['jersey-red','skirt-long-silver','jort-blue','sneaker-brown','earring-hoop']},sources:[{label:'Strivend, đồ xem World Cup cho nam, 5/2026',url:'https://strivend.vn/blog/outfit-xem-world-cup-2026-cho-nam'}]},
 {id:'preppy',style:'Preppy',title:'Preppy',tone:'mint',say:'Như học sinh trường cũ, nhưng thoải mái hơn.',
  why:'Polo kẻ, gile len, chân váy xếp li và loafer mua một lần mặc nhiều năm, hợp cả đi học lẫn đi làm.',
  start:{nam:'Sơ mi dài tay với gile len, thắt cà vạt lỏng một nấc.',nu:'Chân váy xếp li với loafer và một đôi tất cao cổ.'},avoid:'Kẻ ngang, caro, sọc dọc cùng lúc sẽ rối. Một món có hoạ tiết là đủ.',
  mark:{nam:'polo-stripe',nu:'skirt-plaid'},keys:{nam:['polo-stripe','vest-burgundy','trouser-khaki','loafer-brown','tie-stripe'],nu:['polo-stripe','vest-ivory','skirt-plaid','loafer-black','sock-stripe']},sources:[]},
 {id:'coquette',style:'Coquette',title:'Coquette',who:'nu',tone:'rose',say:'Nơ, ren, hoa nhí, màu dịu.',
  why:'Điệu ở mái tóc, cổ áo và đôi tất. Phần còn lại vẫn là đồ mặc hằng ngày nên đi học, đi chơi đều được.',
  start:both('Kẹp một chiếc nơ vào tóc buộc nửa đầu, giữ nguyên bộ đang mặc.'),avoid:'Nơ, ren, bèo dồn hết vào một bộ thì dễ thành phục trang. Hai chi tiết là đẹp.',
  mark:both('dress-floral'),keys:both(['dress-floral','skirt-cream','mary-jane-black','bow-black','pearl-necklace']),sources:[]},
 {id:'duong-pho',style:'Đường phố',title:'Đường phố',who:'nam',tone:'sun',say:'Rộng, nhiều lớp, đi lại thoải mái.',
  why:'Áo in logo to đang hạ nhiệt. Thay vào đó là caro, hoodie và những lớp khoác để mở cúc.',
  start:both('Khoác sơ mi caro ra ngoài áo thun trắng, để mở hết cúc.'),avoid:'Quần quét đất thì mau rách. Gấu chạm mặt giày là vừa.',
  mark:both('flannel-red'),keys:both(['flannel-red','jean-wide-grey','hoodie-black','beanie-grey','cap-black']),sources:[KIDAT]},
 {id:'cong-so-mem',style:'Công sở mềm',title:'Công sở mềm',tone:'peach',say:'Đi làm mà không cứng.',
  why:'Kiểu công sở ôm sát của hai năm trước nhường chỗ cho đồ mềm hơn: quần suông, chân váy dài, giày đế bệt.',
  start:{nam:'Đổi quần tây đen sang quần suông be hoặc trắng ngà, giữ nguyên sơ mi.',nu:'Đổi giày cao gót sang Mary Jane hoặc loafer, giữ nguyên bộ đi làm.'},avoid:'Vải mềm nhăn nhanh, treo sẵn từ tối hôm trước.',
  mark:{nam:'blazer-navy',nu:'skirt-long-brown'},keys:{nam:['shirt-stripe','trouser-khaki','blazer-navy','loafer-brown','belt-brown'],nu:['shirt-stripe','skirt-long-brown','blazer-cream','mary-jane-black','brooch-star']},sources:[KIDAT]},
 {id:'net-viet',style:'Nét Việt',title:'Nét Việt, Tết 2027',tone:'lilac',say:'Áo dài, guốc mộc, thêm một món nhỏ.',
  why:'Tết 2027 người trẻ mặc xen kẽ áo dài truyền thống, áo dài suông và áo bà ba, đi với guốc mộc, kẹp tóc hoặc khăn lụa.',
  start:{nam:'Áo dài trơn một màu với giày da sạch là đủ, không cần đeo thêm nhiều.',nu:'Có áo dài cũ thì thêm guốc mộc và túi cói, khỏi may mới.'},avoid:'Guốc gỗ trơn khi sân ướt. Đi xe máy thì gấp gọn hai tà trước khi ngồi lên yên.',
  mark:{nam:'ao-dai-maroon',nu:'ao-dai-pink'},keys:{nam:['ao-dai-maroon','ao-dai-navy','guoc-moc','loafer-black'],nu:['ao-dai-pink','ao-dai-moss','guoc-moc','bag-straw','hairclip-pearl']},sources:[{label:'Báo An Giang, tủ đồ Tết 2027, 18/12/2026',url:'https://baoangiang.com.vn/tu-ao-dai-den-ao-ba-ba-cach-tan-kham-pha-tu-do-tet-2027-a505394.html'}]}
];
/** Dòng nhỏ dưới phần K-pop: chỉ lấy cảm hứng, không phải đồ của nhóm. */
export const KPOP_NOTE='Tên nhóm chỉ để gọi tên phong cách. App không liên kết với nhóm nhạc hay công ty nào.';
/** Phụ kiện bày ở thẻ “Đang hot”: ít tiền, dùng được với đồ đang có. */
export const HOT_EXTRAS:Record<ClothingWearer,string[]>={
 nam:['belt-wide','glasses-black','chain-pants','photocard','scarf-check','glasses-oval','chain-silver','cap-black','headphones','beanie-grey'],
 nu:['hairclip-snap','earmuff-cream','belt-wide','scarf-leopard','headband-black','photocard','sock-knee-white','glasses-black','choker-black','beret-black','claw-tortoise','bow-black']
};
export const EXTRA_SOURCE=KIDAT;

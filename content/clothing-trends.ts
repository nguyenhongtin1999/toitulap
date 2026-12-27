import type {ClothingWearer} from './clothing-catalog';

// Những gu người trẻ đang mặc, viết lại từ các nguồn ghi ở `sources`, đọc ngày 27/12/2026. Gu nào không ghi nguồn là gu quen lâu nay.
// Mỗi gu trả lời đúng bốn câu: trông thế nào, vì sao đang được mặc, bắt đầu từ món nào đang có, hay sai ở đâu. Không xếp hạng, không mời mua.
export type ClothingTrend={id:string;/** Trùng với `style` của các bộ mẫu trong gu này. */style:string;title:string;who?:ClothingWearer;tone:'sky'|'lilac'|'pink'|'lime'|'peach'|'rose'|'sun'|'mint';say:string;why:string;start:Record<ClothingWearer,string>;avoid:string;/** Món nhìn vào là nhận ra gu, vẽ trong bảng chọn gu. */mark:Record<ClothingWearer,string>;/** Món làm nên gu này: món đồ hoặc phụ kiện. */keys:Record<ClothingWearer,string[]>;sources:{label:string;url:string}[]};
const both=<T>(value:T):Record<ClothingWearer,T>=>({nam:value,nu:value}),KIDAT={label:'Kidat, xu hướng của Gen Z, cập nhật 12/2026',url:'https://kidat.in/blog/gen-z-fashion-trends/'};
export const CLOTHING_TRENDS:ClothingTrend[]=[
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
/** Phụ kiện bày ở thẻ “Đang hot”: ít tiền, dùng được với đồ đang có. */
export const HOT_EXTRAS:Record<ClothingWearer,string[]>={
 nam:['glasses-oval','chain-silver','cap-black','ring-stack','belt-eyelet','headphones','bandana-red','beanie-grey'],
 nu:['claw-tortoise','bow-black','glasses-oval','pearl-necklace','charm-star','brooch-star','earring-hoop','sock-ruffle','ring-stack']
};
export const EXTRA_SOURCE=KIDAT;

import type {ClothingSelection,ClothingView,ClothingWearer} from './clothing-catalog';

// Cẩm nang có hình của Mặc gì: mỗi bài là vài việc làm theo được ngay, mỗi việc một hình. Hình nằm ở public/clothing-assets/cam-nang/<mã bài>-<số>.webp.
export type ClothingHowtoStep={title:string;text:string;/** Lời mô tả hình cho người không nhìn thấy hình. */alt:string;/** Chiều cao hình khi khác các bước còn lại (rộng luôn là 340). */height?:number};
/** Một chữ hay gặp trên thiệp. Mức nào món mẫu chưa tả đúng được thì không có bộ mẫu mà dùng hình vẽ (`drawn`). */
export type ClothingDressCode={title:string;also:string;/** Lời dặn riêng cho đồ nam và đồ nữ. */say:Record<ClothingWearer,string>;nam?:ClothingSelection;nu?:ClothingSelection;drawn?:string};
export type ClothingHowto={id:string;title:string;category:string;note:string;tone:string;target:ClothingView;/** Làm hết bài mất chừng bao lâu. */time:string;/** Bước có hình tiêu biểu nhất, dùng làm bìa. */cover:number;height?:number;steps:ClothingHowtoStep[];codes?:ClothingDressCode[];care?:boolean;tip?:string;sources:{label:string;url:string}[]};

const both=(text:string)=>({nam:text,nu:text}),bag=(selection:Omit<ClothingSelection,'layer'|'bag'>&Partial<ClothingSelection>):ClothingSelection=>({layer:'layer-none',bag:'bag-none',...selection});

export const CLOTHING_HOWTOS:ClothingHowto[]=[
 {id:'do-do',cover:1,title:'Đo đồ đang vừa để mua online',category:'Mua đồ',note:'Bốn số đo của món bạn thích nhất đáng tin hơn chữ S, M, L.',tone:'sky',target:'capsule',time:'5 phút',steps:[
  {title:'Trải món đang vừa nhất',text:'Cài hết khuy, kéo khóa, vuốt phẳng trên sàn hoặc giường. Đừng kéo căng vải.',alt:'Áo thun trải phẳng, thước dây đặt bên cạnh'},
  {title:'Áo: đo bốn chỗ',text:'A là ngang ngực, từ nách này sang nách kia. B là dài áo, từ đỉnh vai sát cổ thẳng xuống gấu. C là ngang vai, từ đường may vai này sang vai kia. D là dài tay, từ đường may vai xuống cửa tay.',alt:'Áo thun với bốn đường đo A, B, C, D'},
  {title:'Quần: đo bốn chỗ',text:'A là ngang cạp khi cạp nằm phẳng. B là ngang mông, chỗ rộng nhất. C là đáy, từ đường may đáy lên mép cạp. D là dài trong, từ đáy xuống gấu.',alt:'Quần với bốn đường đo A, B, C, D',height:316},
  {title:'Đặt cạnh bảng size của shop',text:'Shop có thể ghi số đo phẳng hoặc số đo vòng. Ngang ngực 52 cm và vòng ngực 104 cm là cùng một chiếc áo: lấy số phẳng nhân đôi rồi mới so.',alt:'Hai thẻ số đo 52 cm phẳng và 104 cm vòng, nối bằng dấu bằng'},
  {title:'Phân vân hai size',text:'Áo thì ưu tiên số vai và ngực, quần thì ưu tiên số cạp và mông. Chiều dài thừa còn lên gấu được, chỗ chật thì khó nới.',alt:'Hai chiếc áo một nhỏ một lớn đặt cạnh nhau'}],
  tip:'Ghi bốn số này vào điện thoại một lần, lần sau mua món cùng loại chỉ cần mở ra so.',sources:[{label:'Bridge & Burn, hướng dẫn đo đồ',url:'https://www.bridgeandburn.com/pages/fit-guide'},{label:'Printful, cách đo áo thun',url:'https://www.printful.com/blog/how-to-measure-a-t-shirt'}]},
 {id:'do-chan',cover:1,title:'Đo chân trước khi đặt giày',category:'Mua đồ',note:'Một tờ giấy, một cây bút, và đo vào cuối ngày.',tone:'lime',target:'capsule',time:'3 phút',steps:[
  {title:'Chờ tới chiều tối',text:'Chân nở ra sau một ngày đứng và đi, nên đo lúc này đôi giày sẽ không bị chật. Mang đúng loại tất bạn định đi cùng.',alt:'Mặt trời sắp lặn bên cạnh một bàn chân'},
  {title:'Vẽ khi đang đứng',text:'Đặt giấy sát tường, gót chạm tường, đứng dồn đều hai chân. Vạch một nét ngay đầu ngón dài nhất, không nhất thiết là ngón cái.',alt:'Bàn chân đặt trên tờ giấy sát tường, một vạch ở đầu ngón chân'},
  {title:'Đo từ mép giấy tới vạch',text:'Làm cả hai chân. Hai bên thường lệch nhau một chút, lấy số của bên dài hơn.',alt:'Thước đo từ mép giấy tới vạch, ghi 25,2 cm'},
  {title:'Chừa khoảng 1 cm ở mũi',text:'Từ ngón dài nhất tới mũi giày nên còn chừng 1 đến 1,3 cm. So với cột dài chân trong bảng size của đúng hãng đó, vì cùng số 40 mỗi hãng một cỡ.',alt:'Bàn chân nằm trong đế giày, còn hở khoảng 1 cm ở mũi'}],
  sources:[{label:'Hội Phẫu thuật chỉnh hình Hoa Kỳ (AAOS)',url:'https://orthoinfo.aaos.org/en/staying-healthy/footwear-guide'},{label:'Trường Y Harvard',url:'https://www.health.harvard.edu/pain/10-tips-for-finding-the-right-shoes'}]},
 {id:'la-so-mi',cover:4,height:244,title:'Là một chiếc sơ mi',category:'Chăm đồ',note:'Đi từ phần nhỏ tới phần lớn thì chỗ vừa là xong không nhăn lại.',tone:'pink',target:'care',time:'7 phút',steps:[
  {title:'Xem nhãn, làm ẩm nhẹ',text:'Ba chấm trên hình bàn là: tối đa 200°C, hợp cotton và lanh. Hai chấm: 150°C, hợp polyester, len, lụa. Một chấm: 110°C. Vải hơi ẩm dễ phẳng hơn vải khô.',alt:'Sơ mi với bình xịt nước và ký hiệu bàn là ba chấm'},
  {title:'Cổ áo',text:'Dựng cổ lên, là mặt trong rồi mặt ngoài. Đi từ hai đầu nhọn vào giữa để cổ không bị dồn nếp.',alt:'Cổ sơ mi được tô sáng, mũi tên đi từ hai đầu cổ vào giữa'},
  {title:'Cổ tay và tay áo',text:'Mở khuy cổ tay, là phẳng cổ tay trước. Rồi vuốt tay áo theo đường may và là từ vai xuống.',alt:'Hai tay áo được tô sáng, mũi tên đi từ vai xuống cổ tay'},
  {title:'Cầu vai',text:'Mắc một bên vai vào đầu nhọn của cầu là, là từ vai vào giữa lưng. Làm nốt bên kia.',alt:'Hai bên vai áo được tô sáng, mũi tên đi từ vai vào giữa'},
  {title:'Thân sau, rồi hai thân trước',text:'Là theo đường thẳng từ trên xuống, không xoay tròn. Tới hàng khuy thì lách mũi bàn là quanh khuy, đừng đè lên khuy.',alt:'Thân áo được tô sáng, mũi tên đi từ trên xuống'},
  {title:'Treo lên ngay',text:'Cài khuy trên cùng cho cổ đứng, để áo nguội hẳn rồi mới mặc hoặc cất. Mặc lúc vải còn nóng rất dễ nhăn lại.',alt:'Sơ mi treo trên móc'}],
  care:true,sources:[{label:'GINETEX, ký hiệu chăm sóc vải',url:'https://www.ginetex.net/userfiles/files/gin_bro_gb_rz_brochure_web.pdf'},{label:'Downy, cách là sơ mi',url:'https://downy.com/en-us/fabric-softener-tips/wrinkle-prevention-tips/how-to-iron-a-dress-shirt'}]},
 {id:'nhan-giat',cover:0,height:196,title:'Đọc nhãn giặt trong nửa phút',category:'Chăm đồ',note:'Chỉ có năm hình. Biết năm hình này là không còn giặt hỏng đồ.',tone:'mint',target:'care',time:'1 phút',steps:[
  {title:'Chậu nước là giặt',text:'Số trong chậu là nhiệt độ nước cao nhất. Bàn tay là giặt tay. Gạch dưới chậu là chọn chế độ nhẹ. Gạch chéo là không giặt nước.',alt:'Bốn hình chậu nước: ghi 40, có bàn tay, có gạch dưới, bị gạch chéo'},
  {title:'Tam giác là thuốc tẩy',text:'Tam giác trống: tẩy được. Có hai vạch chéo bên trong: chỉ dùng loại tẩy oxy, không có clo. Gạch chéo cả hình: không tẩy.',alt:'Ba hình tam giác: trống, có hai vạch, bị gạch chéo'},
  {title:'Hình vuông là làm khô',text:'Có vòng tròn bên trong là sấy máy được, một chấm thì sấy nhẹ. Vạch đứng là phơi trên dây, vạch ngang là phơi nằm phẳng.',alt:'Bốn hình vuông: vòng tròn một chấm, bị gạch chéo, vạch đứng, vạch ngang'},
  {title:'Bàn là đếm chấm',text:'Một chấm tối đa 110°C, hai chấm 150°C, ba chấm 200°C. Gạch chéo là không là.',alt:'Bốn hình bàn là: một chấm, hai chấm, ba chấm, bị gạch chéo'},
  {title:'Vòng tròn là mang ra tiệm',text:'Vòng tròn có chữ là giặt khô chuyên nghiệp, chữ cái dành cho thợ. Gạch chéo là không giặt khô.',alt:'Ba hình tròn: có chữ P, có chữ W, bị gạch chéo'}],
  care:true,sources:[{label:'GINETEX, hiệp hội quản lý bộ ký hiệu',url:'https://www.ginetex.net/userfiles/files/gin_bro_gb_rz_brochure_web.pdf'},{label:'Bosch, giải thích ký hiệu giặt',url:'https://www.bosch-home.com/mt/bosch-innovations/washing-symbols'}]},
 {id:'vet-ban',cover:0,title:'Dính bẩn: làm gì trong 5 phút đầu',category:'Chăm đồ',note:'Thấm chứ đừng chà, và khoan dùng nước nóng.',tone:'peach',target:'care',time:'5 phút',steps:[
  {title:'Vết nào cũng vậy: thấm trước',text:'Ấn khăn sạch để hút, đổi mặt khăn liên tục. Chà mạnh chỉ làm vết loang và lún sâu hơn.',alt:'Khăn trắng ấn lên một vết bẩn trên áo'},
  {title:'Cà phê, trà, nước ngọt',text:'Xả nước mát từ mặt sau của vải cho vết trôi ngược ra. Thoa nước giặt, chờ vài phút rồi giặt như thường.',alt:'Vết nâu trên áo, nước chảy từ mặt sau vải'},
  {title:'Dầu mỡ',text:'Nước không kéo được dầu. Thoa một giọt nước rửa bát hoặc nước giặt, xoa nhẹ, để vài phút, rồi giặt ở mức nước ấm nhất mà nhãn cho phép.',alt:'Vết dầu trên áo với một giọt nước rửa bát'},
  {title:'Máu, sữa, trứng',text:'Chỉ dùng nước lạnh. Nước nóng làm chất đạm bám chặt vào sợi vải. Ngâm lạnh, xoa nước giặt rồi mới giặt.',alt:'Vết đỏ trên áo ngâm trong chậu nước lạnh'},
  {title:'Mực bút bi',text:'Lót khăn dưới vết, chấm cồn rửa tay bằng bông, thay bông khi đã lem mực. Thử trước ở gấu áo xem có phai màu không.',alt:'Vết mực xanh trên áo, bông tẩm cồn chấm từ ngoài vào'},
  {title:'Còn vết thì đừng sấy',text:'Hơi nóng của máy sấy và bàn là làm vết bám luôn. Giặt lại tới khi sạch rồi mới làm khô bằng nhiệt.',alt:'Máy sấy và bàn là bị gạch chéo cạnh chiếc áo còn vết'}],
  care:true,tip:'Đồ chỉ giặt khô, lụa hay len thì thấm khô rồi mang ra tiệm, nói rõ là vết gì.',sources:[{label:'Mississippi State University Extension',url:'https://extension.msstate.edu/sites/default/files/publications/publications/p1400.pdf'},{label:'Iowa State University Extension',url:'https://blogs.extension.iastate.edu/answerline/2022/12/13/holiday-stains'}]},
 {id:'gap-ao',cover:5,height:232,title:'Gấp áo đứng được trong vali',category:'Tủ đồ',note:'Mở ra là thấy hết, rút một chiếc không làm đổ cả chồng.',tone:'lilac',target:'capsule',time:'1 phút mỗi áo',steps:[
  {title:'Trải áo, vuốt phẳng',text:'Tưởng tượng thân áo chia làm ba phần dọc bằng nhau.',alt:'Áo thun trải phẳng với hai đường kẻ dọc'},
  {title:'Gấp một bên vào giữa',text:'Gấp cả tay áo theo, mép gấp chạy thẳng từ cạnh cổ xuống gấu.',alt:'Bên phải áo đã gấp vào giữa'},
  {title:'Gấp nốt bên kia',text:'Áo thành một dải dài, hai cạnh song song.',alt:'Cả hai bên đã gấp, áo thành một dải dọc'},
  {title:'Gấp gấu lên gần cổ',text:'Chừa khoảng hai ngón tay phía dưới cổ để phần dày nằm trong.',alt:'Gấu áo gấp lên gần tới cổ'},
  {title:'Gấp làm ba rồi dựng đứng',text:'Miếng áo chắc tay là tự đứng được. Xếp cạnh nhau như gáy sách.',alt:'Áo đã gấp thành miếng nhỏ, bốn miếng xếp đứng cạnh nhau'},
  {title:'Vào vali',text:'Giày và đồ nặng nằm sát phía bánh xe, áo dựng đứng ở giữa, đồ dễ nhăn trải trên cùng.',alt:'Vali mở nhìn từ trên: giày ở đáy phía bánh xe, áo dựng đứng ở giữa'}],
  sources:[]},
 {id:'treo-gap',cover:0,title:'Món nào treo, món nào gấp',category:'Tủ đồ',note:'Đồ dệt thoi thì treo, đồ dệt kim thì gấp.',tone:'sun',target:'capsule',time:'2 phút đọc',steps:[
  {title:'Treo lên',text:'Sơ mi, blazer, váy, chân váy, quần tây. Đây là những món dễ nhăn. Cài khuy trên cùng của sơ mi để cổ không đổ.',alt:'Sơ mi, váy và quần tây treo trên thanh'},
  {title:'Gấp lại',text:'Áo len, cardigan, đồ thun, đồ tập. Treo lâu thì sức nặng kéo vai và cổ áo giãn ra.',alt:'Áo len và áo thun gấp thành chồng'},
  {title:'Sao cũng được',text:'Áo thun dày, quần jean, áo khoác jean. Chọn cách nào giúp bạn dễ nhìn thấy đồ hơn.',alt:'Áo thun và quần jean, một chiếc treo một chiếc gấp'},
  {title:'Để hở một chút',text:'Đưa cả bàn tay vào giữa các móc được là vừa. Nhét chật thì đồ vừa nhăn vừa bí hơi ẩm.',alt:'Các móc áo cách nhau đều trên thanh'}],
  care:true,sources:[{label:'Irish Times, dẫn lời The Woolmark Company',url:'https://www.irishtimes.com/life-style/fashion/2022/06/02/how-to-organise-your-wardrobe-to-make-getting-dressed-easier'},{label:'IKEA, sắp xếp quần áo',url:'https://www.ikea.com/us/en/rooms/bedroom/how-to/how-to-organize-your-clothes-pub9c325b77'}]},
 {id:'mua-nom',cover:0,title:'Giữ tủ không mốc mùa nồm',category:'Chăm đồ',note:'Mốc cần ẩm. Bớt ẩm là bớt mốc.',tone:'sky',target:'care',time:'10 phút cuối tuần',steps:[
  {title:'Khô hẳn mới cất',text:'Sờ gấu và nách áo, còn mát tay là còn ẩm. Đồ ướt nên được làm khô trong vòng một tới hai ngày để mốc không kịp mọc.',alt:'Áo phơi trên dây với quạt thổi'},
  {title:'Giữ phòng dưới 60% ẩm',text:'Ngày nồm thì đóng cửa sổ, bật máy hút ẩm hoặc chế độ Dry của điều hoà. Một chiếc ẩm kế nhỏ cho bạn biết khi nào cần bật.',alt:'Ẩm kế chỉ dưới 60 phần trăm'},
  {title:'Chừa chỗ cho gió',text:'Kê tủ cách tường vài phân, không nhét chật. Ngày nắng khô mở cửa tủ nửa buổi.',alt:'Tủ mở cửa, đồ treo thưa'},
  {title:'Đồ da và đồ ít mặc',text:'Lau khô, để nơi thoáng, đừng bọc kín trong túi nilon. Thêm gói hút ẩm và thay khi đã no nước.',alt:'Giày da và túi đặt trên kệ cạnh gói hút ẩm'},
  {title:'Lỡ có đốm mốc',text:'Mang ra ngoài trời, đeo khẩu trang, chải nhẹ cho sạch bụi mốc rồi giặt riêng theo nhãn và phơi thật khô. Đồ da hay đồ quý thì hỏi tiệm.',alt:'Bàn chải chải đốm mốc trên áo ở ngoài trời'}],
  care:true,sources:[{label:'Cơ quan Bảo vệ Môi trường Mỹ (EPA)',url:'https://www.epa.gov/mold/ten-things-you-should-know-about-mold'}]},
 {id:'so-vin',cover:1,height:280,title:'Ba kiểu sơ vin dễ mặc',category:'Phối đồ',note:'Cùng một áo một quần, đổi cách nhét gấu là ra vẻ khác.',tone:'grass',target:'mix',time:'1 phút',steps:[
  {title:'Nhét gọn cả vòng',text:'Hợp đi làm, dự tiệc. Kéo phẳng trước, gấp phần vải thừa hai bên hông ra sau rồi mới nhét để eo không phồng.',alt:'Sơ mi nhét gọn trong quần, thấy trọn cạp quần'},
  {title:'Nhét nửa vạt trước',text:'Hợp đi chơi, hẹn cà phê. Chỉ nhét một nắm tay vải phía trước, hai bên và phía sau thả tự nhiên.',alt:'Chỉ phần gấu trước của áo nhét vào quần'},
  {title:'Thả ngoài',text:'Áo gấu ngang, dài tới khoảng giữa khoá quần là vừa. Dài hơn thì chân trông ngắn lại.',alt:'Sơ mi thả ngoài, gấu áo ngang giữa khoá quần'}],
  tip:'Áo gấu lượn dài trước và sau được may để nhét vào quần. Áo gấu ngang thì thả ngoài đẹp hơn.',sources:[]},
 {id:'xan-tay',cover:1,height:206,title:'Xắn tay sơ mi không tuột',category:'Phối đồ',note:'Ba lần gấp, cả ngày không phải kéo lại.',tone:'rose',target:'mix',time:'30 giây',steps:[
  {title:'Mở hết khuy tay',text:'Cả khuy cổ tay lẫn khuy nhỏ ở khe tay. Vuốt tay áo cho thẳng.',alt:'Tay sơ mi thẳng, khuy cổ tay đã mở'},
  {title:'Lật một lần thật dài',text:'Lộn cổ tay ngược ra ngoài, kéo lên tới ngay dưới khuỷu.',alt:'Cổ tay áo lật ngược lên tới gần khuỷu'},
  {title:'Gấp phần dưới lên',text:'Gấp phần vải còn lại che lên cổ tay, chừa mép cổ tay ló ra một chút. Chính nếp này giữ cho tay áo không tuột.',alt:'Phần dưới gấp lên, mép cổ tay còn ló ra'}],
  sources:[]},
 {id:'dress-code',cover:0,height:236,title:'Thiệp ghi dress code thì mặc gì',category:'Theo dịp',note:'Sáu chữ hay gặp trên thiệp mời, kèm bộ mẫu để hình dung.',tone:'lilac',target:'occasion',time:'2 phút đọc',steps:[
  {title:'Đọc hết tấm thiệp trước',text:'Giờ, địa điểm và cách in thiệp nói rất nhiều: tiệc tối ở khách sạn trang trọng hơn tiệc trưa ngoài trời. Chưa rõ thì nhắn hỏi chủ tiệc, không ai thấy phiền vì câu hỏi này.',alt:'Tấm thiệp mời với dòng dress code được khoanh lại'}],
  codes:[
   {title:'Casual',also:'Thoải mái, tự do',say:both('Đồ sạch, phẳng, lành lặn là được. Jean, áo thun, sneaker đều ổn.'),nam:bag({top:'tee-white',bottom:'jean-blue',shoes:'sneaker-white'}),nu:bag({top:'tee-butter',bottom:'jean-blue',shoes:'sneaker-white'})},
   {title:'Smart casual',also:'Thoải mái nhưng chỉn chu',say:{nam:'Đổi áo thun lấy polo hoặc sơ mi, đổi sneaker lấy giày lười.',nu:'Đổi áo thun lấy sơ mi hoặc áo kiểu, đổi sneaker lấy giày lười hoặc giày bệt.'},nam:bag({top:'polo-navy',bottom:'trouser-khaki',shoes:'loafer-brown'}),nu:bag({top:'shirt-pink',bottom:'trouser-cream',shoes:'loafer-black'})},
   {title:'Business casual',also:'Lịch sự công sở, không cần cà vạt',say:{nam:'Sơ mi có cổ với quần tây, giày da. Tránh jean rách, dép và áo in chữ to.',nu:'Sơ mi hoặc áo kiểu với quần tây hay chân váy. Tránh jean rách, dép lê và áo in chữ to.'},nam:bag({top:'shirt-blue',bottom:'trouser-navy',shoes:'loafer-black'}),nu:bag({top:'shirt-blue',bottom:'skirt-charcoal',shoes:'heel-black'})},
   {title:'Cocktail, semi-formal',also:'Tiệc tối, đám cưới',say:{nam:'Đúng chuẩn là bộ vest tối màu với sơ mi. Chưa có vest thì blazer tối màu, quần tây và giày da là bộ gần nhất.',nu:'Váy dài khoảng gối, bộ đồ lụa hoặc bộ vest nữ. Giày kín mũi hoặc gót thấp.'},nam:bag({top:'shirt-white',bottom:'trouser-navy',layer:'blazer-navy',shoes:'loafer-black'}),nu:bag({top:'dress-black',bottom:'bottom-none',shoes:'heel-black'})},
   {title:'Formal, black tie',also:'Rất trang trọng',say:{nam:'Tuxedo hoặc vest đen với nơ. Thiệp cưới Việt ghi mức này thì áo dài nam cũng rất đẹp. Thuê cho một buổi thường lợi hơn mua.',nu:'Đầm dạ hội dài. Thiệp cưới Việt ghi mức này thì áo dài là lựa chọn đẹp. Thuê cho một buổi thường lợi hơn mua.'},drawn:'dress-code'},
   {title:'Theo màu',also:'Ví dụ: trắng và be',say:{nam:'Mặc đúng một trong các màu ghi trên thiệp là đủ, không cần cả bộ. Sơ mi trắng với quần be là đã đúng rồi.',nu:'Mặc đúng một trong các màu ghi trên thiệp là đủ, không cần cả bộ. Với đám cưới, nhường màu trắng tinh cho cô dâu trừ khi thiệp có ghi.'},nam:bag({top:'shirt-white',bottom:'trouser-khaki',shoes:'loafer-brown'}),nu:bag({top:'tee-cream',bottom:'skirt-cream',shoes:'heel-cream'})}],
  sources:[{label:'Viện Emily Post, hướng dẫn dress code',url:'https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie'}]}
];
export const clothingHowto=(id:string)=>CLOTHING_HOWTOS.find(item=>item.id===id)||null;
export const howtoPicture=(id:string,step:number)=>'/clothing-assets/cam-nang/'+id+'-'+(step+1)+'.webp';
/** Chiều cao hình của một bước khi rộng 340, để trang chừa sẵn chỗ trước khi ảnh tải xong. */
export const howtoHeight=(howto:ClothingHowto,step:number)=>howto.steps[step]?.height||howto.height||226;

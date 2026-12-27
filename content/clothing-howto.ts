import type {ClothingSelection,ClothingView,ClothingWearer} from './clothing-catalog';

// Cẩm nang có hình của Mặc gì: mỗi bài là vài việc làm theo được ngay, mỗi việc một hình. Hình nằm ở public/clothing-assets/cam-nang/<mã bài>-<số>.webp.
export type ClothingHowtoStep={title:string;text:string;/** Lời mô tả hình cho người không nhìn thấy hình. */alt:string;/** Chiều cao hình khi khác các bước còn lại (rộng luôn là 340). */height?:number;/** Bước có món chỉ một bên mặc thì đồ nam có hình riêng, tên tệp thêm -nam; chữ nào để trống thì dùng chung. */nam?:{text?:string;alt?:string}};
/** Một chữ hay gặp trên thiệp. Mức nào món mẫu chưa tả đúng được thì không có bộ mẫu mà dùng hình vẽ (`drawn`). */
export type ClothingDressCode={title:string;also:string;/** Lời dặn riêng cho đồ nam và đồ nữ. */say:Record<ClothingWearer,string>;nam?:ClothingSelection;nu?:ClothingSelection;drawn?:string};
export type ClothingHowto={id:string;title:string;category:string;note:string;tone:string;target:ClothingView;/** Làm hết bài mất chừng bao lâu. */time:string;/** Bước có hình tiêu biểu nhất, dùng làm bìa. */cover:number;height?:number;/** Gọi mỗi phần là gì khi không phải là các bước, ví dụ “chỗ cần xem”. */unit?:string;/** Bài chỉ hợp với một bên. */who?:ClothingWearer;steps:ClothingHowtoStep[];codes?:ClothingDressCode[];care?:boolean;tip?:string;sources:{label:string;url:string}[]};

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
  {title:'Vào vali',text:'Giày và đồ nặng nằm sát phía bánh xe, áo dựng đứng ở giữa, đồ dễ nhăn trải trên cùng.',alt:'Vali mở nhìn từ trên: giày ở đáy phía bánh xe, áo dựng đứng ở giữa',nam:{}}],
  sources:[]},
 {id:'treo-gap',cover:0,title:'Món nào treo, món nào gấp',category:'Tủ đồ',note:'Đồ dệt thoi thì treo, đồ dệt kim thì gấp.',tone:'sun',target:'capsule',time:'2 phút đọc',steps:[
  {title:'Treo lên',text:'Sơ mi, blazer, váy, chân váy, quần tây. Đây là những món dễ nhăn. Cài khuy trên cùng của sơ mi để cổ không đổ.',alt:'Sơ mi, váy và quần tây treo trên thanh',nam:{text:'Sơ mi, blazer, quần tây. Đây là những món dễ nhăn. Cài khuy trên cùng của sơ mi để cổ không đổ.',alt:'Sơ mi, blazer và quần tây treo trên thanh'}},
  {title:'Gấp lại',text:'Áo len, cardigan, đồ thun, đồ tập. Treo lâu thì sức nặng kéo vai và cổ áo giãn ra.',alt:'Áo len và áo thun gấp thành chồng'},
  {title:'Sao cũng được',text:'Áo thun dày, quần jean, áo khoác jean. Chọn cách nào giúp bạn dễ nhìn thấy đồ hơn.',alt:'Áo thun và quần jean, một chiếc treo một chiếc gấp',nam:{}},
  {title:'Để hở một chút',text:'Đưa cả bàn tay vào giữa các móc được là vừa. Nhét chật thì đồ vừa nhăn vừa bí hơi ẩm.',alt:'Các móc áo cách nhau đều trên thanh',nam:{}}],
  care:true,sources:[{label:'Irish Times, dẫn lời The Woolmark Company',url:'https://www.irishtimes.com/life-style/fashion/2022/06/02/how-to-organise-your-wardrobe-to-make-getting-dressed-easier'},{label:'IKEA, sắp xếp quần áo',url:'https://www.ikea.com/us/en/rooms/bedroom/how-to/how-to-organize-your-clothes-pub9c325b77'}]},
 {id:'mua-nom',cover:0,title:'Giữ tủ không mốc mùa nồm',category:'Chăm đồ',note:'Mốc cần ẩm. Bớt ẩm là bớt mốc.',tone:'sky',target:'care',time:'10 phút cuối tuần',steps:[
  {title:'Khô hẳn mới cất',text:'Sờ gấu và nách áo, còn mát tay là còn ẩm. Đồ ướt nên được làm khô trong vòng một tới hai ngày để mốc không kịp mọc.',alt:'Áo phơi trên dây với quạt thổi'},
  {title:'Giữ phòng dưới 60% ẩm',text:'Ngày nồm thì đóng cửa sổ, bật máy hút ẩm hoặc chế độ Dry của điều hoà. Một chiếc ẩm kế nhỏ cho bạn biết khi nào cần bật.',alt:'Ẩm kế chỉ dưới 60 phần trăm'},
  {title:'Chừa chỗ cho gió',text:'Kê tủ cách tường vài phân, không nhét chật. Ngày nắng khô mở cửa tủ nửa buổi.',alt:'Tủ mở cửa, đồ treo thưa',nam:{}},
  {title:'Đồ da và đồ ít mặc',text:'Lau khô, để nơi thoáng, đừng bọc kín trong túi nilon. Thêm gói hút ẩm và thay khi đã no nước.',alt:'Giày da và túi đặt trên kệ cạnh gói hút ẩm',nam:{alt:'Giày da và balo đặt trên kệ cạnh gói hút ẩm'}},
  {title:'Lỡ có đốm mốc',text:'Mang ra ngoài trời, đeo khẩu trang, chải nhẹ cho sạch bụi mốc rồi giặt riêng theo nhãn và phơi thật khô. Đồ da hay đồ quý thì hỏi tiệm.',alt:'Bàn chải chải đốm mốc trên áo ở ngoài trời'}],
  care:true,sources:[{label:'Cơ quan Bảo vệ Môi trường Mỹ (EPA)',url:'https://www.epa.gov/mold/ten-things-you-should-know-about-mold'}]},
 {id:'so-vin',unit:'kiểu',cover:1,height:280,title:'Ba kiểu sơ vin dễ mặc',category:'Phối đồ',note:'Cùng một áo một quần, đổi cách nhét gấu là ra vẻ khác.',tone:'grass',target:'mix',time:'1 phút',steps:[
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
  sources:[{label:'Viện Emily Post, hướng dẫn dress code',url:'https://emilypost.com/advice/attire-guide-dress-codes-from-casual-to-white-tie'}]},
 // Mười hai bài thay cho những bài chỉ có chữ (27/12/2026). Mỗi bài đã đối chiếu với nguồn ghi ở cuối bài.
 {id:'cuc-ao',cover:3,title:'Đính lại cúc áo',category:'Chăm đồ',note:'Một cây kim, một chiếc tăm, và cúc không bung lại nữa.',tone:'sun',target:'care',time:'5 phút',steps:[
  {title:'Xỏ kim, thắt nút',text:'Cắt khoảng 50 cm chỉ cùng màu với chỉ ở những cúc khác. Xỏ kim, chập đôi sợi chỉ rồi thắt nút ở cuối.',alt:'Cây kim đã xỏ chỉ đôi, nút thắt ở cuối sợi'},
  {title:'Tìm đúng chỗ cũ',text:'Cài những cúc còn lại cho hai vạt khớp nhau. Điểm nằm giữa khuyết áo là chỗ đặt cúc, chấm một dấu bút chì nhỏ.',alt:'Hai vạt áo khớp nhau, một dấu chấm nằm giữa khuyết áo'},
  {title:'Đặt cúc, kê một chiếc tăm',text:'Đâm kim từ mặt trái lên để nút thắt nằm khuất. Đặt chiếc tăm ngang mặt cúc, tăm giữ cho chỉ không bị rút quá sát vải.',alt:'Cúc áo bốn lỗ với chiếc tăm nằm ngang ở giữa'},
  {title:'Khâu 5 đến 6 lượt',text:'Lên lỗ này, xuống lỗ kia, kéo chỉ vừa tay. Cúc bốn lỗ thì đi chéo chữ X hoặc hai vạch song song, nhìn theo những cúc còn lại trên áo.',alt:'Chỉ khâu chéo chữ X qua bốn lỗ cúc, chiếc tăm nằm dưới chỉ'},
  {title:'Rút tăm, quấn chân cúc',text:'Rút tăm ra rồi nhấc cúc lên. Quấn chỉ vài vòng quanh đoạn chỉ giữa cúc và vải, cúc sẽ đứng và cài vào không bị rúm.',alt:'Nhìn ngang: chỉ quấn quanh đoạn giữa cúc và vải'},
  {title:'Khoá chỉ ở mặt trái',text:'Đâm kim xuống mặt trái, khâu ba mũi nhỏ chồng lên nhau, luồn kim qua vòng chỉ cuối rồi cắt.',alt:'Mặt trái của vải với ba mũi khâu nhỏ và chiếc kéo cắt chỉ'}],
  tip:'Nhiều chiếc áo có sẵn cúc dự phòng, may ở mặt trong vạt áo hoặc trên nhãn bên hông.',sources:[{label:'University of Florida IFAS Extension',url:'https://ask.ifas.ufl.edu/publication/4H414'},{label:'University of Arkansas Extension',url:'https://www.uaex.uada.edu/publications/pdf/FSFCS241.pdf'}]},
 {id:'giay-trang',cover:3,title:'Giày trắng lại trắng',category:'Chăm đồ',note:'Đế chà mạnh, thân nhẹ tay, rồi hong chỗ râm.',tone:'sky',target:'care',time:'15 phút',steps:[
  {title:'Tháo dây, chải khô',text:'Rút dây và miếng lót ra. Chải hết bụi cát ở thân và đế khi giày còn khô, để bụi không thành bùn lúc gặp nước.',alt:'Đôi giày trắng đã tháo dây, bàn chải khô phủi bụi'},
  {title:'Ngâm dây riêng',text:'Pha nước ấm với vài giọt nước rửa bát. Ngâm dây, vò bằng tay rồi xả sạch.',alt:'Dây giày ngâm trong chậu nước có bọt'},
  {title:'Chà đế trước',text:'Đế cao su chịu được chà mạnh hơn thân giày. Nhúng bàn chải vào nước xà phòng, đi một vòng quanh mép đế.',alt:'Bàn chải có bọt chà dọc mép đế giày'},
  {title:'Thân giày thì nhẹ tay',text:'Vải thì chải xoay tròn với ít bọt, da thì lau bằng khăn ẩm. Thấm bọt bẩn bằng khăn sạch, đừng dội ướt cả đôi.',alt:'Khăn ẩm lau thân giày, mũi tên đi vòng tròn'},
  {title:'Nhét giấy, hong chỗ râm',text:'Nhét giấy trắng vào trong để giày giữ dáng và mau khô. Để chỗ thoáng ít nhất 8 giờ, đừng sấy nóng hay phơi nắng gắt.',alt:'Đôi giày trắng nhét giấy, đặt trong bóng râm cạnh đồng hồ 8 giờ'}],
  tip:'Giày da thì không dùng thuốc tẩy. Vết ố còn lại sau hai lần làm sạch thường không ra nữa.',sources:[{label:'Nike, cách làm sạch giày',url:'https://www.nike.com/a/how-to-clean-shoes'},{label:'Nike, làm sạch giày trắng',url:'https://www.nike.com/au/a/how-to-clean-white-shoes'}]},
 {id:'do-cu',cover:0,unit:'chỗ cần xem',title:'Chọn đồ cũ không hớ',category:'Mua đồ',note:'Bảy chỗ cần xem trước khi trả tiền, hai phút một món.',tone:'lime',target:'capsule',time:'2 phút mỗi món',steps:[
  {title:'Giơ lên chỗ sáng',text:'Ánh sáng xuyên qua vải làm lộ lỗ thủng nhỏ, chỗ sờn và vết vá mà nhìn trên móc không thấy.',alt:'Áo giơ trước mặt trời, một lỗ nhỏ lọt sáng được khoanh lại'},
  {title:'Nách và cổ áo',text:'Vết ố vàng ở hai chỗ này rất khó giặt hết. Thấy rồi thì coi như nó sẽ ở lại.',alt:'Áo thun trắng ố vàng ở hai bên nách và cổ, được khoanh lại'},
  {title:'Kéo nhẹ đường may',text:'Cầm hai bên đường may kéo nhẹ. Chỉ hở ra thì sẽ phải khâu lại.',alt:'Hai tay kéo nhẹ hai bên đường may, chỉ hở ra ở giữa'},
  {title:'Khoá kéo, thử vài lần',text:'Kéo lên kéo xuống hết chiều dài. Khoá kẹt hoặc hở răng thì tiền thay có khi bằng tiền mua.',alt:'Khoá kéo với mũi tên lên xuống, một đoạn răng bị hở'},
  {title:'Đếm cúc',text:'Đủ số chưa, có chiếc nào khác hẳn không. Cúc sơ mi trắng dễ tìm, cúc kiểu riêng thì khó.',alt:'Hàng cúc áo thiếu một chiếc ở giữa'},
  {title:'Đáy quần, khuỷu, đầu gối',text:'Đây là những chỗ mòn trước. Vải mỏng đi hoặc bóng lên là sắp rách.',alt:'Quần jean với ba vòng khoanh ở đáy và hai đầu gối'},
  {title:'Ngửi, rồi đọc nhãn',text:'Mùi ẩm mốc bám rất lâu. Nhãn cho biết chất vải và có giặt được ở nhà không.',alt:'Nhãn may trong cổ áo ghi chất vải và ký hiệu giặt'}],
  tip:'Mang về thì giặt theo nhãn trước khi mặc và trước khi cất chung với đồ khác.',sources:[{label:'Chatelaine',url:'https://www.chatelaine.com/style/fashion/second-hand-thrifting-tips/'},{label:'The Ethos',url:'https://the-ethos.co/how-to-spot-hidden-flaws-in-secondhand-clothing-before-you-buy/'},{label:'Money Talks News',url:'https://www.moneytalksnews.com/how-to-find-quality-clothing-at-thrift-shops/'}]},
 {id:'len-gau',cover:2,title:'Lên gấu bằng tay',category:'Chăm đồ',note:'Khâu giấu mũi, nhìn từ ngoài không thấy chỉ.',tone:'peach',target:'care',time:'10 phút',steps:[
  {title:'Mang đúng đôi giày',text:'Mặc quần cùng đôi giày hay đi. Gập gấu vào trong tới khi vải vừa chạm mặt giày rồi ghim lại, xem hai ống đã bằng nhau chưa.',alt:'Gấu quần gập vào trong, vừa chạm mặt giày, có ghim giữ'},
  {title:'Lộn trái, ghim đều',text:'Gập mép vải thô vào trong cho gọn. Ghim cách nhau 5 đến 8 cm, kim nằm vuông góc với gấu.',alt:'Gấu quần lộn trái với hàng ghim cách đều nhau'},
  {title:'Khâu giấu mũi',text:'Lấy một mũi nhỏ ở nếp gập, rồi gắp đúng vài sợi vải của mặt ngoài. Đi chéo sang mũi kế, đừng kéo chỉ căng.',alt:'Kim gắp vài sợi vải, chỉ đi chéo giữa nếp gập và mặt vải'},
  {title:'Là phẳng nếp gấu',text:'Tháo ghim, phủ một chiếc khăn mỏng rồi là nhẹ. Lộn phải ra, nhìn từ ngoài không thấy chỉ là đạt.',alt:'Bàn là đặt trên khăn mỏng phủ gấu quần'}],
  care:true,tip:'Quần jean dày rất mỏi tay, mang ra tiệm nhanh hơn. Dặn giữ gấu gốc nếu bạn thích mép bạc màu.',sources:[{label:'University of Arkansas Extension',url:'https://uaex.uada.edu/publications/pdf/FSFCS244.pdf'},{label:'Oregon State University Extension',url:'https://extension.oregonstate.edu/sites/default/files/documents/4-h320-32.pdf'}]},
 {id:'cat-do-am',cover:4,title:'Cất đồ ấm sau Tết',category:'Tủ đồ',note:'Sạch, khô, kín. Mùa sau mở ra là mặc được ngay.',tone:'mint',target:'capsule',time:'20 phút',steps:[
  {title:'Giặt sạch trước',text:'Mồ hôi và vết ăn uống chưa nhìn thấy sẽ ngả vàng dần và dễ kéo mọt tới. Món chỉ mặc một lần cũng nên giặt.',alt:'Áo khoác và áo len bên cạnh chậu nước giặt'},
  {title:'Lộn túi, cài khoá',text:'Lấy hết giấy và tiền lẻ trong túi. Kéo khoá, cài cúc để món đồ giữ dáng và không móc vào nhau.',alt:'Hoodie kéo khoá kín, túi lộn ra với tờ giấy và đồng xu'},
  {title:'Hong thêm một đêm',text:'Sờ thấy khô rồi vẫn nên treo chỗ thoáng qua đêm. Còn chút ẩm trong lớp lót là dễ mốc.',alt:'Áo khoác treo trên thanh, bên cạnh là trăng và quạt'},
  {title:'Đồ len thì gấp',text:'Món nặng nằm dưới, món nhẹ nằm trên, đừng nhét chật. Treo lâu thì vai áo len giãn ra.',alt:'Chồng áo len gấp gọn, món dày nằm dưới cùng'},
  {title:'Hộp kín, chỗ mát và khô',text:'Dùng hộp có nắp hoặc túi vải có khoá, thêm gói hút ẩm. Để xa nắng, vài tháng mở ra một lần cho thoáng.',alt:'Hộp có nắp đựng áo len và gói hút ẩm'}],
  care:true,tip:'Dán một mảnh giấy ghi trong hộp có gì, mùa sau khỏi phải mở từng hộp.',sources:[{label:'University of Kentucky Extension',url:'https://exclusives.ca.uky.edu/sites/exclusives.ca.uky.edu/files/fcs051603.doc'},{label:'Iowa State University Extension',url:'https://blogs.extension.iastate.edu/answerline/2017/05/18/prevent-clothing-moths/'},{label:'Mississippi State University Extension',url:'https://extension.msstate.edu/news/feature-story/2010/prep-winter-items-for-safe-seasonal-storage'}]},
 {id:'ao-dai-xe-may',cover:1,title:'Mặc áo dài đi xe máy',category:'Theo dịp',note:'Gom hai tà trước khi nổ máy, một phút là xong.',tone:'rose',target:'prepare',time:'1 phút',steps:[
  {title:'Gom hai tà khi còn đứng',text:'Đứng cạnh xe, vén tà trước và tà sau lên ngang đùi. Ngồi lên rồi mới gom thì rất dễ sót một bên.',alt:'Áo dài với hai tà vén lên, mũi tên chỉ lên trên',nam:{}},
  {title:'Ngồi đè lên tà sau',text:'Gấp tà sau lên rồi ngồi đè cho khỏi tuột. Người ngồi sau cũng làm như vậy, đừng thả tà xuống hông xe.',alt:'Tà sau gấp gọn trên yên xe máy',nam:{}},
  {title:'Tà trước nằm gọn trên đùi',text:'Gấp đôi tà trước rồi đặt lên đùi. Đi xa thì cài thêm một chiếc ghim băng cho chắc.',alt:'Tà trước gấp đôi đặt trên đùi, cài ghim băng',nam:{}},
  {title:'Nhìn hai bên bánh rồi hãy chạy',text:'Không để mảnh vải nào buông gần bánh sau và xích. Xe số, xe côn tay dễ cuốn hơn xe ga. Dọc đường thấy vướng thì dừng hẳn rồi chỉnh.',alt:'Bánh sau và xích xe được khoanh lại, không có vải ở gần',nam:{}}],
  tip:'Áo chống nắng dài và áo mưa rộng cũng cần gom gọn như vậy.',sources:[{label:'Người Lao Động',url:'https://nld.com.vn/gia-dinh/de-chiec-ao-dai-them-duyen-20230311201906423.htm'},{label:'Báo Lâm Đồng',url:'https://baolamdong.vn/can-than-voi-ao-dai-311554.html'},{label:'Đại Đoàn Kết',url:'https://daidoanket.vn/canh-bao-nguy-hiem-khi-mac-vay-ao-chong-nang-10194528.html'}]},
 {id:'xu-long',cover:1,title:'Gỡ xù lông trên áo',category:'Chăm đồ',note:'Nhẹ tay, một chiều, áo trông mới lại.',tone:'lilac',target:'care',time:'5 phút',steps:[
  {title:'Trải áo trên mặt cứng',text:'Vuốt cho vải nằm phẳng rồi giữ một bên. Vải bị nhăn thì lưỡi cạo dễ cắn vào sợi.',alt:'Áo len xù lông trải phẳng trên mặt bàn'},
  {title:'Cạo thật nhẹ, một chiều',text:'Dùng máy cắt xù hoặc lược gỡ xù, đi từng vùng nhỏ. Để dụng cụ lướt trên mặt vải, đừng ấn xuống.',alt:'Máy cắt xù lướt trên vải theo một chiều, bên sạch bên còn xù'},
  {title:'Lăn sạch vụn vải',text:'Dùng cây lăn bụi, hoặc quấn băng dính ngược ra ngoài bàn tay rồi chấm nhẹ.',alt:'Cây lăn bụi dính những vụn vải vừa cắt'},
  {title:'Để lần sau bớt xù',text:'Lộn trái khi giặt, bỏ bớt nước xả vải, và để ý chỗ hay cọ với quai balo.',alt:'Áo lộn trái bên cạnh máy giặt và chiếc balo'}],
  care:true,sources:[{label:'The Woolmark Company',url:'https://www.woolmark.com/care/pilling/'},{label:'Bob Vila',url:'https://www.bobvila.com/articles/how-to-remove-pilling-from-clothes'}]},
 {id:'mui-giay',cover:1,title:'Khử mùi giày qua một đêm',category:'Chăm đồ',note:'Một thìa muối nở, sáng mai đổ ra là đi được.',tone:'mint',target:'care',time:'5 phút, để qua đêm',steps:[
  {title:'Rút lót, nới dây',text:'Lấy miếng lót ra hong riêng. Nới dây cho gió vào được tới mũi giày.',alt:'Đôi giày nới dây, hai miếng lót đặt bên cạnh'},
  {title:'Rắc một thìa muối nở',text:'Rắc vào mỗi chiếc rồi lắc cho bột xuống tới mũi. Để qua đêm, lâu nhất là một ngày.',alt:'Thìa muối nở rắc vào trong giày, bên cạnh là mặt trăng'},
  {title:'Đổ bột ra, lau khô',text:'Úp giày gõ nhẹ cho bột rơi hết rồi lau lại. Giày da thì đựng bột trong chiếc tất cũ rồi nhét vào.',alt:'Giày úp ngược, bột trắng rơi ra'},
  {title:'Đi xen hai đôi',text:'Cho mỗi đôi nghỉ một ngày để khô hẳn, và thay tất sạch mỗi ngày. Mùi quay lại chậm hơn nhiều.',alt:'Hai đôi giày với mũi tên đổi chỗ và một đôi tất sạch'}],
  tip:'Vẫn còn mùi sau vài lần, kèm ngứa hay bong da ở chân thì nên hỏi dược sĩ hoặc bác sĩ da liễu.',sources:[{label:'Nike, cách khử mùi giày',url:'https://www.nike.com/a/how-to-remove-shoe-smell'},{label:'Consumer Reports',url:'https://www.consumerreports.org/health/athletic-shoes/smarter-how-to-stop-shoes-from-smelling-a4685770889'}]},
 {id:'giat-len',cover:4,title:'Giặt đồ len không co',category:'Chăm đồ',note:'Nước mát, ấn nhẹ, phơi nằm.',tone:'sky',target:'care',time:'20 phút',steps:[
  {title:'Đọc nhãn, lộn trái',text:'Nhãn ghi giặt tay hoặc chế độ len thì làm ở nhà được. Ghi chỉ giặt khô thì mang ra tiệm.',alt:'Áo len lộn trái với nhãn ký hiệu giặt tay'},
  {title:'Nước khoảng 30°C',text:'Hoà nước giặt dành cho len vào chậu, tan đều rồi mới thả áo xuống.',alt:'Chậu nước có nhiệt kế chỉ 30 độ'},
  {title:'Ngâm 10 phút, ấn nhẹ',text:'Ấn cho nước đi qua vải. Đừng vò, đừng xoắn, vì len co lại khi bị cọ mạnh trong nước.',alt:'Bàn tay ấn nhẹ áo len trong chậu, đồng hồ 10 phút'},
  {title:'Xả sạch, cuộn khăn ép nước',text:'Xả tới khi hết bọt. Trải áo lên khăn tắm, cuộn lại rồi ấn, nước sẽ sang khăn.',alt:'Áo len cuộn trong khăn tắm, mũi tên ấn xuống'},
  {title:'Phơi nằm trong bóng râm',text:'Kéo nhẹ về đúng dáng, để nằm trên khăn khô hoặc lưới phơi. Treo lên thì nước nặng kéo áo dài ra.',alt:'Áo len nằm phẳng trên lưới phơi dưới bóng cây'}],
  care:true,sources:[{label:'The Woolmark Company, giặt áo len',url:'https://www.woolmark.com/care/how-to-wash-wool-sweater/'},{label:'The Woolmark Company, giặt đồ len',url:'https://www.woolmark.com/care/how-to-wash-wool/'}]},
 {id:'vai-mat',cover:0,title:'Nhận ra vải mát khi đi mua',category:'Mua đồ',note:'Đừng chỉ đọc nhãn, hãy giơ vải lên chỗ sáng.',tone:'lime',target:'capsule',time:'1 phút',steps:[
  {title:'Giơ lên chỗ sáng',text:'Thấy nhiều khe sáng li ti là dệt thưa, gió đi qua được. Vải dày đặc thì vẫn bí, dù nhãn ghi cotton.',alt:'Hai mảnh vải trước mặt trời, mảnh dệt thưa lọt nhiều sáng hơn'},
  {title:'Thổi thử qua vải',text:'Áp vải gần miệng rồi thổi nhẹ. Hơi qua dễ là vải thoáng.',alt:'Luồng gió đi xuyên qua mảnh vải dệt thưa'},
  {title:'Đọc nhãn xem sợi gì',text:'Lanh và cotton dệt thưa dễ chịu khi đi lại nhẹ nhàng. Chơi thể thao thì chọn vải khô nhanh, vì cotton ướt mồ hôi rất nặng.',alt:'Nhãn áo ghi lanh và cotton cạnh một chiếc áo thể thao'},
  {title:'Rộng hơn một chút',text:'Khoảng hở giữa áo và người để gió luồn qua. Đứng ngoài nắng thì màu nhạt đỡ nóng hơn.',alt:'Áo rộng với luồng gió đi giữa áo và người'}],
  sources:[{label:'REI, vải thoáng khí',url:'https://www.rei.com/learn/expert-advice/how-to-pick-the-most-breathable-fabrics.html'},{label:'CTV News',url:'https://www.ctvnews.ca/climate-and-environment/article/the-best-fabric-for-extreme-heat-its-more-complicated-than-you-think/'}]},
 {id:'ca-vat',who:'nam',cover:4,height:256,title:'Thắt cà vạt kiểu dễ nhất',category:'Theo dịp',note:'Năm bước, nút hơi lệch một chút là đúng kiểu.',tone:'sun',target:'occasion',time:'1 phút',steps:[
  {title:'Đầu to dài hơn đầu nhỏ',text:'Dựng cổ áo, cài cúc trên cùng, vắt cà vạt qua cổ. Đầu to dài hơn đầu nhỏ khoảng 30 cm.',alt:'Cà vạt vắt qua cổ sơ mi, đầu to dài hơn đầu nhỏ'},
  {title:'Vắt qua trước, vòng ra sau',text:'Đặt đầu to chéo lên trên đầu nhỏ, rồi đưa vòng ra phía sau.',alt:'Đầu to vắt chéo qua đầu nhỏ, mũi tên vòng ra sau'},
  {title:'Vòng qua trước lần nữa',text:'Kéo đầu to ngang qua mặt trước. Đây là mảnh sẽ thành mặt nút, giữ cho phẳng.',alt:'Đầu to kéo ngang mặt trước, tạo thành một vòng'},
  {title:'Luồn từ dưới lên ở cổ',text:'Đưa đầu to từ phía sau chui lên qua vòng ở cổ.',alt:'Đầu to chui lên qua vòng cổ, mũi tên chỉ lên'},
  {title:'Xỏ xuống, đẩy nút lên',text:'Xỏ đầu to xuống qua vòng phía trước rồi siết. Giữ đầu nhỏ, đẩy nút lên sát cổ. Chóp cà vạt vừa chạm khoá thắt lưng là đẹp.',alt:'Nút cà vạt đã thắt xong dưới cổ sơ mi'}],
  sources:[{label:'Charles Tyrwhitt',url:'https://www.charlestyrwhitt.com/intl/editorial-style-tips/how-to-tie-a-four-in-hand-knot.html'},{label:'The Art of Manliness',url:'https://www.artofmanliness.com/style/ties/how-to-tie-a-tie/'}]},
 {id:'quang-khan',unit:'cách',cover:0,height:244,title:'Ba cách quàng khăn không vướng',category:'Phối đồ',note:'Một chiếc khăn dài, ba kiểu cho ba lúc khác nhau.',tone:'peach',target:'mix',time:'30 giây',steps:[
  {title:'Gập đôi, luồn qua vòng',text:'Gập đôi khăn theo chiều dài, vắt qua cổ, luồn hai đầu qua vòng rồi kéo vừa. Kín cổ nhất, hợp sáng sớm.',alt:'Khăn gập đôi quanh cổ áo khoác, hai đầu luồn qua vòng'},
  {title:'Quấn một vòng, thả hai đầu',text:'Để một bên dài hơn rồi quấn bên đó một vòng. Hai đầu thả trước ngực, hợp khi đi bộ.',alt:'Khăn quấn một vòng, hai đầu thả trước ngực'},
  {title:'Đi xe máy thì nhét vào trong',text:'Quấn một vòng, nhét cả hai đầu vào trong áo khoác rồi kéo khoá lên. Đầu khăn bay phía sau có thể cuốn vào bánh xe.',alt:'Khăn quấn gọn, hai đầu nằm trong áo khoác đã kéo khoá'}],
  sources:[{label:'The Manual',url:'https://themanual.com/fashion/how-to-tie-a-scarf'},{label:'Primer Magazine',url:'https://www.primermagazine.com/2026/learn/scarf-knots'}]},
 {id:'phu-kien',cover:0,title:'Đeo mấy món là vừa',category:'Phối đồ',note:'Một món nổi, vài món nhỏ, còn lại để yên.',tone:'lilac',target:'mix',time:'1 phút',steps:[
  {title:'Soi gương rồi bớt một món',text:'Mắt dừng lại ở hai chỗ trở lên thì tháo bớt. Cả bộ chỉ nên có một món nổi, những món còn lại nhỏ và cùng tông.',alt:'Gương có áo thun đen, dây bạc và mũ đỏ; kính tráng gương bị gạch, đồng hồ đen được giữ lại'},
  {title:'Áo có hình thì phụ kiện để trơn',text:'Áo kẻ, áo in hay đồ hoa nhí đã đủ chuyện để nhìn, phụ kiện chọn màu trơn. Áo trơn mới là lúc đeo món nổi.',alt:'Polo kẻ đi với thắt lưng đen trơn, thun trắng đi với khăn bandana đỏ'},
  {title:'Mỗi chỗ một món',text:'Đầu, mắt, cổ, tay, eo: chỗ nào cũng chỉ một món là đẹp. Cổ đã có dây chuyền thì khăn treo vào quai túi.',alt:'Áo thun trắng và năm chỗ đeo đánh dấu A tới E: mũ, kính, dây chuyền, đồng hồ, thắt lưng'}],
  tip:'Không chắc thì chọn đồng hồ hoặc thắt lưng trước, hai món này đi với gần như mọi bộ.',sources:[{label:'Kidat, xu hướng của Gen Z',url:'https://kidat.in/blog/gen-z-fashion-trends/'}]},
 {id:'cung-mau',unit:'điều',cover:0,title:'Thắt lưng, giày, túi cùng họ màu',category:'Phối đồ',note:'Ba món này gọi nhau là bộ đồ gọn ngay.',tone:'peach',target:'mix',time:'1 phút',steps:[
  {title:'Đen theo đen, nâu theo nâu',text:'Giày đen thì thắt lưng đen, giày nâu thì thắt lưng nâu. Đậm nhạt lệch nhau một chút vẫn ổn.',alt:'Bên trái thắt lưng, loafer và túi màu đen; bên phải thắt lưng, loafer và kính màu nâu'},
  {title:'Kim loại cũng một màu',text:'Khoá bạc đi với dây chuyền bạc, kính gọng bạc. Khoá vàng hợp đồng hồ vàng, trâm vàng và những màu nâu, kem, be.',alt:'Bên trái khoá bạc, dây bạc, kính gọng bạc; bên phải khoá vàng, đồng hồ vàng, trâm vàng'},
  {title:'Chỉ sắm một chiếc thắt lưng',text:'Chọn màu đen, khoá bạc nhỏ, mặt da trơn. Chiếc này đi được với jean, quần tây và cả quần be.',alt:'Thắt lưng đen khoá bạc bên cạnh quần be, quần jean và quần xám đậm'}],
  sources:[]},
 {id:'kinh-ram',cover:0,title:'Chọn kính râm che được nắng',category:'Mua đồ',note:'Tròng đậm chưa chắc đã chống tia UV.',tone:'sky',target:'capsule',time:'2 phút',steps:[
  {title:'Đọc tem trước khi thử',text:'Tìm chữ UV400, hoặc dòng chống 100% tia UVA và UVB. Tem không ghi gì thì để lại kệ, tròng đậm mấy cũng vậy.',alt:'Kính râm có tem ghi UV400, bên cạnh là mặt trời'},
  {title:'Đeo lên, cúi xuống lắc nhẹ',text:'Kính không tuột, gọng không tì vào má khi cười, hai bên thái dương không bị siết là vừa.',alt:'Khuôn mặt đeo kính râm, hai mũi tên chỉ động tác lắc đầu'},
  {title:'Trời tối thì tháo ra',text:'Kính râm chỉ để ban ngày. Chạy xe lúc chập tối hoặc trời mưa thì cất đi, mắt cần đủ sáng để thấy đường.',alt:'Trời tối có trăng và mưa, chiếc kính râm bị gạch đi'}],
  sources:[]},
 {id:'giu-phu-kien',unit:'món',cover:2,title:'Giữ phụ kiện bền và sáng',category:'Chăm đồ',note:'Bạc xỉn, da nứt, mũ ố: phần lớn tránh được.',tone:'mint',target:'care',time:'2 phút',steps:[
  {title:'Đồ bạc: cất kín, lau khô',text:'Cất trong túi có khoá kéo. Xỉn thì lau bằng khăn mềm khô. Tháo ra khi tắm, đi bơi và lúc xịt nước hoa.',alt:'Dây chuyền bạc trong túi khoá kéo, nhẫn nằm trên khăn mềm'},
  {title:'Thắt lưng da: tránh nắng',text:'Lau bụi bằng khăn hơi ẩm rồi để khô chỗ mát. Phơi nắng hay sấy nóng làm da khô và nứt.',alt:'Thắt lưng nâu được lau bằng khăn, mặt trời bị gạch đi'},
  {title:'Mũ: lau viền trán, phơi giữ dáng',text:'Lau viền trán bằng khăn ẩm sau mỗi lần đội. Muốn giặt thì đọc nhãn trước, giặt xong úp lên một chiếc bát cho giữ dáng.',alt:'Mũ lưỡi trai màu kem úp trên một chiếc bát'}],
  care:true,sources:[]}
];
export const clothingHowto=(id:string)=>CLOTHING_HOWTOS.find(item=>item.id===id)||null;
export const howtoPicture=(id:string,step:number,who:ClothingWearer='nu')=>'/clothing-assets/cam-nang/'+id+'-'+(step+1)+(who==='nam'&&clothingHowto(id)?.steps[step]?.nam?'-nam':'')+'.webp';
/** Chữ của một bước đúng với bên đang xem. */
export const howtoStep=(howto:ClothingHowto,step:number,who:ClothingWearer)=>{const row=howto.steps[step];return who==='nam'&&row.nam?{...row,...row.nam}:row;};
/** Chiều cao hình của một bước khi rộng 340, để trang chừa sẵn chỗ trước khi ảnh tải xong. */
export const howtoHeight=(howto:ClothingHowto,step:number)=>howto.steps[step]?.height||howto.height||226;

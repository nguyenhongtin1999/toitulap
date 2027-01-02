// Cứu nguy trước giờ đi: tám sự cố hay gặp lúc sắp ra cửa. Mỗi cách ghi rõ mất mấy phút, trang chỉ đưa cách vừa với số phút còn lại.
// Hình nằm ở public/clothing-assets/cuu-nguy/<mã sự cố>.webp (ô chọn) và <mã sự cố>-<số>.webp (từng bước). Nguồn đọc ngày 27/12/2026.
import type {ClothingSlot,ClothingWearer} from './clothing-catalog';

/** `picture` là tên hình trong thư mục cuu-nguy; có dấu / thì là hình của một bài cẩm nang. */
export type RescueStep={title:string;text:string;picture:string;/** Lời mô tả hình cho người không nhìn thấy hình. */alt:string};
export type RescueWay={/** Làm hết mất chừng mấy phút. */minutes:number;title:string;/** Cần có gì trong tay. */need:string;steps:RescueStep[]};
export type RescueProblem={id:string;title:string;tone:string;/** Món nào trong bộ đang gặp chuyện, để gợi món thay. */slot:ClothingSlot;ways:RescueWay[];/** Việc nên làm khi về nhà, hoặc điều phải tránh. */after:string;/** Bài làm kỹ hơn trong Cẩm nang. */guide?:string;/** Từ khóa riêng để ô Tìm ra đúng sự cố này. */words:string;sources:{label:string;url:string}[]};

export const RESCUE_MINUTES=[2,5,15] as const;
export type RescueMinutes=(typeof RESCUE_MINUTES)[number];
/** Hình nào vẽ trên món của riêng một bên thì bên đồ nam có bản riêng, tên tệp thêm -nam. */
export const RESCUE_NAM=['ban-3','cuc','cuc-1','cuc-2','cuc-3','cuc-4','cuc-5','cuc-6','nhan','nhan-3','giay-3'];
export const rescuePicture=(name:string,who:ClothingWearer='nu')=>name.includes('/')?'/clothing-assets/'+name+'.webp':'/clothing-assets/cuu-nguy/'+name+(who==='nam'&&RESCUE_NAM.includes(name)?'-nam':'')+'.webp';

const WET={title:'Thấm khô, đừng chà',text:'Ấn khăn sạch lên vết để hút, đổi mặt khăn liên tục. Chà mạnh làm vết loang rộng hơn.',picture:'cam-nang/vet-ban-1',alt:'Khăn trắng ấn lên một vết bẩn trên áo'};
const INSOLE={title:'Rút lót, nới dây',text:'Lấy miếng lót ra lau riêng. Thấm hết nước đọng bên trong giày bằng khăn khô.',picture:'giay-1',alt:'Đôi giày ướt với miếng lót được rút ra ngoài'};
const FOLD={title:'Gập lại theo nếp cũ',text:'Lộn ống quần ra mặt trong, gập đúng đường gấu cũ rồi vuốt cho phẳng.',picture:'gau-1',alt:'Gấu quần gập lên theo đường nét đứt'};

export const CLOTHING_RESCUE:RescueProblem[]=[
 {id:'nhan',title:'Áo nhăn',tone:'sky',slot:'top',words:'nhàu nhăn không có bàn ủi bàn là ủi gấp',after:'Lụa, nhung và áo có hình in thì đừng thổi nóng, chỉ dùng cách vuốt tay ướt.',guide:'la-so-mi',sources:[{label:'Which?, làm phẳng áo không cần bàn là',url:'https://www.which.co.uk/news/article/how-to-iron-without-an-iron-acG3I9a5LBX9'},{label:'Southern Living, qua AOL',url:'https://www.aol.com/wrinkles-clothes-without-iron-205429928.html'}],ways:[
  {minutes:2,title:'Vuốt tay ướt rồi che bớt',need:'Nước, một lớp khoác',steps:[
   {title:'Vuốt ẩm chỗ nhăn',text:'Nhúng tay vào nước, vẩy bớt, vuốt từ trên xuống ở cổ, nẹp cúc và thân trước. Ẩm nhẹ thôi, đừng ướt.',picture:'nhan-1',alt:'Bàn tay ướt vuốt xuống thân sơ mi đang nhăn'},
   {title:'Kéo căng hai đầu',text:'Giữ hai vai, kéo hai góc gấu xuống trong vài giây, rồi giũ mạnh hai cái.',picture:'nhan-2',alt:'Sơ mi với mũi tên kéo lên ở vai và kéo xuống ở gấu'},
   {title:'Giấu phần còn lại',text:'Sơ vin, xắn tay hoặc khoác thêm một lớp. Người ta nhìn cổ và nẹp cúc trước tiên.',picture:'nhan-3',alt:'Áo khoác mở mặc ngoài sơ mi đã sơ vin'}]},
  {minutes:5,title:'Phun ẩm rồi thổi máy sấy tóc',need:'Nước, máy sấy tóc, móc áo',steps:[
   {title:'Treo lên, phun ẩm',text:'Phun cách một gang tay cho vải hơi ẩm. Vải khô mà thổi nóng thì nếp nhăn vẫn còn nguyên.',picture:'nhan-4',alt:'Sơ mi treo trên móc, bình xịt phun nước vào áo'},
   {title:'Thổi từ trên xuống',text:'Để máy cách áo chừng một gang, bật nóng vừa, tay kia kéo nhẹ gấu. Đưa máy đều, đừng giữ một chỗ.',picture:'nhan-5',alt:'Máy sấy thổi vào sơ mi, một tay kéo gấu áo'},
   {title:'Thổi mát rồi mới mặc',text:'Chuyển sang gió mát nửa phút cho áo nguội hẳn. Mặc lúc vải còn nóng là nhăn lại ngay.',picture:'nhan-6',alt:'Máy sấy thổi gió mát vào sơ mi đã phẳng'}]},
  {minutes:15,title:'Treo trong phòng tắm nhiều hơi nước',need:'Nước nóng, móc áo',steps:[
   {title:'Đóng kín cửa phòng tắm',text:'Treo áo gần vòi sen, chỗ nước không bắn tới. Mở nước nóng, hoặc tắm luôn lúc này.',picture:'nhan-7',alt:'Vòi sen nước nóng bốc hơi cạnh chiếc sơ mi treo trên móc'},
   {title:'Mười phút sau thì vuốt',text:'Hơi nước làm vải mềm ra. Lau khô tay, vuốt từ trên xuống, kéo nhẹ gấu và cổ tay.',picture:'nhan-8',alt:'Bàn tay vuốt sơ mi từ trên xuống giữa làn hơi nước'},
   {title:'Để ráo vài phút',text:'Mang ra chỗ thoáng cho áo khô hẳn. Mặc lúc còn ẩm thì chỗ ngồi sẽ nhăn lại.',picture:'cam-nang/la-so-mi-6',alt:'Sơ mi phẳng treo trên móc cho nguội'}]}]},
 {id:'ban',title:'Dính bẩn',tone:'pink',slot:'top',words:'vết bẩn ố cà phê nước chấm dầu mỡ tẩy vết',after:'Vết máu, sữa, trứng thì chỉ dùng nước lạnh. Lụa và len thì thấm khô rồi mang ra tiệm, nói rõ là vết gì.',guide:'vet-ban',sources:[{label:'Mississippi State University Extension',url:'https://extension.msstate.edu/sites/default/files/publications/publications/p1400.pdf'}],ways:[
  {minutes:2,title:'Chấm nước mát rồi che đi',need:'Khăn giấy, nước mát',steps:[WET,
   {title:'Chấm từ ngoài vào giữa',text:'Khăn ẩm chấm quanh mép vết trước rồi mới vào giữa, để vết không loang ra.',picture:'ban-2',alt:'Khăn ẩm chấm quanh vết bẩn, mũi tên đi từ ngoài vào giữa'},
   {title:'Che chỗ ướt',text:'Cài kín áo khoác, đeo túi chéo hoặc quàng khăn qua chỗ đó. Tối về giặt ngay.',picture:'ban-3',alt:'Áo khoác cài kín che chỗ có vết'}]},
  {minutes:5,title:'Một giọt nước rửa bát',need:'Nước rửa bát, hai chiếc khăn',steps:[WET,
   {title:'Một giọt, xoa thật nhẹ',text:'Hợp với vết dầu mỡ, nước chấm, cà phê sữa. Xoa bằng đầu ngón tay chừng nửa phút.',picture:'cam-nang/vet-ban-3',alt:'Một giọt nước rửa bát trên vết dầu'},
   {title:'Chấm sạch bọt, ép khô',text:'Khăn ẩm chấm tới khi hết bọt, rồi kẹp chỗ ướt giữa hai lớp khăn. Đừng sấy nóng khi còn vết, hơi nóng làm vết bám luôn.',picture:'ban-5',alt:'Vải kẹp giữa hai lớp khăn, cạnh chiếc quạt và biển đừng dùng hơi nóng'}]}]},
 {id:'cuc',title:'Đứt cúc',tone:'lime',slot:'top',words:'rơi cúc mất nút áo bung cúc khâu cúc đính cúc khuy',after:'Cúc dự phòng thường nằm ở mặt trong sườn áo, gần nhãn giặt.',sources:[{label:'University of Florida, cách đính cúc',url:'https://ask.ifas.ufl.edu/publication/4H414'},{label:'University of Arkansas',url:'https://www.uaex.uada.edu/publications/pdf/FSFCS241.pdf'}],ways:[
  {minutes:2,title:'Ghim từ mặt trong',need:'Ghim băng, hoặc băng dính hai mặt',steps:[
   {title:'Ướm như còn cúc',text:'Chồng hai vạt áo cho đúng, khuyết áo nằm ngay chỗ chiếc cúc cũ.',picture:'cuc-1',alt:'Hai vạt áo chồng lên nhau, chỗ mất cúc khoanh nét đứt'},
   {title:'Luồn ghim ở mặt trong',text:'Chỉ gắp vài sợi của lớp vải ngoài để không ai thấy. Gài đầu ghim thật chắc.',picture:'cuc-2',alt:'Ghim băng nằm ngang ở mặt trong nẹp áo'},
   {title:'Không có ghim thì dán',text:'Một miếng băng dính hai mặt nhỏ giữa hai vạt, ấn mười giây. Tối tháo ra trước khi giặt.',picture:'cuc-3',alt:'Miếng băng dính hai mặt đặt giữa hai vạt áo'}]},
  {minutes:5,title:'Mượn chiếc cúc dưới cùng',need:'Kim, chỉ, kéo nhỏ',steps:[
   {title:'Lấy chiếc cúc ít ai thấy',text:'Áo sơ vin thì cắt chiếc cúc dưới cùng đem lên chỗ vừa mất.',picture:'cuc-4',alt:'Cúc dưới cùng của áo được chuyển lên chỗ mất cúc'},
   {title:'Khâu chéo bốn lượt',text:'Chỉ đôi, thắt nút. Đâm từ mặt trong lên qua một lỗ, xuống lỗ đối diện, làm bốn lượt.',picture:'cuc-5',alt:'Kim chỉ đỏ khâu chéo qua bốn lỗ của chiếc cúc'},
   {title:'Quấn chân cúc rồi thắt nút',text:'Quấn ba vòng dưới chiếc cúc cho cúc nhô lên, dễ cài. Đâm xuống mặt trong, thắt nút, cắt chỉ.',picture:'cuc-6',alt:'Chỉ quấn ba vòng quanh chân cúc, nhìn ngang'}]}]},
 {id:'gau',title:'Bung gấu',tone:'lilac',slot:'bottom',words:'sút gấu tuột lai quần lên lai khâu gấu gấu quần gấu váy',after:'Gỡ băng dính trước khi giặt. Hơi nóng làm keo bám vào vải.',sources:[{label:'HerMoney, chữa cháy trang phục',url:'https://hermoney.com/enjoy/fashion/quick-fixes-fashion-emergencies/'},{label:'University of Tennessee, cách khâu tay',url:'https://4h.tennessee.edu/wp-content/uploads/sites/47/2022/08/Activity-10.pdf'}],ways:[
  {minutes:2,title:'Băng dính hai mặt',need:'Băng dính hai mặt',steps:[FOLD,
   {title:'Dán một đường sát mép',text:'Dán băng dính vào trong gấu, bóc lớp giấy, ép hai lớp vải vào nhau và miết mạnh.',picture:'gau-2',alt:'Dải băng dính nằm trong gấu quần, mũi tên ấn xuống'},
   {title:'Đi vài bước thử',text:'Mép không hở là đi được. Tránh kéo tay vào gấu khi xỏ giày.',picture:'gau-3',alt:'Hai ống quần có gấu phẳng, cạnh biển đừng cho vào máy giặt'}]},
  {minutes:5,title:'Ba chiếc ghim giấu bên trong',need:'Ba tới bốn chiếc ghim băng',steps:[FOLD,
   {title:'Gắp rất ít vải ngoài',text:'Ghim nằm ngang, luồn từ mặt trong, chia đều quanh ống quần.',picture:'gau-4',alt:'Ba chiếc ghim băng nằm ngang trong gấu quần'},
   {title:'Lộn ra, soi gương',text:'Nhìn từ ngoài chỉ thấy vài chấm nhỏ là ổn. Tối về khâu lại cho chắc.',picture:'gau-5',alt:'Quần kaki soi trong gương, gấu chỉ có vài chấm nhỏ'}]},
  {minutes:15,title:'Khâu mũi chữ V',need:'Kim, chỉ cùng màu quần',steps:[
   {title:'Giấu nút trong nếp gấu',text:'Dùng một sợi chỉ, thắt nút, đâm kim từ trong nếp gấu ra để nút nằm bên trong.',picture:'gau-6',alt:'Kim chỉ đỏ bắt đầu từ bên trong nếp gấu'},
   {title:'Một mũi trên, một mũi dưới',text:'Gắp một hai sợi vải của thân quần, rồi một mũi ở mép gấu, cách nhau chừng một đốt ngón tay. Đừng rút chặt.',picture:'gau-7',alt:'Đường khâu chữ V chạy dọc mép gấu'},
   {title:'Kết thúc ở đường may',text:'Hết một vòng thì khâu hai mũi chồng lên nhau ngay đường may sườn, rồi cắt chỉ.',picture:'gau-8',alt:'Đường khâu chữ V kết thúc bằng hai mũi chéo ở đường may'}]}]},
 {id:'giay',title:'Giày ướt',tone:'sun',slot:'shoes',words:'giày ẩm mắc mưa làm khô giày nhanh',after:'Da và da lộn thì chỉ thấm khô rồi để chỗ thoáng, đừng nhét quá căng.',sources:[{label:'Nike, cách làm khô giày',url:'https://www.nike.com/a/best-way-dry-shoes'},{label:'TOMS, làm khô giày nhanh',url:'https://www.toms.com/en-us/blog/how-to-dry-shoes-fast'}],ways:[
  {minutes:2,title:'Nhét giấy, đi tất khô',need:'Giấy báo hoặc khăn giấy, tất khô',steps:[INSOLE,
   {title:'Nhét giấy vò, ấn mạnh',text:'Nhét tới tận mũi giày, ấn cho giấy hút nước. Giấy ướt thì thay lượt mới.',picture:'giay-2',alt:'Giấy vò tròn nhét vào hai chiếc giày'},
   {title:'Tất khô, thêm một đôi dự phòng',text:'Đi tất dày và khô. Bỏ sẵn một đôi giày khác vào túi, tới nơi thì thay.',picture:'giay-3',alt:'Đôi tất khô cạnh chiếc túi có đôi giày dự phòng'}]},
  {minutes:15,title:'Giấy và quạt',need:'Giấy báo, quạt',steps:[INSOLE,
   {title:'Dựng giày trước quạt',text:'Nhét giấy vò rồi để cổ giày hướng vào quạt. Cứ năm phút thay giấy một lần.',picture:'giay-4',alt:'Đôi giày nhét giấy đặt trước quạt, đồng hồ ghi năm phút'},
   {title:'Đừng sấy nóng, đừng phơi nắng gắt',text:'Nóng quá thì keo đế bong, da cứng lại. Chưa khô kịp thì đi đôi khác.',picture:'giay-5',alt:'Đôi giày giữa hai biển cấm máy sấy và nắng gắt'}]}]},
 {id:'long',title:'Xù lông',tone:'peach',slot:'top',words:'vón cục bám bụi lông mèo lông chó cục xù áo len',after:'Lụa và len móc thưa thì đừng cạo. Lần sau giặt lộn trái, bỏ túi lưới thì đỡ xù.',sources:[{label:'Bob Vila, gỡ xù lông trên quần áo',url:'https://www.bobvila.com/articles/how-to-remove-pilling-from-clothes'}],ways:[
  {minutes:2,title:'Lăn băng dính',need:'Băng dính bản to',steps:[
   {title:'Quấn ngược vào tay',text:'Quấn một vòng quanh bàn tay, mặt dính quay ra ngoài.',picture:'long-1',alt:'Bàn tay quấn băng dính, mặt dính ở phía ngoài'},
   {title:'Lăn một chiều từ trên xuống',text:'Bụi, lông thú và vụn vải đi trước. Hết dính thì quấn vòng mới.',picture:'long-2',alt:'Miếng băng dính lăn từ trên xuống trên áo len đỏ'},
   {title:'Cục nào bám chắc thì để yên',text:'Bứt bằng tay là kéo thêm sợi vải ra, chỗ đó sẽ xù nhiều hơn.',picture:'long-3',alt:'Ngón tay cạnh cục xù và biển đừng kéo'}]},
  {minutes:5,title:'Dao cạo thật nhẹ',need:'Dao cạo còn mới, băng dính',steps:[
   {title:'Trải áo lên bàn, kéo căng',text:'Mặt vải phẳng và căng thì lưỡi dao không vấp vào nếp.',picture:'long-4',alt:'Áo len trải phẳng với mũi tên kéo căng ba phía'},
   {title:'Lướt ngắn, một chiều',text:'Để dao nghiêng, gần như không ấn. Thử trước ở sườn áo, chỗ ít ai thấy.',picture:'long-5',alt:'Dao cạo lướt một chiều trên mặt vải có cục xù'},
   {title:'Dán băng dính gom vụn',text:'Dán lên rồi nhấc ra, vài lượt là mặt vải sạch.',picture:'long-6',alt:'Dải băng dính nhấc vụn vải ra khỏi áo'}]}]},
 {id:'khoa',title:'Kẹt khoá',tone:'mint',slot:'bottom',words:'kẹt dây kéo hỏng khoá kéo fermeture phéc mơ tuya khoá quần khoá túi',after:'Đồ sáng màu thì dùng xà phòng khô thay bút chì, bột chì dễ lem ra vải.',sources:[{label:'Nike, sửa khoá kéo bị kẹt',url:'https://www.nike.com/a/how-to-fix-a-broken-zipper'},{label:'Bob Vila, gỡ khoá kẹt',url:'https://www.bobvila.com/articles/how-to-fix-a-stuck-zipper/'}],ways:[
  {minutes:2,title:'Gỡ kẹt rồi tô bút chì',need:'Bút chì, hoặc xà phòng khô',steps:[
   {title:'Đừng giật, tìm chỗ cắn vải',text:'Xem đầu khoá cắn phải vải hay chỉ, rồi kéo miếng vải đó sang ngang cho rời ra.',picture:'khoa-1',alt:'Đầu khoá kéo cắn phải một miếng vải hồng'},
   {title:'Tô ruột chì lên răng khoá',text:'Tô cả hai bên quanh đầu khoá cho trơn. Không có bút chì thì xát xà phòng khô.',picture:'khoa-2',alt:'Bút chì tô lên răng khoá phía trên đầu khoá'},
   {title:'Nhích lên, nhích xuống',text:'Đưa đầu khoá tới lui từng chút cho tới khi trơn. Lau bột chì trước khi mặc.',picture:'khoa-3',alt:'Đầu khoá với hai mũi tên lên và xuống'}]},
  {minutes:5,title:'Răng khoá không ăn vào nhau',need:'Kìm nhỏ, một chiếc ghim băng',steps:[
   {title:'Bóp nhẹ đầu khoá',text:'Kéo đầu khoá về cuối. Dùng kìm bóp từng bên một chút thôi, mạnh quá là gãy.',picture:'khoa-4',alt:'Kìm bóp nhẹ hai bên đầu khoá'},
   {title:'Kéo thử lại vài lần',text:'Răng khép đều là xong. Chưa ăn thì bóp thêm một chút nữa.',picture:'khoa-3',alt:'Đầu khoá với hai mũi tên lên và xuống'},
   {title:'Vẫn hở thì ghim ngang',text:'Cài ghim băng phía trên đầu khoá để giữ cho hết buổi, mai mang đi sửa.',picture:'khoa-5',alt:'Ghim băng cài ngang phía trên đầu khoá'}]}]},
 {id:'mui',title:'Có mùi',tone:'rose',slot:'top',words:'hôi mồ hôi mùi ẩm mốc khử mùi áo',after:'Đừng xịt nước hoa đè lên, hai mùi trộn lại càng rõ. Tối về giặt như thường.',sources:[{label:'Stitch Fix, khử mùi không cần giặt',url:'https://www.stitchfix.com/women/blog/?p=14558'},{label:'Denver Center, bí quyết phục trang sân khấu',url:'https://www.denvercenter.org/news-center/when-it-has-to-be-clean-usevodka'}],ways:[
  {minutes:2,title:'Lau chỗ nách, hong gió',need:'Khăn ẩm, quạt',steps:[
   {title:'Lộn trái, giũ mạnh',text:'Lộn mặt trong ra, giũ vài cái cho mùi bay bớt.',picture:'mui-1',alt:'Áo thun treo trên móc trước quạt'},
   {title:'Lau mặt trong nách',text:'Khăn vắt gần khô với một chút xà phòng, lau xong thì lau lại bằng nước sạch.',picture:'mui-2',alt:'Khăn lau hai bên nách áo thun'},
   {title:'Treo trước quạt tới lúc đi',text:'Gió thổi thẳng vào chỗ vừa lau, một hai phút là ráo.',picture:'mui-6',alt:'Áo thun treo trước quạt, cạnh biển đừng xịt nước hoa'}]},
  {minutes:5,title:'Phun sương cồn pha nước',need:'Cồn y tế 70°, bình xịt, quạt',steps:[
   {title:'Pha loãng với nước',text:'Cồn 70° pha một nửa nước. Rượu trắng không màu, không đường thì hai phần rượu một phần nước.',picture:'mui-4',alt:'Chai cồn 70 độ cộng nước, đổ vào bình xịt'},
   {title:'Phun mặt trong, chỗ nách và cổ',text:'Cách một gang tay, chỉ đủ ẩm. Thử ở gấu trước, tránh lụa và da. Đứng xa bếp và lửa.',picture:'mui-5',alt:'Bình xịt phun vào nách áo, cạnh biển tránh lửa'},
   {title:'Treo trước quạt cho khô hẳn',text:'Cồn bay đi mang theo mùi. Mặc khi áo đã khô.',picture:'mui-6',alt:'Áo thun treo trước quạt, cạnh biển đừng xịt nước hoa'}]},
  {minutes:15,title:'Giặt riêng chỗ nách',need:'Xà phòng, khăn khô, quạt',steps:[
   {title:'Xoa xà phòng vào mặt trong',text:'Làm ướt đúng chỗ nách, xoa xà phòng, vò nhẹ rồi xả sạch bọt.',picture:'mui-7',alt:'Bánh xà phòng xoa lên nách áo thun'},
   {title:'Cuộn trong khăn, ấn mạnh',text:'Trải áo lên khăn khô, cuộn lại rồi ấn đều. Khăn hút phần lớn nước.',picture:'mui-3',alt:'Khăn cuộn tròn, mũi tên ấn xuống, nước chảy ra'},
   {title:'Treo trước quạt',text:'Quạt thổi thẳng vào chỗ ướt, chừng mười phút là mặc được.',picture:'mui-1',alt:'Áo thun treo trên móc trước quạt'}]}]}
];
export const rescueProblem=(id:string)=>CLOTHING_RESCUE.find(problem=>problem.id===id)||null;
/** Cách kỹ nhất mà vẫn kịp với số phút còn lại. */
export const rescueWay=(problem:RescueProblem,minutes:number)=>[...problem.ways].reverse().find(way=>way.minutes<=minutes)||problem.ways[0];

import type {ClothingWearer} from './clothing-catalog';

// Số tuần này của Lookbook: mười bốn số viết sẵn, mỗi số năm trang (bìa, ba bộ, một công thức, một mẹo chăm, một bộ từ tủ của bạn).
// Tuần nào ra số nào nằm ở lib/clothing-issue.mjs. Bộ mẫu ở clothing-looks.ts, công thức ở clothing-formulas.ts, mẹo chăm ở clothing-howto.ts.
export type IssueTone='rose'|'pink'|'sun'|'sky'|'lime'|'lilac'|'mint'|'peach'|'white';
/** Mảng màu phẳng vẽ sau món đồ trên bìa. */
export type IssueShape='none'|'split'|'clock'|'party'|'blossom'|'umbrella'|'sun'|'sea'|'rain';
/** Một món trên bìa: mã món, tâm ngang, mép trên, bề ngang (phần trăm bề ngang bìa), nghiêng bao nhiêu độ, chỉ lấy nửa nào. */
export type IssuePiece=[piece:string,x:number,y:number,width:number,turn?:number,half?:'left'|'right'];
/** Bốn vùng khí hậu ứng với sáu thành phố có dự báo. Có `season` mà thiếu một vùng thì vùng đó không ra số này. */
export type IssueRegion='bac'|'trung'|'nam'|'cao';
export type IssueLook=[look:string,when:string];
export type ClothingIssue={
 id:string;title:string;/** Tên thật ngắn, viết như giữa câu, cho ô nhỏ. */short:string;say:string;tone:IssueTone;
 /** Ra trong khoảng nào, tháng-ngày, tính theo từng vùng. */season?:Partial<Record<IssueRegion,[from:string,to:string]>>;/** Hoặc cách mùng Một Tết bao nhiêu ngày. */tet?:[from:number,to:number];/** Thứ Hai của tuần ra lần đầu: tuần đó chắc chắn là số này, trước đó thì chưa ra. */debut?:string;
 art:{shape:IssueShape}&Record<ClothingWearer,IssuePiece[]>;
 trio:{title:string}&Record<ClothingWearer,[IssueLook,IssueLook,IssueLook]>;
 formula:Record<ClothingWearer,{id:string;say:string}>;
 tip:Record<ClothingWearer,{guide:string;step:number;title:string;say:string}>;
 /** Trang cuối: tên bộ ghép từ tủ, và nói gì khi tủ chưa có món hợp chủ đề. */mine:{title:string;miss:string};
};
const both=<T,>(value:T):Record<ClothingWearer,T>=>({nam:value,nu:value});

export const CLOTHING_ISSUES:ClothingIssue[]=[
 {id:'so-mi-trang',title:'Một sơ mi trắng, bảy ngày',short:'sơ mi trắng, bảy ngày',say:'Đổi món đi cùng là ra một bộ khác, không cần mua thêm áo.',tone:'rose',
  art:{shape:'none',...both<IssuePiece[]>([['shirt-white',57,0,77]])},
  trio:{title:'Một chiếc áo, ba cách mặc',nam:[['nam-trang-tay','Thứ Hai, thứ Ba'],['nam-trang-jean','Thứ Tư tới thứ Sáu'],['nam-trang-short','Cuối tuần']],nu:[['nu-trang-tay','Thứ Hai, thứ Ba'],['nu-trang-vay','Thứ Tư, thứ Năm'],['nu-trang-jean','Thứ Sáu, cuối tuần']]},
  formula:both({id:'kep-mau',say:'Áo trắng thì đi giày trắng. Quần màu gì cũng được.'}),
  tip:both({guide:'la-so-mi',step:1,title:'Cổ áo phẳng là cả bộ gọn',say:'Là cổ trước, đi từ hai đầu nhọn vào giữa. Vội quá thì chỉ cần là cổ và hàng khuy.'}),
  mine:{title:'Với sơ mi trắng của bạn',miss:'Tủ bạn chưa ghi sơ mi trắng nào, đây là bộ gần ý nhất.'}},
 {id:'jean',title:'Một chiếc jean, đi đủ nơi',short:'một chiếc jean, đủ nơi',say:'Chiếc quần mặc nhiều nhất, dùng cho buổi học, buổi chơi và buổi hẹn.',tone:'lime',
  art:{shape:'none',...both<IssuePiece[]>([['jean-blue',57,1,56,-7]])},
  trio:{title:'Đổi áo là đổi nơi đến',nam:[['nam-jean-polo','Đi học'],['nam-jean-khoac','Đi chơi'],['nam-jean-blazer','Hẹn tối']],nu:[['nu-jean-bo','Đi học'],['nu-jean-hong','Đi chơi'],['nu-jean-blazer','Hẹn tối']]},
  formula:both({id:'ba-mau',say:'Xanh của jean đã là một màu. Chọn thêm hai màu nữa rồi dừng.'}),
  tip:both({guide:'do-do',step:2,title:'Ghi bốn số của chiếc jean vừa nhất',say:'Ngang cạp, ngang mông, đáy và dài trong. Lần sau mua online chỉ cần mở ra so.'}),
  mine:{title:'Với chiếc jean của bạn',miss:'Tủ bạn chưa ghi chiếc jean nào, đây là bộ gần ý nhất.'}},
 {id:'den-trang',title:'Đen trắng mà không chán',short:'đen trắng không chán',say:'Hai màu ai cũng có sẵn. Khác nhau ở chỗ màu nào nằm ở đâu.',tone:'white',
  art:{shape:'split',...both<IssuePiece[]>([['tee-black',50,7,74,0,'left'],['tee-white',50,7,74,0,'right']])},
  trio:{title:'Hai màu, ba cách chia',nam:[['nam-den-duoi','Sáng trên, tối dưới'],['nam-den-tren','Tối trên, sáng dưới'],['nam-den-short','Ngày nóng']],nu:[['nu-den-jean','Sáng trên, tối dưới'],['nu-den-kem','Tối trên, sáng dưới'],['nu-den-vay','Đen cả bộ']]},
  formula:both({id:'mot-phan-ba',say:'Chỉ có hai màu thì tỉ lệ là thứ mắt nhìn thấy trước.'}),
  tip:both({guide:'giay-trang',step:3,title:'Đôi giày trắng quyết định nửa bộ',say:'Vải thì chải xoay tròn với ít bọt, da thì lau khăn ẩm, rồi hong chỗ râm.'}),
  mine:{title:'Đen trắng từ tủ của bạn',miss:'Tủ bạn chưa đủ món đen và trắng, đây là bộ gần ý nhất.'}},
 {id:'douyin',title:'Douyin, ba kiểu cho một tuần',short:'ba kiểu Douyin',say:'Trên gọn dưới rộng, nền trầm, rồi chọn đúng một món nổi.',tone:'sun',debut:'2026-12-28',
  art:{shape:'none',nam:[['wide-black',57,46,40,2],['leather-black',57,4,80,-3]],nu:[['skirt-tartan',57,42,56,3],['biker-black',57,3,72,-3]]},
  trio:{title:'Ba nhánh, ba cách mặc',nam:[['nam-dy-polo','Gọn sạch'],['nam-dy-khoac','Nhiều lớp'],['nam-dy-da','Ngầu']],nu:[['nu-dy-mang-to','Tỷ tỷ'],['nu-dy-hong','Ngọt'],['nu-dy-da','Cá tính']]},
  formula:both({id:'mon-thu-ba',say:'Áo với quần đã xong, thêm một lớp mỏng để mở là ra kiểu Douyin.'}),
  tip:both({guide:'da-bot',step:0,title:'Áo da ướt mưa thì thấm khô trước',say:'Thấm bằng khăn mềm rồi treo chỗ thoáng. Đừng sấy nóng hay phơi nắng, da sẽ cứng và nứt.'}),
  mine:{title:'Kiểu Douyin từ tủ của bạn',miss:'Tủ bạn chưa đủ món cho kiểu này, đây là bộ gần ý nhất.'}},
 {id:'concert',title:'Đi concert, đứng bốn tiếng',short:'đi concert, đứng bốn tiếng',say:'Giày êm chân, túi nhỏ, một lớp dễ cởi. Thêm một món nhắc tới nhóm bạn thích.',tone:'lilac',debut:'2027-01-11',
  art:{shape:'party',nam:[['varsity-navy',57,8,80,-4]],nu:[['skirt-denim',57,48,50,3],['tee-print-white',57,6,70,-4]]},
  trio:{title:'Nhóm nào, kiểu nấy',nam:[['nam-bt-dau','Kiểu BTS'],['nam-nj-bong-chay','Kiểu NewJeans'],['nam-ls-bomber','Kiểu LE\u00a0SSERAFIM']],nu:[['nu-nj-bong-chay','Kiểu NewJeans'],['nu-ae-ran-ri','Kiểu aespa'],['nu-bp-jean','Kiểu BLACKPINK']]},
  formula:both({id:'mot-mon-noi',say:'Một món nổi thôi, để bạn bè tìm ra bạn giữa đám đông.'}),
  tip:both({guide:'di-concert',step:1,title:'Túi nhỏ, đeo phía trước',say:'Vé, điện thoại, sạc nhỏ, giấy tờ là đủ. Xem trước ban tổ chức cho mang túi cỡ nào.'}),
  mine:{title:'Bộ đi concert từ tủ của bạn',miss:'Tủ bạn chưa có giày kín êm chân, đây là bộ gần ý nhất.'}},
 {id:'di-lam',title:'Sáng thứ Hai, năm phút là xong',short:'sáng thứ Hai, năm phút',say:'Ba bộ làm sẵn cho buổi sáng không muốn nghĩ.',tone:'sky',
  art:{shape:'clock',nam:[['shirt-blue',65,13,68,5]],nu:[['blazer-cream',65,18,70,5]]},
  trio:{title:'Sáng nay thế nào?',nam:[['nam-lam-polo','Không kịp ủi'],['nam-office','Có buổi họp'],['nam-lam-blazer','Chiều có hẹn']],nu:[['nu-lam-polo','Không kịp ủi'],['office','Có buổi họp'],['nu-lam-blazer','Chiều có hẹn']]},
  formula:{nam:{id:'mot-mau',say:'Áo trắng kem với quần be: không phải nghĩ mà vẫn có ý.'},nu:{id:'mot-mau',say:'Sơ mi xanh nhạt với jean xanh: không phải nghĩ mà vẫn có ý.'}},
  tip:both({guide:'cuc-ao',step:3,title:'Đứt cúc buổi sáng, năm phút là xong',say:'Kê một chiếc tăm dưới chỉ để cúc có chân, cài vào không bị rúm.'}),
  mine:{title:'Bộ đi làm từ tủ của bạn',miss:'Tủ bạn chưa ghép được bộ thật hợp đi làm, đây là bộ gần nhất.'}},
 {id:'se-lanh',title:'Se lạnh, mặc ba lớp mỏng',short:'se lạnh, ba lớp mỏng',say:'Ba lớp mỏng dễ hơn một lớp dày: vào phòng ấm thì cởi bớt.',tone:'peach',season:{bac:['11-10','02-25'],trung:['12-01','02-10'],cao:['10-15','02-28']},
  art:{shape:'none',nam:[['tee-white',25,24,50,-9],['shirt-blue',47,13,57,-1],['overshirt-olive',75,5,62,8]],nu:[['tee-black',25,24,50,-9],['shirt-blue',47,13,57,-1],['overshirt-cream',75,5,62,8]]},
  trio:{title:'Áo thun, lớp giữa, lớp ngoài',nam:[['nam-lanh-hoodie','Sáng sớm đi học'],['nam-lanh-gile','Ngồi phòng lạnh'],['nam-lanh-gio','Chạy xe đường dài']],nu:[['nu-lanh-hoodie','Sáng sớm đi học'],['nu-lanh-gile','Ngồi phòng lạnh'],['nu-lanh-kem','Tối đi dạo']]},
  formula:both({id:'mon-thu-ba',say:'Lớp ngoài cùng vừa giữ ấm vừa làm nên bộ đồ.'}),
  tip:both({guide:'giat-len',step:4,title:'Áo len giặt xong thì phơi nằm',say:'Treo lên thì nước nặng kéo áo dài ra. Nước chỉ khoảng 30°C và đừng vắt xoắn.'}),
  mine:{title:'Ba lớp từ tủ của bạn',miss:'Tủ bạn chưa có lớp khoác đang sẵn sàng, đây là bộ gần ý nhất.'}},
 {id:'tiec-cuoi-nam',title:'Tiệc cuối năm, gọn mà sáng',short:'tiệc cuối năm',say:'Ba kiểu tiệc, ba bộ, món nào cũng mặc lại được sau tiệc.',tone:'lilac',tet:[-45,-16],
  art:{shape:'party',nam:[['blazer-navy',58,9,68,4]],nu:[['dress-rose',50,3,56,-4],['bag-silver',83,42,27,10]]},
  trio:{title:'Tiệc nào mặc nấy',nam:[['nam-evening','Tối với bạn bè'],['nam-tiec-gile','Tất niên công ty'],['nam-tiec-blazer','Tiệc cưới']],nu:[['evening','Tối với bạn bè'],['nu-tiec-den','Tất niên công ty'],['nu-tiec-hong','Tiệc cưới']]},
  formula:{nam:{id:'mot-mon-noi',say:'Chiếc gile đỏ là đủ sáng trong ảnh chụp cả nhóm.'},nu:{id:'mon-thu-ba',say:'Khoác blazer kem lên bộ tối màu là thành đồ đi tiệc.'}},
  tip:{nam:{guide:'ca-vat',step:4,title:'Cà vạt kiểu dễ nhất, năm bước',say:'Chóp cà vạt vừa chạm khoá thắt lưng là đúng độ dài.'},nu:{guide:'vet-ban',step:0,title:'Nước sốt dính váy thì thấm, đừng chà',say:'Ấn khăn sạch cho hút bớt, về nhà mới xử lý tiếp theo từng loại vết.'}},
  mine:{title:'Bộ đi tiệc từ tủ của bạn',miss:'Tủ bạn chưa ghép được bộ thật hợp dự tiệc, đây là bộ gần nhất.'}},
 {id:'tet',title:'Tết này, đỏ một món thôi',short:'Tết, đỏ một món thôi',say:'Một món đỏ là đủ không khí, và hết Tết vẫn mặc lại được.',tone:'sun',tet:[-15,-9],
  art:{shape:'blossom',nam:[['ao-dai-navy',58,2,52,3]],nu:[['ao-dai-red',58,2,50,3]]},
  trio:{title:'Ba ngày Tết, ba nơi đến',nam:[['nam-tet-aodai','Mùng Một chúc Tết'],['nam-preppy','Thăm thầy cô'],['nam-tet-gile','Gặp bạn bè']],nu:[['nu-tet-aodai','Mùng Một chúc Tết'],['nu-tet-tui','Thăm thầy cô'],['nu-tet-xanh','Gặp bạn bè']]},
  formula:{nam:{id:'mot-mon-noi',say:'Chiếc gile đỏ là đủ Tết. Những món còn lại để màu trầm.'},nu:{id:'mot-mon-noi',say:'Chiếc túi đỏ là đủ Tết. Những món còn lại để màu trầm.'}},
  tip:both({guide:'ao-dai-xe-may',step:1,title:'Áo dài đi xe máy vẫn gọn',say:'Ngồi đè lên tà sau, gấp đôi tà trước đặt lên đùi, rồi nhìn lại hai bên bánh.'}),
  mine:{title:'Bộ Tết từ tủ của bạn',miss:'Tủ bạn chưa có món đỏ hay áo dài, đây là bộ tươm tất gần nhất.'}},
 {id:'du-xuan',title:'Du xuân, đi bộ cả ngày',short:'du xuân, đi bộ cả ngày',say:'Giày quen chân, lớp khoác cởi được, và một chút màu cho ảnh.',tone:'pink',tet:[-3,27],
  art:{shape:'blossom',...both<IssuePiece[]>([['sneaker-white',56,17,72,-9]])},
  trio:{title:'Từ sáng sớm tới lúc chụp ảnh',nam:[['nam-xuan-khoac','Lên đường sớm'],['nam-xuan-polo','Đi chợ hoa'],['nam-xuan-xanh','Chụp ảnh']],nu:[['nu-xuan-khoac','Lên đường sớm'],['nu-xuan-jean','Đi chợ hoa'],['nu-xuan-hong','Chụp ảnh']]},
  formula:both({id:'giay-lech-tong',say:'Mặc tươm tất mà mang sneaker, đi cả ngày vẫn êm.'}),
  tip:both({guide:'do-chan',step:1,title:'Mua giày mới thì đo chân buổi tối',say:'Chân nở ra sau một ngày đi lại. Đo lúc đó và chừa khoảng 1 cm ở mũi giày.'}),
  mine:{title:'Bộ du xuân từ tủ của bạn',miss:'Tủ bạn chưa có đôi giày dễ đi bộ, đây là bộ gần ý nhất.'}},
 {id:'mua-phun',title:'Mưa phùn mặc gì cho khô',short:'mưa phùn mặc gì',say:'Nửa dưới và giày màu tối, khoác gió ở ngoài cùng. Tới nơi vẫn gọn.',tone:'mint',season:{bac:['02-01','04-10']},
  art:{shape:'umbrella',nam:[['wind-navy',56,23,62,-4]],nu:[['wind-blue',56,23,62,-4]]},
  trio:{title:'Tối ở dưới, khoác ở ngoài',nam:[['nam-phun-gio','Đi học'],['nam-phun-navy','Đi làm'],['nam-phun-olive','Đi chơi']],nu:[['nu-phun-gio','Đi học'],['nu-phun-hong','Đi làm'],['nu-phun-olive','Đi chơi']]},
  formula:both({id:'cot-mau',say:'Áo quần cùng tối màu thì vết nước không lộ, lớp khoác lo phần màu.'}),
  tip:both({guide:'mua-nom',step:0,title:'Đồ còn ẩm thì khoan cất vào tủ',say:'Sờ gấu và nách áo, còn mát tay là còn ẩm. Làm khô trong một tới hai ngày thì mốc không kịp mọc.'}),
  mine:{title:'Bộ ngày mưa từ tủ của bạn',miss:'Tủ bạn chưa đủ món tối màu cho ngày mưa, đây là bộ gần nhất.'}},
 {id:'nang-nong',title:'Nắng 35 độ vẫn gọn',short:'nắng 35 độ vẫn gọn',say:'Ít lớp, màu nhạt, áo rộng hơn một chút cho gió lùa vào.',tone:'sky',season:{bac:['05-01','09-10'],trung:['04-15','08-31'],nam:['02-20','05-20']},
  art:{shape:'sun',nam:[['polo-white',50,21,58,-3]],nu:[['shirt-blue',50,23,60,-3]]},
  trio:{title:'Ra nắng mấy giờ?',nam:[['nam-nang-polo','Sáng đi dạo'],['nam-nang-den','Trưa ra ngoài'],['nam-date','Cà phê chiều']],nu:[['nu-nang-bo','Sáng đi dạo'],['nu-nang-xanh','Trưa ra ngoài'],['nu-rose','Cà phê chiều']]},
  formula:{nam:{id:'mot-mau',say:'Trắng với be cùng nhạt, nhìn đã thấy mát.'},nu:{id:'mot-mon-noi',say:'Áo vàng bơ là đủ tươi, phần còn lại để màu nhạt.'}},
  tip:both({guide:'vai-mat',step:0,title:'Giơ vải lên chỗ sáng trước khi mua',say:'Thấy khe sáng li ti là dệt thưa, gió qua được. Dày đặc thì vẫn bí, dù nhãn ghi cotton.'}),
  mine:{title:'Bộ ngày nắng từ tủ của bạn',miss:'Tủ bạn chưa có áo sáng màu đang sẵn sàng, đây là bộ gần nhất.'}},
 {id:'di-bien',title:'Hai ngày đi biển, một túi',short:'đi biển, một túi thôi',say:'Năm món ra ba bộ, vừa gọn một chiếc túi.',tone:'sun',season:{bac:['04-20','08-25'],trung:['04-01','08-25'],nam:['04-01','08-25'],cao:['04-20','08-25']},
  art:{shape:'sea',nam:[['shirt-blue',36,3,35,-13],['short-khaki',64,8,31,11],['backpack-black',52,26,60]],nu:[['shirt-blue',36,3,35,-13],['short-cream',65,12,33,11],['canvas-cream',52,24,56]]},
  trio:{title:'Năm món, ba bộ',nam:[['nam-bien-thun','Ngồi xe ra biển'],['nam-bien-so-mi','Chiều dạo biển'],['nam-bien-toi','Tối ăn hải sản']],nu:[['nu-bien-thun','Ngồi xe ra biển'],['nu-bien-so-mi','Chiều dạo biển'],['nu-bien-vay','Tối ăn hải sản']]},
  formula:both({id:'ba-mau',say:'Cả túi chỉ có ba màu nên món nào cũng đi được với nhau.'}),
  tip:both({guide:'gap-ao',step:4,title:'Gấp đứng, mở túi là thấy hết',say:'Gấp làm ba cho miếng áo tự đứng, xếp cạnh nhau như gáy sách.'}),
  mine:{title:'Bộ đi biển từ tủ của bạn',miss:'Tủ bạn chưa có dép hay quần ngắn, đây là bộ mát nhất đang có.'}},
 {id:'mua-rao',title:'Mưa rào giữa chiều',short:'mưa rào giữa chiều',say:'Sáng nắng, chiều mưa. Mặc gì để ướt cũng không ngại.',tone:'lilac',season:{bac:['05-15','09-30'],trung:['09-01','12-05'],nam:['05-10','11-25'],cao:['05-01','10-31']},
  art:{shape:'rain',nam:[['wind-blue',44,6,54,-5],['slide-black',76,50,38,8]],nu:[['wind-blue',44,6,54,-5],['slide-cream',76,50,38,8]]},
  trio:{title:'Ướt cũng không ngại',nam:[['nam-rao-short','Đi chơi'],['nam-rao-gio','Chạy xe về nhà'],['nam-rao-polo','Cà phê chiều']],nu:[['nu-rao-short','Đi chơi'],['nu-rao-gio','Chạy xe về nhà'],['nu-rao-polo','Đi học']]},
  formula:both({id:'mot-mon-noi',say:'Lớp khoác tươi màu còn giúp xe khác nhìn thấy bạn trong mưa.'}),
  tip:both({guide:'mui-giay',step:1,title:'Giày ướt, khử mùi qua một đêm',say:'Hong khô trước, rồi rắc một thìa muối nở vào mỗi chiếc. Sáng mai đổ ra là đi được.'}),
  mine:{title:'Bộ mưa rào từ tủ của bạn',miss:'Tủ bạn chưa có quần ngắn hay dép, đây là bộ gần ý nhất.'}}
];
export const clothingIssue=(id:string)=>CLOTHING_ISSUES.find(item=>item.id===id)||null;

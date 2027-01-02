import type {ClothingSelection,ClothingSlot,ClothingWearer} from './clothing-catalog';

export type FormulaTone='sun'|'sky'|'pink'|'lime'|'lilac'|'peach'|'mint';
/** Dấu vẽ thêm lên bộ sau: khoanh món nào, nối hai món, vạch eo chia một với hai, khung cột màu, đếm số màu, hay bày các sắc của áo và quần. */
export type FormulaMark={ring?:ClothingSlot[];link?:boolean;waist?:boolean;column?:boolean;count?:boolean;shades?:boolean};
export type ClothingFormula={
 id:string;title:string;/** Dòng nhỏ dưới tên. */short:string;/** Một câu là nhớ. */say:string;why:string;how:[string,string,string];/** Khi nào nên thôi. */stop:string;/** Tủ còn thiếu gì khi chưa ghép được. */need:string;
 /** Màu nền phần trước và phần sau. */tones:[FormulaTone,FormulaTone];mark:FormulaMark;/** Hai bộ trước và sau, riêng cho đồ nam và đồ nữ. */pair:Record<ClothingWearer,[ClothingSelection,ClothingSelection]>;
 /** Lời riêng cho một bên, khi lời chung nhắc tới món chỉ bên kia mặc. */side?:Partial<Record<ClothingWearer,Partial<Pick<ClothingFormula,'say'|'why'|'how'|'stop'|'need'>>>>;
 /** Bài làm theo hình đi kèm. */guide?:string;words:string;sources:{label:string;url:string}[];
};

const bo=(top:string,bottom:string,shoes:string,layer='layer-none',bag='bag-none'):ClothingSelection=>({top,bottom,layer,shoes,bag});
/** Đọc và đối chiếu ngày 27/12/2026. */
export const CLOTHING_FORMULAS:ClothingFormula[]=[
 {id:'kep-mau',title:'Kẹp màu',short:'Áo và giày cùng một màu',say:'Áo và giày cùng một màu, phần giữa tự gọn lại.',why:'Mắt gặp lại đúng màu đó ở hai đầu nên cả bộ trông có chủ ý, dù chỉ là áo thun với quần jean.',
  how:['Chọn giày trước, giày thường ít màu hơn áo','Mặc chiếc áo cùng màu với giày','Quần khác hẳn màu đó'],stop:'Quần cũng cùng màu thì thành một màu cả bộ, không còn là kẹp nữa.',need:'Cần một đôi giày cùng màu với một chiếc áo.',
  tones:['lilac','sun'],mark:{ring:['top','shoes'],link:true},pair:{nam:[bo('tee-white','trouser-navy','loafer-brown'),bo('tee-white','trouser-navy','sneaker-white')],nu:[bo('tee-white','skirt-charcoal','loafer-black'),bo('tee-white','skirt-charcoal','sneaker-white')]},
  words:'sandwich bánh mì kẹp áo giày cùng màu',sources:[{label:'SLMAN',url:'https://slman.com/fashion/one-dressing-rule-for-always-looking-good'},{label:'PureWow',url:'https://www.purewow.com/fashion/sandwich-dressing-fashion-trick'}]},
 {id:'mon-thu-ba',title:'Món thứ ba',short:'Thêm một lớp mở vạt',say:'Áo và quần mới là hai món. Thêm một lớp mở vạt là ra một bộ.',why:'Lớp thứ ba chia thân trên thành nhiều mảng, nên áo thun trơn cũng có chỗ để nhìn.',
  how:['Mặc áo và quần trơn trước','Thêm sơ mi khoác, gile hoặc blazer khác màu áo','Để mở vạt, đừng cài hết cúc'],stop:'Trời trên 31 độ thì chọn gile mỏng, hoặc để dành cho phòng máy lạnh.',need:'Cần một lớp khoác hoặc gile khác màu áo.',
  tones:['peach','sky'],mark:{ring:['layer']},pair:{nam:[bo('tee-white','jean-blue','sneaker-white'),bo('tee-white','jean-blue','sneaker-white','overshirt-olive')],nu:[bo('tee-black','jean-blue','sneaker-white'),bo('tee-black','jean-blue','sneaker-white','blazer-cream')]},
  words:'third piece lớp khoác gile blazer layer',sources:[{label:'The Wardrobe Consultant',url:'https://thewardrobeconsultant.com/the-third-piece-rule-a-simple-trick-for-instant-style/'},{label:'Bustle',url:'https://www.bustle.com/life/three-piece-layer-rule-ralph-lauren-wardrobe-hack-tiktok'}]},
 {id:'giay-lech-tong',title:'Giày lệch tông',short:'Đồ chỉn chu, giày thoải mái',say:'Bộ chỉn chu đi với sneaker, bộ thoải mái đi với giày da.',why:'Đôi giày hơi khác ý làm bộ đồ bớt đoán trước được, như thể bạn cố tình chọn.',
  how:['Mặc sơ mi với quần tây, hoặc một chiếc váy liền','Đổi giày da sang sneaker trơn một màu','Giữ đôi sneaker thật sạch'],stop:'Phỏng vấn, viếng tang hay nơi có quy định thì cứ đi đúng giày.',need:'Cần một đôi sneaker trơn và một bộ chỉn chu.',
  tones:['pink','lime'],mark:{ring:['shoes']},pair:{nam:[bo('shirt-blue','trouser-charcoal','loafer-black'),bo('shirt-blue','trouser-charcoal','sneaker-white')],nu:[bo('dress-rose','bottom-none','heel-cream'),bo('dress-rose','bottom-none','sneaker-white')]},
  side:{nam:{how:['Mặc sơ mi với quần tây, hoặc polo với quần kaki','Đổi giày da sang sneaker trơn một màu','Giữ đôi sneaker thật sạch']}},
  words:'wrong shoe sneaker quần tây váy giày sai',sources:[{label:'Who What Wear',url:'https://www.whowhatwear.com/wrong-shoe-theory'},{label:'The Everygirl',url:'https://theeverygirl.com/wrong-shoe-theory/'}]},
 {id:'mot-phan-ba',title:'Áo một phần ba',short:'Áo một phần, quần hai phần',say:'Áo chiếm một phần, quần chiếm hai phần. Sơ vin là cách nhanh nhất.',why:'Chia đôi bằng nhau trông nặng. Chia một với hai thì chân có vẻ dài hơn.',
  how:['Chọn quần hoặc chân váy cạp cao','Sơ vin, hoặc mặc áo ngắn ngang cạp','Kéo vải phồng nhẹ ở eo cho tự nhiên'],stop:'Thích áo phủ qua hông thì làm ngược lại: áo hai phần, quần gọn một phần.',need:'Cần một chiếc áo với quần dài hoặc chân váy khác màu.',
  tones:['sky','peach'],mark:{waist:true},pair:{nam:[bo('tee-white','trouser-navy','loafer-brown'),bo('tee-white','trouser-navy','loafer-brown')],nu:[bo('shirt-pink','skirt-charcoal','loafer-black'),bo('shirt-pink','skirt-charcoal','loafer-black')]},
  side:{nam:{how:['Chọn quần cạp cao ngang rốn','Sơ vin, hoặc mặc áo dài vừa chạm cạp','Kéo vải phồng nhẹ ở eo cho tự nhiên'],need:'Cần một chiếc áo với quần dài khác màu.'}},
  guide:'so-vin',words:'rule of thirds tỉ lệ hack chân dài sơ vin cạp cao',sources:[{label:'HuffPost',url:'https://ca.style.yahoo.com/7-avoidable-style-mistakes-people-080003522.html'},{label:'Eileen Fisher',url:'https://www.eileenfisher.com/a-sustainable-life/journal/a-simple-wardrobe/three-easy-proportions.html'}]},
 {id:'mot-mau',title:'Một màu, nhiều sắc',short:'Đậm nhạt của cùng một họ',say:'Cả bộ cùng một họ màu, đậm nhạt khác nhau.',why:'Các món nối vào nhau nên nhìn liền mạch, mà vẫn thấy từng món nhờ chỗ đậm chỗ nhạt.',
  how:['Chọn một họ màu: xanh, be nâu hoặc xám đen','Áo và quần lệch nhau ít nhất một nấc','Khác chất vải thì càng rõ, như jean với cotton'],stop:'Hai món gần giống mà không trùng hẳn dễ trông như mặc nhầm. Lệch hẳn một nấc thì ổn.',need:'Cần áo và phần dưới cùng họ màu, một đậm một nhạt.',
  tones:['mint','lilac'],mark:{shades:true},pair:{nam:[bo('tee-black','trouser-khaki','loafer-brown'),bo('tee-cream','trouser-khaki','loafer-brown')],nu:[bo('tee-butter','jean-blue','sneaker-white'),bo('shirt-blue','jean-blue','sneaker-white')]},
  words:'tonal ton sur ton đơn sắc monochrome cùng tông',sources:[{label:'FashionBeans',url:'https://fashionbeans.com/article/tonal-dressing-guide/'},{label:'Who What Wear',url:'https://whowhatwear.com/how-to-wear-tonal-colors'}]},
 {id:'ba-mau',title:'Ba màu là đủ',short:'Đếm cả giày và túi',say:'Đếm cả giày và túi, dừng ở ba màu.',why:'Ít màu thì màu nào cũng có chỗ, và món nào cũng đi được với nhau.',
  how:['Đếm màu đang có trên người, kể cả đen và trắng','Quá ba thì đổi giày hoặc túi sang màu đã có trong bộ','Để một màu chiếm phần lớn'],stop:'Áo có hoạ tiết thì lấy một màu trong hoạ tiết để chọn những món còn lại.',need:'Cần thêm một món trùng màu với món bạn đang có.',
  tones:['pink','sky'],mark:{count:true},pair:{nam:[bo('tee-sky','trouser-khaki','loafer-brown','overshirt-olive','backpack-black'),bo('tee-white','trouser-navy','sneaker-white','overshirt-olive','canvas-cream')],nu:[bo('tee-butter','jean-blue','heel-black','overshirt-olive','bag-burgundy'),bo('shirt-pink','trouser-navy','sneaker-white','layer-none','canvas-cream')]},
  words:'three color rule 3 màu 60 30 10',sources:[{label:'PureWow',url:'https://purewow.com/fashion/three-color-rule'},{label:'AARP',url:'https://girlfriend.aarp.org/lifestyle/style-fashion/the-fashion-rule-every-woman-should-be-following/'}]},
 {id:'mot-mon-noi',title:'Một món nổi',short:'Cả bộ trầm, một món tươi',say:'Cả bộ màu trầm, đúng một món màu tươi.',why:'Chỉ một chỗ có màu nên mắt biết nhìn vào đâu. Màu đỏ hay được chọn nhất.',
  how:['Mặc bộ đen, trắng, xám, navy hoặc be','Thêm một món có màu: gile, túi hoặc áo','Dừng ở đó, đừng thêm món màu thứ hai'],stop:'Dịp cần màu trầm như viếng tang thì để dành công thức này.',need:'Cần một món màu tươi như đỏ, hồng hoặc xanh dương.',
  tones:['lime','pink'],mark:{ring:['layer','bag']},pair:{nam:[bo('shirt-white','trouser-charcoal','loafer-black'),bo('shirt-white','trouser-charcoal','loafer-black','vest-burgundy')],nu:[bo('tee-white','jean-black','loafer-black','layer-none','bag-black'),bo('tee-white','jean-black','loafer-black','layer-none','bag-burgundy')]},
  words:'điểm nhấn đỏ unexpected red pop of color nổi bật',sources:[{label:'Who What Wear',url:'https://www.whowhatwear.com/fashion/trends/unexpected-red-theory-fashion'},{label:'AARP',url:'https://girlfriend.aarp.org/lifestyle/style-fashion/the-fashion-rule-every-woman-should-be-following/'}]},
 {id:'cot-mau',title:'Cột màu',short:'Áo quần cùng màu, khoác khác',say:'Áo và quần cùng một màu thành một cột, khoác màu khác mở vạt.',why:'Một dải màu chạy thẳng từ trên xuống, không bị cắt ngang ở eo, nên nhìn cao hơn.',
  how:['Áo và quần cùng màu, lệch chút cũng được','Khoác một lớp màu khác, để mở vạt','Giày cùng màu với cột thì càng dài'],stop:'Thiếu lớp khoác thì hơi trơn, lúc đó thêm túi hoặc thắt lưng khác màu.',need:'Cần áo và quần cùng màu, thêm một lớp khoác khác màu.',
  tones:['sun','mint'],mark:{column:true},pair:{nam:[bo('tee-black','trouser-khaki','sneaker-black','denim-indigo'),bo('tee-black','jean-black','sneaker-black','denim-indigo')],nu:[bo('tee-white','jean-blue','sneaker-white','overshirt-olive'),bo('tee-white','trouser-cream','sneaker-white','overshirt-olive')]},
  words:'column of color cùng màu trên dưới nhìn cao cây',sources:[{label:'Kettlewell',url:'https://kettlewellcolours.com/blogs/the-colour-blog/what-is-the-column-of-colour'},{label:'The Wardrobe Consultant',url:'https://www.thewardrobeconsultant.com/blog/easy-outfit-formula-the-2-out-of-3-rule'}]}
];
/** Công thức đọc đúng cho bên đang xem. */
export const formulaWords=(formula:ClothingFormula,who:ClothingWearer):ClothingFormula=>formula.side?.[who]?{...formula,...formula.side[who]}:formula;
export const clothingFormula=(id:string)=>CLOTHING_FORMULAS.find(item=>item.id===id)||null;
/** Hai mươi bài chỉ có chữ, đã có công thức, bài làm theo hình hoặc một trang làm thẳng việc đó thay cho: không bày trong Cẩm nang và ô Tìm nữa, nhưng ai đã lưu đường dẫn thì vẫn mở được. */
export const REPLACED_GUIDES=['color','layer','sporty','personal','one-accent','fit','weather','office','school','event','repeat','capsule','buy','shoes','label','denim','knit','tomorrow','laundry-plan','trip-light'];

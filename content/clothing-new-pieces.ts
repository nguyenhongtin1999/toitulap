import type {ClothingPiece} from './clothing-catalog';

// Món thêm theo những kiểu người trẻ đang mặc cuối 2026, đầu 2027. Ảnh dựng lại từ chính ảnh món đồ có sẵn của app (đổi dáng, màu, hoạ tiết),
// không chép mẫu của hãng hay đội bóng nào. Người dùng ghi các mã này vào tủ và bộ đã lưu: đừng xoá hay đổi mã của món đã lên app.
export const NEW_PIECES:ClothingPiece[]=[
 {id:'shirt-stripe',print:true,slot:'top',name:'Sơ mi sọc xanh',color:'Xanh nhạt',hex:'#c3d3ec',note:'Sọc mảnh chạy dọc, mặc đi làm hay đi chơi đều được.'},
 {id:'polo-stripe',print:true,slot:'top',name:'Áo polo kẻ ngang navy',color:'Kem kẻ navy',hex:'#dcd8cf',note:'Kẻ bản to đã nổi, quần và giày nên để trơn.'},
 {id:'tee-print-black',print:true,slot:'top',name:'Áo thun đen in hình',color:'Đen',hex:'#23262d',note:'Lộn trái khi giặt để hình in bền hơn.'},
 {id:'jersey-red',print:true,slot:'top',name:'Áo bóng đá đỏ sọc kem',color:'Đỏ đô',hex:'#9e1b2b',note:'Rộng hơn một cỡ thì mặc xuống phố đẹp hơn mặc vừa khít.'},
 {id:'jersey-green',print:true,slot:'top',name:'Áo bóng đá kem phối xanh lá',color:'Kem',hex:'#e6dfce',note:'Vải thể thao mau khô, hợp ngày nóng.'},
 {id:'baby-tee-white',print:true,slot:'top',who:'nu',name:'Baby tee trắng viền đỏ',color:'Trắng',hex:'#f6f4f4',note:'Dáng ngắn, đi với quần hoặc chân váy cạp cao.'},
 {id:'dress-floral',print:true,slot:'top',who:'nu',name:'Váy liền hoa nhí',color:'Kem',hex:'#f1e9d8',kind:'dress',note:'Hoa nhỏ trên nền sáng, thêm một món trầm là cân.'},
 {id:'dress-dot',print:true,slot:'top',who:'nu',name:'Váy liền chấm bi',color:'Đen',hex:'#27282d',kind:'dress',note:'Chấm trắng gọi ngọc trai, giày và túi để màu trơn.'},
 {id:'ao-dai-pink',slot:'top',who:'nu',name:'Áo dài hồng đào',color:'Hồng đào',hex:'#e8a9ab',kind:'dress',note:'Đã kèm quần trắng nên không cần chọn phần dưới.'},
 {id:'ao-dai-moss',slot:'top',who:'nu',name:'Áo dài xanh rêu',color:'Xanh rêu',hex:'#6d8061',kind:'dress',note:'Đã kèm quần trắng nên không cần chọn phần dưới.'},
 {id:'ao-dai-maroon',slot:'top',who:'nam',name:'Áo dài đỏ đô',color:'Đỏ đô',hex:'#74182a',kind:'dress',note:'Đã kèm quần trắng nên không cần chọn phần dưới.'},
 {id:'jean-wide-blue',slot:'bottom',name:'Quần jean ống rộng xanh',color:'Xanh jean',hex:'#7e9cc0',note:'Gấu chạm mặt giày là vừa, dài hơn thì lên gấu.'},
 {id:'jean-wide-grey',slot:'bottom',name:'Quần jean ống rộng xám ghi',color:'Xám ghi',hex:'#5d6068',note:'Đi với áo đen, trắng, xám đều hợp.'},
 {id:'jort-blue',slot:'bottom',name:'Quần jort xanh',color:'Xanh jean',hex:'#83a0c4',note:'Dài quá gối một chút, mát hơn jean dài.'},
 {id:'skirt-plaid',print:true,slot:'bottom',who:'nu',name:'Chân váy caro ngắn',color:'Xám caro',hex:'#6b7080',kind:'skirt',note:'Mặc thêm quần bảo hộ bên trong khi đi xe.'},
 {id:'skirt-long-brown',slot:'bottom',who:'nu',name:'Chân váy dài nâu',color:'Nâu',hex:'#6b4532',kind:'skirt',note:'Sơ vin gọn cho váy rủ thẳng.'},
 {id:'skirt-long-silver',slot:'bottom',who:'nu',name:'Chân váy lụa dài màu bạc',color:'Bạc',hex:'#c9c5bc',kind:'skirt',note:'Vải mỏng dễ nhăn, treo lên ngay sau khi mặc.'},
 {id:'flannel-red',print:true,slot:'layer',name:'Sơ mi khoác caro đỏ',color:'Đỏ caro',hex:'#87202b',note:'Mở cúc khoác ngoài áo trơn, nóng thì buộc ngang eo.'},
 {id:'sneaker-brown',slot:'shoes',name:'Sneaker đế mỏng nâu',color:'Nâu',hex:'#7b5237',note:'Da lộn sợ nước, ngày mưa đổi đôi khác.'},
 {id:'mary-jane-black',slot:'shoes',who:'nu',name:'Giày Mary Jane đen',color:'Đen',hex:'#23262d',note:'Có quai cài nên đi bộ chắc chân hơn giày búp bê.'},
 {id:'guoc-moc',slot:'shoes',name:'Guốc mộc',color:'Gỗ sáng',hex:'#c79a68',note:'Hợp áo dài. Sân ướt thì đổi giày vì gỗ dễ trơn.'},
 {id:'bag-straw',slot:'bag',who:'nu',name:'Túi cói nhỏ',color:'Cói',hex:'#cfa86c',note:'Lau khô, treo chỗ thoáng để cói không mốc.'}
];

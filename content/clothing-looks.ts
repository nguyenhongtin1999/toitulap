import type {ClothingLook,ClothingOccasion,ClothingWearer} from './clothing-catalog';

// Bộ mẫu thêm cho Lookbook và Số tuần này (27/12/2026). Mỗi bộ ghép từ đúng những món trong danh mục nên trang vẽ được ngay từ ảnh món đồ, không cần ảnh riêng cho cả bộ.
// Bộ người dùng đã ghim nằm trong dữ liệu của họ: đừng xoá hay đổi mã của một bộ đã lên app.
type Row=[id:string,title:string,style:string,occasions:ClothingOccasion[],top:string,bottom:string,shoes:string,layer:string,bag:string,note:string,tips:[string,string]];
const HOC:ClothingOccasion='Đi học',LAM:ClothingOccasion='Đi làm',CHOI:ClothingOccasion='Đi chơi',HEN:ClothingOccasion='Hẹn gặp',TIEC:ClothingOccasion='Dự tiệc',DI:ClothingOccasion='Di chuyển',KHONG='layer-none',TAY='bag-none',LIEN='bottom-none';

const NAM:Row[]=[
 // Một sơ mi trắng, bảy ngày
 ['nam-trang-tay','Sơ mi trắng, quần xám','Thanh lịch',[LAM,HOC,HEN],'shirt-white','trouser-charcoal','loafer-black',KHONG,'backpack-black','Sơ mi trắng · quần xám đậm · loafer đen',['Giày và túi cùng màu đen nên bộ rất gọn.','Cài hết cúc khi họp, mở một cúc khi ra về.']],
 ['nam-trang-jean','Sơ mi trắng, jean xanh','Denim',[HOC,CHOI,HEN],'shirt-white','jean-blue','sneaker-white',KHONG,'canvas-cream','Sơ mi trắng · jean xanh · sneaker trắng',['Thả áo ra ngoài, gấu áo tới giữa túi sau là vừa.','Áo và giày cùng trắng, quần xanh nằm giữa.']],
 ['nam-trang-short','Sơ mi trắng, short be','Nhẹ nhàng',[CHOI,DI],'shirt-white','short-khaki','sandal-brown',KHONG,'canvas-cream','Sơ mi trắng · short be · sandal nâu',['Mở một cúc cổ cho thoáng.','Quần dài ngang gối thì đứng ngồi đều thoải mái.']],
 // Một chiếc jean, đi đủ nơi
 ['nam-jean-khoac','Khoác olive, jean xanh','Utility',[HOC,CHOI,DI],'tee-white','jean-blue','sneaker-white','overshirt-olive','backpack-black','Khoác olive · thun trắng · jean xanh',['Để mở vạt khoác cho thấy áo trắng bên trong.','Trưa nóng thì cởi khoác, bộ vẫn đủ.']],
 ['nam-jean-blazer','Blazer navy, jean đen','Thanh lịch',[HEN,LAM],'tee-white','jean-black','loafer-black','blazer-navy',TAY,'Blazer navy · thun trắng · jean đen',['Jean trơn, không rách, thì đi với blazer rất ổn.','Áo thun bên trong phải phẳng và mới.']],
 ['nam-jean-polo','Polo navy, jean xanh','Clean fit',[CHOI,HOC,DI],'polo-navy','jean-blue','sneaker-white',KHONG,'crossbody-black','Polo navy · jean xanh · sneaker trắng',['Áo đậm hơn quần một nấc nên nhìn rõ từng món.','Đổi sang giày lười là đi ăn tối được.']],
 // Đen trắng mà không chán
 ['nam-den-duoi','Thun trắng, jean đen','Clean fit',[HOC,CHOI,DI],'tee-white','jean-black','sneaker-black',KHONG,'crossbody-black','Thun trắng · jean đen · sneaker đen',['Quần và giày cùng đen thì chân trông liền một mạch.','Áo trắng nên chọn loại vải dày, đỡ lộ.']],
 ['nam-den-tren','Sơ mi đen, quần trắng ngà','Thanh lịch',[HEN,CHOI,TIEC],'shirt-black','trouser-cream','loafer-black',KHONG,TAY,'Sơ mi đen · quần trắng ngà · loafer đen',['Đen ở trên, sáng ở dưới, bộ nhẹ hẳn đi.','Soi quần dưới nắng một lần trước khi mặc.']],
 ['nam-den-short','Polo trắng, short đen','Sporty',[CHOI,DI],'polo-white','short-black','sneaker-black',KHONG,'crossbody-black','Polo trắng · short đen · sneaker đen',['Có cổ áo nên đi cà phê vẫn gọn.','Tất ngắn dưới mắt cá thì chân thoáng hơn.']],
 // Sáng thứ Hai, năm phút là xong
 ['nam-lam-polo','Polo navy, quần be','Thanh lịch',[LAM,HEN,HOC],'polo-navy','trouser-khaki','loafer-brown',KHONG,'backpack-black','Polo navy · quần be · loafer nâu',['Polo không cần ủi kỹ như sơ mi.','Giày nâu với quần be là cặp dễ nhớ nhất.']],
 ['nam-lam-xanh','Sơ mi xanh, quần xám','Thanh lịch',[LAM,HOC],'shirt-blue','trouser-charcoal','loafer-black',KHONG,'backpack-black','Sơ mi xanh nhạt · quần xám đậm · loafer đen',['Treo sẵn cả bộ tối hôm trước, sáng khỏi tìm.','Xắn tay lên dưới khuỷu khi trời nóng.']],
 ['nam-lam-blazer','Blazer navy, thun trắng','Thanh lịch',[LAM,HEN],'tee-white','trouser-charcoal','loafer-black','blazer-navy','backpack-black','Blazer navy · thun trắng · quần xám đậm',['Để sẵn blazer ở chỗ làm, có hẹn thì khoác vào.','Áo thun cổ tròn, ôm vừa vai là đủ.']],
 // Se lạnh, mặc ba lớp mỏng
 ['nam-lanh-hoodie','Hoodie xám, jean xanh','Sporty',[HOC,CHOI,DI],'tee-white','jean-blue','sneaker-grey','hoodie-grey','backpack-black','Hoodie xám · thun trắng · jean xanh',['Kéo khoá lên khi đi xe, mở ra khi vào phòng.','Giày xám nối với màu hoodie.']],
 ['nam-lanh-gile','Gile trắng ngà, sơ mi xanh','Preppy',[HOC,LAM,HEN],'shirt-blue','trouser-navy','loafer-brown','vest-ivory','canvas-cream','Gile trắng ngà · sơ mi xanh · quần navy',['Gile giữ ấm phần ngực mà tay vẫn thoáng.','Cho cổ sơ mi nằm gọn trong cổ gile.']],
 ['nam-lanh-gio','Khoác gió navy, quần túi hộp','Utility',[DI,CHOI],'tee-black','cargo-stone','sneaker-black','wind-navy','backpack-black','Khoác gió navy · thun đen · quần túi hộp',['Khoác gió gấp nhỏ được, nhét vừa balo.','Túi quần đừng nhét nặng, quần sẽ xệ.']],
 // Tiệc cuối năm, gọn mà sáng
 ['nam-tiec-blazer','Blazer navy, sơ mi trắng','Thanh lịch',[TIEC,HEN,LAM],'shirt-white','trouser-navy','loafer-black','blazer-navy',TAY,'Blazer navy · sơ mi trắng · quần navy',['Blazer và quần khác bộ thì chọn hai sắc navy hơi lệch nhau.','Đánh giày trước, ảnh chụp cả nhóm hay thấy chân.']],
 ['nam-tiec-gile','Gile đỏ, quần xám','Preppy',[TIEC,HEN],'shirt-white','trouser-charcoal','loafer-black','vest-burgundy',TAY,'Gile đỏ rượu · sơ mi trắng · quần xám đậm',['Màu đỏ nằm ở một món, phần còn lại để yên.','Phòng tiệc nóng thì cởi gile, vẫn còn một bộ gọn.']],
 // Tết, đỏ một món thôi
 ['nam-tet-aodai','Áo dài navy, giày đen','Nét Việt',[TIEC],'ao-dai-navy',LIEN,'loafer-black',KHONG,TAY,'Áo dài navy · quần trắng · loafer đen',['Quần trắng đã đi kèm nên không phải chọn thêm quần.','Đi xe máy thì gấp gọn hai tà trước khi ngồi lên yên.']],
 ['nam-tet-gile','Gile đỏ, sơ mi xanh','Preppy',[HEN,CHOI,HOC],'shirt-blue','trouser-khaki','loafer-brown','vest-burgundy',TAY,'Gile đỏ rượu · sơ mi xanh · quần be',['Đỏ trầm đi với xanh nhạt nên không bị chói.','Hợp buổi đi chúc Tết nhà bạn bè.']],
 // Du xuân, đi bộ cả ngày
 ['nam-xuan-polo','Polo trắng, quần be','Nhẹ nhàng',[CHOI,HEN,DI],'polo-white','trouser-khaki','sneaker-white',KHONG,'crossbody-black','Polo trắng · quần be · sneaker trắng',['Mang đôi giày đã quen chân, đừng mang giày mới.','Túi đeo chéo để hai tay rảnh.']],
 ['nam-xuan-khoac','Khoác olive, quần navy','Utility',[CHOI,DI,HOC],'tee-cream','trouser-navy','sneaker-grey','overshirt-olive','backpack-black','Khoác olive · thun trắng ngà · quần navy',['Sáng sớm se lạnh thì khoác, trưa buộc ngang balo.','Giày xám đi đường đất ít thấy bẩn.']],
 ['nam-xuan-xanh','Sơ mi xanh, quần trắng ngà','Nhẹ nhàng',[CHOI,HEN],'shirt-blue','trouser-cream','sneaker-white',KHONG,'canvas-cream','Sơ mi xanh nhạt · quần trắng ngà · sneaker trắng',['Cả bộ màu sáng nên ảnh ngoài trời rất tươi.','Mang theo khăn giấy ướt vì quần sáng dễ bám bụi.']],
 // Mưa phùn mặc gì cho khô
 ['nam-phun-gio','Khoác gió xanh, jean đen','Sporty',[HOC,CHOI,DI],'tee-white','jean-black','sneaker-black','wind-blue','backpack-black','Khoác gió xanh · thun trắng · jean đen',['Khoác gió cản được mưa lất phất, mưa to vẫn cần áo mưa.','Quần và giày tối màu thì vết nước không lộ.']],
 ['nam-phun-navy','Khoác gió navy, polo trắng','Thanh lịch',[HOC,DI,LAM],'polo-white','trouser-charcoal','sneaker-black','wind-navy','backpack-black','Khoác gió navy · polo trắng · quần xám đậm',['Tới chỗ làm cởi khoác ra là có bộ gọn.','Treo khoác ở chỗ thoáng, đừng nhét ướt vào balo.']],
 ['nam-phun-olive','Khoác olive, thun đen','Utility',[CHOI,HOC,DI],'tee-black','trouser-navy','sneaker-black','overshirt-olive','crossbody-black','Khoác olive · thun đen · quần navy',['Vải dày của khoác ngoài thấm chậm hơn áo thun.','Gấu quần vừa chạm giày, đừng để quét đất.']],
 // Nắng 35 độ vẫn gọn
 ['nam-nang-polo','Polo trắng, short be','Nhẹ nhàng',[CHOI,DI],'polo-white','short-khaki','sandal-brown',KHONG,'canvas-cream','Polo trắng · short be · sandal nâu',['Màu nhạt đỡ hút nắng hơn màu đậm.','Sandal có quai sau thì đi bộ lâu không tuột.']],
 ['nam-nang-den','Thun xanh nhạt, short đen','Sporty',[CHOI,DI],'tee-sky','short-black','sneaker-white',KHONG,'crossbody-black','Thun xanh nhạt · short đen · sneaker trắng',['Áo rộng hơn người một chút cho gió lùa qua.','Mang thêm một áo thun nếu đi cả ngày.']],
 // Hai ngày đi biển, một túi
 ['nam-bien-thun','Thun trắng, short be','Nhẹ nhàng',[CHOI,DI],'tee-white','short-khaki','sandal-brown',KHONG,'backpack-black','Thun trắng · short be · sandal nâu',['Bộ ngồi xe đi biển: thoáng và không cấn.','Áo thun này tối còn mặc ngủ được.']],
 ['nam-bien-so-mi','Sơ mi xanh, short be','Nhẹ nhàng',[CHOI,DI],'shirt-blue','short-khaki','sandal-brown',KHONG,'backpack-black','Sơ mi xanh nhạt · short be · sandal nâu',['Xắn tay lên, ra nắng thì thả xuống che tay.','Sơ mi mỏng phơi quạt một đêm là khô.']],
 ['nam-bien-toi','Sơ mi xanh, sandal nâu','Nhẹ nhàng',[HEN,CHOI],'shirt-blue','trouser-cream','sandal-brown',KHONG,TAY,'Sơ mi xanh nhạt · quần trắng ngà · sandal nâu',['Bộ đi ăn tối ven biển, vẫn đôi sandal ban ngày.','Quần dài cũng che muỗi buổi tối.']],
 // Mưa rào giữa chiều
 ['nam-rao-short','Thun đen, short be','Sporty',[CHOI,DI],'tee-black','short-khaki','slide-black',KHONG,'backpack-black','Thun đen · short be · dép đen',['Quần ngắn không quét gấu xuống vũng nước.','Nhét một áo thun khô trong túi ni lông.']],
 ['nam-rao-polo','Polo navy, short đen','Clean fit',[CHOI,HOC,DI],'polo-navy','short-black','sneaker-black',KHONG,'backpack-black','Polo navy · short đen · sneaker đen',['Cả bộ tối màu nên vết nước không lộ.','Mang thêm đôi tất khô, ướt giày mới thấy quý.']],
 ['nam-rao-gio','Khoác gió xanh, short đen','Sporty',[DI,CHOI],'tee-white','short-black','slide-black','wind-blue','backpack-black','Khoác gió xanh · thun trắng · short đen',['Mưa to thì mặc áo mưa bên ngoài khoác gió.','Đường trơn thì dép quai bản to giữ chân chắc hơn dép xỏ ngón.']]
];

const NU:Row[]=[
 // Một sơ mi trắng, bảy ngày
 ['nu-trang-tay','Sơ mi trắng, chân váy nâu','Thanh lịch',[LAM,HOC,HEN],'shirt-white','skirt-long-brown','heel-black',KHONG,'tote-black','Sơ mi trắng · chân váy dài nâu · giày gót đen',['Giày và túi cùng màu đen nên bộ rất gọn.','Mặc áo lót màu da để không lộ dưới vải trắng.']],
 ['nu-trang-jean','Sơ mi trắng, chân váy jean','Denim',[HOC,CHOI,HEN],'shirt-white','skirt-denim','sneaker-white',KHONG,'canvas-cream','Sơ mi trắng · chân váy jean · sneaker trắng',['Nhét nửa vạt trước cho thấy cạp váy.','Áo và giày cùng trắng, váy xanh nằm giữa.']],
 ['nu-trang-vay','Sơ mi trắng, chân váy xám','Preppy',[HOC,LAM,HEN],'shirt-white','skirt-charcoal','loafer-black',KHONG,'bag-black','Sơ mi trắng · chân váy xám · loafer đen',['Sơ vin gọn để thấy eo váy.','Thử ngồi xuống xem váy có bị kéo lên quá không.']],
 // Một chiếc jean, đi đủ nơi
 ['nu-jean-blazer','Blazer kem, jean xanh','Thanh lịch',[HEN,LAM,CHOI],'tee-white','jean-blue','heel-cream','blazer-cream','bag-black','Blazer kem · thun trắng · jean xanh',['Jean trơn, không rách, thì đi với blazer rất ổn.','Đi bộ nhiều thì đổi giày gót sang sneaker trắng.']],
 ['nu-jean-bo','Thun vàng bơ, jean xanh','Nhẹ nhàng',[HOC,CHOI,DI],'tee-butter','jean-blue','sneaker-white',KHONG,'canvas-cream','Thun vàng bơ · jean xanh · sneaker trắng',['Vàng nhạt làm chiếc jean cũ trông tươi hẳn.','Túi vải sáng màu giữ cả bộ nhẹ nhàng.']],
 ['nu-jean-hong','Sơ mi hồng, jean đen','Nhẹ nhàng',[HEN,HOC,CHOI],'shirt-pink','jean-black','loafer-black',KHONG,'bag-black','Sơ mi hồng · jean đen · loafer đen',['Đen ở dưới giữ cho màu hồng không bị ngọt quá.','Giày và túi cùng đen là đủ, khỏi thêm gì.']],
 // Đen trắng mà không chán
 ['nu-den-kem','Thun đen, chân váy kem','Preppy',[CHOI,HEN,HOC],'tee-black','skirt-cream','loafer-black',KHONG,'bag-black','Thun đen · chân váy kem · loafer đen',['Đen ở trên, sáng ở dưới, bộ nhẹ hẳn đi.','Lót thêm quần short mỏng nếu vải váy mỏng.']],
 ['nu-den-jean','Áo gân trắng, chân váy đen','Clean fit',[HOC,CHOI,DI],'rib-white','skirt-mini-black','sneaker-white',KHONG,'bag-black','Áo gân trắng · chân váy đen · sneaker trắng',['Áo và giày cùng trắng kẹp chiếc váy đen ở giữa.','Mặc thêm quần bảo hộ bên trong cho thoải mái.']],
 ['nu-den-vay','Váy đen, sneaker trắng','Clean fit',[CHOI,HEN,DI],'dress-black',LIEN,'sneaker-white',KHONG,'crossbody-black','Váy đen · sneaker trắng · túi đeo chéo',['Đôi sneaker làm chiếc váy đi tiệc thành đồ đi chơi.','Giữ giày thật trắng vì đó là chỗ sáng nhất.']],
 // Sáng thứ Hai, năm phút là xong
 ['nu-lam-kem','Sơ mi xanh, chân váy kem','Thanh lịch',[LAM,HEN],'shirt-blue','skirt-cream','heel-cream',KHONG,'tote-black','Sơ mi xanh · chân váy kem · giày gót kem',['Treo sẵn cả bộ tối hôm trước, sáng khỏi tìm.','Soi váy dưới nắng một lần trước khi mặc.']],
 ['nu-lam-blazer','Blazer kem, quần navy','Thanh lịch',[LAM,HEN],'tee-white','trouser-navy','loafer-black','blazer-cream','tote-black','Blazer kem · thun trắng · quần navy',['Để sẵn blazer ở chỗ làm, có hẹn thì khoác vào.','Áo thun bên trong phải phẳng và mới.']],
 ['nu-lam-polo','Polo trắng, chân váy xám','Preppy',[LAM,HOC],'polo-white','skirt-charcoal','loafer-black',KHONG,'tote-black','Polo trắng · chân váy xám · loafer đen',['Polo không cần ủi kỹ như sơ mi.','Sơ vin gọn thì trông chỉn chu hơn hẳn.']],
 // Se lạnh, mặc ba lớp mỏng
 ['nu-lanh-kem','Khoác kem, thun đen','Nhẹ nhàng',[CHOI,HEN,HOC],'tee-black','jean-blue','loafer-black','overshirt-cream','bag-black','Khoác kem · thun đen · jean xanh',['Khoác sáng, áo trong tối thì thấy rõ hai lớp.','Để mở vạt, xắn tay khoác lên một nấc.']],
 ['nu-lanh-hoodie','Hoodie xám, quần ống loe','Sporty',[HOC,CHOI,DI],'rib-white','flow-black','sneaker-white','hoodie-grey','backpack-black','Hoodie xám · áo gân trắng · quần ống loe đen',['Kéo khoá lên khi đi xe, mở ra khi vào phòng.','Tóc dài thì buộc lên cho mũ áo nằm gọn.']],
 ['nu-lanh-gile','Gile trắng ngà, sơ mi xanh','Preppy',[LAM,HOC,HEN],'shirt-blue','skirt-charcoal','boot-black','vest-ivory','tote-black','Gile trắng ngà · sơ mi xanh · chân váy xám',['Gile giữ ấm phần ngực mà tay vẫn thoáng.','Cho cổ sơ mi nằm gọn trong cổ gile.']],
 // Tiệc cuối năm, gọn mà sáng
 ['nu-tiec-hong','Váy hồng, blazer kem','Thanh lịch',[TIEC,HEN],'dress-rose',LIEN,'heel-cream','blazer-cream','bag-silver','Váy hồng · blazer kem · giày gót kem',['Khoác hờ blazer trên vai khi chụp ảnh.','Túi bạc là chỗ sáng duy nhất, khỏi đeo thêm nhiều trang sức.']],
 ['nu-tiec-den','Blazer kem, thun đen','Thanh lịch',[TIEC,HEN,LAM],'tee-black','trouser-charcoal','heel-black','blazer-cream','bag-silver','Blazer kem · thun đen · quần xám đậm',['Tan làm đi tiệc luôn: chỉ đổi giày và túi.','Màu kem gần mặt giúp ảnh trong phòng tối sáng hơn.']],
 // Tết, đỏ một món thôi
 ['nu-tet-aodai','Áo dài đỏ, giày kem','Nét Việt',[TIEC],'ao-dai-red',LIEN,'heel-cream',KHONG,TAY,'Áo dài đỏ · quần trắng · giày gót kem',['Đỏ đã nằm ở áo, giày và túi để màu nhạt.','Đi xe máy thì gấp gọn hai tà trước khi ngồi lên yên.']],
 ['nu-tet-tui','Sơ mi trắng, túi đỏ','Preppy',[HEN,LAM,CHOI],'shirt-white','skirt-cream','heel-cream',KHONG,'bag-burgundy','Sơ mi trắng · chân váy kem · túi đỏ trầm',['Chiếc túi là món đỏ duy nhất, vậy là đủ Tết.','Hợp buổi đi chúc Tết thầy cô, đồng nghiệp.']],
 ['nu-tet-xanh','Váy xanh, túi đỏ','Mềm mại',[CHOI,HEN],'dress-blue',LIEN,'heel-cream',KHONG,'bag-burgundy','Váy xanh nhạt · giày gót kem · túi đỏ trầm',['Đỏ trầm trên nền xanh nhạt nên không bị chói.','Mang theo khoác mỏng nếu đi về buổi tối.']],
 // Du xuân, đi bộ cả ngày
 ['nu-xuan-hong','Váy hồng, khoác denim','Mềm mại',[CHOI,HEN,DI],'dress-rose',LIEN,'sneaker-white','denim-indigo','canvas-cream','Váy hồng · khoác denim · sneaker trắng',['Mang đôi giày đã quen chân, đừng mang giày mới.','Trưa nóng thì buộc khoác ngang eo.']],
 ['nu-xuan-jean','Sơ mi hồng, jean xanh','Nhẹ nhàng',[CHOI,HOC,DI],'shirt-pink','jean-blue','sneaker-white',KHONG,'crossbody-black','Sơ mi hồng · jean xanh · sneaker trắng',['Túi đeo chéo để hai tay rảnh.','Màu hồng nhạt lên ảnh hoa đào rất hợp.']],
 ['nu-xuan-khoac','Cardigan kem, jean xanh','Nhẹ nhàng',[CHOI,DI,HOC],'tee-white','jean-blue','sneaker-white','cardigan-cream','canvas-cream','Cardigan kem · thun trắng · jean xanh',['Sáng sớm se lạnh thì khoác, trưa bỏ vào túi.','Cardigan ngắn ngang cạp nên ngồi xe không vướng.']],
 // Mưa phùn mặc gì cho khô
 ['nu-phun-gio','Khoác gió xanh, chân váy đen','Sporty',[HOC,CHOI,DI],'rib-white','skirt-mini-black','boot-tall','wind-blue','tote-black','Khoác gió xanh · áo gân trắng · chân váy đen',['Khoác gió cản được mưa lất phất, mưa to vẫn cần áo mưa.','Váy ngắn không ướt gấu, bốt cao che nước bắn. Nhớ mặc quần bảo hộ.']],
 ['nu-phun-hong','Khoác gió xanh, sơ mi hồng','Nhẹ nhàng',[HOC,DI,LAM],'shirt-pink','flow-black','boot-black','wind-blue','tote-black','Khoác gió xanh · sơ mi hồng · quần ống loe đen',['Tới chỗ làm cởi khoác ra là có bộ gọn.','Treo khoác ở chỗ thoáng, đừng nhét ướt vào túi.']],
 ['nu-phun-olive','Khoác olive, chân váy da','Utility',[CHOI,HOC,DI],'knit-navy','skirt-leather','boot-black','overshirt-olive','bag-black','Khoác olive · áo len navy · chân váy da',['Vải dày của khoác ngoài thấm chậm hơn áo thun.','Chân váy da gặp mưa lất phất chỉ cần lau khô.']],
 // Nắng 35 độ vẫn gọn
 ['nu-nang-bo','Thun vàng bơ, short xám','Nhẹ nhàng',[CHOI,DI],'tee-butter','short-grey','slide-cream',KHONG,'canvas-cream','Thun vàng bơ · short xám · sandal kem',['Màu nhạt đỡ hút nắng hơn màu đậm.','Áo rộng hơn người một chút cho gió lùa qua.']],
 ['nu-nang-xanh','Sơ mi xanh, short kem','Nhẹ nhàng',[CHOI,DI,HEN],'shirt-blue','short-cream','sneaker-white',KHONG,'canvas-cream','Sơ mi xanh · short kem · sneaker trắng',['Sơ mi tay dài mỏng che nắng tốt hơn áo thun.','Nhét nửa vạt trước cho thấy cạp cao.']],
 // Hai ngày đi biển, một túi
 ['nu-bien-thun','Thun đen, short kem','Clean fit',[CHOI,DI],'tee-black','short-cream','slide-cream',KHONG,'canvas-cream','Thun đen · short kem · sandal kem',['Bộ ngồi xe đi biển: thoáng và không cấn.','Áo thun này tối còn mặc ngủ được.']],
 ['nu-bien-vay','Váy hồng, sandal kem','Mềm mại',[CHOI,HEN],'dress-rose',LIEN,'slide-cream',KHONG,'canvas-cream','Váy hồng · sandal kem · túi vải',['Bộ đi ăn tối ven biển, vẫn đôi sandal ban ngày.','Váy liền chỉ tốn một chỗ trong túi.']],
 ['nu-bien-so-mi','Sơ mi xanh, sandal kem','Nhẹ nhàng',[CHOI,DI],'shirt-blue','short-cream','slide-cream',KHONG,'canvas-cream','Sơ mi xanh · short kem · sandal kem',['Xắn tay lên, ra nắng thì thả xuống che tay.','Sơ mi mỏng phơi quạt một đêm là khô.']],
 // Mưa rào giữa chiều
 ['nu-rao-short','Thun đen, short xám','Sporty',[CHOI,DI],'tee-black','short-grey','slide-cream',KHONG,'tote-black','Thun đen · short xám · sandal kem',['Quần ngắn không quét gấu xuống vũng nước.','Nhét một áo thun khô trong túi ni lông.']],
 ['nu-rao-gio','Khoác gió xanh, short kem','Sporty',[DI,CHOI],'baby-tee-white','short-cream','slide-cream','wind-blue','crossbody-black','Khoác gió xanh · baby tee · short kem',['Mưa to thì mặc áo mưa bên ngoài khoác gió.','Đường trơn thì dép quai bản to giữ chân chắc hơn dép xỏ ngón.']],
 ['nu-rao-polo','Polo trắng, chân váy đen','Clean fit',[HOC,CHOI,DI],'polo-white','skirt-mini-black','sneaker-black',KHONG,'crossbody-black','Polo trắng · chân váy đen · sneaker đen',['Váy và giày tối màu thì vết nước không lộ.','Váy ngắn không quét gấu xuống vũng nước, nhớ mặc quần bảo hộ.']]
];

const made=(who:ClothingWearer)=>([id,title,style,occasions,top,bottom,shoes,layer,bag,note,tips]:Row):ClothingLook=>({id,who,title,style,note,image:'',alt:'Minh hoạ '+note.replaceAll(' · ',', ').replace(/^./,letter=>letter.toLowerCase()),occasions,selection:{top,bottom,layer,shoes,bag},tips});
export const MORE_LOOKS:ClothingLook[]=[...NAM.map(made('nam')),...NU.map(made('nu'))];

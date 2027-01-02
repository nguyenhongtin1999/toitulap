// Người mẫu mặc thử: hình dựng của từng bộ, mỗi bộ ba góc nhìn. Tệp nằm ở public/clothing-assets/mac-thu/<mã bộ>-<góc>.webp.
// Số đi kèm là bề ngang của hình (điểm ảnh); mọi hình cao bằng nhau nên đổi góc hay đổi bộ thì người mẫu đứng yên một chỗ.
// Cơ thể mẫu là dữ liệu MakeHuman (CC0, xem public/licenses/clothing-figures.txt), quần áo và tóc dựng riêng cho app theo ảnh từng món.
export const WORN_HEIGHT=1060;
/** Ba góc nhìn, đúng thứ tự số trong tên tệp. */
export const WORN_ANGLES=['Phía trước','Nghiêng','Phía sau'] as const;
export const CLOTHING_WORN:Readonly<Record<string,number>>={
 'nam-ae-bac':356,'nam-ae-da':378,'nam-ae-ran-ri':384,'nam-ae-tui':352,'nam-bp-blazer':372,'nam-bp-denim':352,'nam-bp-jean':352,'nam-bp-trang':372,
 'nam-bt-ca-vat':372,'nam-bt-da':378,'nam-bt-dau':354,'nam-bt-mang-to':392,'nam-bt-trang':372,'nam-dy-cardigan':368,'nam-dy-da':378,'nam-dy-gile':382,
 'nam-dy-khoac':376,'nam-dy-len':378,'nam-dy-mang-to':392,'nam-dy-ni':382,'nam-dy-polo':352,'nam-dy-sat-nach':352,'nam-dy-short':360,'nam-dy-soc':372,
 'nam-dy-thun':354,'nam-iv-blazer':372,'nam-iv-ca-vat':372,'nam-iv-cardigan':368,'nam-iv-gile':372,'nam-iv-polo':352,'nam-ls-bomber':384,
 'nam-ls-da':380,'nam-ls-dau':356,'nam-ls-ni':352,'nam-nj-bong-chay':386,'nam-nj-dau':356,'nam-nj-jean':352,'nam-nj-trang':354,'nam-nv-do':364,
 'nam-nv-guoc':362,'nam-nv-moc':362,'nam-tet-aodai':364,'nu-ae-bac':470,'nu-ae-da':470,'nu-ae-no':436,'nu-ae-ran-ri':332,'nu-ae-tui':428,
 'nu-bp-blazer':436,'nu-bp-da':482,'nu-bp-hong-den':482,'nu-bp-jean':436,'nu-bp-vay':428,'nu-bt-ca-vat':492,'nu-bt-cardigan':492,'nu-bt-da':366,
 'nu-bt-dau':330,'nu-bt-mang-to':492,'nu-dy-baby':482,'nu-dy-blazer':482,'nu-dy-da':482,'nu-dy-gile':436,'nu-dy-hai-day':436,'nu-dy-hong':470,
 'nu-dy-jean':344,'nu-dy-kem':482,'nu-dy-len-hong':470,'nu-dy-long':482,'nu-dy-mang-to':482,'nu-dy-tweed':436,'nu-iv-ca-vat':482,'nu-iv-cardigan':470,
 'nu-iv-gile':492,'nu-iv-tweed':482,'nu-iv-yem':482,'nu-ls-bomber':482,'nu-ls-da-vay':428,'nu-ls-dau':482,'nu-ls-ni':330,'nu-ls-tui':330,
 'nu-nj-bong-chay':332,'nu-nj-dau':522,'nu-nj-ni':364,'nu-nj-trang':478,'nu-nj-vay-jean':470,'nu-nv-do':448,'nu-nv-hong':448,'nu-nv-reu':448,
 'nu-tet-aodai':316,
};
export type WornFigure={width:number;height:number;src:string[]};
/** Hình người mẫu của một bộ, hoặc null khi bộ đó chưa có. */
export const wornFigure=(id:string):WornFigure|null=>Object.hasOwn(CLOTHING_WORN,id)?{width:CLOTHING_WORN[id],height:WORN_HEIGHT,src:WORN_ANGLES.map((_,angle)=>'/clothing-assets/mac-thu/'+id+'-'+angle+'.webp')}:null;

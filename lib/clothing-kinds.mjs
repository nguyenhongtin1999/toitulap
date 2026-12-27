// Các loại đồ dùng để gọi tên một món tự chụp: tên gọi, nhóm, món mẫu cùng kiểu (để ghép bộ đúng luật), cỡ thật và những buổi hay mặc.

/** @typedef {{id:string,group:string,slot:'top'|'bottom'|'layer'|'shoes'|'bag',word:string,like:{nam:string,nu:string},width:number,height:number,for:string[],kind?:'dress'|'skirt',who?:'nam'|'nu'}} GarmentKind */

const SLOT={ao:'top',vay:'top',quan:'bottom',khoac:'layer',giay:'shoes',tui:'bag'};
const DAY=['Đi học','Đi làm','Đi chơi','Hẹn gặp','Dự tiệc','Di chuyển'],when=text=>[...text].map(index=>DAY[Number(index)]);
// [mã, nhóm, tên gọi, món mẫu cùng kiểu (nam/nữ khi khác nhau), bề ngang tối đa (cm), chiều cao (cm), buổi hay mặc: 0 học, 1 làm, 2 chơi, 3 hẹn, 4 tiệc, 5 đi đường, thêm]
/** @type {GarmentKind[]} */
export const GARMENT_KINDS=[
 ['tee','ao','Áo thun','tee-white',84,74,'025'],['long-tee','ao','Áo thun tay dài','',88,74,'025'],['polo','ao','Áo polo','polo-white',84,74,'0123'],['shirt','ao','Sơ mi','shirt-blue',88,79,'0134'],['short-shirt','ao','Sơ mi tay ngắn','shirt-white',84,77,'0123'],
 ['blouse','ao','Áo kiểu','',84,70,'0123',{who:'nu'}],['knit','ao','Áo len','knit-cream',88,72,'012'],['tank','ao','Áo ba lỗ','tank-white',58,72,'25',{who:'nam'}],['cami','ao','Áo hai dây','cami-white',50,66,'25',{who:'nu'}],['jersey','ao','Áo thể thao','jersey-blue',86,75,'25'],['ao-dai','ao','Áo dài','ao-dai-navy/ao-dai-red',84,148,'4',{kind:'dress'}],
 ['dress','vay','Váy liền','dress-rose',88,128,'1234',{who:'nu',kind:'dress'}],['skirt','vay','Chân váy','skirt-charcoal',72,68,'0123',{who:'nu',kind:'skirt',slot:'bottom'}],
 ['jeans','quan','Quần jean','jean-blue',62,105,'0235'],['trouser','quan','Quần tây','trouser-charcoal',60,105,'0134'],['chino','quan','Quần kaki','trouser-khaki',60,104,'0123'],['cargo','quan','Quần túi hộp','cargo-stone',62,103,'25'],['jogger','quan','Quần thun','jogger-grey',60,102,'25'],['short','quan','Quần short','short-khaki/short-cream',62,52,'25'],
 ['wind','khoac','Áo khoác gió','wind-navy/wind-blue',94,76,'025'],['hoodie','khoac','Hoodie','hoodie-grey',96,80,'025'],['overshirt','khoac','Sơ mi khoác','overshirt-navy',90,79,'023'],['denim','khoac','Áo khoác jean','',92,68,'023'],['blazer','khoac','Blazer','blazer-navy/blazer-cream',86,78,'134'],['cardigan','khoac','Cardigan','cardigan-grey/cardigan-cream',90,72,'012'],['vest','khoac','Gile','vest-ivory',54,64,'013'],['puffer','khoac','Áo phao','',96,78,'25'],
 ['sneaker','giay','Sneaker','sneaker-white',27,30,'025'],['runner','giay','Giày thể thao','sneaker-grey',27,30,'25'],['loafer','giay','Giày lười','loafer-black',24,29,'0134'],['oxford','giay','Giày tây','loafer-black',24,30,'134',{who:'nam'}],['heel','giay','Giày cao gót','heel-black',25,31,'134',{who:'nu'}],['flat','giay','Giày búp bê','flat-cream',23,27,'013',{who:'nu'}],['sandal','giay','Sandal','sandal-brown/slide-cream',25,29,'25'],['boot','giay','Bốt','boot-black',27,33,'023'],
 ['tote','tui','Túi tote','tote-black',38,48,'012'],['crossbody','tui','Túi đeo chéo','crossbody-black',33,39,'235'],['shoulder','tui','Túi đeo vai','bag-black',32,38,'234',{who:'nu'}],['backpack','tui','Balo','backpack-black',42,45,'015']
].map(([id,group,word,like,width,height,days,more={}])=>{const [nam,nu=nam]=like.split('/');return {id,group,slot:SLOT[group],word,like:{nam,nu},width,height,for:when(days),...more};});
export const GARMENT_GROUPS=[['ao','Áo'],['vay','Váy'],['quan','Quần'],['khoac','Khoác'],['giay','Giày'],['tui','Túi']].map(([id,title])=>({id,title}));

/** Loại đồ của bên đang xem; loại chỉ dành cho bên kia thì không bày. @param {'nam'|'nu'|null} who */
export const garmentKinds=who=>GARMENT_KINDS.filter(kind=>!kind.who||!who||kind.who===who);
/** Áo dài luôn đi kèm quần nên tính như một bộ liền, nhưng không gọi là váy. @param {{id?:string,like?:string,make?:string,kind?:string,name?:string}|null|undefined} piece */
export const isAoDai=piece=>!!piece&&(/^ao-dai/.test(piece.like||piece.id||'')||piece.make==='ao-dai'||piece.kind==='dress'&&/áo dài/i.test((piece.name||'').normalize('NFC')));
export const garmentKind=id=>GARMENT_KINDS.find(kind=>kind.id===id)||null;
/** Cỡ thật (cm bề ngang) của một món tự chụp: vừa chiều cao của loại đồ đó, và không bè quá bề ngang tối đa. */
export const kindWidth=(kind,ratio)=>Math.min(kind.width,kind.height/Math.max(.2,ratio));
/** Áo khoác cài khoá được vẽ mở vạt để thấy áo bên trong; hoodie chui đầu và gile thì giữ nguyên. */
export const opensUp=piece=>['wind','overshirt','denim','blazer','cardigan','puffer'].includes(piece?.make);

const near=(scores,name)=>scores[name]||0;
const soft=values=>{const top=Math.max(...values),weights=values.map(value=>Math.exp(value-top)),sum=weights.reduce((a,b)=>a+b,0);return weights.map(value=>value/sum);};
const chance=value=>1/(1+Math.exp(-value));
// Quần màu này thì hay là jean tới mức nào, đếm trên 370 ảnh quần thật. Bộ đoán nhìn dáng, còn màu mới là thứ tố ra vải jean.
const DENIM={'Xanh jean':.8,'Xanh nhạt':.72,'Navy':.56,'Xám':.42,'Xám đậm':.35,'Đen':.2};
const EARTH=['Be','Kem','Nâu','Xanh rêu'],LOUD=['Xanh dương','Xanh ngọc','Xanh lá','Vàng','Cam','Đỏ','Hồng','Hồng đậm','Tím'];
/** Bộ đoán chắc tới mức nào (0 tới 1) rằng ảnh là đúng một món. */
export const kindSure=(guess,labels)=>Math.max(...soft(guess.slice(0,labels.length)));
/**
 * Từ kết quả của bộ đoán ra danh sách loại đồ, loại chắc nhất đứng trước. Bộ đoán chỉ biết nhóm lớn, phần còn lại (tay dài hay ngắn,
 * jean hay vải thường, kiểu giày) do các cột phụ và màu của món quyết định. Người dùng luôn sửa lại được.
 * @param {number[]} guess 27 cột: 16 loại, tay dài, jean, 5 kiểu giày, 4 hướng xoay
 * @param {{labels:string[],who:'nam'|'nu',group?:string,colour?:string,ratio?:number,twoPart?:boolean}} hint `colour` là tên màu trong bảng màu chung, `twoPart` là dưới gấu còn thò ra phần khác màu
 */
export function rankKinds(guess,{labels,who,group='',colour='',ratio=1,twoPart=false}){
 const base=labels.length,part=soft(guess.slice(0,base)),score=Object.fromEntries(labels.map((label,index)=>[label,part[index]])),long=chance(guess[base]),shoe=soft(guess.slice(base+2,base+7)),shoes=near(score,'shoes');
 const usual=DENIM[colour]||.03,denim=chance(Math.log(usual/(1-usual))+(guess[base+1]+.6)*.5),earth=EARTH.includes(colour),loud=LOUD.includes(colour);
 // Đồ nam không có áo kiểu: phần đó thường là một chiếc áo khoác hay sơ mi chụp hơi lạ dáng.
 const stray=who==='nam'?near(score,'blouse'):0;
 const points={
  tee:near(score,'tee')+near(score,'longtee')*(1-long)*.5+stray*(1-long)*.3,'long-tee':near(score,'longtee')*long*.8+near(score,'tee')*long*.2,knit:near(score,'longtee')*long*.3,polo:near(score,'polo'),shirt:near(score,'shirt')*long+stray*long*.2,'short-shirt':near(score,'shirt')*(1-long)+stray*(1-long)*.2,
  blouse:near(score,'blouse')+near(score,'shirt')*.12,tank:near(score,'tank'),cami:near(score,'tank'),jersey:near(score,'tee')*.06,
  // Dáng liền thân của đồ nam chỉ có thể là áo dài. Của đồ nữ thì nhìn hai ống quần khác màu thò ra dưới tà.
  dress:near(score,'dress'),'ao-dai':near(score,'dress')*(who==='nam'?1:twoPart&&ratio>1.35?1.4:ratio>1.5&&long>.6?.6:.06),skirt:near(score,'skirt'),
  jeans:near(score,'pants')*denim,trouser:near(score,'pants')*(1-denim)*(earth?.4:.6),chino:near(score,'pants')*(1-denim)*(earth?.7:.25),jogger:near(score,'pants')*(1-denim)*.22,cargo:near(score,'pants')*(1-denim)*(colour==='Xanh rêu'?.5:.12),short:near(score,'shorts'),
  wind:near(score,'jacket')+stray*long*.35,puffer:near(score,'jacket')*.3,denim:near(score,'jacket')*(colour==='Xanh jean'?1.3:DENIM[colour]>.5?.4:.04),hoodie:near(score,'hoodie'),cardigan:near(score,'longtee')*.05+near(score,'jacket')*.04,blazer:near(score,'blazer')*(loud?.4:1),overshirt:near(score,'shirt')*long*.1+near(score,'jacket')*.1,vest:near(score,'tank')*.08+near(score,'jacket')*.05,
  sneaker:shoes*shoe[0]*.62,runner:shoes*shoe[0]*.3,sandal:shoes*shoe[1]*1.6,heel:shoes*shoe[2]*1.1,loafer:shoes*shoe[3]*.6,oxford:shoes*shoe[3]*.55,flat:shoes*shoe[3]*.55,boot:shoes*shoe[4],
  tote:near(score,'bag')*.6,crossbody:near(score,'bag')*.5,shoulder:near(score,'bag')*.5,backpack:near(score,'bag')*.4
 };
 // Mở từ đúng nhóm nào ở Điểm danh thì nghiêng về nhóm đó. Nhóm Áo là nhóm mở sẵn nên chỉ được cộng chút ít.
 const lean=group==='ao'?1.15:3;
 return garmentKinds(who).map(kind=>({kind,score:(points[kind.id]||0)*(group&&kind.group===group?lean:1)+(group&&kind.group===group?.012:0)+.0001})).sort((a,b)=>b.score-a.score).map(item=>item.kind);
}
/** Ảnh đang nằm ngang hay ngược thì cần xoay mấy góc vuông (theo chiều kim đồng hồ); chưa chắc thì giữ nguyên. */
export function turnNeeded(guess,labels){
 const base=labels.length,part=soft(guess.slice(0,base)),flat=labels.reduce((sum,label,index)=>sum+(['shoes','hat','bag'].includes(label)?part[index]:0),0),turn=soft(guess.slice(base+7,base+11)),best=turn.indexOf(Math.max(...turn));
 return flat<.35&&turn[best]>.86?best:0;
}

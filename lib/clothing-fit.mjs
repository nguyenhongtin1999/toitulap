// Cách bày quần áo của trang Mặc gì: mỗi món mẫu có ảnh thật đã tách nền, món người dùng tự thêm thì lấy đúng dáng rồi tô màu họ chọn
// (hoặc dùng ảnh họ chụp). Mọi vị trí tính theo cm trên một người đứng thẳng nên bộ nào ghép lại cũng cân. Không phải thử đồ trên cơ thể.
import {effectiveClothing,foldClothing} from './clothing-os.mjs';
import {garmentKind,isAoDai,kindWidth,opensUp} from './clothing-kinds.mjs';

// [rộng, cao của ảnh, bề ngang món đồ tính theo cm, gấu thân áo nằm ở phần nào của chiều cao]
const CUT={
 'tee-cream':[800,730,80], 'shirt-blue':[751,787,76], 'tee-white':[575,573,75], 'jersey-blue':[800,696,86], 'shirt-white':[644,643,78],
 'dress-blue':[610,960,84], 'dress-black':[560,960,75], 'trouser-charcoal':[459,960,51], 'trouser-navy':[467,960,51.5], 'trouser-cream':[537,960,58],
 'skirt-charcoal':[800,857,66], 'cargo-stone':[536,937,59], 'denim-indigo':[800,727,90], 'vest-ivory':[450,549,52], 'overshirt-olive':[714,634,88],
 'sneaker-white':[367,450,24], 'sneaker-black':[343,418,24], 'sneaker-silver':[343,394,25], 'sneaker-grey':[308,333,26], 'loafer-black':[243,343,20.5],
 'heel-black':[321,452,22], 'crossbody-black':[355,435,32], 'tote-black':[410,576,34], 'canvas-cream':[542,583,40], 'bag-burgundy':[337,400,29],
 'bag-silver':[304,376,27], 'backpack-black':[502,512,41],
 // Bản màu khác của đúng những món trên
 'tee-black':[575,573,75], 'tee-sky':[575,573,75], 'tee-butter':[800,730,80], 'shirt-black':[679,680,77.9], 'shirt-pink':[644,643,78], 'dress-rose':[610,960,84],
 'trouser-khaki':[537,960,58], 'skirt-cream':[560,600,66], 'overshirt-navy':[714,634,88], 'overshirt-cream':[714,634,88], 'vest-burgundy':[450,549,52],
 'loafer-brown':[243,343,20.5], 'heel-cream':[321,452,22], 'bag-black':[337,400,29],
 // Món quen thuộc dựng từ ảnh chụp thật (nguồn ảnh: public/licenses/clothing-photos.txt)
 'polo-navy':[640,720,66], 'polo-white':[640,720,66], 'jean-blue':[477,960,50], 'jean-black':[477,960,50], 'short-khaki':[560,515,55], 'short-black':[560,515,55], 'short-cream':[620,415,54], 'short-grey':[620,415,54],
 'ao-dai-red':[487,960,74], 'ao-dai-navy':[523,960,82],
 'shirt-stripe':[751,786,76], 'polo-stripe':[634,714,66], 'tee-print-black':[574,573,75], 'jersey-red':[800,696,86], 'jersey-green':[800,696,86], 'baby-tee-white':[478,407,62], 'dress-floral':[610,960,84], 'dress-dot':[560,960,75], 'ao-dai-pink':[487,960,74], 'ao-dai-moss':[487,960,74], 'ao-dai-maroon':[523,960,82],
 'jean-wide-blue':[647,960,68], 'jean-wide-grey':[647,960,68], 'jort-blue':[642,550,67], 'skirt-plaid':[560,396,66], 'skirt-long-brown':[560,692,75], 'skirt-long-silver':[560,692,75], 'flannel-red':[714,633,88], 'sneaker-brown':[367,449,24], 'mary-jane-black':[321,451,22], 'guoc-moc':[420,384,24], 'bag-straw':[520,504,34],
 'blazer-navy':[700,627,85], 'blazer-cream':[680,557,86], 'hoodie-grey':[706,700,80], 'hoodie-black':[706,700,80], 'wind-navy':[598,700,68], 'wind-blue':[598,700,68], 'sandal-brown':[451,460,26.5], 'slide-black':[410,440,25.5], 'slide-cream':[427,430,25],
 // Đợt Douyin và idol K-pop. Số thứ tư: gấu thân áo nằm ở đâu trên ảnh, dành cho áo có tay dài hơn thân.
 'shirt-long-white':[751,786,76], 'tee-print-white':[574,573,75], 'polo-brown':[634,713,66], 'tank-white':[472,700,48.5], 'tank-black':[472,700,48.5], 'cami-black':[430,446,46], 'cami-white':[430,446,46],
 'rib-black':[440,620,51,.74], 'rib-white':[440,620,51,.74], 'sweat-grey':[660,512,88], 'knit-cream':[660,657,70], 'knit-navy':[660,657,70], 'knit-pink':[520,691,56,.9], 'turtle-black':[680,602,78],
 'dress-pinafore':[600,739,74], 'dress-bow':[520,690,74], 'wide-black':[560,839,66], 'wide-grey':[560,839,66], 'wide-beige':[560,839,66], 'flow-black':[620,708,82], 'jogger-grey':[500,696,68],
 'cargo-black':[529,933,58.5], 'cargo-camo':[529,933,58.5], 'skirt-leather':[520,495,52], 'skirt-denim':[520,470,52], 'skirt-mini-black':[560,396,66], 'skirt-mini-white':[558,395,66],
 'skirt-tartan':[560,396,66], 'biker-black':[640,553,74], 'leather-black':[760,642,86], 'cardigan-cream':[640,593,70], 'cardigan-pink':[640,593,70], 'cardigan-grey':[680,573,84],
 'cardigan-brown':[724,573,89.5], 'tweed-cream':[600,601,64], 'fur-brown':[460,553,58], 'trench-beige':[700,690,98], 'varsity-navy':[720,695,74], 'bomber-black':[760,582,90], 'bomber-olive':[760,582,90],
 'vest-puffer-black':[500,701,50], 'vest-black':[449,547,52], 'blazer-check':[700,630,84], 'blazer-black':[695,609,84.5], 'boot-black':[270,445,21], 'boot-lace':[270,436,21], 'boot-tall':[250,503,21],
 'flat-cream':[300,451,20],
 // Món hai bên cùng có nhưng dáng khác nhau: mã món thêm đuôi của bên mặc. Dữ liệu vẫn chỉ ghi mã món, đổi bên là đổi hình.
 'jean-blue-nam':[434,960,45.7], 'jean-black-nam':[434,960,45.7], 'jean-wide-blue-nam':[566,960,59.5], 'jean-wide-grey-nam':[566,960,59.5], 'jort-blue-nam':[619,560,66.3], 'wide-black-nam':[549,960,57.8], 'wide-grey-nam':[549,960,57.8], 'wide-beige-nam':[549,960,57.8], 'trouser-charcoal-nam':[453,960,49.1], 'trouser-navy-nam':[453,960,49.1], 'shirt-white-nam':[679,680,77.9], 'turtle-black-nam':[713,680,77.6], 'cardigan-grey-nam':[724,573,89.5], 'trench-beige-nam':[735,690,102.9], 'blazer-check-nam':[700,630,84], 'polo-white-nu':[658,640,62.7], 'polo-stripe-nu':[658,640,62.7], 'boot-lace-nu':[514,360,32.1], 'guoc-moc-nam':[415,450,26], 'blazer-black-nam':[700,629,84.5], 'canvas-cream-nam':[430,595,35]
};
// Bản mở vạt nào có khung ảnh khác bản cài kín thì ghi cỡ riêng.
const CUT_OPEN={'blazer-navy':[700,620,85], 'blazer-cream':[680,552,86], 'hoodie-grey':[769,700,87], 'hoodie-black':[769,700,87], 'wind-navy':[708,690,80.5], 'wind-blue':[708,690,80.5],
 'biker-black':[640,553,74], 'leather-black':[857,642,97], 'cardigan-cream':[714,593,78.1], 'cardigan-pink':[714,593,78.1], 'cardigan-grey':[680,571,84], 'cardigan-brown':[724,571,89.4],
 'tweed-cream':[660,600,70.4], 'fur-brown':[460,553,58], 'trench-beige':[772,690,108.1], 'varsity-navy':[780,695,80.2], 'bomber-black':[862,582,102.1], 'bomber-olive':[862,582,102.1],
 'vest-puffer-black':[559,701,55.9], 'vest-black':[449,545,52], 'blazer-check':[700,630,84], 'blazer-black':[696,604,84.6],
 'cardigan-grey-nam':[724,571,89.4], 'trench-beige-nam':[806,690,112.8], 'blazer-check-nam':[700,630,84], 'blazer-black-nam':[700,622,84.6]};
// Cùng một dáng đồ nhưng màu khác: phôi trắng của đúng dáng đó, tô bằng màu người dùng chọn ở Điểm danh.
// [tên phôi, rộng, cao, bề ngang món đồ theo cm, tên gọi khi đổi màu, các món mẫu cùng dáng, cỡ bản mở nếu khác, gấu thân áo nếu tay dài hơn thân]; phôi có “+” là có thêm bản mở vạt.
const FAMILIES=[
 ['top',560,558,76,'Áo thun',['tee-white','tee-black','tee-sky','tee-cream','tee-butter','tee-print-black','tee-print-white']],['shirt',534,560,76,'Sơ mi',['shirt-blue','shirt-stripe','shirt-long-white']],['short',644,643,78,'Sơ mi tay ngắn',['shirt-white','shirt-black','shirt-pink']],['jersey',560,487,86,'Áo đấu',['jersey-blue','jersey-red','jersey-green']],['polo',498,560,66,'Áo polo',['polo-navy','polo-white','polo-stripe','polo-brown']],['baby-tee',478,407,62,'Baby tee',['baby-tee-white']],
 ['dress',458,720,84,'Váy liền',['dress-blue','dress-rose','dress-floral']],['dress2',385,660,75,'Váy liền sát nách',['dress-black','dress-dot']],['ao-dai',365,720,74,'Áo dài',['ao-dai-red','ao-dai-pink','ao-dai-moss']],['ao-dai-nam',392,720,82,'Áo dài',['ao-dai-navy','ao-dai-maroon']],
 ['trouser',306,640,51,'Quần suông',['trouser-charcoal','trouser-navy']],['bottom',403,720,58,'Quần suông',['trouser-cream','trouser-khaki']],['cargo',355,620,59,'Quần túi hộp',['cargo-stone','cargo-black','cargo-camo']],['jean',318,640,50,'Quần jean',['jean-blue','jean-black']],['jean-wide',431,640,68,'Quần jean ống rộng',['jean-wide-blue','jean-wide-grey']],['shorts-jean',514,440,67,'Quần jort',['jort-blue']],['shorts',520,478,55,'Quần short',['short-khaki','short-black']],['shorts2',520,348,54,'Quần short',['short-cream','short-grey']],['skirt',560,600,66,'Chân váy xếp ly',['skirt-charcoal','skirt-cream']],['skirt-mini',560,396,66,'Chân váy ngắn',['skirt-plaid','skirt-mini-black','skirt-mini-white','skirt-tartan']],['skirt-long',453,560,75,'Chân váy dài',['skirt-long-brown','skirt-long-silver']],
 ['denim+',520,473,90,'Sơ mi khoác tay ngắn',['denim-indigo']],['vest+',450,549,52,'Gile len',['vest-ivory','vest-burgundy','vest-black']],['overshirt+',560,497,88,'Sơ mi khoác',['overshirt-olive','overshirt-navy','overshirt-cream','flannel-red']],['blazer+',560,489,85,'Blazer',['blazer-navy','blazer-check','blazer-black'],[560,484,85]],['blazer2+',560,459,86,'Blazer',['blazer-cream'],[560,455,86]],['hoodie+',560,556,80,'Hoodie khoá kéo',['hoodie-grey','hoodie-black'],[560,510,87]],['wind+',479,560,68,'Áo khoác gió',['wind-navy','wind-blue'],[552,537,80.5]],
 ['shoes',367,450,24,'Sneaker',['sneaker-white','sneaker-black','sneaker-brown']],['runner',343,394,25,'Giày chạy',['sneaker-silver','sneaker-grey']],['loafer',243,343,20.5,'Loafer',['loafer-black','loafer-brown']],['heel',321,452,22,'Giày gót thấp',['heel-black','heel-cream']],['mary-jane',321,451,22,'Mary Jane',['mary-jane-black']],['guoc',420,384,24,'Guốc',['guoc-moc']],['sandal',412,420,26.5,'Sandal',['sandal-brown']],['slide',391,420,25.5,'Dép quai chéo',['slide-black']],['strap',417,420,25,'Sandal quai ngang',['slide-cream']],
 ['crossbody',355,435,32,'Túi đeo chéo',['crossbody-black']],['tote',342,480,34,'Tote',['tote-black']],['bag',542,583,40,'Túi canvas',['canvas-cream']],['shoulder',337,400,29,'Túi đeo vai',['bag-burgundy','bag-silver','bag-black']],['straw',520,504,34,'Túi cói',['bag-straw']],['backpack',502,512,41,'Balo',['backpack-black']],
 ['tank',378,560,48.6,'Áo sát nách',['tank-white','tank-black']],['cami',424,440,46,'Áo hai dây',['cami-black','cami-white']],['rib',397,560,51,'Áo gân tay dài',['rib-black','rib-white'],undefined,.74],['sweat',606,470,88,'Áo nỉ',['sweat-grey']],['knit',563,560,70,'Áo len',['knit-cream','knit-navy']],['fuzzy',421,560,56,'Áo len lông',['knit-pink'],undefined,.9],['turtle',610,540,78,'Áo len cổ lọ',['turtle-black']],['pinafore',536,660,74,'Váy yếm',['dress-pinafore']],['bow',482,640,74,'Váy tay bồng',['dress-bow']],
 ['wide',427,640,66,'Quần xếp ly ống rộng',['wide-black','wide-grey','wide-beige']],['flow',525,600,82,'Quần ống loe',['flow-black']],['jogger',431,600,68,'Quần nỉ',['jogger-grey']],['skirt-a',483,460,52,'Chân váy ngắn chữ A',['skirt-leather']],['skirt-jean',498,450,52,'Chân váy jean',['skirt-denim']],
 ['biker+',579,500,74,'Áo da biker',['biker-black'],[579,500,74]],['leather+',639,540,86,'Áo khoác da',['leather-black'],[721,540,97]],['crop+',583,540,70,'Cardigan ngắn',['cardigan-cream','cardigan-pink'],[650,540,78]],['cardigan+',641,540,84,'Cardigan',['cardigan-grey','cardigan-brown'],[641,538,84]],['tweed+',539,540,64,'Áo khoác tweed',['tweed-cream'],[593,539,70.4]],['fur+',366,440,58,'Áo khoác lông',['fur-brown'],[366,440,58]],['trench+',629,620,98,'Áo măng tô',['trench-beige'],[694,620,108.1]],['bomber+',679,520,90,'Áo bomber',['bomber-black','bomber-olive'],[770,520,102.1]],['varsity+',559,540,74,'Áo khoác bóng chày',['varsity-navy'],[606,540,80.2]],['puffer+',399,560,50,'Gile phao',['vest-puffer-black'],[447,560,56]],
 ['boot',261,430,21,'Bốt cổ ngắn',['boot-black']],['boot-lace',266,430,21,'Bốt buộc dây',['boot-lace']],['boot-tall',234,470,21,'Bốt cao cổ',['boot-tall']],['flat',293,440,20,'Giày búp bê',['flat-cream']]
].map(([name,width,height,cm,word,ids,opened,hem])=>({name:name.replace('+',''),open:name.endsWith('+'),width,height,cm,word,ids,opened,hem}));
// Phôi của dáng chỉ một bên mặc, khi bên kia mặc dáng khác: [rộng, cao, bề ngang cm, cỡ bản mở nếu khác].
const SIDE_FAMILY={nam:{jean:[289,640,45.6],'jean-wide':[378,640,59.7],'shorts-jean':[487,440,66.4],wide:[366,640,57.8],trouser:[302,640,49.1],short:[679,680,77.9],turtle:[566,540,77.6],cardigan:[687,540,90.1,[687,538,90]],trench:[660,620,102.8,[725,620,113]],guoc:[387,420,25.9],blazer:[560,502,85,[560,496,85]],bag:[360,499,35]},nu:{polo:[555,540,62.7],'boot-lace':[471,330,32.1]}};
/** Dáng nam hay dáng nữ của món đang bày. Khoá là Symbol nên hình đổi theo bên mà dữ liệu được lưu không có thêm gì. */
export const WORN=Symbol('wearer');
const TAGGED=new WeakMap();
/** Cùng một món nhưng mang dáng của bên đang xem. Gọi lại với cùng món thì nhận đúng đối tượng cũ, để trang không phải vẽ lại. */
export function wornPiece(piece,who){
 if(!piece||!who||piece[WORN]===who)return piece;
 let row=TAGGED.get(piece);if(!row)TAGGED.set(piece,row={});
 return row[who]||(row[who]={...piece,[WORN]:who});
}
/** Cả danh mục mang dáng của một bên. */
export const wornCatalog=(catalog,who)=>who?catalog.map(piece=>wornPiece(piece,who)):catalog;
/** Danh sách món này đang mang dáng của bên nào. @returns {'nam'|'nu'|null} */
export const wornSide=pieces=>pieces[0]?.[WORN]||null;
/** Nhóm dáng của một món mẫu, hoặc của món tự thêm đã ghi “giống” món mẫu nào. */
export const garmentFamily=piece=>FAMILIES.find(family=>family.ids.includes(piece?.like||piece?.id))||null;
// Món tự thêm từ trước chỉ có tên và màu: đọc tên để chọn đúng dáng (sơ mi, giày lười, balo…), không đoán ra thì dùng dáng chung của nhóm.
const BY_NAME=[['top',/baby ?tee|croptop/,'baby-tee'],['top',/hai day/,'cami'],['top',/ba lo|sat nach/,'tank'],['top',/co lo/,'turtle'],['top',/\blen\b|sweater/,'knit'],['top',/\bni\b|hoodie/,'sweat'],['bottom',/jort/,'shorts-jean'],['bottom',/(ong rong|baggy).*(jean|bo\b)|(jean|quan bo\b).*(ong rong|baggy)/,'jean-wide'],['shoes',/mary ?jane/,'mary-jane'],['shoes',/guoc/,'guoc'],['bag',/\bcoi\b/,'straw'],['top',/polo/,'polo'],['top',/so mi.*(tay ngan|coc tay)/,'short'],['top',/so mi|blouse/,'shirt'],['top',/jersey|ao dau|the thao/,'jersey'],['bottom',/cargo|tui hop/,'cargo'],['bottom',/short|quan (dui|lung|ngo)/,'shorts'],['bottom',/jean|denim|quan bo\b/,'jean'],['bottom',/ong loe/,'flow'],['bottom',/ong (rong|suong)|xep ly/,'wide'],['bottom',/jogger|quan (ni|thun)\b/,'jogger'],['bottom',/quan (tay|au)|cong so/,'trouser'],['layer',/gile phao/,'puffer'],['layer',/gile|gi le/,'vest'],['layer',/cardigan/,'cardigan'],['layer',/bong chay|varsity/,'varsity'],['layer',/bomber/,'bomber'],['layer',/biker/,'biker'],['layer',/ao (khoac )?da\b/,'leather'],['layer',/mang to|trench/,'trench'],['layer',/tweed/,'tweed'],['layer',/blazer|\bvest\b/,'blazer'],['layer',/hoodie|ao ni\b/,'hoodie'],['layer',/khoac gio|ao gio\b/,'wind'],['layer',/denim|jean/,'denim'],['shoes',/sandal/,'sandal'],['shoes',/^dep\b|dep (le|lao|quai)/,'slide'],['shoes',/loafer|giay (luoi|tay)|oxford|derby/,'loafer'],['shoes',/\bboo?t\b.*\bcao\b/,'boot-tall'],['shoes',/\bboo?t\b/,'boot'],['shoes',/bup be/,'flat'],['shoes',/got/,'heel'],['shoes',/chay|the thao/,'runner'],['bag',/ba ?lo/,'backpack'],['bag',/deo cheo/,'crossbody'],['bag',/tote/,'tote'],['bag',/deo vai|kep nach/,'shoulder']];
const namedFamily=piece=>{if(isAoDai(piece)&&piece.id.startsWith('own-'))return FAMILIES.find(family=>family.name==='ao-dai');if(piece.kind||!piece.id.startsWith('own-'))return null;const name=foldClothing(piece.name),row=BY_NAME.find(([slot,test])=>slot===piece.slot&&test.test(name));return row?FAMILIES.find(family=>family.name===row[2]):null;};
const blankOf=(family,open,who='')=>FOLDER+(family.name==='short'?'shirt-white'+(who&&'-'+who):family.name==='overshirt'&&open?'shape-layer':'shape-'+family.name+(who&&'-'+who)+(family.open&&open?'-open':''))+'.webp';
// Áo đổi màu nhưng phần đi kèm thì không (quần của áo dài, tay và cổ trắng của váy yếm, tay và bo của áo bóng chày): phần đó là một ảnh riêng đặt lên trên.
const OVER=['ao-dai','ao-dai-nam','pinafore','varsity'];
const SHAPE={top:[560,558,76], dress:[458,720,84], bottom:[403,720,58], skirt:[560,600,66], layer:[560,497,88], shoes:[367,450,24], bag:[542,583,40]};
const PHOTO={top:[1,1,60],dress:[1,1.5,66],bottom:[1,1.72,56],skirt:[1,1.1,60],layer:[1,1,46],shoes:[1,1,30],bag:[1,1,34]};
const OPEN=['blazer-navy','blazer-cream','denim-indigo','overshirt-olive','overshirt-navy','overshirt-cream','flannel-red','vest-ivory','vest-burgundy','hoodie-grey','hoodie-black','wind-navy','wind-blue',
 'biker-black','leather-black','cardigan-cream','cardigan-pink','cardigan-grey','cardigan-brown','tweed-cream','fur-brown','trench-beige','varsity-navy','bomber-black','bomber-olive','vest-puffer-black','vest-black','blazer-check','blazer-black'];
// Áo khoác ngắn: gấu thân áo nằm ở phần nào của ảnh. Áo trong khi ấy sơ vin vào cạp, không để thò một mảng vải dưới gấu áo khoác.
const CROPPED={crop:.72,biker:.87,tweed:.94,fur:.78};
// Các dáng chân váy trên gối.
const MINI=['skirt-mini','skirt-a','skirt-jean'];
/** Gile không tay: áo bên trong phải thấy cả tay lẫn cổ. */
export const isVest=piece=>/^vest-/.test(piece?.like||piece?.id||'');
const FOLDER='/clothing-assets/cut/';

/** Người mặc mẫu cho bốn bộ có ảnh, kèm chỗ chạm (tính theo phần của ảnh) cho từng món. */
export const CLOTHING_WEAR={
 clean:{src:FOLDER+'wear-clean.webp',width:399,height:1240,spots:{top:[.6,.32],bottom:[.62,.66],shoes:[.6,.955],bag:[.27,.415]}},
 denim:{src:FOLDER+'wear-denim.webp',width:430,height:1240,spots:{layer:[.8,.25],top:[.52,.37],bottom:[.64,.67],shoes:[.52,.958],bag:[.14,.455]}},
 office:{src:FOLDER+'wear-office.webp',width:359,height:1240,spots:{top:[.62,.27],bottom:[.62,.6],shoes:[.3,.965],bag:[.17,.395]}},
 soft:{src:FOLDER+'wear-soft.webp',width:408,height:1240,spots:{top:[.52,.5],shoes:[.5,.958],bag:[.86,.42]}}
};

const LOOK_TONES={clean:'sky',denim:'sun',sporty:'lime',utility:'mint','nam-office':'peach','nam-preppy':'sky','nam-date':'rose','nam-basic':'lilac','nam-evening':'pink','nam-party':'lime',
 office:'pink',soft:'rose',preppy:'peach',evening:'lilac','nu-denim':'sun','nu-sporty':'mint','nu-pink':'lime','nu-clean':'sky','nu-rose':'mint','nu-utility':'peach'};
// Bộ của một gu dùng chung màu nền với trang của gu đó; mã bộ có hai chữ viết tắt của gu ở giữa.
const GU_TONES={dy:'rose',ae:'lilac',nj:'sky',ls:'sun',iv:'mint',bp:'pink',bt:'lime',cf:'sky',ac:'lilac',y2:'pink',bd:'lime',pp:'mint',dp:'sun',cq:'rose',cs:'peach',nv:'lilac'};
/** Mỗi bộ mẫu một màu nền cố định, để mở lại lần sau vẫn nhận ra. */
export const clothingLookTone=id=>LOOK_TONES[id]||(id.startsWith('nam-dy-')?'sky':'')||GU_TONES[/^(?:nam|nu)-([a-z0-9]{2})-/.exec(id)?.[1]]||'sky';

/** Tên dáng của một món: món mẫu, món “giống” món mẫu nào, hoặc đọc từ tên của món tự thêm. */
export const garmentShape=piece=>(garmentFamily(piece)||namedFamily(piece))?.name||'';
const cutName=garmentShape;
const shapeOf=piece=>piece.kind==='dress'?'dress':piece.kind==='skirt'||/^skirt/.test(piece.like||piece.id)?'skirt':piece.slot;

/**
 * @param {import('../content/clothing-catalog').ClothingPiece} piece
 * @returns {{kind:'cut'|'shape'|'photo',src:string,ratio:number,cm:number,tint?:string,over?:string,photo?:string,hem?:number}|null} `photo` là mã ảnh người dùng tự chụp; `src` khi đó là dáng tô màu để thay trong lúc chưa có ảnh; `over` là phần giữ nguyên màu; `hem` là chỗ gấu thân áo khi tay áo dài hơn thân
 */
export function garmentCut(piece,open=false){
 if(!piece||piece.kind==='none')return null;
 const shape=shapeOf(piece);
 if(piece.photo){const still={...piece};delete still.photo;const base=garmentCut(still,open),make=garmentKind(piece.make),ratio=piece.ratio||base.ratio;return {...base,photo:piece.photo,ratio,cm:make?kindWidth(make,ratio):base.cm*base.ratio/ratio};}
 if(piece.image){const [w,h,cm]=PHOTO[shape];return {kind:'photo',src:piece.image,ratio:h/w,cm};}
 const who=piece[WORN]||'',key=who&&CUT[piece.id+'-'+who]?piece.id+'-'+who:piece.id,known=CUT[key];
 if(known){const wide=open&&OPEN.includes(piece.id),size=wide&&CUT_OPEN[key]||known;return {kind:'cut',src:FOLDER+key+(wide?'-open':'')+'.webp',ratio:size[1]/size[0],cm:size[2],...(known[3]?{hem:known[3]}:{})};}
 const family=piece.like?garmentFamily(piece):namedFamily(piece);if(family){const own=SIDE_FAMILY[who]?.[family.name],[w,h,cm]=own?open&&own[3]||own:open&&family.opened||[family.width,family.height,family.cm];return {kind:'shape',src:blankOf(family,open,own?who:''),ratio:h/w,cm,tint:piece.hex,...(family.hem?{hem:family.hem}:{}),...(OVER.includes(family.name)?{over:FOLDER+'shape-'+family.name+'-quan'+(family.open&&open?'-open':'')+'.webp'}:{})};}
 const mine=SIDE_FAMILY[who]?.[shape],[w,h,cm]=mine||SHAPE[shape];return {kind:'shape',src:FOLDER+'shape-'+shape+(mine?'-'+who:'')+'.webp',ratio:h/w,cm,tint:piece.hex};
}

/**
 * Xếp một bộ như đang mặc: áo trên, phần dưới chui dưới gấu áo, giày dưới ống quần, túi ở bên hông.
 * @param {import('../content/clothing-catalog').ClothingPiece[]} pieces
 */
export function fitLayout(pieces,{bag=true}={}){
 const at=slot=>pieces.find(piece=>piece.slot===slot&&piece.kind!=='none'),top=at('top'),dress=top?.kind==='dress',bottom=dress?undefined:at('bottom'),layer=at('layer'),shoes=at('shoes'),carry=bag?at('bag'):undefined;
 const X=46,items=[],put=(piece,cx,y,z,extra={})=>{const cut=garmentCut(piece,extra.open);if(!cut)return 0;const w=cut.cm*(extra.scale||1),h=w*cut.ratio;items.push({piece,cut,x:cx-w/2,y,w,h,z,clip:!!extra.clip});return y+h*(cut.hem||1);};
 const vest=isVest(layer),photoLayer=!!layer?.image,hood=top&&layer&&!photoLayer&&cutName(layer)==='hoodie'?6.5:0;
 // Hoodie tự chụp: mũ dựng cao, vai áo thấp hơn, nên áo bên trong nằm gọn sau thân áo thay vì lộ hai góc bên mũ.
 const shut=!!layer?.photo&&!vest&&!opensUp(layer);
 const crop=layer&&top&&bottom&&!dress&&!photoLayer&&!top.image&&!layer.photo?CROPPED[cutName(layer)]||0:0,outer=crop?garmentCut(layer,true):null,waist=outer?outer.cm*outer.ratio*crop-1:Infinity;
 let end=0;
 // Mũ trùm nhô lên trên cổ áo, nên cả phần còn lại của bộ hạ xuống đúng bằng chiếc mũ.
 if(top)end=layer&&!vest&&!photoLayer&&!dress&&!top.image?put(top,X,shut?24:3.5+hood,crop?1:3,{clip:true,scale:shut?.7:.92}):put(top,X,shut?20:hood&&hood+3.5,3);
 // Dưới chân váy và quần short còn khoảng chân trần nên đôi giày đứng cách ra một chút. Bốt cao cổ thì đã che gần tới gối nên khoảng ấy ngắn lại. Áo ngắn thì cạp quần dâng lên theo gấu áo, không để hở một khoảng nền.
 if(bottom){const skirt=shapeOf(bottom)==='skirt',short=cutName(bottom).startsWith('shorts'),mini=MINI.includes(cutName(bottom)),tall=cutName(shoes||{id:''})==='boot-tall';end=put(bottom,X,top?Math.min((skirt?60:63)+hood,waist,top.image?999:end-3):0,2)+(mini?tall?6:18:skirt?8:short?11:-7);}else if(top)end+=isAoDai(top)?-7:5;
 if(layer)put(layer,photoLayer?X-22:X,vest?5.5:photoLayer?26:0,4,{open:!!top&&!photoLayer});
 let bottomEdge=end;
 if(shoes)bottomEdge=put(shoes,X,end,1);
 if(carry)put(carry,X+49,dress?42:66,5);
 // Áo khoác dang tay rộng hơn khung thì nới khung sang hai bên, để không ống tay nào bị cắt.
 const spill=Math.max(0,...items.map(item=>-item.x),...items.map(item=>item.piece.slot==='bag'?0:item.x+item.w-(carry?120:92)));if(spill)for(const item of items)item.x+=spill;
 const width=(carry?120:92)+spill*(carry?1:2),height=Math.max(bottomEdge,...items.map(item=>item.y+item.h),40)+1;
 return {width,height,items};
}

/** Đổi đúng một phần; váy liền thay cho cả áo và phần dưới. */
export function swapClothingPiece(selection,slot,id,catalog){
 const next={...selection,[slot]:id};
 if(slot==='top'){
  if(catalog.find(piece=>piece.id===id)?.kind==='dress')next.bottom='bottom-none';
  else if(next.bottom==='bottom-none')next.bottom='trouser-charcoal';
 }
 return next;
}

const lum=hex=>{const c=hex.slice(1).match(/../g).map(v=>parseInt(v,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const onLight=hex=>(lum(hex)+.05)/(lum('#1b1812')+.05),onDark=hex=>1.05/(lum(hex)+.05),readable=hex=>Math.max(onLight(hex),onDark(hex));
/** Chữ đậm hay chữ trắng trên một nền màu bất kỳ, chọn bên đọc rõ hơn. */
export const inkOn=hex=>onDark(hex)>onLight(hex)?'#ffffff':'#1b1812';
const mix=(hex,other,part)=>'#'+[1,3,5].map(i=>Math.round(parseInt(hex.slice(i,i+2),16)*(1-part)+parseInt(other.slice(i,i+2),16)*part).toString(16).padStart(2,'0')).join('');

// Dải màu của từng bảng, chọn tay để mỗi dải một sắc khác nhau và món nằm trên dải mang đúng sắc đó: [tên màu, mã màu, món mẫu, món mẫu bên đồ nữ nếu khác]
const BANDS={
 ink:[['Trắng','#fbfbfa','tee-white'],['Bạc','#c3cad2','sneaker-silver','bag-silver'],['Xám','#8c929b','sneaker-grey'],['Xám đậm','#52545a','trouser-charcoal'],['Đen','#23262d','shirt-black','crossbody-black']],
 blues:[['Xanh nhạt','#d5e4fa','tee-sky','dress-blue'],['Xanh trời','#a6c6f4','shirt-blue'],['Cobalt','#2f62da','jersey-blue'],['Denim','#2e4b70','denim-indigo'],['Navy','#23305a','trouser-navy']],
 sport:[['Trắng','#fbfbfa','tee-white'],['Bạc','#c3cad2','sneaker-silver'],['Cobalt','#2f62da','jersey-blue'],['Đen','#23262d','crossbody-black']],
 burgundy:[['Trắng ngà','#f1ebdd','vest-ivory'],['Màu đá','#c1beb2','cargo-stone'],['Xám đậm','#52545a','trouser-charcoal','skirt-charcoal'],['Đỏ rượu','#6b2536','vest-burgundy','bag-burgundy']],
 olive:[['Trắng','#fbfbfa','tee-white'],['Màu đá','#c1beb2','cargo-stone'],['Olive','#65704f','overshirt-olive'],['Đen','#23262d','backpack-black']],
 softblue:[['Trắng','#fbfbfa','sneaker-white'],['Trắng ngà','#f1ebdd','canvas-cream'],['Xanh nhạt','#d5e4fa','tee-sky','dress-blue'],['Xanh trời','#a6c6f4','shirt-blue']],
 'cobalt-cream':[['Trắng ngà','#f1ebdd','trouser-cream'],['Bạc','#c3cad2','sneaker-silver'],['Cobalt','#2f62da','jersey-blue'],['Xám đậm','#52545a','trouser-charcoal']],
 'denim-burgundy':[['Trắng','#fbfbfa','tee-white'],['Trắng ngà','#ece2cc','trouser-cream'],['Denim','#2e4b70','denim-indigo'],['Đỏ rượu','#6b2536','vest-burgundy','bag-burgundy']],
 'olive-navy':[['Trắng ngà','#f1ebdd','tee-cream'],['Màu đá','#c1beb2','cargo-stone'],['Olive','#65704f','overshirt-olive'],['Navy','#23305a','trouser-navy']],
 'blue-silver':[['Xanh nhạt','#d5e4fa','tee-sky','dress-blue'],['Bạc','#c3cad2','sneaker-silver','bag-silver'],['Xanh trời','#a6c6f4','shirt-blue'],['Đen','#23262d','loafer-black','heel-black']],
 earth:[['Trắng ngà','#f1ebdd','tee-cream'],['Be','#cdb68f','trouser-khaki'],['Nâu','#7a5334','loafer-brown'],['Navy','#23305a','overshirt-navy']],
 blossom:[['Trắng ngà','#f1ebdd','skirt-cream'],['Vàng bơ','#f3dd92','tee-butter'],['Hồng nhạt','#fbd3dc','shirt-pink'],['Hồng phấn','#eaa4b1','dress-rose'],['Đỏ rượu','#6b2536','bag-burgundy']]
};
const lab=hex=>{const [r,g,b]=[1,3,5].map(i=>{const v=parseInt(hex.slice(i,i+2),16)/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return [.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];};
/** Độ lệch giữa hai màu theo mắt nhìn (OKLab ×100); dưới khoảng 6,5 là cùng một sắc. */
export const toneGap=(a,b)=>{const x=lab(a),y=lab(b);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2])*100;};

/** Dải màu của một bảng, xếp từ sáng đến tối. Món người dùng tự thêm và đang sẵn sàng, nếu cùng sắc, được đứng thay món mẫu.
 * @param {{id:string;colors:string[][]}} palette
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @param {Record<string,string>} wardrobe
 * @param {'nam'|'nu'|null} who */
export function clothingToneBands(palette,catalog,wardrobe={},who=null){
 const base=BANDS[palette.id]?.map(([label,hex,id,nu])=>[label,hex,nu&&who!=='nam'?nu:id])||palette.colors.map(([label,hex])=>[label,hex,catalog.find(piece=>piece.kind!=='none'&&(piece.hex.toLowerCase()===hex.toLowerCase()||piece.color===label))?.id||'']),mine=catalog.filter(piece=>piece.id.startsWith('own-')&&wardrobe[piece.id]==='ready').map(piece=>{const gaps=base.map(([,hex])=>toneGap(piece.hex,hex)),gap=Math.min(...gaps);return {piece,gap,at:gaps.indexOf(gap)};}).filter(item=>item.gap<6.5).sort((a,b)=>a.gap-b.gap);
 return base.map(([label,hex,id],index)=>{
  const piece=mine.find(item=>item.at===index)?.piece||catalog.find(item=>item.id===id)||null;
  // Giao diện tối dùng sắc trầm hơn một nấc; sắc xám giữa chừng thì hạ ít lại để chữ vẫn đọc rõ.
  const night=[.16,.1,.05,0].map(part=>mix(hex,'#15131a',part)).find(tone=>readable(tone)>=4.5)||hex;
  return {label,hex,ink:inkOn(hex),night,nightInk:inkOn(night),piece};
 }).sort((a,b)=>lum(b.hex)-lum(a.hex));
}

// Áo dài đi với giày kín và túi nhỏ, không đi với đồ hằng ngày như những món cơ bản khác.
const AO_DAI_MATES={'ao-dai-navy':['loafer-black','loafer-brown','crossbody-black'],'ao-dai-red':['heel-cream','heel-black','bag-silver','bag-black'],'ao-dai-maroon':['loafer-black','guoc-moc','crossbody-black'],'ao-dai-pink':['guoc-moc','heel-cream','bag-straw','bag-silver'],'ao-dai-moss':['heel-cream','guoc-moc','bag-straw','bag-black']};
/** Những món hay đi cùng một món: lấy từ bộ mẫu và bộ đã lưu có món đó, mỗi nhóm một món. */
export function goesWithClothing(piece,looks,boards,catalog,wardrobe={}){
 const uses=item=>effectiveClothing(item.selection,catalog),near=[...boards,...looks].filter(item=>uses(item).some(part=>part.id===piece.id)),pool=near.flatMap(uses);
 const basics=(isAoDai(piece)&&(AO_DAI_MATES[piece.like||piece.id]||AO_DAI_MATES['ao-dai-red'])||['tee-white','trouser-charcoal','trouser-cream','sneaker-white','canvas-cream','crossbody-black']).flatMap(id=>catalog.find(item=>item.id===id)||[]);
 const blocked=slot=>slot===piece.slot||piece.kind==='dress'&&slot==='bottom'||piece.slot==='bottom'&&false,seen=new Set(),out=[];
 for(const item of [...pool,...basics].filter(item=>item.id!==piece.id&&!(piece.slot==='bottom'&&item.kind==='dress')).sort((a,b)=>(wardrobe[b.id]==='ready'?1:0)-(wardrobe[a.id]==='ready'?1:0))){
  if(blocked(item.slot)||seen.has(item.slot))continue;
  seen.add(item.slot);out.push(item);if(out.length===4)break;
 }
 return out;
}

const two=n=>String(n).padStart(2,'0');
export const clothingDayKey=(date=new Date())=>date.getFullYear()+'-'+two(date.getMonth()+1)+'-'+two(date.getDate());
const WEEKDAY=['CN','Thứ 2','Thứ 3','Thứ 4','Thứ 5','Thứ 6','Thứ 7'];
/** Bảy ngày kể từ hôm nay, mỗi ngày kèm những bộ đã chọn ngày đó. */
export function clothingWeek(today,boards,count=7){
 const [y,m,d]=today.split('-').map(Number);
 return Array.from({length:count},(_,index)=>{const date=new Date(y,m-1,d+index),key=clothingDayKey(date),day=date.getDate();return {key,index,weekday:WEEKDAY[date.getDay()],day:day===1?day+'/'+(date.getMonth()+1):String(day),full:day+' tháng '+(date.getMonth()+1),boards:boards.filter(board=>board.day===key)};});
}
/** Chọn một bộ cho hôm nay: dùng lại bộ đã lưu trùng món, chỉ thêm bản mới khi chưa có. */
export function wearClothingToday(boards,selection,{today,name,occasion,note='',id,limit}){
 const same=boards.find(board=>['top','bottom','layer','shoes','bag'].every(slot=>board.selection[slot]===selection[slot]));
 if(same)return {ok:true,already:same.day===today,boards:[{...same,day:today},...boards.filter(board=>board.id!==same.id)]};
 if(boards.length>=limit)return {ok:false,reason:'full',boards};
 return {ok:true,already:false,boards:[{id,name,note,occasion,selection:{...selection},day:today},...boards]};
}

/**
 * Mặc mỗi ngày thì mỗi ngày thêm một bộ. Những bộ trang tự ghi chỉ giữ hai tuần gần nhất và luôn chừa một chỗ trống,
 * để album không đầy; bộ người dùng tự lưu, đặt ghi chú hay dán bảng thì không bao giờ bị dọn.
 */
export function tidyClothingBoards(boards,today,{keep=14,limit=Infinity}={}){
 const at=board=>board.day||board.wornOn||'',past=boards.filter(board=>board.auto&&!board.note&&!board.layout&&at(board)<today).sort((a,b)=>at(b).localeCompare(at(a))),drop=new Set(past.slice(keep).map(board=>board.id));
 let over=boards.length-drop.size-limit+1;
 for(const board of past.slice(0,keep).reverse()){if(over<=0)break;drop.add(board.id);over--;}
 return drop.size?boards.filter(board=>!drop.has(board.id)):boards;
}

export const CLOTHING_TONES=['grass','sun','pink','sky','white'];
// Chỗ đứng ban đầu của từng món trên bảng dán: tâm ngang, tâm dọc (phần nghìn), cỡ (phần trăm), góc xoay (độ)
const PLACES={bottom:[708,520,100,6],shoes:[205,775,100,-13],top:[322,392,100,-7],layer:[352,404,100,-7],bag:[455,800,100,9],sticker:[800,176,100,8]};
const DRESSED={top:[372,452,100,-4],shoes:[770,762,100,12],bag:[752,470,100,9],layer:[700,250,86,8],sticker:[800,150,100,8]};
const LAYERED={top:[296,258,80,-9],layer:[356,500,88,5],bottom:[728,506,98,6],shoes:[182,862,94,-12],bag:[470,846,94,8]};
export function clothingPlace(slot,dress=false,layered=false){
 return [...((dress?DRESSED[slot]:layered?LAYERED[slot]:null)||PLACES[slot])];
}
const place=value=>Array.isArray(value)&&value.length===4&&value.every(Number.isInteger)&&value[0]>=0&&value[0]<=1000&&value[1]>=0&&value[1]<=1000&&value[2]>=40&&value[2]<=220&&value[3]>=-180&&value[3]<=180;
/** Vị trí dán đi kèm một bộ đã lưu; thiếu món nào thì món đó về chỗ ban đầu. */
export function validClothingLayout(value){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!['tone','items','sticker'].includes(key)))return false;
 if(!CLOTHING_TONES.includes(value.tone)||!value.items||typeof value.items!=='object'||Array.isArray(value.items))return false;
 if(value.sticker!==undefined&&!(typeof value.sticker==='string'&&/^[a-z-]{2,20}$/.test(value.sticker)))return false;
 return Object.entries(value.items).every(([slot,item])=>['top','bottom','layer','shoes','bag','sticker'].includes(slot)&&place(item));
}
export const clampPlace=([x,y,s,r])=>[Math.max(40,Math.min(960,Math.round(x))),Math.max(40,Math.min(960,Math.round(y))),Math.max(40,Math.min(220,Math.round(s))),((Math.round(r)+180)%360+360)%360-180];

/** Gu đang nghiêng về đâu, đọc từ những bộ đã ghim; chưa ghim thì im lặng. */
export function pinnedClothingStyles(looks,pins){
 const count={};for(const look of looks)if(pins.includes(look.id))count[look.style]=(count[look.style]||0)+1;
 return Object.entries(count).sort((a,b)=>b[1]-a[1]).map(([style])=>style);
}

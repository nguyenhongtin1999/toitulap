// Chọn lớp nào cho món nào: món của bạn được dựng theo đúng dáng, nhuộm bằng màu đã ghi; món mẫu có hoạ tiết hay phối nhiều màu thì giữ nguyên màu thật.
import {DRESSER_FACE,DRESSER_GRIP,DRESSER_KIT} from '../content/clothing-dresser.generated.ts';
import {garmentCut,garmentShape,isVest} from './clothing-fit.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
export const DRESSER_ANGLES=['Trước','Chéo','Sau'];
const FOLDER='/clothing-assets/mac-do/';
// Loại đồ tự chụp chưa có món mẫu cùng kiểu thì lấy dáng gần nhất.
const BY_MAKE={'long-tee':'tee-dai',blouse:'shirt',denim:'overshirt',puffer:'puffer-tay'};
// Dáng nào bên kia mới có thì đổi sang dáng gần nhất của bên đang mặc.
const NEAR={blazer2:'blazer',tank:'cami','baby-tee':'top',cami:'tank',rib:'turtle',fuzzy:'knit',dress:'top',dress2:'top',bow:'top',pinafore:'top','ao-dai':'ao-dai-nam','ao-dai-nam':'ao-dai',
 shorts:'shorts2',shorts2:'shorts',flow:'wide',skirt:'bottom','skirt-mini':'bottom','skirt-long':'bottom','skirt-a':'bottom','skirt-jean':'bottom',
 leather:'biker',biker:'leather',crop:'cardigan',tweed:'cardigan',fur:'bomber',heel:'loafer',flat:'loafer','mary-jane':'loafer','boot-tall':'boot',strap:'sandal',sandal:'strap',slide:'strap'};
const PLAIN={top:'top',dress:'dress',bottom:'bottom',skirt:'skirt',layer:'overshirt',shoes:'shoes'};
const SKIRTS=['skirt','skirt-mini','skirt-long','skirt-a','skirt-jean'],SLEEVELESS=['vest','puffer'],HOODED=['hoodie','wind'],
 // Sơ mi khoác tay ngắn: áo trong tay dài thì thấy tay áo ở dưới, tay ngắn thì nằm gọn bên trong.
 LONG=['tee-dai','shirt','sweat','knit','turtle','rib','fuzzy'],HELD=['tote','bag','shoulder','straw'];
const has=(who,name)=>Object.hasOwn(DRESSER_KIT[who],name);

/** Dáng trên người mẫu của một món; null khi khe đó để trống. @param {Piece|null|undefined} piece @param {'nam'|'nu'} who */
export function dresserShape(piece,who){
 if(!piece||piece.kind==='none')return null;
 const named=!piece.like&&BY_MAKE[piece.make]||garmentShape(piece)||BY_MAKE[piece.make]||'',plain=PLAIN[piece.kind==='dress'?'dress':piece.kind==='skirt'||/^skirt/.test(piece.like||piece.id)?'skirt':piece.slot];
 // Bên nam thì túi vải đeo chéo, không xách tay; túi bạn tự chụp ảnh thì vẫn cầm đúng tấm đó.
 if(piece.slot==='bag'){const name=who==='nam'&&!piece.photo&&(named==='bag'||!named)?'crossbody':named;return HELD.includes(name)||!name?{name:'held',own:false}:{name,own:false};}
 for(const name of [named,NEAR[named],NEAR[NEAR[named]],plain,NEAR[plain]])if(name&&has(who,name))return {name,own:name===named};
 return null;
}
/** Món mẫu có hoạ tiết hay phối màu riêng: có sẵn một bản mang đúng mã món, giữ nguyên màu thật. */
const printed=(piece,who,tail='')=>has(who,piece.id+tail);

/** Gấu áo này có bản nhét vào cạp không. */
export const canTuck=(pieces,who)=>{const top=pieces.find(piece=>piece.slot==='top'),bottom=pieces.find(piece=>piece.slot==='bottom'&&piece.kind!=='none'),shape=dresserShape(top,who);return !!bottom&&!!shape&&top?.kind!=='dress'&&has(who,shape.name+'-vin');};
/** Khi người dùng chưa chọn: chân váy và quần ống đứng thì sơ vin áo có cổ, áo ôm; quần jean, quần túi hộp thì thả ngoài. */
export function usualTuck(pieces,who){
 if(!canTuck(pieces,who))return false;
 const top=dresserShape(pieces.find(piece=>piece.slot==='top'),who)?.name||'',bottom=dresserShape(pieces.find(piece=>piece.slot==='bottom'),who)?.name||'';
 if(SKIRTS.includes(bottom)||['cami','rib','turtle','tank'].includes(top))return true;
 return ['shirt','short','polo'].includes(top)&&['trouser','bottom','wide','flow'].includes(bottom);
}

const sheetOf=(who,name,angle)=>{const row=DRESSER_KIT[who][name],[x,y,w,h,flags]=row.b[angle];return {key:who+'/'+name+'-'+angle,src:FOLDER+who+'/'+name+'-'+angle+'.webp',box:[x,y,w,h],sleeve:!!(flags&1),inside:!!(flags&2),coloured:!!(flags&4),middle:row.m||[1,0]};};

/**
 * Các lớp cần cho một bộ ở một góc nhìn, xếp từ da ra ngoài.
 * @param {{who:'nam'|'nu',pieces:Piece[],tuck?:boolean|null,angle?:number}} input
 */
export function dresserPlan({who,pieces,tuck=null,angle=0}){
 const at=slot=>pieces.find(piece=>piece.slot===slot&&piece.kind!=='none'),top=at('top'),dress=top?.kind==='dress',bottom=dress?undefined:at('bottom'),layer=at('layer'),shoes=at('shoes'),bag=at('bag');
 const layers=[],add=(piece,role,name,more={})=>{if(!has(who,name))return '';const sheet=sheetOf(who,name,angle);layers.push({...sheet,role,piece:piece?.id||'',hex:sheet.coloured?'':piece?.hex||'#dddddd',...more});return sheet.key;};
 const bagShape=dresserShape(bag,who),held=bagShape?.name==='held',grip=held?DRESSER_GRIP[who][angle]:null;
 const plain=(piece,tail='')=>{const shape=dresserShape(piece,who);if(!shape)return '';return printed(piece,who,tail)?piece.id+tail:has(who,shape.name+tail)?shape.name+tail:shape.name;};
 const tucked=canTuck(pieces,who)&&(tuck??usualTuck(pieces,who)),outer=layer?dresserShape(layer,who):null,sleeves=!!outer&&!SLEEVELESS.includes(outer.name)&&!isVest(layer)&&!(outer.name==='denim'&&LONG.includes(dresserShape(top,who)?.name||''));
 const long=bottom&&!SKIRTS.includes(dresserShape(bottom,who)?.name||'')&&!/^short/.test(dresserShape(bottom,who)?.name||'')||top&&/^ao-dai/.test(dresserShape(top,who)?.name||'');
 const bottomName=bottom?plain(bottom):'',topName=top?plain(top,tucked?'-vin':''):'',over=long?bottomName||topName:'';
 // Quần dài trùm lên giày và cổ chân; nhìn từ sau thì trùm kín cả gót. Tóc xoã ra ngoài cổ áo; áo có mũ thì tóc nằm trong mũ.
 const cuffs=over?{into:who+'/'+over+'-'+angle,...(angle===2?{reach:255}:{})}:{};
 add(null,'skin','da',cuffs);add(null,'hand',held?'tay-nam':'tay-buong',grip&&angle<2?{grip}:{});add(null,'hair','toc',!HOODED.includes(outer?.name||'')?{lift:.07}:{});
 const outerKey=layer&&outer?add(layer,'layer',plain(layer)):'';
 const topKey=topName?add(top,tucked?'tucked':'top',topName,{bare:sleeves,under:outerKey?[outerKey]:[],open:!!outer&&(SLEEVELESS.includes(outer.name)||isVest(layer)),...(tucked&&bottomName?{into:who+'/'+bottomName+'-'+angle}:{})}):'';
 if(bottomName)add(bottom,'bottom',bottomName,{under:[outerKey,tucked?'':topKey].filter(Boolean)});
 if(shoes){const shape=dresserShape(shoes,who);if(shape){
  // Bốt cao cổ mà mặc với quần dài thì ống bốt nằm trong ống quần, chỉ thấy phần bàn chân.
  add(shoes,'shoes',shape.name==='boot-tall'&&long?'boot':plain(shoes),cuffs);}}
 if(bag&&bagShape&&!held){const name=bagShape.name+(layer?'-khoac':'');if(has(who,name))add(bag,'strap',name,!outerKey?{}:angle===2&&HOODED.includes(outer?.name||'')?{lift:.02}:{over:outerKey});}
 // Túi cầm tay: dùng chính hình món trong app, hoặc ảnh bạn chụp, treo ở nắm tay trái.
 const cut=held?garmentCut(bag):null,carried=cut&&grip?{piece:bag.id,src:cut.photo?'':cut.src,photo:cut.photo||'',tint:cut.kind==='shape'&&!cut.photo?cut.tint||'':'',width:Math.round(cut.cm*5.32*(cut.cm<33?.94:.86)),ratio:cut.ratio,x:grip[0],y:grip[1],front:grip[2],free:angle<2}:null;
 // Khung mắt để chớp và liếc; nhìn từ sau thì không có.
 const look=DRESSER_FACE[who][angle],face=look?{src:FOLDER+who+'/mat-'+angle+'.webp',box:look.b,names:look.f}:null;
 return {layers,carried,tucked,sleeves,face};
}

/** Nói rõ chỗ nào người mẫu chỉ mặc gần đúng; đúng cả bộ thì không nói gì. */
export function dresserHint(pieces,who){
 const worn=pieces.filter(piece=>piece.kind!=='none'),shot=worn.filter(piece=>piece.photo&&piece.slot!=='bag'),near=worn.filter(piece=>!shot.includes(piece)&&piece.slot!=='bag'&&dresserShape(piece,who)?.own===false);
 const list=items=>items.map(piece=>piece.name).join(', ').replace(/, ([^,]*)$/,' và $1');
 return shot.length?list(shot)+' lên người mẫu theo dáng và màu bạn ghi; hình in trên vải chưa hiện.':near.length?list(near)+' đang dùng dáng gần giống nhất.':'';
}
/** Câu đọc cho trình đọc màn hình. */
export const dresserLabel=(pieces,angle)=>'Người mẫu mặc '+pieces.filter(piece=>piece.kind!=='none').map(piece=>piece.name.replace(/^./,letter=>letter.toLocaleLowerCase('vi'))).join(', ')+', nhìn từ '+DRESSER_ANGLES[angle].toLowerCase();

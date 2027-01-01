// Ghép bộ từ đồ thật trong tủ: hợp buổi, hợp trời, hợp màu, theo gu đã ưng, né món đang giặt và bộ vừa mặc.
// Mọi luật nằm ở đây và chạy ngay trên máy; mỗi bộ luôn kèm lý do để người dùng tự đồng ý hay đổi.
import {clothingReady,effectiveClothing,foldClothing} from './clothing-os.mjs';
import {isVest} from './clothing-fit.mjs';
import {garmentKind,isAoDai} from './clothing-kinds.mjs';
import {judgeEvent} from './clothing-events.mjs';
import {hueFit,hueScore} from './clothing-hue.mjs';

/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {import('../content/clothing-catalog').ClothingLook} Look */
/** @typedef {{t:number|null,rain?:boolean,ac?:boolean}} Sky Nhiệt độ để mặc (null khi chưa rõ), có mưa không, có ngồi phòng máy lạnh không. */
/** @typedef {import('./clothing-types').ClothingReason} Reason */

// [độ lịch sự 0..3, độ ấm, loại]. Món tự thêm thì đoán theo tên; đoán sai vẫn dùng được vì đây chỉ là điểm cộng trừ.
const TRAITS={
 'tee-cream':[1,.1],'tee-white':[1,.1],'tee-black':[1,.1],'tee-sky':[1,.1],'tee-butter':[1,.1],'jersey-blue':[0,.1,'sport'],
 'shirt-blue':[2.5,.5,'shirt'],'shirt-white':[2.3,.2,'shirt'],'shirt-black':[2.2,.2,'shirt'],'shirt-pink':[2.3,.2,'shirt'],
 'ao-dai-red':[2.8,.6,'aodai'],'ao-dai-navy':[2.8,.6,'aodai'],
 'dress-blue':[1.8,.3,'dress'],'dress-black':[2.6,.3,'dress'],'dress-rose':[2.2,.3,'dress'],
 'trouser-charcoal':[2.6,.6],'trouser-navy':[2.6,.6],'trouser-cream':[2,.5],'trouser-khaki':[2,.5],'cargo-stone':[.6,.6,'cargo'],'skirt-charcoal':[2.1,.3,'pleat'],'skirt-cream':[1.9,.3,'pleat'],
 'denim-indigo':[1.1,1.1,'denim'],'vest-ivory':[2.2,1.3,'vest'],'vest-burgundy':[2.2,1.3,'vest'],'overshirt-olive':[1,1.6,'overshirt'],'overshirt-navy':[2,1.6,'overshirt'],'overshirt-cream':[1.8,1.6,'overshirt'],
 'sneaker-white':[1.2,.1],'sneaker-black':[1.2,.1],'sneaker-silver':[.4,.1,'sport'],'sneaker-grey':[.4,.1,'sport'],'loafer-black':[2.8,.1,'leather'],'loafer-brown':[2.7,.1,'leather'],'heel-black':[2.8,0,'heel'],'heel-cream':[2.6,0,'heel'],
 'shirt-stripe':[2.4,.5,'shirt'],'polo-stripe':[1.7,.1,'polo'],'tee-print-black':[.8,.1],'jersey-red':[0,.1,'sport'],'jersey-green':[0,.1,'sport'],'baby-tee-white':[.8,0],'dress-floral':[1.8,.3,'dress'],'dress-dot':[2.4,.3,'dress'],'ao-dai-pink':[2.8,.6,'aodai'],'ao-dai-moss':[2.8,.6,'aodai'],'ao-dai-maroon':[2.8,.6,'aodai'],
 'jean-wide-blue':[1.1,.6,'denim'],'jean-wide-grey':[1.2,.6,'denim'],'jort-blue':[.5,.1,'shorts'],'skirt-plaid':[1.7,.2,'pleat'],'skirt-long-brown':[2.2,.5],'skirt-long-silver':[2,.4],'flannel-red':[.9,1.5,'overshirt'],'sneaker-brown':[1.4,.1],'mary-jane-black':[2.5,.1,'leather'],'guoc-moc':[2.3,-.1,'moc'],
 'polo-navy':[1.9,.1,'polo'],'polo-white':[1.9,.1,'polo'],'jean-blue':[1.2,.6,'denim'],'jean-black':[1.5,.6,'denim'],'short-khaki':[.6,0,'shorts'],'short-black':[.6,0,'shorts'],'short-cream':[.9,0,'shorts'],'short-grey':[.9,0,'shorts'],
 'shirt-long-white':[2.5,.5,'shirt'],'tee-print-white':[.8,.1],'polo-brown':[1.9,.1,'polo'],'tank-white':[.7,0,'tank'],'tank-black':[.7,0,'tank'],'cami-black':[.9,0,'tank'],'cami-white':[.9,0,'tank'],'rib-black':[1.5,.7],'rib-white':[1.5,.7],'sweat-grey':[.9,1.6,'sweat'],'knit-cream':[1.6,1.7,'knit'],'knit-navy':[1.7,1.7,'knit'],'knit-pink':[1.5,1.9,'knit'],'turtle-black':[2,1.5,'knit'],'dress-pinafore':[2,.7,'dress'],'dress-bow':[2.3,.3,'dress'],
 'wide-black':[2.2,.6],'wide-grey':[2.2,.6],'wide-beige':[2.1,.6],'flow-black':[2.1,.5],'jogger-grey':[.4,.7,'sport'],'cargo-black':[.8,.6,'cargo'],'cargo-camo':[.5,.6,'cargo'],'skirt-leather':[1.6,.3],'skirt-denim':[1.1,.3,'denim'],'skirt-mini-black':[1.7,.2,'pleat'],'skirt-mini-white':[1.7,.2,'pleat'],'skirt-tartan':[1.7,.2,'pleat'],
 'biker-black':[1.5,1.9,'biker'],'leather-black':[1.4,2,'biker'],'cardigan-cream':[1.8,1.2,'cardigan'],'cardigan-pink':[1.8,1.2,'cardigan'],'cardigan-grey':[1.8,1.5,'cardigan'],'cardigan-brown':[1.8,1.5,'cardigan'],'tweed-cream':[2.4,1.3,'tweed'],'fur-brown':[1.9,2.8,'fur'],'trench-beige':[2.4,2,'coat'],'varsity-navy':[1,1.7,'varsity'],'bomber-black':[1.2,1.7,'bomber'],'bomber-olive':[1.1,1.7,'bomber'],'vest-puffer-black':[.9,1.4,'puffer'],'vest-black':[2.2,1.3,'vest'],'blazer-check':[2.7,1.3,'blazer'],'blazer-black':[2.8,1.3,'blazer'],
 'boot-black':[1.9,.4,'boot'],'boot-lace':[1.4,.4,'boot'],'boot-tall':[2,.5,'boot'],'flat-cream':[2.2,.05,'leather'],
 'blazer-navy':[2.9,1.3,'blazer'],'blazer-cream':[2.6,1.2,'blazer'],'hoodie-grey':[.8,2,'hoodie'],'hoodie-black':[.9,2,'hoodie'],'wind-navy':[.9,1.8,'wind'],'wind-blue':[.8,1.8,'wind'],'sandal-brown':[.8,-.1,'sandal'],'slide-black':[.3,-.2,'sandal'],'slide-cream':[1,-.2,'sandal']
};
const WORDS={
 top:[[/\bao dai\b(?! tay)/,[2.8,.6,'aodai']],[/so mi|blouse|ao kieu/,[2.3,.4,'shirt']],[/polo/,[1.9,.1,'polo']],[/ao dau|jersey|the thao|\bgym\b|\btap\b|yoga/,[0,.1,'sport']],[/hoodie|\bni\b/,[.9,1.8,'sweat']],[/\blen\b|sweater|co lo/,[1.6,1.7,'knit']],[/giu nhiet/,[1.1,2]],[/tay dai/,[1.1,.5]],[/hai day|ba lo|croptop|sat nach/,[.8,0,'tank']]],
 bottom:[[/jogger|the thao|\bni\b|\bgym\b|\btap\b|legging/,[.3,.6,'sport']],[/jean|denim|\bquan bo\b/,[1.2,.6,'denim']],[/short|\bdui\b|\blung\b|\bngo\b/,[.6,0,'shorts']],[/kaki|chino/,[2,.5]],[/\bquan tay\b|\bquan au\b|cong so|suong/,[2.6,.6]],[/cargo|tui hop/,[.6,.6,'cargo']]],
 layer:[[/blazer|\bvest nam\b|\bao vest\b|\bvet\b/,[2.9,1.3,'blazer']],[/gile|gi le/,[2.2,1.3,'vest']],[/phao|long vu/,[1.2,3,'puffer']],[/\bao (?:khoac )?da\b|biker/,[1.4,2,'biker']],[/mang to|trench/,[2.3,2.4,'coat']],[/hoodie|\bni\b/,[.8,2,'hoodie']],[/\blen\b|cardigan/,[1.7,1.6,'cardigan']],[/bomber|bong chay|varsity/,[1.1,1.7,'bomber']],[/chong nang/,[.6,.3]],[/jean|denim|\bbo\b/,[1.1,1.1,'denim']],[/\bgio\b|\bdu\b/,[.9,1.8,'wind']]],
 shoes:[[/guoc/,[2.3,-.1,'moc']],[/cao got|\bgot\b/,[2.7,0,'heel']],[/mary ?jane|loafer|luoi|giay tay|oxford|derby|bup be/,[2.7,.1,'leather']],[/boot|\bbot\b/,[1.8,.4,'boot']],[/sandal|\bdep\b/,[.6,-.2,'sandal']],[/\bchay\b|the thao|\btap\b/,[.4,.1,'sport']]],
 bag:[]
};
const PLAIN={top:[1,.1],bottom:[1.5,.5],layer:[1.3,1.5],shoes:[1.2,.1],bag:[1,0]};
/** @param {Piece} piece @returns {{dress:number,warm:number,type:string}} */
export function garmentTraits(piece){
 const known=TRAITS[piece.id]||TRAITS[piece.like];
 if(known)return {dress:known[0],warm:known[1],type:known[2]||''};
 // Món tự chụp đã ghi loại đồ thì đọc loại trước, để bạn đặt tên riêng kiểu gì cũng không làm lệch cách ghép.
 const name=foldClothing((garmentKind(piece.make)?.word||'')+' '+piece.name);
 if(isAoDai(piece))return {dress:2.8,warm:.6,type:'aodai'};
 if(piece.kind==='dress')return /da hoi|du tiec|dam den/.test(name)?{dress:2.6,warm:.3,type:'dress'}:{dress:2,warm:.3,type:'dress'};
 const found=(WORDS[piece.slot]||[]).find(([test])=>test.test(name))?.[1]||(piece.kind==='skirt'?[1.9,.3]:PLAIN[piece.slot]);
 return {dress:found[0],warm:found[1],type:found[2]||''};
}

const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
/** Sáng tối, độ rực và sắc của một màu (OKLab). */
export function garmentTone(hex){
 const [r,g,b]=[1,3,5].map(i=>linear(parseInt(hex.slice(i,i+2),16)/255)),l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
 const x=1.9779984951*l-2.428592205*m+.4505937099*s,y=.0259040371*l+.7827717662*m-.808675766*s;
 return {light:.2104542553*l+.793617785*m-.0040720468*s,chroma:Math.hypot(x,y),hue:(Math.atan2(y,x)*180/Math.PI+360)%360};
}
/** Màu nổi tới đâu: 0 là trung tính (đen, trắng, xám, navy, denim, be, nâu, olive), 1 là một mảng màu mạnh. */
export function garmentAccent(tone){
 const {light,chroma,hue}=tone;
 if(chroma<.045||light<.4&&chroma<.075||hue>=235&&hue<=280&&light<.56&&chroma<.1||hue>=45&&hue<=115&&chroma<.086)return 0;
 return Math.min(1,Math.max(.12,(chroma-.045)/.08));
}
const isSkirt=piece=>piece.kind==='skirt'||/^skirt-/.test(piece.like||piece.id);
/** Chân váy trên gối: đi học, đi chơi thì được, đi làm và ngày lạnh thì lùi lại. */
const isShort=piece=>isSkirt(piece)&&(/^skirt-(?:plaid|mini|leather|denim|tartan)/.test(piece.like||piece.id)||/\b(?:ngan|mini)\b/.test(foldClothing(piece.name)));
const isTall=piece=>/^boot-tall/.test(piece.like||piece.id)||/\bbo(?:o)?t\b.*\bcao\b/.test(foldClothing(piece.name));
const hueGap=(a,b)=>{const d=Math.abs(a-b)%360;return d>180?360-d:d;};

/** Buổi nào cần chỉn chu tới đâu: [mức hợp nhất, độ rộng rãi]. */
const DRESS={'Đi học':[1.5,1],'Đi làm':[2.4,.6],'Đi chơi':[1.2,1],'Hẹn gặp':[2,.8],'Dự tiệc':[2.55,.6],'Di chuyển':[1,.9]};
/** Điều kiện tự chọn quy về nhiệt độ để mặc; “chưa rõ” thì không cộng trừ theo trời. */
const FELT={'Nóng':{t:33},'Có thể mưa':{t:27,rain:true},'Phòng máy lạnh':{t:24,ac:true},'Se lạnh':{t:19},'Chưa chọn':{t:null}};
export const feltSky=weather=>FELT[weather]||FELT['Chưa chọn'];
const warmth=t=>t>=31?.6:t>=27?.95:t>=22?1.6:t>=17?2.7:3.8;
/** Bộ này lệch với trời bao nhiêu: 0 là vừa, càng lớn càng nóng quá hoặc lạnh quá. Chưa rõ trời thì coi như vừa. */
export const skyGap=(pieces,t)=>t===null||t===undefined?0:Math.abs(pieces.filter(piece=>piece.slot!=='bag').reduce((sum,piece)=>sum+garmentTraits(piece).warm,0)-warmth(t));

const BAG={'Đi học':[/balo|backpack/,/canvas|tote/],'Đi làm':[/tote-|tote|balo|backpack/,/deo cheo|crossbody/],'Đi chơi':[/deo cheo|crossbody/,/canvas|deo vai|\bcoi\b/],'Hẹn gặp':[/deo vai|bag-(burgundy|silver|black)|nho/,/deo cheo|crossbody|canvas/],'Dự tiệc':[/bag-(silver|burgundy|black)|nho|clutch/,/deo vai/],'Di chuyển':[/balo|backpack/,/deo cheo|crossbody|canvas/]};
/** Chiếc túi này có hợp với buổi đó không: đúng loại hay dùng, không phải lựa chọn chữa cháy. */
export const bagFits=(piece,occasion)=>{const text=piece.id+' '+(piece.like||'')+' '+foldClothing(piece.name);return (BAG[occasion]||[]).some(test=>test.test(text));};
function chooseBag(all,occasion,mate,event=null){
 // Dịp cần màu trầm mà chỉ có túi sáng hay túi óng ánh thì đi tay không.
 const bags=event?.darkBag?all.filter(piece=>{const tone=garmentTone(piece.hex);return tone.light<.5&&!garmentAccent(tone);}):all;
 const wanted=event?.bag||BAG[occasion]||BAG['Đi chơi'],rank=piece=>{const text=piece.id+' '+foldClothing(piece.name),at=wanted.findIndex(test=>test.test(text)),gap=mate?Math.abs(garmentTone(piece.hex).light-garmentTone(mate.hex).light):0;return (at<0?3:at)+gap*.6;};
 const best=[...bags].sort((a,b)=>rank(a)-rank(b))[0];
 // Buổi tiệc mà tủ chỉ có balo hay túi vải thì đi tay không hợp hơn.
 return best&&!(occasion==='Dự tiệc'&&rank(best)>=3)?best.id:'bag-none';
}

// Mỗi gu mới: những món mẫu làm nên gu đó, thêm một câu hỏi về loại đồ và màu để đồ người dùng tự thêm cũng được tính.
const TREND_TAGS=[
 ['Douyin',/^(?:polo-brown|shirt-(?:stripe|long-white)|knit-|turtle|sweat-grey|cami-|rib-|tank-white|wide-|flow-|skirt-(?:mini|leather|tartan|denim|plaid)|jean-wide|cardigan-|biker|leather-black|fur|trench|tweed|vest-(?:black|puffer)|blazer-(?:check|black)|boot-|flat-cream|loafer-|mary-jane)/,({traits,accent})=>!accent&&['cardigan','biker','coat','tweed','boot','knit'].includes(traits.type)],
 ['aespa',/^(?:tank-black|cami-black|rib-black|tee-black|shirt-black|turtle|cargo-(?:black|camo)|skirt-(?:leather|long-silver|mini-black)|wide-black|biker|leather-black|bomber-black|dress-(?:bow|black)|boot-|sneaker-(?:silver|black)|bag-silver)/,({traits,tone})=>tone.light<.36&&tone.chroma<.03&&['biker','bomber','cargo','boot','tank'].includes(traits.type)],
 ['NewJeans',/^(?:tee-print|jersey-|sweat-grey|baby-tee|jogger|cargo-stone|jean-wide|skirt-(?:denim|mini-white)|varsity|sneaker-(?:white|brown)|hoodie-|backpack|canvas)/,({traits,slot})=>['varsity','sweat'].includes(traits.type)||traits.type==='sport'&&slot!=='shoes'],
 ['LE SSERAFIM',/^(?:tank-|cami-white|rib-|jersey-blue|jogger|cargo-black|wide-black|skirt-leather|dress-black|biker|leather-black|bomber-|boot-(?:black|lace)|sneaker-(?:silver|white|black))/,({traits})=>['biker','bomber','sport'].includes(traits.type)],
 ['IVE',/^(?:shirt-(?:long-white|blue|stripe)|polo-stripe|vest-(?:black|ivory|burgundy)|cardigan-|tweed|blazer-|dress-pinafore|skirt-(?:mini|tartan|plaid)|wide-(?:grey|beige)|trouser-navy|loafer|mary-jane|flat-)/,({traits})=>['vest','pleat','tweed'].includes(traits.type)],
 ['BLACKPINK',/^(?:shirt-pink|cardigan-pink|cami-black|tank-black|rib-black|dress-(?:bow|black)|blazer-black|wide-black|flow-black|skirt-(?:leather|denim|mini-black)|jean-wide-blue|biker|leather-black|denim-indigo|boot-|loafer-black|heel-black|bag-black)/,null],
 ['BTS',/^(?:shirt-(?:stripe|long-white)|jersey-red|leather-black|biker|trench|cardigan-(?:grey|brown)|knit-navy|jean-wide|wide-(?:black|grey)|cargo-black|loafer|boot-black|sneaker-black)/,({traits})=>['biker','coat'].includes(traits.type)],
 ['Acubi',/^(?:tee-black|cargo-stone|jean-(?:wide-grey|black)|hoodie-|skirt-long-silver|sneaker-(?:silver|black|grey)|bag-silver|shirt-black)/,({traits,ash,slot})=>ash&&!['shirt','leather','heel','blazer','vest','sport','aodai','dress'].includes(traits.type)&&slot!=='bag'],
 ['Y2K',/^(?:baby-tee|tee-(?:print|sky)|jean-wide|jort|skirt-plaid|sneaker-(?:silver|white)|bag-silver|denim-indigo)/,({traits})=>traits.type==='denim'||traits.type==='shorts'],
 ['Bóng đá',/^(?:jersey-|jean-|jort|skirt-(?:long-silver|plaid)|sneaker-(?:brown|white|black))/,({traits,slot})=>slot==='top'&&traits.type==='sport'||traits.type==='denim'],
 ['Đường phố',/^(?:flannel|hoodie-|tee-(?:print|white|black)|jean-wide|cargo|sneaker-(?:black|white)|backpack|wind-)/,({traits})=>['hoodie','cargo','denim'].includes(traits.type)],
 ['Preppy',/^(?:polo-stripe|shirt-(?:stripe|white|blue)|skirt-(?:plaid|cream|charcoal)|loafer|mary-jane|trouser-khaki|bag-burgundy)/,null],
 ['Coquette',/^(?:dress-|shirt-pink|skirt-(?:cream|plaid)|mary-jane|heel-cream|bag-(?:burgundy|silver)|baby-tee)/,({traits,accent})=>traits.type==='dress'||accent>0&&accent<.6&&traits.type==='shirt'],
 ['Công sở mềm',/^(?:shirt-(?:stripe|blue|white)|trouser-|skirt-(?:long-brown|charcoal)|blazer-|loafer|mary-jane|tote|bag-black|polo-(?:white|navy))/,({traits,accent})=>traits.dress>=1.9&&!accent&&traits.type!=='aodai'],
 ['Nét Việt',/^(?:ao-dai|guoc|bag-straw)/,({traits})=>traits.type==='aodai'||traits.type==='moc']
];
/** Gu của từng món: đọc từ các bộ mẫu gốc có món đó, thêm vài dấu hiệu nhìn là biết. Bộ của Số tuần này (không có ảnh riêng) dùng món cơ bản ở mọi gu nên không tính. */
function styleTags(piece,looks,traits){
 const tags=new Set(looks.filter(look=>look.image&&Object.values(look.selection).includes(piece.id)).map(look=>look.style)),tone=garmentTone(piece.hex),accent=garmentAccent(tone);
 if(traits.type==='sport')tags.add('Sporty');
 if(traits.type==='denim')tags.add('Denim');
 if(traits.type==='vest'||traits.type==='pleat')tags.add('Preppy');
 if(traits.type==='cargo')tags.add('Utility');
 if(traits.type==='hoodie'||traits.type==='wind')tags.add('Sporty');
 if(traits.type==='dress')tags.add('Mềm mại');
 if(traits.type==='aodai')tags.add('Thanh lịch');
 if(traits.dress>=2.3&&!accent)tags.add('Thanh lịch');
 if(piece.slot==='top'&&tone.light>.74&&accent>0&&accent<.75)tags.add('Nhẹ nhàng');
 if(!accent&&traits.type!=='sport'&&piece.slot!=='layer'&&(!piece.print||/^shirt-/.test(piece.id)))tags.add('Clean fit');
 const id=piece.like||piece.id,ash=tone.chroma<.045&&tone.light<.86||/silver/.test(id);
 for(const [style,own,test] of TREND_TAGS)if(own.test(id)||test?.({traits,tone,accent,ash,slot:piece.slot}))tags.add(style);
 return tags;
}
const worn=parts=>parts.filter(part=>part.piece.slot!=='bag'),named=(parts,test)=>parts.some(part=>test.test(part.piece.like||part.piece.id));
const SIGNATURE={
 'Douyin':parts=>worn(parts).every(part=>part.tags.has('Douyin')||!part.accent)&&worn(parts).filter(part=>part.tags.has('Douyin')).length>=2&&(parts.some(part=>['cardigan','biker','coat','fur','tweed','knit'].includes(part.type))||named(parts,/^(?:wide|flow|polo-brown|boot-tall|skirt-(?:mini|leather|tartan)|vest-(?:black|puffer))/)),
 'aespa':parts=>worn(parts).every(part=>part.tags.has('aespa')),
 'NewJeans':parts=>(named(parts,/^(?:tee-print|jersey|sweat|baby-tee|varsity)/)||parts.some(part=>part.type==='varsity'||part.type==='sweat'))&&parts.some(part=>part.piece.slot==='bottom'&&part.tags.has('NewJeans')),
 'LE SSERAFIM':parts=>parts.some(part=>['biker','bomber','sport'].includes(part.type)||/^(?:rib|tank|cami)/.test(part.piece.like||part.piece.id))&&worn(parts).filter(part=>part.tags.has('LE SSERAFIM')).length>=Math.min(3,worn(parts).length),
 'IVE':parts=>named(parts,/^(?:vest-(?:black|ivory|burgundy)|tweed|dress-pinafore|skirt-(?:tartan|plaid|mini)|cardigan|blazer|shirt-long)/)&&worn(parts).filter(part=>part.tags.has('IVE')).length>=Math.min(3,worn(parts).length),
 'BLACKPINK':parts=>worn(parts).every(part=>part.tags.has('BLACKPINK')||part.type===''&&!part.accent&&part.piece.slot==='top'),
 'BTS':parts=>(named(parts,/^(?:shirt-stripe|jersey-red|cardigan-(?:grey|brown)|leather|biker|trench)/)||parts.some(part=>['biker','coat'].includes(part.type)))&&parts.some(part=>part.piece.slot==='bottom'&&part.tags.has('BTS')),
 'Acubi':parts=>parts.filter(part=>part.piece.slot!=='bag').every(part=>part.tags.has('Acubi'))&&parts.some(part=>/^(?:jean-wide|cargo|skirt-long)/.test(part.piece.like||part.piece.id)),
 'Y2K':parts=>parts.some(part=>/^(?:baby-tee|tee-print)/.test(part.piece.like||part.piece.id))&&parts.some(part=>part.piece.slot==='bottom'&&part.tags.has('Y2K')),
 'Bóng đá':parts=>parts.some(part=>part.type==='sport'&&part.piece.slot==='top'),'Đường phố':parts=>parts.some(part=>part.piece.slot==='layer'&&part.tags.has('Đường phố'))||parts.some(part=>/^tee-print/.test(part.piece.id)),
 'Coquette':parts=>parts.some(part=>part.type==='dress'||part.type==='pleat')&&parts.filter(part=>!['shoes','bag'].includes(part.piece.slot)).every(part=>part.tags.has('Coquette')),
 'Công sở mềm':parts=>parts.filter(part=>part.piece.slot!=='bag').every(part=>part.tags.has('Công sở mềm')),'Nét Việt':parts=>parts.some(part=>part.type==='aodai'),
 'Denim':parts=>parts.some(part=>part.type==='denim'),'Sporty':parts=>parts.some(part=>part.type==='sport'),'Preppy':parts=>parts.some(part=>part.type==='vest'||part.type==='pleat'),
 'Utility':parts=>parts.some(part=>part.type==='cargo'||part.piece.id==='overshirt-olive'),'Mềm mại':parts=>parts.some(part=>part.type==='dress'),
 'Thanh lịch':parts=>parts.filter(part=>part.piece.slot!=='bag').every(part=>part.dress>=1.9),'Nhẹ nhàng':parts=>parts.some(part=>part.piece.slot==='top'&&part.tags.has('Nhẹ nhàng')),
 'Clean fit':parts=>parts.every(part=>!part.accent)&&!parts.some(part=>part.piece.slot==='layer')
};
/** Bộ này nhìn vào có nhận ra gu đó không. @param {string} style @param {any[]} parts */
export const wearsStyle=(style,parts)=>!!SIGNATURE[style]?.(parts);

/** Số ngày từ lần gần nhất tới ngày đang xem; không có trong sổ thì là vô cùng. */
const DAY=86400000,dayNumber=day=>Math.round(Date.parse(day+'T00:00:00Z')/DAY);
/**
 * Lần gần nhất dùng từng món và từng cặp áo quần, đọc từ sổ lần mặc và các bộ đã hẹn ngày.
 * @param {{boards?:any[],wears?:{pieceId:string,day:string}[],day:string}} input
 */
export function clothingHistory({boards=[],wears=[],day}){
 const now=dayNumber(day),piece=new Map(),pair=new Map(),confirmed=new Map(),note=(map,key,value)=>{const gap=now-dayNumber(value);if(!(gap>=0))return;if(!map.has(key)||gap<map.get(key))map.set(key,gap);};
 for(const wear of wears){note(piece,wear.pieceId,wear.day);note(confirmed,wear.pieceId,wear.day);}
 for(const board of boards)for(const used of new Set([board.wornOn,board.day].filter(Boolean))){
  if(used>day||used===day&&board.wornOn!==day)continue;
  for(const id of Object.values(board.selection))if(!/-none$/.test(id)){note(piece,id,used);if(used===board.wornOn)note(confirmed,id,used);}
  note(pair,board.selection.top+'|'+board.selection.bottom,used);
 }
 return {gap:id=>piece.get(id)??Infinity,pair:(top,bottom)=>pair.get(top+'|'+bottom)??Infinity,sure:id=>confirmed.get(id)??Infinity};
}

/** Một số cố định cho từng ngày để những bộ ngang điểm thay phiên nhau, còn trong ngày thì không nhảy. */
const chance=text=>{let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}h^=h>>>13;h=Math.imul(h,0x5bd1e995);return ((h^h>>>15)>>>0)/4294967296;};

/** Một món đã đọc xong loại đồ và màu. @param {Piece} piece */
export const clothingPart=piece=>{const tone=garmentTone(piece.hex);return {piece,...garmentTraits(piece),tone,accent:garmentAccent(tone),/** Chân váy trên gối. */mini:isShort(piece),/** Bốt cao cổ. */tall:piece.slot==='shoes'&&isTall(piece)};};
const prepare=(pieces,looks)=>new Map(pieces.map(piece=>{const part=clothingPart(piece);return [piece.id,{...part,tags:styleTags(piece,looks,part)}];}));

/** Chấm riêng cặp áo với phần dưới; váy liền thì chỉ có mình nó. */
function pairScore(top,bottom){
 if(!bottom)return 1.2+(top.accent>0&&top.accent<=1?.5:0);
 const gap=Math.abs(top.tone.light-bottom.tone.light),accents=top.accent+bottom.accent;let score=0;
 score+=gap<.07?top.tone.light<.35?-.3:-1.3:gap>=.16?1:.2;
 if(accents>0&&accents<=1)score+=.7;
 if(top.accent&&bottom.accent&&hueGap(top.tone.hue,bottom.tone.hue)>35)score-=accents*2.4;
 if(top.type==='sport'&&bottom.dress>=2.5)score-=.6;
 return score;
}
/** Luật cứng: bộ phạm luật này chỉ hiện khi tủ không còn cách nào khác. */
function clash(parts){
 const [top,bottom,shoes,layer]=['top','bottom','shoes','layer'].map(slot=>parts.find(part=>part.piece.slot===slot)),body=[top,bottom,shoes,layer].filter(Boolean);
 if(body.some(part=>part.type==='sport')&&body.some(part=>part.type==='leather'||part.type==='heel'||part.type==='vest'))return true;
 if(layer?.type==='vest'&&top?.type!=='shirt')return true;
 // Áo dài mặc một mình, đi giày kín: khoác thêm áo ngoài hay xỏ dép thì mất dáng.
 if(top?.type==='aodai'&&(layer||shoes?.type==='sandal'||shoes?.type==='sport'))return true;
 if((bottom?.type==='cargo'||bottom?.type==='shorts')&&(shoes?.type==='leather'||shoes?.type==='heel'))return true;
 // Dép và sandal đi với quần short, jean, váy; không đi cùng quần tây hay gile.
 // Guốc mộc sinh ra để đi với áo dài; với đồ thể thao, quần túi hộp hay blazer thì lạc.
 if(shoes?.type==='moc'&&(top?.type==='sport'||['cargo','shorts'].includes(bottom?.type||'')||!!layer))return true;
 if(shoes?.type==='sandal'&&(layer?.type==='vest'||!!bottom&&bottom.dress>=2.3))return true;
 if((layer?.type==='hoodie'||layer?.type==='wind')&&shoes?.type==='heel')return true;
 if(layer?.type==='blazer'&&(shoes?.type==='sandal'||shoes?.type==='sport'||bottom?.type==='cargo'||bottom?.type==='shorts'||top?.type==='sport'))return true;
 // Đồ dạ, đồ lông, măng tô không đi với đồ tập và quần ngắn; gile phao thì ngược lại, không đi với váy và giày gót.
 if(['tweed','fur','coat'].includes(layer?.type||'')&&(top?.type==='sport'||bottom?.type==='shorts'||bottom?.type==='sport'||shoes?.type==='sandal'))return true;
 if((layer?.type==='puffer'||layer?.type==='varsity')&&(top?.type==='dress'||shoes?.type==='heel'))return true;
 if(layer?.type==='blazer'&&bottom?.type==='sport')return true;
 if(layer?.type==='cardigan'&&(top?.type==='sport'||bottom?.type==='shorts'||shoes?.type==='sandal'))return true;
 // Hai lớp dày chồng nhau thì cộm: áo len, áo nỉ chỉ đi với khoác rộng.
 if((top?.type==='knit'||top?.type==='sweat')&&['cardigan','hoodie','tweed','vest'].includes(layer?.type||''))return true;
 // Bốt cao cổ cần chân váy ngắn hoặc váy liền mới thấy dáng.
 if(shoes?.tall&&bottom&&!bottom.mini)return true;
 return !!layer&&layer.type==='overshirt'&&top?.type==='shirt';
}

// Món thoải mái gặp buổi cần chỉn chu thì lùi lại; người dùng đã ghi “hay mặc khi” buổi đó thì thôi.
const EASY={tank:{'Đi học':1.8,'Đi làm':3.4,'Hẹn gặp':.8,'Dự tiệc':1.2},sweat:{'Đi làm':1.6,'Hẹn gặp':1,'Dự tiệc':3},knit:{'Dự tiệc':1.2},biker:{'Đi học':.4,'Đi làm':1.6,'Dự tiệc':.4},bomber:{'Đi làm':1.6,'Hẹn gặp':.6,'Dự tiệc':3},varsity:{'Đi làm':2.4,'Hẹn gặp':1.2,'Dự tiệc':4},puffer:{'Đi làm':1.8,'Hẹn gặp':1.4,'Dự tiệc':4},fur:{'Đi học':2,'Đi làm':2.4,'Di chuyển':1},boot:{'Đi làm':.5,'Di chuyển':.3},shorts:{'Đi học':2.4,'Đi làm':4,'Hẹn gặp':1,'Dự tiệc':4},sandal:{'Đi học':1.6,'Đi làm':2.6,'Hẹn gặp':1,'Dự tiệc':3},hoodie:{'Đi làm':2.4,'Hẹn gặp':1.4,'Dự tiệc':4},wind:{'Đi làm':1.4,'Hẹn gặp':1.4,'Dự tiệc':3},polo:{'Dự tiệc':1.4},aodai:{'Đi học':5,'Đi làm':5,'Đi chơi':5,'Hẹn gặp':3.4,'Di chuyển':6},moc:{'Đi học':3,'Đi làm':3,'Đi chơi':2,'Hẹn gặp':1.6,'Di chuyển':5}};

/** Đủ tối để vết mưa không lộ. Quần be, quần xám nhạt thì chưa phải là tối màu. */
const deep=part=>part.tone.light<.56;
/** Bộ trái với trời: mưa mà giày sáng màu hay quần chưa đủ tối; nóng mà nhiều lớp; lạnh hay ngồi máy lạnh mà không có khoác. */
function againstSky(bottom,shoes,layer,sky){
 const pale=part=>!!part&&part.tone.light>.74;
 return !!sky.rain&&(!!bottom&&bottom.type!=='shorts'&&!deep(bottom)||pale(shoes)&&shoes.type!=='sandal')||(sky.t!==null&&sky.t!==undefined&&(sky.t>=31&&!sky.rain?!!layer:sky.t<22&&!layer))||!!sky.ac&&!layer;
}
/** Buổi cần chỉn chu mà có món quá đơn giản; áo thun nằm dưới lớp khoác lịch sự thì vẫn ổn. */
const tooPlain=(top,bottom,shoes,layer,want)=>want>=2.4&&Math.min(layer?Math.max(top.dress,layer.dress):top.dress,(bottom||top).dress,shoes.dress)<want-1.3;

/**
 * Chấm một bộ. Điểm chỉ để xếp thứ tự, không hiện ra cho người dùng.
 * `event` là dịp cần để ý hơn (đám cưới, viếng tang…), `ride` là đi xe máy, `spent` là điểm trừ cho món đã dùng ở ngày khác trong tuần đang xếp.
 * @param {any[]} parts @param {{occasion:string,sky:Sky,style?:string,liked?:Record<string,number>,history?:ReturnType<typeof clothingHistory>|null,event?:import('./clothing-events.mjs').ClothingEvent|null,who?:'nam'|'nu',ride?:boolean,spent?:Record<string,number>|null}} context
 */
function scoreOutfit(parts,{occasion,sky,style='Tất cả',liked={},history=null,event=null,who='nam',ride=false,spent=null}){
 const at=slot=>parts.find(part=>part.piece.slot===slot),top=at('top'),bottom=at('bottom'),layer=at('layer'),shoes=at('shoes'),body=[top,bottom,shoes,layer].filter(Boolean);
 let score=pairScore(top,bottom);
 // Chỉn chu vừa buổi, các món không lệch nhau quá xa.
 const [want,room]=event?.dress||DRESS[occasion]||DRESS['Đi chơi'],/** Áo hai dây, áo sát nách nằm dưới lớp khoác thì đỡ phải ngại hơn. */ease=part=>part.type==='tank'&&layer?.4:1,easy=part=>event?.easy[part.type]??(EASY[part.type]?.[occasion]||0)*ease(part);
 // Món người dùng đã ghi là “hay mặc khi” nào thì tin lời họ: đúng buổi thì coi như đủ chỉn chu, sai buổi thì lùi xuống.
 const said=part=>part?.piece.for?.length?part.piece.for.includes(occasion)?1:-1:0,trust=part=>part&&said(part)>0?{...part,dress:part.dress+(want-part.dress)*.6}:part;
 const [upper,lower,feet,outer]=[top,bottom,shoes,layer].map(trust),levels=[upper.dress,(lower||upper).dress,feet.dress,...(outer?[outer.dress]:[])],mean=levels.reduce((sum,value)=>sum+value,0)/levels.length,off=Math.abs(mean-want);
 const plain=tooPlain(upper,lower,feet,outer,want);
 score+=body.reduce((sum,part)=>sum+(said(part)>0&&!event?.easy[part.type]?.5:(said(part)<0?-1.1:0)-easy(part)),0);
 if(!event&&occasion==='Dự tiệc'&&bottom?.type==='denim')score-=1.4;
 if(bottom?.mini)score-=(occasion==='Đi làm'?1.8:0)+(sky.t!==null&&sky.t!==undefined&&sky.t<20?.9:0);
 score-=Math.max(0,off-.2)/room*2.6;score-=Math.max(0,Math.max(...levels)-Math.min(...levels)-1.5)*2;if(plain)score-=1.6;
 // Trời: tổng độ ấm gần mức cần, mưa thì né món sáng màu ở phần dưới và giày.
 const warm=body.reduce((sum,part)=>sum+part.warm,0);
 if(sky.t!==null&&sky.t!==undefined)score-=Math.abs(warm-warmth(sky.t))*(sky.t>=31?2:sky.t>=27?1.3:sky.t<22?1.5:.8);else score-=Math.abs(warm-1)*.5;
 if(sky.t!==null&&sky.t!==undefined&&sky.t<22)score-=(bottom?.type==='shorts'?3.4:0)+(shoes.type==='sandal'?1.8:0);
 if(sky.ac)score+=layer?1.6:-.8;
 // Ngồi xe máy: tà dài và váy dễ vướng, giày gót khó chống chân.
 if(ride)score-=(top.type==='aodai'?1.2:top.type==='dress'?.8:0)+(bottom&&isSkirt(bottom.piece)?bottom.mini?1.5:1.1:0)+(shoes.type==='heel'?.9:shoes.type==='sandal'?.4:0)+(layer?.type==='coat'?.6:0);
 if(spent)score-=body.reduce((sum,part)=>sum+(spent[part.piece.id]||0),0);
 const miss=againstSky(bottom,shoes,layer,sky)||!!sky.rain&&top.type==='aodai';if(miss)score-=2.2;
 const shy=part=>part&&part.tone.light>.74;
 if(sky.rain){
  // Quần short không quét gấu xuống vũng nước, dép và sandal thì mau khô: ngày mưa hai thứ này lại tiện.
  if(bottom?.type==='shorts')score+=.6;else if(shy(bottom))score-=3.4;else if(bottom&&!deep(bottom))score-=.8;
  if(shoes.type==='sandal')score+=.6;else if(shy(shoes))score-=3;else score+=.4;
  if(shoes.type==='heel')score-=1.6;if(shoes.type==='leather')score-=.6;if(layer?.type==='wind')score+=1.2;
 }
 // Màu: một món nổi trên nền trung tính là dễ mặc nhất; giày và lớp ngoài ăn nhập với phần còn lại.
 const loud=[shoes,layer].filter(Boolean).reduce((sum,part)=>sum+part.accent,0)+top.accent+(bottom?.accent||0);
 if(loud>1.15)score-=(loud-1.15)*2.6;
 if(layer)score+=Math.abs(layer.tone.light-top.tone.light)>=.12?.5:-1;
 // Áo khoác denim có cổ mặc ngoài sơ mi thành hai lớp cổ; váy đi với giày chạy hầm hố chỉ hợp khi áo cũng là đồ thể thao.
 if(layer?.type==='denim'&&(top.type==='shirt'||top.type==='polo'))score-=2;
 // Hai món jean mặc chồng nhau dễ lệch màu; hoodie phủ lên cổ sơ mi thì cộm.
 if(layer?.type==='denim'&&bottom?.type==='denim')score-=1.4;
 if(layer?.type==='hoodie'&&(top.type==='shirt'||top.type==='polo'))score-=1.6;
 // Áo da, bomber, khoác bóng chày đẹp nhất với áo trong trơn, không cổ; bốt đi với quần short thì nặng chân.
 if(['biker','bomber','varsity'].includes(layer?.type||'')&&(top.type==='shirt'||top.type==='polo'))score-=1.2;if(['biker','coat'].includes(layer?.type||'')&&top.type==='sport')score-=1;if(layer?.type==='cardigan'&&top.type==='polo')score-=.8;if(shoes.type==='boot'&&bottom?.type==='shorts')score-=1;if(shoes.type==='boot'&&sky.t!==null&&sky.t!==undefined&&sky.t>=31)score-=.8;
 if(layer?.type==='overshirt'&&top.type==='polo')score-=1;
 if((layer?.type==='hoodie'||layer?.type==='wind')&&(top.type==='dress'||shoes.type==='leather'||shoes.type==='sandal'&&!sky.rain))score-=1;
 // Áo dài đẹp nhất với giày da hoặc giày gót; sneaker chỉ khi tủ không còn đôi nào khác.
 if(top.type==='aodai'&&shoes.type!=='leather'&&shoes.type!=='heel'&&shoes.type!=='moc')score-=2.6;
 // Hai món có hoạ tiết mặc cùng lúc thì rối mắt; guốc gỗ gặp mưa thì trơn.
 if(body.filter(part=>part.piece.print).length>1)score-=2.4;if(shoes.type==='moc'&&(sky.rain||ride))score-=3;if(shoes.type==='moc'&&top.type!=='aodai')score-=1.6;
 if(shoes.type==='sport'&&top.type!=='sport'&&(!bottom||isSkirt(bottom.piece)))score-=.9;
 if(layer?.type==='vest'&&(bottom?.type==='cargo'||bottom?.type==='shorts'))score-=1.5;
 // Buổi đi lại, ngồi lâu thì giày gót lùi xuống sau.
 if(shoes.type==='heel')score-=occasion==='Đi học'||occasion==='Di chuyển'?2.4:occasion==='Đi chơi'?.8:0;
 const brown=shoes.tone.hue>=40&&shoes.tone.hue<=80&&shoes.tone.chroma>.045&&shoes.tone.light<.6;
 if(brown)score+=bottom&&bottom.tone.light<.32&&bottom.tone.chroma<.03?-.9:.4;
 // Gu: đúng gu đang chọn thì lên hẳn, gu từng ưng trong Lookbook thì nhích nhẹ.
 if(style!=='Tất cả')score+=body.filter(part=>part.tags.has(style)).length*1.1+(wearsStyle(style,parts)?2:0);
 const likes=Object.values(liked).reduce((sum,value)=>sum+value,0);
 if(likes)score+=Math.min(1.4,body.reduce((sum,part)=>sum+[...part.tags].reduce((most,tag)=>Math.max(most,liked[tag]||0),0)/likes,0)*.45);
 // Đừng lặp: áo hôm qua thì để hôm nay nghỉ, cặp áo quần trong tuần thì lùi lại, món lâu chưa dùng được nhắc tới.
 if(history){
  const last=history.gap(top.piece.id),under=bottom?history.gap(bottom.piece.id):Infinity;
  score-=last<=1?8:last===2?2.2:last===3?1.2:0;score-=under<=1?1.8:under===2?.7:0;if(layer&&history.gap(layer.piece.id)<=1)score-=.8;
  if(history.pair(top.piece.id,bottom?.piece.id||'bottom-none')<=7)score-=2.4;
  if(last>=10&&last<Infinity)score+=.8;
 }
 const judged=event?judgeEvent(event,parts,who):null;if(judged)score+=judged.score-(judged.bad?8:0);
 return {score,mean,off:Math.max(0,off-.2)/room,plain,miss,bad:!!judged?.bad};
}

/**
 * Điểm hợp của một bộ cụ thể, dùng để xếp món thay: món nào ăn nhập với phần còn lại hơn thì đứng trước.
 * @param {{selection:any,catalog:Piece[],occasion:string,sky:Sky,looks?:Look[],event?:import('./clothing-events.mjs').ClothingEvent|null,who?:'nam'|'nu',ride?:boolean}} input
 */
export function outfitFit({selection,catalog,occasion,sky,looks=[],event=null,who='nam',ride=false}){
 const pieces=effectiveClothing(selection,catalog),known=prepare(pieces,looks),parts=['top','bottom','shoes','layer'].map(slot=>pieces.find(piece=>piece.slot===slot)).filter(Boolean).map(piece=>known.get(piece.id));
 if(!parts.some(part=>part.piece.slot==='top')||!parts.some(part=>part.piece.slot==='shoes'))return -99;
 return scoreOutfit(parts,{occasion,sky,event,who,ride}).score-(clash(parts)?9:0);
}

const byId=pieces=>new Map(pieces.map(piece=>[piece.id,piece]));
const cap=text=>text.replace(/^./,letter=>letter.toUpperCase()),low=text=>text.replace(/^./,letter=>letter.toLowerCase());
const SHORT={
 'shirt-long-white':'Sơ mi trắng','tee-print-white':'Thun in hình','polo-brown':'Polo nâu','tank-white':'Áo sát nách trắng','tank-black':'Áo sát nách đen','cami-black':'Hai dây đen','cami-white':'Hai dây trắng','rib-black':'Áo gân đen','rib-white':'Áo gân trắng','sweat-grey':'Áo nỉ xám','knit-cream':'Áo len kem','knit-navy':'Áo len navy','knit-pink':'Áo len hồng','turtle-black':'Cổ lọ đen','dress-pinafore':'Váy yếm kẻ','dress-bow':'Váy đen nơ ngực',
 'wide-black':'quần xếp ly đen','wide-grey':'quần xếp ly xám','wide-beige':'quần xếp ly be','flow-black':'quần ống loe','jogger-grey':'quần nỉ xám','cargo-black':'quần túi hộp đen','cargo-camo':'quần rằn ri','skirt-leather':'chân váy da','skirt-denim':'chân váy jean','skirt-mini-black':'chân váy đen','skirt-mini-white':'chân váy trắng','skirt-tartan':'chân váy caro đỏ',
 'biker-black':'Áo da đen','leather-black':'Áo da đen','cardigan-cream':'Cardigan kem','cardigan-pink':'Cardigan hồng','cardigan-grey':'Cardigan xám','cardigan-brown':'Cardigan nâu','tweed-cream':'Áo tweed','fur-brown':'Áo lông nâu','trench-beige':'Măng tô be','varsity-navy':'Khoác bóng chày','bomber-black':'Bomber đen','bomber-olive':'Bomber rêu','vest-puffer-black':'Gile phao','vest-black':'Gile đen','blazer-check':'Blazer kẻ','blazer-black':'Blazer đen',
 'boot-black':'bốt đen','boot-lace':'bốt buộc dây','boot-tall':'bốt cao cổ','flat-cream':'giày búp bê',
 'tee-cream':'Thun trắng ngà','tee-white':'Thun trắng','tee-black':'Thun đen','tee-sky':'Thun xanh nhạt','tee-butter':'Thun vàng bơ','jersey-blue':'Áo đấu xanh','polo-navy':'Polo navy','polo-white':'Polo trắng','shirt-blue':'Sơ mi xanh','shirt-white':'Sơ mi trắng','shirt-black':'Sơ mi đen','shirt-pink':'Sơ mi hồng','ao-dai-red':'Áo dài đỏ','ao-dai-navy':'Áo dài navy','dress-blue':'Váy xanh','dress-black':'Váy đen','dress-rose':'Váy hồng',
 'shirt-stripe':'Sơ mi sọc','polo-stripe':'Polo kẻ','tee-print-black':'Áo in hình','jersey-red':'Áo đấu đỏ','jersey-green':'Áo đấu xanh lá','baby-tee-white':'Baby tee','dress-floral':'Váy hoa nhí','dress-dot':'Váy chấm bi','ao-dai-pink':'Áo dài hồng đào','ao-dai-moss':'Áo dài xanh rêu','ao-dai-maroon':'Áo dài đỏ đô',
 'jean-wide-blue':'jean rộng','jean-wide-grey':'jean ghi','jort-blue':'quần jort','skirt-plaid':'chân váy caro','skirt-long-brown':'chân váy nâu','skirt-long-silver':'chân váy lụa','flannel-red':'Khoác caro đỏ','sneaker-brown':'sneaker nâu','mary-jane-black':'giày Mary Jane','guoc-moc':'guốc mộc',
 'trouser-charcoal':'quần xám','trouser-navy':'quần navy','trouser-cream':'quần trắng ngà','trouser-khaki':'quần be','cargo-stone':'quần túi hộp','jean-blue':'quần jean xanh','jean-black':'quần jean đen','short-khaki':'quần short be','short-black':'quần short đen','short-cream':'quần short kem','short-grey':'quần short xám','skirt-charcoal':'chân váy xám','skirt-cream':'chân váy kem',
 'denim-indigo':'Khoác denim','vest-ivory':'Gile trắng ngà','vest-burgundy':'Gile đỏ','overshirt-olive':'Khoác olive','overshirt-navy':'Khoác navy','overshirt-cream':'Khoác kem','blazer-navy':'Blazer navy','blazer-cream':'Blazer kem','hoodie-grey':'Hoodie xám','hoodie-black':'Hoodie đen','wind-navy':'Khoác gió navy','wind-blue':'Khoác gió xanh',
 'sneaker-white':'sneaker trắng','sneaker-black':'sneaker đen','sneaker-silver':'sneaker bạc','sneaker-grey':'giày xám','loafer-black':'loafer đen','loafer-brown':'loafer nâu','heel-black':'giày đen','heel-cream':'giày kem','sandal-brown':'sandal nâu','slide-black':'dép đen','slide-cream':'sandal kem'
};
const KNOWN_TOP=new Set(['thun','sơ','polo','khoác','hoodie','blazer','gile','cardigan','croptop','jersey']);
const COLOUR=new Set(['trắng','đen','xám','xanh','navy','be','nâu','kem','hồng','đỏ','vàng','cam','tím','bạc','rêu','ghi','olive','denim']);
const SHADE=new Set(['ngà','kem','sữa','jean','biển','nhạt','đậm','rêu','lá','dương','navy','than','ngọc','bơ','rượu','đô','phấn','đất','tươi','cobalt','trời']);
/** Tên gọn của một món để ghép thành tên bộ. */
export function garmentShort(piece){
 if(SHORT[piece.id])return SHORT[piece.id];
 const words=piece.name.trim().split(/\s+/).map(word=>word.normalize('NFC')),low=words.map(word=>word.toLowerCase());
 // “Áo sơ mi trắng đi làm” gọi gọn là “Sơ mi trắng”: bỏ chữ “Áo” khi phần sau đã rõ là áo gì, dừng ngay sau tên màu.
 if(low[0]==='áo'&&KNOWN_TOP.has(low[1])&&words.length>2){words.shift();low.shift();}
 const at=low.findIndex((word,index)=>index>0&&COLOUR.has(word));
 const short=at<0?words:words.slice(0,at+(SHADE.has(low[at+1])?2:1));let text='';
 for(const word of short){if((text+' '+word).trim().length>20)break;text=(text+' '+word).trim();}
 return cap(text||piece.name.trim().slice(0,20));
}
/** Tên bộ đọc là hình dung ra: lớp ngoài với áo, không có lớp ngoài thì áo với phần dưới, váy liền thì váy với giày. */
export function outfitName(selection,catalog){
 const pieces=effectiveClothing(selection,catalog),at=slot=>pieces.find(piece=>piece.slot===slot),top=at('top'),bottom=at('bottom'),layer=at('layer'),shoes=at('shoes');
 if(!top)return 'Bộ của bạn';
 const first=layer||top,second=layer?top:top.kind==='dress'?shoes:bottom;
 return (cap(garmentShort(first))+(second?', '+low(garmentShort(second)):'')).slice(0,60);
}

const COUNT=['','Một','Hai','Ba','Bốn','Năm'];
/** Câu nói bộ này lấy từ đâu, đặt ngay dưới tên. */
export function outfitSource(selection,catalog,wardrobe){
 const pieces=effectiveClothing(selection,catalog),have=pieces.filter(piece=>wardrobe[piece.id]).length;
 if(have===pieces.length)return 'Cả '+COUNT[pieces.length].toLowerCase()+' món đều có trong tủ của bạn.';
 return have?'Bộ mẫu. Bạn có '+COUNT[have].toLowerCase()+' trên '+COUNT[pieces.length].toLowerCase()+' món.':'Bộ mẫu để xem cách ghép.';
}

const PLACE={'Đi học':['Thoải mái cho cả buổi học','buổi học'],'Đi làm':['Gọn gàng, vừa đủ để đi làm','ngày đi làm'],'Đi chơi':['Thoải mái, dễ đi lại cả buổi','buổi đi chơi'],'Hẹn gặp':['Chỉn chu vừa phải cho buổi gặp','buổi gặp'],'Dự tiệc':['Đủ lịch sự cho bữa tiệc','bữa tiệc'],'Di chuyển':['Rộng rãi, dễ ngồi lâu trên xe','chuyến đi']};
/** Vì sao các màu ăn nhau, nói bằng đúng thứ đang nhìn thấy. */
function colourReason(parts,top,bottom){
 const loud=parts.filter(part=>part.piece.slot!=='bag'&&part.accent>=.3),under=bottom?isSkirt(bottom.piece)?'chân váy':'quần':'',gap=bottom?top.tone.light-bottom.tone.light:0;
 if(loud.length>1)return loud.every(part=>hueGap(part.tone.hue,loud[0].tone.hue)<=35)?'Các màu gần nhau nên dịu mắt':'Nhiều màu, hợp hôm muốn nổi bật';
 if(loud.length)return 'Một món nổi, còn lại màu trầm';
 if(!bottom)return top.type==='aodai'?'Áo dài kèm quần là đủ bộ':'Một chiếc váy là đủ bộ';
 if(gap>=.28)return 'Áo sáng, '+under+' tối, nhìn gọn người';
 if(gap<=-.28)return 'Áo tối, '+under+' sáng, nhìn tươi hơn';
 return top.tone.light<.5&&bottom.tone.light<.5?'Cả bộ tối màu, nhìn liền mạch':'Toàn màu dễ đi với nhau';
}

/**
 * Tối đa ba lý do ngắn cho một bộ, việc nào đáng nói nhất đứng trước. Không khen cho có: bộ chưa hợp thì nói chưa hợp.
 * Dịp cần để ý hơn thì nói điều nên và tránh của dịp đó, kèm lời nhắc về trời khi bộ trái với trời.
 * @param {{selection:any,catalog:Piece[],occasion:string,sky:Sky,history?:ReturnType<typeof clothingHistory>|null,looks?:Look[],event?:import('./clothing-events.mjs').ClothingEvent|null,who?:'nam'|'nu',hue?:import('./clothing-hue.mjs').Hue|null}} input
 * @returns {Reason[]}
 */
export function outfitReasons({selection,catalog,occasion,sky,history=null,looks=[],event=null,who='nam',hue=null}){
 const pieces=effectiveClothing(selection,catalog),known=prepare(pieces,looks),parts=pieces.map(piece=>known.get(piece.id)),at=slot=>parts.find(part=>part.piece.slot===slot),top=at('top'),bottom=at('bottom'),layer=at('layer'),shoes=at('shoes'),out=[];
 if(!top||!shoes)return [];
 const pale=part=>part&&part.tone.light>.74,vest=layer&&isVest(layer.piece);
 if(sky.rain){
  const under=bottom?isSkirt(bottom.piece)?'chân váy':'quần':'',short=bottom?.type==='shorts',slip=shoes.type==='sandal',light=[pale(bottom)&&!short?under:'',pale(shoes)&&!slip?'giày':''].filter(Boolean),dark=[bottom&&deep(bottom)?under:'',deep(shoes)?slip?'dép':'giày':''].filter(Boolean);
  out.push(top.type==='aodai'?{icon:'warn',text:'Tà áo và ống quần dài, mưa dễ lấm'}:light.length?{icon:'warn',text:cap(light.join(', '))+' sáng màu, mưa dễ lấm'}:short?{icon:'rain',text:'Quần ngắn, đi mưa không ướt gấu'}:{icon:'rain',text:dark.length?cap(dark.join(', '))+' tối màu, đỡ lo trời mưa':'Nhớ mang ô hoặc áo mưa'});
 }else if(sky.t!==null&&sky.t!==undefined){
  if(sky.t>=31)out.push(layer?{icon:'warn',text:'Trời nóng, bỏ '+(vest?'gile':'lớp khoác')+' ra cũng đẹp'}:{icon:'hot',text:'Ít lớp, dễ chịu khi trời nóng'});
  else if(sky.t<22)out.push(layer?{icon:'cold',text:vest?'Có gile cho trời se lạnh':'Có lớp khoác cho trời se lạnh'}:{icon:'warn',text:top.type==='aodai'?'Trời lạnh, mặc áo giữ nhiệt bên trong':'Trời lạnh, mang thêm một lớp khoác'});
  else if(sky.ac)out.push(layer?{icon:'cold',text:'Có lớp khoác khi ngồi máy lạnh'}:{icon:'warn',text:'Ngồi máy lạnh nên mang thêm khoác'});
  else out.push(layer?{icon:'warm',text:'Lớp khoác cởi ra được khi ấm lên'}:{icon:'warm',text:'Mỏng vừa phải cho trời hôm nay'});
 }

 if(event){const {lines}=judgeEvent(event,parts,who),rank=line=>line.icon==='warn'?0:line.icon==='do'?2:3,sky=out.filter(line=>line.icon==='warn').map(line=>({...line,rank:1}));return [...lines.map(({icon,text})=>({icon,text,rank:rank({icon})})),...sky].sort((a,b)=>a.rank-b.rank).slice(0,3).map(({icon,text})=>({icon,text}));}
 const {off,mean,plain}=scoreOutfit(parts,{occasion,sky}),want=(DRESS[occasion]||DRESS['Đi chơi'])[0],place=PLACE[occasion]||['Hợp với buổi này','buổi này'],usual=parts.some(part=>part.piece.slot!=='bag'&&part.piece.for?.includes(occasion));
 out.push(off>1.15||plain?{icon:'warn',text:(mean<want?'Hơi đơn giản cho ':'Hơi trang trọng cho ')+place[1]}:{icon:'occasion',text:usual?'Có món bạn hay mặc khi '+low(occasion):place[0]});
 const last=history?Math.min(history.sure(top.piece.id),bottom?history.sure(bottom.piece.id):Infinity):Infinity;
 if(last>=5&&last<Infinity)out.push({icon:'again',text:last+' ngày chưa mặc'});
 // Có bảng màu riêng thì nói điều đó trước: nó đúng với chính người mặc, không phải lời khen chung.
 else out.push({icon:'colour',text:hue&&!hue.off&&hueFit(top.piece.hex,hue)?.ok?(top.type==='aodai'?'Áo dài':top.piece.kind==='dress'?'Váy':'Áo')+' đúng tông trong bảng màu của bạn':colourReason(parts,top,bottom)});
 return out.slice(0,3);
}

const NONE={layer:'layer-none',bag:'bag-none',bottom:'bottom-none'};
/**
 * Vừa chọn một chiếc áo dài để phối: đổi luôn sang đôi giày và chiếc túi hợp với nó, bỏ lớp khoác. Phần nào người dùng đang giữ thì không đụng tới.
 * @param {any} selection @param {string[]} held @param {Piece[]} catalog @param {{wardrobe?:Record<string,string>,eligible?:(piece:Piece)=>boolean}} [options]
 */
export function matchAoDai(selection,held,catalog,{wardrobe={},eligible=()=>true}={}){
 const next={...selection},free=slot=>!held.includes(slot),choices=slot=>catalog.filter(piece=>piece.slot===slot&&piece.kind!=='none'&&eligible(piece)),pick=id=>catalog.find(piece=>piece.id===id);
 if(free('layer'))next.layer=NONE.layer;
 if(free('shoes')){const best=choices('shoes').map(piece=>({piece,score:outfitFit({selection:{...next,shoes:piece.id},catalog,occasion:'Dự tiệc',sky:{t:null}})+(wardrobe[piece.id]==='ready'?1:0)})).sort((a,b)=>b.score-a.score)[0];if(best)next.shoes=best.piece.id;}
 if(free('bag'))next.bag=chooseBag(choices('bag'),'Dự tiệc',pick(next.shoes));
 return next;
}
/** Mọi cách ghép đáng xem từ một nhóm món, đã chấm điểm. Cặp áo quần được lọc trước nên tủ vài chục món vẫn tính xong ngay. */
function candidates(pieces,{looks=[],fixed={},...context}){
 const known=prepare(pieces.filter(piece=>piece.kind!=='none'),looks),of=slot=>[...known.values()].filter(part=>part.piece.slot===slot&&(!fixed[slot]||part.piece.id===fixed[slot]));
 const tops=of('top'),bottoms=of('bottom'),shoes=of('shoes'),layers=of('layer'),bags=of('bag').map(part=>part.piece),pairs=[];
 const noBottom=fixed.bottom===NONE.bottom,noLayer=fixed.layer===NONE.layer,{rule}=context,may=(top,bottom)=>!rule?.pair||rule.pair(top,bottom);
 // Cặp đã có trong bộ mẫu và món đang có trong tủ được nhích lên trước khi lọc, để danh mục dài ra cũng không làm rơi mất chúng.
 const curated=new Set(looks.map(look=>look.selection.top+'|'+look.selection.bottom)),lift=(top,bottom)=>(curated.has(top.piece.id+'|'+bottom.piece.id)?.9:0)+[top,bottom].filter(part=>context.held?.[part.piece.id]==='ready').length*1.1;
 for(const top of tops){
  if(top.piece.kind==='dress'){if((!fixed.bottom||noBottom)&&may(top,null))pairs.push([top,null,pairScore(top,null)]);continue;}
  if(!noBottom)for(const bottom of bottoms)if(may(top,bottom))pairs.push([top,bottom,pairScore(top,bottom)+lift(top,bottom)+(context.history?-(context.history.gap(top.piece.id)<=1?4:0):0)]);
 }
 pairs.sort((a,b)=>b[2]-a[2]);
 // Mỗi chiếc áo giữ lại vài phần dưới hợp nhất để không áo nào bị bỏ quên; danh mục nhiều áo thì mỗi áo ít phần dưới hơn.
 const kept=[],seen=new Map(),each=tops.length>24?4:6,most=tops.length>24?120:150;for(const pair of pairs){const n=seen.get(pair[0].piece.id)||0;if(n>=each)continue;seen.set(pair[0].piece.id,n+1);kept.push(pair);if(kept.length>=most)break;}
 const out=[],wide=shoes.length*layers.length>80,bare=!fixed.layer||noLayer;
 const judge=(top,bottom,shoe,layer)=>{
  const parts=[top,...(bottom?[bottom]:[]),shoe,...(layer?[layer]:[])],bad=clash(parts),{score,off,plain,miss,bad:wrong}=scoreOutfit(parts,context);
  return {parts,score:score-(bad?9:0),clash:bad,wrong,miss,off:plain?9:off,top,bottom,shoe,layer,bags};
 };
 const keep=item=>{if(!rule||rule.test(item.parts))out.push(item);},add=(top,bottom,shoe,layer)=>keep(judge(top,bottom,shoe,layer)),best=rows=>rows.sort((a,b)=>b.score-a.score);
 for(const [top,bottom] of kept){
  if(!wide){for(const shoe of shoes)for(const layer of [...(bare?[null]:[]),...(noLayer?[]:layers)])add(top,bottom,shoe,layer);continue;}
  // Tủ rất nhiều giày và áo khoác: tìm sáu đôi giày hợp với cặp áo quần, thử mọi lớp khoác với đôi hợp nhất rồi chỉ giữ bảy lớp cho năm đôi còn lại, để máy yếu vẫn ra bộ ngay.
  const plain=best(shoes.map(shoe=>judge(top,bottom,shoe,null)));if(bare)plain.forEach(keep);if(noLayer||!plain.length)continue;
  const [lead,...rest]=plain.slice(0,6).map(item=>item.shoe),coats=best(layers.map(layer=>judge(top,bottom,lead,layer))).slice(0,7);coats.forEach(keep);
  for(const shoe of rest)for(const {layer} of coats)add(top,bottom,shoe,layer);
 }
 // Bộ mẫu có đủ món thì luôn được xét, kể cả khi cặp áo quần hay đôi giày của nó rớt ở vòng lọc.
 const have=new Set(out.map(itemKey)),one=(slot,none)=>selection=>selection[slot]===none?fixed[slot]&&fixed[slot]!==none?undefined:null:fixed[slot]&&fixed[slot]!==selection[slot]?undefined:known.get(selection[slot]),pick={top:one('top'),bottom:one('bottom',NONE.bottom),layer:one('layer',NONE.layer),shoe:one('shoes')};
 for(const {selection} of looks){const top=pick.top(selection),bottom=pick.bottom(selection),layer=pick.layer(selection),shoe=pick.shoe(selection);if(top&&shoe&&bottom!==undefined&&layer!==undefined&&may(top,bottom)&&!have.has(itemKey({top,bottom,layer,shoe})))add(top,bottom,shoe,layer);}
 return out;
}
const itemKey=item=>[item.top.piece.id,item.bottom?.piece.id||NONE.bottom,item.layer?.piece.id||NONE.layer,item.shoe.piece.id].join('.');
/** Cùng áo, cùng phần dưới, cùng lớp ngoài thì coi là một bộ, dù khác đôi giày. */
const sameBody=item=>[item.top.piece.id,item.bottom?.piece.id,item.layer?.piece.id].join('.');
const toSelection=(item,occasion,fixed={},event=null)=>({top:item.top.piece.id,bottom:item.bottom?.piece.id||NONE.bottom,layer:item.layer?.piece.id||NONE.layer,shoes:item.shoe.piece.id,bag:fixed.bag||chooseBag(item.bags,occasion,item.shoe.piece,event)});
/** Bộ nhìn ra ngay là đồ nam hay đồ nữ: có bộ mẫu riêng, hoặc có áo, phần dưới, lớp ngoài chỉ thuộc một bên. */
const sided=item=>!!item.look||[item.top,item.bottom,item.layer].some(part=>!!part?.piece.who);
export const outfitKey=selection=>['top','bottom','layer','shoes'].map(slot=>selection[slot]).join('.');

/**
 * Các bộ hợp nhất với buổi và trời, mỗi bộ một vẻ khác nhau. Mặc định chỉ lấy món đang sẵn sàng trong tủ;
 * `sample` thì ghép từ món mẫu (tủ chưa đủ đồ), món đã có trong tủ được ưu tiên và món đang giặt bị đẩy xuống.
 * `lead` là những bộ mẫu có người mặc thật, đáng đứng trước khi hợp.
 * @param {{catalog:Piece[],wardrobe:Record<string,string>,occasion:string,sky:Sky,style?:string,looks?:Look[],pins?:string[],boards?:any[],wears?:any[],day:string,limit?:number,sample?:boolean,lead?:string[],event?:import('./clothing-events.mjs').ClothingEvent|null,who?:'nam'|'nu',ride?:boolean,spent?:Record<string,number>|null,must?:string,rule?:{pair?:(top:any,bottom:any)=>boolean,test:(parts:any[])=>boolean}|null,hue?:import('./clothing-hue.mjs').Hue|null}} input `must` là món phải có mặt trong mọi bộ, `rule` là công thức phối mà bộ nào cũng phải đúng, `hue` là bảng màu người dùng tự chọn.
 * @returns {{id:string,selection:any,exact:boolean,title:string,reasons:Reason[],look:Look|null,mine:boolean,score:number}[]}
 */
export function suggestOutfits({catalog,wardrobe,occasion,sky,style='Tất cả',looks=[],pins=[],boards=[],wears=[],day,limit=8,sample=false,lead=[],event=null,who='nam',ride=false,spent=null,must='',rule=null,hue=null}){
 const pool=catalog.filter(piece=>piece.kind!=='none'&&(sample?!piece.id.startsWith('own-'):wardrobe[piece.id]==='ready')),has=test=>pool.some(test);
 if(!has(piece=>piece.slot==='shoes')||!has(piece=>piece.kind==='dress')&&(!has(piece=>piece.slot==='top')||!has(piece=>piece.slot==='bottom')))return [];
 const history=clothingHistory({boards,wears,day}),liked={};for(const look of looks)if(pins.includes(look.id))liked[look.style]=(liked[look.style]||0)+1;
 const need=must&&pool.find(piece=>piece.id===must);if(must&&!need)return [];
 const all=candidates(pool,{looks,occasion,sky,style,liked,history,event,who,ride,spent,rule,held:sample?wardrobe:null,fixed:need?{[need.slot]:need.id}:{}}),curated=new Map(looks.map(look=>[outfitKey(look.selection),look]));
 for(const item of all){
  item.key=itemKey(item);item.look=curated.get(item.key);const look=item.look;
  // Bộ mẫu của buổi khác thì chỉ mượn cách ghép, không mượn tên, để tên và lời giới thiệu luôn đúng với buổi đang hỏi.
  if(look&&(event||!look.occasions.includes(occasion)||look.says&&look.says!==occasion&&look.says!=='Hẹn gặp'))item.look=undefined;
  // Mỗi ngày một chút ngẫu nhiên cho cách ghép; đôi giày thì gần như theo đúng luật.
  item.score+=chance(day+sameBody(item))+chance(day+item.key)*.3+(item.look?1.4:0)+(item.look&&pins.includes(item.look.id)?1:0)+hueScore(item.parts.map(part=>part.piece),hue);
  if(sample){for(const part of item.parts)item.score+=wardrobe[part.piece.id]==='ready'?1.7:wardrobe[part.piece.id]==='laundry'?-2.4:0;if(item.look)item.score+=lead.includes(item.look.id)?2.2:1.4;if(sided(item))item.score+=1.6;}
  // Đã chọn một gu thì bộ mẫu của đúng gu đó được nhích lên, bộ mẫu của gu khác lùi xuống, để nhìn ra ngay là gu nào.
  if(style!=='Tất cả'&&item.look)item.score+=item.look.style===style?2:-1.6;
  item.exact=!item.clash&&!item.wrong&&item.off<=1.15&&(style==='Tất cả'||item.look?.style===style||wearsStyle(style,item.parts));
 }
 all.sort((a,b)=>Number(b.exact)-Number(a.exact)||b.score-a.score);
 const out=[],near=all.slice(0,400),used=new Set();
 while(out.length<limit&&near.length){
  let best=-1,most=-Infinity;
  for(let i=0;i<near.length;i++){
   const item=near[i];if(used.has(sameBody(item)))continue;
   let value=item.score+(item.exact?0:-6);
   for(const chosen of out){if(chosen.item.top===item.top)value-=item.top.piece.kind==='dress'?4:3.4;if(chosen.item.bottom&&chosen.item.bottom===item.bottom)value-=1.5;if(chosen.item.top===item.top&&chosen.item.bottom===item.bottom)value-=3;if(chosen.item.layer&&chosen.item.layer===item.layer)value-=.9;}
   // Giày lặp lại thì chỉ nhường một chút, để bộ đứng sau không phải nhận đôi giày kém hợp.
   if(out.some(chosen=>chosen.item.shoe===item.shoe))value-=.4;
   if(value>most){most=value;best=i;}
  }
  if(best<0||out.length&&most<out[0].item.score-13)break;
  const [item]=near.splice(best,1);used.add(sameBody(item));
  // Bộ mẫu có sẵn thì giữ đúng chiếc túi của nó (nếu túi cũng đang có), bộ ghép mới thì chọn túi theo buổi.
  const own=item.look?.selection.bag,bag=own&&(own===NONE.bag||item.bags.some(piece=>piece.id===own))?own:'',selection=toSelection(item,occasion,bag?{bag}:{},event);
  // Tên bộ mẫu có nhắc chiếc túi thì chỉ dùng khi đúng là chiếc túi đó.
  const called=item.look&&(selection.bag===own||!/túi|balo/iu.test(item.look.title))?item.look.title:'';
  out.push({item,id:item.look?.id||'ghep-'+item.key,selection,exact:item.exact,title:called||outfitName(selection,catalog),reasons:outfitReasons({selection,catalog,occasion,sky,history,looks,event,who,hue}),look:item.look||null,mine:!sample,score:item.score});
 }
 // Những bộ ngang tài thay nhau đứng đầu theo ngày, nên mở trang mỗi sáng là một bộ khác; trong ngày thì giữ nguyên.
 const held=item=>item.parts.filter(part=>wardrobe[part.piece.id]==='ready').length,head=out[0]?.item,even=out.flatMap((row,index)=>row.exact&&row.item.miss===head.miss&&(!sample||sided(row.item)===sided(head)&&held(row.item)>=held(head))&&row.item.score>=head.score-(sample?3.6:2)?[index]:[]),first=even.length>1?out.splice(even[dayNumber(day)%even.length],1):[];
 return [...first,...out].map(row=>{const kept={...row};delete kept.item;return kept;});
}

/**
 * Mọi cách ghép áo, phần dưới và giày của một nhóm món, chấm cho từng buổi. `fine` là bộ mặc được thật: không phạm luật, đúng mức chỉn chu, màu ăn nhau.
 * Dùng để đếm bộ khi thử một món định mua và để xếp vali. `layers` thì xét thêm từng lớp khoác.
 * @param {{catalog:Piece[],must?:string,occasions:string[],sky:Sky,looks?:Look[],who?:'nam'|'nu',layers?:boolean}} input
 * @returns {{key:string,selection:any,occasion:string,score:number,fine:boolean}[]}
 */
export function pairOutfits({catalog,must='',occasions,sky,looks=[],who='nam',layers=false}){
 const known=prepare(catalog.filter(piece=>piece.kind!=='none'),looks),need=must?known.get(must):null,of=slot=>need?.piece.slot===slot?[need]:[...known.values()].filter(part=>part.piece.slot===slot),outer=need?.piece.slot==='layer'?[need]:layers?[null,...of('layer')]:[null],out=[];
 for(const top of of('top'))for(const bottom of top.piece.kind==='dress'?need?.piece.slot==='bottom'?[]:[null]:of('bottom'))for(const shoe of of('shoes'))for(const layer of outer){
  const parts=[top,...(bottom?[bottom]:[]),shoe,...(layer?[layer]:[])];if(clash(parts))continue;
  const key=itemKey({top,bottom,layer,shoe}),selection={top:top.piece.id,bottom:bottom?.piece.id||NONE.bottom,layer:layer?.piece.id||NONE.layer,shoes:shoe.piece.id,bag:NONE.bag};
  for(const occasion of occasions){const {score,off,plain}=scoreOutfit(parts,{occasion,sky,who});out.push({key,selection,occasion,score,fine:!plain&&off<=.9&&score>=FINE});}
 }
 return out;
}
// Dưới mức này thì các món còn chỏi nhau: tính là ghép được nhưng chưa đáng mặc.
const FINE=-.6;

/**
 * Món thay cho một món chưa mặc được trong bộ đã chọn: vẫn hợp với các món còn lại.
 * @param {{selection:any,slot:string,catalog:Piece[],wardrobe:Record<string,string>,occasion:string,sky:Sky,looks?:Look[],event?:import('./clothing-events.mjs').ClothingEvent|null,who?:'nam'|'nu',ride?:boolean}} input
 * @returns {Piece|null}
 */
export function swapForReady({selection,slot,catalog,wardrobe,occasion,sky,looks=[],event=null,who='nam',ride=false}){
 const current=byId(catalog),fixed=Object.fromEntries(['top','bottom','layer','shoes'].filter(other=>other!==slot).map(other=>[other,selection[other]]));
 const pool=[...effectiveClothing(selection,catalog).filter(piece=>piece.slot!==slot&&piece.slot!=='bag'),...catalog.filter(piece=>piece.slot===slot&&piece.id!==selection[slot]&&wardrobe[piece.id]==='ready'&&(slot!=='top'||(piece.kind==='dress')===(current.get(selection.top)?.kind==='dress')))];
 const best=candidates(pool,{looks,fixed,occasion,sky,event,who,ride}).filter(item=>!item.clash).sort((a,b)=>b.score-a.score)[0];
 return best?current.get(best[slot==='shoes'?'shoe':slot]?.piece.id)||null:null;
}

/**
 * Nút Trộn: vẫn bất ngờ nhưng chỉ bốc trong những cách ghép ăn nhập, giữ nguyên món đang khóa.
 * @param {{selection:any,locked?:string[],catalog:Piece[],wardrobe?:Record<string,string>,onlyOwned?:boolean,occasion?:string,sky?:Sky,looks?:Look[],random?:()=>number}} input
 * @returns {{ok:boolean,selection:any,missing:string[]}}
 */
export function mixClothing({selection,locked=[],catalog,wardrobe={},onlyOwned=false,occasion='Đi chơi',sky={t:null},looks=[],random=Math.random}){
 const pieces=catalog.filter(piece=>piece.kind==='none'||!onlyOwned||wardrobe[piece.id]==='ready'),at=byId(catalog);
 if(onlyOwned){const blocked=locked.filter(slot=>at.get(selection[slot])?.kind!=='none'&&wardrobe[selection[slot]]!=='ready');if(blocked.length)return {ok:false,selection:{...selection},missing:blocked};}
 const fixed=Object.fromEntries(locked.map(slot=>[slot,selection[slot]])),real=pieces.filter(piece=>piece.kind!=='none'),has=slot=>real.some(piece=>piece.slot===slot&&(!fixed[slot]||piece.id===fixed[slot])),dress=real.some(piece=>piece.kind==='dress'&&(!fixed.top||piece.id===fixed.top));
 const missing=[...(has('top')?[]:['top']),...(has('bottom')||dress||fixed.bottom===NONE.bottom?[]:['bottom']),...(has('shoes')?[]:['shoes'])];
 if(missing.length)return {ok:false,selection:{...selection},missing};
 const all=candidates(real,{looks,fixed,occasion,sky}).sort((a,b)=>b.score-a.score),now=outfitKey(selection),good=all.filter(item=>!item.clash&&itemKey(item)!==now);
 const pool=(good.length?good:all.filter(item=>itemKey(item)!==now)).slice(0,Math.max(12,Math.ceil(good.length*.35)));
 const bags=locked.includes('bag')?[]:[...real.filter(piece=>piece.slot==='bag').map(piece=>piece.id),NONE.bag];
 if(!pool.length){
  // Mọi phần chính đã khóa: chỉ còn túi để đổi.
  const others=bags.filter(id=>id!==selection.bag);if(!others.length)return {ok:true,selection:{...selection},missing:[]};
  return {ok:true,selection:{...selection,bag:others[Math.floor(Math.min(.999999,random())*others.length)]},missing:[]};
 }
 // Đổi hẳn áo hoặc phần dưới trước, để bấm Trộn là thấy khác ngay.
 const fresh=pool.filter(item=>(locked.includes('top')||item.top.piece.id!==selection.top)&&(locked.includes('bottom')||(item.bottom?.piece.id||NONE.bottom)!==selection.bottom)),from=fresh.length?fresh:pool,pick=from[Math.floor(Math.max(0,Math.min(.999999,random()))*from.length)];
 const next=toSelection(pick,occasion,fixed);
 return {ok:clothingReady(next,pieces.some(piece=>piece.id===next.bag)?pieces:catalog),selection:next,missing:[]};
}

/**
 * Thêm món nào thì có thêm nhiều bộ nhất; dùng ở thanh đếm của Điểm danh.
 * @param {{tops:number,dresses:number,bottoms:number,shoes:number}} have
 * @returns {{total:number,slot:string,next:number}}
 */
export function nextBestSlot({tops,dresses,bottoms,shoes}){
 const count=(a=tops,b=bottoms,c=shoes)=>(a*b+dresses)*c,total=count();
 const best=[{slot:'bottom',next:count(tops,bottoms+1)},{slot:'shoes',next:count(tops,bottoms,shoes+1)},{slot:'top',next:count(tops+1)}].sort((a,b)=>b.next-a.next)[0];
 return {total,slot:best.next>total?best.slot:'',next:best.next};
}

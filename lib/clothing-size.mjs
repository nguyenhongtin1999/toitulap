// Thẻ số đo của bạn: số đo món đang vừa nhất, đọc bảng size shop đưa (dán chữ hay gõ tay) rồi nói size nào gần nhất, lệch mấy phân.
// Mọi thứ tính ngay trên máy. Cách đo và chữ A, B, C, D theo đúng bài “Đo đồ đang vừa để mua online” trong Cẩm nang.

/** @typedef {'ao'|'quan'|'giay'} SizeType */
/** @typedef {{id:string,name:string,say:string,least:number,most:number,weight:number,tight:number,more:string,less:string,round?:number}} SizePart `round` là từ số này trở lên thì chắc là số vòng, chia đôi mới bằng số đo phẳng. */

/** @type {Record<SizeType,{title:string,mine:string,thing:string,parts:SizePart[]}>} */
export const SIZE_TYPES={
 ao:{title:'Áo',mine:'Áo vừa nhất của bạn',thing:'chiếc áo bạn đang thích',parts:[
  {id:'a',name:'Ngực',say:'ngang ngực',least:25,most:90,weight:1,tight:1.6,more:'rộng hơn',less:'chật hơn',round:74},
  {id:'b',name:'Dài áo',say:'dài áo',least:30,most:150,weight:.5,tight:1.2,more:'dài hơn',less:'ngắn hơn'},
  {id:'c',name:'Vai',say:'ngang vai',least:25,most:80,weight:.85,tight:1.4,more:'rộng hơn',less:'hẹp hơn'},
  {id:'d',name:'Dài tay',say:'dài tay',least:4,most:90,weight:.4,tight:1.1,more:'dài hơn',less:'ngắn hơn'}]},
 quan:{title:'Quần',mine:'Quần vừa nhất của bạn',thing:'chiếc quần bạn đang thích',parts:[
  {id:'a',name:'Cạp',say:'ngang cạp',least:20,most:75,weight:1,tight:1.7,more:'rộng hơn',less:'chật hơn',round:56},
  {id:'b',name:'Mông',say:'ngang mông',least:30,most:90,weight:.95,tight:1.6,more:'rộng hơn',less:'chật hơn',round:72},
  {id:'c',name:'Đáy',say:'đáy',least:12,most:50,weight:.4,tight:1.3,more:'dài hơn',less:'ngắn hơn'},
  {id:'d',name:'Dài trong',say:'dài trong',least:5,most:100,weight:.4,tight:1.2,more:'dài hơn',less:'ngắn hơn'}]},
 giay:{title:'Giày',mine:'Bàn chân của bạn',thing:'bàn chân của bạn',parts:[
  {id:'a',name:'Dài chân',say:'dài chân',least:12,most:34,weight:1,tight:2,more:'dài hơn',less:'ngắn hơn'}]}
};
/** Shop hay ghi chiều dài cả chiếc quần; bằng đáy cộng dài trong, nên vẫn so được với hai số của bạn. */
const OUTSIDE={id:'e',name:'Dài quần',say:'dài quần',least:20,most:130,weight:.4,tight:1.2,more:'dài hơn',less:'ngắn hơn'};
/** @param {SizeType} type @returns {SizePart[]} */
export const sizeParts=type=>type==='quan'?[...SIZE_TYPES.quan.parts,OUTSIDE]:SIZE_TYPES[type].parts;
const half=value=>Math.round(value*10)/10;
/** Số đo gõ vào: nhận dấu phẩy, bỏ số vô lý. @returns {number|null} */
export function sizeNumber(text,part){const value=Number(String(text).trim().replace(',','.'));return String(text).trim()&&Number.isFinite(value)&&value>=part.least&&value<=part.most?half(value):null;}
export const sizeText=value=>String(half(value)).replace('.',',');

/** Số vòng thì chia đôi thành số đo phẳng, như cách đo trong Cẩm nang. */
const flat=(value,part)=>part.round&&value>=part.round?value/2:value;
/** Gõ nhầm số vòng vào ô số đo phẳng: đổi hộ. @returns {number|null} */
export function sizeFlat(text,part){const value=Number(String(text).trim().replace(',','.'));if(!part.round||!Number.isFinite(value)||value<part.round)return null;const number=half(value/2);return number>=part.least&&number<=part.most?number:null;}
/** Bảng gõ tay: mỗi cột một size, mỗi hàng một số đo. @param {SizeType} type @param {string[]} names @param {Record<string,string[]>} cells */
export function gridSizes(type,names,cells){
 return names.flatMap((name,index)=>{const parts=Object.fromEntries(sizeParts(type).flatMap(part=>{const text=cells[part.id]?.[index]||'',number=sizeFlat(text,part)??sizeNumber(text,part);return number===null?[]:[[part.id,number]];}));return name.trim()&&Object.keys(parts).length?[{name:name.trim().slice(0,12),parts}]:[];});
}

/** @typedef {Partial<Record<SizeType,Record<string,number>>>} SizeCard */
/** Thẻ số đo đọc lại từ máy: chỉ nhận đúng các ô đã biết và số hợp lý. @returns {SizeCard|null} */
export function readSizeCard(value){
 if(!value||typeof value!=='object')return null;const card=/** @type {SizeCard} */({});
 for(const type of /** @type {SizeType[]} */(Object.keys(SIZE_TYPES))){const row=value[type];if(!row||typeof row!=='object')continue;const kept=Object.fromEntries(SIZE_TYPES[type].parts.flatMap(part=>{const number=typeof row[part.id]==='number'?sizeNumber(row[part.id],part):null;return number===null?[]:[[part.id,number]];}));if(Object.keys(kept).length)card[type]=kept;}
 return Object.keys(card).length?card:null;
}
const mineOf=(type,mine)=>type==='quan'&&mine.c&&mine.d?{...mine,e:half(mine.c+mine.d)}:mine;

const plain=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const SIZE='(?:free ?size|[2-6]xl|x{1,4}l|x{1,3}s|s|m|l|f|\\d{2}(?:[.,]5)?)',SIZE_ONLY=new RegExp('^(?:size|sz|co)?\\s*[:.]?\\s*('+SIZE+')\\s*(?:\\([^)]*\\))?\\s*[:.\\-]?$'),SIZE_FIRST=new RegExp('^(?:[-•*+.]\\s*)?(?:size|sz|co)?\\s*[:.]?\\s*('+SIZE+')(?=$|[\\s:.,;(=\\-|])');
/** Nhãn của một cột số đo; `skip` là cột có thật nhưng không dùng để so. */
const WORDS=/** @type {Record<SizeType,[RegExp,string][]>} */({
 ao:[[/can nang|\bkg\b|chieu cao|\bcao\b|nguoi mac|tuoi|\bco ao\b|vong co|\beo\b|\blung\b|bung|\bhong\b|\bmong\b|\bbap\b|\blai\b|\bgau\b|nach/,'skip'],[/\btay\b|sleeve|\bt$/,'d'],[/\bvai\b|shoulder|\bv$/,'c'],[/nguc|\brong\b|be ngang|\bngang\b|vong 1|\bv1\b|chest|bust|width|\br$/,'a'],[/\bdai\b|length|\bd$/,'b']],
 quan:[[/can nang|\bkg\b|chieu cao|\bcao\b|nguoi mac|tuoi|\bdui\b|\bong\b|\bgau\b|\blai\b|thigh|hem|\bgoi\b/,'skip'],[/\bmong\b|\bhong\b|vong 3|\bv3\b|hip|seat/,'b'],[/\bcap\b|\beo\b|\blung\b|\bbung\b|vong 2|\bv2\b|waist/,'a'],[/\bday\b|\brise\b|dang quan/,'c'],[/dai trong|trong ong|inseam/,'d'],[/\bdai\b|length|outseam/,'e']],
 giay:[[/can nang|\bkg\b|\brong\b|be ngang|\bus\b|\buk\b|\beu\b|\bjp\b/,'skip'],[/\bdai\b|\bcm\b|\bchan\b|\blot\b|insole|length|\bmm\b/,'a']]
});
const labelOf=(type,text)=>{const clean=plain(text).trim().replace(/[\s:.=\-(]+$/,'');for(const [test,id] of WORDS[type])if(test.test(clean))return id;return '';};
const SIZEWORD=/^(?:size|sz|co|bang size|kich co|kich thuoc)\b/;
/** Mọi con số trong một đoạn, bỏ cân nặng và chiều cao người mặc. */
function numbersIn(text){
 const clean=plain(text).replace(/\b1\s?m\s?\d{0,2}\b/g,' ').replace(/(\d)\s*(?:~|–|—|−|-|den|toi)\s*(?=\d)/g,'$1-'),found=[];
 for(const match of clean.matchAll(/(\d+(?:[.,]\d+)?)(?:-(\d+(?:[.,]\d+)?))?\s*(kg|mm|cm|inches|inch|in\b|")?/g)){
  const [all,first,last,unit]=match,scale=unit==='mm'?.1:unit&&/^(?:in|")/.test(unit)?2.54:1,low=Number(first.replace(',','.'))*scale,high=last?Number(last.replace(',','.'))*scale:low;
  found.push({at:match.index,end:match.index+all.length,low,high,skip:unit==='kg'});
 }
 return {clean,found};
}
/** Hàng tên size: toàn chữ (M L XL), hoặc toàn số tăng dần đều (28 29 30) với quần và giày. */
function headOf(type,words){
 const list=SIZEWORD.test(words[0]||'')&&!SIZE_ONLY.test(words[0])?words.slice(1):words,names=list.map(word=>word.match(SIZE_ONLY)?.[1]);if(names.length<2||!names.every(Boolean))return null;
 const numbers=names.map(name=>Number(name.replace(',','.')));return names.every(name=>/[a-z]/.test(name))||type!=='ao'&&numbers.every((value,index)=>value>=22&&value<=50&&(!index||value>numbers[index-1]&&value-numbers[index-1]<=2))?names:null;
}
const cellsOf=line=>(/[\t|;]/.test(line)?line.split(/[\t|;]+/):line.split(/\s{2,}/)).map(cell=>cell.trim()).filter(Boolean);
/**
 * Tách hàng tiêu đề viết liền một mạch thành từng nhãn. “Dài Rộng Vai” có thể là ba cột hay hai (“rộng vai”),
 * nên giữ cả hai cách đọc rồi chọn cách khớp với số cột có số.
 */
const HEAD={ao:[/(can nang|chieu cao|cao|vong co|vong eo|vong mong|vong hong|ngang nguc|vong nguc|rong nguc|nguc|be ngang|rong ao|rong vai|ngang vai|vai|ngang|rong|dai tay|tay ao|tay|dai ao|chieu dai|dai)/g,/(can nang|chieu cao|cao|vong co|vong eo|vong mong|vong hong|ngang nguc|vong nguc|rong nguc|nguc|be ngang|vai|ngang|rong|tay|dai)/g],
 quan:[/(can nang|chieu cao|cao|vong eo|vong bung|vong cap|ngang cap|cap|eo|lung|bung|vong mong|ngang mong|mong|hong|vong dui|dui|ong|day|dai trong|dai quan|chieu dai|dai)/g],giay:[/(chieu dai|dai chan|dai|chieu rong|rong|us|uk|eu|cm)/g]};

/**
 * Đọc bảng size người dùng dán vào. Nhận ba kiểu hay gặp: mỗi dòng một size có kèm nhãn, bảng có hàng tiêu đề, và bảng xoay ngang.
 * @param {string} text @param {SizeType} type
 * @returns {{sizes:{name:string,parts:Record<string,number>}[],body:boolean,lot:boolean}} `body` là bảng ghi số đo người, không phải số đo món đồ; `lot` là số đo lót trong của giày
 */
export function readSizeTable(text,type){
 const known=Object.fromEntries(sizeParts(type).map(part=>[part.id,part])),rows=new Map(),spans=/** @type {Set<string>} */(new Set());let weights=false,rounds=false;
 const put=(name,id,low,high)=>{
  const part=known[id];if(!part)return;if(high>low)spans.add(id);const middle=(low+high)/2,value=flat(middle,part);if(value!==middle)rounds=true;if(value<part.least||value>part.most)return;
  const key=name.toUpperCase().replace(/^F$|^FREE ?SIZE$/,'Free size');if(!rows.has(key))rows.set(key,{});const row=rows.get(key);if(!(id in row))row[id]=half(value);
 };
 const source=text.replace(/\u00a0/g,' ').replace(/-+>|→|=>/g,':').replace(/\r/g,''),whole=plain(source);weights=/\d\s*kg\b|can nang|chieu cao/.test(whole);
 // Vài shop viết liền mọi size trên một dòng: cắt trước mỗi chữ “size”.
 let lines=source.split('\n').flatMap(line=>{const count=(plain(line).match(new RegExp('\\bsize\\s*[:.]?\\s*'+SIZE+'\\b','g'))||[]).length;return count>1?line.split(/(?=\bsize\s*[:.]?\s*(?:\d{2}|[xsmlf2-6]))/i):[line];}).map(line=>line.trim()).filter(Boolean);
 // Chép bảng từ trang web trên điện thoại hay ra mỗi ô một dòng: ghép lại thành hàng.
 const single=lines.filter(line=>cellsOf(line).length<2&&numbersIn(line).found.length<2&&line.length<24);
 if(lines.length>=6&&single.length===lines.length){
  const first=lines.findIndex(line=>SIZE_ONLY.test(plain(line))&&!SIZEWORD.test(plain(line).replace(SIZE_ONLY,''))),head=lines.slice(0,first);
  if(first>=2&&head.every(line=>!numbersIn(line).found.length)){const wide=head.length,joined=[head.join('\t')];for(let at=first;at<lines.length;at+=wide)joined.push(lines.slice(at,at+wide).join('\t'));lines=joined;}
 }
 let columns=/** @type {string[][]|null} */(null),across=/** @type {string[]|null} */(null);
 for(const line of lines){
  const clean=plain(line),cells=cellsOf(line),{found}=numbersIn(line),names=headOf(type,cells.length>1?cells.map(plain):clean.split(/[\s,/|]+/).filter(Boolean));
  // Hàng chỉ gồm tên size: bảng xoay ngang, mỗi hàng sau là một số đo.
  if(names){across=names;columns=null;continue;}
  const start=clean.match(SIZE_FIRST),named=start&&!labelOf(type,line.slice(0,start[0].length));
  if(across&&!(named&&labelOf(type,line.slice(start[0].length)))){
   const id=labelOf(type,line.slice(0,found[0]?.at??line.length)),values=found.filter(item=>!item.skip);
   if(id&&values.length>=across.length){if(id!=='skip')across.forEach((name,index)=>put(name,id,values[index].low,values[index].high));continue;}
  }
  // Hàng tiêu đề: có nhãn mà không có số.
  if(!found.length){const ways=(cells.length>1?[cells]:HEAD[type].map(test=>[...clean.matchAll(test)].map(match=>match[0]))).map(parts=>parts.filter(part=>!SIZEWORD.test(plain(part))).map(part=>labelOf(type,part)||'skip')).filter(ids=>ids.some(id=>id!=='skip'));if(ways.length){columns=ways;across=null;}continue;}
  if(!named)continue;const name=start[1],rest=line.slice(start[0].length),{clean:tail,found:values}=numbersIn(rest);let labelled=false;
  values.forEach((item,index)=>{
   if(item.skip)return;const before=tail.slice(index?values[index-1].end:0,item.at),after=tail.slice(item.end,values[index+1]?.at??tail.length),id=labelOf(type,before)||(!/[a-z]/.test(before)&&!columns?labelOf(type,after):'');
   if(id){labelled=true;if(id!=='skip')put(name,id,item.low,item.high);}
  });
  if(!labelled&&columns){
   // Cột cân nặng hay chiều cao có khi không ra số nào đọc được, nên thử khớp cả hàng trước rồi mới khớp riêng các cột cần.
   const whole=columns.find(ids=>ids.length===values.length),part=whole?null:columns.map(ids=>ids.filter(id=>id!=='skip')).find(ids=>ids.length===values.length);
   (whole||part||[]).forEach((id,index)=>id!=='skip'&&!values[index].skip&&put(name,id,values[index].low,values[index].high));
  }
  else if(!labelled&&type==='giay'&&values.length)put(name,'a',values.at(-1).low,values.at(-1).high);
 }
 const sizes=[...rows].map(([name,parts])=>({name,parts})),main=sizeParts(type)[0].id,only=sizes.every(size=>Object.keys(size.parts).every(id=>id==='a'||id==='b'&&type==='quan'));
 // Số ghi theo khoảng (92 đến 96), hoặc chỉ có vòng ngực kèm cân nặng, là số đo người chứ không phải số đo áo.
 const body=type!=='giay'&&(spans.has(main)||!sizes.length&&weights||type==='ao'&&rounds&&weights&&only||type==='quan'&&weights&&/\bbung\b/.test(whole));
 return {sizes:sizes.filter(size=>Object.keys(size.parts).length).slice(0,10),body,lot:type==='giay'&&/\blot\b|insole|trong giay|long giay/.test(whole)};
}

/**
 * Size nào gần món đang thích nhất. Chật được tính nặng hơn rộng, vì chỗ chật khó nới.
 * @param {{type:SizeType,mine:Record<string,number>,sizes:{name:string,parts:Record<string,number>}[],lot?:boolean}} input `lot` là số của shop đo ở lót trong giày
 */
export function pickSize({type,mine,sizes,lot=false}){
 const have=mineOf(type,mine),parts=sizeParts(type);
 const rows=sizes.map(size=>{
  const diffs=/** @type {{part:SizePart,gap:number}[]} */(parts.flatMap(part=>part.id in size.parts&&part.id in have&&!(part.id==='e'&&'d' in size.parts)?[{part,gap:half(size.parts[part.id]-have[part.id])}]:[]));
  if(type==='giay'&&diffs[0]){const room=diffs[0].gap,miss=lot?room-1.15:room;return {name:size.name,parts:size.parts,diffs,cost:lot?room<.6?9-room:Math.abs(miss):room<-.15?9-room:room};}
  const sum=diffs.reduce((total,{part})=>total+part.weight,0);return {name:size.name,parts:size.parts,diffs,/* Bình phương để một chỗ lệch hẳn (ngực rộng 6 cm) bị tính nặng hơn vài chỗ lệch chút ít. */cost:sum?Math.sqrt(diffs.reduce((total,{part,gap})=>total+part.weight*gap*gap*(gap<0?part.tight:1),0)/sum):Infinity};
 }).filter(row=>row.diffs.length),order=[...rows].sort((a,b)=>a.cost-b.cost);
 return {rows,best:order[0]||null,next:order[1]&&order[1].cost-order[0].cost<.45?order[1]:null};
}
const cm=value=>sizeText(Math.abs(value))+' cm';
/** Kết luận bằng lời: chọn size nào, lệch chỗ nào nhiều nhất. Không size nào gần thì nói thẳng. @param {SizeType} type @param {NonNullable<ReturnType<typeof pickSize>['best']>} best */
export function sizeSay(type,best,lot=false){
 if(type==='giay'){
  const room=best.diffs[0].gap;if(lot)return room<.6?{head:'Size '+best.name+' vẫn chật.',text:room<=0?'Lót giày ngắn hơn bàn chân bạn '+cm(room)+'.':'Mũi giày chỉ còn hở '+cm(room)+', nên chừa khoảng 1 cm.'}:{head:(room>2?'Gần nhất là ':'Chọn ')+best.name+'.',text:'Mũi giày còn hở '+cm(room)+(room>2?', hơi rộng.':'.')};
  return room<-.15?{head:'Chưa có size đủ dài.',text:'Size '+best.name+' vẫn ngắn hơn bàn chân bạn '+cm(room)+'.'}:{head:(room>1?'Gần nhất là ':'Chọn ')+best.name+'.',text:Math.abs(room)<.15?'Đúng bằng số đo chân của bạn.':'Dành cho chân dài hơn chân bạn '+cm(room)+'.'};
 }
 const order=[...best.diffs].sort((a,b)=>Math.abs(b.gap)*b.part.weight-Math.abs(a.gap)*a.part.weight),[worst]=order,body=best.diffs.filter(({part})=>part.weight>.8),far=Math.max(0,...body.map(({gap})=>Math.abs(gap))),thing=SIZE_TYPES[type].thing;
 const text=Math.abs(worst.gap)<.6?'Gần như y hệt '+thing+'.':worst.part.name+' '+(worst.gap>0?worst.part.more:worst.part.less)+' '+thing+' '+cm(worst.gap)+'.';
 return {head:far>5?'Không size nào thật gần.':(far>2.5?'Gần nhất là ':'Chọn ')+best.name+'.',text:far>5?'Gần nhất là '+best.name+', mà '+text.replace(/^./,letter=>letter.toLowerCase()):text};
}
/** Hai size ngang nhau thì để người dùng chọn theo ý thích. @param {SizeType} type */
export function sizeTwin(type,best,next){
 if(type==='giay'||!next)return '';const at=row=>row.diffs.find(({part})=>part.weight===1)?.gap??row.diffs[0].gap,[small,big]=at(best)<=at(next)?[best,next]:[next,best];
 return at(big)-at(small)<.6?'':'Size '+(next.name)+' cũng gần như vậy: thích ôm thì '+small.name+', thích rộng thì '+big.name+'.';
}
/** Câu hỏi để chép gửi shop, kèm số đo của món đang vừa. @param {SizeType} type @param {Record<string,number>} mine */
export function sizeAsk(type,mine,name=''){
 const size=name?'size '+name:'từng size';
 if(type==='giay')return 'Shop ơi, đôi này '+size+' lót trong dài bao nhiêu cm ạ?'+(mine.a?' Chân mình dài '+sizeText(mine.a)+' cm.':'');
 const parts=SIZE_TYPES[type].parts,word=type==='ao'?'áo':'quần',list=items=>items.join(', ').replace(/, ([^,]*)$/,' và $1'),own=parts.filter(part=>part.id in mine);
 return 'Shop ơi, '+word+' này '+size+' có '+list(parts.map(part=>part.say))+' bao nhiêu cm ạ? Mình cần số đo của '+word+' trải phẳng, không phải số đo người.'+(own.length?' Chiếc mình đang mặc vừa có '+list(own.map(part=>part.say+' '+sizeText(mine[part.id])))+' cm.':'');
}

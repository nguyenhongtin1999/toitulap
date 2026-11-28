import {LAUNDRY_TOOLS,LAUNDRY_STAINS,type LaundryPanel} from '../content/laundry-catalog';
import {LAUNDRY_CARE_GUIDES} from '../content/laundry-care';
import {foldText} from './everyday-math.mjs';
import type {LaundryEditorialEntries, LaundryEditorialEntry} from './laundry-editorial.ts';
export type LaundrySearchHit={kind:'tool'|'stain'|'care';id:string;panel:LaundryPanel;title:string;hint:string};
/** Search routes to existing, label-first tools; aliases never add care instructions. */
export const LAUNDRY_SEARCH_SUGGESTIONS=[
 {id:'odor',label:'Đồ có mùi',query:'đồ có mùi',tone:'sage',category:'stain',popular:true},
 {id:'rescue',label:'Máy không vắt',query:'máy không vắt',tone:'lilac',category:'tool',popular:true},
 {id:'urgent',label:'Cần mặc gấp',query:'cần mặc gấp',tone:'peach',category:'tool',popular:true},
 {id:'transfer',label:'Áo lem màu',query:'lem màu',tone:'lilac',category:'stain',popular:true},
 {id:'tissue',label:'Khăn giấy bám',query:'khăn giấy',tone:'sage',category:'stain',popular:true},
 {id:'labels',label:'Đọc nhãn giặt',query:'nhãn giặt',tone:'peach',category:'tool',popular:true},
 {id:'dose',label:'Đong nước giặt',query:'đong nước giặt',tone:'lilac',category:'tool',popular:true},
 {id:'denim',label:'Quần jean',query:'quần jean',tone:'sage',category:'care',popular:true},
 {id:'dry',label:'Đồ lâu khô',query:'phơi mùa mưa',tone:'sage',category:'tool',popular:false},
 {id:'oil',label:'Dính dầu mỡ',query:'dầu mỡ',tone:'peach',category:'stain',popular:false},
 {id:'coffee',label:'Cà phê, trà sữa',query:'cà phê',tone:'lilac',category:'stain',popular:false},
 {id:'collar',label:'Cổ áo bám bẩn',query:'cổ áo',tone:'sage',category:'stain',popular:false},
 {id:'residue',label:'Cặn trên đồ',query:'cặn xà phòng',tone:'peach',category:'stain',popular:false},
 {id:'lint',label:'Xơ & xù lông',query:'xù lông',tone:'lilac',category:'stain',popular:false},
 {id:'towels',label:'Khăn tắm',query:'khăn tắm',tone:'sage',category:'care',popular:false},
 {id:'bedding',label:'Chăn ga, vỏ gối',query:'chăn ga',tone:'peach',category:'care',popular:false},
 {id:'sport',label:'Đồ tập',query:'đồ tập',tone:'lilac',category:'care',popular:false},
 {id:'printed',label:'Áo in, đồng phục',query:'áo in',tone:'sage',category:'care',popular:false},
 {id:'inner',label:'Đồ lót, đồ ren',query:'đồ lót',tone:'peach',category:'care',popular:false},
 {id:'wool',label:'Đồ len',query:'đồ len',tone:'lilac',category:'care',popular:false},
 {id:'machine',label:'Vệ sinh máy',query:'vệ sinh máy giặt',tone:'sage',category:'tool',popular:false},
 {id:'mix',label:'Giặt chung?',query:'giặt chung',tone:'peach',category:'tool',popular:false},
 {id:'service',label:'Gửi giặt tiệm',query:'mang đồ ra tiệm',tone:'lilac',category:'tool',popular:false},
 {id:'receipts',label:'Phiếu nhận đồ',query:'phiếu',tone:'sage',category:'tool',popular:false},
] as const;
function indexedEdits(editorial?:LaundryEditorialEntry, others: LaundryEditorialEntries = {}) {
 const result = new Map<string,LaundryEditorialEntry>(Object.values(others).map(entry=>[entry.id,entry] as const));
 if (editorial) result.set(editorial.id,editorial);
 return result;
}
export function laundrySuggestions(editorial: LaundryEditorialEntry, others: LaundryEditorialEntries = {}) {
 const edits=indexedEdits(editorial,others);
 const entries=LAUNDRY_SEARCH_SUGGESTIONS.map((item, original)=>{
  const edit=edits.get(item.id);
  return {original, position:edit?.position??original,
   card:{...item,label:edit?.label??item.label,imageId:edit?.imageId??null,editorialId:edit?.id}};
 });
 // Preserve the relative order of cards that did not request a new position.
 const moved=entries.filter(item=>item.position!==item.original).sort((a,b)=>a.position-b.position||a.original-b.original);
 const remaining=entries.filter(item=>item.position===item.original);
 const slots:Array<(typeof entries)[number]["card"]|null>=Array(entries.length).fill(null);
 for(const item of moved){
  let i=slots.findIndex((value,index)=>!value&&index>=item.position);
  if(i<0)i=slots.lastIndexOf(null);
  slots[i]=item.card;
 }
 return slots.map(card=>card??remaining.shift()!.card);
}
const aliases:Record<string,string>={
 plan:'áo trắng áo màu đồ mỏng bắt đầu chuẩn bị mẻ giặt phân loại quần áo',
 urgent:'cần gấp cần mặc gấp sáng mai đi làm đi học chưa khô kịp mặc đồ ướt',
 rescue:'máy giặt cửa khóa kẹt cửa mất điện không cấp nước không xả không vắt máy lỗi đứng máy mã lỗi máy không chạy',
 compare:'chi phí giá tiền máy chung tiệm tự giặt so sánh đắt rẻ',
 receipts:'phiếu nhận thiếu dư giao trả biên nhận nhận đồ gửi giặt',
 dose:'ml nắp liều nước giặt bao nhiêu đong bột giặt',
 labels:'ký hiệu nhãn giặt biểu tượng cấm sấy giặt tay bàn ủi bàn là',
 stains:'xử lý vết bẩn dầu cà phê bùn',
 dry:'phơi đồ quần áo lâu khô không khô trời mưa trời nồm phòng trọ ẩm',
 machine:'vệ sinh máy giặt lồng giặt ngăn nước giặt máy có mùi',
 service:'giặt tiệm giặt sấy gửi đồ ra tiệm',
 mix:'phân loại giặt chung đồ trắng đồ màu ra màu',
 oil:'dính dầu ăn dầu mỡ thức ăn',coffee:'dính cà phê cafe cà phê trà sữa',
 transfer:'lem màu loang màu dính màu áo phai màu sau giặt',
 odor:'đồ có mùi đồ hôi quần áo hôi mùi ẩm mùi chua quần áo ám mùi',
 residue:'cặn xà phòng bột giặt vệt trắng đốm trắng',
 mildew:'mốc thâm kim đốm đen',
 tissue:'khăn giấy giấy vụn bụi trắng giấy bám quần áo',
 lint:'xơ xù lông lông áo lông bám',
 denim:'quần bò jean jeans',bedding:'chăn ga drap gối mền',
 sport:'đồ tập thể thao áo tập',inner:'đồ lót nội y ren',
 silk:'áo dài lụa silk',wool:'áo len đồ len đan',
};
const normalize=(text:string)=>foldText(text).replace(/[^a-z0-9\s]/g,' ').replace(/\s+/g,' ').trim();
const fillerWords=new Set(['tim','kiem','huong','dan','cach','lam','sao','the','nao','toi','minh','giup','voi','dang','bi','muon','xin','nhe','oi','de','cho']);
const entries:LaundrySearchHit[]=[...LAUNDRY_TOOLS.map(t=>({kind:'tool' as const,id:t.id,panel:t.id,title:t.title,hint:t.note})),...LAUNDRY_STAINS.map(g=>({kind:'stain' as const,id:g.id,panel:'stains' as const,title:g.title,hint:g.hint})),...LAUNDRY_CARE_GUIDES.map(g=>({kind:'care' as const,id:g.id,panel:'care' as const,title:g.title,hint:g.hint}))];
const index=entries.map((entry,order)=>({entry,order,title:normalize(entry.title),hay:normalize(entry.title+' '+entry.hint+' '+(aliases[entry.id]||'')+' '+(entry.kind==='care'?'giặt phơi chăm quần áo':entry.kind==='stain'?'quần áo dính':''))}));
export function searchLaundry(raw:string,editorial?:LaundryEditorialEntry,others: LaundryEditorialEntries = {}):LaundrySearchHit[]{
 const rawQuery=normalize(raw.slice(0,100));if(!rawQuery)return [];
 const words=[...new Set(rawQuery.split(' ').filter(word=>!fillerWords.has(word)))];if(!words.length)return [];
 const query=words.join(' ');
 const edits=indexedEdits(editorial,others);
 const canonical=LAUNDRY_SEARCH_SUGGESTIONS.find(item=>normalize(item.query)===rawQuery);
 const candidates=edits.size?index.map(item=>{
  const edit=edits.get(item.entry.id);
  if(!edit||item.entry.kind!==(edit.id==='tissue'?'stain':'tool'))return item;
  const customTitle=normalize(edit.label);
  return {...item,hay:item.hay+' '+normalize([edit.label,...edit.keywords].join(' ')),extraTitle:customTitle,entry:{...item.entry,hint:edit.hint||item.entry.hint}};
 }):index;
 return candidates.filter(item=>{const tokens=item.hay.split(' ');return words.every((word,i)=>tokens.some(token=>token===word||(i===words.length-1&&word.length>=3&&token.startsWith(word))));}).map(item=>({...item,score:(canonical?.id===item.entry.id&&canonical.category===item.entry.kind?1000:0)+(item.title===query||('extraTitle' in item&&item.extraTitle===query)?100:0)+(item.title.includes(query)?40:0)+(item.title.startsWith(query)?20:0)+(item.hay.includes(query)?15:0)+(item.entry.kind==='tool'?2:0)})).sort((a,b)=>b.score-a.score||a.order-b.order).map(item=>item.entry);
}

// Chăm đồ chỉ hỏi một câu: món nào đang cần giặt, ủi hay sửa. Ba giỏ đọc thẳng từ tình trạng đã ghi của từng món,
// nên món đem giặt ở Tủ đồ, ở Giặt đồ hay ở trang chính đều tự nằm đúng giỏ; không có sổ riêng nào khác.
import {wardrobeChange,wardrobeEntry} from './wardrobe-domain.mjs';

/** @typedef {'wash'|'iron'|'mend'} BasketId */
/** @typedef {import('../content/clothing-catalog').ClothingPiece} Piece */
/** @typedef {{pieceId:string,origin:string,availability:string,careStage:string,pendingCare:string[],revision:number,updatedAt:number}} Entry */

/** Thứ tự làm: giặt trước, rồi ủi, rồi sửa. */
export const CARE_BASKETS=/** @type {const} */([
 {id:'wash',task:'needsWash',title:'Giặt',done:'Giặt xong'},
 {id:'iron',task:'needsIron',title:'Ủi',done:'Ủi xong'},
 {id:'mend',task:'repair',title:'Sửa',done:'Sửa xong'},
]);
const ORDER=CARE_BASKETS.map(basket=>basket.task),WASHING=['needsWash','washing','drying'];
const inOrder=tasks=>ORDER.filter(task=>tasks.includes(task));
export const careBasket=id=>CARE_BASKETS.find(basket=>basket.id===id)||CARE_BASKETS[0];

/** Những việc còn chờ của một món. Món chỉ được ghi “đang giặt” từ trước, chưa rõ bước nào, thì tính là cần giặt. @param {Entry|null|undefined} entry @returns {string[]} */
export function careTasks(entry){
 if(!entry||entry.availability!=='unavailable'&&!entry.pendingCare.length)return [];
 const tasks=[...entry.pendingCare];
 if(WASHING.includes(entry.careStage))tasks.push('needsWash');else if(ORDER.includes(entry.careStage))tasks.push(entry.careStage);
 return tasks.length?inOrder(tasks):['needsWash'];
}
/** Món đang chờ việc gì, nói bằng một cụm ngắn cho mọi trang của Mặc gì. @param {Entry|null|undefined} entry */
export function careWord(entry){
 const tasks=careTasks(entry);if(!tasks.length||tasks.includes('needsWash'))return entry?.careStage==='drying'?'Đang phơi':'Đang giặt';
 return tasks[0]==='needsIron'?'Chờ ủi':'Chờ sửa';
}
const written=(tasks,stage)=>tasks.length?{availability:'unavailable',careStage:stage&&tasks.includes('needsWash')?stage:tasks[0],pendingCare:tasks}:{availability:'ready',careStage:'none',pendingCare:[]};
/** Bỏ thêm một việc cho món đó; việc đang có giữ nguyên, món đang phơi vẫn ghi là đang phơi. @param {Entry} entry @param {string} task */
export function withCare(entry,task){const running=['washing','drying'].includes(entry.careStage)?entry.careStage:'';return written(inOrder([...careTasks(entry),task]),running);}
/** Xong một việc. Còn việc khác thì món vẫn chờ, hết việc thì sẵn sàng mặc. @param {Entry} entry @param {string} task */
export function withoutCare(entry,task){return written(careTasks(entry).filter(item=>item!==task),'');}

/**
 * Ghi một việc cho một hay nhiều món trong cùng một lần chạm.
 * @param {any} state @param {string[]} ids @param {string} task @param {boolean} on
 * @returns {{ok:boolean,value?:any,error?:string,before:Entry[],after:Entry[]}}
 */
export function changeCare(state,ids,task,on){
 let next=state;const before=[],after=[];
 for(const id of ids){
  const entry=wardrobeEntry(next,id);if(!entry||careTasks(entry).includes(task)===on)continue;
  const result=wardrobeChange(next,{type:'entry',pieceId:id,baseline:JSON.stringify(entry),value:on?withCare(entry,task):withoutCare(entry,task)});
  if(!result.ok)return {ok:false,error:result.error,before:[],after:[]};
  next=result.value;before.push(entry);after.push(wardrobeEntry(next,id));
 }
 return {ok:before.length>0,value:next,before,after};
}
/** Hoàn tác đúng những món vừa đổi; món nào đã có thay đổi mới hơn thì để nguyên. @param {any} state @param {Entry[]} before @param {Entry[]} after */
export function undoCare(state,before,after){
 let next=state,back=0;
 for(const [index,old] of before.entries()){
  const entry=wardrobeEntry(next,old.pieceId),made=after[index];if(!entry||!made||entry.availability!==made.availability||entry.careStage!==made.careStage||entry.pendingCare.join()!==made.pendingCare.join())continue;
  const result=wardrobeChange(next,{type:'entry',pieceId:old.pieceId,baseline:JSON.stringify(entry),value:{availability:old.availability,careStage:old.careStage,pendingCare:old.pendingCare}});
  if(result.ok){next=result.value;back++;}
 }
 return {ok:back>0,value:next};
}

const since=(today,day)=>Math.round((Date.parse(today+'T00:00:00Z')-Date.parse(day+'T00:00:00Z'))/864e5);
/** Giày và túi không bỏ vào giỏ ủi. @param {Piece} piece @param {BasketId} id */
const fits=(piece,id)=>id!=='iron'||!['shoes','bag'].includes(piece.slot);
/**
 * Ba giỏ và những món có thể bỏ thêm. Món vừa mặc gần đây đứng trước vì hay tới lượt chăm nhất.
 * @param {{state:any,pieces:Piece[],wears:{pieceId:string,day:string}[],today:string}} input
 * @returns {{id:BasketId,task:string,title:string,done:string,items:{piece:Piece,tasks:string[],stage:string}[],rest:{piece:Piece,worn:number|null}[]}[]}
 */
export function careBaskets({state,pieces,wears,today}){
 const last=new Map();for(const wear of wears)if(wear.day<=today&&(!last.has(wear.pieceId)||last.get(wear.pieceId)<wear.day))last.set(wear.pieceId,wear.day);
 const rows=pieces.flatMap(piece=>{const entry=wardrobeEntry(state,piece.id);return entry?[{piece,entry,tasks:careTasks(entry),worn:last.has(piece.id)?since(today,last.get(piece.id)):null}]:[];});
 return CARE_BASKETS.map(basket=>({...basket,
  items:rows.filter(row=>row.tasks.includes(basket.task)).map(({piece,entry,tasks})=>({piece,tasks,stage:basket.id==='wash'&&['washing','drying'].includes(entry.careStage)?entry.careStage:''})),
  rest:rows.filter(row=>!row.tasks.includes(basket.task)&&fits(row.piece,basket.id)).sort((a,b)=>(a.worn??9999)-(b.worn??9999)).map(({piece,worn})=>({piece,worn})),
 }));
}
/** Mở trang thì đứng sẵn ở giỏ có nhiều việc nhất; cả ba trống thì đứng ở giỏ giặt. @param {{id:BasketId,items:unknown[]}[]} baskets @returns {BasketId} */
export const busiestBasket=baskets=>[...baskets].sort((a,b)=>b.items.length-a.items.length)[0].id;

// Từ vali gọn của trang Mặc gì sang danh sách của Soạn đồ: mỗi món một dòng có tên thật, kèm giấy tờ, sạc và đồ cá nhân hay quên.
import type {ClothingPiece,ClothingSelection} from '../content/clothing-catalog';
import {emptyPacking,resolvePacking,type PackContext,type PackItem,type Packing} from './life-tools';
import {resetPacking} from './packing-trips.mjs';

export type ClothingTrip={days:number;purpose:PackContext['purpose'];/** Tên chuyến khi trang đã biết đi đâu, ví dụ “Về quê ăn Tết”. */name?:string;place:string;sky:{t:number|null;rain?:boolean};pieces:ClothingPiece[];outfits:{selection:ClothingSelection;/** Tên ngày thay cho số thứ tự, ví dụ “Mùng 1”. */label?:string}[]};
export const TRIP_KINDS:{id:'personal'|'work'|'visit';title:string;occasion:'Đi chơi'|'Đi làm'}[]=[{id:'personal',title:'Đi chơi',occasion:'Đi chơi'},{id:'visit',title:'Về quê',occasion:'Đi chơi'},{id:'work',title:'Công tác',occasion:'Đi làm'}];
const low=(text:string)=>text.replace(/^./,letter=>letter.toLowerCase());
/** Mặc món này vào ngày nào của chuyến. */
export const tripUse=(piece:ClothingPiece,outfits:ClothingTrip['outfits'])=>{const days=outfits.flatMap(({selection},index)=>selection[piece.slot]===piece.id?[index+1]:[]);if(days.length&&outfits.every(outfit=>outfit.label))return 'Mặc '+days.map(day=>low(outfits[day-1].label!)).join(', ');return !days.length?piece.slot==='layer'?'Khoác khi trời mát':'Mang theo để đổi':days.length===outfits.length&&days.length>1?'Mặc cả chuyến':'Mặc ngày '+days.join(', ');};
/**
 * Dựng danh sách mới cho Soạn đồ. Chuyến đang soạn dở được cất vào Chuyến đã lưu, không bị ghi đè.
 * Hai dòng chung “Áo mặc hằng ngày” và “Quần / váy” nhường chỗ cho đúng những món đã chọn.
 */
export function tripPacking(current:Packing,trip:ClothingTrip,id:()=>string,at=Date.now()):Packing{
 const kind=TRIP_KINDS.find(item=>item.id===trip.purpose)||TRIP_KINDS[0],name=((trip.name||trip.place||kind.title)+' '+trip.days+' ngày').slice(0,80);
 const fresh=resetPacking(current,emptyPacking(),{id:trip.purpose,name,days:trip.days},current.items.length>0,id(),at) as Packing,cold=trip.sky.t!==null&&trip.sky.t<22,context:PackContext={...fresh.context,weather:trip.sky.rain?'rain':cold?'cold':trip.sky.t!==null&&trip.sky.t>=30?'sun':'none'};
 const replaced=new Set(['tops','bottoms',...(trip.pieces.some(piece=>piece.slot==='layer')?['light_layer']:[])]),items=resolvePacking(context).map(item=>replaced.has(item.id)?{...item,active:false,edited:true}:item);
 const own:PackItem[]=trip.pieces.map(piece=>({id:id(),title:piece.name.slice(0,80),note:tripUse(piece,trip.outfits),quantity:1,round:1,state:'UNDECIDED',core:false,custom:true,edited:true,active:true}));
 const first=items.findIndex(item=>item.round===1),at1=first<0?items.length:first;
 return {...fresh,context,items:[...items.slice(0,at1),...own,...items.slice(at1)]};
}
/** Trời của nhiều ngày gộp lại: nhiệt độ trung bình, và coi là có mưa khi từ một phần ba số ngày trở lên có mưa. */
export function tripSky(days:({t:number;rain:boolean}|null)[]):{t:number;rain:boolean}|null{
 const known=days.filter((day):day is {t:number;rain:boolean}=>!!day);if(!known.length)return null;
 return {t:Math.round(known.reduce((sum,day)=>sum+day.t,0)/known.length),rain:known.filter(day=>day.rain).length*3>=known.length};
}

import {clothingReady} from './clothing-os.mjs';
import {validTaskDate} from './task-records.mjs';

const slots=['top','bottom','layer','shoes','bag'];
export const sameClothingSelection=(a,b)=>!!a&&!!b&&slots.every(slot=>a[slot]===b[slot]);

/**
 * Change exactly one optional accent, never a locked slot or an undeclared item.
 * @param {import('../content/clothing-catalog').ClothingSelection} selection
 * @param {string} slot
 * @param {import('../content/clothing-catalog').ClothingPiece[]} pieces
 * @param {{locked?: import('../content/clothing-catalog').ClothingSlot[], wardrobe?: Record<string,'ready'|'laundry'>, onlyOwned?: boolean, random?: ()=>number}} options
 */
export function remixClothingPiece(selection,slot,pieces,{locked=[],wardrobe={},onlyOwned=false,random=Math.random}={}){
 const unchanged=()=>({...selection});
 if(!['shoes','bag','layer'].includes(slot))return {ok:false,selection:unchanged(),reason:'unsupported'};
 if(!clothingReady(selection,pieces))return {ok:false,selection:unchanged(),reason:'incomplete'};
 if(locked.includes(slot))return {ok:false,selection:unchanged(),reason:'locked'};
 const choices=pieces.filter(p=>p.slot===slot&&p.id!==selection[slot]&&(!onlyOwned||p.kind==='none'||wardrobe[p.id]==='ready'));
 if(!choices.length)return {ok:false,selection:unchanged(),reason:'no-alternative'};
 const index=Math.floor(Math.max(0,Math.min(.999999,Number(random())||0))*choices.length),piece=choices[index];
 return {ok:true,selection:{...selection,[slot]:piece.id},piece};
}

/** Undo is conditional: never discard a later edit or resurrect a removed garment. */
export function undoClothingRemix(selection,change,pieces){
 if(!change||!sameClothingSelection(selection,change.after))return {ok:false,reason:'changed'};
 if(!clothingReady(change.before,pieces))return {ok:false,reason:'unavailable'};
 return {ok:true,selection:{...change.before}};
}

/** A planning date is explicit, valid and independent of calendar/reminder records. */
export function setClothingBoardDay(boards,id,expectedDay,day){
 const board=boards.find(item=>item.id===id);
 if(!board)return {ok:false,reason:'missing'};
 if(board.day!==expectedDay)return {ok:false,reason:'changed'};
 if(typeof day!=='string'||day!==''&&!validTaskDate(day))return {ok:false,reason:'invalid'};
 return {ok:true,boards:boards.map(item=>item.id===id?{...item,day}:item)};
}

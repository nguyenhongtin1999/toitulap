import {clothingReady} from './clothing-os.mjs';
import {sameClothingSelection} from './clothing-remix.mjs';

export const CLOTHING_SAMPLE_SLOTS=[{id:'shoes',label:'Giày'},{id:'bag',label:'Túi'},{id:'layer',label:'Lớp ngoài'}];
export const CLOTHING_SAMPLE_FINISHES=[
 {id:'blue',label:'Xanh mây',shell:'#bcd4fa',edge:'#7284a4',liner:'#eef4ff'},
 {id:'rose',label:'Hồng đào',shell:'#f8c2d4',edge:'#a97d8c',liner:'#fff0f4'},
 {id:'mint',label:'Mint',shell:'#b7e3cf',edge:'#6d9785',liner:'#edf9f2'},
 {id:'butter',label:'Vàng bơ',shell:'#f2dd93',edge:'#a18b50',liner:'#fff8df'},
 {id:'lilac',label:'Tím lilac',shell:'#d2bff2',edge:'#8d7ba6',liner:'#f6efff'}
];
export const clothingSampleFinish=id=>CLOTHING_SAMPLE_FINISHES.find(finish=>finish.id===id)||CLOTHING_SAMPLE_FINISHES[0];

/**
 * A preview is not a write. The only-owned rule applies to the proposed replacement, including optional empty slots.
 * @param {import('../content/clothing-catalog').ClothingSelection} selection
 * @param {string} slot
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @param {{locked?:string[],wardrobe?:Record<string,'ready'|'laundry'>,onlyOwned?:boolean,pickedId?:string}} options
 */
export function clothingSampleChoices(selection,slot,catalog,{locked=[],wardrobe={},onlyOwned=false,pickedId=''}={}){
 const supported=CLOTHING_SAMPLE_SLOTS.some(item=>item.id===slot),current=catalog.find(piece=>piece.slot===slot&&piece.id===selection[slot])||null;
 const choices=supported?catalog.filter((piece,index)=>piece.slot===slot&&piece.id!==selection[slot]&&catalog.findIndex(item=>item.id===piece.id)===index&&(!onlyOwned||piece.kind==='none'||wardrobe[piece.id]==='ready')):[];
 const candidate=!pickedId||pickedId===current?.id?choices[0]||null:choices.find(piece=>piece.id===pickedId)||null;
 const reason=!supported?'unsupported':!clothingReady(selection,catalog)?'incomplete':locked.includes(slot)?'locked':!choices.length?'no-alternative':!candidate?'missing':'';
 return {current,choices,candidate,canApply:!reason,reason,preview:!reason?{...selection,[slot]:candidate.id}:{...selection},state:candidate?.kind==='none'?'optional':candidate?wardrobe[candidate.id]||'unrecorded':'unrecorded'};
}

/** Apply only the exact reviewed candidate to an unchanged baseline; reuse the existing undo format. */
export function applyClothingSample(selection,expected,slot,id,catalog,options={}){
 if(!sameClothingSelection(selection,expected))return {ok:false,reason:'changed'};
 if(id===selection[slot])return {ok:false,reason:'same'};
 const sample=clothingSampleChoices(selection,slot,catalog,{...options,pickedId:id});
 if(!sample.canApply||!id||sample.candidate?.id!==id)return {ok:false,reason:sample.reason||'missing'};
 return {ok:true,selection:sample.preview,piece:sample.candidate};
}

export function clothingArchiveInventory(boards,pins,looks){
 const unique=boards.filter((board,index)=>board.id&&boards.findIndex(item=>item.id===board.id)===index);
 return {boards:unique.length,pins:new Set(pins.filter(id=>looks.some(look=>look.id===id))).size,undated:unique.filter(board=>board.day==='').length};
}

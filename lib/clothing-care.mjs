const states=['unrecorded','ready','laundry'];
const exists=(pieces,id)=>pieces.some(piece=>piece.id===id&&piece.kind!=='none');

/** One explicit garment update, conditional on the status the user just saw. */
export function changeClothingCare(wardrobe,id,expected,next,pieces){
 if(!exists(pieces,id))return {ok:false,reason:'missing'};
 if(!states.includes(expected)||!['ready','laundry'].includes(next))return {ok:false,reason:'invalid'};
 if((wardrobe[id]||'unrecorded')!==expected)return {ok:false,reason:'changed'};
 if(expected===next)return {ok:false,reason:'unchanged'};
 return {ok:true,wardrobe:{...wardrobe,[id]:next},change:{id,before:expected,after:next}};
}

/** Never overwrite a later status or restore a garment that has been removed. */
export function undoClothingCare(wardrobe,change,pieces){
 if(!change||!exists(pieces,change.id))return {ok:false,reason:'missing'};
 if(!states.includes(change.before)||!['ready','laundry'].includes(change.after))return {ok:false,reason:'invalid'};
 if(wardrobe[change.id]!==change.after)return {ok:false,reason:'changed'};
 const next={...wardrobe};
 if(change.before==='unrecorded')delete next[change.id];else next[change.id]=change.before;
 return {ok:true,wardrobe:next};
}

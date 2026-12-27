import {effectiveClothing,foldClothing,clothingReady} from './clothing-os.mjs';
import {isAoDai} from './clothing-kinds.mjs';
import {matchAoDai} from './clothing-match.mjs';

/** Comparison is session UI state, not a change to the wardrobe or saved outfits. */
export function toggleClothingCompare(ids,id,looks){
 const valid=value=>looks.some(look=>look.id===value);
 const selected=[...new Set(ids.filter(valid))].slice(0,2);
 if(!valid(id))return {ok:false,ids:selected,reason:'missing'};
 if(selected.includes(id))return {ok:true,ids:selected.filter(value=>value!==id)};
 if(selected.length===2)return {ok:false,ids:selected,reason:'full'};
 return {ok:true,ids:[...selected,id]};
}

/**
 * @param {import('../content/clothing-catalog').ClothingLook[]} looks
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @param {Record<string,'ready'|'laundry'>} wardrobe
 */
export function compareClothingLooks(looks,catalog,wardrobe={}){
 if(looks.length!==2||looks[0].id===looks[1].id)return null;
 const entries=looks.map(look=>{
  /** @type {import('../content/clothing-catalog').ClothingPiece[]} */
  const pieces=effectiveClothing(look.selection,catalog);
  return {look,pieces,ready:pieces.filter(piece=>wardrobe[piece.id]==='ready'),laundry:pieces.filter(piece=>wardrobe[piece.id]==='laundry'),unrecorded:pieces.filter(piece=>!wardrobe[piece.id])};
 });
 return {entries,common:entries[0].pieces.filter(piece=>entries[1].pieces.some(other=>other.id===piece.id))};
}

/**
 * @param {string|undefined} id
 * @param {import('../content/clothing-catalog').ClothingLook[]} looks
 * @param {import('./clothing-types').ClothingBoard[]} boards
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 */
export function findClothingRewear(id,looks,boards,catalog){
 const piece=catalog.find(item=>item.id===id&&item.kind!=='none');
 if(!piece)return {piece:null,looks:[],boards:[]};
 const uses=item=>effectiveClothing(item.selection,catalog).some(part=>part.id===id);
 return {piece,looks:looks.filter(uses),boards:boards.filter(uses)};
}

/** Filter copies the collection; planned dates are explicit, never relative to today. */
export function filterClothingBoards(boards,{query='',occasion='Tất cả',sort='saved-order',dateScope='all'}={}){
 const terms=foldClothing(query).split(/\s+/).filter(Boolean);
 const result=boards.filter(board=>(dateScope!=='undated'||board.day==='')&&(occasion==='Tất cả'||board.occasion===occasion)&&terms.every(term=>foldClothing([board.name,board.note,board.occasion,board.day,board.day.split('-').reverse().join('/')].join(' ')).includes(term)));
 if(sort==='name')result.sort((a,b)=>a.name.localeCompare(b.name,'vi'));
 if(sort==='planned')result.sort((a,b)=>a.day&&b.day?a.day.localeCompare(b.day):a.day?-1:b.day?1:0);
 return result;
}

/** Hold an explicitly selected piece; a dress occupies both main garment slots. */
export function holdClothingPiece(selection,locked,id,catalog,{wardrobe={},onlyOwned=false}={}){
 const piece=catalog.find(item=>item.id===id&&item.kind!=='none');
 if(!piece)return {ok:false,reason:'missing'};
 if(!clothingReady(selection,catalog))return {ok:false,reason:'incomplete'};
 if(onlyOwned&&wardrobe[id]!=='ready')return {ok:false,reason:'unavailable'};
 const next={...selection,[piece.slot]:id};let held=[...locked];let adjusted=false;
 const eligible=item=>item.kind!=='none'&&(!onlyOwned||wardrobe[item.id]==='ready');
 if(piece.slot==='top'){
  if(piece.kind==='dress'){adjusted=selection.bottom!=='bottom-none';next.bottom='bottom-none';held=held.filter(slot=>slot!=='bottom');}
  else if(catalog.find(item=>item.id===selection.top)?.kind==='dress'){
   if(held.includes('bottom'))return {ok:false,reason:'locked-pair'};
   const bottom=catalog.find(item=>item.slot==='bottom'&&eligible(item));
   if(!bottom)return {ok:false,reason:'missing-pair'};
   next.bottom=bottom.id;adjusted=true;
  }
 }
 if(piece.slot==='bottom'&&catalog.find(item=>item.id===selection.top)?.kind==='dress'){
  if(held.includes('top'))return {ok:false,reason:'locked-pair'};
  const top=catalog.find(item=>item.slot==='top'&&item.kind!=='dress'&&eligible(item));
  if(!top)return {ok:false,reason:'missing-pair'};
  next.top=top.id;adjusted=true;
 }
 if(isAoDai(piece))Object.assign(next,matchAoDai(next,held,catalog,{wardrobe,eligible}));
 if(!clothingReady(next,catalog))return {ok:false,reason:'incomplete'};
 return {ok:true,selection:next,locked:[...new Set([...held,piece.slot])],adjusted};
}

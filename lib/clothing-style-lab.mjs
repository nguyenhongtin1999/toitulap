import {findClothingRewear} from './clothing-discovery.mjs';

/** Selection follows the same slot and ID in both the detail page and physical display.
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @param {import('../content/clothing-catalog').ClothingSlot} slot
 * @param {string} id
 */
export function clothingRewearChoice(catalog,slot,id){
 const choices=catalog.filter(piece=>piece.slot===slot&&piece.kind!=='none');
 return {choices,selected:choices.find(piece=>piece.id===id)||choices[0]||null};
}

/** Compare declared readiness as a fraction; ties keep both frames in view.
 * @param {{pieces:unknown[];ready:unknown[]}[]} entries
 * @param {'ready'|'pieces'} criterion
 * @returns {'both'|'a'|'b'}
 */
export function clothingCompareCriterion(entries,criterion){
 if(entries.length!==2||entries.some(entry=>!entry.pieces.length))return 'both';
 const [a,b]=entries;
 const difference=criterion==='pieces'?b.pieces.length-a.pieces.length:a.ready.length*b.pieces.length-b.ready.length*a.pieces.length;
 return difference===0?'both':difference>0?'a':'b';
}

/** IDs are namespaced: a saved board and a reference look can share an ID safely.
 * @param {string} pieceId
 * @param {import('../content/clothing-catalog').ClothingLook[]} looks
 * @param {import('./clothing-types').ClothingBoard[]} boards
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @param {'looks'|'boards'} tab
 */
export function clothingRewearIdeas(pieceId,looks,boards,catalog,tab){
 const matches=findClothingRewear(pieceId,looks,boards,catalog);
 return tab==='boards'?matches.boards.map(board=>({id:'board:'+board.id,title:board.name,note:board.note,selection:board.selection,look:null,board})):matches.looks.map(look=>({id:'look:'+look.id,title:look.title,note:look.note,selection:look.selection,look,board:null}));
}

/** A capped cylinder: side planes meet at the cap's inscribed polygon, with a tiny seam overlap. */
export const CLOTHING_TURNTABLE_GEOMETRY=Object.freeze({radius:106,depth:14,segments:40,tilt:58,deckWidth:264,deckLength:230,deckTop:121,deckDepth:22,gap:2,printZ:54});
export function clothingTurntableMesh(){
 const {radius,depth,segments,tilt,deckLength,deckTop,deckDepth,gap}=CLOTHING_TURNTABLE_GEOMETRY;
 const angle=tilt*Math.PI/180,lift=deckDepth/2+depth/2+gap;
 return {radius,depth,half:depth/2,centerY:deckTop+deckLength/2-lift*Math.sin(angle),centerZ:lift*Math.cos(angle),apothem:radius*Math.cos(Math.PI/segments),edgeWidth:2*radius*Math.sin(Math.PI/segments)+.25,edges:Array.from({length:segments},(_,index)=>({angle:index*360/segments}))};
}

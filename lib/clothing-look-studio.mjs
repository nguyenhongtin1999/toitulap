import {effectiveClothing} from './clothing-os.mjs';

/** Exact worn IDs determine both sides of the frame and the piece passed to the holding flow.
 * @param {import('../content/clothing-catalog').ClothingLook} look
 * @param {import('../content/clothing-catalog').ClothingPiece[]} catalog
 * @param {Record<string,'ready'|'laundry'>} wardrobe
 * @param {string} selectedId
 * @param {boolean} onlyOwned
 */
export function clothingLookFrame(look,catalog,wardrobe,selectedId,onlyOwned){
 /** @type {import('../content/clothing-catalog').ClothingPiece[]} */
 const pieces=effectiveClothing(look.selection,catalog);
 const selected=pieces.find(piece=>piece.id===selectedId)||pieces[0]||null;
 const state=selected?wardrobe[selected.id]||'unrecorded':'unrecorded';
 return {pieces,selected,state,canHold:!!selected&&(!onlyOwned||state==='ready'),ready:pieces.filter(piece=>wardrobe[piece.id]==='ready').length,laundry:pieces.filter(piece=>wardrobe[piece.id]==='laundry').length,unrecorded:pieces.filter(piece=>!wardrobe[piece.id]).length};
}

/** A vertical spindle below the frame leaves the full horizontal rotation unobstructed. */
export const CLOTHING_LOOK_FRAME_GEOMETRY=Object.freeze({width:180,height:236,top:24,depth:10,z:8,postWidth:14,postTop:260,postHeight:27,baseWidth:150,baseLength:66,baseTop:260,baseDepth:12,baseTilt:90});

/** One visual revision for generated art and both runtime rendering paths. */
export const PACKING_ART_DIRECTORY='/packing-items/realistic-v2';
export const PACKING_CASE_PREVIEW_IMAGE=PACKING_ART_DIRECTORY+'/suitcase-sculpted-v3.png';
export const PACKING_CASE_COLOURS=Object.freeze({shell:'#d5cdb8',shellDark:'#b9af98',shellLight:'#e9e1cd',rib:'#d9d1bf',rim:'#9b9e99',lining:'#c4c9c4',liningFloor:'#d9dcd3',hardware:'#3d484c',metal:'#b4bdbb',rubber:'#303a3d'});
export function packingItemImage(item){return PACKING_ART_DIRECTORY+'/'+(item?.id==='work_access'?'documents-id':item?.kind||'pouch')+'.png';}

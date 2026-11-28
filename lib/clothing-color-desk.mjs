import {clothingVolumeCursor} from './clothing-volumes.mjs';
export const CLOTHING_MATERIAL_FINISHES=[
 {id:'lilac',label:'Tím lilac',shell:'#b8a6ee',edge:'#8271b8',liner:'#f7dce8'},
 {id:'mint',label:'Mint',shell:'#9fd7cd',edge:'#638e85',liner:'#f8e7ae'},
 {id:'coral',label:'Coral',shell:'#f2b3a7',edge:'#a5746e',liner:'#d9d3f2'},
 {id:'sky',label:'Xanh trời',shell:'#a9caef',edge:'#6988ad',liner:'#deedb2'}
];
export const clothingMaterialFinish=id=>CLOTHING_MATERIAL_FINISHES.find(item=>item.id===id)||CLOTHING_MATERIAL_FINISHES[0];
const hex=value=>typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)?value.toLowerCase():'';

/** Match declared color data, never infer ownership or color from a photo. */
export function clothingColorItems(palette,selectedHex,catalog,wardrobe){
 const colors=(palette?.colors||[]).filter(item=>hex(item[1])),color=colors.find(item=>hex(item[1])===hex(selectedHex))||colors[0];
 if(!color)return {label:'',hex:'',items:[]};
 const items=catalog.filter(piece=>piece.kind!=='none'&&hex(piece.hex)===hex(color[1])&&['ready','laundry'].includes(wardrobe[piece.id])).map(piece=>({piece,state:wardrobe[piece.id],canUse:wardrobe[piece.id]==='ready'}));
 return {label:color[0],hex:hex(color[1]),items};
}

export const CLOTHING_GUIDE_BOX_GEOMETRY={slotTop:18,slotHeight:262,cardTop:22,cardHeight:194,cardWidth:186,mouth:206,bottom:290};
export function clothingGuideCardStack(guides,id){
 const cursor=clothingVolumeCursor(guides,id),guide=guides[cursor.index]||null;
 return {...cursor,guide,back:guides.filter(item=>item.id!==cursor.id).slice(0,3)};
}

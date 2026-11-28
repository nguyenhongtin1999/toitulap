import {MINI_FRIDGE_COLOURS} from './mini-fridge-appearance.mjs';
import {LAUNDRY_MACHINE_DECORATIONS,laundryMachineDecorationSvg} from './laundry-machine-appearance.mjs';

export const KITCHEN_DISPLAY_COLOURS=Object.freeze([{id:'sage',name:'Xanh lá dịu',hex:'#9fb8a7'},{id:'cream',name:'Kem bơ',hex:'#e9dba9'},{id:'blue',name:'Xanh mây',hex:'#9bb7d0'},{id:'rose',name:'Hồng đất',hex:'#cfa9a0'}]);
export const WARDROBE_DISPLAY_COLOURS=Object.freeze([{id:'ivory',name:'Gỗ tự nhiên',hex:'#c8ac88'},...MINI_FRIDGE_COLOURS.filter(item=>item.id!=='gold')]);
export const FURNITURE_DECORATIONS=LAUNDRY_MACHINE_DECORATIONS;
export const furnitureColours=type=>type==='kitchen'?KITCHEN_DISPLAY_COLOURS:WARDROBE_DISPLAY_COLOURS;
export const furniturePrintHeight=type=>type==='kitchen'?140:420;
export function normalizeFurnitureAppearance(type,value){return {colour:furnitureColours(type).some(c=>c.id===value?.colour)?value.colour:type==='kitchen'?'sage':'ivory',decoration:FURNITURE_DECORATIONS.some(d=>d.id===value?.decoration)?value.decoration:'plain'};}
export function furnitureColour(type,id){return furnitureColours(type).find(c=>c.id===id)||furnitureColours(type)[0];}
export function furnitureDecorationSvg(type,decoration){
  if(decoration==='plain')return '';let art='';
  for(let y=0;y<furniturePrintHeight(type);y+=100)art+=`<g transform="translate(0 ${y})">${laundryMachineDecorationSvg(decoration)}</g>`;
  return art;
}
export function furnitureTextureSvg(type,value){const look=normalizeFurnitureAppearance(type,value),height=furniturePrintHeight(type);return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="${Math.round(256*height/100)}" viewBox="0 0 100 ${height}"><rect width="100" height="${height}" fill="${furnitureColour(type,look.colour).hex}"/>${furnitureDecorationSvg(type,look.decoration)}</svg>`;}
/** Affine projection onto the physical inset panel, shared with its 3D counterpart. */
export function furnitureFaceSvg(type,value,points,project,scope){
  const look=normalizeFurnitureAppearance(type,value);if(look.decoration==='plain')return '';
  const [a,b,c]=points.map(project),height=furniturePrintHeight(type),matrix=[(b[0]-a[0])/100,(b[1]-a[1])/100,(c[0]-a[0])/height,(c[1]-a[1])/height,a[0],a[1]].map(n=>+n.toFixed(5)).join(' ');
  return `<g data-furniture-print="${look.decoration}" transform="matrix(${matrix})"><defs><clipPath id="${scope}"><rect width="100" height="${height}"/></clipPath></defs><g clip-path="url(#${scope})">${furnitureDecorationSvg(type,look.decoration)}</g></g>`;
}

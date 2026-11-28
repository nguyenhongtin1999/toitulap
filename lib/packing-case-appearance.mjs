import {LAUNDRY_MACHINE_COLOURS,LAUNDRY_MACHINE_DECORATIONS,laundryMachineDecorationSvg} from './laundry-machine-appearance.mjs';
import {PACKING_CASE_COLOURS as CASE} from './packing-visuals.mjs';
/** Cosmetic device preference, independent of packing progress and the washer's appearance. */
export const PACKING_CASE_APPEARANCE_KEY='ttl-packing-case-look-v1';
export const PACKING_CASE_APPEARANCE_EVENT='ttl-packing-case-look-change';
export const PACKING_CASE_APPEARANCE_DEFAULT=Object.freeze({colour:'ivory',decoration:'plain'});
export const PACKING_CASE_COLOURS=Object.freeze([
 {id:'ivory',label:'Ngà nguyên bản',l:CASE.shellLight,m:CASE.shell,d:CASE.shellDark},
 ...LAUNDRY_MACHINE_COLOURS.filter(c=>c.id!=='gold'),
 {id:'navy',label:'Xanh navy',l:'#7896bd',m:'#3e597c',d:'#263b57'},
 {id:'graphite',label:'Graphite',l:'#879092',m:'#505c60',d:'#303c41'},
 {id:'silver',label:'Bạc kim',l:'#edf2f2',m:'#b3c3c9',d:'#778d99',finish:'metallic'},
 ...LAUNDRY_MACHINE_COLOURS.filter(c=>c.id==='gold'),
]);
export const PACKING_CASE_DECORATIONS=LAUNDRY_MACHINE_DECORATIONS;
export function normalizePackingCaseAppearance(value){return {
 colour:PACKING_CASE_COLOURS.some(c=>c.id===value?.colour)?value.colour:'ivory',
 decoration:PACKING_CASE_DECORATIONS.some(c=>c.id===value?.decoration)?value.decoration:'plain',
};}
export const packingCaseColour=id=>PACKING_CASE_COLOURS.find(c=>c.id===id)||PACKING_CASE_COLOURS[0];
export function packingCaseAppearanceKey(value){const look=normalizePackingCaseAppearance(value);return look.colour+':'+look.decoration;}
export const packingCaseDecorationSvg=(decoration,metallic=false)=>laundryMachineDecorationSvg(decoration,metallic);
/** One square motif panel, centred within the actual 36 × 49 cm shell, keeping flowers and stars round. */
export function packingCasePrintSvg(value){const look=normalizePackingCaseAppearance(value),colour=packingCaseColour(look.colour);return '<g transform="translate(0 18)">'+packingCaseDecorationSvg(look.decoration,colour.finish==='metallic')+'</g>';}
export function packingCaseTextureSvg(value){const look=normalizePackingCaseAppearance(value),colour=packingCaseColour(look.colour);return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="696" viewBox="0 0 100 136"><rect width="100" height="136" fill="${colour.m}"/>${packingCasePrintSvg(look)}</svg>`;}
export function packingCaseHasPrint(value){const look=normalizePackingCaseAppearance(value);return look.decoration!=='plain'||packingCaseColour(look.colour).finish==='metallic';}

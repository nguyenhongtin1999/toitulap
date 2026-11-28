import {PROFILE_MODELS,type ProfileModelId} from './profile-models.ts';
import {MINI_FRIDGE_COLOURS,MINI_FRIDGE_DECORATIONS,miniFridgeAppearanceSvg} from './mini-fridge-appearance.mjs';
import {LAUNDRY_MACHINE_COLOURS,LAUNDRY_MACHINE_DECORATIONS,laundryMachineDecorationSvg} from './laundry-machine-appearance.mjs';
import {PACKING_CASE_COLOURS,PACKING_CASE_DECORATIONS} from './packing-case-appearance.mjs';
import {furnitureColours,FURNITURE_DECORATIONS} from './furniture-appearance.mjs';

export const MODEL_BACKGROUNDS=[{id:'original',name:'Nguyên bản'},{id:'sand',name:'Kem'},{id:'lilac',name:'Tím mây'},{id:'sky',name:'Xanh trời'},{id:'sage',name:'Xanh lá'},{id:'peach',name:'Hồng đào'}] as const;
export type ModelDecor={background:typeof MODEL_BACKGROUNDS[number]['id'];colour:string;decoration:string};
export type ModelDecorLibrary=Partial<Record<ProfileModelId,ModelDecor>>;
export type ModelColour={id:string;name:string;hex:string;finish?:string};
export type ModelPattern={id:string;name:string};
const defaults:Record<ProfileModelId,ModelDecor>={fridge:{background:'original',colour:'sky',decoration:'plain'},washer:{background:'original',colour:'mint',decoration:'plain'},kitchen:{background:'original',colour:'sage',decoration:'plain'},wardrobe:{background:'original',colour:'ivory',decoration:'plain'},suitcase:{background:'original',colour:'ivory',decoration:'plain'}};
export const defaultModelDecor=(id:ProfileModelId)=>defaults[id];
export const modelDecorKey=(owner:string)=>'ttl-profile-model-decor-v1:'+encodeURIComponent(owner);
export function modelColours(id:ProfileModelId):ModelColour[]{
  const items=id==='fridge'?MINI_FRIDGE_COLOURS:id==='washer'?LAUNDRY_MACHINE_COLOURS:id==='suitcase'?PACKING_CASE_COLOURS:furnitureColours(id);
  return items.map((item:{id:string;name?:string;label?:string;hex?:string;l?:string;finish?:string})=>({id:item.id,name:item.name||item.label!,hex:item.hex||item.l!,...(item.finish?{finish:item.finish}:{})}));
}
export function modelPatterns(id:ProfileModelId):ModelPattern[]{
  const items=id==='fridge'?MINI_FRIDGE_DECORATIONS:id==='washer'?LAUNDRY_MACHINE_DECORATIONS:id==='suitcase'?PACKING_CASE_DECORATIONS:FURNITURE_DECORATIONS;
  return items.map((item:{id:string;name?:string;label?:string})=>({id:item.id,name:item.name||item.label!}));
}
export function normalizeModelDecor(value:unknown,id:ProfileModelId='fridge'):ModelDecor{
  const v=value&&typeof value==='object'?value as Record<string,unknown>:{},fallback=defaults[id];
  return {background:MODEL_BACKGROUNDS.some(x=>x.id===v.background)?v.background as ModelDecor['background']:'original',colour:modelColours(id).some(x=>x.id===v.colour)?v.colour as string:fallback.colour,decoration:modelPatterns(id).some(x=>x.id===v.decoration)?v.decoration as string:'plain'};
}
export function parseModelDecorLibrary(raw:string|null):ModelDecorLibrary{
  try{const value=JSON.parse(raw||'{}');if(!value||typeof value!=='object'||Array.isArray(value))return {};return Object.fromEntries(PROFILE_MODELS.filter(model=>Object.hasOwn(value,model.id)).map(model=>[model.id,normalizeModelDecor(value[model.id],model.id)]));}catch{return {};}
}
export function modelPatternPreview(id:ProfileModelId,look:ModelDecor,pattern:string){
  if(id==='fridge')return miniFridgeAppearanceSvg({colour:look.colour,decoration:pattern});
  const colour=modelColours(id).find(c=>c.id===look.colour)||modelColours(id)[0];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="12" fill="${colour.hex}"/>${laundryMachineDecorationSvg(pattern,colour.finish==='metallic')}</svg>`;
}

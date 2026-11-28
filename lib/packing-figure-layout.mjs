/** Fixed organisers. Counts describe the real list; this is not a volume/capacity calculation. */
export const PACKING_ITEM_SHAPES={
  clothes:{w:21,d:18,h:1.6},trousers:{w:14,d:20,h:2},underwear:{w:11,d:9,h:1},sleepwear:{w:16,d:19,h:2.5},jacket:{w:21,d:20,h:2.8},laundrybag:{w:13,d:15,h:1.3},
  phone:{w:7,d:14,h:.8},laptop:{w:22,d:30,h:1.4},documents:{w:9,d:13,h:.7},wallet:{w:10,d:9,h:1.5},keys:{w:6,d:9,h:.7},
  charger:{w:10,d:10,h:3},bottle:{w:7,d:22,h:7},umbrella:{w:5,d:25,h:4.5},dental:{w:12,d:14,h:2.6},kit:{w:18,d:12,h:6},care:{w:14,d:11,h:6.5},book:{w:14,d:21,h:2.4},shoes:{w:18,d:26,h:7},pouch:{w:13,d:10,h:5}
};
export const PACKING_ZONES=[
  {id:'small',title:'Đồ nhỏ',half:'lid',x:18,y:10.5,w:29,d:15,colour:'#b4c8bf'},
  {id:'tech',title:'Giấy tờ & thiết bị',half:'lid',x:18,y:33,w:30,d:26,colour:'#b5c4cf'},
  {id:'clothes',title:'Quần áo',half:'base',x:13.5,y:14,w:21,d:22,colour:'#d4b7a6'},
  {id:'personal',title:'Đồ cá nhân',half:'base',x:18,y:37,w:30,d:18,colour:'#bbc6ae'},
  {id:'extra',title:'Đồ thêm',half:'base',x:29.5,y:15.5,w:7,d:25,colour:'#c7c5ad'}
];
/** @typedef {{id:string,half:'base'|'lid',x:number,y:number,turn:0|1,w:number,d:number,h:number,zone?:string,scale?:number,z?:number}} PackingPlacement */
/** @param {string} kind */
export const packingItemShape=kind=>PACKING_ITEM_SHAPES[kind]||PACKING_ITEM_SHAPES.pouch;
/** @param {string} kind */
export function packingZoneForKind(kind){
  if(['keys','wallet','phone'].includes(kind))return 'small';
  if(['documents','laptop','charger','book'].includes(kind))return 'tech';
  if(['clothes','trousers','underwear','sleepwear','jacket','laundrybag'].includes(kind))return 'clothes';
  if(['bottle','umbrella'].includes(kind))return 'extra';
  return 'personal';
}
// Each kind has a stable place within its organiser. Folded clothes form a shallow
// stack; small goods sit side by side. Adding a record never repacks another kind.
/** @type {Record<string,[number,number,0|1,number,number]>} */
const KIND_POSITIONS={
  phone:[9,10.5,0,.9,4.65],wallet:[19,10.5,0,.85,4.65],keys:[28,10.5,0,.85,4.65],
  laptop:[13.5,33,0,.75,4.65],book:[13.5,33,0,.65,6.1],documents:[27.5,27.5,0,.72,4.65],charger:[27.5,40.5,0,.75,4.65],
  laundrybag:[13.5,14,0,.95,4.65],jacket:[13.5,14,0,.9,5.1],clothes:[13.5,14,0,.9,5.7],
  trousers:[8.5,15,0,.57,6.6],sleepwear:[18,15,0,.6,6.6],underwear:[14,7.5,0,.65,8.3],
  shoes:[11,37,0,.62,4.65],kit:[11.5,37,0,.85,4.65],care:[11.5,37,0,.8,6.2],dental:[26.5,34,0,.65,4.65],pouch:[26.5,42,0,.6,4.65],
  bottle:[28,15.5,0,.55,4.65],umbrella:[31,15.5,0,.55,4.65]
};
/** Every item has a fixed destination; selection and new marks never move another group.
 * @param {Array<{id:string,kind:string}>} items @returns {PackingPlacement[]} */
export function packingPictureLayout(items){
  return items.map(item=>{
    const zone=PACKING_ZONES.find(zone=>zone.id===packingZoneForKind(item.kind)),size=packingItemShape(item.kind);
    const [x,y,turn,scale,z]=KIND_POSITIONS[item.kind]||KIND_POSITIONS.pouch;
    return {id:item.id,zone:zone.id,half:zone.half,x,y,turn,w:(turn?size.d:size.w)*scale,d:(turn?size.w:size.d)*scale,h:size.h*scale,scale,z};
  });
}
export const PACKING_TRANSFER_SOURCE=[54,30,.35];
/** Rotate the whole closed body about its caster end, with a fixed camera.
 * The four caster centres meet the same ground plane when fully standing. */
export function packingCaseTransform(laid){
  const t=Math.max(0,Math.min(1,laid)),ease=t*t*(3-2*t),angle=(1-ease)*Math.PI/2,c=Math.cos(angle),s=Math.sin(angle);
  return ([x,y,z])=>[x,52.4+(y-52.4)*c+(z-13)*s-22.4*(1-ease),13-(y-52.4)*s+(z-13)*c-10.45*(1-c)];
}
/** Lift above the lip before crossing a side wall; lower only after reaching the organiser. */
export function packingTransferPosition(placement,fromPacked,progress){
  const destination=[placement.half==='lid'?-placement.x:placement.x,placement.y,placement.z??4.4];
  const a=fromPacked?destination:PACKING_TRANSFER_SOURCE,b=fromPacked?PACKING_TRANSFER_SOURCE:destination,p=Math.max(0,Math.min(1,progress));
  const ease=t=>t*t*(3-2*t),height=21;
  if(p===0)return a.slice();if(p===1)return b.slice();
  if(p<.22)return[a[0],a[1],a[2]+(height-a[2])*ease(p/.22)];
  if(p>.78)return[b[0],b[1],height+(b[2]-height)*ease((p-.78)/.22)];
  const q=ease((p-.22)/.56);return[a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,height];
}

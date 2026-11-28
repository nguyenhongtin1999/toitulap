/** The picture follows the existing packing record. It never stores a second checklist. */
import {packingPictureLayout,packingZoneForKind,PACKING_ZONES} from './packing-figure-layout.mjs';
/** @typedef {import('./life-tools').PackItem} PackItem */
/** @typedef {PackItem & {kind:string,zone:string}} FigureItem */
/** @typedef {{id:string,fromPacked:boolean,slot:number,progress:number,sceneKey:string,slots?:string[],placement?:import('./packing-figure-layout.mjs').PackingPlacement,layout?:import('./packing-figure-layout.mjs').PackingPlacement[]}} PackingFigureFlight */
/** @typedef {{open:number,laid:number,target:number,flight:PackingFigureFlight|null}} PackingFigurePose */
const NOT_IN_CASE=new Set(['booking_address_offline','laundry_plan','move_bedding','move_kitchen','move_labels']);
/** @param {PackItem|null|undefined} item */
export function isPackingFigureItem(item){
  return !!item?.active&&item.round!==2&&!NOT_IN_CASE.has(item.id)&&!['AVAILABLE_THERE','NOT_TAKING'].includes(item.state);
}
/** @param {PackItem} item */
export function packingFigureKind(item){
  const id=item?.id||'',title=(item?.title||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase();
  if(id==='work_access')return 'documents';
  if(id==='underwear'||/\bdo lot\b/.test(title))return 'underwear';
  if(id==='bottoms'||/\b(quan|vay)\b/.test(title))return 'trousers';
  if(id==='sleepwear'||/\bdo ngu\b/.test(title))return 'sleepwear';
  if(id==='light_layer'||/\bao khoac\b/.test(title))return 'jacket';
  if(id==='laundry_bag'||/tui do da mac|tui giat/.test(title))return 'laundrybag';
  if(id==='oral_care'||/ban chai|kem danh rang/.test(title))return 'dental';
  if(id==='move_first_night'||/bo do dung|bo dung cu/.test(title))return 'kit';
  if(/key|access/.test(id)||/chia khoa|the ra vao/.test(title))return 'keys';
  if(/charger/.test(id)||/\b(sac|cap usb|day dien)\b/.test(title))return 'charger';
  if(id==='phone'||/dien thoai/.test(title))return 'phone';
  if(/laptop|tablet|device/.test(id)||/laptop|may tinh|may tinh bang/.test(title))return 'laptop';
  if(id==='payment'||/vi tien|tien mat|the ngan hang/.test(title))return 'wallet';
  if(/document|record|work_access/.test(id)||/giay to|ho chieu|can cuoc|ve xe|ve may bay/.test(title))return 'documents';
  if(/water/.test(id)||/binh nuoc|nuoc uong/.test(title))return 'bottle';
  if(/rain/.test(id)||/ao mua|cay du|du che|^o$/.test(title))return 'umbrella';
  if(/tops|bottoms|underwear|sleepwear|layer|first_night/.test(id)||/\b(quan|ao|do ngu|do lot)\b/.test(title))return 'clothes';
  if(/oral|hygiene/.test(id)||/ban chai|my pham|ve sinh|thuoc|kem /.test(title))return 'care';
  if(/materials/.test(id)||/sach|so tay|tai lieu/.test(title))return 'book';
  if(/giay dep|giay the thao|dep /.test(title))return 'shoes';
  return 'pouch';
}
/** @param {{items:PackItem[]}|null|undefined} packing @param {string} [selectedId] */
export function packingFigureView(packing,selectedId){
  const items=(packing?.items||[]).filter(isPackingFigureItem).map(item=>{const kind=packingFigureKind(item);return {...item,kind,zone:packingZoneForKind(kind)};});
  const selected=items.find(item=>item.id===selectedId)||items.find(item=>item.state!=='PACKED')||items[0]||null;
  const packed=items.filter(item=>item.state==='PACKED'),pending=items.filter(item=>item.state!=='PACKED');
  const placements=packingPictureLayout(packed),groups=PACKING_ZONES.map(zone=>{const members=items.filter(item=>item.zone===zone.id),packed=members.filter(item=>item.state==='PACKED');return {...zone,items:members,packed,pending:members.filter(item=>item.state!=='PACKED'),quantity:packed.reduce((sum,item)=>sum+item.quantity,0)};});
  return {items,selected,packed,pending,visible:packed,placements,groups,extra:0};
}
/** Find the next unfinished item without changing its state or quantities. */
export function nextPackingFigureItem(items,afterId,zone='all'){
  const after=items.findIndex(item=>item.id===afterId),ordered=[...items.slice(after+1),...items.slice(0,after+1)];
  return ordered.find(item=>item.state!=='PACKED'&&(zone==='all'||item.zone===zone))||null;
}
/** @returns {PackingFigurePose} */
export function createPackingFigurePose(){return {open:0,laid:0,target:0,flight:null};}
/** @param {PackingFigurePose} pose */
export function packingFigureMoving(pose){return Math.abs(pose.open-pose.target)>1e-5||Math.abs(pose.laid-pose.target)>1e-5||!!pose.flight;}
/** Physical sequence: lay down while closed, open; close completely, then stand. */
export function packingFigurePhase(pose){
  if(pose.target===1)return pose.laid<1?'lowering':pose.open<1?'opening':'open';
  return pose.open>0?'closing':pose.laid>0?'raising':'standing';
}
/** @param {PackingFigurePose} pose */
export function settlePackingFigure(pose){pose.open=pose.target;pose.laid=pose.target;pose.flight=null;}
/** @param {PackingFigurePose} pose @param {number} seconds */
export function advancePackingFigure(pose,seconds){
  const dt=Math.min(.08,Math.max(0,seconds));let remaining=dt;
  const step=(key,to,duration)=>{const distance=Math.abs(to-pose[key]),used=Math.min(remaining,distance*duration);pose[key]+=Math.sign(to-pose[key])*used/duration;if(Math.abs(to-pose[key])<1e-8)pose[key]=to;remaining-=used;};
  if(pose.target===1){step('laid',1,.55);if(pose.laid===1)step('open',1,.8);}
  else{step('open',0,.8);if(pose.open===0)step('laid',0,.55);}
  if(pose.flight){pose.flight.progress=Math.min(1,pose.flight.progress+dt/1.05);if(pose.flight.progress===1)pose.flight=null;}
  return packingFigureMoving(pose);
}

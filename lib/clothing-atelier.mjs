export const CLOTHING_DRAWER_GEOMETRY={width:208,height:48,depth:60,travel:54,pitch:54,frontZ:22};

/** Only the selected, actually worn piece determines a compartment's status. */
export function clothingDrawerEntries(slots,selection,catalog,wardrobe,locked){
 const dress=catalog.some(piece=>piece.id===selection.top&&piece.slot==='top'&&piece.kind==='dress');
 return slots.map(slot=>{
  const piece=catalog.find(item=>item.id===selection[slot.id]&&item.slot===slot.id)||null,disabled=dress&&slot.id==='bottom';
  const status=disabled?'combined':!piece?'missing':piece.kind==='none'?'empty':wardrobe[piece.id]==='ready'?'ready':wardrobe[piece.id]==='laundry'?'laundry':'unrecorded';
  return {slot:slot.id,title:slot.title,piece,disabled,status,locked:!disabled&&!!piece&&locked.includes(slot.id)};
 });
}

export function clothingDrawerActive(entries,slot){return entries.find(entry=>entry.slot===slot&&!entry.disabled)?.slot||entries.find(entry=>!entry.disabled)?.slot||'';}

/** A metal drawer on a bounded rail, with damped contact at either stop. */
export function stepClothingDrawer(state,target,seconds){
 const {travel}=CLOTHING_DRAWER_GEOMETRY,finite=value=>Number.isFinite(value)?value:0,clamp=(value,min,max)=>Math.max(min,Math.min(max,finite(value)));
 const goal=clamp(target,0,travel),duration=clamp(seconds,0,1/30),steps=Math.max(1,Math.ceil(duration*120)),dt=duration/steps;
 let position=clamp(state?.position,0,travel),velocity=clamp(state?.velocity,-1200,1200);
 for(let i=0;i<steps;i++){
  velocity+=((goal-position)*320-velocity*26)/1.2*dt;position+=velocity*dt;
  if(position<0){position=0;velocity=Math.abs(velocity)*.12;}
  if(position>travel){position=travel;velocity=-Math.abs(velocity)*.12;}
 }
 const settled=Math.abs(position-goal)<.025&&Math.abs(velocity)<.2;
 return settled?{position:goal,velocity:0,settled:true}:{position,velocity,settled:false};
}

/** Reading navigation never marks a care action complete or guesses a garment's material. */
export function clothingCareStep(entries,selectedId,index=0,step=0){
 const entry=entries.find(item=>item.id===selectedId)||entries[0];if(!entry)return null;
 const count=entry.steps.length,integer=value=>Number.isFinite(value)?Math.trunc(value):0;
 const current=Math.max(0,Math.min(Math.max(0,count-1),integer(index))),next=Math.max(0,Math.min(Math.max(0,count-1),current+integer(step)));
 return {entry,index:next,count,text:entry.steps[next]||'',previous:next>0,next:next<count-1};
}

export function clothingCareGuideId(id){return id==='denim'?'denim':id==='knit'?'knit':'label';}

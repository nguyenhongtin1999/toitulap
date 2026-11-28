import {kitchenIngredientArrowPath} from './mini-kitchen-ingredient-arrow.mjs';

/** A compact studio composition, with captions close to the projected dishes. */
export function kitchenOverviewArea(width,height,count=6){
 const top=count<=2?64:88,bottom=count<=2?62:count===5?70:80;
 return {x:0,y:top,width,height:Math.max(100,height-top-bottom)};
}
export function kitchenOverviewPoint(point,width,height,count=6){
 if(!point)return null;const area=kitchenOverviewArea(width,height,count),result={x:point.x,y:(area.y+point.y/100*area.height)/height*100};
 if(point.bounds)result.bounds={x:point.bounds.x,y:(area.y+point.bounds.y/100*area.height)/height*100,width:point.bounds.width,height:point.bounds.height*area.height/height};
 if(point.outline)result.outline=point.outline.map(p=>({x:p.x,y:(area.y+p.y/100*area.height)/height*100}));
 if(point.trayBottom!=null)result.trayBottom=(area.y+point.trayBottom/100*area.height)/height*100;
 return result;
}
/** @param {{name:string,amount:string}} item */
export function kitchenIngredientCaption(item){
 const amount=item.amount.split(' · ')[0],parts=amount.split(' + ');
 return {name:item.name,amount,parts,weight:Math.max(68,Math.min(150,Math.max(item.name.length*5.5+12,Math.max(...parts.map(p=>p.length))*5.2+8)))};
}
/** Intersect the approach with a slightly expanded convex silhouette. Unlike a
 * rectangular bound, this follows a round bowl without leaving a large empty gap. */
function ingredientArrowTip(start,point,outline,gap=3){
 if(!outline?.length){const length=Math.hypot(point.x-start.x,point.y-start.y);return length>gap?{x:point.x+(start.x-point.x)*gap/length,y:point.y+(start.y-point.y)*gap/length}:null;}
 const aim=outline.reduce((p,q)=>({x:p.x+q.x/outline.length,y:p.y+q.y/outline.length}),{x:0,y:0}),delta={x:aim.x-start.x,y:aim.y-start.y};let enter=0,leave=1;
 for(let i=0;i<outline.length;i++){
  const a=outline[i],b=outline[(i+1)%outline.length],edge={x:b.x-a.x,y:b.y-a.y},length=Math.hypot(edge.x,edge.y);if(length<1e-6)continue;const c=edge.x*(start.y-a.y)-edge.y*(start.x-a.x)+gap*length,d=edge.x*delta.y-edge.y*delta.x;
  if(Math.abs(d)<1e-8){if(c<0)return null;continue;}
  const t=-c/d;if(d>0)enter=Math.max(enter,t);else leave=Math.min(leave,t);if(enter>leave)return null;
 }
 return enter>0?{x:start.x+delta.x*enter,y:start.y+delta.y*enter}:null;
}
/** Rank captions by projected depth and constrain their natural widths without
 * spreading short captions across the whole screen.
 * @param {number} width @param {number} height
 * @param {Array<{id:string,x:number,y:number,labelHeight:number,weight?:number,trayBottom?:number,bounds?:{x:number,y:number,width:number,height:number},outline?:Array<{x:number,y:number}>}>} points
 */
export function layoutKitchenIngredients(width,height,points){
 if(width<=0||height<=0)return [];
 const area=kitchenOverviewArea(width,height,points.length),upperCount=Math.ceil(points.length/2),ranked=[...points].sort((a,b)=>a.y-b.y||a.x-b.x),bands=[ranked.slice(0,upperCount),ranked.slice(upperCount)],placements=[];
 bands.forEach((band,row)=>{
  if(!band.length)return;
  band.sort((a,b)=>a.x-b.x);const gap=10,edge=10,available=width-edge*2-gap*Math.max(0,band.length-1),desired=band.reduce((n,p)=>n+(p.weight||90)+8,0),scale=Math.min(1,available/desired),maxH=Math.max(...band.map(p=>p.labelHeight||44));
  const slots=band.map(p=>{const w=((p.weight||90)+8)*scale;return {x:Math.max(edge,Math.min(width-edge-w,p.x*width/100-w/2)),width:w};});
  let cursor=edge;for(const slot of slots){slot.x=Math.max(cursor,slot.x);cursor=slot.x+slot.width+gap;}
  cursor=width-edge;for(let i=slots.length-1;i>=0;i--){slots[i].x=Math.min(slots[i].x,cursor-slots[i].width);cursor=slots[i].x-gap;}
  const upperEdge=Math.min(height*.42,...band.map(p=>Math.min(p.y*height/100-28,p.bounds?p.bounds.y*height/100-12:area.y-8))),lowerEdge=Math.max(height*.56,...band.map(p=>Math.max(p.y*height/100+28,p.trayBottom!=null?p.trayBottom*height/100+8:0,p.bounds?(p.bounds.y+p.bounds.height)*height/100+12:area.y+area.height+8)));
  // Leave room for an actual curved connector, rather than shrinking it to an
  // arrowhead when the tip is moved from the food centre to the vessel's edge.
  const outlines=band.filter(p=>p.outline?.length),top=outlines.length?Math.min(upperEdge,...outlines.map(p=>Math.min(...p.outline.map(q=>q.y*height/100))-32)):upperEdge,bottom=outlines.length?Math.max(lowerEdge,...outlines.map(p=>Math.max(...p.outline.map(q=>q.y*height/100))+32)):lowerEdge;
  const baseline=row?Math.min(height-10-maxH,bottom):Math.max((outlines.length?6:30)+maxH,top);
  band.forEach((p,i)=>{
   const h=p.labelHeight||44,box={x:slots[i].x,y:row?baseline:baseline-h,width:slots[i].width,height:h},point={x:p.x*width/100,y:p.y*height/100},start={x:Math.max(box.x+8,Math.min(box.x+box.width-8,point.x)),y:row?box.y-5:box.y+box.height+5};
   placements.push({id:p.id,row,box,point,start,path:'',bounds:p.bounds,outline:p.outline?.map(q=>({x:q.x*width/100,y:q.y*height/100}))});
  });
 });
 return placements.map(p=>{const visible=p.point.x>=2&&p.point.x<=width-2&&p.point.y>=area.y&&p.point.y<=area.y+area.height,tip=visible?ingredientArrowTip(p.start,p.point,p.outline):null;return {...p,tip,path:tip?kitchenIngredientArrowPath(p.start,tip,width,height,placements.filter(q=>q!==p).map(q=>q.box)):''};});
}

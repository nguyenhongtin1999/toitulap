const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export const KITCHEN_SHOWCASE_CENTRE=Object.freeze([28,63,96]);
export const KITCHEN_INGREDIENT_VIEW=Object.freeze({yaw:.18,pitch:.62,zoom:1,panX:0,panY:0,panZ:0});
export function kitchenShowcasePose(s,recipe){
 const p=s.recipe?.presentation;if(!p)return null;const t=p.progress,review=p.kind==='review';
 const spin=review?p.index===0?smooth(t)*Math.PI*2:p.index===1?Math.PI*2+Math.sin(t*Math.PI)*.15:Math.PI*2+smooth(t)*.45:0;
 const extent=review?14:recipe.ingredients.length<=2?21:30,targetZ=review?100:102,ceiling=review?108:115;
 const ingredientPositions=recipe.ingredients.map((item,i)=>{
  const columns=recipe.ingredients.length<=2?recipe.ingredients.length:3,rows=Math.ceil(recipe.ingredients.length/columns),x=28+(Math.floor(i/columns)-(rows-1)/2)*18,y=63+(i%columns-(columns-1)/2)*17;
  return {at:[x,y,96],visible:!review,rotation:0,scale:1.16};
 });
 const trayScale=recipe.ingredients.length<=2?[.52,.72,1]:[.75,1.12,1],supports=[];
 const bounds=(lo,hi)=>{for(const x of [lo[0],hi[0]])for(const y of [lo[1],hi[1]])for(const z of [lo[2],hi[2]])supports.push([x,y,z]);};
 bounds([28-28*trayScale[0],63-25*trayScale[1],94.4],[28+28*trayScale[0],63+25*trayScale[1],95.8]);
 ingredientPositions.forEach((entry,i)=>{const item=recipe.ingredients[i],v=kitchenIngredientVessel(item),r=(v.r+(item.kind==='greens'?1.5:0))*entry.scale,h=Math.max(v.h,v.small?4.3:8.8)*entry.scale;bounds([entry.at[0]-r,entry.at[1]-r,96],[entry.at[0]+r,entry.at[1]+r+(v.jug?3.5:0),96+h]);});
 return {kind:p.kind,index:p.index,spin,extent,targetZ,ceiling,plinthScale:1,trayScale,supports,centre:KITCHEN_SHOWCASE_CENTRE,ingredientPositions,overview:!review,pitchOffset:review?(p.index===1?.24+Math.sin(t*Math.PI)*.33:p.index===2?.24-smooth(t)*.1:.13+smooth(t)*.11):.08};
}

/** Vessel dimensions follow the prepared portion: 30 ml is not shown in a full 600 ml jug. */
export function kitchenIngredientVessel(item){
 const small=['oil','seasoning','aromatics','herbs'].includes(item.kind),jug=item.kind==='water'&&(item.quantities?.find(q=>q.unit==='ml')?.value??parseFloat(item.amount))>=100;
 return {small,jug,r:item.kind==='water'?(jug?4.7:3.7):small?4.2:6.2,h:item.kind==='water'?(jug?13:6.5):small?3.8:6};
}

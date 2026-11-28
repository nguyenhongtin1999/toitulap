export const CLOTHING_PHYSICS_AXES=['x','y','tiltX','tiltY','roll','lift'];
const bounds={x:96,y:32,tiltX:7,tiltY:7,roll:9,lift:11};
const finite=value=>Number.isFinite(value)?value:0;
const clamp=(value,min,max)=>Math.max(min,Math.min(max,finite(value)));
export const clothingRestPose=()=>({x:0,y:0,tiltX:0,tiltY:0,roll:0,lift:0});
export const clothingRestSpring=()=>({position:clothingRestPose(),velocity:clothingRestPose()});
export const clothingMaterialMotion=(still,systemReduced)=>!still&&!systemReduced;
export function clothingSwatchAngle(index,count,spread){
 const size=Math.max(1,Math.trunc(finite(count))),position=Math.max(0,Math.min(size-1,Math.trunc(finite(index))));
 return spread?(position-(size-1)/2)*Math.min(15.5,77.5/Math.max(1,size-1)):(position%2?.8:-.8);
}
export const clothingBlockPointerClick=(detail,now,until,targetMatches=true)=>detail>0&&targetMatches&&now<until;
const profiles={print:{mass:1.1,stiffness:340,damping:29},paper:{mass:.8,stiffness:300,damping:25},fabric:{mass:.9,stiffness:260,damping:28},metal:{mass:1.3,stiffness:290,damping:26}};

/** A bounded mass/spring/damper, subdivided so delayed frames cannot fling a card. */
export function stepClothingSpring(state,target,seconds,material='print'){
 const {mass,stiffness,damping}=profiles[material]||profiles.print;
 const duration=clamp(seconds,0,1/30),steps=Math.max(1,Math.ceil(duration/(1/120))),dt=duration/steps;
 const position=clothingRestPose(),velocity=clothingRestPose();let settled=true;
 for(const axis of CLOTHING_PHYSICS_AXES){
  const goal=clamp(target?.[axis],-bounds[axis],bounds[axis]);let p=clamp(state?.position?.[axis],-bounds[axis],bounds[axis]),v=clamp(state?.velocity?.[axis],-1200,1200);
  for(let step=0;step<steps;step++){v+=((goal-p)*stiffness-damping*v)/mass*dt;p=clamp(p+v*dt,-bounds[axis],bounds[axis]);}
  if(Math.abs(goal-p)<.025&&Math.abs(v)<.2){p=goal;v=0;}else settled=false;
  position[axis]=p;velocity[axis]=v;
 }
 return {position,velocity,settled};
}

export function clothingDragIntent(dx,dy){
 if(Math.max(Math.abs(finite(dx)),Math.abs(finite(dy)))<10)return 'wait';
 return Math.abs(dx)>Math.abs(dy)*1.25?'horizontal':'vertical';
}

/** Swipe only when horizontal intent is clear; a vertical scroll never changes the outfit. */
export function clothingSwipeDirection(dx,dy,velocity=0){
 if(clothingDragIntent(dx,dy)!=='horizontal')return null;
 if(Math.abs(dx)<62&&!(Math.abs(dx)>=26&&Math.abs(velocity)>.65&&Math.sign(dx)===Math.sign(velocity)))return null;
 return dx<0?'next':'previous';
}

export function clothingDragPose(dx,dy,material='print'){
 if(material==='metal')return {x:0,y:0,tiltX:clamp(-dy/28,-4,4),tiltY:clamp(dx/24,-5,5),roll:clamp(dx/8,-9,9),lift:0};
 return {x:clamp(dx*.78,-96,96),y:clamp(dy*.18,-20,20),tiltX:clamp(-dy/28,-5,5),tiltY:clamp(dx/32,-5,5),roll:clamp(dx/16,-9,9),lift:8};
}
export function clothingHoverPose(x,y,material='print'){const roll=material==='metal'?3:.6;return {x:0,y:0,tiltX:clamp(-y*5,-5,5),tiltY:clamp(x*5,-5,5),roll:clamp(x*roll,-roll,roll),lift:material==='metal'?0:4};}

/** Numerical pose never contains user content or changes an outfit/record. */
export function clothingPoseStyle(pose){
 const p=Object.fromEntries(CLOTHING_PHYSICS_AXES.map(axis=>[axis,clamp(pose?.[axis],-bounds[axis],bounds[axis])]));
 return {transform:'translate3d('+p.x.toFixed(3)+'px,'+p.y.toFixed(3)+'px,'+p.lift.toFixed(3)+'px) rotateX('+p.tiltX.toFixed(3)+'deg) rotateY('+p.tiltY.toFixed(3)+'deg) rotateZ('+p.roll.toFixed(3)+'deg)',lightX:(50+p.tiltY*5).toFixed(2)+'%',lightY:(35-p.tiltX*5).toFixed(2)+'%',metalAngle:(90+p.tiltY*4).toFixed(2)+'deg',shadowY:(4+p.lift*1.2).toFixed(2)+'px',shadowBlur:(9+p.lift*1.8).toFixed(2)+'px',shadowOpacity:(.09+p.lift*.006).toFixed(3)};
}

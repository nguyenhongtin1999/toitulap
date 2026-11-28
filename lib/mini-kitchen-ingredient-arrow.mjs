import {guideArrowCurve} from './model-guide-placement.mjs';

/** The original open two-stroke head, rebuilt in screen space after projection.
 * Normalize the actual terminal tangent before placing equal-length wings, so
 * camera rotation, zoom and the vessel's projected dimensions cannot shear it. */
export function kitchenIngredientArrowPath(start,tip,width,height,obstacles=[]){
 const curve=guideArrowCurve(start,tip,width,height,obstacles);if(!curve)return '';
 const {c1,c2}=curve,u={x:tip.x-c2.x,y:tip.y-c2.y},length=Math.hypot(u.x,u.y);if(!Number.isFinite(length)||length<1e-6)return '';u.x/=length;u.y/=length;
 const normal={x:-u.y,y:u.x},back=4.5,half=2.3,wing=side=>({x:tip.x-u.x*back+normal.x*half*side,y:tip.y-u.y*back+normal.y*half*side}),pair=p=>`${Math.round(p.x*1000)/1000} ${Math.round(p.y*1000)/1000}`;
 return `M${pair(start)} C${pair(c1)} ${pair(c2)} ${pair(tip)} M${pair(wing(1))} L${pair(tip)} L${pair(wing(-1))}`;
}

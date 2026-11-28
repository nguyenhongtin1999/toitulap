/* Shared world positions for the native model and its Colorfigures fallback; z is up. */
import {kitchenCabinetPoint} from './mini-kitchen-cabinet.mjs';
export const KITCHEN_POINTS=Object.freeze({hob:[28,28,88],trivet:[19,75,85.5],jug:[11,111,85],bowl:[43,113,86],plate:[43,91,85],ladle:[43,59,84.4],cloth:[55.9,109,58],power:[44,13,88],display:[44,28,88],lower:[44,19,88],raise:[44,39,88]});
export const KITCHEN_COLOURS=Object.freeze([{id:'sage',name:'Xanh lá dịu',hex:'#9fb8a7'},{id:'cream',name:'Kem bơ',hex:'#e9dba9'},{id:'blue',name:'Xanh mây',hex:'#9bb7d0'},{id:'rose',name:'Hồng đất',hex:'#cfa9a0'}]);
export const kitchenColour=id=>KITCHEN_COLOURS.find(c=>c.id===id)||KITCHEN_COLOURS[0];
const clamp=n=>Math.max(0,Math.min(1,n)),ease=n=>{const t=clamp(n);return t*t*(3-2*t);},mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
export function kitchenTravel(from,to,t,lift=20){const p=ease(t);return mix(from,to,p).map((v,i)=>v+(i===2?lift*Math.sin(Math.PI*p):0));}
function thereAndBack(t){return t<.3?ease(t/.3):t<.72?1:1-ease((t-.72)/.28);}
export function miniKitchenPose(s){
 const kind=s.motion?.kind,p=clamp(s.motion?.progress||0),origin=KITCHEN_POINTS;
 let pot=[...(s.pot==='hob'?origin.hob:origin.trivet)];
 if(kind==='pot-on')pot=kitchenTravel(origin.trivet,origin.hob,p,25);
 if(kind==='pot-off')pot=kitchenTravel(origin.hob,origin.trivet,p,25);
 const handle=(s.handle?1:kind==='handle'?ease(p):0)*Math.PI/2;
 const pour=kind==='water'?thereAndBack(p):0,jug=kitchenTravel(origin.jug,[pot[0]+3,pot[1]+19,pot[2]+29],pour,8),jugTilt=pour*Math.PI*.37;
 const waterPart=s.water?1:kind==='water'?ease((p-.3)/.4):0;
 const tip=[jug[0],jug[1]-8*Math.cos(jugTilt)-17.3*Math.sin(jugTilt),jug[2]-8*Math.sin(jugTilt)+17.3*Math.cos(jugTilt)];
 const bowlLift=kind==='greens'?thereAndBack(p):0,bowl=kitchenTravel(origin.bowl,[pot[0],pot[1]+10,pot[2]+23],bowlLift,8);
 let veg=s.veg==='bowl'?[origin.bowl[0],origin.bowl[1],origin.bowl[2]+5]:s.veg==='pot'?[pot[0],pot[1],pot[2]+7]:[origin.plate[0],origin.plate[1],origin.plate[2]+2];
 if(kind==='greens')veg=p<.33?[bowl[0],bowl[1]-5*Math.sin(bowlLift*.8),bowl[2]+5*Math.cos(bowlLift*.8)]:kitchenTravel([pot[0],pot[1]+10-5*Math.sin(.8),pot[2]+23+5*Math.cos(.8)],[pot[0],pot[1],pot[2]+7],ease((p-.33)/.36),2);
 let ladle=[...origin.ladle],ladleTilt=0;
 if(kind==='stir'){const a=thereAndBack(p),angle=p*Math.PI*4;ladle=mix(origin.ladle,[pot[0]+Math.cos(angle)*5,pot[1]+Math.sin(angle)*5,pot[2]+10],a);}
 if(kind==='serve'){
  const start=[pot[0],pot[1],pot[2]+7],above=[origin.plate[0],origin.plate[1]-2,origin.plate[2]+6],end=[origin.plate[0],origin.plate[1],origin.plate[2]+2],liftEnd=[above[0],above[1],above[2]-1.4];
  veg=p<.72?kitchenTravel(start,above,ease((p-.2)/.52),24):kitchenTravel(above,end,ease((p-.72)/.12),0);
  ladle=p<.2?kitchenTravel(origin.ladle,[start[0],start[1],start[2]-1.4],ease(p/.2),12):p<.72?[veg[0],veg[1],veg[2]-1.4]:p<.84?liftEnd:kitchenTravel(liftEnd,origin.ladle,ease((p-.84)/.16),10);
  ladleTilt=p<.72?0:p<.84?ease((p-.72)/.12)*.85:(1-ease((p-.84)/.16))*.85;
 }
 const clothHome=kitchenCabinetPoint('right',origin.cloth,s.doors?.right||0);
 let cloth=[...clothHome];if(kind==='wipe'){const a=thereAndBack(p);cloth=kitchenTravel(clothHome,[28+Math.sin(p*Math.PI*8)*11,28+Math.cos(p*Math.PI*5)*8,88.4],a,12);}
 return {pot,handle,jug,jugTilt,tip,waterPart,jugWater:1-waterPart,stream:kind==='water'&&p>.3&&p<.7,bowl,bowlTilt:bowlLift*.8,veg,ladle,ladleTilt,ladleYaw:Math.PI/2+(kind==='stir'?p*Math.PI*2:0),cloth,clothFlat:kind==='wipe'?thereAndBack(p):0,spill:s.clean?0:kind==='wipe'?1-ease(p):1,boil:kind==='boil'?p:0};
}

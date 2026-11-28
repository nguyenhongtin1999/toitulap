import {kitchenTechnique,kitchenTechniqueStep,techniqueUsed,techniqueObjectEvent} from './mini-kitchen-techniques.ts';
import {kitchenTravel} from './mini-kitchen-scene.mjs';
export const TECHNIQUE_POINTS=Object.freeze({hob:[27,28,88],rest:[18,75,85.5],food:[43,112,85],jug:[10,112,85],oil:[9,92,85],plate:[43,84,85],spatula:[45,59,85],lid:[13,66,85.5],oven:[25,94,85]});
const clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);},back=p=>p<.3?smooth(p/.3):p<.7?1:1-smooth((p-.7)/.3);
export function kitchenTechniquePose(s){
 const tech=kitchenTechnique(s),run=s.technique;if(!tech||!run)return null;
 const step=kitchenTechniqueStep(s),kind=s.motion?.kind==='technique'?step?.kind:null,p=s.motion?.kind==='technique'?s.motion.progress:0,used=k=>techniqueUsed(s,k),oven=tech.tool==='oven';
 const tool=oven?[...TECHNIQUE_POINTS.oven]:kind==='tool'?kitchenTravel(TECHNIQUE_POINTS.rest,TECHNIQUE_POINTS.hob,p,18):[...(used('tool')?TECHNIQUE_POINTS.hob:TECHNIQUE_POINTS.rest)];
 const centre=oven?[25,94,95]:[tool[0],tool[1],tool[2]+(tech.tool==='steamer'?16:tech.tool==='pot'?9.6:2.6)];
 const foodHome=oven?[27,28,85.1]:TECHNIQUE_POINTS.food,plate=oven?[27,28,84.4]:TECHNIQUE_POINTS.plate;
 const pouring=['water','oil','food'].includes(kind),v=kind==='food'?back(p):0,bowl=kitchenTravel(foodHome,[centre[0],centre[1]+8,centre[2]+18],v,7),bowlTilt=v*.95;
 const foodPart=used('food')?1:kind==='food'?smooth((p-.32)/.34):0;
 const served=used('serve')?1:kind==='serve'?smooth((p-.45)/.4):0;
 const carrying=kind==='serve'?smooth((p-.16)/.16)*(1-served):0,inTool=foodPart*(1-served-carrying),inHand=foodPart*carrying;
 const lip=[bowl[0],bowl[1]-6*Math.sin(bowlTilt),bowl[2]+5*Math.cos(bowlTilt)];
 const foodAt=kind==='food'&&foodPart<1?kitchenTravel(lip,centre,smooth((p-.32)/.34),2):centre;
 const servedAt=[plate[0],plate[1],plate[2]+2],carryAt=kind==='serve'?kitchenTravel(centre,[plate[0],plate[1],plate[2]+7],smooth((p-.26)/.47),18):centre;
 const transferPoint=kind==='water'||kind==='oil'?back(p):0,source=kind==='oil'?TECHNIQUE_POINTS.oil:TECHNIQUE_POINTS.jug;
 const pourAt=kitchenTravel(source,[centre[0],centre[1]+10,centre[2]+23],transferPoint,6),pourTilt=transferPoint*1.03;
 const fluidPart=k=>used(k)?1:kind===k?smooth((p-.3)/.38):0;
 const water=fluidPart('water'),oil=fluidPart('oil');
 const lidClosed=used('lid')&&!used('uncover'),lidProgress=kind==='lid'?smooth(p):kind==='uncover'?1-smooth(p):Number(lidClosed);
 const lidTop=[tool[0],tool[1],tool[2]+(tech.tool==='steamer'?20:14)];
 const lid=kitchenTravel(TECHNIQUE_POINTS.lid,lidTop,lidProgress,18);
 const totalCooks=tech.steps.filter(x=>x.kind==='cook').length,pastCooks=tech.steps.slice(0,run.step).filter(x=>x.kind==='cook').length,cooked=clamp((pastCooks+(kind==='cook'?p:0))/Math.max(1,totalCooks));
 const movingUtensil=['stir','turn','serve'].includes(kind),swing=back(p),spatula=kind==='serve'?p<.26?kitchenTravel(TECHNIQUE_POINTS.spatula,centre,p/.26,14):p<.78?carryAt:kitchenTravel(servedAt,TECHNIQUE_POINTS.spatula,(p-.78)/.22,12):movingUtensil?kitchenTravel(TECHNIQUE_POINTS.spatula,[centre[0]+Math.cos(p*12)*3,centre[1]+Math.sin(p*12)*3,centre[2]+1],swing,9):[...TECHNIQUE_POINTS.spatula];
 // Oven tray travels through the front opening, never through the side of the oven.
 const ovenTransfer=oven&&['food','turn','serve'].includes(kind),ovenDoor=ovenTransfer?1.52*Math.min(smooth(p/.14),1-smooth((p-.86)/.14)):0;
 const trayRest=[27,28,85.1],trayRail=[25,94,95],trayFront=[64,94,95],trayClear=[64,28,95];
 let tray=used('serve')?trayRest:used('food')?trayRail:trayRest,ovenTurn=0;
 if(oven&&kind==='food')tray=p<.16?trayRest:p<.28?kitchenTravel(trayRest,trayClear,(p-.16)/.12,4):p<.48?kitchenTravel(trayClear,trayFront,(p-.28)/.2,0):p<.8?kitchenTravel(trayFront,trayRail,(p-.48)/.32,0):trayRail;
 if(oven&&kind==='turn'){tray=p<.18?trayRail:p<.38?kitchenTravel(trayRail,trayFront,(p-.18)/.2,0):p<.62?trayFront:p<.82?kitchenTravel(trayFront,trayRail,(p-.62)/.2,0):trayRail;ovenTurn=p<.38?0:p<.62?Math.sin((p-.38)/.24*Math.PI)*Math.PI:0;}
 if(oven&&kind==='serve')tray=p<.16?trayRail:p<.4?kitchenTravel(trayRail,trayFront,(p-.16)/.24,0):p<.6?kitchenTravel(trayFront,trayClear,(p-.4)/.2,0):p<.82?kitchenTravel(trayClear,trayRest,(p-.6)/.22,4):trayRest;
 const action=target=>techniqueObjectEvent(s,target);
 return {tech,step,kind,p,tool,centre,foodHome,plate,bowl,bowlTilt,foodPart,foodAt,remaining:1-foodPart,inTool,inHand,served,servedAt,carryAt,water,oil,pourAt,pourTilt,stream:pouring&&kind!=='food'&&p>.3&&p<.68,lid,lidClosed:lidProgress>.95,lidProgress,cooked,spatula,turn:used('turn')?Math.PI:kind==='turn'?smooth(p)*Math.PI:0,stir:kind==='stir'?Math.sin(p*16)*.1:0,ovenDoor,ovenTurn,tray,action};
}
export function kitchenTechniquePoint(s,key){
 const p=kitchenTechniquePose(s);if(!p)return null;
 return key==='method-tool'?[p.centre[0],p.centre[1],p.centre[2]+2]:key==='method-food'?p.tech.tool==='oven'?[p.tray[0],p.tray[1],p.tray[2]+4]:[p.bowl[0],p.bowl[1],p.bowl[2]+7]:key==='method-oil'?[...(p.kind==='oil'?p.pourAt:TECHNIQUE_POINTS.oil)].map((v,i)=>v+(i===2?12:0)):key==='method-jug'?[...(p.kind==='water'?p.pourAt:TECHNIQUE_POINTS.jug)].map((v,i)=>v+(i===2?14:0)):key==='method-lid'?[p.lid[0],p.lid[1],p.lid[2]+3]:key==='method-spatula'?[p.spatula[0],p.spatula[1],p.spatula[2]+2]:key==='method-plate'?p.tech.tool==='oven'?[p.tray[0],p.tray[1],p.tray[2]+4]:[p.plate[0],p.plate[1],p.plate[2]+3]:key==='method-heat'?p.tech.tool==='oven'?[45.4,112,107]:[44,13,88.2]:null;
}

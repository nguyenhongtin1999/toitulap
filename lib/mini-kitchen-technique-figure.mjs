import {kitchenTechniquePose,TECHNIQUE_POINTS} from './mini-kitchen-technique-scene.mjs';
import {createColorfiguresIsometric} from './colorfigures-isometric.mjs';
export function renderKitchenTechnique(s,{iso,act,cup,cylinder,material},scope){
 const p=kitchenTechniquePose(s);if(!p)return '';const {tech}=p,{P,shape,line,loft,roundBox,pd}=iso;
 const ring=(at,r)=>iso.xy(at[2],iso.ellipse(at[0],at[1],r,r,32));
 const transform=([x,y,z])=>[x,124-y,z],engine=(at,tilt=0)=>createColorfiguresIsometric({transform:([x,y,z])=>transform([at[0]+x,at[1]+y*Math.cos(tilt)-z*Math.sin(tilt),at[2]+y*Math.sin(tilt)+z*Math.cos(tilt)])});
 const tap=(key,svg)=>act(p.action(key),svg,key);
 function food(at,amount=1,kind=tech.food,colour){
  if(amount<.001)return '';const scale=Math.cbrt(amount),e=engine(at);let out='';
  for(let i=0;i<(kind==='peanuts'?24:kind==='greens'?14:7);i++){const a=i*2.4,x=Math.cos(a)*(kind==='peanuts'?Math.sqrt(i/24)*6:4.6)*scale,y=Math.sin(a)*(kind==='peanuts'?Math.sqrt(i/24)*6:4.6)*scale,z=i%2*.4;
   if(kind==='tofu')out+=e.roundBox(x-1.8*scale,y-1.4*scale,z,x+1.8*scale,y+1.4*scale,z+1.7*scale,.2,material(colour||(['braise','reduce'].includes(tech.id)?'#c99f61':p.cooked>.3?'#d5b16b':'#eee0b3')),.35);
   else if(kind==='carrot')out+=e.loft(ring([x,y,z],1.6*scale),ring([x,y,z+.8],1.6*scale),material('#e59c4d'))+e.shape(ring([x,y,z+.85],1.6*scale),'#efa94d',.25)+e.shape(ring([x,y,z+.88],.55*scale),'#f1ba6d',.1);
   else {const potato=kind==='potato',greens=kind==='greens',r=greens?[2.8,.9]:potato?[2,3]:[.65,1],points=iso.xy(z+(greens?.3:1)*scale,iso.ellipse(x,y,r[0]*scale,r[1]*scale,16));out+=e.shape(points,greens?(i%2?'#789950':'#5f8b4f'):potato?'#dbb56d':'#bd8867',.3);if(greens)out+=e.line([[x-2*scale,y,z],[x+2*scale,y,z+.3]],.22);}
  }return out;
 }
 let equipment='',objects=[];const [x,y,z]=p.tool,pot=tech.tool==='pot'||tech.tool==='steamer',lip=tech.tool==='steamer'?20:pot?13.5:4.4,r=pot?12.4:13;
 const empty=shape(ring([x,y,z+lip],r-.7),'#697d6c',.4),body=loft(ring([x,y,z],pot?9:8.8),ring([x,y,z+lip],r),material(pot?'#c4d3cb':'#68776a'))+empty;
 if(tech.tool!=='oven'){
  const opening=scope+'-method-opening',inside=`<defs><clipPath id="${opening}"><path d="${pd(ring([x,y,z+lip],r-.65))}"/></clipPath></defs><g clip-path="url(#${opening})">`;
  let contents='';if(p.water>.001)contents+=shape(ring([x,y,z+(pot?7:2)],10.9),['braise','reduce'].includes(tech.id)?'#b57d4c':'#aacdb9',.2);if(p.oil>.001)contents+=shape(ring([x,y,z+1.4],10.2),'#b9a75a',.1);
  contents+=food(p.foodAt,p.inTool);if(s.technique.level&&p.water>.8)for(let i=0;i<([0,3,5,8][s.technique.level]);i++)contents+=shape(ring([x+Math.cos(i*2.4)*7,y+Math.sin(i*2.4)*7,z+(pot?7.2:2.2)],.5),'#e3ead4',.12);
  let handle=pot?[-1,1].map(sign=>line([[x-4,y+sign*11.5,z+9],[x-4,y+sign*15,z+10],[x+4,y+sign*15,z+10],[x+4,y+sign*11.5,z+9]],1)).join(''):roundBox(x-1.7,y+11.8,z+2,x+1.7,y+29,z+4.5,.7,material('#be9d77'),.6);
  if(tech.tool==='steamer')for(const a of [0,Math.PI/4,Math.PI/2,Math.PI*3/4])contents+=line([[x-Math.cos(a)*11,y-Math.sin(a)*11,z+13.1],[x+Math.cos(a)*11,y+Math.sin(a)*11,z+13.1]],.24);
  equipment=tap('method-tool',body+inside+contents+'</g>'+handle);objects.push({at:p.tool,svg:equipment});
 }
 const bowlEngine=engine(p.bowl,p.bowlTilt);
 if(tech.tool!=='oven')objects.push({at:p.bowl,svg:tap('method-food',cup([0,0,0],7.3,5.6,'#efe3c7',bowlEngine)+food([p.bowl[0],p.bowl[1]-5*Math.sin(p.bowlTilt),p.bowl[2]+5*Math.cos(p.bowlTilt)],p.remaining))});
 if(tech.steps.some(x=>x.kind==='water')){const at=p.kind==='water'?p.pourAt:TECHNIQUE_POINTS.jug,e=engine(at,p.kind==='water'?p.pourTilt:0);objects.push({at,svg:tap('method-jug',`<g opacity=".55">${cup([0,0,0],5,14,'#c9dfcd',e)}</g>`+e.shape(ring([0,0,1+(1-p.water)*7],4.2),p.water>.99?'transparent':'#abcbb9',.2)+e.line([[0,5,12],[0,8,12],[0,8,4],[0,5,4]],1))});}
 if(tech.steps.some(x=>x.kind==='oil')){const at=p.kind==='oil'?p.pourAt:TECHNIQUE_POINTS.oil,e=engine(at,p.kind==='oil'?p.pourTilt:0);objects.push({at,svg:tap('method-oil',`<g opacity=".7">${e.loft(ring([0,0,0],3),ring([0,0,9],3),material('#d6d6a3'))}${e.loft(ring([0,0,9],3),ring([0,0,12],1),material('#d6d6a3'))}${e.shape(ring([0,0,12],1.1),'#64734e',.3)}</g>`)});}
 if(pot&&s.technique.tool){const a=ring(p.lid,12.3),b=ring([p.lid[0],p.lid[1],p.lid[2]+3.3],3);objects.push({at:[...p.lid].map((v,i)=>v+(i===2?2:0)),svg:tap('method-lid',`<g opacity=".48">${loft(a,b,material('#d3e2cd'))}</g>`+cylinder(p.lid[0],p.lid[1],p.lid[2]+3.5,1.7,1.5,'#62735d'))});}
 if(tech.tool!=='oven')objects.push({at:p.plate,svg:tap('method-plate',cup(p.plate,10,1.7,'#f4eacf')+food(p.servedAt,p.served))});
 if(tech.tool==='oven'){
  const [ox,oy,oz]=TECHNIQUE_POINTS.oven;
  const rear=roundBox(ox-17,oy-23,oz,ox-15,oy+23,oz+28,.7,material('#c1cab6'))+roundBox(ox-17,oy-23,oz,ox+18,oy-21,oz+28,.7,material('#d2d8c5'))+roundBox(ox-17,oy-23,oz,ox+18,oy+23,oz+2,.6,material('#e6debc'));
  const frame=roundBox(ox+17,oy-22,oz+2,ox+19,oy-18,oz+26,.5,material('#c9bd95'))+roundBox(ox+17,oy+18,oz+2,ox+19,oy+22,oz+26,.5,material('#c9bd95'));
  const roof=`<g opacity="${p.foodPart>.5?.2:1}">${roundBox(ox-17,oy-23,oz+26,ox+18,oy+23,oz+28,.8,material('#e6debc'))}</g>`;
  const trayTarget=p.step?.kind==='food'?'method-food':['serve','turn'].includes(p.step?.kind)?'method-spatula':p.step?.kind==='check'?'method-plate':'method-tool';
  const tray=`<g data-method-oven-tray="true">${tap(trayTarget,roundBox(p.tray[0]-13,p.tray[1]-16.5,p.tray[2],p.tray[0]+13,p.tray[1]+16.5,p.tray[2]+.8,.5,material('#afbbb0'),.5)+food([p.tray[0],p.tray[1],p.tray[2]+1.8]))}</g>`,external=p.tray[1]<70||p.tray[0]>46;
  const doorEngine=createColorfiguresIsometric({transform:([dx,dy,dz])=>transform([ox+19.5+dx*Math.cos(p.ovenDoor)+dz*Math.sin(p.ovenDoor),oy+dy,oz+2-dx*Math.sin(p.ovenDoor)+dz*Math.cos(p.ovenDoor)])});
  const door=`<g opacity=".35">${doorEngine.roundBox(-.2,-18,1,.2,18,23,.3,material('#a5bfab'),.4)}</g>`+doorEngine.line([[0,-19,0],[0,-19,24],[0,19,24],[0,19,0],[0,-19,0]],1.2)+doorEngine.line([[1,-14,21],[4,-14,21],[4,14,21],[1,14,21]],1.5);
  objects.push({at:[27,28,84.5],svg:roundBox(12.5,11,84.2,41.5,45,84.8,1,material('#b6986d'),.5)});
  objects.push({at:TECHNIQUE_POINTS.oven,svg:tap('method-tool',rear+(external?'':tray)+frame+roof+door)});if(external)objects.push({at:p.tray,svg:tray});
 }
 let svg=iso.byDepth(objects);
 if(p.stream){const start=[p.pourAt[0],p.pourAt[1]-13*Math.sin(p.pourTilt),p.pourAt[2]+13*Math.cos(p.pourTilt)];svg+=line([start,p.centre],.8,p.kind==='oil'?'#cab25b':'#acc9b4');}
 const ovenHand=tech.tool==='oven'&&['food','turn','serve'].includes(p.kind),e=engine(ovenHand?[p.tray[0]+14,p.tray[1],p.tray[2]+1]:p.spatula);svg+=tap('method-spatula',ovenHand?e.roundBox(-3,-3,0,3,3,2,1.2,material('#a9bca1'),.5):e.roundBox(-3.5,-4,0,3.5,4,.7,.5,material('#c9a77c'),.5)+e.roundBox(-.8,4,.4,.8,24,1.4,.5,material('#ba966b'),.4)+(tech.tool==='oven'?'':food(p.carryAt,p.inHand)));
 if(s.technique.level&&p.water>.8)for(let i=0;i<s.technique.level;i++){const pt=P([x+(i-1)*4,y+(p.lidClosed?10:0),z+lip+3]);svg+=`<path d="M${pt[0]} ${pt[1]}q-2 -3 0 -5t0 -5" fill="none" stroke="#edf1de" stroke-width=".6" opacity=".65"/>`;}
 const control=tech.tool==='oven'?[45.4,112,107]:[44,13,88.4];svg+=tap('method-heat',shape(ring(control,2.4),'transparent',0));
 return svg;
}

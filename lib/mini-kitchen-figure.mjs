import {furnitureFaceSvg} from './furniture-appearance.mjs';
/* Colorfigures / April Zhu, adapted to native scoped SVG; MIT notice: vendor/colorfigures-LICENSE.txt. */
import {createColorfiguresIsometric} from './colorfigures-isometric.mjs';
import {KITCHEN_POINTS,kitchenColour,miniKitchenPose} from './mini-kitchen-scene.mjs';
import {miniKitchenObjectAction} from './mini-kitchen-state.ts';
import {kitchenRecipePose} from './mini-kitchen-recipe-scene.mjs';
import {renderKitchenRecipe,kitchenRecipeAnchor,renderKitchenPresentation,kitchenPresentationFigureBox,kitchenRecipeIngredientBounds,kitchenRecipeIngredientSurface} from './mini-kitchen-recipe-figure.mjs';
import {guideConvexHull} from './model-guide-placement.mjs';
import {renderKitchenTechnique} from './mini-kitchen-technique-figure.mjs';
import {kitchenTechniquePoint} from './mini-kitchen-technique-scene.mjs';
import {KITCHEN_CABINET_DOORS,KITCHEN_CABINET_FRONT,KITCHEN_CABINET_ITEMS,kitchenCabinetPoint,kitchenCabinetAngle,kitchenCabinetSupports} from './mini-kitchen-cabinet.mjs';
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const transform=([x,y,z])=>[x,124-y,z],iso=createColorfiguresIsometric({transform}),{P,shape,line,box,roundBox,loft,material,silhouette,pd}=iso;
const act=(event,svg,part,attributes='')=>`<g data-kitchen-act="${esc(event)}"${part?` data-kitchen-part="${esc(part)}"`:''} ${attributes}>${svg}</g>`,ring=(x,y,z,r,n=32)=>iso.xy(z,iso.ellipse(x,y,r,r,n));
function cylinder(x,y,z,r,h,colour){const a=ring(x,y,z,r),b=ring(x,y,z+h,r);return loft(a,b,material(colour))+shape(b,colour,.5)+silhouette([...a,...b],1);}
function cup(at,r,h,colour,engine=iso){const [x,y,z]=at,a=ring(x,y,z,r*.5),b=ring(x,y,z+h,r);return engine.loft(a,b,material(colour))+engine.shape(b,colour,.5)+engine.shape(ring(x,y,z+h+.02,r*.8),'#e4e6d9',.35)+engine.silhouette([...a,...b],1);}
function tilted(at,angle,yaw=0){return createColorfiguresIsometric({transform:([x,y,z])=>{const ry=y*Math.cos(angle)-z*Math.sin(angle);return transform([at[0]+x*Math.cos(yaw)-ry*Math.sin(yaw),at[1]+x*Math.sin(yaw)+ry*Math.cos(yaw),at[2]+y*Math.sin(angle)+z*Math.cos(angle)]);}});}
function potSvg(s,pose){
 const [x,y,z]=pose.pot,a=ring(x,y,z,9),b=ring(x,y,z+12.5,12.6),inside=ring(x,y,z+12.5,11.8);
 let svg=act(miniKitchenObjectAction(s,'pot'),loft(a,b,material('#d3ded8'))+shape(b,'#c0cecb',.7)+shape(inside,'#6d8783',.5)+silhouette([...a,...b],1.5),'pot');
 if(pose.waterPart>.01)svg+=shape(ring(x,y,z+12.55,11.4),'#a5c9c1',.2);
 if(s.power&&s.water)for(let i=0;i<(s.power===1?3:9);i++)svg+=shape(ring(x+Math.sin(i*2.4)*7,y+Math.cos(i*2.4)*7,z+12.6,.55,12),'#e4efe5',.15);
 const engine=createColorfiguresIsometric({transform:([dx,dy,dz])=>transform([x+dx*Math.cos(pose.handle)-dy*Math.sin(pose.handle),y+dx*Math.sin(pose.handle)+dy*Math.cos(pose.handle),z+dz])});
 svg+=act('handle',engine.roundBox(11,-1.3,7,17,1.3,9,.5,material('#bbc8c5'))+engine.roundBox(15,-1.8,7.5,31,1.8,10.5,1.1,material('#c6a47c')));
 if(s.power){const count=s.power===1?1:3;for(let i=0;i<count;i++){const p=P([x+(i-(count-1)/2)*5,y,z+15]);svg+=`<path d="M${p[0]} ${p[1]}q-2 -3 0 -6t0 -6" fill="none" stroke="#f0f4e9" stroke-opacity=".7" stroke-width=".7"/>`;}}
 return svg;
}
function leafy(at){const [x,y,z]=at;let svg='';for(let i=0;i<10;i++){const a=i*2.4,dx=Math.cos(a)*4,dy=Math.sin(a)*4,leaf=iso.xy(z+i%3*.3,iso.ellipse(x+dx,y+dy,2.7,1.3,14));svg+=shape(leaf,i%2?'#8ba86c':'#618d5c',.35)+line([[x+dx-2,y+dy,z+.1],[x+dx+2,y+dy,z+.1]],.35);}return svg;}
function cabinetItemSvg(item){
 const engine=createColorfiguresIsometric({transform:([x,y,z])=>transform(item.kind==='pan'?[item.at[0]+z,item.at[1]+y,item.at[2]-x]:[item.at[0]+x,item.at[1]+y,item.at[2]+z])});
 const cyl=(z,r,h,colour)=>{const a=ring(0,0,z,r),b=ring(0,0,z+h,r);return engine.loft(a,b,material(colour))+engine.shape(b,colour,.35)+engine.silhouette([...a,...b],.65);};
 const annulus=(z,r,inner,colour)=>`<path d="${engine.pd(ring(0,0,z,r))}${engine.pd(ring(0,0,z,inner))}" fill="${colour}" fill-rule="evenodd" stroke="${colour}" stroke-width=".12"/>`;let svg='';
 if(item.kind==='bowls')for(let i=0;i<3;i++){
  const z=i*2.2,colour=i===1?'#b6c8b9':'#f4ecdd';svg+=cyl(z,3.7,.45,'#ded6c2')+engine.loft(ring(0,0,z+.45,3.8),ring(0,0,z+2.1,6),material(colour))+engine.loft(ring(0,0,z+2.1,6),ring(0,0,z+6.2,8.2),material(colour))+engine.shape(ring(0,0,z+6.2,7.8),i===1?'#8fa89b':'#dcd3be',.35)+engine.shape(ring(-.5,.4,z+6.21,5.3),i===1?'#b5c8ba':'#f0e7d5',0)+annulus(z+6.3,8.15,7.75,i===1?'#a0b9a9':'#fcf5e6');
 }
 if(item.kind==='plates')for(let i=0;i<4;i++){
  const z=i*.75;svg+=engine.loft(ring(0,0,z+.2,5.4),ring(0,0,z+1.45,8.8),material('#f3ecda'))+engine.shape(ring(0,0,z+1.5,8.65),'#f4eddf',.35)+engine.shape(ring(0,0,z+1.51,6.7),'#e8decb',.18)+annulus(z+1.62,8.7,8.45,'#cab991');
 }
 if(item.kind==='containers')for(let i=0;i<2;i++){
  const z=i*7.3;svg+=`<g opacity=".34">${engine.roundBox(-9,-8,z,9,8,z+.6,1.4,material('#cdded7'),.4)}`;
  const sides=[[[9,-6.5,z+.5],[9,6.5,z+.5],[9,6.5,z+6.2],[9,-6.5,z+6.2]],[[7.5,-8,z+.5],[-7.5,-8,z+.5],[-7.5,-8,z+6.2],[7.5,-8,z+6.2]]];for(const side of sides)svg+=engine.shape(side,'#e3efe7',.5);svg+='</g>';
  svg+=engine.roundBox(-9.3,-8.3,z+6.07,9.3,8.3,z+6.52,1.5,material('#e4e6db'),.35)+engine.roundBox(-9.5,-8.5,z+6.4,9.5,8.5,z+7.2,1.6,material(i?'#a7bcb0':'#dbc9a5'),.5)+engine.roundBox(8.95,-2.2,z+5.55,9.75,2.2,z+6.65,.25,material(i?'#8ea69a':'#c6ae82'),.3);
 }
 if(item.kind==='basket'){
  svg+=engine.roundBox(-9.25,-7.75,0,9.25,7.75,1,1.8,material('#cfc5a7'),.45);
  for(const sign of [-1,1]){for(let x=-7.5;x<=7.5;x+=2.5)svg+=engine.line([[x,sign*7.8,1],[x*1.12,sign*9.3,10.2]],.6);for(let y=-5;y<=5;y+=2.5)svg+=engine.line([[sign*9.3,y,1],[sign*10.9,y*1.15,10.2]],.6);}
  for(const z of [2.3,5.5,8.7,10.2]){const w=19+z*.25,d=16+z*.25,t=z===10.2?.48:.24,outer=iso.xy(z,iso.rounded(-w/2-t,-d/2-t,w/2+t,d/2+t,1.8)),inner=iso.xy(z,iso.rounded(-w/2+t,-d/2+t,w/2-t,d/2-t,1.4));svg+=`<path d="${engine.pd(outer)}${engine.pd(inner)}" fill="#d9cfb1" fill-rule="evenodd" stroke="#b9ab8b" stroke-width=".12"/>`;}
 }
 if(item.kind==='jar'){
  const h=item.height,fill=h*.68;svg+=`<g opacity=".22">${cyl(0,6,h-.5,'#d9e6dc')}</g>`+cyl(1,4.85,fill,item.colour);
  for(let i=0;i<62;i++){const a=i*2.399963,top=i>=42,r=top?Math.sqrt((i-41.5)/20)*4.5:4.9,x=Math.cos(a)*r,y=Math.sin(a)*r,z=top?fill+1.1:1.5+(fill-1)*(i+.5)/42;if(!top&&x-y<0)continue;const points=iso.xy(z,iso.ellipse(x,y,item.id==='rice-jar'?.23:.45,item.id==='rice-jar'?.6:.55,10));svg+=engine.shape(points,i%3===0?'#e7d6b1':item.colour,.13);}
  svg+=`<g opacity=".17">${cyl(.4,6,h-1.2,'#e6f4ee')}</g>`+cyl(h-.77,5.8,.45,'#d7cfb8')+cyl(h-.52,6.3,1.25,'#c1a27a');svg+=engine.line([[5.7,-1,2],[5.7,-1,h-3]],.8);
 }
 if(item.kind==='stockpot'){
  svg+=cyl(0,10.6,.8,'#aebbb5')+engine.loft(ring(0,0,.8,10.7),ring(0,0,17.8,12.5),material('#c8cfcb'))+engine.shape(ring(0,0,18.15,11.9),'#71877d',.4)+annulus(18.25,12.5,11.9,'#dce3de');
  svg+=`<g opacity=".58">${engine.loft(ring(0,0,18.5,12.25),ring(0,0,21.1,5),material('#dce9e0'))}${engine.shape(ring(0,0,21.35,5),'#deece3',.2)}</g>`+annulus(18.5,12.5,12,'#b6c3bb')+cyl(21.3,1.8,1.9,'#465049');
  for(const sign of [-1,1])svg+=engine.line([[-4,sign*11.8,12.5],[-4,sign*15,14],[4,sign*15,14],[4,sign*11.8,12.5]],1.3)+engine.roundBox(-3.6,sign*15.2-1,12.95,3.6,sign*15.2+1,15.05,.6,material('#48534b'),.4);
 }
 if(item.kind==='pan')svg+=engine.loft(ring(0,0,0,5.8),ring(0,0,3.2,8.5),material('#65766a'))+engine.shape(ring(0,0,3.25,8.2),'#39483f',.35)+engine.shape(ring(-.4,.3,3.26,6.2),'#4c5c50',0)+annulus(3.3,8.5,8.15,'#b9c5bc')+engine.roundBox(-10.3,-.75,1.37,-7.3,.75,2.02,.25,material('#bac3bd'),.3)+engine.roundBox(-16.15,-1.3,.9,-8.85,1.3,2.45,1,material('#b99c76'),.45)+engine.shape(ring(-14.8,0,2.58,.55,14),'#44564a',.3);
 return `<g data-cabinet-item="${item.id}" data-cabinet-side="${item.side}">${svg}</g>`;
}
export function kitchenFigureBox(s){const presented=kitchenPresentationFigureBox(s);if(presented)return presented;const box=s?.technique&&!s?.doors?.left&&!s?.doors?.right?{x:-115,y:-110,width:182,height:170}:s?.recipe&&!s?.doors?.left&&!s?.doors?.right?{x:-115,y:-104,width:182,height:164}:{x:-115,y:-111,width:182,height:225};if(!s?.doors?.left&&!s?.doors?.right)return box;const points=kitchenCabinetSupports(s).map(P),right=Math.max(67,...points.map(p=>p[0]+5)),bottom=Math.max(114,...points.map(p=>p[1]+5));return {...box,width:right-box.x,height:bottom-box.y};}
export function kitchenFallbackAnchor(anchor,width,height,state){if(!anchor||width<=0||height<=0)return null;const box=kitchenFigureBox(state),scale=Math.min(width/box.width,height/box.height),w=box.width*scale,h=box.height*scale;return {x:((width-w)/2+w*anchor.x/100)/width*100,y:((height-h)/2+h*anchor.y/100)/height*100};}
export function createMiniKitchenFigure(){return {ingredientOutline(s,id){const b=kitchenFigureBox(s);return guideConvexHull(kitchenRecipeIngredientSurface(s,id).map(P).map(p=>({x:(p[0]-b.x)/b.width*100,y:(p[1]-b.y)/b.height*100})));},trayBottom(s){const b=kitchenFigureBox(s),points=kitchenRecipePose(s).showcase.supports.slice(0,8).map(P);return (Math.max(...points.map(p=>p[1]))-b.y)/b.height*100;},ingredientBounds(s,id){const points=kitchenRecipeIngredientBounds(s,id).map(P),b=kitchenFigureBox(s),left=Math.min(...points.map(p=>p[0])),top=Math.min(...points.map(p=>p[1])),right=Math.max(...points.map(p=>p[0])),bottom=Math.max(...points.map(p=>p[1]));return {x:(left-b.x)/b.width*100,y:(top-b.y)/b.height*100,width:(right-left)/b.width*100,height:(bottom-top)/b.height*100};},viewBox:'-115 -111 182 225',viewBoxFor(s){const b=kitchenFigureBox(s);return `${b.x} ${b.y} ${b.width} ${b.height}`;},guideAnchor(s,key){
 const pose=miniKitchenPose(s);let p=key==='pot'?pose.pot.map((v,i)=>v+(i===2?12.5:0)):key==='handle'?[pose.pot[0]+Math.cos(pose.handle)*24,pose.pot[1]+Math.sin(pose.handle)*24,pose.pot[2]+9]:key==='jug'?[pose.jug[0],pose.jug[1]-18.5*Math.sin(pose.jugTilt),pose.jug[2]+18.5*Math.cos(pose.jugTilt)]:key==='bowl'?[pose.bowl[0],pose.bowl[1]-6.6*Math.sin(pose.bowlTilt),pose.bowl[2]+6.6*Math.cos(pose.bowlTilt)]:key==='ladle'?[pose.ladle[0]+3*Math.sin(pose.ladleTilt)*Math.sin(pose.ladleYaw),pose.ladle[1]-3*Math.sin(pose.ladleTilt)*Math.cos(pose.ladleYaw),pose.ladle[2]+3*Math.cos(pose.ladleTilt)]:key==='cloth'?pose.cloth:KITCHEN_POINTS[key];if(s.recipe)p=kitchenRecipeAnchor(s,key)||p;if(s.technique)p=kitchenTechniquePoint(s,key)||p;if(!p)return null;const [x,y]=P(p),b=kitchenFigureBox(s);return {x:(x-b.x)/b.width*100,y:(y-b.y)/b.height*100};
 },render(s,scope='mini-kitchen'){
 if(s.recipe?.presentation)return renderKitchenPresentation(s,{iso,act,cup,cylinder,material});
 const pose=miniKitchenPose(s),cab=material(kitchenColour(s.colour).hex),corners=[[0,0,0],[54,0,0],[54,124,0],[0,124,0]];let svg=`<g opacity=".5">${iso.shadow([...corners,...corners.map(([x,y])=>[x,y,84])])}</g>`;
 for(const x of [6,48])for(const y of [5,119])svg+=roundBox(x-2,y-2,0,x+2,y+2,9,.7,material('#af906d'),.6);
 svg+=roundBox(2,2,7.5,5,122,79.5,.7,cab,1)+roundBox(2,2,7.5,52,4.5,79.5,.7,cab,1)+roundBox(2,119.5,7.5,52,122,79.5,.7,cab,1)+roundBox(2,2,7.5,52,122,11.5,.7,cab,1);
 for(const side of ['left','right']){const spec=KITCHEN_CABINET_DOORS[side],y=spec.centre,clip=esc(scope+'-'+side+'-cupboard');svg+=`<defs><clipPath id="${clip}"><path d="${pd([[53,y-26,12],[53,y+26,12],[53,y+26,75],[53,y-26,75]])}"/></clipPath></defs><g clip-path="url(#${clip})">`+shape([[5,y-26,12],[5,y+26,12],[5,y+26,76],[5,y-26,76]],'#d9c8a8',.4)+roundBox(4,y-26,11.3,50,y+26,12.9,.2,material('#d8c5a3'),.5)+roundBox(4,y-26,40.1,50,y+26,41.5,.2,material('#ddcdb0'),.6);
  if(s.doors?.[side]>.001)svg+=iso.byDepth(KITCHEN_CABINET_ITEMS.filter(item=>item.side===side&&!(s.recipe&&s.recipe.id!=='soup'&&item.kind==='pan')).map(item=>({at:item.at,svg:cabinetItemSvg(item)})));
  svg+='</g>';
 }
 for(const y of [3.2,62,120.8])svg+=roundBox(50.6,y-1.2,10.5,52.2,y+1.2,78,.3,cab,.7);
 svg+=roundBox(2,2,76,52,122,79.5,.6,cab,.8);
 const front=KITCHEN_CABINET_FRONT;
 svg+=iso.byDepth(['left','right'].map(side=>{
  const spec=KITCHEN_CABINET_DOORS[side],y=spec.centre,engine=createColorfiguresIsometric({transform:p=>transform(kitchenCabinetPoint(side,p,s.doors?.[side]||0))});
  let door=engine.roundBox(front.back,y-front.width/2,front.bottom,front.front,y+front.width/2,front.top,.25,cab,.85)+engine.roundBox(front.back-.3,y-front.width/2+3.5,front.bottom+3.5,front.back,y+front.width/2-3.5,front.top-3.5,.18,material('#e3d5ba'),.45)+engine.roundBox(front.front,y-front.width/2+4,front.bottom+4,front.panelFront,y+front.width/2-4,front.top-4,.18,cab,.5);
  if(s.appearance)door+=furnitureFaceSvg('kitchen',s.appearance,[[front.panelFront,y-front.width/2+4,front.top-4],[front.panelFront,y+front.width/2-4,front.top-4],[front.panelFront,y-front.width/2+4,front.bottom+4]],engine.P,scope+'-print-'+side);
  door+=engine.line([[54.65,y-9,67],[front.handleFront,y-9,68],[front.handleFront,y+9,68],[54.65,y+9,67]],1.4);
  if(side==='right')door+=engine.line([[54.7,101,63],[56.2,101,63],[56.2,117,63],[54.7,117,63]],1.3);
  const open=s.doors?.[side==='left'?'leftOpen':'rightOpen'];return {at:kitchenCabinetPoint(side,[front.front,y,44.65],s.doors?.[side]||0),svg:act('cabinet-'+side,door,'cabinet-'+side,`role="button" tabindex="0" aria-label="${open?'Đóng':'Mở'} cánh ${spec.label.toLowerCase()}" aria-expanded="${!!open}"`)};
 }));
 svg+=roundBox(-.5,0,79.5,54.5,124,84,1.5,material('#eee8db'),1.3);
 if(!s.recipe&&!s.technique)svg+=roundBox(4,62,84,31,89,85.2,.7,material('#c0a078'),.6)+roundBox(30,103,84,54,123,85.5,1,material('#c6a77c'),.6);
 if(s.technique?.id!=='roast'){
 svg+=roundBox(9,5,84,47,51,87.2,1.4,material('#deddd0'),1)+roundBox(9.5,5.4,87.2,46.5,50.6,87.7,1,material('#2e4540'),.7);
 for(const r of [12.7,14])svg+=`<path d="${pd(ring(27,28,87.8,r))}" fill="none" stroke="#879d91" stroke-width=".25"/>`;
 svg+=act(miniKitchenObjectAction(s,'power'),cylinder(44,13,87.8,1.8,.15,s.power?'#f3cf80':'#b1c7b6'),'power');
 for(const key of ['lower','raise']){const [x,y,z]=KITCHEN_POINTS[key],glyph=points=>`<path d="${pd(points,false)}" fill="none" stroke="#c1d4c1" stroke-width=".4" stroke-linecap="round"/>`;svg+=act(miniKitchenObjectAction(s,key),shape(ring(x,y,z,2.2,16),'transparent',0)+glyph([[x-1.1,y,z],[x+1.1,y,z]])+(key==='raise'?glyph([[x,y-1.1,z],[x,y+1.1,z]]):''),key);}
 const pos=P([44,28,88]);svg+=act(miniKitchenObjectAction(s,'display'),`<g><path d="${pd([[41,22,88],[46,22,88],[46,34,88],[41,34,88]])}" fill="#172c27"/><text x="${pos[0]}" y="${pos[1]+1}" fill="${s.hot?'#e9b471':'#b9cdb8'}" font-size="4.6" text-anchor="middle" font-family="monospace" font-weight="700">${s.power|| (s.hot&&s.technique?.id!=='roast'?'H':'·')}</text></g>`,'display');
 }
 if(!s.clean)for(let i=0;i<4;i++)svg+=`<g opacity="${pose.spill*.6}">${shape(ring(36-i*3,10+i%2*3,88,1),'#aeb589',0)}</g>`;
 if(s.technique)return svg+renderKitchenTechnique(s,{iso,act,cup,cylinder,material},scope);
 if(s.recipe)return svg+renderKitchenRecipe(s,{iso,act,cup,cylinder,material});
 const jugEngine=tilted(pose.jug,pose.jugTilt),bowlEngine=tilted(pose.bowl,pose.bowlTilt),waterHeight=1+pose.jugWater*12;
 const objects=[{at:pose.pot,svg:potSvg(s,pose)},{at:KITCHEN_POINTS.plate,svg:act('serve',cup(KITCHEN_POINTS.plate,9.2,1.7,'#f4eacf'))},
 {at:pose.jug,svg:act('water',`<g opacity=".55">${cup([0,0,0],6.2,18,'#cfe2d9',jugEngine)}${jugEngine.line([[0,6,15],[0,10,15],[0,10,5],[0,5.8,4]],1.6)}${jugEngine.shape([[-2,-5.6,17],[2,-5.6,17],[0,-8,17.3]],'#d5e5db',.35)}</g>${pose.jugWater>.02?shape(ring(pose.jug[0],pose.jug[1]-waterHeight*Math.sin(pose.jugTilt),pose.jug[2]+waterHeight*Math.cos(pose.jugTilt),5.5*(1-Math.sin(pose.jugTilt)*.5)),'#a9cfc7',.2):''}`)},
 {at:pose.bowl,svg:act('greens',cup([0,0,0],7.5,6.5,'#d5bda0',bowlEngine))}];
 svg+=iso.byDepth(objects);
 svg+=act(miniKitchenObjectAction(s,'vegetables'),leafy(pose.veg.map((v,i)=>v+(s.veg==='pot'&&i===2&&!s.motion?5.6:0))),'vegetables');
 const ladleEngine=tilted(pose.ladle,pose.ladleTilt,pose.ladleYaw);svg+=act(miniKitchenObjectAction(s,'ladle'),cup([0,0,0],5.8,2.2,'#bbcbc5',ladleEngine)+ladleEngine.line([[0,5,2],[0,20,5]],2)+ladleEngine.roundBox(-1.2,17,4,1.2,26,6,1,material('#bd9b72'),.7),'ladle');
 const [cx,cy,cz]=pose.cloth,a=kitchenCabinetAngle('right',s.doors?.right||0),clothPoint=dy=>[cx-Math.sin(a)*dy,cy+Math.cos(a)*dy];svg+=act('wipe',pose.clothFlat>.5?roundBox(cx-5,cy-6,cz,cx+5,cy+6,cz+.35,.5,material('#dac89a'),.4):shape([[-6,-5],[6,-5],[6,5],[-6,5]].map(([dy,dz])=>[...clothPoint(dy),cz+dz]),'#dbc99d',.6));
 if(pose.stream){const rim=[pose.pot[0],pose.pot[1],pose.pot[2]+13],clip=esc(scope+'-water');svg+=`<defs><clipPath id="${clip}"><path d="${pd(ring(...rim,11.5))}"/></clipPath></defs><path d="${pd([pose.tip,rim],false)}" fill="none" stroke="#8bbdb6" stroke-width="1.1"/><g clip-path="url(#${clip})">${line([rim,[rim[0],rim[1],rim[2]-5]],1.4)}</g>`;}
 return svg;
 }};}

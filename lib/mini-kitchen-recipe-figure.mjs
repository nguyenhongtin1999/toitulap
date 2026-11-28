import {createColorfiguresIsometric} from './colorfigures-isometric.mjs';
import {kitchenRecipePose} from './mini-kitchen-recipe-scene.mjs';
import {miniKitchenObjectAction} from './mini-kitchen-state.ts';
import {kitchenIngredientVessel} from './mini-kitchen-showcase-scene.mjs';
const transform=([x,y,z])=>[x,124-y,z];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
function engineAt(at,scale=1,tilt=0,spin=0){return createColorfiguresIsometric({transform:([x,y,z])=>{const yy=y*Math.cos(tilt)-z*Math.sin(tilt),zz=y*Math.sin(tilt)+z*Math.cos(tilt);return transform([at[0]+(x*Math.cos(spin)-yy*Math.sin(spin))*scale,at[1]+(x*Math.sin(spin)+yy*Math.cos(spin))*scale,at[2]+zz*scale]);}});}
function ring(e,z,r,n=24){return e.xy(z,e.ellipse(0,0,r,r,n));}
function food(item,recipe,at,volume,cooked=0,tilt=0,spin=0){
 if(volume<.001)return '';const scale=Math.cbrt(volume),e=engineAt(at,scale,tilt,spin),{shape,line,roundBox,material}=e;let out='';
 const flat=(x,y,z,rx,ry,colour,n=18)=>shape(e.xy(z,e.ellipse(x,y,rx,ry,n)),colour,.12);
 const scallions=(n,r,z)=>{let svg='';for(let i=0;i<n;i++){const a=i*2.4,d=Math.sqrt((i+.5)/n)*r,x=Math.cos(a)*d,y=Math.sin(a)*d;svg+=flat(x,y,z,.32,.23,'#5e8e43',12)+flat(x,y,z+.01,.15,.11,'#b8c587',10);}return svg;};
 if(item.kind==='beaten-egg')return flat(0,0,.15,8,8,'#eec450',40)+(recipe.id==='omelette'?scallions(20,6.8,.2):'');
 if(['water','oil','seasoning'].includes(item.kind)){if(item.kind==='water'&&recipe.id==='greens'&&cooked>.6)return '';const colour=item.kind==='water'&&recipe.id==='soup'&&cooked>0?'#dfa968':item.colour,r=item.kind==='seasoning'&&recipe.id!=='tofu'?2.8:item.kind==='oil'?6:8.5;return `<g opacity="${item.kind==='oil'?.6:1}">${flat(0,0,.15,r,r,item.kind==='seasoning'&&recipe.id==='tofu'?'#c66d42':colour,36)}</g>`;}
 if(item.kind==='egg'&&recipe.id==='omelette'){
  const edge=[];for(let i=0;i<64;i++){const a=i/64*Math.PI*2,r=8.7+Math.sin(a*7)*.15+Math.cos(a*11)*.1;edge.push([Math.cos(a)*r,Math.sin(a)*r,.65]);}
  out=shape(edge,cooked>.6?'#e9ba54':'#f2c552',.4);if(cooked>.6)for(let i=0;i<36;i++){const a=i*2.4,r=Math.sqrt((i+.5)/36)*8;out+=flat(Math.cos(a)*r,Math.sin(a)*r,.68,.16+(i%3)*.11,.12,'#bf8b3b',8);}return out+scallions(25,7.5,.72);
 }
 if(item.kind==='egg'){for(let i=0;i<22;i++){const a=i*2.4,r=Math.sqrt((i+.5)/22)*5,x=Math.cos(a)*r,y=Math.sin(a)*r;out+=shape([[x-1.4,y,.2],[x-.7,y+.5,.35],[x+.4,y+.15,.45],[x+1.5,y+.6,.3],[x+1.3,y+.95,.25],[x+.2,y+.5,.45],[x-.9,y+.8,.3]],'#f7dda1',.12);}return out;}
 if(item.kind==='herbs')return scallions(32,3.8,.3);
 const n=item.kind==='pork'?90:item.kind==='greens'?21:item.kind==='tofu'?8:item.kind==='tomato'?8:28;
 for(let i=0;i<n;i++){
  const a=i*2.3999,r=Math.sqrt((i+.5)/n)*5.5,x=Math.cos(a)*r,y=Math.sin(a)*r;
  if(item.kind==='tofu'){
   const xx=(i%3-1)*3.8,yy=(Math.floor(i/3)-1)*3.8;out+=roundBox(xx-1.6,yy-1.6,0,xx+1.6,yy+1.6,2.8,.4,material('#d8a85f'),.28)+roundBox(xx-1.35,yy-1.3,2.8,xx+1.35,yy+1.3,2.9,.2,material('#ebcc8d'),.1);
   for(let j=0;j<9;j++)out+=flat(xx+Math.sin(j*4+i)*1.1,yy+Math.cos(j*3+i)*1.1,2.93,.05+(j%3)*.03,.07,'#bd904b',7);
   if(cooked>.6)out+=flat(xx+.2,yy-.3,2.95,.7,.6,'#ce8050');
  }else if(item.kind==='tomato'){
   const xx=x*.64,yy=y*.64,points=[[xx,yy,0],[xx+1.9,yy,.25],[xx+1.5,yy+1.3,.3],[xx+.2,yy+1.9,.5],[xx-.9,yy+1.3,.3]];
   out+=shape(points,cooked>.6?'#cb6944':'#da5137',.3)+shape(points.map(([u,v,z])=>[xx+(u-xx)*.88,yy+(v-yy)*.88,z+.8]),'#ed9568',.1);
   for(let j=0;j<4;j++)out+=flat(xx+.6+Math.sin(j*2)*.45,yy+.8+Math.cos(j*2)*.45,1.3,.075,.15,'#efd49c',9);
  }else if(item.kind==='greens'){
   out+=line([[x-3,y,0],[x,y+.2,.25],[x+3,y+.4,.4]],.4);
   const leaf=[];for(let j=0;j<=12;j++){const u=j/12;leaf.push([x+(u-.4)*5.8,y+.7+Math.sin(u*Math.PI)*.85,.6+Math.sin(u*Math.PI)*.35]);}for(let j=12;j>=0;j--){const u=j/12;leaf.push([x+(u-.4)*5.8,y+.7-Math.sin(u*Math.PI)*.85,.6+Math.sin(u*Math.PI)*.35]);}
   out+=shape(leaf,cooked>.6?(i%2?'#487d39':'#5d8b41'):(i%2?'#4b8739':'#6c9a4a'),.15)+`<g stroke="#a2b573">${line([[x-2.2,y+.7,.65],[x+.5,y+.7,1],[x+3.4,y+.7,.65]],.12)}</g>`;
  }else if(item.kind==='aromatics'&&item.id==='shallot')out+=`<g stroke="#cbaaba">${line([[x-.6,y,0],[x-.3,y+.5,.15],[x+.3,y+.55,.15],[x+.7,y+.1,0]],.4)}</g>`;
  else if(item.kind==='pork'){
   const z=.4+(1-r/6)*.8+(i%3)*.12;out+=shape([[x-.5,y,z],[x-.25,y-.42,z+.15],[x+.4,y-.3,z+.1],[x+.55,y+.2,z],[x,y+.38,z+.2]],cooked>.55?(i%4?'#a47b54':'#bd9970'):item.colour,.12);
   if(i%4===0)out+=flat(x+.1,y+.1,z+.22,.12,.1,'#e3c4a3',8);
  }else out+=shape([[x-.4,y,.1],[x,y-.45,.2],[x+.45,y+.1,.35],[x,y+.5,.3]],item.colour,.12);
 }
 return out;
}
export function renderKitchenRecipe(s,{iso,act,cup,cylinder,material}){
 const pose=kitchenRecipePose(s);if(!pose)return '';const {recipe,pot}=pose,pan=recipe.tool==='pan',objects=[];
 const vessel=engineAt(pot),a=ring(vessel,0,9),b=ring(vessel,pan?4.3:12.5,pan?13:12.5);
 let body=vessel.loft(a,b,material(pan?'#667168':'#c9d4cc'))+vessel.shape(b,pan?'#394b40':'#738b7c',.65)+vessel.silhouette([...a,...b],1.2);
 const h=pan?3:8;body+=vessel.roundBox(-1.5,12,h,1.5,17,h+1,.4,material('#bbc7bd'),.45)+vessel.roundBox(-1.8,16,h,1.8,31,h+2.3,.8,material('#c2a078'),.6);
 if(s.power){const p=iso.P([pot[0],pot[1],pot[2]+(pan?7:15)]);body+=`<path d="M${p[0]} ${p[1]}q-2 -4 0 -7t0 -7" fill="none" stroke="#e7eee4" stroke-width=".8" opacity=".8"/>`;}
 objects.push({at:pot,svg:act(miniKitchenObjectAction(s,'pot'),body,'pot',`role="button" tabindex="0" aria-label="${pan?'Chảo':'Nồi'} nấu ${esc(recipe.title)}"`)});
 objects.push({at:pose.plate,svg:act(miniKitchenObjectAction(s,'ladle'),cup(pose.plate,pan?10.6:10,pan?2:6.5,'#f4e9ce'),'plate')});
 for(const entry of pose.ingredients){const {item,at,tilt,remaining}=entry,{small,r,h}=kitchenIngredientVessel(item),e=engineAt(at,1,tilt);
  const aa=ring(e,0,r*.45),bb=ring(e,h,r),inside=ring(e,h+.05,r*.86);let bowl=e.loft(aa,bb,material(item.kind==='water'?'#cbded5':small?'#d1dccb':'#eee2c6'))+e.shape(bb,'#ece7d8',.4)+e.shape(inside,'#d8d6bf',.25)+e.silhouette([...aa,...bb],.65);
  const rawAt=[at[0],at[1]-Math.sin(tilt)*(h-1),at[2]+Math.cos(tilt)*(h-1)],rawItem=item.kind==='egg'?{...item,kind:'beaten-egg',colour:'#efc452'}:item;
  bowl+=food(rawItem,recipe,rawAt,remaining*(small ? .065 : .18),0,tilt);
  objects.push({at,svg:act(miniKitchenObjectAction(s,'ingredient-'+item.id),`<g data-recipe-ingredient="${item.id}" data-remaining="${remaining.toFixed(3)}">${bowl}</g>`,'ingredient-'+item.id,`role="button" tabindex="0" aria-label="${esc(item.name+' · '+item.amount)}"`)});
 }
 let out=iso.byDepth(objects);
 for(const entry of [...pose.ingredients].sort((a,b)=>Number(!['water','oil','seasoning'].includes(a.item.kind))-Number(!['water','oil','seasoning'].includes(b.item.kind)))){const at=[entry.foodAt[0],entry.foodAt[1],entry.foodAt[2]+(entry.item.kind==='egg'&&recipe.id==='soup'?1:0)+(entry.item.kind==='egg'&&recipe.id==='omelette'?pose.flipLift:0)];out+=act(miniKitchenObjectAction(s,'pot'),`<g data-recipe-portion="${entry.item.id}" data-added="${entry.added.toFixed(3)}">${food(entry.item,recipe,at,entry.added*pose.inPot,pose.cooked,entry.item.kind==='egg'&&recipe.id==='omelette'?pose.flip:0,pose.stir)}</g>`);out+=food(entry.item,recipe,pose.servingAt,entry.added*pose.served,pose.cooked)+food(entry.item,recipe,pose.payloadAt,entry.added*pose.carried,pose.cooked);}
 const e=engineAt(pose.ladle,1,0,Math.PI/2),utensil=pan?e.roundBox(-4,-5,0,4,5,.6,.5,material('#bfa17a'),.6):e.shape(ring(e,2.5,5.5),'#b4c7bc',.7);
 out+=act(miniKitchenObjectAction(s,'ladle'),utensil+e.line([[0,4,1],[0,11,3],[0,20,5]],1.4)+e.roundBox(-1.2,17,4,1.2,25,6,.7,material('#b89a76'),.4),'ladle',`role="button" tabindex="0" aria-label="Dụng cụ đảo và múc"`);
 return `<g data-recipe-scene="${recipe.id}">${out}</g>`;
}
export function kitchenPresentationFigureBox(s){
 if(!s?.recipe?.presentation)return null;if(s.recipe.presentation.kind==='review')return {x:-52.58,y:-50,width:48,height:48};
 const pose=kitchenRecipePose(s),e=engineAt([0,0,0]),points=pose.showcase.supports.map(e.P),x=Math.min(...points.map(p=>p[0]))-2.5,y=Math.min(...points.map(p=>p[1]))-2.5;
 return {x,y,width:Math.max(...points.map(p=>p[0]))-x+2.5,height:Math.max(...points.map(p=>p[1]))-y+2.5};
}
export function kitchenRecipeIngredientSurface(s,id){
 const entry=kitchenRecipePose(s).ingredients.find(i=>i.item.id===id),v=kitchenIngredientVessel(entry.item),points=[];
 for(const [r,z]of [[v.r*.45,0],[v.r,v.h],[v.r*.85,v.h+(entry.item.kind==='tofu'?.8:0)]])for(let i=0;i<40;i++){const a=i/40*Math.PI*2;points.push([entry.at[0]+Math.cos(a)*r*entry.scale,entry.at[1]+Math.sin(a)*r*entry.scale,entry.at[2]+z*entry.scale]);}return points;
}
export function kitchenRecipeIngredientBounds(s,id){
 const pose=kitchenRecipePose(s),entry=pose.ingredients.find(i=>i.item.id===id),v=kitchenIngredientVessel(entry.item),r=v.r*entry.scale,h=Math.max(v.h,v.small?4.3:8.8)*entry.scale,points=[];
 for(const x of [-r,r])for(const y of [-r,r])for(const z of [0,h])points.push([entry.at[0]+x,entry.at[1]+y,entry.at[2]+z]);return points;
}
export function renderKitchenPresentation(s,{iso,act,cup,cylinder,material}){
 const pose=kitchenRecipePose(s),show=pose?.showcase;if(!show)return '';let out='';
 if(show.overview){const [sx,sy]=show.trayScale;out+=iso.roundBox(28-28*sx,63-25*sy,94.4,28+28*sx,63+25*sy,95.6,2.8,material('#d7b98b'),.6)+iso.roundBox(28-26*sx,63-23*sy,95.6,28+26*sx,63+23*sy,95.8,2.4,material('#eee4ce'),.25);}
 else out+=cylinder(28,63,94.5,11.1*show.plinthScale,1.5,'#e6d6ad');
 if(show.kind==='ingredients'){
  const objects=[];for(const entry of pose.ingredients){if(!entry.visible)continue;const {item,at}=entry,{small,r,h}=kitchenIngredientVessel(item),e=engineAt(at,entry.scale,0,entry.rotation),aa=ring(e,0,r*.45),bb=ring(e,h,r);
   let bowl=e.loft(aa,bb,material(item.kind==='water'?'#cbded5':small?'#d1dccb':'#eee2c6'))+e.shape(bb,'#ece7d8',.4)+e.shape(ring(e,h+.05,r*.86),'#d8d6bf',.25)+e.silhouette([...aa,...bb],.65);
   const rawItem=item.kind==='egg'?{...item,kind:'beaten-egg',colour:'#efc452'}:item;
   bowl+=food(rawItem,pose.recipe,[at[0],at[1],at[2]+(h-1)*entry.scale],(small?.065:.18)*entry.scale**3,0,0,entry.rotation);
   objects.push({at,svg:`<g data-recipe-ingredient="${item.id}" data-remaining="1.000" aria-label="${esc(item.name+' · '+item.amount)}">${bowl}</g>`});
  }out+=iso.byDepth(objects);
 }else{
  out+=cup(pose.plate,pose.recipe.tool==='pot'?10:10.6,pose.recipe.tool==='pot'?6.5:2,'#f4e9ce');
  for(const entry of [...pose.ingredients].sort((a,b)=>Number(!['water','oil','seasoning'].includes(a.item.kind))-Number(!['water','oil','seasoning'].includes(b.item.kind))))out+=food(entry.item,pose.recipe,pose.servingAt,entry.added,pose.cooked,0,show.spin);
 }
 return `<g data-recipe-scene="${pose.recipe.id}" data-kitchen-presentation="${show.kind}" data-presentation-slide="${show.index}">${out}</g>`;
}
export function kitchenRecipeAnchor(s,key){const pose=kitchenRecipePose(s);if(!pose)return null;const ingredient=pose.ingredients.find(i=>'ingredient-'+i.item.id===key);if(ingredient)return [ingredient.at[0],ingredient.at[1],ingredient.at[2]+(kitchenIngredientVessel(ingredient.item).h+.8)*ingredient.scale];if(key==='pot')return [pose.pot[0],pose.pot[1],pose.pot[2]+(pose.recipe.tool==='pan'?5:13)];if(key==='ladle')return pose.ladle;return null;}

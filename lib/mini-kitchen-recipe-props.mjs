import * as THREE from 'three';
import {kitchenRecipePose,RECIPE_PLATE} from './mini-kitchen-recipe-scene.mjs';
import {miniKitchenObjectAction} from './mini-kitchen-state.ts';
import {createKitchenFoodBuilder} from './mini-kitchen-food.mjs';
import {kitchenIngredientVessel} from './mini-kitchen-showcase-scene.mjs';

/** Prepared food, reusable dishes and cooked portions. Geometry is allocated once. */
export function buildKitchenRecipeProps(root,pot,targets,api){
 const {box,cup,tube,cylinder,mesh,mat,trackMaterial}=api;
 const food=createKitchenFoodBuilder(api);
 const scene=new THREE.Group();scene.name='recipe-mise-en-place';root.add(scene);
 const showcase=new THREE.Group();showcase.name='recipe-showcase-stage';scene.add(showcase);
 const tray=box(showcase,[28,63,95],[56,50,1.2],'#dbbd8e',2.8,'wood','showcase-preparation-tray');
 const trayTop=box(showcase,[28,63,95.65],[52,46,.2],'#eee4ce',2.5,'matte','showcase-tray-inlay');
 const riser=cylinder(showcase,[28,63,95.25],11.1,1.5,'#e6d6ad','ceramic','showcase-serving-plinth');
 const pan=new THREE.Group();pan.name='recipe-frying-pan';pot.add(pan);
 cup(pan,[[0,0],[8.7,0],[10.5,.5],[12.8,3.8],[13,4.2],[12.4,4.3],[10,1],[0,1]],'#58635d','metal','pan-body');
 cup(pan,[[0,1.05],[9.8,1.05],[12.25,4.2]],'#3c4942','matte','pan-nonstick-interior');
 cylinder(pan,[0,0,.1],8.7,.25,'#c7ceca','brushed','pan-induction-base');
 const plate=new THREE.Group();plate.name='recipe-serving-dish';plate.position.set(...RECIPE_PLATE);scene.add(plate);
 const shallow=cup(plate,[[0,0],[5.5,0],[9,1],[10.6,1.5],[10.5,2],[8,1.15],[0,.8]],'#f7f0da','ceramic','recipe-plate');
 const rim=mesh(plate,new THREE.TorusGeometry(10.2,.055,6,64),mat('#879b80','ceramic'),[0,0,1.84],'fine-plate-rim');
 const foot=cup(plate,[[4.2,-.22],[4.5,-.22],[4.6,.1]],'#dedaca','ceramic','plate-foot-ring');
 const deep=cup(plate,[[0,0],[4,0],[8.6,2],[10,6.2],[9.8,6.7],[9,6.5],[7.9,2.8],[0,1.2]],'#f1e9d3','ceramic','recipe-soup-bowl');
 const ladle=new THREE.Group();ladle.name='recipe-utensil';scene.add(ladle);
 const scoop=cup(ladle,[[0,0],[2,0],[5.3,1.8],[5.5,2.8],[5.2,3],[2,1],[0,.7]],'#c4cfca','brushed','recipe-ladle');
 const spatula=box(ladle,[0,0,1.2],[8,10,.65],'#c5a074',.6,'wood','recipe-spatula');
 tube(ladle,[[0,4,1.7],[0,10,3],[0,20,5]],.4,'#b6c4bc','metal','utensil-shaft');box(ladle,[0,20,5],[2.5,9,1.8],'#b79672',.8,'wood','utensil-grip');
 const all=[];
 const flow=mesh(scene,new THREE.CylinderGeometry(.27,.38,1,10),trackMaterial(mat('#d6ad45','enamel').clone()),[0,0,0],'recipe-pour-stream');
 const flowFrom=new THREE.Vector3(),flowTo=new THREE.Vector3(),flowDirection=new THREE.Vector3(),flowUp=new THREE.Vector3(0,1,0);
 function ensureRecipe(recipe){
  if(all.some(set=>set.recipe.id===recipe.id))return;
  const set=new THREE.Group();set.name='recipe-'+recipe.id;scene.add(set);const items=[];
  for(const item of recipe.ingredients){
   const bowl=new THREE.Group();bowl.name='ingredient-'+item.id;bowl.userData.action='ingredient:'+item.id;set.add(bowl);
   const {small,jug,r,h}=kitchenIngredientVessel(item);
   cup(bowl,[[0,0],[r*.45,0],[r*.75,1],[r,h-.3],[r-.15,h],[r-.55,h-.1],[r*.65,1.3],[0,.8]],item.kind==='water'?'#cce1db':small?'#d5ddd0':'#f5e8cd',item.kind==='water'?'glass':'ceramic','prepared-ingredient-dish');
   if(jug)tube(bowl,[[0,r,10],[0,r+3,10],[0,r+3,4],[0,r,3]],.4,'#bdcec5','glass','water-jug-handle');
   const raw=food(bowl,item,recipe),dest=food(set,item,recipe,true),served=food(set,item,recipe,true),payload=food(set,item,recipe,true);
   raw.group.position.z=item.kind==='water'?h*.68:small?2.9:5.25;
   if(small)raw.group.scale.setScalar(.56);
   items.push({item,bowl,raw,dest,served,payload,r,h,small,sourceScale:small?.56:item.kind==='water'&&!jug?.62:.82});
  }
  all.push({recipe,set,items});
 }
 const rawBrown=new THREE.Color('#d6978f'),cookedBrown=new THREE.Color('#9f7251');
 function updateFood(f,item,pose,volume,at){
  f.group.visible=volume>.001;if(!f.group.visible)return;f.group.position.set(...at);
  const scale=Math.cbrt(Math.max(.00001,volume))*(item.kind==='egg'&&pose.recipe.id==='omelette'?1.55:['oil','water','seasoning'].includes(item.kind)?1.9:1.05);
  const wilt=item.kind==='greens'?1-pose.cooked*.55:1;const liquid=item.kind==='seasoning'&&pose.recipe.id!=='tofu'?.36:item.kind==='water'&&pose.recipe.id==='greens'?Math.max(.02,1-pose.cooked):item.kind==='oil'?.72:1;f.group.scale.set(scale*liquid,scale*liquid,scale*wilt);f.group.rotation.set(0,0,pose.stir);
  for(const finish of f.finishes)finish.visible=pose.cooked>.55;
  if(item.kind==='tomato'){f.group.scale.z*=1-pose.cooked*.3;for(const m of f.changing)m.color.set(pose.cooked>.5?'#c95e39':'#d95037');}
  if(item.kind==='tofu')for(const m of f.changing)m.color.set(pose.cooked>.7?'#d4a263':'#dfb269');
  if(item.kind==='pork')for(const m of f.changing)m.color.copy(rawBrown).lerp(cookedBrown,pose.cooked);
  if(item.kind==='egg'&&pose.recipe.id==='omelette'){f.group.rotation.y=pose.flip;f.group.position.z+=pose.flipLift;for(const m of f.changing){m.roughness=.25+pose.cooked*.45;m.color.set(pose.cooked>.6?'#e8b94b':'#f2c552');}}
 }
 return {scene,pan,plate,ladle,sets:all,
  setState(s){
   const pose=kitchenRecipePose(s);scene.visible=!!pose;pan.visible=!!pose&&!pose.showcase&&pose.recipe.tool==='pan';if(!pose)return;ensureRecipe(pose.recipe);
   showcase.visible=!!pose.showcase;tray.visible=trayTop.visible=!!pose.showcase?.overview;riser.visible=!!pose.showcase&&!pose.showcase.overview;riser.scale.set(pose.showcase?.plinthScale||1,1,pose.showcase?.plinthScale||1);plate.visible=!pose.showcase||pose.showcase.kind==='review';ladle.visible=!pose.showcase;plate.rotation.z=pose.showcase?.kind==='review'?pose.showcase.spin:0;
   if(pose.showcase?.overview){tray.scale.set(...pose.showcase.trayScale);trayTop.scale.set(...pose.showcase.trayScale);}
   shallow.visible=rim.visible=foot.visible=pose.recipe.tool!=='pot';deep.visible=!shallow.visible;scoop.visible=pose.recipe.tool==='pot';spatula.visible=!scoop.visible;
   flow.visible=false;
   plate.userData.action=miniKitchenObjectAction(s,'ladle');ladle.userData.action=miniKitchenObjectAction(s,'ladle');targets.set('ladle',ladle);targets.set('plate',plate);
   ladle.position.set(...pose.ladle);ladle.position.z-=.8;ladle.rotation.set(0,0,Math.PI/2+pose.stir);plate.position.set(...pose.plate);
   for(const set of all){set.set.visible=set.recipe.id===pose.recipe.id;if(!set.set.visible)continue;set.set.userData.action=miniKitchenObjectAction(s,'pot');
    set.items.forEach((entry,i)=>{const item=pose.ingredients[i],{bowl,raw,dest,served,payload}=entry;bowl.visible=item.visible;bowl.position.set(...item.at);bowl.scale.setScalar(item.scale);bowl.rotation.set(item.tilt,0,item.rotation,'ZYX');bowl.userData.action=miniKitchenObjectAction(s,bowl.name);targets.set(bowl.name,bowl);
     const sourceScale=Math.cbrt(item.remaining)*entry.sourceScale;raw.group.scale.set(sourceScale,sourceScale,sourceScale);raw.group.visible=item.remaining>.001;
     const offset=item.item.kind==='herbs'?(pose.recipe.id==='tofu'?3.1:pose.recipe.id==='pork'?1.2:1):item.item.kind==='aromatics'?.2:item.item.kind==='egg'&&pose.recipe.tool==='pot'?1.2:item.item.kind==='water'?-.5:0;
     const at=[item.foodAt[0],item.foodAt[1],item.foodAt[2]+offset];
     if(item.stream&&['oil','water','seasoning','egg'].includes(entry.item.kind)){
      flow.visible=true;flowFrom.set(item.at[0],item.at[1]-entry.r*Math.cos(item.tilt)-(entry.h-1)*Math.sin(item.tilt),item.at[2]-entry.r*Math.sin(item.tilt)+(entry.h-1)*Math.cos(item.tilt));flowTo.set(...pose.centre);flowDirection.copy(flowTo).sub(flowFrom);flow.position.copy(flowFrom).add(flowTo).multiplyScalar(.5);flow.scale.set(1,flowDirection.length(),1);flow.quaternion.setFromUnitVectors(flowUp,flowDirection.normalize());flow.material.color.set(entry.item.colour);
     }
     updateFood(dest,entry.item,pose,item.added*pose.inPot,at);updateFood(served,entry.item,pose,item.added*pose.served,[pose.servingAt[0],pose.servingAt[1],pose.servingAt[2]+offset]);updateFood(payload,entry.item,pose,item.added*pose.carried,[pose.payloadAt[0],pose.payloadAt[1],pose.payloadAt[2]+offset]);
     if(pose.showcase?.kind==='review')served.group.rotation.z=pose.showcase.spin;
    });
   }
  },targetPoint(key){const object=targets.get(key);if(!scene.visible||!object)return null;const entry=all.flatMap(s=>s.items).find(e=>e.bowl===object);return entry?object.localToWorld(new THREE.Vector3(0,0,entry.h+.8)):null;}
 };
}

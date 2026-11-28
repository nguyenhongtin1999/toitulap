// Only the GPU boundary is replaced: meshes, camera, ray tests and guide projections are native.
import {createMiniKitchenWorld,pickKitchenObject,projectKitchenGuide,projectKitchenIngredients} from '../lib/mini-kitchen-3d.mjs';
import {configureKitchenCamera} from '../lib/mini-kitchen-camera.mjs';
import {projectModelGuideFootprint} from '../lib/model-guide-footprint.mjs';
export function createMiniKitchenRenderer(){
 const fixture=globalThis.__kitchenFixture,world=createMiniKitchenWorld();fixture.created++;let disposed=false,span=200;
 return {draw(frame,view,width,height){if(disposed)throw Error('Disposed kitchen drawn');world.setState(frame);span=configureKitchenCamera(world.camera,view,width,height,frame);fixture.frame=structuredClone(frame);fixture.view={...view};fixture.draws++;fixture.vegetables=world.model.parts.vegetables.children.map(o=>o.uuid);},pick(x,y){return fixture.hit===undefined?pickKitchenObject(world.model,world.camera,x,y):fixture.hit;},ingredientAnchors(recipe){return projectKitchenIngredients(world.model,world.camera,recipe);},guideAnchor(key){return projectKitchenGuide(world.model,world.camera,key);},guideOutline(){return projectModelGuideFootprint(world.model.root,world.camera);},get span(){return span;},dispose(){if(disposed)throw Error('Kitchen disposed twice');disposed=true;fixture.disposed++;world.dispose();}};
}

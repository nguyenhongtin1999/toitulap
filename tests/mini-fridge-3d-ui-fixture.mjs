import {createMiniFridge3DWorld,pickMiniFridge3DObject} from '../lib/mini-fridge-3d-renderer.mjs';
import {projectMiniFridgeGuide} from '../lib/mini-fridge-3d-guide.mjs';
import {configureMiniFridgeCamera} from '../lib/mini-fridge-3d-camera.mjs';
import {projectModelGuideFootprint} from '../lib/model-guide-footprint.mjs';
/** GPU boundary only. The React viewport uses real model meshes, camera, rays and Cannon bodies. */
export function createMiniFridge3DRenderer(){
 const fixture=globalThis.__fridge3DFixture,world=createMiniFridge3DWorld();fixture.created++;let disposed=false,span=160;
 return {
  draw(frame,view,width,height){if(disposed)throw Error('Drawing disposed fridge');world.model.setState(frame);const object=world.model.inspect(view.inspectionId);span=configureMiniFridgeCamera(world.camera,view,width,height,object);fixture.inspected=object?.name;fixture.frame=structuredClone(frame);fixture.view={...view};fixture.draws++;fixture.moving=world.model.moving;fixture.foodIds=frame.items.map(i=>i.id);},
  guideAnchor(key){return projectMiniFridgeGuide(world.model,world.camera,key);},
  guideOutline(){return projectModelGuideFootprint(world.model.root,world.camera);},
  pick(x,y){return fixture.hit===undefined?pickMiniFridge3DObject(world.model,world.camera,x,y):fixture.hit;},
  step(dt){fixture.steps++;return world.model.step(dt);},get moving(){return world.model.moving;},get span(){return span;},settle(){fixture.settles++;world.model.settle();},
  dispose(){if(disposed)throw Error('Fridge disposed twice');disposed=true;fixture.disposed++;world.dispose();}
 };
}

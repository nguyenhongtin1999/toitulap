import {createPacking3DWorld,pickPacking3DObject} from '../lib/packing-3d-renderer.mjs';
import {configurePacking3DCamera,configurePackingInspectionCamera} from '../lib/packing-3d-model.mjs';
/** Only the GPU boundary is replaced. Geometry, camera matrices, ray casting and the React controls are real. */
export function createPacking3DRenderer(){
 const fixture=globalThis.__packing3DFixture,world=createPacking3DWorld();fixture.created++;let disposed=false,span=94;
 return {
  draw(frame,view,width,height){if(disposed)throw Error('Drawing after dispose');world.model.setState(frame);const object=world.model.inspect(view.inspectionId);if(object)span=configurePackingInspectionCamera(world.camera,view,object,width,height);else{configurePacking3DCamera(world.camera,view,frame,width,height);span=world.camera.top-world.camera.bottom;}fixture.inspected=object?.name;fixture.draws++;fixture.view={...view};fixture.frame={...frame};fixture.inventory=world.model.getView();fixture.appearance=world.model.getAppearance();},
  get span(){return span;},
  step(dt){return world.model.step(dt);},
  get moving(){return world.model.moving;},
  nudge(){fixture.nudges=(fixture.nudges||0)+1;return world.model.nudge();},
  settle(){world.model.settle();},
  pick(x,y){return fixture.hit===undefined?pickPacking3DObject(world.model,world.camera,x,y):fixture.hit;},
  dispose(){if(disposed)throw Error('Disposed twice');disposed=true;world.dispose();fixture.disposed++;}
 };
}

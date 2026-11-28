import * as THREE from 'three';
import {createWardrobeModel,configureWardrobeCamera} from '../lib/wardrobe-3d.mjs';
export function createWardrobeRenderer(){
 const fixture=globalThis.__wardrobeFixture,model=createWardrobeModel(),camera=new THREE.OrthographicCamera();fixture.created++;
 return {span:270,draw(frame,view,w,h){fixture.draws++;fixture.frame=frame;fixture.view={...view};model.setState(frame);configureWardrobeCamera(camera,view,w,h);fixture.names=model.inventory.children.map(o=>o.name);},pick(){return fixture.hit;},dispose(){fixture.disposed++;model.dispose();}};
}

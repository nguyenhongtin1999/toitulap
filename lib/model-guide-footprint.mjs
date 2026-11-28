import * as THREE from 'three';
import {guideConvexHull} from './model-guide-placement.mjs';

/** Conservative silhouette of visible model meshes, excluding the separate floor/shadow scene. */
export function projectModelGuideFootprint(root,camera){
 root.updateMatrixWorld(true);camera.updateMatrixWorld(true);const regions=[],matrix=new THREE.Matrix4(),view=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),v=new THREE.Vector3();
 root.traverseVisible(o=>{
  if(!o.isMesh)return;const materials=Array.isArray(o.material)?o.material:[o.material];if(materials.every(m=>m?.visible===false||m?.transparent&&m.opacity===0))return;
  let box;if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();box=o.boundingBox;}else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box=o.geometry.boundingBox;}if(!box||box.isEmpty())return;
  matrix.multiplyMatrices(view,o.matrixWorld);const points=[];
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){v.set(x,y,z).applyMatrix4(matrix);points.push({x:(v.x+1)*50,y:(1-v.y)*50});}
  const hull=guideConvexHull(points);if(hull.length>=3)regions.push(hull);
 });return regions;
}

import {World,Body,Box,Vec3,Material,ContactMaterial,SAPBroadphase} from 'cannon-es';
import {packingItemShape} from './packing-figure-layout.mjs';
const CM=.01,FLOOR=2.7;
const SOFT=new Set(['clothes','jacket','sleepwear','trousers','underwear','laundrybag','kit','care','pouch']);
const MASS={clothes:.22,jacket:.55,sleepwear:.3,trousers:.55,underwear:.06,laundrybag:.12,phone:.19,laptop:1.25,documents:.09,wallet:.13,keys:.08,charger:.16,bottle:.42,umbrella:.25,dental:.12,kit:.28,care:.32,book:.4,shoes:.68,pouch:.15};
/** Same five source compartments, with non-intersecting layers and side-by-side personal items. */
export function packingRealisticPlacement(p){
 const edits={laundrybag:{z:4.66},jacket:{z:5.93},clothes:{z:8.57},trousers:{z:10.14},sleepwear:{z:10.14},underwear:{z:11.72},
  shoes:{x:9.5,y:37,scale:.62,z:4.66},kit:{x:25,y:32.5,scale:.65,z:4.66},care:{x:24.8,y:41.4,scale:.7,z:4.66},pouch:{x:24.8,y:41.4,scale:.6,z:9.29},dental:{x:25,y:32.5,scale:.65,z:8.64,turn:1}};
 return {...p,...edits[p.kind]};
}
export function packingPhysicsProfile(kind){return {mass:MASS[kind]||.2,soft:SOFT.has(kind),friction:SOFT.has(kind)?.68:kind==='shoes'?.82:kind==='bottle'?.34:.46,restitution:SOFT.has(kind)?.015:kind==='shoes'?.09:.045};}
export function packingPhysicsOrigin(p){return [(p.half==='lid'?-1:1)*p.x,p.y,(p.z??4.65)-1.95];}
export function createPackingPhysics(){
 const world=new World({gravity:new Vec3(0,0,-9.81),allowSleep:true});world.broadphase=new SAPBroadphase(world);world.solver.iterations=14;world.solver.tolerance=.0001;world.defaultContactMaterial.contactEquationStiffness=2e7;world.defaultContactMaterial.contactEquationRelaxation=4;
 const records=new Map(),wall=new Material('woven-lining'),surfaceMaterials=new Map();let disposed=false,moving=false,elapsed=0,accumulator=0;
 function staticBox(x,y,z,w,d,h){const b=new Body({mass:0,material:wall});b.addShape(new Box(new Vec3(w*CM/2,d*CM/2,h*CM/2)));b.position.set(x*CM,y*CM,z*CM);world.addBody(b);}
 // Two real floors and raised inner walls. The hinge edge of each half is a wall too.
 for(const sign of [-1,1]){staticBox(sign*18,24.5,FLOOR-4,33,46,8);for(const x of [1.2,34.8])staticBox(sign*x,24.5,7.1,1.1,47,8.8);for(const y of [1.2,47.8])staticBox(sign*18,y,7.1,34,1.1,8.8);}
 world.addContactMaterial(new ContactMaterial(wall,wall,{friction:.65,restitution:.015}));
 function surface(kind){const profile=packingPhysicsProfile(kind),key=profile.soft?'cloth':kind==='shoes'?'rubber':kind==='bottle'?'metal':'solid';if(surfaceMaterials.has(key))return surfaceMaterials.get(key);
  const m=new Material(key);for(const [other,entry] of surfaceMaterials)world.addContactMaterial(new ContactMaterial(m,entry,{friction:(profile.friction+(other==='cloth'?.68:.46))/2,restitution:Math.min(.045,profile.restitution)}));
  world.addContactMaterial(new ContactMaterial(m,wall,{friction:profile.friction,restitution:profile.restitution}));world.addContactMaterial(new ContactMaterial(m,m,{friction:profile.friction,restitution:profile.restitution}));surfaceMaterials.set(key,m);return m;
 }
 function remove(key){const r=records.get(key);if(r){world.removeBody(r.body);records.delete(key);}}
 function ensure(key,placement,bounds){
  if(records.has(key))return records.get(key);const p=packingRealisticPlacement(placement),size=bounds||packingItemShape(p.kind),scale=p.scale??1,profile=packingPhysicsProfile(p.kind),height=Math.max(.3,size.h*scale),w=Math.max(.3,size.w*scale),d=Math.max(.3,size.d*scale),origin=packingPhysicsOrigin(p);
  const offset=new Vec3((size.cx||0)*scale*CM,(size.cy||0)*scale*CM,(size.cz??size.h/2)*scale*CM);
  const body=new Body({mass:profile.mass,material:surface(p.kind),linearDamping:.3,angularDamping:.7,allowSleep:true,sleepSpeedLimit:.08,sleepTimeLimit:.65});body.addShape(new Box(new Vec3(w*CM/2,d*CM/2,height*CM/2)));body.quaternion.setFromAxisAngle(new Vec3(0,0,1),(p.turn||0)*Math.PI/2);const delta=body.quaternion.vmult(offset);body.position.set(origin[0]*CM+delta.x,origin[1]*CM+delta.y,origin[2]*CM+delta.z);body.angularFactor.set(.24,.24,1);
  const record={key,kind:p.kind,p,body,offset,height,w,d,impact:0,quietTime:0,soft:profile.soft};body.addEventListener('collide',e=>{const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());if(speed>.05)record.impact=Math.max(record.impact,Math.min(3,speed*3));});world.addBody(body);body.sleep();records.set(key,record);return record;
 }
 function activate(){if(disposed)return;moving=true;elapsed=0;accumulator=0;for(const r of records.values()){r.quietTime=0;r.body.wakeUp();}}
 function release(key,placement,bounds,origin){const r=ensure(key,placement,bounds),p=origin||packingPhysicsOrigin(r.p);const offset=r.body.quaternion.vmult(r.offset);r.body.position.set(p[0]*CM+offset.x,p[1]*CM+offset.y,p[2]*CM+offset.z);r.body.velocity.set(0,0,-.02);r.body.angularVelocity.set(.06,-.05,.035);r.body.aabbNeedsUpdate=true;activate();return r;}
 function promote(from,to){const r=records.get(from);if(!r)return;if(records.has(to)){remove(from);return;}records.delete(from);r.key=to;records.set(to,r);}
 function retain(keys){for(const key of records.keys())if(!keys.has(key))remove(key);}
 function nudge(){if(!records.size)return false;let i=0;for(const r of records.values()){const side=(i++%2?1:-1),speed=r.soft?.045:.07;r.body.velocity.x+=side*speed;r.body.velocity.y+=Math.cos(i*2.4)*speed*.6;r.body.velocity.z+=.025;r.body.angularVelocity.z+=side*.2;r.impact=Math.max(r.impact,.35);}activate();return true;}
 function step(dt){if(disposed||!moving)return false;const delta=Math.max(0,Math.min(.075,Number.isFinite(dt)?dt:0));if(delta<=0)return moving;// Step a bounded number of fixed ticks. Cannon's elapsed-time overload can
  // skip ticks based on CPU time, making identical gestures settle differently.
  accumulator+=delta;const ticks=Math.min(14,Math.floor((accumulator+1e-10)*180));for(let i=0;i<ticks;i++)world.step(1/180);accumulator-=ticks/180;elapsed+=ticks/180;
  // Small padded objects can have alternating contact torque while their visible pose is already stationary.
  // Require sustained low translation plus real contact before sleeping, rather than running that jitter forever.
  for(const r of records.values()){
   const b=r.body,v=b.velocity,quiet=Math.hypot(v.x,v.y)<.0035&&Math.abs(v.z)<.015&&b.angularVelocity.length()<.25&&world.contacts.some(c=>c.bi===b||c.bj===b);
   r.quietTime=quiet?r.quietTime+ticks/180:0;if(r.quietTime>.7)b.sleep();
  }
  moving=[...records.values()].some(r=>r.body.sleepState!==Body.SLEEPING);
  // Do not leave a low-energy contact stack consuming frames indefinitely.
  if(elapsed>7){for(const r of records.values())r.body.sleep();moving=false;}
  return moving;
 }
 function settle(){if(!moving)return;for(let i=0;i<630&&moving;i++)step(1/90);for(const r of records.values()){r.body.sleep();r.impact=0;}moving=false;}
 return {records,world,ensure,remove,retain,release,promote,nudge,activate,step,settle,get moving(){return moving;},snapshot(key){const r=records.get(key);if(!r)return null;const q=r.body.quaternion,centre=r.body.position,offset=q.vmult(r.offset);return {position:[(centre.x-offset.x)/CM,(centre.y-offset.y)/CM,(centre.z-offset.z)/CM],quaternion:[q.x,q.y,q.z,q.w],velocity:r.body.velocity.toArray(),impact:r.impact};},consumeImpact(key){const r=records.get(key);if(!r)return 0;const result=r.impact;r.impact=0;return result;},dispose(){if(disposed)return;disposed=true;for(const b of [...world.bodies])world.removeBody(b);records.clear();surfaceMaterials.clear();moving=false;}};
}

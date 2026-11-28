import {Body,Box,Vec3,World,Material,ContactMaterial} from 'cannon-es';
import {miniFridgeSlot,MINI_FRIDGE_SHELVES} from './mini-fridge-figure.mjs';

const M=.01,half=[4.8,5.8,3.6],height=3.6;
/** Metres internally. Gravity only settles sample boxes; it never edits the source state. */
export function createMiniFridgePhysics(){
 const world=new World({gravity:new Vec3(0,0,-9.81),allowSleep:true}),bodies=new Map(),surface=new Material('fridge shelf'),food=new Material('food box');
 world.solver.iterations=14;world.addContactMaterial(new ContactMaterial(surface,food,{friction:.8,restitution:.01}));
 const fixed=(a,b)=>{const body=new Body({mass:0,material:surface,shape:new Box(new Vec3(...a.map((v,i)=>(b[i]-v)*M/2)))});body.position.set(...a.map((v,i)=>(b[i]+v)*M/2));world.addBody(body);};
 fixed([34,-44,27],[67,-12,29]);for(const z of Object.values(MINI_FRIDGE_SHELVES))fixed([5,3,z-1],[48.3,43,z]);
 fixed([2,2,8],[5,44,83]);fixed([5,1,8],[48,3,83]);fixed([5,43,8],[48,45,83]);fixed([5,3,59],[48,43,63]);
 // Low shelf lips contain the sample at its resting position without obstructing transfers.
 for(const z of Object.values(MINI_FRIDGE_SHELVES))fixed([48.3,3,z],[49,43,z+1]);
 let elapsed=0,disposed=false;
 const remove=id=>{const entry=bodies.get(id);if(entry){world.removeBody(entry.body);bodies.delete(id);}};
 function sync(state){
  const ids=new Set(state.items.map(i=>i.id));for(const id of bodies.keys())if(!ids.has(id)||state.flight?.id===id)remove(id);
  for(const item of state.items){
   if(state.flight?.id===item.id)continue;
   const current=bodies.get(item.id);if(current?.place===item.place)continue;
   const dropping=!!current||previousFlight===item.id;remove(item.id);
   const at=miniFridgeSlot(state.items,item.id,item.place),body=new Body({mass:.32,material:food,shape:new Box(new Vec3(...half.map(v=>v*M))),fixedRotation:true,allowSleep:true,sleepSpeedLimit:.025,sleepTimeLimit:.25,linearDamping:.48});
   body.position.set(at[0]*M,at[1]*M,(at[2]+height+(dropping?.7:0))*M);body.updateMassProperties();world.addBody(body);if(!dropping)body.sleep();else elapsed=0;
   bodies.set(item.id,{body,place:item.place,at});
  }
  previousFlight=state.flight?.id||null;
 }
 let previousFlight=null;
 const moving=()=>[...bodies.values()].some(({body})=>body.sleepState!==Body.SLEEPING);
 const settle=()=>{for(const {body,at} of bodies.values()){body.position.set(at[0]*M,at[1]*M,(at[2]+height)*M);body.velocity.setZero();body.angularVelocity.setZero();body.sleep();}elapsed=0;};
 return {world,sync,get moving(){return moving();},step(seconds){if(disposed||!moving())return false;const dt=Math.max(0,Math.min(.075,seconds));world.step(1/120,dt,10);elapsed+=dt;if(elapsed>2.5)settle();return moving();},settle,
  pose(id){const e=bodies.get(id);return e?{position:[e.body.position.x/M,e.body.position.y/M,e.body.position.z/M-height]}:null;},
  dispose(){if(disposed)return;disposed=true;for(const b of [...world.bodies])world.removeBody(b);bodies.clear();},
  get bodies(){return bodies;}
 };
}

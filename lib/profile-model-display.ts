import type {ModelDecor} from './profile-model-decor';
import type {ProfileModelId} from './profile-models';
export type ModelDisplayView={yaw:number;pitch:number;zoom:number;panX:number;panY:number;panZ:number};
type Renderer={draw:(frame:never,view:ModelDisplayView,w:number,h:number)=>void;dispose:()=>void};
export type ModelDisplay={home:ModelDisplayView;draw:(view:ModelDisplayView,w:number,h:number,look:ModelDecor)=>void;dispose:()=>void};
/** Fixed exhibition poses. This adapter never reads or writes a user's tool records. */
export async function createProfileModelDisplay(id:Exclude<ProfileModelId,'washer'>,canvas:HTMLCanvasElement,onInvalidate:()=>void=()=>{}):Promise<ModelDisplay>{
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power',preserveDrawingBuffer:true});
  if(!context||context.isContextLost())throw Error('3D unavailable');
  let renderer:Renderer,frame:Record<string,unknown>,home:ModelDisplayView;
  if(id==='fridge'){
    const [{createMiniFridge3DRenderer},{MINI_FRIDGE_3D_HOME},{createMiniFridge}]=await Promise.all([import('./mini-fridge-3d-renderer.mjs'),import('./mini-fridge-3d-camera.mjs'),import('./mini-fridge-state')]);
    frame={...createMiniFridge(),items:[],selected:'',colour:'sky',decoration:'plain'};home={...MINI_FRIDGE_3D_HOME};renderer=createMiniFridge3DRenderer(canvas,context);
  }else if(id==='kitchen'){
    const [{createMiniKitchenRenderer},{KITCHEN_3D_HOME},{createMiniKitchen}]=await Promise.all([import('./mini-kitchen-3d.mjs'),import('./mini-kitchen-camera.mjs'),import('./mini-kitchen-state')]);
    frame={...createMiniKitchen(),clean:true,colour:'sage'};home={...KITCHEN_3D_HOME};renderer=createMiniKitchenRenderer(canvas,context,{onInvalidate});
  }else if(id==='wardrobe'){
    const [{createWardrobeRenderer},{WARDROBE_HOME,wardrobeModelItems},{CLOTHING_PIECES}]=await Promise.all([import('./wardrobe-3d.mjs'),import('./wardrobe-model-state.mjs'),import('../content/clothing-catalog')]);
    frame={open:.45,drawers:[0,0],items:wardrobeModelItems(CLOTHING_PIECES,{}).items,selectedId:''};home={...WARDROBE_HOME};renderer=createWardrobeRenderer(canvas,context,{onInvalidate});
  }else{
    const [{createPacking3DRenderer},{PACKING_3D_HOME},{emptyPacking}]=await Promise.all([import('./packing-3d-renderer.mjs'),import('./packing-3d-camera.mjs'),import('./life-tools')]);
    frame={packing:emptyPacking(),open:0,laid:0,zone:'all',selectedId:'',flight:null,appearance:{colour:'ivory',decoration:'plain'}};home={...PACKING_3D_HOME};renderer=createPacking3DRenderer(canvas,context,{onInvalidate});
  }
  return {home,draw:(view,w,h,look)=>renderer.draw({...frame,...(id==='fridge'?{colour:look.colour,decoration:look.decoration}:id==='kitchen'?{colour:look.colour,appearance:look}:{appearance:look})} as never,view,w,h),dispose:()=>renderer.dispose()};
}

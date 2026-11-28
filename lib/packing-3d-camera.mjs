/** Camera and gestures are transient: moving a view never saves a packing mark. */
export const PACKING_3D_HOME=Object.freeze({yaw:Math.PI/4,pitch:.58,zoom:1,panX:0,panY:0,panZ:0});
export const PACKING_3D_ZOOM=Object.freeze([.8,1,1.2,1.45,1.75,2.1,2.5]);
export const PACKING_3D_VIEWS=Object.freeze([
 {id:'front',label:'Trước',yaw:Math.PI/2}, {id:'back',label:'Sau',yaw:Math.PI*1.5},
 {id:'left',label:'Trái',yaw:Math.PI}, {id:'right',label:'Phải',yaw:0}
]);
const clamp=(value,a,b)=>Math.max(a,Math.min(b,value)),turn=Math.PI*2;
export function normalizePacking3DCamera(value={}){
 let yaw=Number.isFinite(value.yaw)?((value.yaw%turn)+turn)%turn:PACKING_3D_HOME.yaw;
 if(yaw<1e-9||turn-yaw<1e-9)yaw=0;
 const offset=k=>clamp(Number.isFinite(value[k])?value[k]:0,-60,60);
 return {yaw,pitch:clamp(Number.isFinite(value.pitch)?value.pitch:PACKING_3D_HOME.pitch,.12,1.18),zoom:clamp(Number.isFinite(value.zoom)?value.zoom:1,PACKING_3D_ZOOM[0],PACKING_3D_ZOOM.at(-1)),panX:offset('panX'),panY:offset('panY'),panZ:offset('panZ')};
}
export const packing3DSpan=laid=>{const t=clamp(laid??0,0,1);return 94+22*t*t*(3-2*t);};
export function packing3DZoom(value,direction){
 return direction>0?PACKING_3D_ZOOM.find(z=>z>value+1e-6)??PACKING_3D_ZOOM.at(-1):PACKING_3D_ZOOM.findLast(z=>z<value-1e-6)??PACKING_3D_ZOOM[0];
}
/** Vertical touch drags remain page scrolling. A pinch stays a pinch until both fingers leave. */
export function createPacking3DInput({getView,setView,getSize,onTap}){
 const pointers=new Map();let mode='pending',anchor=null,pinch=0,midpoint=null;
 const clear=()=>{pointers.clear();mode='pending';anchor=null;pinch=0;midpoint=null;};
 const distance=()=>{const [a,b]=[...pointers.values()];return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0;};
 const set=value=>setView(normalizePacking3DCamera(value));
 return {
  down(e){
   if(e.button!==undefined&&e.button!==0)return false;
   pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,touch:e.pointerType==='touch'});
   if(pointers.size===1){mode='pending';anchor={...getView()};}
   if(pointers.size===2){mode='pinch';anchor={...getView()};pinch=distance();const [a,b]=[...pointers.values()];midpoint={x:(a.x+b.x)/2,y:(a.y+b.y)/2};}
   return pointers.size>1;
  },
  move(e){
   const p=pointers.get(e.pointerId);if(!p)return false;p.x=e.clientX;p.y=e.clientY;
   if(mode==='pinch'){
    if(pointers.size===2&&pinch>8){
     const [a,b]=[...pointers.values()],size=getSize(),scale=(size.worldHeight||116)/(Math.max(160,size.height)*anchor.zoom),dx=((a.x+b.x)/2-midpoint.x)*scale,dy=((a.y+b.y)/2-midpoint.y)*scale;
     set({...anchor,zoom:anchor.zoom*distance()/pinch,panX:anchor.panX+dx*Math.sin(anchor.yaw)-dy*Math.cos(anchor.yaw)*Math.sin(anchor.pitch),panY:anchor.panY-dx*Math.cos(anchor.yaw)-dy*Math.sin(anchor.yaw)*Math.sin(anchor.pitch),panZ:anchor.panZ+dy*Math.cos(anchor.pitch)});
    }return true;
   }
   if(pointers.size!==1||mode==='scroll')return false;
   const dx=p.x-p.x0,dy=p.y-p.y0;
   if(mode==='pending'){
    if(Math.hypot(dx,dy)<8)return false;
    if(p.touch&&Math.abs(dy)>Math.abs(dx)*1.15){mode='scroll';return false;}
    if(p.touch&&Math.abs(dx)<Math.abs(dy)*1.15)return false;
    mode='rotate';
   }
   const size=getSize();set({...anchor,yaw:anchor.yaw-dx/Math.max(160,size.width)*Math.PI*1.6,pitch:p.touch?anchor.pitch:anchor.pitch+dy/Math.max(160,size.height)*1.1});return true;
  },
  up(e){
   const p=pointers.get(e.pointerId),tap=p&&mode==='pending'&&Math.hypot(e.clientX-p.x0,e.clientY-p.y0)<=10;
   const consumed=mode==='rotate'||mode==='pinch';pointers.delete(e.pointerId);if(!pointers.size)clear();
   if(tap)onTap(e.clientX,e.clientY);return !!tap||consumed;
  },
  cancel:clear,
  key(key){
   const v=getView();
   if(key==='ArrowLeft')set({...v,yaw:v.yaw-.28});else if(key==='ArrowRight')set({...v,yaw:v.yaw+.28});
   else if(key==='ArrowUp')set({...v,pitch:v.pitch+.12});else if(key==='ArrowDown')set({...v,pitch:v.pitch-.12});
   else if(key==='+'||key==='=')set({...v,zoom:packing3DZoom(v.zoom,1)});else if(key==='-'||key==='_')set({...v,zoom:packing3DZoom(v.zoom,-1)});
   else if(key==='Home')set({...PACKING_3D_HOME});else return false;return true;
  },
  preset(id){const v=PACKING_3D_VIEWS.find(v=>v.id===id);if(!v)return false;set({...getView(),yaw:v.yaw,pitch:.48,panX:0,panY:0,panZ:0});return true;},
  wheel(delta){set({...getView(),zoom:getView().zoom*Math.exp(-clamp(delta,-150,150)*.002)});}
 };
}

import {LAUNDRY_CAMERA_HOME,LAUNDRY_CAMERA_ZOOM,nextLaundryCameraZoom} from './laundry-machine-camera.mjs';
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
const zoom=value=>clamp(value,LAUNDRY_CAMERA_ZOOM.min,LAUNDRY_CAMERA_ZOOM.max);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);

/** One-finger vertical scroll belongs to the page. Horizontal drag and pinch belong to the model. */
export function createLaundryMachineInput({getView,setView,onTap,getSize,home=LAUNDRY_CAMERA_HOME}){
  const pointers=new Map();let mode='pending',anchor=null,pinchDistance=0;
  const clear=()=>{pointers.clear();mode='pending';anchor=null;pinchDistance=0;};
  return {
    down(event,part){
      if(event.button!==undefined&&event.button!==0)return false;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY,startX:event.clientX,startY:event.clientY,part,touch:event.pointerType==='touch'});
      if(pointers.size===1){mode='pending';anchor={...getView()};}
      if(pointers.size===2){mode='pinch';anchor={...getView()};pinchDistance=distance(...pointers.values());}
      return pointers.size>=2;
    },
    move(event){
      const pointer=pointers.get(event.pointerId);if(!pointer)return false;
      pointer.x=event.clientX;pointer.y=event.clientY;
      if(mode==='pinch'&&pointers.size===2){
        const length=distance(...pointers.values());
        if(pinchDistance>8)setView({...getView(),zoom:zoom(anchor.zoom*length/pinchDistance)});
        return true;
      }
      if(pointers.size!==1||mode==='scroll'||mode==='pinch')return false;
      const dx=pointer.x-pointer.startX,dy=pointer.y-pointer.startY;
      if(mode==='pending'){
        if(Math.hypot(dx,dy)<8)return false;
        if(pointer.touch&&Math.abs(dy)>Math.abs(dx)*1.15){mode='scroll';return false;}
        if(pointer.touch&&Math.abs(dx)<Math.abs(dy)*1.15)return false;
        mode='rotate';
      }
      const {width,height}=getSize();
      setView({...anchor,yaw:anchor.yaw-dx/Math.max(160,width)*Math.PI*1.15,pitch:pointer.touch?anchor.pitch:anchor.pitch+dy/Math.max(160,height)*1.2});
      return true;
    },
    up(event){
      const pointer=pointers.get(event.pointerId);
      const part=pointer&&mode==='pending'&&Math.hypot(event.clientX-pointer.startX,event.clientY-pointer.startY)<=10?pointer.part:null;
      pointers.delete(event.pointerId);if(!pointers.size)clear();
      if(part)onTap(part);
      return !!part;
    },
    cancel:clear,
    wheel(delta){setView({...getView(),zoom:zoom(getView().zoom*Math.exp(-clamp(delta,-150,150)*.002))});},
    key(key){
      const view=getView();
      if(key==='ArrowLeft')setView({...view,yaw:view.yaw-.22});
      else if(key==='ArrowRight')setView({...view,yaw:view.yaw+.22});
      else if(key==='ArrowUp')setView({...view,pitch:view.pitch+.12});
      else if(key==='ArrowDown')setView({...view,pitch:view.pitch-.12});
      else if(key==='+'||key==='=')setView({...view,zoom:nextLaundryCameraZoom(view.zoom,1)});
      else if(key==='-'||key==='_')setView({...view,zoom:nextLaundryCameraZoom(view.zoom,-1)});
      else if(key==='Home')setView({...home});
      else return false;
      return true;
    },
  };
}

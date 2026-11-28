/** Five viewing sizes through the former maximum, followed by two closer views. */
export const LAUNDRY_CAMERA_ZOOM_LEVELS=Object.freeze([1,1.17,1.38,1.62,1.9,2.23,2.62]);
export const LAUNDRY_CAMERA_ZOOM=Object.freeze({min:LAUNDRY_CAMERA_ZOOM_LEVELS[0],max:LAUNDRY_CAMERA_ZOOM_LEVELS[LAUNDRY_CAMERA_ZOOM_LEVELS.length-1],defaultIndex:2});
// The collapsed illustration keeps its original fit. Opening and Home use level three.
export const LAUNDRY_CAMERA_PREVIEW=Object.freeze({yaw:0,pitch:0,zoom:1});
export const LAUNDRY_CAMERA_HOME=Object.freeze({...LAUNDRY_CAMERA_PREVIEW,zoom:LAUNDRY_CAMERA_ZOOM_LEVELS[LAUNDRY_CAMERA_ZOOM.defaultIndex]});
export function nextLaundryCameraZoom(value,direction){
  return direction>0?LAUNDRY_CAMERA_ZOOM_LEVELS.find(level=>level>value+1e-6)??LAUNDRY_CAMERA_ZOOM.max:LAUNDRY_CAMERA_ZOOM_LEVELS.findLast(level=>level<value-1e-6)??LAUNDRY_CAMERA_ZOOM.min;
}
export function normalizeLaundryCamera(view={}){
  const turn=Math.PI*2;
  let yaw=Number.isFinite(view.yaw)?((view.yaw%turn)+turn)%turn:0;
  if(yaw<1e-9||turn-yaw<1e-9)yaw=0;
  return {yaw,pitch:Math.max(-.45,Math.min(.5,Number.isFinite(view.pitch)?view.pitch:0)),zoom:Math.max(LAUNDRY_CAMERA_ZOOM.min,Math.min(LAUNDRY_CAMERA_ZOOM.max,Number.isFinite(view.zoom)?view.zoom:LAUNDRY_CAMERA_HOME.zoom))};
}

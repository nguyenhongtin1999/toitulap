// Góc nhìn của tủ lạnh mini 3D, dùng được khi chưa tải thư viện 3D (three.js).
// Màn hình chỉ cần phần này để vẽ nút góc nhìn; phần đặt camera nằm ở mini-fridge-3d-camera.mjs và chỉ tải khi mở mô hình.
import {normalizePacking3DCamera} from './packing-3d-camera.mjs';
export const MINI_FRIDGE_3D_HOME=Object.freeze({yaw:Math.PI*2-.32,pitch:.17,zoom:1,panX:0,panY:0,panZ:0});
export const MINI_FRIDGE_3D_PIVOT=Object.freeze([26,23,44.5]);
/** The cabinet stays anchored: pinch changes zoom, never its centre. Other models keep their own pan gestures. */
export function normalizeMiniFridge3DCamera(value={}){
 const valid=Object.fromEntries(Object.entries(MINI_FRIDGE_3D_HOME).map(([k,defaultValue])=>[k,Number.isFinite(value?.[k])?value[k]:defaultValue]));
 return {...normalizePacking3DCamera(valid),panX:0,panY:0,panZ:0};
}
export const MINI_FRIDGE_3D_VIEWS=Object.freeze([{id:'front',label:'Trước',yaw:0},{id:'back',label:'Sau',yaw:Math.PI},{id:'left',label:'Trái',yaw:Math.PI/2},{id:'right',label:'Phải',yaw:Math.PI*1.5}]);
// Fixed envelope includes the fully open door, prep table and the complete lid/food paths.
export const MINI_FRIDGE_3D_BOUNDS=Object.freeze([[-2,-46,-1],[99,72,92]]);

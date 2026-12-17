// Góc nhìn của bếp mini 3D, dùng được khi chưa tải thư viện 3D (three.js).
// Màn hình chỉ cần phần này; phần đặt camera nằm ở mini-kitchen-camera.mjs và chỉ tải khi mở mô hình.
import {normalizePacking3DCamera} from './packing-3d-camera.mjs';
export const KITCHEN_3D_HOME=Object.freeze({yaw:Math.PI*.22,pitch:.72,zoom:1,panX:0,panY:0,panZ:0});
export const KITCHEN_3D_PIVOT=Object.freeze([28,62,68]);
export const KITCHEN_3D_BOUNDS=Object.freeze([[-2,-12,-1],[118,136,133]]);
export function normalizeKitchenCamera(value={}){return {...normalizePacking3DCamera({...KITCHEN_3D_HOME,...value}),panX:0,panY:0,panZ:0};}

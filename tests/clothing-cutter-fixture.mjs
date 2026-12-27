// Bộ tách nền giả cho kiểm thử giao diện: ảnh nào cũng ra đúng một người vẽ sẵn (xem clothing-figure.mjs).
const canvas=()=>document.createElement('canvas');
export const canCut=()=>true,warmCutter=async()=>true,closeCutter=()=>{};
export async function openShot(file){if(file.name==='hong.jpg')throw new Error('Chưa đọc được ảnh này.');return {canvas:Object.assign(canvas(),{width:900,height:1200}),width:900,height:1200};}
export async function cutWhole(photo){if(photo.canvas.blank)return null;return {photo,cut:Object.assign(canvas(),{width:900,height:1200}),box:[200,40,700,1160],guess:[0,0],labels:['tee','shirt'],colour:null,twoPart:false,edge:0,tilt:0};}
export const cutShot=cutWhole,packShot=async()=>new Blob(['x']),trimmed=shot=>shot.cut;

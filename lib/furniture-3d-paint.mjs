import * as THREE from 'three';
import {furniturePrintHeight,furnitureTextureSvg,normalizeFurnitureAppearance} from './furniture-appearance.mjs';

export function furnitureBitmap(svg,width=256,height=358){return new Promise((resolve,reject)=>{
  if(typeof document==='undefined'){reject(Error('No canvas'));return;}
  const image=document.createElement('img');image.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d');if(!ctx)throw Error('No canvas');ctx.drawImage(image,0,0,width,height);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;texture.needsUpdate=true;image.onload=image.onerror=null;resolve(texture);}catch(e){reject(e);}};image.onerror=()=>{image.onload=image.onerror=null;reject(Error('Pattern unavailable'));};image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
});}
/** Three cached prints at most; an older decode cannot replace the selected pattern. */
export function createFurniturePaint(type,{onReady=()=>{},makeTexture=furnitureBitmap}={}){
  const cache=new Map(),pending=new Set(),failed=new Set(),material=new THREE.MeshPhysicalMaterial({color:'#fff',roughness:.44,metalness:.02,polygonOffset:true,polygonOffsetFactor:-1});let current='',disposed=false;
  return {
    get(value){const look=normalizeFurnitureAppearance(type,value),key=look.colour+':'+look.decoration;current=key;if(disposed||look.decoration==='plain')return null;
      if(cache.has(key)){const texture=cache.get(key);if(material.map!==texture){material.map=texture;material.needsUpdate=true;}return material;}
      if(!pending.has(key)&&!failed.has(key)){pending.add(key);Promise.resolve().then(()=>makeTexture(furnitureTextureSvg(type,look),256,Math.round(256*furniturePrintHeight(type)/100))).then(texture=>{pending.delete(key);if(disposed){texture.dispose();return;}cache.set(key,texture);for(const [old,t]of cache){if(cache.size<=3)break;if(old!==current){cache.delete(old);t.dispose();}}if(current===key)onReady();},()=>{pending.delete(key);if(!disposed)failed.add(key);});}
      return null;
    },
    dispose(){if(disposed)return;disposed=true;for(const texture of cache.values())texture.dispose();cache.clear();material.dispose();}
  };
}
/** Stable UVs; surface art stays attached while a hinged door moves. */
export function furniturePrintGeometry(a,b,c){const d=b.map((v,i)=>v+c[i]-a[i]),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...d,...b,...a,...c,...d],3));g.setAttribute('uv',new THREE.Float32BufferAttribute([0,1,1,0,1,1,0,1,0,0,1,0],2));g.computeVertexNormals();return g;}

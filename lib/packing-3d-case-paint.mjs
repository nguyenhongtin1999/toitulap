import * as THREE from 'three';
import {normalizePackingCaseAppearance,packingCaseAppearanceKey,packingCaseHasPrint,packingCaseTextureSvg} from './packing-case-appearance.mjs';
/** Decode a local, allowlisted SVG onto a canvas so iOS receives a normal bitmap texture. */
export function packingCaseBitmap(svg){return new Promise((resolve,reject)=>{
 if(typeof document==='undefined'){reject(Error('No canvas'));return;}
 const image=document.createElement('img');image.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=512;canvas.height=696;const context=canvas.getContext('2d');if(!context)throw Error('No canvas context');context.drawImage(image,0,0,512,696);const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;texture.needsUpdate=true;image.onload=image.onerror=null;resolve(texture);}catch(error){image.onload=image.onerror=null;reject(error);}};
 image.onerror=()=>{image.onload=image.onerror=null;reject(Error('Pattern image unavailable'));};image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
});}
/** Bounded cache. Late completions can never replace the current choice or survive unmount. */
export function createPackingCasePaint({makeTexture=packingCaseBitmap,onReady=()=>{}}={}){
 const cache=new Map(),pending=new Set(),failed=new Set();let current='',disposed=false;
 function trim(){for(const [key,texture] of cache){if(cache.size<=3)break;if(key!==current){cache.delete(key);texture.dispose();}}}
 return {
  get(value){const look=normalizePackingCaseAppearance(value),key=packingCaseAppearanceKey(look);if(current!==key)failed.delete(key);current=key;if(disposed||!packingCaseHasPrint(look))return null;
   if(cache.has(key)){const texture=cache.get(key);cache.delete(key);cache.set(key,texture);return texture;}
   if(!pending.has(key)&&!failed.has(key)){pending.add(key);Promise.resolve().then(()=>makeTexture(packingCaseTextureSvg(look))).then(texture=>{pending.delete(key);if(disposed){texture.dispose();return;}cache.set(key,texture);trim();if(key===current)onReady();},()=>{pending.delete(key);if(!disposed)failed.add(key);});}
   return null;
  },
  get size(){return cache.size;},
  dispose(){if(disposed)return;disposed=true;for(const texture of cache.values())texture.dispose();cache.clear();failed.clear();}
 };
}

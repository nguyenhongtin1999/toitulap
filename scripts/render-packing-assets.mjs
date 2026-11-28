/** Deterministic offline thumbnails from the exact runtime meshes. No browser or model/stock-photo substitutions.
 * Run with Node 24: node scripts/render-packing-assets.mjs
 * PNG encoding uses only node:zlib; Three is the existing pinned project dependency. */
import * as THREE from 'three';
import {deflateSync} from 'node:zlib';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createPacking3DModel,configurePacking3DCamera} from '../lib/packing-3d-model.mjs';
import {PACKING_ITEM_SHAPES} from '../lib/packing-figure-layout.mjs';
import {PACKING_ART_DIRECTORY,PACKING_CASE_PREVIEW_IMAGE} from '../lib/packing-visuals.mjs';
import {rasterModel} from './lib/mesh-raster.mjs';
const destination=new URL('../public'+PACKING_ART_DIRECTORY+'/',import.meta.url);await mkdir(destination,{recursive:true});
const crcTable=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
function chunk(type,data){const name=Buffer.from(type),length=Buffer.alloc(4),crc=Buffer.alloc(4);length.writeUInt32BE(data.length);let c=0xffffffff;for(const byte of Buffer.concat([name,data]))c=crcTable[(c^byte)&255]^(c>>>8);crc.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([length,name,data,crc]);}
function png(data,width,height){const header=Buffer.alloc(13);header.writeUInt32BE(width);header.writeUInt32BE(height,4);header[8]=8;header[9]=6;const rows=Buffer.alloc((width*4+1)*height);for(let y=0;y<height;y++)Buffer.from(data.buffer,data.byteOffset+y*width*4,width*4).copy(rows,y*(width*4+1)+1);return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(rows,{level:9})),chunk('IEND',Buffer.alloc(0))]);}
const model=createPacking3DModel(),width=512,height=416;
for(const kind of [...Object.keys(PACKING_ITEM_SHAPES),'documents-id']){
 const object=model.itemObject({id:kind==='documents-id'?'work_access':kind,kind:kind==='documents-id'?'documents':kind}),bounds=new THREE.Box3().setFromObject(object),centre=bounds.getCenter(new THREE.Vector3()),size=bounds.getSize(new THREE.Vector3()),camera=new THREE.OrthographicCamera(),span=Math.max(size.x,size.y,size.z)*1.45;
 camera.left=-span*width/height/2;camera.right=span*width/height/2;camera.top=span/2;camera.bottom=-span/2;camera.near=.1;camera.far=300;camera.up.set(0,0,1);camera.position.copy(centre).add(new THREE.Vector3(55,-75,105));camera.lookAt(centre);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const pixels=rasterModel(object,camera,width,height,false,true);await writeFile(new URL(kind+'.png',destination),png(pixels,width,height));
}
model.setState({packing:{items:[]},laid:0,open:0,zone:'all'});const camera=new THREE.OrthographicCamera();configurePacking3DCamera(camera,{yaw:Math.PI/4,pitch:.58,zoom:1.17},{laid:0},560,420);const pixels=rasterModel(model.root,camera,560,420,false,true);await writeFile(new URL('../public'+PACKING_CASE_PREVIEW_IMAGE,import.meta.url),png(pixels,560,420));model.dispose();console.log('Rendered 21 item thumbnails and suitcase preview: '+fileURLToPath(destination));

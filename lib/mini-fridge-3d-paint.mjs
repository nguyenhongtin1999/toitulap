import * as THREE from 'three';
import {miniFridgeColour,miniFridgeDecorationShapes,normalizeMiniFridgeAppearance} from './mini-fridge-appearance.mjs';
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
/** Local scanline rasterisation of the vector master. No canvas, image decode, network or async race. */
export function miniFridgePrintPixels(value,width=512,height=1024){
 const look=normalizeMiniFridgeAppearance(value),base=rgb(miniFridgeColour(look.colour).hex),data=new Uint8Array(width*height*4),sx=width/100,sy=height/180;
 for(let i=0;i<data.length;i+=4){data[i]=base[0];data[i+1]=base[1];data[i+2]=base[2];data[i+3]=255;}
 function fill(points,colour,opacity){
  const p=points.map(([x,y])=>[x*sx,y*sy]),ys=p.map(v=>v[1]),lo=Math.max(0,Math.floor(Math.min(...ys))),hi=Math.min(height-1,Math.ceil(Math.max(...ys)));
  for(let y=lo;y<=hi;y++){
   const hits=[],scan=y+.5;
   for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[j],b=p[i];if((a[1]>scan)!==(b[1]>scan))hits.push(a[0]+(scan-a[1])*(b[0]-a[0])/(b[1]-a[1]));}
   hits.sort((a,b)=>a-b);
   for(let i=0;i+1<hits.length;i+=2){const left=Math.max(0,hits[i]),right=Math.min(width,hits[i+1]);for(let x=Math.floor(left);x<Math.ceil(right);x++){
    const alpha=Math.min(1,Math.max(0,Math.min(x+1,right)-Math.max(x,left)))*opacity,index=(y*width+x)*4;
    for(let c=0;c<3;c++)data[index+c]=Math.round(data[index+c]*(1-alpha)+colour[c]*alpha);
   }}
  }
 }
 for(const shape of miniFridgeDecorationShapes(look.decoration)){
  const colour=rgb(shape.fill);
  if(!shape.width){fill(shape.points,colour,shape.opacity);continue;}
  const r=shape.width/2;
  for(let i=1;i<shape.points.length;i++){
   const a=shape.points[i-1],b=shape.points[i],dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);if(!length)continue;const x=-dy/length*r,y=dx/length*r;
   fill([[a[0]+x,a[1]+y],[b[0]+x,b[1]+y],[b[0]-x,b[1]-y],[a[0]-x,a[1]-y]],colour,shape.opacity);
  }
  for(const [x,y]of shape.points)fill(Array.from({length:12},(_,i)=>[x+Math.cos(i*Math.PI/6)*r,y+Math.sin(i*Math.PI/6)*r]),colour,shape.opacity);
 }
 return {data,width,height};
}
/** Assign only the two outward-facing shell sides to print material 1. Caps, back, top and inner walls stay plain.
 * The opposed U directions keep both side prints readable from outside, without mirroring their artwork.
 */
export function configureMiniFridgeSidePrint(geometry){
 const p=geometry.attributes.position,n=geometry.attributes.normal,uv=new Float32Array(p.count*2),index=geometry.index,count=index?index.count:p.count;
 for(let i=0;i<p.count;i++){uv[i*2]=p.getY(i)<23?(p.getX(i)-1)/46.5:(47.5-p.getX(i))/46.5;uv[i*2+1]=(87.4-p.getZ(i))/82.9;}
 geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.clearGroups();
 let start=0,previous=-1;
 for(let offset=0;offset<count;offset+=3){
  const ids=[0,1,2].map(k=>index?index.getX(offset+k):offset+k),y=ids.reduce((v,i)=>v+p.getY(i),0)/3,ny=ids.reduce((v,i)=>v+n.getY(i),0)/3,nx=ids.reduce((v,i)=>v+n.getX(i),0)/3;
  const material=((y<3&&ny<-.6)||(y>43&&ny>.6))&&Math.abs(nx)<.6?1:0;
  if(material!==previous){if(previous!==-1)geometry.addGroup(start,offset-start,previous);start=offset;previous=material;}
 }
 if(count)geometry.addGroup(start,count-start,previous);return geometry;
}
/** One reusable texture + one material for both curved doors and the two side walls. */
export function createMiniFridgePaint(enamel){
 const material=enamel.clone();material.name='fridge-printed-enamel';material.color.set('#ffffff');
 let texture=null,key='',disposed=false;
 return {
  get(value){if(disposed)return enamel;const look=normalizeMiniFridgeAppearance(value),colour=miniFridgeColour(look.colour),next=look.colour+':'+look.decoration;
   if(look.decoration==='plain')return enamel;
   if(next!==key){const pixels=miniFridgePrintPixels(look);
    if(!texture){texture=new THREE.DataTexture(pixels.data,pixels.width,pixels.height,THREE.RGBAFormat);texture.name='fridge-door-print';texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;texture.generateMipmaps=true;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.magFilter=THREE.LinearFilter;material.map=texture;material.needsUpdate=true;}
    else texture.image.data.set(pixels.data);
    texture.needsUpdate=true;material.metalness=colour.finish==='metallic'?.62:.04;material.roughness=colour.finish==='metallic'?.27:.29;key=next;
   }
   return material;
  },
  get resources(){return {materials:[material],textures:texture?[texture]:[]};},
  dispose(){if(disposed)return;disposed=true;texture?.dispose();material.dispose();}
 };
}

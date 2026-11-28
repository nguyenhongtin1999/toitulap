import * as THREE from 'three';

/** Local, deterministic surfaces. No image downloads, remote fonts or canvas dependency. */
export function createMiniFridgeMaterials(){
 const materials=new Set(),textures=new Set(),cache=new Map();let disposed=false;
 const noise=(kind)=>{
  const key='texture:'+kind;if(cache.has(key))return cache.get(key);
  const size=128,data=new Uint8Array(size*size*4);let seed=721;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   seed=(seed*1664525+1013904223)>>>0;const random=(seed>>>24)/255;
   const grain=kind==='wood'?Math.sin(x*.25+Math.sin(y*.08)*.7)*15:kind==='scale'?Math.cos((x+(Math.floor(y/12)%2)*6)*Math.PI/6)*Math.cos(y*Math.PI/12)*15:kind==='leaf'?Math.sin(x*.16+y*.35)*8:0;
   const n=Math.round(180+(random-.5)*24+grain),i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=n;data[i+3]=255;
  }
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.needsUpdate=true;textures.add(texture);cache.set(key,texture);return texture;
 };
 const material=(colour,style='matte')=>{
  const key=style+colour;if(cache.has(key))return cache.get(key);
  const options={color:colour,roughness:.67,metalness:0};
  if(style==='enamel')Object.assign(options,{roughness:.25,metalness:.07,clearcoat:.8,clearcoatRoughness:.22});
  if(style==='metal')Object.assign(options,{roughness:.28,metalness:.85});
  if(style==='rubber')Object.assign(options,{roughness:.93});
  if(style==='plastic')Object.assign(options,{roughness:.36,clearcoat:.35});
  if(style==='clear')Object.assign(options,{roughness:.17,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide,clearcoat:.8});
  if(style==='lid')Object.assign(options,{roughness:.22,transparent:true,opacity:.32,depthWrite:false,clearcoat:.65});
  if(style==='wood')Object.assign(options,{roughness:.72,bumpMap:noise('wood'),bumpScale:.09});
  if(style==='fish')Object.assign(options,{roughness:.31,metalness:.23,bumpMap:noise('scale'),bumpScale:.055,clearcoat:.3});
  if(style==='leaf')Object.assign(options,{roughness:.54,side:THREE.DoubleSide,bumpMap:noise('leaf'),bumpScale:.055});
  if(style==='rice')Object.assign(options,{roughness:.7});
  // Appliance-only finishes leave every v399 food/container material unchanged.
  if(style==='fridge-enamel')Object.assign(options,{roughness:.29,metalness:.04,clearcoat:.6,clearcoatRoughness:.26});
  if(style==='fridge-liner')Object.assign(options,{roughness:.46,clearcoat:.15});
  if(style==='fridge-metal')Object.assign(options,{roughness:.23,metalness:.87});
  if(style==='shelf-glass')Object.assign(options,{roughness:.18,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide,clearcoat:.5});
  if(style==='ice')Object.assign(options,{roughness:.2,transparent:true,opacity:.65,depthWrite:false,clearcoat:.7});
  const m=new THREE.MeshPhysicalMaterial(options);materials.add(m);cache.set(key,m);return m;
 };
 const label=(text,ink='#3e5c57',paper='#f4f0dd')=>{
  const key='label:'+text+ink+paper;if(cache.has(key))return cache.get(key);
  let texture=null;
  if(typeof document!=='undefined'){
   const canvas=document.createElement('canvas');canvas.width=384;canvas.height=144;
   const ctx=canvas.getContext('2d');
   if(ctx&&typeof ctx.fillRect==='function'){
    ctx.fillStyle=paper;ctx.fillRect(0,0,384,144);ctx.fillStyle=ink;ctx.font='600 40px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,192,74,354);
    texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;textures.add(texture);
   }
  }
  const m=new THREE.MeshStandardMaterial({color:texture?'#ffffff':paper,map:texture,roughness:.85});materials.add(m);cache.set(key,m);return m;
 };
 return {material,label,dispose(){if(disposed)return;disposed=true;for(const m of materials)m.dispose();for(const t of textures)t.dispose();cache.clear();},get resources(){return {materials:[...materials],textures:[...textures]};}};
}

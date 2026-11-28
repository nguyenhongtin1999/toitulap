import * as THREE from 'three';
/** Small deterministic surface maps, local to the model; no remote textures or HDR requests. */
export function createPackingMaterials(){
 const materials=new Map(),textures=new Map();let disposed=false;
 function texture(style){
  if(textures.has(style))return textures.get(style);
  const n=128,data=new Uint8Array(n*n*4);let seed=47;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=(seed/4294967296-.5);
   let h=.94;
   if(['cotton','denim','nylon','lining'].includes(style)){
    const a=Math.cos(x*Math.PI/2),b=Math.cos(y*Math.PI/2),diagonal=Math.sin((x+y)*Math.PI/3);
    h=.965+.014*a+.011*b+(style==='denim'?.014*diagonal:0)+noise*.012;
   }else if(style==='leather')h=.91+noise*.09+.025*Math.sin(x*.63+Math.sin(y*.9)*3);
   else if(style==='paper')h=.97+noise*.035;
   else h=.965+noise*(style==='rubber'?.055:.02);
   const v=Math.max(0,Math.min(255,Math.round(h*255)));data.set([v,v,v,255],(y*n+x)*4);
  }
  const t=new THREE.DataTexture(data,n,n);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;textures.set(style,t);return t;
 }
 function material(colour,style='plastic'){
  const key=colour+':'+style;if(materials.has(key))return materials.get(key);
  const fabric=['cotton','denim','nylon','lining'].includes(style),settings={color:colour,roughness:.53,metalness:0};
  if(fabric)Object.assign(settings,{roughness:style==='nylon'?.69:.9,map:texture(style),bumpMap:texture(style),bumpScale:style==='denim'?.035:.018,sheen:style==='nylon'?.42:.8,sheenColor:colour,sheenRoughness:.82});
  else if(style==='shell')Object.assign(settings,{roughness:.32,clearcoat:.5,clearcoatRoughness:.3,map:texture(style),bumpMap:texture(style),bumpScale:.009});
  else if(style==='metal')Object.assign(settings,{roughness:.27,metalness:.82});
  else if(style==='glass')Object.assign(settings,{roughness:.12,metalness:.15,clearcoat:1,clearcoatRoughness:.09});
  else if(style==='leather')Object.assign(settings,{roughness:.63,map:texture(style),bumpMap:texture(style),bumpScale:.023});
  else if(style==='rubber')Object.assign(settings,{roughness:.94,map:texture(style),bumpMap:texture(style),bumpScale:.018});
  else if(style==='paper')Object.assign(settings,{roughness:.98,map:texture(style)});
  const m=new THREE.MeshPhysicalMaterial(settings);materials.set(key,m);return m;
 }
 return {material,dispose(){if(disposed)return;disposed=true;for(const m of materials.values())m.dispose();for(const t of textures.values())t.dispose();materials.clear();textures.clear();}};
}

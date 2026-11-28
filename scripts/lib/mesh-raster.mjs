import * as THREE from 'three';
const srgb=v=>Math.round(255*Math.min(1,Math.max(0,v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055)));
/** Offline triangle rasterizer for verifying real mesh silhouettes and depth without a browser or GPU.
 * Uses the model's indexed vertices, normals, face culling, UVs and camera matrices; lighting is approximate. */
export function rasterModel(root,camera,width,height,dark=false,transparent=false){
 const pixels=new Uint8Array(width*height*4),depth=new Float32Array(width*height);depth.fill(Infinity);const bg=dark?[25,41,33]:[248,246,238];for(let i=0;i<pixels.length;i+=4)pixels.set(transparent?[0,0,0,0]:[...bg,255],i);
 root.updateMatrixWorld(true);camera.updateMatrixWorld();
 const lightA=new THREE.Vector3(-.4,-.25,1).normalize(),lightB=new THREE.Vector3(.7,.7,.55).normalize();
 root.traverseVisible(object=>{
  if(!object.isMesh||object.material.isShadowMaterial)return;
  const g=object.geometry,material=object.material;if(Array.isArray(material))return;
  const pos=g.getAttribute('position'),norm=g.getAttribute('normal'),uv=g.getAttribute('uv'),index=g.index,mvp=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(object.matrixWorld),nm=new THREE.Matrix3().getNormalMatrix(object.matrixWorld),negative=object.matrixWorld.determinant()<0,vertices=new Array(pos.count);
  for(let i=0;i<pos.count;i++){
   const p=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mvp),n=norm?new THREE.Vector3().fromBufferAttribute(norm,i).applyMatrix3(nm).normalize():new THREE.Vector3(0,0,1),light=.65+.45*Math.max(0,n.dot(lightA))+.2*Math.max(0,n.dot(lightB));
   vertices[i]=[(p.x+1)*width/2,(1-p.y)*height/2,p.z,srgb(material.color.r*light),srgb(material.color.g*light),srgb(material.color.b*light),uv?uv.getX(i):0,uv?uv.getY(i):0];
  }
  const texture=material.map?.isDataTexture?material.map:null,data=texture?.image.data,tw=texture?.image.width,th=texture?.image.height;
  const count=index?index.count:pos.count;
  for(let tri=0;tri<count;tri+=3){
   const a=vertices[index?index.getX(tri):tri],b=vertices[index?index.getX(tri+1):tri+1],c=vertices[index?index.getX(tri+2):tri+2];
   const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<.01)continue;
   const front=area*(negative?-1:1)<0;if(material.side===THREE.FrontSide&&!front||material.side===THREE.BackSide&&front)continue;
   const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0]))),y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const px=x+.5,py=y+.5,wa=((b[0]-px)*(c[1]-py)-(b[1]-py)*(c[0]-px))/area,wb=((c[0]-px)*(a[1]-py)-(c[1]-py)*(a[0]-px))/area,wc=1-wa-wb;
    if(wa<-.00001||wb<-.00001||wc<-.00001)continue;const z=wa*a[2]+wb*b[2]+wc*c[2],at=y*width+x;if(z>=depth[at]||z>1||z< -1)continue;
    depth[at]=z;pixels[at*4+3]=255;let sample=-1;if(texture){const coordinate=(value,repeat,wrap)=>{const v=value*repeat;return wrap===THREE.RepeatWrapping?((v%1)+1)%1:Math.max(0,Math.min(1-1e-7,v));};const u=coordinate(wa*a[6]+wb*b[6]+wc*c[6],texture.repeat.x,texture.wrapS),rawV=coordinate(wa*a[7]+wb*b[7]+wc*c[7],texture.repeat.y,texture.wrapT),v=texture.flipY?Math.min(1-1e-7,1-rawV):rawV;sample=(Math.floor(v*th)*tw+Math.floor(u*tw))*4;}
    for(let channel=0;channel<3;channel++){const pattern=sample<0?1:data[sample+channel]/255;pixels[at*4+channel]=Math.round((wa*a[3+channel]+wb*b[3+channel]+wc*c[3+channel])*pattern);}
   }
  }
 });return pixels;
}

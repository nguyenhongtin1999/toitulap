/* Colorfigures / April Zhu, derived from ISO-GLOW and iso-figure, MIT.
 * Adapted for native, scoped SVG. Full notices: vendor/colorfigures-LICENSE.txt. */
export function createColorfiguresIsometric({transform=point=>point}={}){
  const INK='#343632',SHADOW='#b5bfd3',C=Math.cos(Math.PI/6),K=.28;
  const project=([x,y,z])=>[(x-y)*C,(x+y)*.62-z*.86],P=point=>project(transform(point)),f=n=>n.toFixed(3);
  const origin=transform([0,0,0]),direction=n=>transform(n).map((v,i)=>v-origin[i]);
  const pd=(points,close=true)=>'M'+points.map(p=>P(p).map(f).join(' ')).join('L')+(close?'Z':'');
  const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
  const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const norm=a=>{const n=Math.hypot(...a)||1;return a.map(v=>v/n);};
  const avg=points=>points.reduce((sum,p)=>sum.map((v,i)=>v+p[i]/points.length),[0,0,0]);
  const vis=n=>{const [x,y,z]=direction(n);return x+y+z*(1.24/.86)>1e-7;};
  const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  const material=hex=>({l:hex,m:mix(hex,'#000000',.15),d:mix(hex,'#000000',.3)});
  const tone=(n,m)=>{const d=dot(norm(direction(n)),norm([-.7,.35,1]));return d>.6?m.l:d>.02?m.m:m.d;};
  const ink=(d,w=1)=>`<path d="${d}" fill="none" stroke="${INK}" stroke-width="${f(w*K)}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const fill=(d,colour,extra='')=>`<path d="${d}" fill="${colour}" ${extra}/>`;
  const shape=(points,colour,w=1)=>fill(pd(points),colour)+(w?ink(pd(points),w):'');
  const line=(points,w=1)=>ink(pd(points,false),w);
  const face=(points,colour)=>`<path d="${pd(points)}" fill="${colour}" stroke="${colour}" stroke-width=".18" stroke-linejoin="round"/>`;
  const rect=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
  const ellipse=(x,y,rx,ry,n=24)=>Array.from({length:n},(_,i)=>{const a=i/n*Math.PI*2;return[x+rx*Math.cos(a),y+ry*Math.sin(a)];});
  const arc=(x,y,r,a,b,n=9)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[x+r*Math.cos(t),y+r*Math.sin(t)];});
  const rounded=(x0,y0,x1,y1,r=2)=>[...arc(x1-r,y0+r,r,-90,0),...arc(x1-r,y1-r,r,0,90),...arc(x0+r,y1-r,r,90,180),...arc(x0+r,y0+r,r,180,270)];
  const xy=(z,points)=>points.map(([x,y])=>[x,y,z]);
  function loft(A,B,m,inside=false){
    const centre=avg([...A,...B]);let svg='';
    for(let i=0;i<A.length;i++){
      const j=(i+1)%A.length,q=[A[i],A[j],B[j],B[i]];let n=norm(cross(sub(A[j],A[i]),sub(B[i],A[i])));
      if(dot(n,sub(avg(q),centre))<0)n=n.map(v=>-v);if(inside)n=n.map(v=>-v);
      if(vis(n))svg+=face(q,tone(n,m));
    }
    return svg;
  }
  function hull(points,projection=P){
    const ordered=points.map(projection).sort((a,b)=>a[0]-b[0]||a[1]-b[1]),low=[],high=[];
    const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    for(const p of ordered){while(low.length>1&&cr(low.at(-2),low.at(-1),p)<=0)low.pop();low.push(p);}
    for(const p of ordered.slice().reverse()){while(high.length>1&&cr(high.at(-2),high.at(-1),p)<=0)high.pop();high.push(p);}
    low.pop();high.pop();return[...low,...high];
  }
  const screenPath=points=>'M'+points.map(p=>p.map(f).join(' ')).join('L')+'Z';
  const silhouette=(points,w=2.2)=>ink(screenPath(hull(points)),w);
  const shadow=(points,z0=0)=>fill(screenPath(hull(points.map(transform).map(([x,y,z])=>[x+(z-z0)*.16,y-(z-z0)*.10,z0]),project)),SHADOW);
  function roundBox(x0,y0,z0,x1,y1,z1,r,m,w=1.3){
    const profile=rounded(x0,y0,x1,y1,r),A=xy(z0,profile),B=xy(z1,profile);
    return loft(A,B,m)+(vis([0,0,1])?shape(B,tone([0,0,1],m),.7):shape(A,tone([0,0,-1],m),.7))+silhouette([...A,...B],w);
  }
  function box(x0,y0,z0,x1,y1,z1,m,w=.9){
    const faces=[[[0,1,0],[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]],[[1,0,0],[[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]]],[[0,0,1],[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]],[[0,-1,0],[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]],[[-1,0,0],[[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]]],[[0,0,-1],[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]]]];
    return faces.filter(([n])=>vis(n)).map(([n,points])=>shape(points,tone(n,m),w)).join('');
  }
  const depth=point=>transform(point).reduce((sum,v)=>sum+v,0);
  const byDepth=parts=>parts.filter(Boolean).sort((a,b)=>depth(a.at)-depth(b.at)).map(part=>part.svg).join('');
  return {P,pd,sub,dot,cross,norm,avg,vis,mix,material,tone,ink,fill,shape,line,face,rect,ellipse,rounded,xy,loft,silhouette,shadow,roundBox,box,byDepth};
}

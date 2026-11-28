const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
export function guideConvexHull(points){
 const sorted=points.filter(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)).sort((a,b)=>a.x-b.x||a.y-b.y),unique=sorted.filter((p,i)=>!i||p.x!==sorted[i-1].x||p.y!==sorted[i-1].y);
 if(unique.length<3)return unique;
 const lower=[],upper=[];for(const p of unique){while(lower.length>1&&cross(lower.at(-2),lower.at(-1),p)<=0)lower.pop();lower.push(p);}for(let i=unique.length-1;i>=0;i--){const p=unique[i];while(upper.length>1&&cross(upper.at(-2),upper.at(-1),p)<=0)upper.pop();upper.push(p);}lower.pop();upper.pop();return lower.concat(upper);
}
const inside=(p,r)=>p.x>=r.x&&p.x<=r.x+r.width&&p.y>=r.y&&p.y<=r.y+r.height;
function inPolygon(p,poly){let sign=0;for(let i=0;i<poly.length;i++){const c=cross(poly[i],poly[(i+1)%poly.length],p);if(Math.abs(c)<1e-7)continue;const s=Math.sign(c);if(sign&&s!==sign)return false;sign=s;}return true;}
function cutsRect(a,b,r){
 const dx=b.x-a.x,dy=b.y-a.y;let low=0,high=1;
 for(const [p,q]of [[-dx,a.x-r.x],[dx,r.x+r.width-a.x],[-dy,a.y-r.y],[dy,r.y+r.height-a.y]]){if(Math.abs(p)<1e-9){if(q<0)return false;}else{const t=q/p;if(p<0)low=Math.max(low,t);else high=Math.min(high,t);if(low>high)return false;}}return true;
}
export function guideRectIntersectsHull(rect,hull){
 if(hull.length<3)return false;
 let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;for(const p of hull){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y);}if(rect.x>maxX||rect.x+rect.width<minX||rect.y>maxY||rect.y+rect.height<minY)return false;
 if(hull.some(p=>inside(p,rect)))return true;
 for(const x of [rect.x,rect.x+rect.width])for(const y of [rect.y,rect.y+rect.height])if(inPolygon({x,y},hull))return true;
 return hull.some((p,i)=>cutsRect(p,hull[(i+1)%hull.length],rect));
}
const padded=(r,n)=>({x:r.x-n,y:r.y-n,width:r.width+n*2,height:r.height+n*2});
const overlap=(a,b)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const nearest=(p,r)=>({x:clamp(p.x,r.x,r.x+r.width),y:clamp(p.y,r.y,r.y+r.height)});

/** Safe control points for a short curve ending at the actual model part.
 * @param {{x:number,y:number}} start @param {{x:number,y:number}} point
 * @param {number} width @param {number} height
 * @param {Array<{x:number,y:number,width:number,height:number}>} [obstacles]
 */
export function guideArrowCurve(start,point,width,height,obstacles=[]){
 const length=Math.hypot(point.x-start.x,point.y-start.y);if(!Number.isFinite(length)||length<=16)return null;
 const u={x:(point.x-start.x)/length,y:(point.y-start.y)/length},normal={x:-u.y,y:u.x},span=length,end={...point};
 const preferred=Math.abs(normal.y)>.2?(normal.y<0?1:-1):((width/2-(start.x+end.x)/2)*normal.x>=0?1:-1),bend=Math.min(14,span*.4);
 const head=[{x:end.x-u.x*4.5+normal.x*2.3,y:end.y-u.y*4.5+normal.y*2.3},end,{x:end.x-u.x*4.5-normal.x*2.3,y:end.y-u.y*4.5-normal.y*2.3}];
 const clear=points=>points.every(p=>p.x>=3&&p.x<=width-3&&p.y>=3&&p.y<=height-3)&&!obstacles.some(o=>points.slice(1).some((p,i)=>cutsRect(points[i],p,padded(o,2))));
 if(!clear(head))return null;
 for(const bow of [preferred*bend,-preferred*bend,preferred*bend*.5,-preferred*bend*.5]){
  const c1={x:start.x+u.x*span*.32+normal.x*bow,y:start.y+u.y*span*.32+normal.y*bow},c2={x:end.x-u.x*span*.24,y:end.y-u.y*span*.24},samples=[];
  for(let i=0;i<=16;i++){const t=i/16,a=1-t;samples.push({x:a*a*a*start.x+3*a*a*t*c1.x+3*a*t*t*c2.x+t*t*t*end.x,y:a*a*a*start.y+3*a*a*t*c1.y+3*a*t*t*c2.y+t*t*t*end.y});}
  if(!clear(samples))continue;
  return {start,c1,c2,end,head};
 }
 return null;
}
/** Existing model guides keep their original open-head rendering. */
export function guideArrowPath(start,point,width,height,obstacles=[],includeHead=true){
 const curve=guideArrowCurve(start,point,width,height,obstacles);if(!curve)return '';const {c1,c2,end,head}=curve,pair=p=>`${Math.round(p.x*100)/100} ${Math.round(p.y*100)/100}`;
 return `M${pair(start)} C${pair(c1)} ${pair(c2)} ${pair(end)}`+(includeHead?` M${pair(head[0])} L${pair(end)} L${pair(head[2])}`:'');
}

/** Return only nearby placements that leave the complete projected object and controls clear.
 * @param {{width:number,height:number,labelWidth:number,labelHeight:number,anchor:{x:number,y:number}|null,outline:Array<Array<{x:number,y:number}>>|null,obstacles?:Array<{x:number,y:number,width:number,height:number}>,previous?:{x:number,y:number,width:number,height:number}|null,arrowOnly?:boolean}} options
 */
export function placeModelGuide({width,height,labelWidth,labelHeight,anchor,outline,obstacles=[],previous=null,arrowOnly=false}){
 if(!anchor||!outline?.length||![width,height,labelWidth,labelHeight,anchor.x,anchor.y].every(Number.isFinite)||width<1||height<1||labelWidth<1||labelHeight<1)return null;
 const edge=8,padding=5,minLength=arrowOnly?28:9,maxLength=Math.min(72,width*.26),point={x:width*anchor.x/100,y:height*anchor.y/100},regions=outline.filter(h=>h.length>=3).map(h=>h.map(p=>({x:p.x*width/100,y:p.y*height/100})));if(!regions.length)return null;
 if(labelWidth>width-edge*2||labelHeight>height-edge*2)return null;
 const valid=r=>r.x>=edge&&r.y>=edge&&r.x+r.width<=width-edge&&r.y+r.height<=height-edge&&!regions.some(h=>guideRectIntersectsHull(padded(r,padding),h))&&!obstacles.some(o=>overlap(padded(r,padding),o))&&(!arrowOnly||!!guideArrowPath(nearest(point,r),point,width,height,obstacles));
 const distance=r=>{const n=nearest(point,r);return Math.hypot(n.x-point.x,n.y-point.y);};
 let best=null,score=Infinity;
 for(const gap of [12,24,40,56,64])for(let i=0;i<16;i++){
  const angle=i*Math.PI/8,dx=Math.cos(angle),dy=Math.sin(angle),r={x:clamp(point.x+dx*(gap+labelWidth/2)-labelWidth/2,edge,width-edge-labelWidth),y:clamp(point.y+dy*(gap+labelHeight/2)-labelHeight/2,edge,height-edge-labelHeight),width:labelWidth,height:labelHeight};
  const d=distance(r);if(d<minLength||d>maxLength||!valid(r))continue;
  const value=d+(Math.abs(dx)<.35?3:0);if(value<score){best=r;score=value;}
 }
 if(previous&&Math.abs(previous.width-labelWidth)<.5&&Math.abs(previous.height-labelHeight)<.5&&valid(previous)&&distance(previous)>=minLength&&distance(previous)<=maxLength&&(!best||distance(previous)<=distance(best)+8))best=previous;
 if(!best)return null;
 const start=nearest(point,best),length=Math.hypot(point.x-start.x,point.y-start.y);
 return {box:best,length,point,path:guideArrowPath(start,point,width,height,obstacles)};
}

/** @param {string} kind @param {string|undefined} target @param {Array<{id:string,name:string}>} [items] */
export function modelGuideName(kind,target,items=[]){
 const named=map=>Object.hasOwn(map,target)?map[target]:'Vị trí đang học';
 if(kind==='fridge'){
  if(target?.startsWith('lid:'))return 'Nắp hộp';
  const item=items.find(i=>i.id===target);if(item)return item.name;
  return named({door:'',freezer:'',ice:'Khay đá',thermometer:'Nhiệt kế',dial:'Núm chỉnh',air:'Cửa gió','zone:raw':'Khay đồ sống','zone:upper':'Kệ đồ chín','zone:produce':'Kệ rau'});
 }
 return named({pot:'Nồi',handle:'Tay cầm',jug:'Bình nước',bowl:'Bát rau',ladle:'Muôi',power:'Nút nguồn',display:'Màn hình bếp',lower:'Giảm mức đun',raise:'Tăng mức đun',cloth:'Khăn lau',plate:'Đĩa',vegetables:'Rau mẫu'});
}

/** The fallback uses only the displayed SVG's geometry; no browser or GPU is needed for native footprints. */
export function svgGuideFootprint(surface){
 const svg=[...surface.children].find(e=>e.tagName.toLowerCase()==='svg');if(!svg)return null;const rect=surface.getBoundingClientRect();if(rect.width<=0||rect.height<=0)return null;
 const regions=[];
 for(const el of svg.querySelectorAll('path,rect,circle,ellipse,polygon,polyline,line,text,image')){
  if(el.closest('defs,[hidden],[opacity="0"]'))continue;
  if(typeof el.getBBox!=='function'||typeof el.getScreenCTM!=='function')continue;
  try{const b=el.getBBox(),m=el.getScreenCTM();if(!m)continue;const points=[];for(const x of [b.x,b.x+b.width])for(const y of [b.y,b.y+b.height])points.push({x:(m.a*x+m.c*y+m.e-rect.left)/rect.width*100,y:(m.b*x+m.d*y+m.f-rect.top)/rect.height*100});const hull=guideConvexHull(points);if(hull.length>=3)regions.push(hull);}catch{}
 }
 return regions.length?regions:null;
}

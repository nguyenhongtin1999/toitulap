/* Native Colorfigures geometry; shared engine and MIT attribution live beside the other models. */
import {createColorfiguresIsometric} from './colorfigures-isometric.mjs';
import {MINI_FRIDGE_COLOURS,miniFridgeColour,normalizeMiniFridgeAppearance,miniFridgeDecorationSvg} from './mini-fridge-appearance.mjs';
export {MINI_FRIDGE_COLOURS};
/** Convert viewBox percentages into the SVG's actual xMidYMid meet rectangle. */
export function fitMiniFridgeFallbackAnchor(anchor,width,height){
 if(!anchor||width<=0||height<=0)return null;const scale=Math.min(width/165,height/190),w=165*scale,h=190*scale;
 return {x:((width-w)/2+w*anchor.x/100)/width*100,y:((height-h)/2+h*anchor.y/100)/height*100};
}
export const MINI_FRIDGE_SHELVES=Object.freeze({raw:9,produce:26,upper:43});
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const act=(name,markup)=>`<g data-fridge-act="${esc(name)}">${markup}</g>`;
const viewTransform=([x,y,z])=>[x,46-y,z];
const iso=createColorfiguresIsometric({transform:viewTransform}),{P,pd,shape,box,roundBox,material,line,rounded,loft,silhouette,shadow}=iso;
const front=(x,uv)=>uv.map(([y,z])=>[x,y,z]);
const text=(at,value,size=2.7,colour='#40595a')=>{const a=P(at),u=P([at[0],at[1]-1,at[2]]),v=P([at[0],at[1],at[2]-1]);return `<text transform="matrix(${u[0]-a[0]} ${u[1]-a[1]} ${v[0]-a[0]} ${v[1]-a[1]} ${a[0]} ${a[1]})" font-size="${size}" font-weight="700" text-anchor="middle" fill="${colour}">${esc(value)}</text>`;};
export function miniFridgeSlot(items,id,place){
 const index=items.findIndex(i=>i.id===id);
 if(place==='counter')return [43+index%2*15,-35+Math.floor(index/2)*14,29];
 if(place==='upper')return [36,id==='rice-b'?27:12,MINI_FRIDGE_SHELVES.upper];
 if(place==='raw')return [36,21,MINI_FRIDGE_SHELVES.raw];
 return [36,22,MINI_FRIDGE_SHELVES.produce];
}
export function miniFridgeFlightPoint(items,flight){
 const from=miniFridgeSlot(items,flight.id,flight.from),to=miniFridgeSlot(items,flight.id,flight.to);
 const outward=flight.from!=='counter',a=outward?to:from,b=outward?from:to;
 // Lift vertically within a shelf, clear its front, then cross to the prep table.
 // The low raw-food tray lip fits below the raised box and below the next shelf.
 const path=[a,[a[0],a[1],a[2]+12],[64,a[1],a[2]+12],[64,b[1],b[2]+7.5],[b[0],b[1],b[2]+7.5],b],p=Math.max(0,Math.min(1,outward?1-flight.progress:flight.progress))*5,i=Math.min(4,Math.floor(p)),t=p-i,k=t*t*(3-2*t);
 return path[i].map((v,j)=>v+(path[i+1][j]-v)*k);
}
export function miniFridgeLidPose(items,lid){
 const end=miniFridgeSlot(items,lid.id,'counter'),p=Math.max(0,Math.min(1,lid.progress)),k=p*p*(3-2*p),start=[35.6,-28,34.3];
 return {at:start.map((v,i)=>v+([end[0],end[1],end[2]+6][i]-v)*k+(i===2?12*Math.sin(Math.PI*p):0)),angle:(1-k)*Math.PI*.46};
}
function foodLid(item,at,angle=0){
 const cs=Math.cos(angle),sn=Math.sin(angle),engine=createColorfiguresIsometric({transform:([x,y,z])=>viewTransform([at[0]+x*cs+z*sn,at[1]+y,at[2]-x*sn+z*cs])});
 return `<g data-fridge-lid="${esc(item.id)}"><g opacity=".65">${engine.roundBox(-5.2,-6.2,0,5.2,6.2,1.2,1.2,material(item.kind==='fish'?'#9ebac7':item.kind==='greens'?'#b6ceb2':'#d3e0d5'),.7)}</g>${engine.line([[-3,4.8,1.3],[2,4.8,1.3]],.5)}</g>`;
}
function food(item,at,selected){
 const [x,y,z]=at,m=material(item.id==='rice-b'?'#d9bda3':item.kind==='fish'?'#b3c6cd':item.kind==='greens'?'#b8ccb0':'#d7b591');
 let svg=roundBox(x-5,y-6,z,x+5,y+6,z+1.2,1.1,m,.6);
 // Container: far walls, food, then translucent near walls and the visible lid.
 svg+=box(x-4.6,y-5.5,z+1,x+4.6,y+5.5,z+5,material('#e8eee7'),.35);
 if(item.kind==='fish'){
  svg+=shape([[x-3.2,y-1,z+5.1],[x-2.5,y+3.8,z+5.1],[x+1.8,y+2.5,z+5.1],[x+3.2,y-.8,z+5.1],[x+1.2,y-3,z+5.1]],'#c8d5d7',.5);
  svg+=shape([[x+1.5,y-2.6,z+5.2],[x+3.4,y-4.5,z+5.2],[x+4.2,y-1,z+5.2]],'#7f9da7',.4);
  const e=P([x-2,y+2.1,z+5.3]);svg+=`<circle cx="${e[0]}" cy="${e[1]}" r=".45" fill="#374d51"/>`;
  svg+=line([[x-1,y+.9,z+5.3],[x+.5,y-.5,z+5.3]],.5);
 }else if(item.kind==='greens'){
  for(const [dx,dy] of [[-2,-2],[1,-2],[-1,1],[1.8,2]])svg+=shape(iso.xy(z+5.2,iso.ellipse(x+dx,y+dy,2.5,1.5,12)),(dx<0?'#6f9a65':'#91b77a'),.4);
  svg+=shape([[x-2.8,y+3,z+5.4],[x+2.2,y+3.8,z+5.4],[x+1.1,y+1.4,z+5.4]],'#e29d58',.4);
 }else{
  svg+=roundBox(x-3.8,y-4.5,z+4.7,x+3.8,y+4.5,z+5.7,1.8,material('#f7efd7'),.4);
  for(let k=0;k<7;k++){const xx=x-2.5+(k%3)*2.3,yy=y-3+Math.floor(k/3)*2.4;svg+=line([[xx,yy,z+5.8],[xx+.9,yy+.3,z+5.8]],.45);}
  svg+=shape(iso.xy(z+5.9,iso.ellipse(x+1.3,y+2,1.7,1.3,12)),'#8bac70',.3);
 }
 svg+=`<g opacity=".35">${shape([[x+5,y-6,z+1],[x+5,y+6,z+1],[x+5,y+6,z+6],[x+5,y-6,z+6]],'#c8e3e4',.5)}${shape([[x-5,y+6,z+1],[x+5,y+6,z+1],[x+5,y+6,z+6],[x-5,y+6,z+6]],'#d2e5df',.5)}</g>`;
 if(item.covered)svg+=foodLid(item,[x,y,z+6]);
 if(item.kind==='rice'){
  svg+=shape([[x+5.08,y-3,z+2],[x+5.08,y+3,z+2],[x+5.08,y+3,z+4.8],[x+5.08,y-3,z+4.8]],'#fff9e9',.3);
  svg+=text([x+5.13,y,z+2.8],item.id==='rice-a'?'A':'B',1.9);
 }
 if(selected)svg+=`<path d="${pd(iso.xy(z+.1,rounded(x-6.2,y-7.1,x+6.2,y+7.1,1.6)))}" fill="none" stroke="#bd9633" stroke-width=".7"/>`;
 return act('select:'+item.id,`<title>${esc(item.name+' · '+item.label)}</title>${svg}`);
}
export function createMiniFridgeFigure(){
 const outer=rounded(0,4,46,88,3.1),back=front(1,outer),cap=front(48,outer),opening=front(48,rounded(3.2,8,42.8,83,1.6));
 return {viewBox:'-57 -84 165 190',guideAnchor(state,key){
  let point=null;
  if(key==='door'||key==='freezer'){const a=(key==='door'?state.door:state.freezer||0)*1.96;if(!iso.vis([Math.cos(a),Math.sin(a),0]))return null;const x=55.5-48.7,y=6.5-46;point=[48.7+x*Math.cos(a)-y*Math.sin(a),46+x*Math.sin(a)+y*Math.cos(a),key==='door'?45:74];}
  else if(key==='ice'){if((state.freezer||0)<.95)return null;point=[47.5,23,67.4];}
  else if(key==='thermometer'||key==='dial'||key==='air'){return null;} // Rear controls are hidden by the shell in this fixed isometric view; use their labelled buttons.
  else if(key?.startsWith('zone:')){if(state.door<.95)return null;const z=MINI_FRIDGE_SHELVES[key.slice(5)];if(z!==undefined)point=[49.2,22,z+4];}
  else {const lid=key?.startsWith('lid:'),item=state.items.find(i=>i.id===(lid?key.slice(4):key));if(!item||item.place!=='counter'&&state.door<.95)return null;if(lid&&!item.covered)point=miniFridgeLidPose(state.items,state.lid?.id===item.id?state.lid:{id:item.id,progress:0}).at;else point=(state.flight?.id===item.id?miniFridgeFlightPoint(state.items,state.flight):miniFridgeSlot(state.items,item.id,item.place)).map((v,i)=>v+(i===2?6.5:0));}
  if(!point)return null;const p=P(point),x=(p[0]+57)/165*100,y=(p[1]+84)/190*100;return x>7&&x<93&&y>13&&y<91?{x,y}:null;
 },render(state,scope='mini-fridge',colour='sky',decoration='plain'){
  const look=normalizeMiniFridgeAppearance({colour,decoration}),art=miniFridgeDecorationSvg(look.decoration);
  const body=material(miniFridgeColour(look.colour).hex),cream=material('#e8eee8'),trim=material('#c0d5d3'),clip=esc(scope+'-inside');
  let svg=`<defs><clipPath id="${clip}"><path d="${pd(opening)}"/></clipPath></defs>`;
  svg+=`<g opacity=".47">${shadow([...back,...cap])}</g>`;
  for(const x of [5,38])for(const y of [5,40])svg+=box(x,y,0,x+5,y+3,5,material('#6f7e7b'),.5);
  svg+=`<g clip-path="url(#${clip})">`;
  svg+=shape(opening,'#d5e4df',0)+shape(front(5,rounded(3.2,8,42.8,83,1.6)),'#d5e4df',.3);
  svg+=box(5,3,8,47.8,43,9,cream,.4);
  svg+=shape([[5,43,8],[48,43,8],[48,43,83],[5,43,83]],'#e5eee6',.5);
  svg+=shape([[5,3,83],[48,3,83],[48,43,83],[5,43,83]],'#edf1e6',.4);
  svg+=box(5,3,59,48,43,63,cream,.5);
  svg+=roundBox(18.5,10.5,63,35.5,35.5,64.5,1,material('#b2c8cc'),.5);
  for(const x of [22.5,31.5])for(const y of [15,20.5,26,31.5])svg+=roundBox(x-3.2,y-1.9,64.5,x+3.2,y+1.9,67,1,material('#dce8e7'),.3);
  svg+=`<g opacity=".25">${shape(front(45,iso.rect(4,49,42,58)),'#fff7d7',0)}</g>`;
  svg+=box(34,18,58,44,30,58.5,material('#fff9cf'),.3);
  const selected=state.items.find(i=>i.id===state.selected),target=state.lesson&&!state.done?state.targetEvent||'':'';
  for(const [zone,z] of Object.entries(MINI_FRIDGE_SHELVES)){
   if(zone!=='raw')svg+=box(6,3,z-1,48,43,z,trim,.45);
   if(target.endsWith(':'+zone))svg+=`<path d="${pd([[47.8,4,z+.2],[47.8,42,z+.2],[47.8,42,z+17],[47.8,4,z+17]])}" fill="#e9cb7022" stroke="#b3953b" stroke-width=".7" stroke-dasharray="1.8 1.2"/>`;
   svg+=act('place:'+zone,`<path d="${pd(front(47.7,iso.rect(4,z+.5,42,z+18)))}" fill="#ffffff" fill-opacity="0"/>`);
   const foods=state.items.filter(i=>i.place===zone&&i.id!==state.flight?.id);
   svg+=iso.byDepth(foods.map(item=>{const at=miniFridgeSlot(state.items,item.id,zone);return {at,svg:food(item,at,item.id===selected?.id)};}));
   if(zone==='raw')svg+=`<g opacity=".55" pointer-events="none">${shape(front(48,rounded(4,9,42,14.6,1.2)),'#b5d1c3',.55)}${line([[48.2,18,14.3],[48.2,28,14.3]],.8)}</g>`;
  }
  // Both numbers are intentionally independent: a setting level is not a temperature measurement.
  svg+=act('dial',shape(front(9.5,iso.ellipse(12,52,2.25,2.25,24)),'#f5f4e5',.8)+text([9.7,12,51.2],String(state.dial),3.2));
  svg+=act('thermometer',shape(front(8.3,rounded(24,49.8,36,54.2,.7)),'#3d5758',.7)+text([8.5,30,51],state.readTemperature?state.temperature+' C':'C',3.2,'#e9efbd'));
  svg+='</g>';
  svg+=loft(back,cap,body)+`<path d="${pd(cap)+pd(opening)}" fill="${body.l}" fill-rule="evenodd" stroke="#536b69" stroke-width=".42"/>`;
  // Side artwork is clipped to the real flat side below its rounded top/bottom. No back print.
  if(art)for(const [y,direction]of [[0,-1],[46,1]])if(iso.vis([0,direction,0])){
   const clipId=esc(scope+'-side-print-'+(direction<0?'left':'right')),rear=direction<0?1:48,dx=direction<0?46.5:-46.5;
   const side=[[1,y,9],[48,y,9],[48,y,83],[1,y,83]],origin=P([rear,y,87.4]),u=P([rear+dx/100,y,87.4]),v=P([rear,y,87.4-82.9/180]);
   svg+=`<defs><clipPath id="${clipId}"><path d="${pd(side)}"/></clipPath></defs><g data-fridge-side-print="${direction<0?'left':'right'}" clip-path="url(#${clipId})" pointer-events="none"><g transform="matrix(${u[0]-origin[0]} ${u[1]-origin[1]} ${v[0]-origin[0]} ${v[1]-origin[1]} ${origin[0]} ${origin[1]})">${art}</g></g>`;
  }
  svg+=silhouette([...back,...cap],1.9);
  svg+=line([[48.1,1.6,6.4],[48.1,44.4,6.4]],.8);
  for(const z of [8,56,65,83])svg+=box(47,44,z,50,47,z+2.2,material('#b4c6c5'),.4);
  function drawDoor(action,progress,bottom,height,gripBottom,gripTop){
   const a=progress*1.96,cs=Math.cos(a),sn=Math.sin(a),hx=48.7,hy=46;
   const engine=createColorfiguresIsometric({transform:([x,y,z])=>viewTransform([hx+(x-hx)*cs-(y-hy)*sn,hy+(x-hx)*sn+(y-hy)*cs,z])});
   const back=front(48.6,rounded(.2,bottom,45.8,bottom+height,4)),face=front(53,rounded(.2,bottom,45.8,bottom+height,4));
   let door=engine.loft(back,face,body);
   if(engine.vis([1,0,0])){
    door+=engine.shape(face,body.l,.55);
    if(art){const origin=engine.P([53.05,.65,87.4]),u=engine.P([53.05,.65+44.7/100,87.4]),v=engine.P([53.05,.65,87.4-82.9/180]),clipId=esc(scope+'-print-'+action);
     door+=`<defs><clipPath id="${clipId}"><path d="${engine.pd(face)}"/></clipPath></defs><g clip-path="url(#${clipId})" pointer-events="none"><g transform="matrix(${u[0]-origin[0]} ${u[1]-origin[1]} ${v[0]-origin[0]} ${v[1]-origin[1]} ${origin[0]} ${origin[1]})">${art}</g></g>`;
    }
    door+=engine.roundBox(53,5.3,gripBottom,55,7.7,gripTop,1,material('#d8e1dc'),.6);
    door+=engine.line([[55.1,6.5,gripBottom+1],[55.1,6.5,gripTop-1]],.65);
    if(look.decoration==='plain'&&action==='freezer'){const at=engine.P([53.2,24,80]);door+=`<text x="${at[0]}" y="${at[1]}" font-size="2.2" text-anchor="middle" fill="#42656a">MINI</text>`;}
    else if(look.decoration==='plain'){door+=engine.shape(front(53.3,engine.ellipse(28,43,2,2.8,20)),'#c5c477',.4);door+=engine.line([[53.4,28,45.6],[53.4,28.5,47]],.5);}
   }
   if(engine.vis([-1,0,0])){
    door+=engine.shape(back,'#eef0e3',.6)+engine.shape(front(48.5,rounded(3,bottom+3,42.5,bottom+height-3,2)),'#e0e7da',.5);
    for(const z of action==='door'?[17,36]:[66]){door+=engine.box(42.2,6,z,48.4,40,z+1.2,cream,.4);door+=engine.box(42.1,6,z+1.2,42.6,40,z+(action==='door'?7.2:4.5),trim,.4);}
   }
   return act(action,door+engine.silhouette([...back,...face],1.5));
  }
  svg+=drawDoor('door',state.door,4.5,54.8,37,53)+drawDoor('freezer',state.freezer||0,61.2,26.2,68.5,79.5);
  // The visible prep table is the source/destination for every transferred specimen.
  const wood=material('#d8c5a4');for(const [x,y] of [[35,-43],[64,-43],[35,-15],[64,-15]])svg+=box(x,y,0,x+1.6,y+1.6,27,wood,.45);
  svg+=roundBox(34,-44,27,67,-12,29,1.2,wood,.8);
  svg+=shape(iso.xy(29.05,rounded(36,-42,65,-14,1.2)),'#eee7d2',.5);
  // A narrow groove on the table supports the loose lid until it is picked up.
  svg+=box(34.2,-36,29.1,37.4,-20,29.6,wood,.4)+box(34.2,-36,29.6,34.7,-20,31,wood,.4)+box(36.9,-36,29.6,37.4,-20,31,wood,.4);
  const tableParts=state.items.filter(i=>i.place==='counter'&&i.id!==state.flight?.id).map(item=>{const at=miniFridgeSlot(state.items,item.id,'counter');return {at,svg:food(item,at,item.id===selected?.id)};});
  for(const item of state.items.filter(i=>!i.covered&&i.id!==state.lid?.id)){const pose=miniFridgeLidPose(state.items,{id:item.id,progress:0});tableParts.push({at:pose.at,svg:act('lid:'+item.id,`<title>${esc('Nắp hộp '+item.name)}</title>`+foodLid(item,pose.at,pose.angle))});}
  svg+=iso.byDepth(tableParts);
  if(state.flight){const item=state.items.find(i=>i.id===state.flight.id);if(item)svg+=food(item,miniFridgeFlightPoint(state.items,state.flight),true);}
  if(state.lid){const item=state.items.find(i=>i.id===state.lid.id);if(item){const pose=miniFridgeLidPose(state.items,state.lid);svg+=act('lid:'+item.id,foodLid(item,pose.at,pose.angle));}}
  return svg;
 }};
}

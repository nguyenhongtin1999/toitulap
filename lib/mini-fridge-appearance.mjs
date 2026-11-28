/** Refrigerator-only appearance. Teaching specimens and pantry records are never persisted here. */
export const MINI_FRIDGE_APPEARANCE_KEY='ttl-mini-fridge-look-v1';
export const MINI_FRIDGE_COLOURS=Object.freeze([
 {id:'sky',name:'Xanh sương',hex:'#9abfd2'},
 {id:'sage',name:'Xanh sage',hex:'#a8c6b2'},
 {id:'cream',name:'Kem ấm',hex:'#e5d6b3'},
 {id:'rose',name:'Hồng phấn',hex:'#e9b3bd'},
 {id:'lilac',name:'Tím mơ',hex:'#c5bbdf'},
 {id:'butter',name:'Vàng bơ',hex:'#edda91'},
 {id:'pearl',name:'Trắng ngọc',hex:'#f2eee2'},
 {id:'gold',name:'Vàng ánh kim',hex:'#e7bf4d',finish:'metallic'},
]);
export const MINI_FRIDGE_DECORATIONS=Object.freeze([
 {id:'plain',name:'Nguyên bản',note:'Một chút dễ thương'},
 {id:'citrus',name:'Vườn cam',note:'Tươi như nắng sớm'},
 {id:'lily',name:'Linh lan',note:'Hoa nhỏ, nét thanh'},
 {id:'riviera',name:'Gạch Địa Trung Hải',note:'Nét men xanh dịu'},
 {id:'ribbon',name:'Nơ anh đào',note:'Một góc bếp ngọt ngào'},
 {id:'lunar',name:'Trăng & sao',note:'Lấp lánh đêm êm'},
]);
export const MINI_FRIDGE_APPEARANCE_DEFAULT=Object.freeze({colour:'sky',decoration:'plain'});
export function normalizeMiniFridgeAppearance(value){return {
 colour:MINI_FRIDGE_COLOURS.some(c=>c.id===value?.colour)?value.colour:'sky',
 decoration:MINI_FRIDGE_DECORATIONS.some(c=>c.id===value?.decoration)?value.decoration:'plain',
};}
export const miniFridgeColour=id=>MINI_FRIDGE_COLOURS.find(c=>c.id===id)||MINI_FRIDGE_COLOURS[0];

/** One vector master in 100 × 180 units. Door printing, SVG fallback and swatches share it. */
export function miniFridgeDecorationShapes(value){
 const shapes=[];
 const polygon=(points,fill,opacity=1)=>shapes.push({points,fill,opacity});
 const line=(points,fill,width=.65,opacity=1)=>shapes.push({points,fill,width,opacity});
 const ellipse=(x,y,rx,ry,fill,angle=0,opacity=1)=>{const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);polygon(Array.from({length:32},(_,i)=>{const t=i*Math.PI/16,u=Math.cos(t)*rx,v=Math.sin(t)*ry;return [x+u*c-v*s,y+u*s+v*c];}),fill,opacity);};
 const star=(x,y,r,fill)=>polygon(Array.from({length:8},(_,i)=>{const a=i*Math.PI/4,k=i%2?r*.22:r;return [x+Math.cos(a)*k,y+Math.sin(a)*k];}),fill);
 const leaf=(x,y,size,angle,fill='#638b64')=>ellipse(x,y,size*.42,size,fill,angle);
 if(value==='citrus'){
  // Two corner branches leave the handle corridor and middle of each door quiet.
  line([[93,4],[84,24],[82,42],[68,58],[71,79],[56,99],[51,122],[36,146],[35,169]],'#5f8057',1.15);
  for(const [x,y,a]of [[84,19,48],[88,40,-35],[76,50,45],[74,72,-35],[62,91,40],[57,113,-40],[45,136,45],[39,160,-35]])leaf(x,y,7,a);
  for(const [x,y,r]of [[72,30,9.4],[78,64,9.6],[46,122,10.5],[57,158,9]]){
   ellipse(x,y,r,r,'#e6a14a');ellipse(x-2,y-2,r*.72,r*.74,'#f5c36d',0,.65);
   line([[x-1,y-r],[x+1,y-r-3]],'#557655',.85);leaf(x+4,y-r-1,3.6,64);
   ellipse(x+3,y+3,.7,.8,'#cd813e',0,.7);ellipse(x+5,y+1,.55,.55,'#cd813e',0,.7);
  }
  for(const [x,y]of [[42,51],[69,110],[80,139],[25,93]]){for(let i=0;i<5;i++)ellipse(x+Math.cos(i*1.257)*2.5,y+Math.sin(i*1.257)*2.5,1.7,2.1,'#fff9e7',i*72);ellipse(x,y,1.1,1.1,'#e3bd67');}
 }else if(value==='lily'){
  for(const [dx,dy,scale]of [[0,0,1],[27,71,.8],[-16,90,.7]]){
   const p=(x,y)=>[dx+x*scale,dy+y*scale];
   line([p(47,73),p(52,54),p(56,34),p(64,18),p(73,12)],'#65846c',.8);
   leaf(...p(46,62),12*scale,28,'#7e9b76');leaf(...p(56,65),14*scale,-24,'#adc197');
   for(const [x,y,s]of [[70,17,1],[63,29,1.1],[58,43,1.1],[54,55,1]]){
    line([p(x,y-3),p(x+4,y-4),p(x+6,y)],'#6f8e73',.6);
    polygon([[x+3,y],[x+9,y],[x+9.5,y+4],[x+11,y+6],[x+8,y+7],[x+6,y+6],[x+4,y+7],[x+1,y+6],[x+3,y+4]].map(([a,b])=>p(x+(a-x)*s,y+(b-y)*s)),'#fffaf0');
    line([p(x+3,y+7),p(x+6,y+6),p(x+9,y+7)],'#b6c3aa',.4);
   }
  }
  for(const [x,y]of [[80,53],[32,97],[67,158],[87,121]])star(x,y,2,'#f5edca');
 }else if(value==='riviera'){
  // Spaced medallions evoke glazed ceramic; no printed grid competes with the door seam.
  for(const [x,y,r]of [[66,28,16],[43,94,13],[75,151,18]]){
   ellipse(x,y,r,r,'#fff5dc',0,.88);ellipse(x,y,r*.86,r*.86,'#648ea2');ellipse(x,y,r*.73,r*.73,'#e9f0df');
   for(let i=0;i<8;i++){const a=i*Math.PI/4;ellipse(x+Math.cos(a)*r*.39,y+Math.sin(a)*r*.39,r*.15,r*.34,'#558397',i*45-90);}
   ellipse(x,y,r*.17,r*.17,'#edc57b');
   for(let i=0;i<16;i++){const a=i*Math.PI/8;ellipse(x+Math.cos(a)*r*.92,y+Math.sin(a)*r*.92,.6,.6,'#648ea2');}
  }
  for(const [x,y]of [[38,53],[83,83],[49,141],[84,109],[25,118]]){star(x,y,3.5,'#f8f1d9');ellipse(x,y,1.1,1.1,'#648ea2');}
 }else if(value==='ribbon'){
  for(const x of [35,66,93]){
   const points=Array.from({length:49},(_,i)=>[x+2.6*Math.sin(i*Math.PI/4),i*180/48]);
   line(points,'#f9eee3',3.6,.85);line(points,'#d17d8f',.5,.85);
  }
  for(const [x,y,s]of [[67,27,1],[43,103,.85],[76,155,.95]]){
   polygon([[x,y],[x-11*s,y-7*s],[x-12*s,y+5*s],[x-7*s,y+8*s],[x,y]],'#bd657e');
   polygon([[x,y],[x+11*s,y-7*s],[x+12*s,y+5*s],[x+7*s,y+8*s],[x,y]],'#d08aa0');
   polygon([[x-1,y+1],[x-3*s,y+18*s],[x-7*s,y+14*s],[x-10*s,y+16*s],[x-6*s,y+3*s]],'#d391a4');
   polygon([[x+1,y+1],[x+4*s,y+18*s],[x+7*s,y+14*s],[x+10*s,y+15*s],[x+6*s,y+3*s]],'#bb6b84');
   ellipse(x,y,2.6*s,3.1*s,'#e6b3bf');line([[x-8*s,y-3*s],[x-2*s,y]],'#f5dae0',.55);line([[x+8*s,y-3*s],[x+2*s,y]],'#f5dae0',.55);
  }
 }else if(value==='lunar'){
  // A crescent is a real concave polygon, with no fake body-coloured circle pasted on top.
  const cx=65,cy=29,r=14,points=[];
  for(let i=0;i<=32;i++){const a=(.27+i/32*1.45)*Math.PI;points.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r]);}
  const start=points[0],end=points.at(-1);
  for(let i=0;i<=32;i++){const t=i/32;points.push([end[0]+(start[0]-end[0])*t-13*Math.sin(Math.PI*t),end[1]+(start[1]-end[1])*t]);}
  polygon(points,'#fff0be');
  line([[43,83],[68,102],[52,127],[80,147]],'#f8f0d2',.55,.8);
  for(const [x,y,r]of [[41,84,4],[68,102,5.2],[52,127,3.8],[80,147,5.5],[84,61,3],[31,145,2.6],[59,171,3.4]])star(x,y,r,'#fff3cd');
  for(const [x,y]of [[35,25],[86,15],[47,55],[78,81],[34,112],[68,140],[87,170]])ellipse(x,y,.85,.85,'#fff7df');
 }
 return shapes;
}
const n=v=>+v.toFixed(3);
export function miniFridgeDecorationSvg(id){return miniFridgeDecorationShapes(id).map(s=>s.width
 ?`<polyline points="${s.points.map(p=>p.map(n).join(',')).join(' ')}" fill="none" stroke="${s.fill}" stroke-width="${s.width}" stroke-linejoin="round" stroke-linecap="round" opacity="${s.opacity}"/>`
 :`<polygon points="${s.points.map(p=>p.map(n).join(',')).join(' ')}" fill="${s.fill}" opacity="${s.opacity}"/>`).join('');}
/** Self-contained front view, with the same artwork and two-door crop as the native model. */
export function miniFridgeAppearanceSvg(value){
 const look=normalizeMiniFridgeAppearance(value),c=miniFridgeColour(look.colour),art=miniFridgeDecorationSvg(look.decoration);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 112 194" aria-hidden="true"><rect x="10" y="10" width="92" height="176" rx="13" fill="#000" opacity=".07"/><svg x="6" y="4" width="100" height="180" viewBox="0 0 100 180"><rect width="100" height="180" rx="12" fill="${c.hex}"/>${c.finish==='metallic'?'<path d="M0 0H26L0 60ZM40 0H53L0 121V93ZM100 23V68L38 180H17Z" fill="#fff7ce" opacity=".16"/>':''}${art}<rect y="57" width="100" height="3.8" fill="#526a68" opacity=".75"/><path d="M14 17V40M14 83V116" fill="none" stroke="#536665" stroke-width="5" stroke-linecap="round"/><path d="M13 17V40M13 83V116" fill="none" stroke="#edf0e6" stroke-width="3" stroke-linecap="round"/>${look.decoration==='plain'?'<ellipse cx="60" cy="96" rx="5" ry="6.4" fill="#bdc26f"/><path d="M60 90L61 86" stroke="#658861" stroke-width="1.5"/><rect x="51" y="118" width="24" height="13" rx="1.2" fill="#f7efd9"/>':''}<rect x=".7" y=".7" width="98.6" height="178.6" rx="11.5" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="1.4"/></svg><path d="M24 184V189M89 184V189" stroke="#64716a" stroke-width="5" stroke-linecap="round"/></svg>`;
}

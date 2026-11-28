/** Curated, local appearance settings. No machine or laundry records are stored here. */
export const LAUNDRY_MACHINE_APPEARANCE_KEY='ttl-laundry-machine-look-v1';
export const LAUNDRY_MACHINE_COLOURS=Object.freeze([
  {id:'mint',label:'Xanh mint',l:'#93d3b0',m:'#71b693',d:'#456d59'},
  {id:'sky',label:'Xanh mây',l:'#a7d8f5',m:'#7db8df',d:'#507c9b'},
  {id:'rose',label:'Hồng đào',l:'#f6bad0',m:'#df95b1',d:'#a56880'},
  {id:'lilac',label:'Tím lilac',l:'#d4c5f5',m:'#afa0dc',d:'#7b6caa'},
  {id:'butter',label:'Vàng bơ',l:'#ffe8a1',m:'#e9c76d',d:'#a18a50'},
  {id:'coral',label:'Cam san hô',l:'#ffb89c',m:'#e9977d',d:'#a76d59'},
  {id:'pearl',label:'Trắng ngọc',l:'#fffdf4',m:'#e3e4da',d:'#a1afa5'},
  {id:'gold',label:'Vàng kim',l:'#fff0ae',m:'#e0b951',d:'#a68739',finish:'metallic'},
]);
export const LAUNDRY_MACHINE_DECORATIONS=Object.freeze([
  {id:'plain',label:'Nguyên bản'},
  {id:'flowers',label:'Vườn hoa'},
  {id:'y2k',label:'Y2K Pop'},
  {id:'waves',label:'Lượn sóng'},
  {id:'confetti',label:'Confetti'},
  {id:'checks',label:'Caro retro'},
]);
export const LAUNDRY_MACHINE_APPEARANCE_DEFAULT=Object.freeze({colour:'mint',decoration:'plain'});
export function normalizeLaundryMachineAppearance(value){
  return {
    colour:LAUNDRY_MACHINE_COLOURS.some(item=>item.id===value?.colour)?value.colour:'mint',
    decoration:LAUNDRY_MACHINE_DECORATIONS.some(item=>item.id===value?.decoration)?value.decoration:'plain',
  };
}
export function laundryMachineColour(value){
  return LAUNDRY_MACHINE_COLOURS.find(item=>item.id===value)||LAUNDRY_MACHINE_COLOURS[0];
}
const number=value=>(+value.toFixed(2)).toString();
const star=(x,y,r,colour)=>`<path d="${Array.from({length:8},(_,i)=>{const a=-Math.PI/2+i*Math.PI/4,k=i%2?r*.23:r;return(i?'L':'M')+number(x+Math.cos(a)*k)+' '+number(y+Math.sin(a)*k);}).join('')}Z" fill="${colour}" stroke="#51445a" stroke-width=".65" stroke-linejoin="round"/>`;
const flower=(x,y,r)=>{
  let petals='';
  for(let i=0;i<8;i++)petals+=`<ellipse cx="${x}" cy="${number(y-r*.57)}" rx="${number(r*.29)}" ry="${number(r*.51)}" transform="rotate(${i*45} ${x} ${y})" fill="#fff9e9" stroke="#8e8c6c" stroke-width=".55"/>`;
  return petals+`<circle cx="${x}" cy="${y}" r="${number(r*.28)}" fill="#f5bb43" stroke="#9e7938" stroke-width=".7"/>`;
};

/** Safe SVG fragments in a 100 × 100 square, reused for thumbnails and physical face printing. */
export function laundryMachineDecorationSvg(value,metallic=false){
  const id=LAUNDRY_MACHINE_DECORATIONS.some(item=>item.id===value)?value:'plain';
  let s='';
  if(id==='flowers'){
    s='<path d="M9 98C38 79 3 61 38 39S82 31 92 2M55 99C87 73 57 61 80 40" fill="none" stroke="#608b69" stroke-width="1.4"/>';
    for(const [x,y,a] of [[17,71,-30],[35,45,20],[75,25,-35],[70,78,40],[86,47,-15]])s+=`<ellipse cx="${x}" cy="${y}" rx="4" ry="8" transform="rotate(${a} ${x} ${y})" fill="#b5cb80" stroke="#628c67" stroke-width=".6"/>`;
    for(const p of [[22,25,13],[72,60,16],[23,87,10],[86,13,8]])s+=flower(...p);
  }else if(id==='y2k'){
    s='<ellipse cx="50" cy="48" rx="34" ry="12" transform="rotate(-28 50 48)" fill="none" stroke="#f5f0ff" stroke-width="4"/><ellipse cx="50" cy="48" rx="34" ry="12" transform="rotate(-28 50 48)" fill="none" stroke="#a2c9e8" stroke-width="1.1"/><circle cx="76" cy="28" r="5" fill="#d6ddf0" stroke="#647998" stroke-width=".8"/><circle cx="74.5" cy="26.5" r="1.6" fill="#fff9ed"/>';
    s+=star(29,27,17,'#d9c5f6')+star(66,63,22,'#fff8ec')+star(14,72,9,'#b9e9ec')+star(88,84,8,'#f0accc');
    s+='<path d="M47 90C20 75 34 61 46 72C58 56 75 72 47 90Z" fill="#ed98be" stroke="#805c82" stroke-width=".9"/>';
  }else if(id==='waves'){
    for(const [centre,colour] of [[5,'#fff8e8'],[28,'#edb2bb'],[51,'#d2c0ee'],[74,'#ffe5a1'],[97,'#fff8e8']]){
      const points=Array.from({length:31},(_,i)=>{const y=i/30*100;return[centre+8*Math.sin(y/18),y];});
      const path=points.map(([x,y],i)=>(i?'L':'M')+number(x-4.2)+' '+number(y)).join('')+points.slice().reverse().map(([x,y])=>'L'+number(x+4.2)+' '+number(y)).join('')+'Z';
      s+=`<path d="${path}" fill="${colour}" opacity=".82"/>`;
    }
  }else if(id==='confetti'){
    const colours=['#fff6df','#f3a9bd','#b9dff0','#f6d56d'];
    for(let row=0;row<5;row++)for(let col=0;col<4;col++){
      const i=row*4+col,x=9+col*25+(row%2)*6,y=8+row*21,c=colours[i%4];
      if(i%3===0)s+=`<circle cx="${x}" cy="${y}" r="3.5" fill="${c}"/>`;
      else if(i%3===1)s+=`<rect x="${x-1.5}" y="${y-5}" width="3" height="10" rx="1.5" transform="rotate(${i%2?35:-30} ${x} ${y})" fill="${c}"/>`;
      else s+=`<path d="M${x-4} ${y+4}L${x} ${y-4}L${x+4} ${y+4}Z" fill="${c}"/>`;
    }
  }else if(id==='checks'){
    for(let row=0;row<6;row++)for(let col=0;col<5;col++)if((row+col)%2===0)s+=`<rect x="${col*20}" y="${number(row*100/6)}" width="20" height="${number(100/6+.02)}" fill="#fff8ed" opacity=".55"/>`;
  }
  if(metallic){
    const glint=(x,y,r)=>star(x,y,r,'#fffdf2').replace('stroke="#51445a" stroke-width=".65"','stroke="#fff4c5" stroke-width=".3"');
    s+='<g data-metal-glints="true" opacity=".96">'+glint(16,13,4.4)+glint(83,43,3.7)+glint(29,75,3.1)+glint(67,91,3.5)+'<circle cx="42" cy="18" r=".8" fill="#fffbed"/><circle cx="90" cy="72" r=".7" fill="#fffbed"/></g>';
  }
  return s;
}

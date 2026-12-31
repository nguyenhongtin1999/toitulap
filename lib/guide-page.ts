// Cẩm nang · Trang đọc một bài: chia dòng và chọn cỡ chữ cho tên bài, tách ví dụ mẫu thành bảng hay danh sách, vẽ nhánh cho phần “Nhớ lại cả bài”.
import {GUIDE_PAGES,type GuidePageNotes} from '../content/guide-pages.ts';
import type {Guide} from '../content/guides.ts';

/** Phần trình bày riêng của một bài. Người quản trị đổi tên hay soạn lại bài thì phần nào không còn khớp sẽ tự tắt, bài vẫn đọc đủ. */
export function guidePage(guide:Pick<Guide,'sourceId'|'title'|'steps'>&{cmsDocument?:unknown}){
 const own:GuidePageNotes|undefined=GUIDE_PAGES[guide.sourceId];
 return {
  lines:own?.title.join(' ')===guide.title?own.title:null,
  art:own?`/explore-finds/${own.art}.webp`:null,
  recall:own&&!guide.cmsDocument&&own.keys.length===guide.steps.length?{name:own.name,keys:own.keys}:null,
  example:own?.example,
 };
}

/** Bề ngang một dòng chữ Dela Gothic One tính theo cỡ chữ, đã gồm khoảng cách chữ của tên bài. Đo từ phông trong app; dấu thanh không làm chữ rộng thêm. */
const GLYPHS:Readonly<Record<string,number>>={' ':.25,',':.28,':':.28,'?':.77,i:.35,l:.32,m:1.1,r:.58,t:.52,ư:.83,I:.67,L:.81,M:1.1,1:.59};
export const titleWidth=(line:string)=>[...line.normalize('NFD').replace(/[\u0300-\u0309\u0323]/g,'').normalize('NFC')].reduce((sum,ch)=>sum-.04+(GLYPHS[ch]??(/\d/.test(ch)?.92:ch===ch.toLowerCase()?.75:.97)),0);

export type ExampleBlock={type:'message'|'steps'|'points'|'tags'|'table'|'code'|'pairs'|'head'|'text';rows:string[][]};
/** Đọc cấu trúc sẵn có trong ví dụ mẫu để bày cho dễ nhìn. Chỉ bỏ dấu đầu dòng, chữ giữ nguyên; nút Sao chép vẫn chép bản gốc. */
export function exampleBlocks(text:string,kind?:GuidePageNotes['example']):ExampleBlock[]{
 if(kind==='message')return [{type:'message',rows:[[text]]}];
 const blocks:ExampleBlock[]=[];let apart=true;
 const add=(type:ExampleBlock['type'],row:string[])=>{const last=blocks[blocks.length-1];if(!apart&&last?.type===type)last.rows.push(row);else blocks.push({type,rows:[row]});apart=false;};
 for(const raw of text.split('\n')){
  const line=raw.trim();let found:RegExpExecArray|null;
  if(!line)apart=true;
  else if((found=/^\d+\. (.+)$/.exec(line)))add('steps',[found[1]]);
  else if((found=/^[•-] (.+)$/.exec(line)))add('points',[found[1]]);
  else if((found=/^([VMÝL]) – (.+)$/.exec(line)))add('tags',[found[1],found[2]]);
  else if(line.split(' — ').length===3)add('table',line.split(' — '));
  else if(kind==='list')add('points',[line]);
  else if(line.startsWith('LD '))add('code',[line]);
  else if((found=/^([^:“”.]{1,42}): (.+)$/.exec(line)))add('pairs',[found[1],found[2]]);
  else if(line.endsWith(':'))add('head',[line.slice(0,-1)]);
  else add('text',[line]);
 }
 return blocks;
}

/** Khung vẽ nhánh: bề ngang từ gốc tới từ khoá, chiều cao mỗi nhánh, và chỗ đặt nét gạch dưới. Cùng số đo với .gd-branches trong app/guide-page.css. */
export const BRANCH={width:62,row:51,line:46} as const;
/** Nhánh của sơ đồ: ở gốc thì to, ra tới từ khoá thì nhỏ dần cho vừa nét gạch dưới chữ. */
export function branchPaths(count:number):string[]{
 const {width,row,line}=BRANCH,middle=count*row/2,steps=14,point=([x,y]:number[])=>`${Math.round(x*10)/10} ${Math.round(y*10)/10}`;
 // Cong qua trung điểm của từng cặp điểm, nên mép nhánh mượt mà không cần nhiều điểm.
 const curve=(points:number[][])=>points.slice(1,-1).map((p,n)=>`Q${point(p)} ${point(n===points.length-3?points[n+2]:[(p[0]+points[n+2][0])/2,(p[1]+points[n+2][1])/2])}`).join('');
 return Array.from({length:count},(_,index)=>{
  const from=middle+(index-(count-1)/2)*12,to=index*row+line,xs=[0,width*.72,width*.3,width],ys=[from,from,to,to],up:number[][]=[],down:number[][]=[];
  for(let step=0;step<=steps;step++){
   const u=step/steps,v=1-u,at=(p:number[])=>v*v*v*p[0]+3*v*v*u*p[1]+3*v*u*u*p[2]+u*u*u*p[3],slope=(p:number[])=>3*v*v*(p[1]-p[0])+6*v*u*(p[2]-p[1])+3*u*u*(p[3]-p[2]);
   const dx=slope(xs),dy=slope(ys),length=Math.hypot(dx,dy)||1,half=(15-11*u**.8)/2;
   up.push([at(xs)+dy/length*half,at(ys)-dx/length*half]);down.unshift([at(xs)-dy/length*half,at(ys)+dx/length*half]);
  }
  return `M${point(up[0])}${curve(up)}L${point(down[0])}${curve(down)}Z`;
 });
}

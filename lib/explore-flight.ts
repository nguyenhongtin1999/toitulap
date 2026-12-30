// Trang 2 của Màn hình chính · Một chuyển động duy nhất cho lúc mở, thu và đổi thẻ (components/home-explore.tsx gọi, CSS ở app/explore-widget.css).
// Mỗi thẻ Đọc, Xem, Nghe, Chơi là một tấm màu. Khi trang đổi cách bày, tấm đó giãn hoặc co từ đúng chỗ đang đứng tới chỗ mới;
// hình, nút tròn và tên bám theo tấm; Góc cộng đồng, chủ đề và cả cú cuộn trang trượt cùng một nhịp. Tới nơi thì thẻ thật hiện ra đúng chỗ đó.
// Mọi thứ chạy trên một đồng hồ nên không có gì lệch nhau. Bấm giữa chừng thì đi tiếp từ chỗ đang đứng, giữ nguyên đà.

/** Lò xo dừng êm, không nảy. */
export type Spring={x:number;v:number;to:number};
export const spring=(x:number,to=x):Spring=>({x,v:0,to});
/** Nghiệm đúng của lò xo tắt dần tới hạn, nên máy chạy 30 hay 120 hình một giây cũng ra cùng một đường đi. `pace` càng lớn càng nhanh. */
export function stepSpring(s:Spring,pace:number,seconds:number){
 const off=s.x-s.to,pull=s.v+pace*off,fade=Math.exp(-pace*seconds);
 s.x=s.to+(off+pull*seconds)*fade;s.v=(s.v-pace*pull*seconds)*fade;
}
/** Thẻ vừa chạm đi trước, các thẻ khác nhường chỗ sau một nhịp, nên không lúc nào trang bị hổng. Lúc thu thì ngược lại. */
const PACE={open:12.5,close:14,aside:14.5,home:17} as const,WAIT={aside:.1,under:.15,home:.05} as const,KINDS=['read','watch','listen','play'] as const;
type Kind=typeof KINDS[number];
/** Ba cách bày của một thẻ: ô lớn lúc chưa chạm, thẻ đang mở, thẻ nhỏ bên dưới. */
type Look='door'|'card'|'mini';
type Box={x:number;y:number;w:number;h:number};
type Edges={l:Spring;t:Spring;r:Spring;b:Spring;round:Spring};
/** Một mẩu bên trong tấm: chỗ đứng thật của nó so với góc trên bên trái của tấm. */
type Bit={el:HTMLElement;box:Box;/** Độ rõ sẵn có trong CSS, như dòng chữ phụ hơi mờ. */ink:number};
type Face={el:HTMLElement;w:number;h:number;/** 1 là đang hiện hẳn. */on:Spring;art?:Bit;name?:Bit;sub?:Bit;button?:Bit;cross?:SVGElement|null;arrow?:SVGElement|null};
type Plate={kind:Kind;el:HTMLElement;pace:number;/** Còn đứng yên chừng này giây rồi mới đi. */wait:number;edges:Edges;faces:Map<Look,Face>;/** Góc của phần tử so với lưới. */at:{x:number;y:number;w:number;h:number}};
type Slider={el:HTMLElement;by:Spring};
type Scene={grid:HTMLElement;layer:HTMLElement;plates:Map<Kind,Plate>;sliders:Map<HTMLElement,Slider>;pace:number;frame:number;last:number;spent:number};

const still=()=>document.documentElement.dataset.reduceMotion==='true'||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ROUND={door:30,card:30,mini:22} as const,PARTS={
 door:{art:'img',name:'.ex-door-copy>strong',sub:'.ex-door-copy>:not(strong)',button:'.ex-door-arrow'},
 card:{art:'.xw-art,.xw-wait>img',button:'.xw-x'},
 mini:{art:'img',name:'strong'},
} satisfies Record<Look,Partial<Record<'art'|'name'|'sub'|'button',string>>>;

/** Thẻ này đang bày kiểu nào trên trang. */
function shown(grid:HTMLElement,kind:Kind):[Look,HTMLElement]|null{
 for(const child of grid.children as unknown as HTMLElement[]){
  if(child.classList.contains('xw')&&child.dataset.room===kind)return ['card',child];
  const mini=child.classList.contains('xw-minis')&&child.querySelector<HTMLElement>('.ex-door-'+kind);if(mini)return ['mini',mini];
 }
 const door=grid.querySelector<HTMLElement>(':scope>.ex-door-'+kind);return door&&!grid.dataset.opened?['door',door]:null;
}
/** Cỡ chữ lớn phóng cả trang: đổi số đo trên màn hình về số đo dùng trong CSS. */
const unit=(grid:HTMLElement)=>{const width=grid.getBoundingClientRect().width;return width?grid.offsetWidth/width:1;};
const boxOf=(el:HTMLElement,k:number,x=0,y=0):Box=>{const r=el.getBoundingClientRect();return {x:r.left*k-x,y:r.top*k-y,w:r.width*k,h:r.height*k};};
/** Mọi thứ khác trong trang, đứng ngoài bốn thẻ. */
const others=(grid:HTMLElement)=>[...grid.querySelectorAll<HTMLElement>(':scope>.ex-door-story'),...[...grid.parentElement!.children].filter((el):el is HTMLElement=>el!==grid&&!!(el as HTMLElement).offsetHeight&&!el.matches('.ios-sheet,[role="dialog"]'))];

/** Bản chụp của một thẻ. Khung YouTube và Spotify không sao được nên chỗ đó hiện hình chờ. */
function copy(look:Look,el:HTMLElement,k:number,on:number):Face{
 const parts:Partial<Record<'art'|'name'|'sub'|'button',string>>=PARTS[look],from=el.getBoundingClientRect(),twin=el.cloneNode(true) as HTMLElement,face:Face={el:twin,w:el.offsetWidth,h:el.offsetHeight,on:spring(on)};
 for(const frame of twin.querySelectorAll('iframe'))frame.remove();
 for(const img of twin.querySelectorAll('img')){img.removeAttribute('loading');img.decoding='sync';}
 for(const key of ['art','name','sub','button'] as const){
  const real=parts[key]&&el.querySelector<HTMLElement>(parts[key]),mine=parts[key]&&twin.querySelector<HTMLElement>(parts[key]);if(!real||!mine)continue;
  // Ô đang bị nhấn thì nhỏ hơn cỡ thật một chút: đo theo cỡ thật.
  const press=from.width*k/el.offsetWidth||1,r=real.getBoundingClientRect();face[key]={el:mine,ink:parseFloat(getComputedStyle(real).opacity)||1,box:{x:(r.left-from.left)*k/press,y:(r.top-from.top)*k/press,w:r.width*k/press,h:r.height*k/press}};
 }
 twin.classList.add('xw-face');twin.removeAttribute('tabindex');Object.assign(twin.style,{width:face.w+'px',height:face.h+'px'});return face;
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n)),ease=(n:number)=>{const c=clamp(n);return c*c*(3-2*c);};
const move=(el:HTMLElement,x:number,y:number,scale=1)=>{el.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`+(scale===1?'':` scale(${scale.toFixed(4)})`);};
/** Trộn chỗ đứng của cùng một mẩu trong các cách bày, theo cách nào đang hiện nhiều hơn. */
function blend(faces:Iterable<Face>,key:'art'|'name'|'button',read:(bit:Bit,face:Face)=>readonly number[]){
 let sum=0;const out=[0,0,0];for(const face of faces){const bit=face[key];if(!bit)continue;const share=Math.max(1e-4,clamp(face.on.x));sum+=share;read(bit,face).forEach((n,i)=>{out[i]+=n*share;});}
 return sum?out.map(n=>n/sum):null;
}
/** Vẽ một tấm ở đúng lúc này. */
function paint({el,edges:{l,t,r,b,round},faces,at}:Plate){
 const x=l.x-at.x,y=t.x-at.y,w=Math.max(1,r.x-l.x),h=Math.max(1,b.x-t.x);
 el.style.clipPath=`inset(${y.toFixed(2)}px ${(at.w-x-w).toFixed(2)}px ${(at.h-y-h).toFixed(2)}px ${x.toFixed(2)}px round ${round.x.toFixed(1)}px)`;
 const all=[...faces.values()],card=faces.get('card'),door=faces.get('door'),mini=faces.get('mini');
 const art=blend(all,'art',(bit,face)=>[(bit.box.x+bit.box.w/2)/face.w,(bit.box.y+bit.box.h/2)/face.h,bit.box.h]);
 const name=blend(all,'name',(bit,face)=>[bit.box.x,face.h-bit.box.y-bit.box.h/2,bit.box.h]);
 const button=blend(all,'button',(bit,face)=>[face.w-bit.box.x-bit.box.w/2,face.h-bit.box.y-bit.box.h/2,bit.box.w]);
 const put=(bit:Bit|undefined,cx:number,cy:number,size:number)=>bit&&move(bit.el,cx-bit.box.x-bit.box.w/2,cy-bit.box.y-bit.box.h/2,size);
 for(const face of [door,mini]){
  if(!face)continue;const on=clamp(face.on.x);move(face.el,x,y);
  if(art&&face.art){
   // Hình của ô tan dần vào nhân vật trong thẻ, vừa nhỏ lại để không che chữ. Cùng một hình (Chơi, thẻ nhỏ) thì đi thẳng tới nơi.
   const melts=!!card&&!face.art.el.dataset.same&&!(mini&&mini.on.to>0);put(face.art,art[0]*w,art[1]*h,(melts?Math.min(art[2],face.art.box.h)*(.62+.38*on):art[2])/face.art.box.h);
   face.art.el.style.opacity=String(face.art.el.dataset.same?1:face===door?melts?ease((on-.3)/.4):clamp((on-.08)/.4):ease((on-.25)/.55));}
  if(name&&face.name){const size=name[2]/face.name.box.h;move(face.name.el,name[0]-face.name.box.x,h-name[1]-face.name.box.h/2-face.name.box.y,size);face.name.el.style.opacity=String(ease((on-.42)/.42));}
  if(face.sub){move(face.sub.el,0,h-face.h);face.sub.el.style.opacity=String(ease((on-.5)/.45)*face.sub.ink);}
  if(button&&face.button){put(face.button,w-button[0],h-button[1],button[2]/face.button.box.w);const turn=clamp(1-on),mix=card?ease((clamp(card.on.x)-.25)/.5):0;
   face.button.el.style.opacity=String(card?mini?ease(1-clamp(mini.on.x)*1.8):1:ease((on-.35)/.5));
   if(face.arrow){face.arrow.style.opacity=String(card?1-mix:1);face.arrow.style.transform=card?`rotate(${(turn*90).toFixed(1)}deg)`:'';}
   if(face.cross){face.cross.style.opacity=String(mix);face.cross.style.transform=`rotate(${((clamp(card?.on.x||0)-1)*90).toFixed(1)}deg) scale(${(face.button.box.w/button[2]).toFixed(4)})`;}}
 }
 if(card){
  // Cả thẻ lớn thu theo bề ngang của tấm, nên lề và tờ giấy luôn cân với khung.
  const size=w/card.w,top=Math.max(0,(h-card.h*size)/2);move(card.el,x,y+top,size);card.el.style.opacity=String(ease((clamp(card.on.x)-.3)/.55));
  if(art&&card.art)put(card.art,art[0]*w/size,(art[1]*h-top)/size,art[2]/card.art.box.h/size);
  if(button&&card.button&&!door)put(card.button,(w-button[0])/size,(h-button[1]-top)/size,1/size);
 }
}
const moving=(s:Spring,near:number)=>Math.abs(s.x-s.to)>near||Math.abs(s.v)>near*20;
const springsOf=(plate:Plate)=>Object.values(plate.edges) as Spring[];

/** Cuộn trang, nếu cần, để thẻ nằm trọn giữa thanh trên và thanh dưới. Đã thấy đủ thì trang đứng yên, tiêu đề vẫn ở đó. */
export function reach(card:HTMLElement){
 const page=card.closest<HTMLElement>('.home-page'),shell=card.closest('.iphone-shell');if(!page||!shell)return;
 // Safari cũ đo thẻ theo cỡ chưa phóng khi bật chữ lớn: nhân lại cho đúng cỡ trên màn hình.
 const box=card.getBoundingClientRect(),zoom=parseFloat(getComputedStyle(card.closest('.home-explore')||card).zoom||'1')||1,real=box.width?card.offsetWidth*zoom/box.width:1;
 const frame=shell.getBoundingClientRect(),top=frame.top+74,bottom=frame.bottom-150,from=box.top*real,end=box.bottom*real,by=from<top||end-from>bottom-top?from-top:end>bottom?end-bottom:0;
 if(Math.abs(by)>1)page.scrollTop=Math.max(0,page.scrollTop+by);
}
/** Mép trên và mép dưới đang thấy của thẻ. */
export type Mark={top:number;end:number}|null;
type Stretch={card:HTMLElement;bar:HTMLElement|null;above:HTMLElement[];below:HTMLElement[];top:Spring;end:Spring;frame:number;last:number};

/** Bộ chuyển động của một trang. `lift` chụp lại lúc trước khi đổi; hàm nó trả về chạy ngay sau khi trang đã bày lại. */
export function makeFlight(){
 let pull:Stretch|null=null;
 const rest=()=>{if(!pull)return;cancelAnimationFrame(pull.frame);const {card,bar,above,below}=pull;for(const el of [card,bar,...above,...below])if(el)el.style.transform='';card.style.clipPath='';card.style.removeProperty('--tail');delete card.dataset.tail;pull=null;};
 const reshape=()=>{
  const {card,bar,above,below,top:{x:top},end:{x:end}}=pull!,more=end-top,at=(y:number)=>`translate3d(0,${y.toFixed(2)}px,0)`;
  card.style.transform=at(top);if(bar)bar.style.transform=at(more);for(const el of above)el.style.transform=at(top);for(const el of below)el.style.transform=at(end);
  card.style.clipPath=more<0?`inset(0 0 ${(-more).toFixed(2)}px 0 round 30px)`:'';if(more>0){card.dataset.tail='true';card.style.setProperty('--tail',more.toFixed(2)+'px');}else delete card.dataset.tail;
 };
 const pullOn=(now:number)=>{
  if(!pull)return;const seconds=pull.last?Math.min(.034,Math.max(0,(now-pull.last)/1000)):1/120;pull.last=now;stepSpring(pull.top,PACE.close,seconds);stepSpring(pull.end,PACE.close,seconds);
  if(!pull.card.isConnected||!moving(pull.top,.35)&&!moving(pull.end,.35)){rest();return;}reshape();pull.frame=requestAnimationFrame(pullOn);
 };
 /** Gọi trước khi sang trang. */
 const mark=(card:HTMLElement):Mark=>{const box=card.getBoundingClientRect();return box.height?{top:box.top,end:box.bottom+(pull?(pull.end.x-pull.top.x)/unit(card):0)}:null;};
 /** Trang mới làm thẻ cao thấp khác đi, hoặc phải cuộn cho vừa: đáy thẻ, hàng nút và mọi thứ bên dưới trượt theo một nhịp. */
 const stretch=(card:HTMLElement,was:NonNullable<Mark>)=>{
  rest();reach(card);const box=card.getBoundingClientRect(),k=unit(card),top=(was.top-box.top)*k,end=(was.end-box.bottom)*k,grid=card.parentElement;if(scene||!grid||still()||Math.abs(top)<1&&Math.abs(end)<1)return;
  const all=[...others(grid),...grid.querySelectorAll<HTMLElement>(':scope>.xw-minis')],before=(el:HTMLElement)=>!!(el.compareDocumentPosition(card)&4);
  pull={card,bar:card.querySelector<HTMLElement>(':scope>.xw-bar'),above:all.filter(before),below:all.filter(el=>!before(el)),top:spring(top,0),end:spring(end,0),frame:0,last:0};reshape();pull.frame=requestAnimationFrame(pullOn);
 };
 let scene:Scene|null=null,pending=false;const waiting=new Set<()=>void>();
 const landed=()=>{pending=false;const all=[...waiting];waiting.clear();for(const run of all)run();};
 const clear=()=>{if(!scene)return;cancelAnimationFrame(scene.frame);for(const {el} of scene.sliders.values())el.style.transform='';scene.layer.remove();delete scene.grid.dataset.flying;scene=null;};
 const tick=(now:number)=>{
  if(!scene)return;if(!scene.grid.isConnected){clear();landed();return;}
  // Máy bận một nhịp thì chuyển động chờ, không nhảy cóc.
  const seconds=scene.last?Math.min(.034,Math.max(0,(now-scene.last)/1000)):1/120;scene.last=now;scene.spent+=seconds;let busy=false;
  for(const plate of scene.plates.values()){
   if(plate.wait>0){plate.wait-=seconds;busy=true;continue;}
   for(const s of springsOf(plate)){stepSpring(s,plate.pace,seconds);busy||=moving(s,.35);}
   for(const face of plate.faces.values()){stepSpring(face.on,plate.pace,seconds);busy||=moving(face.on,.004);}
  }
  for(const slider of scene.sliders.values()){stepSpring(slider.by,scene.pace,seconds);busy||=moving(slider.by,.35);}
  if(!busy||scene.spent>2){clear();landed();return;}
  draw();scene.frame=requestAnimationFrame(tick);
 };
 const draw=()=>{for(const plate of scene!.plates.values())paint(plate);for(const {el,by} of scene!.sliders.values())el.style.transform=`translate3d(0,${by.x.toFixed(2)}px,0)`;};
 function lift(grid:HTMLElement|null|undefined){
  rest();pending=true;const can=!!grid?.isConnected&&!still()&&typeof grid.getBoundingClientRect==='function'&&grid.offsetWidth>0&&typeof requestAnimationFrame==='function';
  if(!can){clear();return (arrange?:()=>void)=>{arrange?.();if(grid&&still())soften(grid);landed();};}
  const k=unit(grid),origin=boxOf(grid,k),before=new Map<Kind,{look:Look;box:Box;face?:Face}>(),tops=new Map(others(grid).map(el=>[el,boxOf(el,k).y]));
  if(scene&&scene.grid!==grid)clear();
  if(!scene)for(const kind of KINDS){const now=shown(grid,kind);if(now)before.set(kind,{look:now[0],box:boxOf(now[1],k),face:copy(now[0],now[1],k,1)});}
  return (arrange?:()=>void)=>{
   arrange?.();if(scene)for(const {el} of scene.sliders.values())el.style.transform='';
   const next=boxOf(grid,k),shift=origin.y-next.y,aside=origin.x-next.x,opened=KINDS.find(kind=>shown(grid,kind)?.[0]==='card');
   if(!scene){
    const layer=document.createElement('div');layer.className='xw-fly';layer.setAttribute('aria-hidden','true');layer.inert=true;
    scene={grid,layer,plates:new Map(),sliders:new Map(),pace:PACE.open,frame:0,last:0,spent:0};
    for(const [kind,{look,box,face}] of before){
     const el=document.createElement('div');el.className='xw-plate ex-door-'+kind;layer.append(el);
     const x=box.x-next.x,y=box.y-next.y;scene.plates.set(kind,{kind,el,pace:0,wait:0,faces:new Map([[look,face!]]),edges:{l:spring(x),t:spring(y),r:spring(x+box.w),b:spring(y+box.h),round:spring(ROUND[look])},at:{x:0,y:0,w:0,h:0}});
    }
   }else for(const plate of scene.plates.values()){for(const s of [plate.edges.t,plate.edges.b])s.x+=shift;for(const s of [plate.edges.l,plate.edges.r])s.x+=aside;}
   scene.pace=opened?PACE.open:PACE.close;scene.spent=0;
   for(const plate of scene.plates.values()){
    const now=shown(grid,plate.kind);if(!now)continue;const [look,el]=now,box=boxOf(el,k,next.x,next.y),{l,t,r,b,round}=plate.edges,was=plate.faces.get(look),leaving=plate.faces.get('card')?.on.to===1;
    l.to=box.x;t.to=box.y;r.to=box.x+box.w;b.to=box.y+box.h;round.to=ROUND[look];
    // Thẻ lớn có thể đang ở bài khác, trang khác: chụp lại, giữ nguyên độ hiện.
    // Đổi thẳng thẻ này sang thẻ kia: thẻ cũ đứng yên cho thẻ mới phủ lên, rồi mới luồn xuống dưới thành thẻ nhỏ.
    const under=!!opened&&look==='mini'&&plate.faces.get('card')?.on.to===1,own=look==='card'||!opened&&plate.faces.has('card');
    plate.pace=own?opened?PACE.open:PACE.close:opened?PACE.aside:PACE.home;plate.wait=under?WAIT.under:opened&&look==='mini'&&plate.faces.has('door')&&!was?WAIT.aside:own&&!opened&&!was?WAIT.home:0;
    if(!was||look==='card'){const face=copy(look,el,k,0);if(was)face.on=was.on;plate.faces.set(look,face);}
    for(const [name,face] of plate.faces)face.on.to=name===look?1:0;
    const door=plate.faces.get('door'),card=plate.faces.get('card'),mini=plate.faces.get('mini');
    plate.el.replaceChildren(...[card,door,mini].flatMap(face=>face?[face.el]:[]));
    if(door&&card){
     // Mũi tên của ô lớn và nút đóng của thẻ mở là cùng một nút tròn ở cùng một góc.
     if(card.button)card.button.el.style.visibility='hidden';const holder=door.button?.el;
     if(holder&&!door.cross){door.arrow=holder.querySelector('svg');door.cross=(card.button?.el.querySelector('svg')?.cloneNode(true) as SVGElement|undefined)||null;if(door.cross)holder.append(door.cross);}
     // Cùng một nhân vật thì chỉ để một hình đi, khỏi mờ rồi rõ.
     if(card.art&&door.art&&srcOf(card.art)===srcOf(door.art)){card.art.el.style.visibility='hidden';door.art.el.dataset.same='true';}
    }
    const xs=[l.x,l.to,r.x,r.to],ys=[t.x,t.to,b.x,b.to],pad=70,x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;plate.at={x,y,w:Math.max(...xs)+pad-x,h:Math.max(...ys)+pad-y};
    Object.assign(plate.el.style,{left:x+'px',top:y+'px',width:plate.at.w+'px',height:plate.at.h+'px',zIndex:look==='card'?'3':leaving||plate.faces.has('card')?'2':'1'});
   }
   for(const el of others(grid)){
    const was=tops.get(el);if(was===undefined)continue;const by=was-boxOf(el,k).y,old=scene.sliders.get(el);
    if(old)old.by.x=by;else if(Math.abs(by)>.5)scene.sliders.set(el,{el,by:spring(by,0)});
   }
   grid.append(scene.layer);grid.dataset.flying='true';draw();cancelAnimationFrame(scene.frame);scene.last=0;scene.frame=requestAnimationFrame(tick);
  };
 }
 return {lift,mark,stretch,/** Chạy khi thẻ đã đứng yên, hoặc chạy ngay nếu không có gì đang chuyển động. */after(run:()=>void){if(!pending&&!scene){run();return ()=>{};}waiting.add(run);return ()=>{waiting.delete(run);};},stop(){rest();clear();landed();},get flying(){return !!scene;}};
}
export type Flight=ReturnType<typeof makeFlight>;
const srcOf=(bit:Bit)=>(bit.el as HTMLImageElement).getAttribute('src');
/** Máy bật giảm chuyển động: không giãn, chỉ hiện dần. */
function soften(grid:HTMLElement){for(const el of grid.querySelectorAll<HTMLElement>(':scope>:is(.xw,.xw-minis,.ex-door:not(.ex-door-story))'))el.animate?.([{opacity:.35},{opacity:1}],{duration:180,easing:'ease-out'});}

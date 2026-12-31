// Trang 2 của Màn hình chính · Một chuyển động duy nhất cho lúc mở, thu và đổi thẻ (components/home-explore.tsx gọi, CSS ở app/explore-widget.css).
// Mỗi thẻ Đọc, Xem, Nghe, Chơi, mỗi nút chủ đề và nút Đã lưu là một tấm màu. Khi trang đổi cách bày, tấm đó giãn hoặc co từ đúng chỗ đang đứng tới chỗ mới;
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
/** Tên của một thẻ: bốn ô, `saved`, hoặc `topic:` kèm tên chủ đề (HomeRoom trong lib/explore-widget.ts). */
type Key=string;
/** Các cách bày của một thẻ: ô lớn lúc chưa chạm, thẻ đang mở, thẻ nhỏ bên dưới. `chip` là nút chủ đề, `dot` là nút Đã lưu ở góc trang. */
type Look='door'|'card'|'mini'|'chip'|'dot';
type Box={x:number;y:number;w:number;h:number};
type Edges={l:Spring;t:Spring;r:Spring;b:Spring;round:Spring};
/** Một mẩu bên trong tấm: chỗ đứng thật của nó so với góc trên bên trái của tấm. */
type Bit={el:HTMLElement;box:Box;/** Độ rõ sẵn có trong CSS, như dòng chữ phụ hơi mờ. */ink:number};
type Part='art'|'name'|'sub'|'button';
type Face={el:HTMLElement;w:number;h:number;/** 1 là đang hiện hẳn. */on:Spring;art?:Bit;name?:Bit;sub?:Bit;button?:Bit;cross?:SVGElement|null;arrow?:SVGElement|null};
type Plate={key:Key;el:HTMLElement;pace:number;/** Còn đứng yên chừng này giây rồi mới đi. */wait:number;edges:Edges;faces:Map<Look,Face>;/** Góc của phần tử so với trang. */at:{x:number;y:number;w:number;h:number};/** Tấm giãn ra từ một nút: lớp màu của thẻ phủ dần lên màu của nút, và nhân vật bay từ nút vào giữa thẻ. */skin?:HTMLElement;hero?:HTMLElement|null};
type Slider={el:HTMLElement;x:Spring;y:Spring;/** Quãng ngang phải đi khi nút chủ đề sang hàng khác: đi giữa đường thì mờ bớt, để các nút lướt qua nhau không rối chữ. */far:number};
type Scene={root:HTMLElement;layer:HTMLElement;plates:Map<Key,Plate>;sliders:Map<HTMLElement,Slider>;held:Set<HTMLElement>;pace:number;frame:number;last:number;spent:number};

const still=()=>document.documentElement.dataset.reduceMotion==='true'||!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ROUND={door:30,card:30,mini:22,chip:22,dot:22} as const,PARTS:Record<Look,Partial<Record<Part,string>>>={
 door:{art:'img',name:'.ex-door-copy>strong',sub:'.ex-door-copy>:not(strong)',button:'.ex-door-arrow'},
 card:{art:'.xw-art,.xw-wait>img',button:'.xw-x'},
 mini:{art:'img',name:'strong'},
 chip:{art:'img',name:'span'},
 dot:{name:'svg'},
};
const isDoor=(key:Key|null|undefined):key is Kind=>(KINDS as readonly string[]).includes(key||'');
const gridOf=(root:HTMLElement)=>root.querySelector<HTMLElement>(':scope>.ex-doors'),topicsOf=(root:HTMLElement)=>root.querySelector<HTMLElement>(':scope>.ex-topic-chips');
/** Thẻ đang mở. */
const cardOf=(root:HTMLElement)=>root.querySelector<HTMLElement>(':scope>:is(.ex-doors,.ex-topic-chips)>.xw');

/** Thẻ này đang bày kiểu nào trên trang. */
function shown(root:HTMLElement,key:Key):[Look,HTMLElement]|null{
 const card=cardOf(root);if(card?.dataset.card===key)return ['card',card];
 if(key==='saved'){const dot=root.querySelector<HTMLElement>('[data-saves]');return dot?['dot',dot]:null;}
 if(key.startsWith('topic:')){for(const chip of root.querySelectorAll<HTMLElement>('.ex-topic-chips>div>button'))if('topic:'+chip.dataset.topic===key)return ['chip',chip];return null;}
 const grid=gridOf(root),mini=grid?.querySelector<HTMLElement>(':scope>.xw-minis>.ex-door-'+key);if(mini)return ['mini',mini];
 const door=grid?.querySelector<HTMLElement>(':scope>.ex-door-'+key);return door&&!grid!.dataset.opened?['door',door]:null;
}
/** Cỡ chữ lớn phóng cả trang: đổi số đo trên màn hình về số đo dùng trong CSS. */
const unit=(inner:HTMLElement)=>{const width=inner.getBoundingClientRect().width;return width?inner.offsetWidth/width:1;};
const boxOf=(el:HTMLElement,k:number,x=0,y=0):Box=>{const r=el.getBoundingClientRect();return {x:r.left*k-x,y:r.top*k-y,w:r.width*k,h:r.height*k};};
const childrenOf=(el:Element|null)=>[...(el?.children||[])] as HTMLElement[];
/** Mọi thứ khác trong trang, đứng ngoài các tấm đang bay. Khung nào có tấm bay ra hay bay vào thì từng món bên trong đi riêng, còn lại thì cả khung đi cùng nhau. */
function others(root:HTMLElement,keys:ReadonlySet<Key>){
 const grid=gridOf(root),topics=topicsOf(root),gone=new Set([...keys].map(key=>shown(root,key)?.[1]));
 return childrenOf(root).flatMap(el=>el===grid&&[...keys].some(key=>isDoor(key)||key==='saved')?childrenOf(el):el===topics&&[...keys].some(key=>key.startsWith('topic:'))?childrenOf(el).flatMap(each=>each.matches('div')?childrenOf(each):[each]):[el])
  .filter(el=>!!el.offsetHeight&&!gone.has(el)&&!el.matches('.xw-fly,.xw-minis,.xw,.ios-sheet,[role="dialog"]'));
}

/** Bản chụp của một thẻ. Khung YouTube và Spotify không sao được nên chỗ đó hiện hình chờ. */
function copy(look:Look,el:HTMLElement,k:number,on:number):Face{
 const parts=PARTS[look],from=el.getBoundingClientRect(),twin=el.cloneNode(true) as HTMLElement,face:Face={el:twin,w:el.offsetWidth,h:el.offsetHeight,on:spring(on)};
 for(const frame of twin.querySelectorAll('iframe'))frame.remove();
 for(const img of twin.querySelectorAll('img')){img.removeAttribute('loading');img.decoding='sync';}
 for(const key of ['art','name','sub','button'] as const){
  const real=parts[key]&&el.querySelector<HTMLElement>(parts[key]),mine=parts[key]&&twin.querySelector<HTMLElement>(parts[key]);if(!real||!mine)continue;
  // Ô đang bị nhấn thì nhỏ hơn cỡ thật một chút: đo theo cỡ thật.
  const press=from.width*k/el.offsetWidth||1,r=real.getBoundingClientRect();face[key]={el:mine,ink:parseFloat(getComputedStyle(real).opacity)||1,box:{x:(r.left-from.left)*k/press,y:(r.top-from.top)*k/press,w:r.width*k/press,h:r.height*k/press}};
 }
 twin.classList.add('xw-face');twin.removeAttribute('tabindex');twin.removeAttribute('data-held');Object.assign(twin.style,{width:face.w+'px',height:face.h+'px'});return face;
}
const clamp=(n:number)=>Math.max(0,Math.min(1,n)),ease=(n:number)=>{const c=clamp(n);return c*c*(3-2*c);};
const move=(el:HTMLElement,x:number,y:number,scale=1)=>{el.style.transform=`translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0)`+(scale===1?'':` scale(${scale.toFixed(4)})`);};
/** Trộn chỗ đứng của cùng một mẩu trong các cách bày, theo cách nào đang hiện nhiều hơn. */
function blend(faces:Iterable<Face>,key:'art'|'name'|'button',read:(bit:Bit,face:Face)=>readonly number[]){
 let sum=0;const out=[0,0,0];for(const face of faces){const bit=face[key];if(!bit)continue;const share=Math.max(1e-4,clamp(face.on.x));sum+=share;read(bit,face).forEach((n,i)=>{out[i]+=n*share;});}
 return sum?out.map(n=>n/sum):null;
}
/** Vẽ một tấm giãn ra từ một nút, hoặc thu về nút đó. */
function paintPill({faces,skin,hero}:Plate,x:number,y:number,w:number,h:number){
 const card=faces.get('card'),pill=faces.get('chip')||faces.get('dot'),on=clamp(card?.on.x||0);
 if(skin)skin.style.opacity=String(ease(on/.22));
 // Chữ của nút đứng yên ở góc trên bên trái, tan đi trước khi tên thẻ hiện ra ở đúng chỗ đó.
 if(pill){move(pill.el,x+(w-pill.w)/2*(pill.name&&!pill.art?1:0),y+(h-pill.h)/2*(1-ease(on/.5)));pill.el.style.opacity=String(ease(1-on/.34));}
 if(!card)return;
 const size=w/card.w,top=Math.max(0,(h-card.h*size)/2*(1-on));move(card.el,x,y+top,size);card.el.style.opacity=String(ease((on-.22)/.5));
 const from=pill?.art,to=card.art;if(!hero||!from||!to)return;
 // Nhân vật bay một mạch từ nút vào giữa thẻ, vẽ ở cỡ lớn rồi thu nhỏ nên lúc nào cũng nét.
 const go=ease(on),cx=(from.box.x+from.box.w/2)*(1-go)+(to.box.x+to.box.w/2)*size*go,cy=(from.box.y+from.box.h/2+(h-pill!.h)/2*(1-go))*(1-go)+(top+(to.box.y+to.box.h/2)*size)*go,tall=from.box.h*(1-go)+to.box.h*size*go;
 move(hero,x+cx-to.box.w/2,y+cy-to.box.h/2,tall/to.box.h);
}
/** Vẽ một tấm ở đúng lúc này. */
function paint(plate:Plate){
 const {el,edges:{l,t,r,b,round},faces,at}=plate,x=l.x-at.x,y=t.x-at.y,w=Math.max(1,r.x-l.x),h=Math.max(1,b.x-t.x);
 el.style.clipPath=`inset(${y.toFixed(2)}px ${(at.w-x-w).toFixed(2)}px ${(at.h-y-h).toFixed(2)}px ${x.toFixed(2)}px round ${round.x.toFixed(1)}px)`;if(plate.skin){paintPill(plate,x,y,w,h);return;}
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

/** Cuộn trang, nếu cần, để thẻ (hay nút vừa đóng) nằm trọn giữa thanh trên và thanh dưới. Đã thấy đủ thì trang đứng yên, tiêu đề vẫn ở đó. */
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
  rest();reach(card);const box=card.getBoundingClientRect(),k=unit(card),top=(was.top-box.top)*k,end=(was.end-box.bottom)*k,frame=card.parentElement,root=frame?.parentElement;if(scene||!frame||!root||still()||Math.abs(top)<1&&Math.abs(end)<1)return;
  const all=[...childrenOf(root).filter(el=>el!==frame),...childrenOf(frame).filter(el=>el!==card)].filter(el=>!!el.offsetHeight&&!el.matches('.ios-sheet,[role="dialog"]')),before=(el:HTMLElement)=>!!(el.compareDocumentPosition(card)&4);
  pull={card,bar:card.querySelector<HTMLElement>(':scope>.xw-bar'),above:all.filter(before),below:all.filter(el=>!before(el)),top:spring(top,0),end:spring(end,0),frame:0,last:0};reshape();pull.frame=requestAnimationFrame(pullOn);
 };
 let scene:Scene|null=null,pending=false;const waiting=new Set<()=>void>();
 const landed=()=>{pending=false;const all=[...waiting];waiting.clear();for(const run of all)run();};
 /** Phần tử thật nhường chỗ cho tấm đang bay. */
 const hold=(now:Iterable<HTMLElement>)=>{const {held}=scene!;for(const el of held)delete el.dataset.held;held.clear();for(const el of now){el.dataset.held='true';held.add(el);}};
 const settle=()=>{for(const {el,far} of scene!.sliders.values()){el.style.transform='';if(far)el.style.opacity='';}};
 const clear=()=>{if(!scene)return;cancelAnimationFrame(scene.frame);settle();hold([]);scene.layer.remove();delete scene.root.dataset.flying;scene=null;};
 const tick=(now:number)=>{
  if(!scene)return;if(!scene.root.isConnected){clear();landed();return;}
  // Máy bận một nhịp thì chuyển động chờ, không nhảy cóc.
  const seconds=scene.last?Math.min(.034,Math.max(0,(now-scene.last)/1000)):1/120;scene.last=now;scene.spent+=seconds;let busy=false;
  for(const plate of scene.plates.values()){
   if(plate.wait>0){plate.wait-=seconds;busy=true;continue;}
   for(const s of springsOf(plate)){stepSpring(s,plate.pace,seconds);busy||=moving(s,.35);}
   for(const face of plate.faces.values()){stepSpring(face.on,plate.pace,seconds);busy||=moving(face.on,.004);}
  }
  for(const slider of scene.sliders.values())for(const s of [slider.x,slider.y]){stepSpring(s,scene.pace,seconds);busy||=moving(s,.35);}
  if(!busy||scene.spent>2){clear();landed();return;}
  draw();scene.frame=requestAnimationFrame(tick);
 };
 const draw=()=>{for(const plate of scene!.plates.values())paint(plate);for(const {el,x,y,far} of scene!.sliders.values()){el.style.transform=`translate3d(${x.x?x.x.toFixed(2)+'px':0},${y.x.toFixed(2)}px,0)`;if(far)el.style.opacity=(1-.8*Math.sin(Math.PI*clamp(Math.abs(x.x)/far))).toFixed(3);}};
 /** `to` là thẻ sắp mở, null là đóng lại. */
 function lift(root:HTMLElement|null|undefined,to:Key|null=null){
  rest();pending=true;const inner=root&&gridOf(root),can=!!inner&&root.isConnected&&!still()&&typeof root.getBoundingClientRect==='function'&&inner.offsetWidth>0&&typeof requestAnimationFrame==='function';
  const from=root&&cardOf(root)?.dataset.card||null;
  if(!can){clear();return (arrange?:()=>void)=>{arrange?.();if(root&&still())soften(root,[from,to]);landed();};}
  if(scene&&scene.root!==root)clear();
  // Thẻ nào phải đổi cách bày thì thành một tấm. Bốn ô luôn đi cùng nhau.
  const keys=new Set<Key>(scene?.plates.keys());for(const key of [from,to])if(key){if(isDoor(key))for(const kind of KINDS)keys.add(kind);else keys.add(key);}
  const k=unit(inner!),origin=boxOf(root,k),before=new Map<Key,{look:Look;box:Box;face:Face}>();
  for(const key of keys){const now=!scene?.plates.has(key)&&shown(root,key);if(now)before.set(key,{look:now[0],box:boxOf(now[1],k),face:copy(now[0],now[1],k,1)});}
  const tops=new Map(others(root,keys).map(el=>[el,boxOf(el,k)])),pushed=(el:HTMLElement)=>{for(let at:HTMLElement|null=el;at&&at!==root;at=at.parentElement){const old=scene?.sliders.get(at);if(old)return old;}return null;},speeds=new Map([...tops.keys()].map(el=>[el,pushed(el)]));
  return (arrange?:()=>void)=>{
   arrange?.();if(scene)settle();
   const next=boxOf(root,k),shift=origin.y-next.y,aside=origin.x-next.x,opened=cardOf(root)?.dataset.card||null;
   if(!scene){const layer=document.createElement('div');layer.className='xw-fly';layer.setAttribute('aria-hidden','true');layer.inert=true;scene={root,layer,plates:new Map(),sliders:new Map(),held:new Set(),pace:PACE.open,frame:0,last:0,spent:0};}
   else for(const plate of scene.plates.values()){for(const s of [plate.edges.t,plate.edges.b])s.x+=shift;for(const s of [plate.edges.l,plate.edges.r])s.x+=aside;}
   for(const [key,{look,box,face}] of before){
    const el=document.createElement('div'),pill=!isDoor(key);el.className='xw-plate '+(pill?'xw-pop':'ex-door-'+key);scene.layer.append(el);
    const x=box.x-next.x,y=box.y-next.y,plate:Plate={key,el,pace:0,wait:0,faces:new Map([[look,face]]),edges:{l:spring(x),t:spring(y),r:spring(x+box.w),b:spring(y+box.h),round:spring(ROUND[look])},at:{x:0,y:0,w:0,h:0}};
    if(pill){plate.skin=document.createElement('i');plate.skin.className='xw-skin';if(look==='dot')el.dataset.dot='true';}
    scene.plates.set(key,plate);
   }
   scene.pace=opened?PACE.open:PACE.close;scene.spent=0;const held:HTMLElement[]=[];
   for(const plate of scene.plates.values()){
    const now=shown(root,plate.key);if(!now)continue;const [look,el]=now,box=boxOf(el,k,next.x,next.y),{l,t,r,b,round}=plate.edges,was=plate.faces.get(look),leaving=plate.faces.get('card')?.on.to===1;
    l.to=box.x;t.to=box.y;r.to=box.x+box.w;b.to=box.y+box.h;round.to=ROUND[look];if(look!=='dot')held.push(el);
    // Thẻ lớn có thể đang ở bài khác, trang khác: chụp lại, giữ nguyên độ hiện.
    // Đổi thẳng thẻ này sang thẻ kia: thẻ cũ đứng yên cho thẻ mới phủ lên, rồi mới luồn xuống dưới thành thẻ nhỏ.
    const under=!!opened&&look==='mini'&&plate.faces.get('card')?.on.to===1,own=look==='card'||!opened&&plate.faces.has('card');
    plate.pace=own?opened?PACE.open:PACE.close:opened?PACE.aside:PACE.home;plate.wait=under?WAIT.under:opened&&look==='mini'&&plate.faces.has('door')&&!was?WAIT.aside:own&&!opened&&!was?WAIT.home:0;
    if(!was||look==='card'){const face=copy(look,el,k,0);if(was)face.on=was.on;plate.faces.set(look,face);}
    for(const [name,face] of plate.faces)face.on.to=name===look?1:0;
    const xs=[l.x,l.to,r.x,r.to],ys=[t.x,t.to,b.x,b.to],pad=70,x=Math.min(...xs)-pad,y=Math.min(...ys)-pad;plate.at={x,y,w:Math.max(...xs)+pad-x,h:Math.max(...ys)+pad-y};
    Object.assign(plate.el.style,{left:x+'px',top:y+'px',width:plate.at.w+'px',height:plate.at.h+'px',zIndex:look==='card'?'3':leaving||plate.faces.has('card')?'2':'1'});
    const card=plate.faces.get('card');
    if(plate.skin){
     // Nút chủ đề, nút Đã lưu: màu của thẻ, nhân vật và chữ của nút xếp thành từng lớp.
     const pill=plate.faces.get('chip')||plate.faces.get('dot');if(card)plate.el.dataset.room=card.el.dataset.room;
     if(card?.art&&pill?.art&&srcOf(card.art)===srcOf(pill.art)){plate.hero?.remove();plate.hero=heroOf(card.art);card.art.el.style.visibility=pill.art.el.style.visibility='hidden';}else{plate.hero=null;if(pill?.art)pill.art.el.style.visibility='';}
     plate.el.replaceChildren(plate.skin,...[card?.el,pill?.el,plate.hero].flatMap(el=>el?[el]:[]));continue;
    }
    const door=plate.faces.get('door'),mini=plate.faces.get('mini');
    plate.el.replaceChildren(...[card,door,mini].flatMap(face=>face?[face.el]:[]));
    if(door&&card){
     // Mũi tên của ô lớn và nút đóng của thẻ mở là cùng một nút tròn ở cùng một góc.
     if(card.button)card.button.el.style.visibility='hidden';const holder=door.button?.el;
     if(holder&&!door.cross){door.arrow=holder.querySelector('svg');door.cross=(card.button?.el.querySelector('svg')?.cloneNode(true) as SVGElement|undefined)||null;if(door.cross)holder.append(door.cross);}
     // Cùng một nhân vật thì chỉ để một hình đi, khỏi mờ rồi rõ.
     if(card.art&&door.art&&srcOf(card.art)===srcOf(door.art)){card.art.el.style.visibility='hidden';door.art.el.dataset.same='true';}
    }
   }
   const moved=new Map<HTMLElement,Slider>();
   for(const el of others(root,new Set(scene.plates.keys()))){
    const was=tops.get(el);if(!was)continue;const now=boxOf(el,k),x=was.x-now.x,y=was.y-now.y,old=speeds.get(el);
    if(old||Math.abs(x)>.5||Math.abs(y)>.5)moved.set(el,{el,x:{x,v:old?.x.v||0,to:0},y:{x:y,v:old?.y.v||0,to:0},far:Math.abs(x)>24?Math.abs(x):0});
   }
   scene.sliders=moved;hold(held);root.append(scene.layer);root.dataset.flying='true';draw();cancelAnimationFrame(scene.frame);scene.last=0;scene.frame=requestAnimationFrame(tick);
  };
 }
 return {lift,mark,stretch,/** Chạy khi thẻ đã đứng yên, hoặc chạy ngay nếu không có gì đang chuyển động. */after(run:()=>void){if(!pending&&!scene){run();return ()=>{};}waiting.add(run);return ()=>{waiting.delete(run);};},stop(){rest();clear();landed();},get flying(){return !!scene;}};
}
export type Flight=ReturnType<typeof makeFlight>;
const srcOf=(bit:Bit)=>(bit.el as HTMLImageElement).getAttribute('src');
/** Bản riêng của nhân vật, bay từ nút vào giữa thẻ. */
function heroOf({el,box}:Bit){const hero=el.cloneNode(true) as HTMLElement;hero.classList.add('xw-hero');Object.assign(hero.style,{width:box.w+'px',height:box.h+'px',visibility:'',transform:'',opacity:''});return hero;}
/** Máy bật giảm chuyển động: không giãn, chỉ hiện dần. */
function soften(root:HTMLElement,keys:readonly (Key|null)[]){
 const card=cardOf(root),doors=keys.some(isDoor)?childrenOf(gridOf(root)).filter(el=>el.matches('.xw,.xw-minis,.ex-door:not(.ex-door-story)')):[];
 for(const el of new Set([...doors,...(card?[card]:[])]))el.animate?.([{opacity:.35},{opacity:1}],{duration:180,easing:'ease-out'});
}

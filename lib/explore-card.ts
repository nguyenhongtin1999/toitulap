// Khám phá · Vẽ thẻ chia sẻ của một món lên canvas: khổ dọc để đăng story, khổ 4:5 để gửi tin nhắn, khổ ngang cho ảnh hiện dưới link.
// Trong app, thẻ được vẽ ngay trên máy (components/explore-share.tsx). Ảnh hiện dưới link vẽ sẵn bằng đúng tệp này (scripts/render-explore-cards.mjs).
import {NIGHT,toneColours} from './explore-tones.ts';

export type CardCover=
 |{kind:'big';big:string;say:string}
 |{kind:'quote';say:string;chips:readonly string[]}
 |{kind:'rows';rows:readonly string[];done:number}
 |{kind:'chat';lines:readonly [string,string]}
 |{kind:'pills';pills:readonly string[]}
 |{kind:'swap';from:string;to:string}
 |{kind:'nums';nums:readonly string[]}
 /** Bài Cẩm nang và Thư viện: tên bài là chữ lớn, bên dưới là vài bước đầu hoặc lời mở bài. */
 |{kind:'steps';rows:readonly string[]}
 |{kind:'lead';text:string};
export type ShareSpec={id:string;title:string;/** Dòng nhỏ dưới tên bài. */note:string;tone:string;/** Thẻ nền tím đậm. */night?:boolean;art:string;cover:CardCover;play?:'watch'|'listen'};
export type CardShape='story'|'post'|'link';
export const CARD_SIZES:Record<CardShape,readonly [width:number,height:number]>={story:[1080,1920],post:[1080,1350],link:[1200,630]};
export const CARD_DISPLAY="'Dela Gothic One'",CARD_TEXT='Geist';

type Ctx=CanvasRenderingContext2D;
type Block={height:number;draw:(top:number)=>void};
const keep=(text:string)=>{const words=text.split(' ');return words.length>3?words.slice(0,-1).join(' ')+'\u00a0'+words.at(-1):text;};
const fade=(hex:string,alpha:number)=>`rgba(${[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)).join(',')},${alpha})`;
function font(ctx:Ctx,weight:number,size:number,display=false){
 ctx.font=display?`400 ${size}px ${CARD_DISPLAY}, ${CARD_TEXT}, sans-serif`:`${weight} ${size}px ${CARD_TEXT}, system-ui, sans-serif`;
 // Safari cũ chưa có letterSpacing: chữ rộng hơn một chút, các phép đo bên dưới vẫn đúng.
 if('letterSpacing' in ctx)(ctx as Ctx&{letterSpacing:string}).letterSpacing=(-size*(display?.02:.03)).toFixed(2)+'px';
}
/** Ngắt dòng theo bề ngang. Khoảng trắng không ngắt (\u00a0) được giữ nguyên. */
function wrap(ctx:Ctx,text:string,width:number){
 const lines:string[]=[];let line='';
 for(const word of text.split(' ')){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>width){lines.push(line);line=word;}else line=next;}
 if(line)lines.push(line);return lines;
}
/** Cỡ chữ lớn nhất còn vừa bề ngang và số dòng cho phép. */
function fit(ctx:Ctx,text:string,{weight=800,display=false,max,min,width,lines}:{weight?:number;display?:boolean;max:number;min:number;width:number;lines:number}){
 for(let size=max;;size-=4){font(ctx,weight,size,display);const found=wrap(ctx,text,width);if(size<=min||found.length<=lines&&found.every(line=>ctx.measureText(line).width<=width))return {size,found:found.slice(0,lines).map((line,at)=>at===lines-1&&found.length>lines?line.replace(/[\s,.;:]+$/,'')+'…':line)};}
}
function rounded(ctx:Ctx,x:number,y:number,width:number,height:number,corners:number|readonly [number,number,number,number]){
 const [a,b,c,d]=(typeof corners==='number'?[corners,corners,corners,corners]:corners).map(corner=>Math.min(corner,width/2,height/2));
 ctx.beginPath();ctx.moveTo(x+a,y);ctx.lineTo(x+width-b,y);ctx.arcTo(x+width,y,x+width,y+b,b);ctx.lineTo(x+width,y+height-c);ctx.arcTo(x+width,y+height,x+width-c,y+height,c);ctx.lineTo(x+d,y+height);ctx.arcTo(x,y+height,x,y+height-d,d);ctx.lineTo(x,y+a);ctx.arcTo(x,y,x+a,y,a);ctx.closePath();ctx.fill();
}

/** Vẽ cả thẻ. `site` là tên miền in ở chân thẻ; để trống thì in tên app. */
export function drawShareCard(ctx:Ctx,spec:ShareSpec,shape:CardShape,art:CanvasImageSource|null,site=''){
 const [W,H]=CARD_SIZES[shape],wide=shape==='link',base=shape==='story'?1:shape==='post'?.9:.64;let k=base;const colours=toneColours(spec.tone),bg=spec.night?NIGHT:colours.strong,ink=spec.night?'#ffffff':colours.ink,face='#ffffff',faceInk=NIGHT;
 const pad=shape==='link'?66:88,room=wide?640:W-pad*2,crimp=Math.round((shape==='story'?84:shape==='post'?62:40)),px=(size:number)=>Math.round(size*k);
 const alone=spec.cover.kind==='steps'||spec.cover.kind==='lead';
 ctx.save();ctx.textBaseline='alphabetic';ctx.textAlign='left';ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);

 /** Một đoạn chữ nhiều dòng. */
 const words=(text:string,options:{weight?:number;display?:boolean;max:number;min?:number;width?:number;lines?:number;line?:number;colour?:string;alpha?:number;x?:number;strike?:boolean}):Block=>{
  const {weight=700,display=false,max,min=Math.round(max*.62),width=room,lines=4,line=display?1.16:1.26,colour=ink,alpha=1,x=pad,strike=false}=options,{size,found}=fit(ctx,text,{weight,display,max,min,width,lines}),step=size*line;
  return {height:step*found.length,draw:top=>{ctx.save();font(ctx,weight,size,display);ctx.fillStyle=colour;ctx.globalAlpha=alpha;found.forEach((part,at)=>{const base=top+step*at+size*(display?.98:.96);ctx.fillText(part,x,base);if(strike)ctx.fillRect(x,base-size*.34,ctx.measureText(part).width,Math.max(3,size*.075));});ctx.restore();}};
 };
 /** Bong bóng hay viên thuốc ôm vừa chữ bên trong. */
 const bubble=(text:string,options:{max:number;fill:string;colour:string;width?:number;lines?:number;right?:boolean;corners?:readonly [number,number,number,number];padX?:number;padY?:number;weight?:number}):Block&{width:number}=>{
  const {max,fill,colour,width=room,lines=5,right=false,corners=[px(46),px(46),px(46),px(14)],padX=px(46),padY=px(36),weight=750}=options,{size,found}=fit(ctx,text,{weight,max,min:Math.round(max*.7),width:width-padX*2,lines}),step=size*1.25,inner=Math.max(...found.map(line=>ctx.measureText(line).width)),full=inner+padX*2,height=step*found.length+padY*2;
  return {width:full,height,draw:top=>{const x=right?pad+room-full:pad;ctx.fillStyle=fill;rounded(ctx,x,top,full,height,corners);font(ctx,weight,size);ctx.fillStyle=colour;found.forEach((line,at)=>ctx.fillText(line,x+padX,top+padY+step*at+size*.98));}};
 };
 /** Các viên chữ nằm nối nhau, hết chỗ thì xuống hàng. */
 const pills=(list:readonly string[],size:number,fill:string,colour:string):Block=>{
  font(ctx,740,size);const padX=size*.66,high=size*1.78,gap=size*.3;let x=0,row=0;const spots=list.map(text=>{const width=ctx.measureText(text).width+padX*2;if(x&&x+width>room){x=0;row++;}const spot={text,x,row,width};x+=width+gap;return spot;});
  return {height:(row+1)*high+row*gap,draw:top=>{for(const spot of spots){const y=top+spot.row*(high+gap);ctx.fillStyle=fill;rounded(ctx,pad+spot.x,y,spot.width,high,high/2);font(ctx,740,size);ctx.fillStyle=colour;ctx.fillText(spot.text,pad+spot.x+padX,y+high*.655);}}};
 };
 /** Một hàng có dấu tròn ở đầu: dấu tích hoặc số thứ tự. */
 const row=(text:string,mark:'on'|'off'|number,size:number):Block=>{
  const side=size*1.12,inner=words(text,{weight:mark==='on'||mark==='off'?760:640,max:size,width:room-side-size*.4,lines:mark==='on'||mark==='off'?1:2,x:pad+side+size*.4,line:1.2}),height=Math.max(side,inner.height);
  return {height,draw:top=>{
   const middle=inner.height>side?top+side/2:top+height/2;ctx.fillStyle=mark==='off'?fade(face,.42):face;ctx.beginPath();ctx.arc(pad+side/2,middle,side/2,0,Math.PI*2);ctx.fill();
   if(mark==='on'){ctx.strokeStyle=bg;ctx.lineWidth=size*.15;ctx.lineCap=ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(pad+side*.29,middle+side*.02);ctx.lineTo(pad+side*.44,middle+side*.17);ctx.lineTo(pad+side*.72,middle-side*.15);ctx.stroke();}
   if(typeof mark==='number'){font(ctx,800,size*.68);ctx.fillStyle=faceInk;ctx.textAlign='center';ctx.fillText(String(mark),pad+side/2,middle+size*.245);ctx.textAlign='left';}
   inner.draw(inner.height>side?top:top+(height-inner.height)/2);
  }};
 };
 const stack=(blocks:readonly Block[],gaps:number|readonly number[]):Block=>{const gap=(at:number)=>typeof gaps==='number'?gaps:gaps[at]??gaps.at(-1)!;return {height:blocks.reduce((sum,block,at)=>sum+block.height+(at?gap(at-1):0),0),draw:top=>blocks.reduce((y,block,at)=>{block.draw(y);return y+block.height+gap(at);},top)};};

 const cover=():Block=>{
  const {cover:it}=spec;
  switch(it.kind){
   case 'big':return stack([words(it.big,{display:true,max:px(wide?224:236),min:px(96),lines:1,line:1.1}),words(keep(it.say),{weight:720,max:px(62),lines:3,width:Math.min(room,px(wide?940:800))})],px(20));
   case 'quote':return stack([bubble(keep(it.say),{max:px(66),fill:face,colour:faceInk}),pills(it.chips,px(46),fade(ink,.15),ink)],px(28));
   case 'rows':return stack(it.rows.map((text,at)=>row(text,at<it.done?'on':'off',px(64))),px(26));
   case 'chat':return stack([bubble(keep(it.lines[0]),{max:px(60),fill:fade(ink,.15),colour:ink,width:room*.88}),bubble(keep(it.lines[1]),{max:px(60),fill:face,colour:faceInk,width:room*.8,right:!wide,corners:wide?undefined:[px(46),px(46),px(14),px(46)]})],px(24));
   case 'pills':return pills(it.pills,px(64),face,faceInk);
   case 'swap':return stack([words(it.from,{weight:680,max:px(60),lines:2,alpha:.82,strike:true}),words(it.to,{display:true,max:px(126),min:px(70),lines:3,line:1.2})],px(24));
   case 'nums':{
    if(it.nums.length===4){const size=px(wide?170:186);font(ctx,400,size,true);const left=Math.max(ctx.measureText(it.nums[0]).width,ctx.measureText(it.nums[2]).width)+px(56);return {height:size*2.36,draw:top=>{font(ctx,400,size,true);ctx.fillStyle=ink;it.nums.forEach((num,at)=>ctx.fillText(num,pad+(at%2)*left,top+size*(.98+Math.floor(at/2)*1.18)));}};}
    const parts=it.nums.map((num,at)=>({num,share:2.75-at*.44}));let size=px(150);const total=(value:number)=>parts.reduce((sum,{num,share})=>{font(ctx,400,value*share*.62,true);return sum+ctx.measureText(num).width+value*.3;},0);while(total(size)>room&&size>30)size-=4;
    return {height:size*1.75,draw:top=>{let x=pad;ctx.fillStyle=ink;for(const {num,share} of parts){font(ctx,400,size*share*.62,true);ctx.fillText(num,x,top+size*1.66);x+=ctx.measureText(num).width+size*.3;}}};
   }
   case 'steps':{
    // Khổ ngang thấp: tên bài dài thì bớt bước cho vừa.
    const name=words(keep(spec.title),{display:true,max:px(wide?92:104),min:px(62),lines:wide?4:5,line:1.18}),rows=it.rows.map((text,at)=>row(text,at+1,px(50)));if(wide)while(rows.length&&stack([name,...rows],[px(40),px(20)]).height>330)rows.pop();
    return stack([name,...rows],[px(wide?40:44),px(wide?20:22)]);
   }
   case 'lead':return stack([words(keep(spec.title),{display:true,max:px(108),min:px(62),lines:wide?5:6,line:1.18}),...(wide?[]:[words(keep(it.text),{weight:600,max:px(50),lines:5,line:1.36,alpha:.94})])],px(38));
  }
 };
 const name=site||'Tôi Tự Lập',footer=()=>stack([alone?words(spec.note,{weight:720,max:px(wide?50:52),lines:1}):words(keep(spec.title),{weight:810,max:px(wide?68:70),lines:wide?2:3,line:1.17}),words(name,{weight:620,max:px(wide?46:44),lines:1,alpha:.86})],px(12));
 const start=crimp+(shape==='story'?178:shape==='post'?78:46),footAt=()=>H-crimp-(shape==='story'?150:shape==='post'?64:42)-foot.height;let top=cover(),foot=footer(),footTop=footAt();
 // Chữ dài quá thì cả thẻ nhỏ lại một nấc, để phần trên không chạm tên bài.
 while(start+top.height>footTop-px(14)&&k>base*.6){k-=base*.04;top=cover();foot=footer();footTop=footAt();}
 // Nhân vật: khổ dọc đứng giữa phần chữ trên và tên bài, khổ ngang đứng riêng một cột bên phải.
 const space=footTop-(start+top.height),side=wide?Math.min(430,H-crimp*2-60):Math.max(300*k,Math.min(shape==='story'?690:560,space+px(26))),cx=wide?W-pad-side/2+18:W-pad+px(18)-side/2,cy=wide?H/2+4:Math.min(footTop-px(10)-side/2,start+top.height+space/2+px(6));
 ctx.save();ctx.translate(cx,cy);const reach=side*(wide?1.15:1.28),glow=ctx.createRadialGradient(0,0,side*.32,0,0,reach);glow.addColorStop(0,fade(ink,.13));glow.addColorStop(1,fade(ink,0));ctx.fillStyle=glow;for(let ray=0;ray<20;ray++){const from=ray*Math.PI/10+.07;ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,reach,from,from+Math.PI/20);ctx.closePath();ctx.fill();}ctx.restore();
 // Hai mép dập gân như mép túi giấy bạc.
 for(const [y,edge] of [[0,crimp],[H-crimp,H-crimp]] as const){ctx.fillStyle='rgba(0,0,0,.09)';for(let x=0;x<W;x+=14)ctx.fillRect(x,y,4,crimp);ctx.fillStyle='rgba(0,0,0,.12)';ctx.fillRect(0,edge-2,W,4);}
 if(art){
  ctx.save();ctx.translate(cx,cy);ctx.save();ctx.scale(1,.16);const shade=ctx.createRadialGradient(0,side*2.95,0,0,side*2.95,side*.42);shade.addColorStop(0,'rgba(0,0,0,.2)');shade.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=shade;ctx.fillRect(-side/2,side*2.4,side,side*1.1);ctx.restore();
  ctx.rotate(.055);ctx.imageSmoothingQuality='high';ctx.drawImage(art,-side/2,-side/2,side,side);ctx.restore();
 }
 if(spec.play){
  const r=side*.125,x=cx+side*.33,y=cy+side*.36;ctx.fillStyle=bg;ctx.beginPath();ctx.arc(x,y,r*1.17,0,Math.PI*2);ctx.fill();ctx.fillStyle=ink;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.fillStyle=ctx.strokeStyle=bg;
  if(spec.play==='watch'){ctx.lineWidth=r*.16;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(x-r*.27,y-r*.4);ctx.lineTo(x+r*.45,y);ctx.lineTo(x-r*.27,y+r*.4);ctx.closePath();ctx.fill();ctx.stroke();}
  else{ctx.lineWidth=r*.17;ctx.lineCap='round';ctx.beginPath();ctx.arc(x,y+r*.05,r*.46,Math.PI,0);ctx.stroke();for(const at of [-1,1])rounded(ctx,x+at*r*.46-r*.17,y+r*.02,r*.34,r*.5,r*.15);}
 }
 top.draw(start);foot.draw(footTop);ctx.restore();
}

/** Compact suggestions follow their current measured scroll offsets. */
export function hubRailIndex(rail:HTMLElement){
 const cards=Array.from(rail.children) as HTMLElement[];
 if(!cards.length)return 0;
 const origin=cards[0].offsetLeft;
 return cards.reduce((nearest,card,index)=>Math.abs(card.offsetLeft-origin-rail.scrollLeft)<Math.abs(cards[nearest].offsetLeft-origin-rail.scrollLeft)?index:nearest,0);
}

export function advanceHubRail(rail:HTMLElement,loop=true){
 const cards=Array.from(rail.children) as HTMLElement[];
 if(cards.length<2||rail.scrollWidth<=rail.clientWidth+1)return;
 const atEnd=rail.scrollLeft+rail.clientWidth>=rail.scrollWidth-2;
 const next=atEnd?(loop?0:cards.length-1):Math.min(cards.length-1,hubRailIndex(rail)+1);
 const reduced=typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches||typeof document!=='undefined'&&document.documentElement?.dataset.reduceMotion==='true';
 rail.scrollTo({left:cards[next].offsetLeft-cards[0].offsetLeft,behavior:next===0||reduced?'auto':'smooth'});
}

/** A fresh seven-second reading interval follows visibility or manual interaction. */
export function startHubAutoRotation(rail:HTMLElement){
 if(rail.children.length<2)return()=>{};
 let timer:number|undefined,stopped=false,holding=false,touching=false,hovered=false,focused=rail.contains(document.activeElement),visible=typeof IntersectionObserver==='undefined';
 const clear=()=>{if(timer!==undefined)window.clearTimeout(timer);timer=undefined;};
 const canRun=()=>!stopped&&visible&&!document.hidden&&!holding&&!touching&&!hovered&&!focused;
 const schedule=()=>{
  clear();
  if(canRun())timer=window.setTimeout(()=>{timer=undefined;if(canRun()){advanceHubRail(rail);schedule();}},7000);
 };
 const hold=()=>{holding=true;clear();};
 const release=()=>{holding=false;schedule();};
 const touchStart=()=>{touching=true;clear();};
 const touchEnd=()=>{touching=false;schedule();};
 const enter=(event:PointerEvent)=>{if(event.pointerType==='mouse'){hovered=true;clear();}};
 const leave=(event:PointerEvent)=>{if(event.pointerType==='mouse'){hovered=false;schedule();}};
 const focusIn=()=>{focused=true;clear();};
 const focusOut=(event:FocusEvent)=>{if(!rail.contains(event.relatedTarget as Node|null)){focused=false;schedule();}};
 rail.addEventListener('wheel',schedule,{passive:true});
 rail.addEventListener('pointerdown',hold,{passive:true});
 rail.addEventListener('touchstart',touchStart,{passive:true});
 rail.addEventListener('pointerenter',enter);
 rail.addEventListener('pointerleave',leave);
 rail.addEventListener('focusin',focusIn);
 rail.addEventListener('focusout',focusOut);
 window.addEventListener('pointerup',release);
 window.addEventListener('pointercancel',release);
 window.addEventListener('touchend',touchEnd);
 window.addEventListener('touchcancel',touchEnd);
 document.addEventListener('visibilitychange',schedule);
 const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(([entry])=>{visible=entry.isIntersecting&&entry.intersectionRatio>=.5;schedule();},{threshold:[.5]});
 observer?.observe(rail);schedule();
 return()=>{
  stopped=true;clear();observer?.disconnect();
  rail.removeEventListener('wheel',schedule);rail.removeEventListener('pointerdown',hold);rail.removeEventListener('touchstart',touchStart);
  rail.removeEventListener('pointerenter',enter);rail.removeEventListener('pointerleave',leave);
  rail.removeEventListener('focusin',focusIn);rail.removeEventListener('focusout',focusOut);
  window.removeEventListener('pointerup',release);window.removeEventListener('pointercancel',release);
  window.removeEventListener('touchend',touchEnd);window.removeEventListener('touchcancel',touchEnd);
  document.removeEventListener('visibilitychange',schedule);
 };
}

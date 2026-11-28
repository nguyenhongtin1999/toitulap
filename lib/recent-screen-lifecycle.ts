/** Save settled visible changes early; pagehide is only a final best-effort update on mobile. */
export function watchRecentScreen(source:HTMLElement,capture:()=>void){
 const doc=source.ownerDocument,win=doc.defaultView;if(!win)return()=>{};
 let settle:ReturnType<typeof setTimeout>|undefined,maximum:ReturnType<typeof setTimeout>|undefined;
 const cancel=()=>{clearTimeout(settle);clearTimeout(maximum);settle=maximum=undefined;};
 const flush=()=>{cancel();if(source.isConnected)capture();};
 const schedule=()=>{clearTimeout(settle);settle=setTimeout(flush,450);if(maximum===undefined)maximum=setTimeout(flush,2000);};
 const hidden=()=>{if(doc.visibilityState==='hidden')flush();};
 const observer=new win.MutationObserver(schedule);observer.observe(source,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['class','style','src','value','checked','open']});
 // Appearance lives on the shell / html, outside the app subtree. Save again after it settles.
 for(let ancestor=source.parentElement;ancestor;ancestor=ancestor.parentElement)observer.observe(ancestor,{attributes:true,attributeFilter:['data-theme','style']});
 for(const event of ['scroll','input','change','load'])source.addEventListener(event,schedule,{capture:true,passive:true});
 doc.addEventListener('visibilitychange',hidden);win.addEventListener('pagehide',flush);schedule();
 return()=>{cancel();observer.disconnect();for(const event of ['scroll','input','change','load'])source.removeEventListener(event,schedule,{capture:true});doc.removeEventListener('visibilitychange',hidden);win.removeEventListener('pagehide',flush);};
}

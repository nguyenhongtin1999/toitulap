'use client';
import {useEffect,useRef,useState} from 'react';

type Player={getDuration:()=>number;destroy:()=>void};
type Youtube={Player:new (node:HTMLElement,options:{videoId:string;host:string;playerVars:Record<string,string|number>;events:{onReady:(e:{target:Player})=>void;onStateChange:(e:{target:Player})=>void}})=>Player};
type YoutubeWindow=Window & {YT?:Youtube;onYouTubeIframeAPIReady?:()=>void};
let apiPromise:Promise<Youtube>|undefined;
function youtubeApi(){
 if(apiPromise)return apiPromise;
 apiPromise=new Promise<Youtube>((resolve,reject)=>{
  const host=window as YoutubeWindow;if(host.YT?.Player){resolve(host.YT);return;}
  const previous=host.onYouTubeIframeAPIReady;
  host.onYouTubeIframeAPIReady=()=>{previous?.();if(host.YT?.Player)resolve(host.YT);else reject(new Error('Player unavailable'));};
  const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;script.onerror=()=>{apiPromise=undefined;reject(new Error('Player unavailable'));};document.head.appendChild(script);
 });
 return apiPromise;
}
export function ExploreVideoPlayer({videoId,title,onDuration}:{videoId:string;title:string;onDuration:(seconds:number)=>void}){
 const wrapper=useRef<HTMLDivElement>(null),duration=useRef(onDuration),[fallback,setFallback]=useState(false);duration.current=onDuration;
 useEffect(()=>{
  let disposed=false,player:Player|undefined;
  const timeout=setTimeout(()=>{if(!player&&!disposed)setFallback(true);},6500);
  void youtubeApi().then(api=>{if(disposed||!wrapper.current)return;clearTimeout(timeout);wrapper.current.replaceChildren();const mount=document.createElement('div');wrapper.current.appendChild(mount);
   player=new api.Player(mount,{videoId,host:'https://www.youtube-nocookie.com',playerVars:{autoplay:0,rel:0,hl:'vi',cc_load_policy:1,cc_lang_pref:'vi',playsinline:1,origin:location.origin},events:{onReady:e=>{if(!disposed){const seconds=e.target.getDuration();if(seconds>0)duration.current(seconds);const iframe=wrapper.current?.querySelector('iframe');if(iframe)iframe.title=title;}},onStateChange:e=>{if(!disposed){const seconds=e.target.getDuration();if(seconds>0)duration.current(seconds);}}}});
  }).catch(()=>{if(!disposed)setFallback(true);});
  return()=>{disposed=true;clearTimeout(timeout);player?.destroy();};
 },[videoId,title]);
 return <div className="ex-video-player" aria-label={title}>{fallback?<iframe title={title} src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&hl=vi&cc_load_policy=1&cc_lang_pref=vi`} allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/>:<div ref={wrapper}/>}</div>;
}

'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {createMoodSound} from '../lib/mood-sound.mjs';
export function useMoodSound(){
 const engine=useRef<ReturnType<typeof createMoodSound>|null>(null),mounted=useRef(true),attempt=useRef(0),[playing,setPlaying]=useState(false),[starting,setStarting]=useState(false),[error,setError]=useState(''),[preset,setPreset]=useState('rain'),[volume,setVolume]=useState(.2),[minutes,setMinutes]=useState(5),[seconds,setSeconds]=useState(0);
 const stop=useCallback(()=>{attempt.current++;engine.current?.stop();setPlaying(false);setStarting(false);setSeconds(0);},[]);
 useEffect(()=>{mounted.current=true;const hide=()=>{if(document.hidden)stop();};document.addEventListener('visibilitychange',hide);return()=>{mounted.current=false;attempt.current++;engine.current?.dispose();engine.current=null;document.removeEventListener('visibilitychange',hide);};},[stop]);
 useEffect(()=>{engine.current?.setVolume(volume);},[volume]);
 useEffect(()=>{if(!playing)return;const end=performance.now()+minutes*60000;const timer=setInterval(()=>{const left=Math.max(0,Math.ceil((end-performance.now())/1000));setSeconds(left);if(!left)stop();},500);return()=>clearInterval(timer);},[playing,minutes,stop]);
 const start=async()=>{const tag=++attempt.current;setError('');setStarting(true);try{engine.current??=createMoodSound();const started=await engine.current.start(preset,volume);if(mounted.current&&tag===attempt.current){setPlaying(started);setSeconds(started?minutes*60:0);if(!started)setError('Trình duyệt chưa cho phát. Bấm Phát để thử lại hoặc chọn một hoạt động không cần âm thanh.');}}catch(e){if(mounted.current&&tag===attempt.current)setError(e instanceof Error?e.message:'Chưa phát được. Thử lại hoặc chọn một hoạt động không cần âm thanh.');}finally{if(mounted.current&&tag===attempt.current)setStarting(false);}};
 return {playing,starting,error,preset,choose:(value:string)=>{stop();setPreset(value);},volume,setVolume,minutes,setMinutes,seconds,start,stop};
}

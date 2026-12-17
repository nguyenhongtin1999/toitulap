'use client';
import {Component,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {mountRecentScreen,type RecentScreenSnapshot} from '../lib/recent-screen';

export type LoadRecentScreen=(app:string)=>Promise<RecentScreenSnapshot|null>;

/** A failure stays inside the part that failed: one bad saved screen leaves an empty card, not a blank app. */
export class RecentScreenBoundary extends Component<{fallback:ReactNode|((retry:()=>void)=>ReactNode);onRetry?:()=>void;children:ReactNode},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true};}
 retry=()=>{this.props.onRetry?.();this.setState({failed:false});};
 render(){
  if(!this.state.failed)return this.props.children;
  const {fallback}=this.props;return typeof fallback==='function'?fallback(this.retry):fallback;
 }
}

const snapshotKeys=new WeakMap<RecentScreenSnapshot,number>();let nextSnapshotKey=0;
const snapshotKey=(snapshot:RecentScreenSnapshot)=>{let key=snapshotKeys.get(snapshot);if(key===undefined){key=++nextSnapshotKey;snapshotKeys.set(snapshot,key);}return key;};

function EmptyScreen({loading}:{loading:boolean}){
 return <div className={loading?'recent-screen-empty is-loading':'recent-screen-empty'} aria-hidden="true"><strong>{loading?'Đang tải bản xem trước…':'Chưa có ảnh màn hình'}</strong><span>{loading?'Màn hình đã lưu sẽ hiện ở đây.':'Mở rồi rời ứng dụng để cập nhật bản xem trước.'}</span></div>;
}

function MountedScreen({snapshot}:{snapshot:RecentScreenSnapshot}){
 const host=useRef<HTMLDivElement|null>(null);
 useLayoutEffect(()=>{if(host.current)return mountRecentScreen(host.current,snapshot);},[snapshot]);
 return <div ref={host} className="recent-screen-preview" data-recent-theme={snapshot.theme} aria-hidden="true" inert style={{backgroundColor:snapshot.background,colorScheme:'only '+snapshot.theme}}/>;
}

/**
 * Only an active card mounts its frozen screen. A card that is off screen or behind the stack shows a plain
 * frame and lets go of any screen it rebuilt, so thirty recent pages cost about as much memory as the few in view.
 */
export function RecentScreenPreview({active=true,...props}:PreviewProps&{active?:boolean}){
 return active?<ActiveScreenPreview {...props}/>:<div className="recent-screen-empty is-idle" aria-hidden="true"/>;
}

type PreviewProps={snapshot?:RecentScreenSnapshot;loading?:boolean;app?:string;load?:LoadRecentScreen;onLoad?:(snapshot:RecentScreenSnapshot)=>void};
function ActiveScreenPreview({snapshot,loading=false,app,load,onLoad}:PreviewProps){
 const [loaded,setLoaded]=useState<{app:string;snapshot:RecentScreenSnapshot|null}|null>(null);
 const fetched=loaded&&loaded.app===app?loaded:null;
 const wanted=!snapshot&&!!app&&!!load&&!fetched;
 useEffect(()=>{
  if(!wanted||!app||!load)return;
  let live=true;
  load(app).then(result=>{if(!live)return;setLoaded({app,snapshot:result});if(result)onLoad?.(result);},()=>{if(live)setLoaded({app,snapshot:null});});
  return()=>{live=false;};
 },[wanted,app,load,onLoad]);
 const screen=snapshot||fetched?.snapshot||undefined;
 if(screen)return <RecentScreenBoundary key={snapshotKey(screen)} fallback={<EmptyScreen loading={false}/>}><MountedScreen snapshot={screen}/></RecentScreenBoundary>;
 return <EmptyScreen loading={loading||wanted}/>;
}

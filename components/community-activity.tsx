'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useAccount} from './account-provider';
import {communityRequest} from '../lib/community-request.mjs';
import {COMMUNITY_ACTIVITY_CHANGED,PRESENCE_HEARTBEAT_MS} from '../lib/community-activity.mjs';
import {createRecordId} from '../lib/record-id.mjs';
import {COMMUNITY_OPEN} from '../lib/launch-locks';

export type CommunityGroup={id:string;name:string;description:string;join_code:string;owner_id:string;joined_at:number;members:number;active:number;new_posts:number};
export type CommunityActivity={
  checkedAt:number;
  profile:{account_id:string;display_name:string;friend_code:string;show_activity:number}|null;
  friends:{total:number;active:number;new_posts:number;pending:number;people:{account_id:string;display_name:string}[]}|null;
  groups:CommunityGroup[];
  groups_active:number;
  community:{new_posts:number;recent:{id:string;author_id:string;author_name:string;body:string;topic:string;created_at:number}[]};
};
export function CommunityActivityTracker({enabled}:{enabled:boolean}) {
  const account=useAccount(),owner=account.session.account?.id||'';
  const [connection]=useState(()=>createRecordId());
  useEffect(()=>{
    if(!COMMUNITY_OPEN||!enabled||!account.isMember||!owner)return;
    const controller=new AbortController();
    let pending=false;
    const send=async(active:boolean,keepalive=false)=>{
      if(active&&pending)return;
      if(active)pending=true;
      try{await communityRequest('/activity/presence',owner,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({connectionId:connection,active}),...(keepalive?{keepalive:true}:{signal:controller.signal})});}catch{}finally{if(active)pending=false;}
    };
    const update=()=>{void send(document.visibilityState==='visible');};
    const hide=()=>{void send(false,true);};
    update();
    const interval=window.setInterval(()=>{if(document.visibilityState==='visible')void send(true);},PRESENCE_HEARTBEAT_MS);
    document.addEventListener('visibilitychange',update);
    window.addEventListener('pagehide',hide);
    window.addEventListener('online',update);
    window.addEventListener(COMMUNITY_ACTIVITY_CHANGED,update);
    return()=>{window.clearInterval(interval);controller.abort();document.removeEventListener('visibilitychange',update);window.removeEventListener('pagehide',hide);window.removeEventListener('online',update);window.removeEventListener(COMMUNITY_ACTIVITY_CHANGED,update);hide();};
  },[enabled,account.isMember,owner,connection]);
  return null;
}
export function useCommunityActivity(wanted:boolean) {
  const active=COMMUNITY_OPEN&&wanted;
  const account=useAccount(),owner=account.session.account?.id||'';
  const [result,setResult]=useState<{owner:string;data:CommunityActivity|null;loadedAt:number;error:string}>({owner:'',data:null,loadedAt:0,error:''});
  const [loading,setLoading]=useState(false);
  const sequence=useRef(0);
  const request=useRef<AbortController|null>(null);
  const reload=useCallback(async()=>{
    if(!active)return false;
    request.current?.abort();
    const controller=new AbortController(),number=++sequence.current;
    request.current=controller;
    setLoading(true);
    try{const data:CommunityActivity=await communityRequest('/activity',owner,{signal:controller.signal});
      if(controller.signal.aborted||number!==sequence.current)return false;
      setResult({owner,data,loadedAt:Date.now(),error:''});return true;
    }catch(error){if(!controller.signal.aborted&&number===sequence.current)setResult(previous=>({owner,data:previous.owner===owner?previous.data:null,loadedAt:previous.owner===owner?previous.loadedAt:0,error:(error as Error).message}));return false;
    }finally{if(!controller.signal.aborted&&number===sequence.current)setLoading(false);}
  },[active,owner]);
  const refresh=useCallback(()=>{void reload();},[reload]);
  useEffect(()=>{void reload();return()=>{request.current?.abort();sequence.current++;};},[reload]);
  useEffect(()=>{
    if(!active)return;
    const visible=()=>{if(document.visibilityState==='visible')refresh();};
    const interval=window.setInterval(visible,30000);
    document.addEventListener('visibilitychange',visible);
    window.addEventListener('online',visible);
    window.addEventListener(COMMUNITY_ACTIVITY_CHANGED,visible);
    return()=>{window.clearInterval(interval);document.removeEventListener('visibilitychange',visible);window.removeEventListener('online',visible);window.removeEventListener(COMMUNITY_ACTIVITY_CHANGED,visible);};
  },[active,refresh]);
  const current=result.owner===owner;
  return {data:current?result.data:null,error:current?result.error:'',loading,refresh,reload,fresh:current&&!!result.data&&!result.error&&Date.now()-result.loadedAt<90000};
}

'use client';
import {useEffect,useRef,useState} from 'react';
import {useAccount} from './account-provider';
import {communityRequest} from '../lib/community-request.mjs';
import {parseSavedFeed,type SavedFeed} from '../lib/saved-library';
const empty:SavedFeed={saved:[],posts:[],next:null};
export function useSavedCommunity(active:boolean){
 const account=useAccount(),owner=account.isMember?account.session.account!.id:'guest',scope=useRef(owner);scope.current=owner;
 const [data,setData]=useState<{owner:string;feed:SavedFeed}>({owner:'',feed:empty}),[loading,setLoading]=useState(false),[error,setError]=useState(''),[revision,setRevision]=useState(0),request=useRef(0),controller=useRef<AbortController|null>(null);
 const read=async(more=false)=>{
  if(!active||!account.isMember||more&&(data.owner!==owner||!data.feed.next))return;
  controller.current?.abort();const abort=new AbortController(),number=++request.current;controller.current=abort;setLoading(true);setError('');
  try{const next=parseSavedFeed(await communityRequest('/feed?scope=saved'+(more?'&before='+encodeURIComponent(data.feed.next!):''),owner,{signal:abort.signal}));if(abort.signal.aborted||number!==request.current||scope.current!==owner)return;setData(previous=>({owner,feed:more&&previous.owner===owner?{...next,posts:[...previous.feed.posts,...next.posts.filter(p=>!previous.feed.posts.some(old=>old.id===p.id))]}:next}));}
  catch(e){if(!abort.signal.aborted&&number===request.current&&scope.current===owner){setData(previous=>previous.owner===owner?previous:{owner,feed:empty});setError((e as Error).message);}}
  finally{if(number===request.current&&scope.current===owner)setLoading(false);}
 };
 useEffect(()=>{setError('');if(active&&account.isMember)void read();else{setData({owner,feed:empty});setLoading(false);}return()=>{controller.current?.abort();request.current++;};},[active,owner,revision,account.isMember]);
 const remove=async(id:string)=>{if(scope.current!==owner||data.owner!==owner||!data.feed.saved.includes(id))return false;try{await communityRequest('/saves',owner,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,saved:false})});if(scope.current!==owner)return false;controller.current?.abort();request.current++;setLoading(false);setData(previous=>previous.owner===owner?{owner,feed:{...previous.feed,saved:previous.feed.saved.filter(s=>s!==id),posts:previous.feed.posts.filter(p=>'post:'+p.id!==id)}}:previous);return true;}catch(e){if(scope.current===owner)setError((e as Error).message);return false;}};
 return {feed:data.owner===owner?data.feed:empty,loading:account.isMember&&(loading||data.owner!==owner),error:data.owner===owner?error:'',refresh:()=>setRevision(r=>r+1),loadMore:()=>read(true),remove};
}

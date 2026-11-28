'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {useAccount} from './account-provider';
import {communityRequest} from '../lib/community-request.mjs';
import {emptyProfileCommunity,mergeProfilePosts,parseProfileCommunity,type ProfileCommunity} from '../lib/profile-community';
export function useProfileCommunity(active:boolean,filter:'all'|'photos'|'private'='all'){
 const account=useAccount(),owner=account.isMember?account.session.account!.id:'',scope=useRef(owner);scope.current=owner;
 const view=owner+':'+filter;
 const [result,setResult]=useState<{owner:string;view:string;data:ProfileCommunity;loaded:boolean}>({owner:'',view:'',data:emptyProfileCommunity,loaded:false}),[error,setError]=useState(''),[loading,setLoading]=useState(false),[revision,setRevision]=useState(0);
 const request=useRef(0),controller=useRef<AbortController|null>(null),latest=useRef(result);latest.current=result;
 const mutation=useRef(false),[saving,setSaving]=useState(false);
 const read=useCallback(async(more=false)=>{
  const previous=latest.current;
  if(!active||!owner||mutation.current||more&&(previous.view!==view||!previous.data.next))return;
  controller.current?.abort();const abort=new AbortController(),number=++request.current;controller.current=abort;setLoading(true);setError('');
  try{
   const data=parseProfileCommunity(await communityRequest('/feed?scope=mine'+(filter==='photos'?'&media=photos':filter==='private'?'&private=1':'')+(more?'&before='+encodeURIComponent(previous.data.next!):''),owner,{signal:abort.signal}),owner);
   if(abort.signal.aborted||number!==request.current||scope.current!==owner)return;
   if(data.profile)account.applyProfileAvatar(data.profile);
   setResult(current=>({owner,view,loaded:true,data:{...data,posts:more&&current.view===view?mergeProfilePosts(current.data.posts,data.posts):data.posts}}));
  }catch(cause){if(!abort.signal.aborted&&number===request.current&&scope.current===owner)setError((cause as Error).message);}
  finally{if(number===request.current&&scope.current===owner)setLoading(false);}
 },[active,owner,filter,view]);
 useEffect(()=>{setError('');if(active&&owner)void read();else setLoading(false);return()=>{controller.current?.abort();request.current++;};},[read,revision,active,owner]);
 const changePost=async(id:string,body?:string)=>{
  const post=latest.current.owner===owner?latest.current.data.posts.find(post=>post.id===id&&post.author_id===owner):null;
  if(!active||!owner||scope.current!==owner||!post)throw new Error('Bài viết không còn mở trong trang cá nhân của bạn.');
  if(mutation.current)return false;
  mutation.current=true;setSaving(true);controller.current?.abort();request.current++;setLoading(false);
  try{
   await communityRequest('/posts/'+encodeURIComponent(id),owner,body===undefined?{method:'DELETE'}:{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({body,audience:post.audience,topic:post.topic,...(post.audience==='group'?{groupId:post.group_id}:{})})});
   if(scope.current!==owner)return false;
   setResult(current=>current.owner!==owner?current:{...current,data:{...current.data,posts:body===undefined?current.data.posts.filter(post=>post.id!==id):current.data.posts.map(post=>post.id===id?{...post,body:body.trim()}:post),stats:{...current.data.stats,posts:body===undefined?Math.max(0,current.data.stats.posts-1):current.data.stats.posts}}});
   return true;
  }finally{mutation.current=false;if(scope.current===owner)setSaving(false);}
 };
 const mutate=async(path:string,input:unknown,method='POST')=>{if(!owner||scope.current!==owner)throw new Error('Hãy đăng nhập để lưu vào trang cá nhân.');if(mutation.current)throw new Error('Đang lưu thay đổi trước đó.');mutation.current=true;setSaving(true);controller.current?.abort();request.current++;setLoading(false);try{const response=await communityRequest(path,owner,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(input)});if(scope.current!==owner)throw new Error('Phiên tài khoản đã thay đổi.');if(response.profile){account.applyProfileAvatar(response.profile);setResult(current=>current.owner===owner?{...current,data:{...current.data,profile:response.profile}}:current);}setRevision(v=>v+1);return response;}finally{mutation.current=false;if(scope.current===owner)setSaving(false);}};
 return {data:result.view===view?result.data:result.owner===owner?{...emptyProfileCommunity,profile:result.data.profile,stats:result.data.stats,spaceStats:result.data.spaceStats,highlights:result.data.highlights}:emptyProfileCommunity,ready:!owner||result.view===view&&result.loaded,loading,error,saving,changePost:async(id:string,body?:string)=>{const ok=await changePost(id,body);if(ok)setRevision(v=>v+1);return ok;},mutate,refresh:()=>setRevision(value=>value+1),loadMore:()=>void read(true)};
}

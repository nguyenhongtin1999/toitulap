import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {AccountProvider,AccountSummary,useAccount} from '../components/account-provider';
import {AvatarFrame} from '../components/avatar-frame';
import {UserAvatar} from '../components/user-avatar';
import {appStorage} from '../lib/app-storage';
const {window,document}=parseHTML('<html><body><div id="root"></div></body></html>');
class MemoryStorage{values=new Map<string,string>();get length(){return this.values.size;}key(i:number){return [...this.values.keys()][i]||null;}getItem(k:string){return this.values.get(k)||null;}setItem(k:string,v:string){this.values.set(k,String(v));}removeItem(k:string){this.values.delete(k);}}
Object.assign(globalThis,{window,document,localStorage:new MemoryStorage(),sessionStorage:new MemoryStorage(),HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(run:()=>void)=>setTimeout(run,16),cancelAnimationFrame:clearTimeout});
Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});
const a=crypto.randomUUID(),b=crypto.randomUUID(),old=crypto.randomUUID(),one=crypto.randomUUID(),two=crypto.randomUUID();
let choice=a,context!:ReturnType<typeof useAccount>;
const records:Record<string,Record<string,string>>={[a]:{'ttl-os-user-profile':JSON.stringify({name:'Người A',avatar:'/api/account/avatar?id='+old,avatarFrame:'none'})},[b]:{'ttl-os-user-profile':JSON.stringify({name:'Người B',avatar:'',avatarFrame:'none'})}};
const profiles:Record<string,any>={[a]:{account_id:a,avatar_id:null,avatar_updated_at:0,updated_at:0},[b]:{account_id:b,avatar_id:null,avatar_updated_at:0,updated_at:0}};
const calls:any[]=[];
globalThis.fetch=async(path:any,options:any={})=>{
 calls.push({path,options});
 if(path==='/api/account/auth-session')return Response.json({ok:true});
 if(path==='/api/account/session')return Response.json({kind:'member',account:{id:choice,name:choice===a?'Người A':'Người B',role:'member'},data:records[choice],revision:0,updatedAt:1,appearance:{avatar:'',canonical:false,version:0,profileVersion:0}});
 if(path==='/api/community/avatar'){
  if(options.method==='PUT'){assert.equal(options.headers['X-TTL-Account'],choice);const input=JSON.parse(options.body);profiles[choice]={account_id:choice,avatar_id:input.avatarId,avatar_updated_at:input.expected+1,updated_at:input.expected+1};}
  return Response.json({profile:profiles[choice]});
 }
 if(path==='/api/account/data'){Object.assign(records[choice],JSON.parse(options.body).changes);return Response.json({data:records[choice],revision:1,updatedAt:2});}
 throw Error('Unexpected request '+path);
};
function View(){context=useAccount();return <><div className="home"><AvatarFrame avatar={context.appearance.avatar} frame={context.appearance.frame}>A</AvatarFrame></div><UserAvatar accountId={context.session.account?.id} name="Tên của tôi" className="post"/><AccountSummary/></>;}
const {createRoot}=await import('react-dom/client'),root=createRoot(document.querySelector('#root')!);
await React.act(async()=>{root.render(<AccountProvider><View/></AccountProvider>);await new Promise(resolve=>setTimeout(resolve,0));});
const srcs=()=>[...document.querySelectorAll('img[data-avatar-photo]')].map(el=>el.getAttribute('src'));
assert.equal(srcs().length,3);assert.ok(srcs().every(src=>src==='/api/account/avatar?id='+old));
const profile=(id:string|null,at:number,owner=a)=>({account_id:owner,avatar_id:id,avatar_updated_at:at,updated_at:at});
await React.act(async()=>context.applyProfileAvatar(profile(one,10)));assert.ok(srcs().every(src=>src==='/api/community/media/'+one));
await React.act(async()=>context.applyProfileAvatar(profile(two,5)));assert.ok(srcs().every(src=>src==='/api/community/media/'+one),'stale profile cannot roll back the photo');
await React.act(async()=>context.applyProfileAvatar(profile(two,20,b)));assert.ok(srcs().every(src=>src==='/api/community/media/'+one),'foreign identity is ignored');
await React.act(async()=>{appStorage.setItem('ttl-os-user-profile',JSON.stringify({name:'Người A',avatar:'/api/account/avatar?id='+old,avatarFrame:'ocean'}));await context.flush();});
assert.equal(context.appearance.frame,'ocean');assert.ok(srcs().every(src=>src==='/api/community/media/'+one),'decorating cannot restore the legacy photo');
profiles[a]=profile(one,10);await React.act(async()=>context.saveProfileAvatar(null));assert.equal(srcs().length,0);assert.equal(context.appearance.avatar,'','removal cannot resurrect private legacy data');
await React.act(async()=>context.applyProfileAvatar(profile(two,30)));assert.equal(srcs().length,3);
const image=document.querySelector('.post img')!;await React.act(async()=>{image.dispatchEvent(new window.Event('error'));});assert.equal(document.querySelector('.post img'),null);assert.match(document.querySelector('.post')!.textContent||'',/cT/i);
await React.act(async()=>context.applyProfileAvatar(profile(one,31)));assert.ok(document.querySelector('.post img'),'a new URL recovers after an image error');
choice=b;await React.act(async()=>context.refreshAuthentication());assert.equal(context.session.account?.id,b);assert.equal(srcs().length,0,'switching accounts removes every previous photo');
await React.act(async()=>context.applyProfileAvatar(profile(one,99,a)));assert.equal(srcs().length,0);
await React.act(async()=>root.unmount());
console.log('PASS: canonical photo updates all three surfaces; legacy fallback, frames, removal, stale/foreign responses, image errors and account switching.');

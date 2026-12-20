'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { BadgeCheck, CloudCheck, CloudOff, ChevronRight, RefreshCw, Download } from 'lucide-react';
import { appStorage, configureAppStorage, currentRecords, readGuestRecords, subscribeAppStorage, type AppRecords } from '../lib/app-storage';
import { browserAuth, observeIdentity, logoutIdentity, authErrorMessage } from '../lib/firebase-client';
import { exportLifeSpaces } from '../lib/life-sync';
import { LIFE_SPACES } from '../lib/life-spaces';
import {pendingTab,readPending,listPending,savePending,recoverPending,pendingKey} from '../lib/pending-records.mjs';
import {readStoredProfileAppearance,sharedAvatarFor,type AvatarProfile,type ProfileAppearance,type SharedAvatar} from '../lib/profile-avatar';
import {AvatarPhoto} from './avatar-photo';
import { HOME_WALLPAPER_KEY, restoreHomeWallpaper } from '../lib/home-wallpapers.mjs';
import { uploadWallpaperImage } from '../lib/wallpaper-image';
import { acknowledgeLifeConsent, acceptRemoteLifeDevice, copyGuestLifeDevice, readLifeDevice } from '../lib/life-device';
import { announceRevoked, isRevokedReply } from '../lib/account-sessions-client';
import { SESSION_REVOKED_EVENT, SESSION_REVOKED_MESSAGE } from '../lib/account-sessions.mjs';

type Session={appearance?:SharedAvatar;kind:'guest'|'unverified'|'unregistered'|'member';account?:{id:string;name:string;email:string;phone:string;provider:string;createdAt:number;role:'admin'|'member'};membership?:{plan:'free'|'plus'|'pro';expiresAt:number};identity?:{name:string;email:string;phone:string;provider:string};data?:AppRecords;revision?:number;updatedAt?:number};
export type AccountMode='login'|'register'|'account'|'reset'|'plans';
type SyncStatus='guest'|'saved'|'saving'|'pending'|'error'|'conflict';
type AccountContextType={appearance:ProfileAppearance;applyProfileAvatar:(profile:AvatarProfile)=>void;saveProfileAvatar:(id:string|null)=>Promise<void>;authReady:boolean;authBusy:boolean;authAction:(action:()=>Promise<unknown>)=>Promise<void>;refreshAuthentication:()=>Promise<void>;accountScreen:AccountMode|null;closeAccount:()=>void;connectionError:string;retrySession:()=>Promise<void>;session:Session;isMember:boolean;status:SyncStatus;error:string;lastSaved:number;flush:()=>Promise<void>;membershipPlan:'Plus'|'Pro';navigate:(mode?:AccountMode,plan?:'Plus'|'Pro')=>Promise<void>;logout:()=>Promise<void>;register:(name:string,importGuest:boolean)=>Promise<void>;uploadAvatar:(dataUrl:string)=>Promise<string>;resolveConflict:(keepLocal:boolean)=>Promise<void>;exportData:()=>void};
const AccountContext=createContext<AccountContextType|null>(null);
export function useOptionalAccount(){return useContext(AccountContext);}
export function useAccount(){const value=useContext(AccountContext);if(!value)throw new Error('AccountProvider is required');return value;}
async function api(path:string,options:RequestInit={}) {
  const response=await fetch(path,{signal:AbortSignal.timeout(12000),...options,credentials:'same-origin',cache:'no-store',headers:{'X-TTL-Request':'1',...options.headers}});
  const body=await response.json().catch(()=>({error:'Không nhận được phản hồi hợp lệ.'}));
  if(isRevokedReply(response.status,body)) announceRevoked();
  if(!response.ok) throw Object.assign(new Error(body.error||'Chưa kết nối được tài khoản.'),{status:response.status,body});
  return body;
}
export function AccountProvider({children,initialOpen=false}:{children:ReactNode;initialOpen?:boolean}) {
  const [authReady,setAuthReady]=useState(false),[authBusy,setAuthBusy]=useState(false);
  const authOperations=useRef(0),appliedIdentity=useRef('initial'),authQueue=useRef<Promise<void>>(Promise.resolve());
  const [accountScreen,setAccountScreen]=useState<AccountMode|null>(initialOpen?'login':null);
  const [membershipPlan,setMembershipPlan]=useState<'Plus'|'Pro'>('Plus');
  const [connectionError,setConnectionError]=useState('');
  const requestNumber=useRef(0),returnFocus=useRef<HTMLElement|null>(null);
  const [session,setSession]=useState<Session|null>(null),[loadingError,setLoadingError]=useState(''),[generation,setGeneration]=useState(0);
  const [status,setStatus]=useState<SyncStatus>('guest'),[error,setError]=useState(''),[lastSaved,setLastSaved]=useState(0);
  const revision=useRef(0),pending=useRef<Record<string,string|null>>({}),base=useRef<AppRecords>({}),inflight=useRef<Promise<void>|null>(null),timer=useRef<ReturnType<typeof setTimeout>|null>(null),member=useRef(false),accountId=useRef(''),conflict=useRef<{data:AppRecords;revision:number}|null>(null);
  const tab=useRef('');
  const [storedAppearance,setStoredAppearance]=useState<ProfileAppearance>({avatar:'',frame:'none'});
  const [sharedAvatar,setSharedAvatar]=useState<(SharedAvatar&{owner:string})|null>(null);
  const sharedRef=useRef(sharedAvatar);sharedRef.current=sharedAvatar;
  const adminRef=useRef(false);
  const appearance:ProfileAppearance={avatar:session?.kind==='member'&&sharedAvatar&&sharedAvatar.owner===session.account?.id&&sharedAvatar.canonical?sharedAvatar.avatar:storedAppearance.avatar,frame:storedAppearance.frame};
  const applyProfileAvatar=useCallback((profile:AvatarProfile)=>{
    const owner=accountId.current;if(!member.current||profile.account_id!==owner)return;
    const next={...sharedAvatarFor(profile,readStoredProfileAppearance(appStorage).avatar),owner};
    setSharedAvatar(current=>current?.owner===owner&&(current.profileVersion>next.profileVersion||current.avatar===next.avatar&&current.version===next.version&&current.profileVersion===next.profileVersion&&current.canonical===next.canonical)?current:next);
  },[]);
  const saveProfileAvatar=async(id:string|null)=>{
    const owner=accountId.current;if(!member.current||!owner)throw new Error('Đăng nhập để lưu ảnh đại diện.');
    const expected=sharedRef.current?.owner===owner?sharedRef.current.profileVersion:0;
    const result=await api('/api/community/avatar',{method:'PUT',headers:{'Content-Type':'application/json','X-TTL-Account':owner},body:JSON.stringify({avatarId:id,expected})});
    if(accountId.current!==owner||!member.current)throw new Error('Phiên tài khoản đã thay đổi.');
    applyProfileAvatar(result.profile);
  };
  useEffect(()=>subscribeAppStorage(key=>{if(key==='ttl-os-user-profile')setStoredAppearance(readStoredProfileAppearance(appStorage,adminRef.current));}),[]);
  const [recoveries,setRecoveries]=useState<Array<{tab:string;updatedAt:number;changes:Record<string,string|null>}>>([]);
  const persistPending=()=>{if(!member.current||!tab.current)return true;try{savePending(localStorage,accountId.current,tab.current,revision.current,base.current,pending.current);return true;}catch{setError('Bản dự phòng trên máy chưa lưu được. Hãy xuất dữ liệu trước khi đóng trang.');setStatus('error');return false;}};
  const installSession=(next:Session)=>{
    member.current=next.kind==='member';accountId.current=next.account?.id||'';revision.current=next.revision||0;pending.current={};base.current=next.data||{};conflict.current=null;
    let data=member.current?next.data||{}:readGuestRecords();let restored=false,hasConflict=false,restoreWarning="";
    if(member.current){try{tab.current=pendingTab(sessionStorage);const draft=readPending(localStorage,accountId.current,tab.current);if(draft){const result=recoverPending(data,draft);data=result.data;pending.current=result.changes as Record<string,string|null>;restored=Object.keys(result.changes).length>0;hasConflict=result.conflicts.length>0;if(hasConflict){conflict.current={data:next.data||{},revision:next.revision||0};base.current={...next.data,...draft.base};}savePending(localStorage,accountId.current,tab.current,revision.current,base.current,pending.current);}setRecoveries(listPending(localStorage,accountId.current).filter((d:{tab:string})=>d.tab!==tab.current));}catch{restoreWarning='Chưa đọc được bản chờ lưu trên thiết bị. Hãy xuất dữ liệu trước khi đóng trang.';}}else setRecoveries([]);
    configureAppStorage(member.current?'member':'guest',data);
    adminRef.current=next.account?.role==='admin';
    const stored=readStoredProfileAppearance(appStorage,adminRef.current);setStoredAppearance(stored);
    setSharedAvatar(member.current?{...(next.appearance||{avatar:stored.avatar,version:0,profileVersion:0,canonical:false}),owner:accountId.current}:null);
    setSession(next);setStatus(hasConflict?'conflict':restoreWarning?'error':restored?'pending':member.current?'saved':'guest');setError(hasConflict?'Bản chờ lưu trên máy khác bản tài khoản. Hãy chọn bản muốn giữ.':restoreWarning);
    if(restored&&!hasConflict){if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>void flushRef.current().catch(()=>{}),900);}setLastSaved(next.updatedAt||0);setLoadingError('');setGeneration(n=>n+1);
  };
  const load=async()=>{
    const request=++requestNumber.current;
    try{const next=await api('/api/account/session');if(request!==requestNumber.current)return;installSession(next);setConnectionError('');}
    catch(e){if(request!==requestNumber.current)return;const message=e instanceof Error&&e.name!=='TimeoutError'?e.message:'Kết nối tài khoản đang chậm. Bạn có thể xem thử và kết nối lại sau.';setLoadingError(message);setConnectionError(message);}
  };
  const enterGuest=()=>{requestNumber.current++;installSession({kind:'guest'});};
  const closeAccount=()=>{setAccountScreen(null);if(window.location.pathname==='/tai-khoan')window.history.replaceState({},'','/');requestAnimationFrame(()=>returnFocus.current?.focus());};
  const refreshAuthentication=async(force=true)=>{
    const work=async()=>{
      const auth=await browserAuth();setAuthReady(!!auth);
      const user=auth?.currentUser||null;
      const key=user?`${user.uid}:${user.emailVerified}`:'guest';
      if(member.current && key!==appliedIdentity.current && Object.keys(pending.current).length) throw new Error('Phiên đăng nhập đã thay đổi khi còn dữ liệu chưa lưu. Hãy xuất bản dự phòng trước khi mở tài khoản khác.');
      if(force && member.current && Object.keys(pending.current).length) await flushRef.current();
      if(member.current && key!==appliedIdentity.current) setSession(null);
      if(user) await api('/api/account/auth-session',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({idToken:await user.getIdToken()})});
      else await api('/api/account/auth-session',{method:'DELETE'});
      if(force||key!==appliedIdentity.current){appliedIdentity.current=key;await load();}
    };
    const next=authQueue.current.catch(()=>{}).then(work);authQueue.current=next;await next;
  };
  const bridgeRef=useRef(refreshAuthentication);bridgeRef.current=refreshAuthentication;
  useEffect(()=>{
    let disposed=false,unsubscribe:(()=>void)|null=null;
    const failed=(failure:unknown)=>{if(disposed)return;const message=authErrorMessage(failure);setLoadingError(message);setConnectionError(message);};
    void (async()=>{
      const auth=await browserAuth();if(disposed)return;setAuthReady(!!auth);
      if(!auth){await bridgeRef.current(false);return;}
      unsubscribe=await observeIdentity(()=>{if(!disposed&&!authOperations.current)void bridgeRef.current(false).catch(failed);});
      if(disposed)unsubscribe?.();
    })().catch(failed);
    return()=>{disposed=true;unsubscribe?.();};
  },[]);
  const authAction=async(action:()=>Promise<unknown>)=>{
    setAuthBusy(true);authOperations.current++;
    let failure:unknown;
    try {await action();} catch(error){failure=error;}
    try {await refreshAuthentication(false);} catch(error){failure ||= error;}
    finally {authOperations.current--;setAuthBusy(false);}
    if(failure){setLoadingError(authErrorMessage(failure));throw new Error(authErrorMessage(failure));}
  };
  const flush=async():Promise<void>=>{
    if(!member.current||!Object.keys(pending.current).length)return;
    if(conflict.current)throw new Error('Hãy chọn cách xử lý phiên bản dữ liệu.');
    if(inflight.current){await inflight.current;if(Object.keys(pending.current).length)await flush();return;}
    if(timer.current)clearTimeout(timer.current);
    const changes={...pending.current};setStatus('saving');setError('');
    const run=(async()=>{
      try{
        const requestOwner=accountId.current;
        const result=await api('/api/account/data',{method:'PUT',headers:{'Content-Type':'application/json','X-TTL-Account':requestOwner},body:JSON.stringify({revision:revision.current,changes})});
        revision.current=result.revision;base.current=result.data;acknowledgeLifeConsent(accountId.current,result.data);
        if(result.membership)setSession(current=>current?.kind==='member'&&current.account?.id===requestOwner?{...current,membership:result.membership}:current);
        const local=currentRecords();
        for(const key of Object.keys(changes)) {
          if((local[key]??null)===changes[key]){if(result.data[key]===undefined)delete local[key];else local[key]=result.data[key];}
        }
        configureAppStorage('member',local);
        pending.current={};
        for(const key of new Set([...Object.keys(local),...Object.keys(result.data)]))if((local[key]??null)!==(result.data[key]??null))pending.current[key]=local[key]??null;
        const backedUp=persistPending();setLastSaved(result.updatedAt);if(backedUp)setStatus(Object.keys(pending.current).length?'pending':'saved');
      }catch(e){const failure=e as Error&{status?:number;body?:{data:AppRecords;revision:number}};
        if(failure.status===409&&failure.body){conflict.current=failure.body;setStatus('conflict');}else setStatus('error');
        setError(failure.message);throw e;
      }
    })();inflight.current=run;
    try{await run;}finally{inflight.current=null;}
    if(Object.keys(pending.current).length)await flush();
  };
  const flushRef=useRef(flush);flushRef.current=flush;
  useEffect(()=>subscribeAppStorage((key,value)=>{
    if(!member.current)return;
    if(!inflight.current&&(base.current[key]??null)===value)delete pending.current[key];else pending.current[key]=value;
    const backedUp=persistPending();
    if(!Object.keys(pending.current).length){setStatus('saved');return;}
    if(!conflict.current&&backedUp)setStatus('pending');
    if(timer.current)clearTimeout(timer.current);
    timer.current=setTimeout(()=>{void flushRef.current().catch(()=>{});},900);
  }),[]);
  useEffect(()=>{
    const before=(event:BeforeUnloadEvent)=>{if(member.current&&Object.keys(pending.current).length){event.preventDefault();event.returnValue='';}};
    const retry=()=>{if(document.visibilityState!=='visible')return;void flushRef.current().catch(()=>{});const owner=accountId.current;if(member.current&&owner)void api('/api/community/avatar').then(result=>{if(accountId.current===owner&&result.profile)applyProfileAvatar(result.profile);}).catch(()=>{});};
    const restore=(event:PageTransitionEvent)=>{if(event.persisted){setSession(null);void bridgeRef.current().catch(()=>setLoadingError('Hãy kết nối lại tài khoản.'));}};
    const storageError=()=>setError('Trình duyệt chưa lưu được dữ liệu xem thử. Hãy xuất bản dự phòng trước khi đóng trang.');
    const storageRecovered=()=>{if(!member.current)setError('');};
    window.addEventListener('ttl-storage-error',storageError);window.addEventListener('ttl-storage-recovered',storageRecovered);
    window.addEventListener('pageshow',restore);
    window.addEventListener('beforeunload',before);window.addEventListener('online',retry);document.addEventListener('visibilitychange',retry);
    return()=>{window.removeEventListener('ttl-storage-error',storageError);window.removeEventListener('ttl-storage-recovered',storageRecovered);window.removeEventListener('pageshow',restore);window.removeEventListener('beforeunload',before);window.removeEventListener('online',retry);document.removeEventListener('visibilitychange',retry);if(timer.current)clearTimeout(timer.current);};
  },[]);
  const uploadAvatar=async(dataUrl:string)=>{
    if(!member.current||!dataUrl.startsWith('data:'))return dataUrl;
    const blob=await (await fetch(dataUrl)).blob(),form=new FormData();form.append('file',blob,'avatar');
    return (await api('/api/account/avatar',{method:'POST',headers:{'X-TTL-Account':accountId.current},body:form})).url as string;
  };
  const register=async(name:string,importGuest:boolean)=>{
    const guest=importGuest?readGuestRecords():{};
    const oldProfile=JSON.parse(guest['ttl-os-user-profile']||'{}');
    const oldWallpaper=restoreHomeWallpaper(guest[HOME_WALLPAPER_KEY]);
    const transfer={...guest};
    if(transfer['ttl-os-user-profile'])transfer['ttl-os-user-profile']=JSON.stringify({...oldProfile,avatar:''});
    if(transfer[HOME_WALLPAPER_KEY])transfer[HOME_WALLPAPER_KEY]=JSON.stringify({preset:oldWallpaper.preset==='photo'?'default':oldWallpaper.preset,photo:null});
    const next=await api('/api/account/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,data:transfer})});
    let transferError='';
    if(importGuest&&next.account?.id){try{copyGuestLifeDevice(next.account.id);}catch{transferError='Tài khoản đã tạo; bản công cụ trên thiết bị chưa chuyển được. Dữ liệu khách vẫn được giữ.';}}
    installSession(next);
    if(transferError)setError(transferError);
    // Photos are separate files and are uploaded only after the user opts into transfer.
    if(importGuest){try{const old=oldProfile;if(typeof old.avatar==='string'&&old.avatar.startsWith('data:')){const avatar=await uploadAvatar(old.avatar);const profile=JSON.parse(appStorage.getItem('ttl-os-user-profile')||'{}');appStorage.setItem('ttl-os-user-profile',JSON.stringify({...profile,avatar}));await flushRef.current();}}catch{setError('Tài khoản đã tạo; ảnh cũ chưa chuyển được. Bạn có thể chọn lại ảnh trong hồ sơ.');}}
    if(importGuest&&oldWallpaper.photo?.startsWith('data:')){try{const photo=await uploadWallpaperImage(oldWallpaper.photo,next.account?.id);appStorage.setItem(HOME_WALLPAPER_KEY,JSON.stringify({...oldWallpaper,photo}));await flushRef.current();}catch{setError('Tài khoản đã tạo; hình nền cũ chưa chuyển được. Bạn có thể chọn lại ảnh trong Hình nền.');}}
  };
  const navigate=async(mode:AccountMode='account',plan:'Plus'|'Pro'='Plus')=>{if(!accountScreen)returnFocus.current=document.activeElement instanceof HTMLElement?document.activeElement:null;if(mode==='plans')setMembershipPlan(plan);setAccountScreen(mode);};
  const logout=async()=>{await flush();await authAction(logoutIdentity);setAccountScreen('login');};
  const revoking=useRef(false);
  const onRevoked=async()=>{
    if(revoking.current)return;revoking.current=true;
    // Thay đổi chưa gửi được cất lại trên máy để phục hồi sau khi đăng nhập lại; máy này không còn gửi lên được nữa.
    if(timer.current)clearTimeout(timer.current);
    persistPending();pending.current={};
    try{await authAction(logoutIdentity);}catch{/* Lỗi đã hiện ở màn tài khoản. */}
    finally{
      // Chưa thoát hẳn được (mất mạng giữa chừng) thì máy này vẫn chuyển về chế độ khách.
      if(member.current)enterGuest();
      revoking.current=false;setConnectionError(SESSION_REVOKED_MESSAGE);setAccountScreen('login');
    }
  };
  const revokedRef=useRef(onRevoked);useEffect(()=>{revokedRef.current=onRevoked;});
  useEffect(()=>{const handle=()=>void revokedRef.current();window.addEventListener(SESSION_REVOKED_EVENT,handle);return()=>window.removeEventListener(SESSION_REVOKED_EVENT,handle);},[]);
  const resolveConflict=async(keepLocal:boolean)=>{
    const remote=conflict.current;if(!remote)return;
    if(keepLocal){revision.current=remote.revision;base.current=remote.data;conflict.current=null;persistPending();await flush();}
    else {try{acceptRemoteLifeDevice(accountId.current,remote.data,currentRecords());}catch{setError('Chưa thay được bản lưu trên thiết bị. Hãy tải bản dự phòng và thử lại.');return;}pending.current={};conflict.current=null;persistPending();}
    await load();
  };
  const resumeDraft=async(draftTab:string)=>{if(Object.keys(pending.current).length){setError('Hãy lưu hoặc xử lý bản đang mở trước khi phục hồi bản khác.');return;}const draft=readPending(localStorage,accountId.current,draftTab);if(!draft)return;try{savePending(localStorage,accountId.current,tab.current,draft.revision,draft.base,draft.changes);localStorage.removeItem(pendingKey(accountId.current,draftTab));await load();}catch{setError('Chưa phục hồi được. Bản cũ vẫn được giữ trên thiết bị.');}};
  const exportData=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify({app:'Tôi Tự Lập',exportedAt:new Date().toISOString(),data:currentRecords(),deviceTools:readLifeDevice(accountId.current||'guest'),lifeSpaces:exportLifeSpaces(accountId.current||'guest',Object.keys(LIFE_SPACES))},null,2)],{type:'application/json'}));
    const a=document.createElement('a');a.href=url;a.download='toi-tu-lap-du-lieu.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  if(!session)return <main className="os-page"><div className="device-shadow"/><div className="iphone-shell account-loading-shell"><div className="account-loading-content"><img src="/tro-ly-mascot-transparent.webp" alt="Cò Vàng"/><h1>Tôi Tự Lập</h1><p role={loadingError?'alert':'status'}>{loadingError||'Đang mở không gian của bạn…'}</p>{loadingError&&<button className="account-primary" onClick={()=>void refreshAuthentication().catch(()=>{})}>Kết nối lại</button>}<button className="account-link" onClick={enterGuest}>Mở chế độ xem thử</button></div></div></main>;
  return <AccountContext.Provider value={{appearance,applyProfileAvatar,saveProfileAvatar,authReady,authBusy,authAction,refreshAuthentication,accountScreen,closeAccount,connectionError,retrySession:refreshAuthentication,session,isMember:session.kind==='member',status,error,lastSaved,flush,membershipPlan,navigate,logout,register,uploadAvatar,resolveConflict,exportData}}><div key={`${session.account?.id||'guest'}-${generation}`} className="account-app-root">{recoveries.length>0&&<aside className="account-sync-notice" role="status"><CloudOff size={20}/><div><strong>Có bản chờ lưu từ lần mở khác</strong><p>Chỉ phục hồi khi cửa sổ cũ đã đóng. Bản tài khoản vẫn được giữ để đối chiếu.</p>{recoveries.map(d=><button key={d.tab} onClick={()=>void resumeDraft(d.tab)} disabled={status!=='saved'}>Phục hồi {new Date(d.updatedAt).toLocaleString('vi-VN')} · {Object.keys(d.changes).length} nhóm</button>)}<button onClick={()=>setRecoveries([])}>Để sau</button></div></aside>}{children}</div></AccountContext.Provider>;
}
export function AccountSummary(){
  const a=useAccount();
  if(a.isMember){
    const account=a.session.account;
    let displayName=account?.name?.trim()||'Tài khoản của bạn';
    const avatar=a.appearance.avatar;
    try {
      const profile=JSON.parse(appStorage.getItem('ttl-os-user-profile')||'null');
      if(typeof profile?.name==='string'&&profile.name.trim())displayName=profile.name.trim().slice(0,60);
    } catch { /* The account details remain available when local profile storage is unavailable. */ }
    const initials=displayName.split(/\s+/).slice(-2).map(word=>word[0]).join('').toLocaleUpperCase('vi-VN');
    const contact=account?.email||account?.phone||'Thông tin tài khoản riêng tư';
    const provider=account?.provider==='google.com'?'Google':account?.provider==='phone'?'Số điện thoại':'Email';
    const savedDate=new Date(a.lastSaved);
    const two=(value:number)=>String(value).padStart(2,'0');
    const savedAt=a.lastSaved>0?`${two(savedDate.getHours())}:${two(savedDate.getMinutes())}, ${two(savedDate.getDate())}/${two(savedDate.getMonth()+1)}`:'Chưa có';
    const sync=a.status==='saved'?{title:'Đã đồng bộ',detail:'Hồ sơ và nội dung riêng đã được lưu vào tài khoản.',Icon:CloudCheck}
      :a.status==='saving'?{title:'Đang đồng bộ',detail:'Ứng dụng đang lưu những thay đổi mới.',Icon:RefreshCw}
      :a.status==='pending'?{title:'Đang chờ đồng bộ',detail:'Có thay đổi đang chờ lưu vào tài khoản.',Icon:RefreshCw}
      :a.status==='conflict'?{title:'Cần xử lý đồng bộ',detail:'Có thay đổi ở một phiên khác. Hãy kiểm tra thông báo đồng bộ.',Icon:CloudOff}
      :{title:'Chưa đồng bộ',detail:'Thay đổi mới chưa được lưu. Hãy kiểm tra kết nối.',Icon:CloudOff};
    // Thẻ vàng như thẻ trong ví (mẫu 3): tên, liên hệ, cách đăng nhập, lần lưu gần nhất và trạng thái đồng bộ.
    return <section className={`account-summary is-member sync-${a.status}`} aria-label="Tài khoản và trạng thái đồng bộ">
      <div className="account-pass">
        <div className="account-pass-head"><span className="account-pass-brand">Tôi Tự Lập</span><span className="account-pass-tags">{account?.role==='admin'&&<span className="account-pass-tag">Admin</span>}<span className="account-pass-tag"><BadgeCheck size={15} aria-hidden="true"/>Đã xác minh</span></span></div>
        <div className="account-summary-identity"><span className="account-summary-monogram" aria-hidden="true"><AvatarPhoto src={avatar}>{initials}</AvatarPhoto></span><div><strong>{displayName}</strong><span title={contact}>{contact}</span></div></div>
        <dl className="account-pass-fields"><div><dt>Đăng nhập</dt><dd>{provider}</dd></div><div><dt>Lưu gần nhất</dt><dd>{savedAt}</dd></div><div><dt>Trạng thái</dt><dd><span role="status">{sync.title}</span></dd></div></dl>
      </div>
      {a.status!=='saved'&&<p className="account-summary-detail"><sync.Icon size={16} aria-hidden="true"/><span>{sync.detail}</span></p>}
      <button className="account-summary-manage" type="button" onClick={()=>void a.navigate('account')}><span>Quản lý tài khoản</span><ChevronRight size={18} aria-hidden="true"/></button>
    </section>;
  }
  // Đang xem thử (mẫu 2): dải vàng có Cò Vàng ló đầu, nút Đăng nhập vàng của app.
  return <section className="account-summary is-guest" aria-label="Trạng thái tài khoản">
    <div className="account-summary-band" aria-hidden="true"><span>Tôi Tự Lập</span>
      {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò Vàng nhỏ có sẵn trong app */}
      <img src="/island-co-vang.webp" alt="" width={120} height={120} decoding="async" draggable={false}/></div>
    <div className="account-summary-body"><strong>Bạn đang xem thử</strong><small>Đăng nhập để lưu và tiếp tục trên thiết bị khác.</small>
      <div className="account-summary-actions"><button className="account-primary" onClick={()=>void a.navigate('login')}>Đăng nhập</button><button className="account-secondary" onClick={()=>void a.navigate('register')}>Đăng ký</button></div>
    </div>
  </section>;
}
export function AccountSyncNotice(){const a=useAccount();if(!a.isMember)return a.error?<aside className="account-sync-notice" role="alert"><CloudOff size={20}/><div><strong>Chưa lưu được dữ liệu xem thử</strong><p>{a.error}</p><button onClick={a.exportData}><Download size={14}/>Xuất bản dự phòng</button></div></aside>:null;if(!['error','conflict'].includes(a.status))return null;return <aside className="account-sync-notice" role="alert"><CloudOff size={20}/><div><strong>{a.status==='conflict'?'Có thay đổi ở phiên khác':'Chưa đồng bộ được'}</strong><p>{a.error} Thay đổi hiện tại chưa bị xóa.</p>{a.status==='conflict'?<><p>Chọn bản tài khoản sẽ bỏ thay đổi chưa đồng bộ. Chọn lưu phiên này sẽ thay thế các nhóm dữ liệu bạn vừa sửa.</p><button onClick={()=>void a.resolveConflict(false).catch(()=>{})}>Dùng bản tài khoản</button><button onClick={()=>void a.resolveConflict(true).catch(()=>{})}>Lưu thay đổi phiên này</button></>:<button onClick={()=>void a.flush().catch(()=>{})}><RefreshCw size={14}/>Thử lại</button>}<button onClick={a.exportData}><Download size={14}/>Xuất bản dự phòng</button></div></aside>;}

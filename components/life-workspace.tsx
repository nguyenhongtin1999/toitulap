'use client';
import {createContext,useContext,useEffect,useRef,useState,type ReactNode} from 'react';
import {CloudCheck,CloudOff,LockKeyhole,ChevronDown} from 'lucide-react';
import {useAccount} from './account-provider';
import {emptyPets} from '../lib/pet-care.mjs';
import {emptyMoving} from '../lib/moving';
import {emptyPapers} from '../lib/papers-os.mjs';
import {migrateClothing,prepareClothingWrite} from '../lib/wardrobe-domain.mjs';
import {keepWardrobeLegacyBackup,wardrobeBackupKey} from '../lib/wardrobe-migration.mjs';
import {CLOTHING_PIECES} from '../content/clothing-catalog';
import {emptyClothing} from '../lib/clothing-records.mjs';
import {emptyShopping,emptyFinance,emptyDiary,emptyPantry} from '../lib/everyday';
import {normalizeRecords} from '../lib/account-data.mjs';
import {appStorage,currentRecords,subscribeAppStorage} from '../lib/app-storage';
import {emptyPacking,emptyWriting,emptyHome,emptyReading,LIFE_KEYS,LIFE_CONSENT,type LifeValues,type LifeGroup} from '../lib/life-tools';
import {validLifeRecord} from '../lib/life-records.mjs';
import {pickLifeCopy,readLifeDevice,readLifeDeviceGroup,writeLifeDeviceGroup} from '../lib/life-device';
import {withActivity} from '../lib/day-activity.mjs';
import {walletFinanceView} from '../lib/wallet-ledger.mjs';
import {GarmentImages} from './garment-images';
import {isSampleMessage,withoutSampleDraft} from '../lib/sample-defaults';
type Consent=Record<LifeGroup,boolean>&{version:1;updatedAt:number};
const initial=():LifeValues=>({packing:emptyPacking(),writing:emptyWriting(),home:emptyHome(),guides:emptyReading(),shopping:emptyShopping(),finance:emptyFinance(),diary:emptyDiary(),pantry:emptyPantry(),moving:emptyMoving(),papers:emptyPapers() as LifeValues['papers'],clothing:emptyClothing() as LifeValues['clothing'],pets:emptyPets()});
const initialConsent=():Consent=>({version:1,updatedAt:0,packing:false,writing:false,home:false,guides:false,shopping:false,finance:false,diary:false,pantry:false,moving:false,papers:false,clothing:false,pets:false});
type Conflicts=Partial<LifeValues>;
type Context={recovery:Partial<Record<LifeGroup,unknown>>;conflicts:Conflicts;resolve:(group:LifeGroup,local:boolean)=>void;reload:(group:LifeGroup)=>LifeValues|null;values:LifeValues;ready:boolean;localError:string;activityError:string;consent:Consent;/** `value` là bản mới, hoặc hàm nhận bản đang lưu lúc này rồi trả về bản mới (trả về null thì thôi, không lưu). */set:<G extends LifeGroup>(group:G,value:LifeValues[G]|((now:LifeValues[G])=>LifeValues[G]|null),options?:{track?:boolean;base?:LifeValues[G]})=>boolean;sync:(group:LifeGroup,on:boolean)=>void};
const LifeContext=createContext<Context|null>(null);
export function useLife(){const c=useContext(LifeContext);if(!c)throw new Error('LifeWorkspace missing');return c;}
export function LifeWorkspaceProvider({children}:{children:ReactNode}){
 const account=useAccount(),owner=account.isMember?account.session.account!.id:'guest';
 const [values,setValues]=useState(initial),[consent,setConsent]=useState(initialConsent),[ready,setReady]=useState(false),[localError,setLocalError]=useState(''),[conflicts,setConflicts]=useState<Conflicts>({});
 const [recovery,setRecovery]=useState<Partial<Record<LifeGroup,unknown>>>({}),recoveryRef=useRef<Partial<Record<LifeGroup,unknown>>>({});
 const [activityError,setActivityError]=useState(''),loadedOwner=useRef<string|null>(null);
 const clothingLegacy=useRef<unknown>(null);
 const current=useRef(values),privacy=useRef(consent),blocked=useRef<Conflicts>({}),baseline=useRef<Record<string,unknown>>({}),financeSource=useRef<LifeValues['finance']|null>(null);
 useEffect(()=>{
  const local=readLifeDevice(owner),next=initial(),different:Conflicts={},invalid:Partial<Record<LifeGroup,unknown>>={};baseline.current=local;financeSource.current=null;clothingLegacy.current=null;let pref=initialConsent();
  try{const c=JSON.parse(appStorage.getItem(LIFE_CONSENT)||'null');if(validLifeRecord(LIFE_CONSENT,c))pref={...initialConsent(),...c};}catch{}
  if(account.isMember&&validLifeRecord(LIFE_CONSENT,local._consent))pref={...initialConsent(),...local._consent as Consent};
  for(const group of Object.keys(LIFE_KEYS) as LifeGroup[]){
   const key=LIFE_KEYS[group];let cloud=null;try{cloud=JSON.parse(appStorage.getItem(key)||'null');}catch{}
   let onDevice=local[group];
   // Tin nhắn mẫu app từng tự chép vào Bản nháp không phải của người dùng: đọc cả hai bản như chưa có nháp.
   if(group==='writing'){cloud=withoutSampleDraft(cloud);onDevice=withoutSampleDraft(onDevice);}
   const hasCloud=account.isMember&&pref[group]&&validLifeRecord(key,cloud);
   let newer='cloud';
   if(hasCloud&&validLifeRecord(key,onDevice)&&JSON.stringify(cloud)!==JSON.stringify(onDevice)){
    const shown=(value:unknown)=>JSON.stringify(group==='finance'?walletFinanceView(value):group==='clothing'?migrateClothing(value):value);
    newer=shown(cloud)===shown(onDevice)?'cloud':pickLifeCopy(owner,group,local[group],cloud);
    if(newer==='ask')Object.assign(different,{[group]:cloud});
    else if(newer==='cloud'){try{writeLifeDeviceGroup(owner,group,cloud);baseline.current={...baseline.current,[group]:cloud};}catch{/* Bản trên máy còn cũ, lần mở sau lấy lại. */}}
   }
   const candidate=hasCloud&&!different[group]&&newer==='cloud'?cloud:onDevice;
   if(candidate!==undefined&&candidate!==null&&!validLifeRecord(key,candidate))invalid[group]=candidate;
   if(account.isMember&&pref[group]&&cloud!==null&&!validLifeRecord(key,cloud))invalid[group]={device:onDevice,account:cloud};
   if(validLifeRecord(key,candidate)){if(group==='finance')financeSource.current=candidate;const readable=group==='clothing'?migrateClothing(candidate):group==='finance'?walletFinanceView(candidate):candidate;if(group==='clothing'&&(candidate as {version:number}).version===1)clothingLegacy.current=candidate;if(validLifeRecord(key,readable))Object.assign(next,{[group]:readable});else invalid[group]=candidate;}
  }
  // A one-time, non-destructive migration keeps prior tool drafts available.
  if(!next.writing.updatedAt){try{const old=JSON.parse(appStorage.getItem('ttl-os-tool-state')||'{}');if(typeof old.messageDraft==='string'&&old.messageDraft.trim()&&!isSampleMessage(old.messageDraft)){next.writing={...next.writing,scenario:['roommate','landlord','work','decline'].includes(old.messageType)?old.messageType:'roommate',draft:old.messageDraft.slice(0,3000),updatedAt:Date.now()};}}catch{}}
  recoveryRef.current=invalid;setRecovery(invalid);current.current=next;privacy.current=pref;blocked.current=different;loadedOwner.current=owner;setConflicts(different);setValues(next);setConsent(pref);setActivityError('');setReady(true);
 },[owner,account.isMember]);
 const persist=(next:LifeValues,group:LifeGroup,force=false)=>{try{if(group==='clothing')keepWardrobeLegacyBackup(owner,clothingLegacy.current);writeLifeDeviceGroup(owner,group,next[group],force?undefined:{value:baseline.current[group]});baseline.current={...baseline.current,[group]:next[group]};if(group==='finance')financeSource.current=next.finance;if(group==='clothing')clothingLegacy.current=null;current.current=next;setValues(next);setLocalError('');return true;}catch(error){setLocalError(error instanceof Error&&error.message.startsWith('Công cụ')||error instanceof Error&&error.message.startsWith('Chưa đọc')?error.message:'Thiết bị chưa lưu được. Giữ bản đang chỉnh và thử lại hoặc tải bản sao.');return false;}};
 const reload=(group:LifeGroup):LifeValues|null=>{
  if(!ready||loadedOwner.current!==owner){setLocalError('Đang mở dữ liệu của bạn. Thử tải lại khi bản đã mở.');return null;}
  if(blocked.current[group]){setLocalError('Hãy chọn bản trên thiết bị hoặc bản tài khoản trước khi tải lại.');return null;}
  try{
   let fallback:LifeValues[LifeGroup]=initial()[group];
   if(account.isMember&&privacy.current[group]){const cloud=JSON.parse(appStorage.getItem(LIFE_KEYS[group])||'null');if(validLifeRecord(LIFE_KEYS[group],cloud))fallback=cloud;}
   const loaded=readLifeDeviceGroup(owner,group,fallback),next={...current.current,[group]:group==='clothing'?migrateClothing(loaded.value):group==='finance'?walletFinanceView(loaded.value):group==='writing'?withoutSampleDraft(loaded.value):loaded.value} as LifeValues;
   if(group==='finance')financeSource.current=loaded.value as LifeValues['finance'];if(group==='clothing'&&(loaded.value as {version:number}).version===1)clothingLegacy.current=loaded.value;if(!validLifeRecord(LIFE_KEYS[group],next[group]))throw Error('Bản đã chuyển vượt dung lượng. Bản gốc vẫn được giữ để xuất và kiểm tra.');
   const recoveryNext={...recoveryRef.current};delete recoveryNext[group];recoveryRef.current=recoveryNext;setRecovery(recoveryNext);
   baseline.current={...baseline.current,[group]:loaded.stored};current.current=next;setValues(next);setLocalError('');return next;
  }catch(error){setLocalError(error instanceof Error?error.message:'Chưa đọc được bản công cụ. Nội dung đang nhập vẫn được giữ.');return null;}
 };
 const set=<G extends LifeGroup>(group:G,given:LifeValues[G]|((now:LifeValues[G])=>LifeValues[G]|null),options?:{track?:boolean;base?:LifeValues[G]})=>{
  if(!ready||loadedOwner.current!==owner){setLocalError('Đang mở dữ liệu của bạn. Thử lưu lại khi bản đã mở.');return false;}
  if(blocked.current[group]){setLocalError('Hãy chọn bản trên thiết bị hoặc bản tài khoản trước khi sửa.');return false;}
  if(Object.hasOwn(recoveryRef.current,group)){setLocalError('Bản dữ liệu gốc chưa đọc được. Tải bản gốc trong Lưu trữ và sao lưu để kiểm tra; chưa ghi đè thành bản rỗng.');return false;}
  const made=typeof given==='function'?given(current.current[group]):given;if(!made)return false;let incoming:LifeValues[G]=made;
  if(options?.base&&JSON.stringify(current.current[group])!==JSON.stringify(options.base)){setLocalError('Công cụ đã đổi sau khi mở bản xem trước. Nội dung đang nhập được giữ; xem lại bản mới trước khi lưu.');return false;}
  if(group==='clothing'){
   if(current.current.clothing.version===2&&(incoming as {version:number}).version!==2){setLocalError('Tủ đang dùng dữ liệu mới. Tải lại trước khi sửa.');return false;}
   try{const c=incoming as LifeValues['clothing'];incoming=prepareClothingWrite(current.current.clothing,c,[...CLOTHING_PIECES,...(c.personal||[])]) as LifeValues[G];}catch(e){setLocalError(e instanceof Error?e.message:'Chưa cập nhật được tủ.');return false;}
  }
  if(!validLifeRecord(LIFE_KEYS[group],incoming)){setLocalError('Dữ liệu chưa đúng định dạng hoặc quá dài. Hãy kiểm tra lại.');return false;}
  const tracked=options?.track===false?{value:incoming,issue:''}:withActivity(group,current.current[group],incoming,Date.now());
  let value=tracked.value as LifeValues[G],activityIssue=tracked.issue;
  if(!validLifeRecord(LIFE_KEYS[group],value)){const old=(current.current[group] as {activity?:unknown}).activity;value={...incoming,...(old?{activity:old}:{})} as LifeValues[G];activityIssue='Thay đổi đã lưu; lần này Nhật ký chưa ghi được vì dung lượng công cụ. Tải bản sao và kiểm tra bản ghi không cần trong Nhật ký.';}
  if(!validLifeRecord(LIFE_KEYS[group],value)){setLocalError('Dung lượng công cụ chưa đủ. Bản đang chỉnh vẫn được giữ.');return false;}
  try{normalizeRecords(Object.fromEntries(Object.entries({...current.current,[group]:value}).map(([g,v])=>[LIFE_KEYS[g as LifeGroup],JSON.stringify(v)])));}catch{setLocalError('Dung lượng công cụ đã đầy. Hãy xuất và dọn bớt dữ liệu.');return false;}
  if(account.isMember&&privacy.current[group]){try{normalizeRecords({...currentRecords(),[LIFE_KEYS[group]]:JSON.stringify(value)});}catch{setLocalError('Dung lượng tài khoản đã đầy. Hãy xuất dữ liệu và dọn bớt một nhóm trước.');return false;}}
  const durable=persist({...current.current,[group]:value},group);
  if(!durable)return false;
  setActivityError(activityIssue);
  if(account.isMember&&privacy.current[group])appStorage.setItem(LIFE_KEYS[group],JSON.stringify(value));
  return durable;
 };
 const sync=(group:LifeGroup,on:boolean)=>{
  if(!account.isMember)return;
  if(Object.hasOwn(recoveryRef.current,group)){setLocalError('Tải và kiểm tra bản gốc trước khi đổi phạm vi lưu.');return;}
  const next={...privacy.current,[group]:on,updatedAt:Date.now()};
  const syncValue=group==='finance'?(financeSource.current||current.current.finance):current.current[group];
  const proposed:Record<string,string>={...currentRecords(),[LIFE_CONSENT]:JSON.stringify(next)};if(on)proposed[LIFE_KEYS[group]]=JSON.stringify(syncValue);else delete proposed[LIFE_KEYS[group]];
  try{normalizeRecords(proposed);if(group==='clothing'&&on)keepWardrobeLegacyBackup(owner,clothingLegacy.current);}catch{setLocalError('Dung lượng tài khoản chưa đủ. Tải bản sao và dọn bớt dữ liệu trước khi bật đồng bộ.');return;}
  privacy.current=next;setConsent(next);
  try{writeLifeDeviceGroup(owner,'_consent',next);}catch{setLocalError('Chưa lưu được lựa chọn đồng bộ trên thiết bị. Hãy giữ trang mở đến khi đồng bộ xong.');}
  appStorage.setItem(LIFE_CONSENT,JSON.stringify(next));
  if(on)appStorage.setItem(LIFE_KEYS[group],JSON.stringify(syncValue));else appStorage.removeItem(LIFE_KEYS[group]);
 };
 const resolve=(group:LifeGroup,keepLocal:boolean)=>{
  const remote=blocked.current[group];if(!remote)return;
  const chosen=keepLocal?current.current[group]:remote,value=group==='clothing'?migrateClothing(chosen):group==='finance'?walletFinanceView(chosen):chosen;if(group==='clothing'&&(chosen as {version:number}).version===1)clothingLegacy.current=chosen;
  if(!validLifeRecord(LIFE_KEYS[group],value)){setLocalError('Bản đã chọn chưa chuyển được. Bản gốc vẫn được giữ.');return;}
  if(!persist({...current.current,[group]:value},group,true))return;
  const remaining={...blocked.current};delete remaining[group];blocked.current=remaining;setConflicts(remaining);
  if(account.isMember&&privacy.current[group])appStorage.setItem(LIFE_KEYS[group],JSON.stringify(value));
 };
 // Máy khác vừa lưu công cụ này vào tài khoản. Bản trên máy vẫn y như lần lưu trước thì nhận bản mới; máy này đã có khác biệt riêng thì để người dùng chọn.
 const adopt=(key:string,value:string|null,before:string|null)=>{
  if(!account.isMember||loadedOwner.current!==owner)return;
  let cloud:unknown=null;try{cloud=JSON.parse(value||'null');}catch{}
  if(key===LIFE_CONSENT){if(validLifeRecord(LIFE_CONSENT,cloud)){const pref={...initialConsent(),...cloud as Consent};privacy.current=pref;setConsent(pref);}return;}
  const group=(Object.keys(LIFE_KEYS) as LifeGroup[]).find(g=>LIFE_KEYS[g]===key);
  if(!group||!privacy.current[group]||Object.hasOwn(recoveryRef.current,group)||!validLifeRecord(key,cloud))return;
  let mine:unknown;try{mine=readLifeDevice(owner)[group];}catch{}
  const unchanged=mine===undefined||JSON.stringify(mine)===before;
  if(!blocked.current[group]&&unchanged){
   const readable=group==='clothing'?migrateClothing(cloud):group==='finance'?walletFinanceView(cloud):cloud;
   if(group==='clothing'&&(cloud as {version:number}).version===1)clothingLegacy.current=cloud;
   if(validLifeRecord(key,readable)&&persist({...current.current,[group]:readable} as LifeValues,group,true)){if(group==='finance')financeSource.current=cloud as LifeValues['finance'];return;}
  }
  const different={...blocked.current,[group]:cloud} as Conflicts;blocked.current=different;setConflicts(different);
 };
 const adoptRef=useRef(adopt);useEffect(()=>{adoptRef.current=adopt;});
 useEffect(()=>subscribeAppStorage((key,value,remote)=>{if(remote)adoptRef.current(key,value,remote.before);}),[]);
 // Differing device/cloud drafts always require a choice; timestamps cannot decide ownership.
 useEffect(()=>{if(!ready)return;if(account.isMember){const pending=readLifeDevice(owner)._consent;if(validLifeRecord(LIFE_CONSENT,pending)){appStorage.setItem(LIFE_CONSENT,JSON.stringify(pending));for(const g of Object.keys(LIFE_KEYS) as LifeGroup[])if(!privacy.current[g])appStorage.removeItem(LIFE_KEYS[g]);}for(const g of Object.keys(LIFE_KEYS) as LifeGroup[])if(privacy.current[g]&&!blocked.current[g]&&!Object.hasOwn(recoveryRef.current,g)){try{if(g==='clothing')keepWardrobeLegacyBackup(owner,clothingLegacy.current);appStorage.setItem(LIFE_KEYS[g],JSON.stringify(g==='finance'?(financeSource.current||current.current.finance):current.current[g]));}catch{setLocalError('Chưa giữ được bản tủ cũ trước khi đồng bộ. Bản gốc vẫn được giữ.');}}}},[ready,owner,account.isMember]);
 const opened=ready&&loadedOwner.current===owner,garments=(values.clothing.personal||[]).flatMap(piece=>piece.photo?[piece.photo]:[]);
 return <LifeContext.Provider value={{recovery,conflicts,resolve,reload,values,ready:opened,localError,activityError,consent,set,sync}}><GarmentImages owner={owner} cloud={account.isMember&&consent.clothing} ready={opened&&!conflicts.clothing&&!Object.hasOwn(recovery,'clothing')} used={garments}>{children}</GarmentImages></LifeContext.Provider>;
}
const names:Record<LifeGroup,string>={pets:'Ảnh thẻ, căn cước, trang cá nhân và liên hệ thú cưng, nhịp chăm, quan sát và cân nặng, kỷ niệm, chi phí và dự tính, bộ chuẩn bị và dặn khi đi vắng',packing:'Danh sách soạn đồ và lịch sử đánh dấu',writing:'Bản nháp tin nhắn',home:'Nhà ở: decor, đồ dùng, dự tính và các bước bạn đánh dấu',guides:'Hướng dẫn đã lưu và ghi chú',shopping:'Danh sách mua sắm và lần đánh dấu mua',finance:'Kế hoạch, bảng tính tiền và lần đánh dấu trả',diary:'Nhịp ngày, câu trả lời, lời nhắc, Nhật ký, cảm xúc và mức sức tự ghi từ Tâm trạng, ghi chú và kế hoạch bạn chọn nhớ',pantry:'Lô thực phẩm, dụng cụ, bữa dự kiến, bản nấu, số phần để dành và lịch sử do bạn ghi; lựa chọn tập mô hình vẫn trên thiết bị',moving:'Chỗ ở, chi phí chuyển phòng và bàn giao',papers:'Tên, nơi cất, ngày, checklist và phiếu theo dõi do bạn ghi',clothing:'Mẻ giặt có tiến độ, hạn hẹn và kiểm tra từng món, hồ sơ máy giặt và việc chăm máy; tên và ảnh món đồ, nhãn, thiết bị, phiên chăm, lần mặc đã xác nhận, từng việc chăm, nơi thường cất, nhóm đồ, tiến độ sắp xếp và cất đồ, nơi đến, outfit đã ghim, bản phối, ngày mặc và ghi chú'};
export function LifeSaveStatus({group,quiet=false}:{group:LifeGroup;quiet?:boolean}){
 const life=useLife(),a=useAccount();const [open,setOpen]=useState(false),[confirm,setConfirm]=useState(false);
 const sync=a.isMember&&life.consent[group];
 const unreadable=Object.hasOwn(life.recovery||{},group);
 let legacyWardrobe='';if(group==='clothing'&&open&&typeof localStorage!=='undefined'){try{legacyWardrobe=localStorage.getItem(wardrobeBackupKey(a.isMember?a.session.account!.id:'guest'))||'';}catch{}}
 const healthy=!unreadable&&life.ready&&!life.conflicts[group]&&!life.localError&&(!sync||a.status==='saved');
 const label=unreadable?'Bản dữ liệu gốc cần kiểm tra':quiet&&healthy?'Lưu trữ & sao lưu':life.conflicts[group]?'Có hai bản cần lựa chọn':!life.ready?'Đang mở bản đã lưu…':life.localError?'Chưa lưu được trên thiết bị':sync?(a.status==='saved'?'Đã lưu trong tài khoản':a.status==='error'||a.status==='conflict'?'Cần kiểm tra đồng bộ':'Đang chờ lưu vào tài khoản'):'Đã lưu trên thiết bị này';
 return <div className="life-save">{life.conflicts[group]&&<div className="life-confirm" role="alert"><strong>Chọn bản bạn muốn tiếp tục</strong><p>Nội dung trên thiết bị khác bản tài khoản. Tải bản sao bên dưới nếu bạn muốn giữ cả hai. Chọn bản tài khoản sẽ thay bản công cụ này trên thiết bị.</p><div className="life-actions"><button className="life-secondary" onClick={()=>life.resolve(group,false)}>Dùng bản tài khoản</button><button className="life-primary" onClick={()=>life.resolve(group,true)}>Lưu bản trên thiết bị</button></div></div>}<button className="life-save-toggle" onClick={()=>setOpen(!open)} aria-expanded={open}>{sync?<CloudCheck size={16}/>:<LockKeyhole size={16}/>}<span role="status">{label}</span><ChevronDown size={15}/></button>{life.localError&&<p role="alert">{life.localError}</p>}{open&&<div className="life-save-detail"><p>{sync?'Bản trên máy giúp giữ thay đổi khi mất mạng. Đợi trạng thái đã lưu trước khi dùng ở thiết bị khác.':(a.isMember?'Bản riêng trên trình duyệt, gắn với tài khoản này. Đăng xuất không xóa bản trên máy. Xóa dữ liệu trình duyệt có thể làm mất bản lưu.':'Bản khách chỉ lưu trên trình duyệt này. Xóa dữ liệu trình duyệt có thể làm mất bản lưu.')}</p>{a.isMember?<><button className="life-secondary" disabled={!!life.conflicts[group]} onClick={()=>setConfirm(true)}>{sync?'Dừng đồng bộ công cụ này':'Lưu công cụ này vào tài khoản'}</button>{confirm&&<div className="life-confirm" role="group" aria-label="Xác nhận phạm vi đồng bộ"><strong>{names[group]}</strong><p>{sync?'Xóa bản của công cụ này khỏi tài khoản khi kết nối được. Bản trên thiết bị này vẫn được giữ.':'Nội dung bạn đã nhập và trạng thái trong công cụ này sẽ được gửi lên tài khoản. Các công cụ khác giữ lựa chọn riêng.'}</p><div className="life-actions"><button className="life-secondary" onClick={()=>setConfirm(false)}>Để sau</button><button className="life-primary" onClick={()=>{life.sync(group,!sync);setConfirm(false);}}>{sync?'Dừng và xóa bản đồng bộ':'Đồng ý đồng bộ'}</button></div></div>}</>:<p>Đăng nhập khi muốn chọn lưu vào tài khoản. Nội dung vẫn dùng được ở chế độ khách.</p>}{legacyWardrobe&&<button className="life-text-button" onClick={()=>{let copy=legacyWardrobe;try{copy=JSON.stringify({app:'Tôi Tự Lập',group:'clothing',data:JSON.parse(legacyWardrobe)},null,2);}catch{}const blob=new Blob([copy],{type:'application/json'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='toi-tu-lap-tu-truoc-cap-nhat.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}>Tải bản tủ trước cập nhật</button>}<button className="life-text-button" onClick={()=>{const blob=new Blob([JSON.stringify({app:'Tôi Tự Lập',group,data:unreadable?life.recovery[group]:life.values[group]},null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const link=document.createElement('a');link.href=url;link.download=`toi-tu-lap-${group}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}}><CloudOff size={14}/> Tải bản sao của công cụ</button></div>}</div>;
}

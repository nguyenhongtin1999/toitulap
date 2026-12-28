import {postPhotos,mediaURL} from './profile-space.ts';
import type {LifeValues,LifeGroup} from './life-tools';
import type {CollectionFolder,CollectionSource} from './collections';
import {resolveCollectionContent,type CollectionContentContext} from './collections-content';
import {nativeCollectionSource,type CollectionNativeRecord} from './collection-native';
import {COLLECTION_APP_NAMES} from './collection-sources.mjs';
import {liveAppId} from './retired-apps.mjs';
import {GUIDES} from '../content/guides';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {LAUNDRY_EDITORIAL_ID, LAUNDRY_EDITORIAL_SAVED_ID, LAUNDRY_EDITORIAL_SOURCE} from './laundry-editorial.ts';

export const SAVED_FILTERS=[['all','Tất cả'],['folders','Bộ sưu tập'],['checklists','Checklist'],['guides','Cẩm nang'],['recipes','Món ăn'],['clothing','Mặc gì'],['private','Ghi chú & tệp'],['explore','Khám phá'],['plans','Bản đã giữ']] as const;
export type SavedCategory=Exclude<typeof SAVED_FILTERS[number][0],'all'|'folders'>;
export type SavedMark={kind:'legacy'|'laundry'|'guide'|'checklist'|'meal'|'look'|'pet'|'community';id:string};
export type SavedPost={id:string;body:string;author_name:string;author_id?:string;author_avatar_version?:number;created_at:number;photos?:string[]};
export type SavedFeed={saved:string[];posts:SavedPost[];next:string|null};
export type SavedLibraryItem={key:string;title:string;subtitle:string;app:string;category:SavedCategory;label:string;source:CollectionSource;image:string;keptAt:number;missing:boolean;folders:{id:string;name:string}[];marks:SavedMark[];postId?:string};
type LegacyEntry={id:string;title:string;note:string;kind:string};
export type SavedLibraryInput={entries:LegacyEntry[];savedIds:string[];folders:CollectionFolder[];records:CollectionNativeRecord[];context:CollectionContentContext;values:Partial<LifeValues>;conflicts?:Partial<Record<LifeGroup,unknown>>;checklists:any;feed?:SavedFeed};
export const savedText=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
export function savedSourceKey(s:CollectionSource,fallback=''){
 return s.refId?[s.kind,s.refId,s.runId||''].join(':'):'local:'+fallback;
}
function classify(s:CollectionSource):SavedCategory{
 if(s.kind==='checklist')return 'checklists';if(s.kind==='guide')return 'guides';
 if(s.kind!=='record')return ['note','file','photo','link'].includes(s.kind)?'private':'plans';
 if(s.refId==='recipe')return 'recipes';if(['clothing-look','clothing-board','clothing-item','clothing-location','clothing-organize','clothing-care'].includes(s.refId||''))return 'clothing';
 if(['media','editorial'].includes(s.refId||''))return 'explore';
 if(s.refId?.endsWith('-guide')||s.refId==='house-plan')return 'guides';
 return ['note','journal','message','coach-thread','pet-memory','paper','dossier','paper-form','paper-draft','laundry-receipt','incident-ticket'].includes(s.refId||'')?'private':'plans';
}
/** Read-only union of explicit saves. A row can belong to several folders; no source is migrated or copied. */
export function buildSavedLibrary(input:SavedLibraryInput):SavedLibraryItem[]{
 const {entries,savedIds,folders,records,context,values:v,checklists,conflicts:b={}}=input,map=new Map<string,SavedLibraryItem>();
 const guides=context.editorialGuides??GUIDES;
 const native=(type:string,id:string)=>records.find(r=>r.refId===type&&r.runId===id);
 const add=(source:CollectionSource,options:Partial<SavedLibraryItem>={},mark?:SavedMark,folder?:CollectionFolder,fallback='')=>{
  if(source.kind==='tool')return;
  const key=options.key||savedSourceKey(source,fallback),old=map.get(key);
  if(old){if(folder&&!old.folders.some(f=>f.id===folder.id))old.folders.push({id:folder.id,name:folder.name});if(mark&&!old.marks.some(m=>m.kind===mark.kind&&m.id===mark.id))old.marks.push(mark);old.keptAt=Math.max(old.keptAt,options.keptAt||0);return;}
  map.set(key,{key,title:source.title,subtitle:'Đã giữ để xem lại',app:'',category:classify(source),label:'Nội dung đã lưu',source,image:source.image||'',keptAt:0,missing:false,...options,folders:folder?[{id:folder.id,name:folder.name}]:[],marks:mark?[mark]:[]});
 };
 const addNative=(type:string,id:string,mark?:SavedMark)=>{const r=native(type,id);if(r)add(nativeCollectionSource(r),{title:r.title,subtitle:r.label,app:r.app,label:r.label,image:r.image||''},mark);};
 // Canonical records are resolved before merging bookmarks, so current titles always win.
 for(const f of folders.filter(f=>!f.deletedAt))for(const item of f.items){
  const view=resolveCollectionContent(item,context),r=item.kind==='record'?native(item.refId,item.runId||''):null;
  const source=item.kind==='record'&&r?nativeCollectionSource(r):item;
  add(source,{title:view.title,subtitle:view.subtitle,app:r?.app||(item.kind==='tool'?liveAppId(item.refId):item.kind==='guide'?'explore':item.kind==='checklist'?'checklist':item.kind==='task'?'tasks':''),label:view.kindLabel,image:view.image,missing:view.missing,keptAt:item.createdAt},undefined,f,f.id+':'+item.id);
 }
 for(const id of new Set(savedIds)){
  if(id.startsWith('app:'))continue;
  const e=entries.find(e=>e.id===id);if(!e)continue;
  if(id===LAUNDRY_EDITORIAL_SAVED_ID)addNative(LAUNDRY_EDITORIAL_SOURCE,LAUNDRY_EDITORIAL_ID,{kind:'laundry',id});
  else if(id.startsWith('guide:'))addNative('incident-guide',id.slice(6),{kind:'legacy',id});
  else if(id.startsWith('life:')&&!b.guides){const guide=guides.find(g=>g.id===id.slice(5));if(guide)add({kind:'guide',refId:guide.id,title:guide.title},{app:'explore',label:'Cẩm nang',subtitle:guide.category},{kind:'guide',id:guide.id});}
 }
 if(!b.guides)for(const id of v.guides?.saved||[]){const g=guides.find(g=>g.id===id);if(g)add({kind:'guide',refId:id,title:g.title},{app:'explore',label:'Cẩm nang',subtitle:'cmsVisibility' in g&&g.cmsVisibility==='withdrawn'?'Nội dung đang được rà soát':g.category},{kind:'guide',id});else if(id.startsWith('cms_'))add({kind:'guide',refId:id,title:'Cẩm nang đã lưu'},{app:'explore',label:'Cẩm nang',subtitle:'Bài chưa đồng bộ hoặc đang được rà soát'},{kind:'guide',id});}
 for(const id of checklists?.saved||[]){const t=[...CHECKLIST_TEMPLATES,...(checklists.custom||[])].find(t=>t.id===id);if(t)add({kind:'checklist',refId:id,title:t.title},{app:'checklist',label:'Checklist',subtitle:t.group||'Danh sách của bạn'},{kind:'checklist',id});}
 if(!b.pantry)for(const id of v.pantry?.os?.favorites||[])addNative('recipe',id,{kind:'meal',id});
 if(!b.clothing){for(const id of v.clothing?.pins||[])addNative('clothing-look',id,{kind:'look',id});for(const r of v.clothing?.boards||[])addNative('clothing-board',r.id);}
 if(!b.pets)for(const id of v.pets?.extras?.savedGuides||[])addNative('pet-guide',id,{kind:'pet',id});
 if(!b.packing)for(const r of v.packing?.trips||[])addNative('trip',r.id);
 for(const r of records.filter(r=>r.refId==='paper-draft'))addNative('paper-draft',r.runId);
 const feed=input.feed;
 if(feed){for(const id of feed.saved){const r=records.find(r=>r.app==='explore'&&r.library&&r.runId===id);if(r)addNative(r.refId,id,{kind:'community',id});}
  for(const p of feed.posts)if(feed.saved.includes('post:'+p.id))add({kind:'link',title:p.body.split('\n')[0].slice(0,120)||'Bài viết đã lưu'},{key:'post:'+p.id,app:'explore',category:'explore',label:'Bài viết',subtitle:p.author_name,image:p.photos?.[0]?mediaURL(p.photos[0]):'',postId:p.id},{kind:'community',id:'post:'+p.id});
 }
 return [...map.values()];
}
export function filterSavedLibrary(items:SavedLibraryItem[],{query='',category='all',app='',sort='kept'}={}){
 const words=savedText(query.trim()).split(/\s+/).filter(Boolean);
 return items.filter(i=>(category==='all'||i.category===category)&&(!app||(app==='personal'?!i.app:i.app===app))&&words.every(w=>savedText([i.title,i.subtitle,i.label,COLLECTION_APP_NAMES[i.app as keyof typeof COLLECTION_APP_NAMES]||'',...i.folders.map(f=>f.name)].join(' ')).includes(w))).sort((a,b)=>sort==='name'?a.title.localeCompare(b.title,'vi'):sort==='source'?(a.app.localeCompare(b.app)||a.title.localeCompare(b.title,'vi')):b.keptAt-a.keptAt||a.title.localeCompare(b.title,'vi'));
}
export function parseSavedFeed(value:any):SavedFeed{
 if(!value||!Array.isArray(value.saved)||value.saved.length>2000||!value.saved.every((id:any)=>typeof id==='string'&&id.length<=160)||!Array.isArray(value.posts)||value.posts.length>100||!value.posts.every((p:any)=>p&&typeof p.id==='string'&&/^[\w-]{1,100}$/.test(p.id)&&typeof p.body==='string'&&p.body.length<=10000&&typeof p.author_name==='string'&&p.author_name.length<=160&&Number.isFinite(p.created_at))||!(value.next===null||typeof value.next==='string'&&value.next.length<=300))throw new Error('Chưa đọc được nội dung Khám phá đã lưu.');
 return {saved:[...new Set(value.saved)] as string[],posts:value.posts.map((p:SavedPost)=>({id:p.id,body:p.body,author_name:p.author_name,author_id:typeof p.author_id==='string'&&/^[a-f0-9-]{36}$/.test(p.author_id)?p.author_id:undefined,author_avatar_version:Number.isSafeInteger(p.author_avatar_version)?p.author_avatar_version:0,created_at:p.created_at,photos:postPhotos(p)})),next:value.next};
}

export const savedSourceName=(app:string)=>app==='checklist'?'Checklist':app==='personal'?'Ghi chú & tệp':COLLECTION_APP_NAMES[app as keyof typeof COLLECTION_APP_NAMES]||app;
export function groupSavedLibrary(items:SavedLibraryItem[]){
 const groups=new Map<string,{id:string;name:string;items:SavedLibraryItem[]}>();
 for(const item of items){const id=item.app||'personal',group=groups.get(id);if(group)group.items.push(item);else groups.set(id,{id,name:savedSourceName(id),items:[item]});}
 return [...groups.values()];
}

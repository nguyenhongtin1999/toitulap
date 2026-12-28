import {collectionAcceptsSource,collectionTypeLabel} from './collection-presentation.mjs';
import {COLLECTION_APP_NAMES,COLLECTION_RECORD_TYPES} from './collection-sources.mjs';
import {liveAppId} from './retired-apps.mjs';
export const COLLECTIONS_KEY = 'ttl-os-collections-v1';
export const COLLECTION_COLORS = ['butter','rose','sage','sky','lilac','peach','smoke','cobalt','coral','pearl','graphite','mint','teal','navy','periwinkle','mauve','terracotta','sand'];
export const COLLECTION_PRESENTATIONS = ['photos','documents','cards','notes','files','auto'];
export const COLLECTION_FILE_TYPES = ['pdf','doc','sheet','slides','zip','text','other'];
export const COLLECTION_STICKERS = ['house','cooking','bag','trip','heart','sparkles','today','tasks','coach','explore','profile','incident','money','clothing','transport','mood','health','message','documents','focus','calendar','pets'];
// Retired glyphs remain readable in existing folders and backups.
export const COLLECTION_PICKER_STICKERS = ['today','tasks','coach','explore','profile','incident','money','cooking','house','clothing','transport','mood','health','message','documents','calendar'];
export const COLLECTION_TOOLS = Object.keys(COLLECTION_APP_NAMES);
export const COLLECTION_KINDS = ['checklist','guide','task','tool','note','link','photo','file','record'];
export const COLLECTION_COVERS = ['/house-assets/bedroom.webp','/house-assets/kitchen.webp','/house-assets/living.webp','/house-assets/desk.webp','/house-assets/balcony.webp','/task-zine/work.webp'];
const object = value => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value,max,required=false) => typeof value === 'string' && value.length <= max && (!required || !!value.trim());
const identifier = value => typeof value === 'string' && /^[a-zA-Z0-9:_-]{1,160}$/.test(value);
const time = value => Number.isSafeInteger(value) && value >= 0 && value <= 8640000000000000;
export function collectionURL(value) {
  try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; } catch { return ''; }
}
export function collectionImage(value) {
  return value === '' || COLLECTION_COVERS.includes(value) || typeof value === 'string' && value.length <= 18000 && /^data:image\/(jpeg|png|webp);base64,[a-zA-Z0-9+/=]+$/.test(value);
}
export function collectionCoverImages(folder) {
  return folder.covers === undefined ? (folder.cover ? [folder.cover] : []) : [...folder.covers];
}
function validCollectionCovers(folder) {
  return folder.covers === undefined || Array.isArray(folder.covers) && folder.covers.length <= 3 && new Set(folder.covers).size === folder.covers.length && folder.covers.every(image=>!!image&&collectionImage(image)) && folder.cover === (folder.covers[0]||'');
}
export function validCollectionItem(item) {
  return object(item) && identifier(item.id) && COLLECTION_KINDS.includes(item.kind) && text(item.title,160,true) && text(item.note,item.kind==='note'?6000:1000) && text(item.refId,160) && text(item.url,2000) && collectionImage(item.image) && time(item.createdAt)
    && (!['checklist','guide','task','tool'].includes(item.kind) || identifier(item.refId)) && (item.runId === undefined || item.runId === '' || identifier(item.runId))
    && (item.kind !== 'tool' || COLLECTION_TOOLS.includes(liveAppId(item.refId)))
    && (item.kind !== 'record' || Object.hasOwn(COLLECTION_RECORD_TYPES,item.refId) && identifier(item.runId) && !item.url && !item.image && !item.note)
    && (!['link','file'].includes(item.kind) || !!collectionURL(item.url)) && (!item.url || !!collectionURL(item.url))
    && (item.fileType === undefined || item.kind === 'file' && COLLECTION_FILE_TYPES.includes(item.fileType))
    && (item.kind !== 'photo' || !!item.image);
}
export const emptyCollections = () => ({version:1,updatedAt:0,lastFolderId:'',folders:[]});
export function validCollectionsRecord(value) {
  if (!object(value) || value.version !== 1 || !time(value.updatedAt) || !text(value.lastFolderId,160) || !Array.isArray(value.folders) || value.folders.length > 30) return false;
  if (new Set(value.folders.map(folder=>folder?.id)).size !== value.folders.length || value.folders.filter(folder=>folder?.pinned && !folder.deletedAt).length > 1) return false;
  return value.folders.every(folder=>object(folder) && identifier(folder.id) && text(folder.name,48,true) && text(folder.description,180) && COLLECTION_COLORS.includes(folder.color) && (folder.presentation === undefined || COLLECTION_PRESENTATIONS.includes(folder.presentation)) && COLLECTION_STICKERS.includes(folder.sticker) && collectionImage(folder.cover) && validCollectionCovers(folder) && typeof folder.pinned === 'boolean' && time(folder.createdAt) && time(folder.updatedAt) && (folder.deletedAt === undefined || time(folder.deletedAt)) && Array.isArray(folder.items) && folder.items.length <= 100 && new Set(folder.items.map(item=>item?.id)).size === folder.items.length && folder.items.every(validCollectionItem)
    && new Set(folder.items.filter(item=>item.refId).map(item=>item.kind+':'+item.refId+':'+(item.runId||''))).size === folder.items.filter(item=>item.refId).length)
    && value.folders.reduce((n,folder)=>n+folder.items.length,0) <= 300 && JSON.stringify(value).length <= 140000;
}
/** @param {{id:string;name:string;description?:string;color?:string;sticker?:string;cover?:string;covers?:string[];presentation?:string;items?:any[]}} input */
export function newCollection({id,name,description='',color='butter',sticker='sparkles',cover='',covers,presentation,items=[]},at=Date.now()) {
  return {id,name:name.trim(),description:description.trim(),color,sticker,cover:covers===undefined?cover:covers[0]||'',...(covers===undefined?{}:{covers:[...covers]}),...(presentation?{presentation}:{}),pinned:false,items,createdAt:at,updatedAt:at};
}
/** @param {{id:string;kind:string;title:string;note?:string;refId?:string;runId?:string;url?:string;image?:string;fileType?:string}} input */
export function newCollectionItem({id,kind,title,note='',refId='',runId='',url='',image='',fileType},at=Date.now()) {
  return {id,kind,title:title.trim(),note:note.trim(),refId,runId,url:url?collectionURL(url):'',image,...(kind==='file'&&fileType?{fileType}:{}),createdAt:at};
}
export function collectionSameSource(a,b) {
  return !!a.id && !!b.id && a.id === b.id || !!a.refId && a.kind === b.kind && a.refId === b.refId && (a.runId||'') === (b.runId||'');
}
export function reduceCollections(value,action,at=Date.now()) {
  if (!validCollectionsRecord(value)) throw new Error('Chưa đọc được bộ sưu tập. Giữ bản hiện tại và thử tải lại.');
  let folders = value.folders;
  if (action.type === 'create') {
    if (folders.some(folder=>folder.id===action.folder.id)) throw new Error('Bộ sưu tập này đã tồn tại.');
    if(action.folder.items?.some(item=>!collectionAcceptsSource(action.folder,item)))throw new Error('Nội dung chưa đúng loại thư mục '+collectionTypeLabel(action.folder)+'.');
    folders = [...folders,action.folder];
  } else if (action.type === 'move-item') {
    const origin=folders.find(folder=>folder.id===action.folderId);
    const item=origin?.items.find(item=>item.id===action.itemId);
    if(!origin||origin.deletedAt||!item)throw new Error('Mục này không còn trong bộ đang mở. Hãy mở lại bộ để kiểm tra.');
    if(action.folder){
      if(action.folder.items?.length||folders.some(folder=>folder.id===action.folder.id))throw new Error('Bộ mới chưa hợp lệ. Hãy chọn một tên bộ mới.');
      folders=[...folders,action.folder];
      if(!validCollectionsRecord({...value,folders}))throw new Error('Chưa tạo được bộ mới. Bạn có thể giữ tối đa 30 bộ sưu tập.');
    }
    const destination=folders.find(folder=>folder.id===(action.folder?.id||action.toFolderId));
    if(!destination||destination.deletedAt)throw new Error('Bộ đích không còn mở để nhận nội dung. Chọn một bộ khác.');
    if(destination.id===origin.id)throw new Error('Chọn một bộ khác với bộ hiện tại.');
    if(destination.items.some(saved=>collectionSameSource(saved,item)))throw new Error('Nội dung này đã có trong bộ đích. Chọn một bộ khác để giữ cả hai bản.');
    if(destination.items.length>=100)throw new Error('Bộ đích đã đủ 100 mục. Chọn một bộ khác.');
    if(!collectionAcceptsSource(destination,item))throw new Error('Nội dung chưa đúng loại thư mục '+collectionTypeLabel(destination)+'. Chọn một bộ phù hợp.');
    // One immutable write transfers the complete entry, including notes and source/run IDs.
    folders=folders.map(folder=>folder.id===origin.id?{...folder,updatedAt:at,items:folder.items.filter(value=>value.id!==item.id)}:folder.id===destination.id?{...folder,updatedAt:at,items:[...folder.items,item]}:folder);
  } else {
    const target = folders.find(folder=>folder.id===action.folderId);
    if (!target) throw new Error('Bộ sưu tập này không còn trong bản lưu.');
    if (target.deletedAt && action.type !== 'restore') throw new Error('Khôi phục bộ sưu tập trước khi thay đổi.');
    folders = folders.map(folder=>{
      if (action.type === 'pin' && folder.id !== target.id) return {...folder,pinned:false};
      if (folder.id !== target.id) return folder;
      let next = {...folder,updatedAt:at};
      if (action.type === 'update') {
        for (const key of ['name','description','color','sticker','cover','presentation']) if (key in action.patch) next[key] = typeof action.patch[key] === 'string' ? action.patch[key].trim() : action.patch[key];
        if ('covers' in action.patch) { next.covers=Array.isArray(action.patch.covers)?[...action.patch.covers]:action.patch.covers;next.cover=next.covers?.[0]||''; }
        else if ('cover' in action.patch && folder.covers !== undefined) next.covers=next.cover?[next.cover]:[];
      } else if (action.type === 'pin') next.pinned = !folder.pinned;
      // A folder stores references to source records, never copies their progress.
      if (action.type === 'add') {
        if (folder.items.some(item=>collectionSameSource(item,action.item))) return folder;
        if(!collectionAcceptsSource(folder,action.item))throw new Error('Nội dung chưa đúng loại thư mục '+collectionTypeLabel(folder)+'.');
        next.items = [...folder.items,action.item];
      }
      if (action.type === 'remove-item') next.items = folder.items.filter(item=>item.id!==action.itemId);
      if (action.type === 'trash') { next.deletedAt = at; next.pinned = false; }
      if (action.type === 'restore') delete next.deletedAt;
      return next;
    });
  }
  const lastFolderId = action.type === 'add' ? action.folderId : action.type === 'create' ? action.folder.id : action.type === 'move-item' ? action.folder?.id||action.toFolderId : value.lastFolderId;
  const next = {...value,folders,updatedAt:at,lastFolderId};
  if (!validCollectionsRecord(next)) throw new Error('Bộ sưu tập đã đầy hoặc nội dung chưa hợp lệ. Giữ tối đa 30 bộ, 300 mục và thử ảnh nhỏ hơn.');
  return next;
}
export function collectionTaskState(item,tasks) {
  if (item.kind !== 'task') return null;
  const task = tasks.find(task=>task.id===item.refId);
  if (!task) return {title:item.title,label:'Không còn việc gốc',done:false,actionable:false,missing:true};
  return {title:task.text,label:task.deletedAt?'Trong mục Đã xoá':task.archivedAt?'Đang tạm cất':task.done?'Đã xong':task.hub?.stage==='waiting'?'Đang chờ':task.hub?.stage==='intention'?'Dự định':'Cần làm',done:!!task.done,actionable:!task.deletedAt&&!task.archivedAt,missing:false};
}

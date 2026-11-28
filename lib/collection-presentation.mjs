import {collectionRecordMeta} from './collection-sources.mjs';
// A type controls new additions. Existing references are preserved on type changes.
export const COLLECTION_GROUPS = [
  {id:'documents',label:'Tài liệu & checklist',short:'Tài liệu'},
  {id:'cards',label:'Thẻ & việc cần làm',short:'Thẻ'},
  {id:'notes',label:'Ghi chú',short:'Ghi chú'},
  {id:'photos',label:'Ảnh đã giữ',short:'Ảnh'},
  {id:'files',label:'Tệp & hồ sơ',short:'Tệp'},
];
export function collectionItemGroup(kind) {
  if(typeof kind==='object')return collectionRecordMeta(kind)?.group||collectionItemGroup(kind.kind);
  return ({checklist:'documents',guide:'documents',task:'cards',tool:'cards',link:'cards',note:'notes',photo:'photos',file:'files'})[kind] || 'cards';
}
/** @param {{presentation?:string}} folder @returns {string[]} */
export function collectionAllowedKinds(folder) {
  const kinds={documents:['checklist','guide'],cards:['task','tool','link'],notes:['note'],photos:['photo'],files:['file'],auto:['checklist','guide','task','tool','note','link','photo','file']};
  return kinds[folder.presentation||'photos']||[];
}
export function collectionAcceptsSource(folder,source) {
  if(source.kind==='record')return !!collectionRecordMeta(source)&&(folder.presentation==='auto'||(folder.presentation||'photos')===collectionItemGroup(source));
  return collectionAllowedKinds(folder).includes(source.kind);
}
export function collectionTypeLabel(folder) {
  return folder.presentation==='auto'?'Tự động':COLLECTION_GROUPS.find(group=>group.id===(folder.presentation||'photos'))?.short||'Ảnh';
}
export function collectionPresentation(folder) {
  // An absent field belongs to an existing photo folder. Do not restyle it on upgrade.
  if (!folder.presentation) return 'photos';
  if (folder.presentation !== 'auto') return folder.presentation;
  const counts = new Map(COLLECTION_GROUPS.map(group=>[group.id,0]));
  for (const item of folder.items||[]) { const id=collectionItemGroup(item); counts.set(id,counts.get(id)+1); }
  let dominant='documents',most=0;
  for(const [group,count] of counts)if(count>most){dominant=group;most=count;}
  return dominant;
}
export function collectionGroups(items,presentation='photos') {
  const groups=COLLECTION_GROUPS.map(group=>({...group,items:items.filter(item=>collectionItemGroup(item)===group.id)})).filter(group=>group.items.length);
  return [...groups.filter(group=>group.id===presentation),...groups.filter(group=>group.id!==presentation)];
}
export function collectionFileLabel(item) {
  if (item.fileType && item.fileType !== 'other') return ({pdf:'PDF',doc:'DOC',sheet:'XLS',slides:'PPT',zip:'ZIP',text:'TXT'})[item.fileType]||'TỆP';
  try {
    const ext=new URL(item.url).pathname.toLowerCase().split('.').pop();
    if(['pdf','doc','docx','xls','xlsx','csv','ppt','pptx','zip','rar','7z','txt'].includes(ext)) return ext.toUpperCase();
  } catch {}
  return 'TỆP';
}
export function collectionCoverBadge(folder) {
  const presentation=collectionPresentation(folder),items=(folder.items||[]).filter(item=>collectionItemGroup(item)===presentation),count=items.length;
  if(presentation==='files'){
    const formats=new Set(items.map(collectionFileLabel));
    return !count?'TỆP':formats.size===1&& !formats.has('TỆP')?collectionFileLabel(items[0])+' · '+count+' tệp':count+' tệp';
  }
  return presentation==='cards'?(count?count+' thẻ':'THẺ'):presentation==='notes'?(count?count+' ghi chú':'GHI CHÚ'):(count?count+' tài liệu':'TÀI LIỆU');
}
export function collectionDestinationMatch(folder,source) {
  return collectionPresentation(folder)===collectionItemGroup(source);
}
export function collectionDestinations(folders,source) {
  return folders.filter(folder=>!folder.deletedAt&&collectionAcceptsSource(folder,source)).sort((a,b)=>Number(collectionDestinationMatch(b,source))-Number(collectionDestinationMatch(a,source))||Number(b.pinned)-Number(a.pinned)||b.updatedAt-a.updatedAt);
}
export function sortCollectionItems(items,order,titleFor=item=>item.title) {
  return [...items].sort((a,b)=>order==='newest'?b.createdAt-a.createdAt:order==='name'?titleFor(a).localeCompare(titleFor(b),'vi',{numeric:true,sensitivity:'base'}):0);
}

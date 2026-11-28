'use client';
import {useEffect,useId,useMemo,useRef,useState,type FormEvent} from 'react';
import {ArrowDownWideNarrow,ArrowRight,ArrowUpRight,BookOpen,Check,ChevronRight,FileArchive,FileText,FolderOpen,ImagePlus,Link2,ListChecks,MoreHorizontal,Pin,Plus,RotateCcw,Search,ShoppingBag,Trash2,X} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {useAccount} from './account-provider';
import {useLife} from './life-workspace';
import {useCollections} from './use-collections';
import {useTaskHubConnections} from './use-task-hub-connections';
import {CollectionFolderArt,CollectionStarterTile,CollectionTile,NewCollectionTile} from './collection-folder';
import {CollectionCoverPicker} from './collection-cover-picker';
import {CollectionPresetStrip} from './collection-preset-strip';
import {CollectionAddPanel,type CollectionEntryKind,type CollectionPickTab,type CollectionPhotoSource} from './collection-add-panel';
import {CollectionPhotoPicker} from './collection-photo-picker';
import {CollectionSourcePicker} from './collection-source-picker';
import {useCollectionConnections} from './use-collection-connections';
import {MoveCollectionItem} from './collection-move';
import {useCmsExploreGuides} from './use-cms-explore-guides';
import {cmsListed} from '../lib/cms-guide-presentation';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {COLLECTIONS_KEY,COLLECTION_COLORS,COLLECTION_PICKER_STICKERS,COLLECTION_COVERS,COLLECTION_TOOLS,newCollection,newCollectionItem,reduceCollections,collectionURL,collectionCoverImages} from '../lib/collections-records.mjs';
import {COLLECTION_PRESETS,COLLECTION_TOOL_NAMES,COLLECTION_STYLE_OPTIONS,COLLECTION_STYLE_STARTERS,COLLECTION_COLOR_LABELS,COLLECTION_FILE_LABELS,type CollectionFileType,type CollectionPresentation,type CollectionFolder,type CollectionItem,type CollectionSource,type CollectionsRecord} from '../lib/collections';
import {collectionPresentation,collectionGroups,collectionFileLabel,sortCollectionItems,collectionAllowedKinds,collectionAcceptsSource} from '../lib/collection-presentation.mjs';
import {resolveCollectionContent,type CollectionContentContext} from '../lib/collections-content';
import {collectionThumbnail} from '../lib/collection-photo';
import {createRecordId} from '../lib/record-id.mjs';
import {currentRecords} from '../lib/app-storage';
import {normalizeRecords} from '../lib/account-data.mjs';
import {applyTaskAction,type PersonalTask} from '../lib/task-board';

const fold=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const kindIcons={checklist:ListChecks,guide:BookOpen,task:Check,tool:ShoppingBag,note:FileText,photo:ImagePlus,link:Link2,file:FileArchive,record:FileText};
const imagesFor=(folder:CollectionFolder,context?:CollectionContentContext)=>folder.items.map(item=>context?resolveCollectionContent(item,context).image:item.image).filter(Boolean);
import {COLLECTION_ICON_OPTIONS} from '../lib/collection-icons';
const sortOptions=[{id:'kept',label:'Thứ tự đã lưu',hint:'Giữ cách bạn đã thêm từng mục'},{id:'newest',label:'Mới thêm trước',hint:'Những mục vừa lưu ở đầu nhóm'},{id:'name',label:'Tên từ A–Z',hint:'Theo tên nội dung hiện tại'}] as const;
type EntryKind=CollectionEntryKind;
type Modal={kind:'folder';folder?:CollectionFolder;preset?:number;style?:number}|{kind:'add'|'menu'|'trash'|'sort'|'native-pick'}|{kind:'edit-item';item?:CollectionItem;itemKind:EntryKind;draft?:CollectionSource}|{kind:'pick';mode:'content'|'tasks';tab?:CollectionPickTab}|{kind:'photo-pick';source:CollectionPhotoSource}|{kind:'item-menu'|'preview'|'remove-item'|'move-item';item:CollectionItem};
type Props={selectedId:string|null;onSelect:(id:string|null)=>void;tasks:PersonalTask[];onTasks:(tasks:PersonalTask[])=>boolean;onOpenSource:(source:CollectionSource)=>void;notify:(text:string)=>void};

export function CollectionsWorkspace({selectedId,onSelect,tasks,onTasks,onOpenSource,notify}:Props){
  const native=useCollectionConnections();
  const store=useCollections(),life=useLife(),account=useAccount(),owner=account.session.account?.id||'guest',connections=useTaskHubConnections(owner,life.ready);
  const [query,setQuery]=useState(''),[filter,setFilter]=useState<'all'|'pinned'|'trash'>('all'),[modal,setModal]=useState<Modal|null>(null),[error,setError]=useState('');
  const [contentFilter,setContentFilter]=useState('all');
  const [itemQuery,setItemQuery]=useState(''),[sortOrder,setSortOrder]=useState<(typeof sortOptions)[number]['id']>('kept');
  const [undo,setUndo]=useState<{before:CollectionsRecord;after:string;message:string}|null>(null);
  const workspace=useRef<HTMLDivElement>(null),detailTitle=useRef<HTMLHeadingElement>(null),returnSpot=useRef<{id:string;scroll:number}|null>(null);
  const folder=store.data.folders.find(value=>value.id===selectedId&&!value.deletedAt);
  const context:CollectionContentContext={tasks,checklists:connections.extras.checklists,reading:life.values.guides,editorialGuides:native.editorialGuides,at:Date.now(),nativeRecords:native.records,nativeReady:native.ready,nativeIssues:{clothing:life.conflicts.clothing?'conflict':life.recovery?.clothing?'unreadable':undefined}};
  const active=store.data.folders.filter(value=>!value.deletedAt),trashed=store.data.folders.filter(value=>!!value.deletedAt);
  const displayed=(filter==='trash'?trashed:active).filter(value=>(filter!=='pinned'||value.pinned)&&(!query||fold(value.name+' '+value.description+' '+value.items.map(item=>resolveCollectionContent(item,context).title+' '+item.note).join(' ')).includes(fold(query)))).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updatedAt-a.updatedAt);
  const currentItems=folder?.items.map(item=>({item,view:resolveCollectionContent(item,context)}))||[];
  const searchedItems=sortCollectionItems((folder?.items||[]).filter(item=>{const view=resolveCollectionContent(item,context);return !itemQuery.trim()||fold(view.title+' '+item.note+' '+view.subtitle+' '+view.kindLabel+' '+item.url).includes(fold(itemQuery.trim()));}),sortOrder,(item:CollectionItem)=>resolveCollectionContent(item,context).title) as CollectionItem[];
  const presentation=collectionPresentation(folder||{}),groups=collectionGroups(searchedItems,presentation),visibleFilter=groups.some(group=>group.id===contentFilter)?contentFilter:'all';
  const taskRows=currentItems.filter(value=>value.item.kind==='task'&&!value.view.missing),pending=taskRows.filter(value=>!!value.view.next);
  const next=pending[0]||currentItems.find(value=>value.item.kind==='checklist'&&!value.view.done&&!value.view.missing);
  const ready=store.ready&&life.ready&&connections.ready;
  useEffect(()=>{setQuery('');setError('');setUndo(null);setContentFilter('all');setItemQuery('');setSortOrder('kept');},[selectedId]);
  useEffect(()=>{
    if(!store.ready)return;
    const root=workspace.current,scrollArea=root?.closest<HTMLElement>('.mini-app-scroll');
    if(folder){scrollArea?.scrollTo({top:0,behavior:'instant'});detailTitle.current?.focus({preventScroll:true});}
    else if(returnSpot.current){const spot=returnSpot.current;returnSpot.current=null;scrollArea?.scrollTo({top:spot.scroll,behavior:'instant'});Array.from(root?.querySelectorAll<HTMLButtonElement>('[data-folder-id]')||[]).find(button=>button.dataset.folderId===spot.id)?.focus({preventScroll:true});}
  },[folder?.id,store.ready]);
  const openFolder=(id:string,button:HTMLButtonElement)=>{
    const root=workspace.current,scrollArea=root?.closest<HTMLElement>('.mini-app-scroll');
    returnSpot.current={id,scroll:scrollArea?.scrollTop||0};
    if(root){const r=button.getBoundingClientRect(),bounds=root.getBoundingClientRect(),viewport=scrollArea?.getBoundingClientRect()||bounds;root.style.setProperty('--cs-open-x',(r.left+r.width/2-bounds.left-parseFloat(getComputedStyle(root).paddingLeft))+'px');root.style.setProperty('--cs-open-y',(r.top+r.height/2-viewport.top)+'px');}
    onSelect(id);
  };
  const report=(cause:unknown)=>{const message=cause instanceof Error?cause.message:'Chưa lưu được thay đổi. Hãy thử lại.';setError(message);notify(message);};
  const change=(action:any,message:string)=>{try{store.change(action);setUndo(null);setError('');notify(message);return true;}catch(cause){report(cause);return false;}};
  const close=()=>setModal(null);
  const openSource=(item:CollectionItem)=>{const view=resolveCollectionContent(item,context);if(view.missing)return;if(['note','photo'].includes(item.kind))setModal({kind:'preview',item});else onOpenSource(view.source);};
  const addSource=(source:CollectionSource)=>{
    if(!folder)throw new Error('Mở bộ sưu tập trước khi thêm nội dung.');
    store.change({type:'add',folderId:folder.id,item:newCollectionItem({...source,id:'ci-'+createRecordId()})});
    setError('');setUndo(null);setModal(null);notify('Đã thêm vào '+folder.name+'.');
  };
  const saveEntry=(source:CollectionSource,existing?:CollectionItem)=>{
    if(!folder)throw new Error('Bộ sưu tập không còn mở.');
    if(source.kind==='task'){
      if(tasks.some(task=>!task.deletedAt&&fold(task.text.trim())===fold(source.title.trim())))throw new Error('Đã có việc cùng tên. Chọn “Liên kết việc đã có” để dùng chung một bản.');
      const at=Date.now(),task:PersonalTask={id:'collection-task-'+createRecordId(),text:source.title,notes:source.note,createdAt:new Date(at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}),promoted:true,done:false,source:'Bộ sưu tập · '+folder.name,hub:{stage:'doing',app:'tasks',waitingFor:'',updatedAt:at}};
      const afterTasks=applyTaskAction(tasks,{type:'save',item:task}).items;
      const item=newCollectionItem({id:'ci-'+createRecordId(),kind:'task',refId:task.id,title:task.text});
      const after=reduceCollections(store.data,{type:'add',folderId:folder.id,item}) as CollectionsRecord;
      normalizeRecords({...currentRecords(),[COLLECTIONS_KEY]:JSON.stringify(after),'ttl-os-quick-captures':JSON.stringify(afterTasks)},!account.isMember);
      if(!onTasks(afterTasks))throw new Error('Chưa lưu được việc. Nội dung đang nhập vẫn được giữ.');
      try{store.write(after);}catch(cause){onTasks(tasks);throw cause;}
      setUndo(null);setModal(null);notify('Đã tạo việc và liên kết vào bộ sưu tập.');return;
    }
    if(existing){
      const item=newCollectionItem({...source,id:existing.id},existing.createdAt) as CollectionItem;
      const after={...store.data,updatedAt:Date.now(),folders:store.data.folders.map(value=>value.id===folder.id?{...value,updatedAt:Date.now(),items:value.items.map(value=>value.id===existing.id?item:value)}:value)};
      store.write(after);setModal(null);setUndo(null);notify('Đã lưu thay đổi.');
    }else addSource(source);
  };
  const toggleTask=(item:CollectionItem)=>{
    try{const task=tasks.find(value=>value.id===item.refId);if(!task||task.deletedAt||task.archivedAt)return;const next=applyTaskAction(tasks,{type:task.done?'reopen':'complete',id:task.id});if(!onTasks(next.items))throw new Error('Chưa lưu được trạng thái việc.');notify(task.done?'Đã mở lại việc.':'Đã xong. Trang Việc cũng đã cập nhật.');}catch(cause){report(cause);}
  };
  const saveFolder=(draft:ReturnType<typeof newCollection>,withSuggestions:boolean,preset?:number)=>{
    if(modal?.kind==='folder'&&modal.folder){store.change({type:'update',folderId:modal.folder.id,patch:draft});}
    else{
      const starter=preset===undefined?null:COLLECTION_PRESETS[preset];
      const items=withSuggestions&&starter?starter.items.filter(item=>item.kind!=='checklist'||CHECKLIST_TEMPLATES.some((value:any)=>value.id===item.refId)).filter(item=>collectionAcceptsSource(draft,item)).map(item=>newCollectionItem({...item,id:'ci-'+createRecordId()})):[];
      const value={...draft,items};store.change({type:'create',folder:value});onSelect(value.id);
    }
    setModal(null);setError('');notify('Đã lưu bộ sưu tập.');
  };

  const renderItem=(item:CollectionItem)=>{
    const view=resolveCollectionContent(item,context),Icon=kindIcons[item.kind];
    return <article className="cs-item" data-kind={item.kind} data-format={item.kind==='file'?collectionFileLabel(item).toLowerCase():undefined} data-done={view.done||undefined} key={item.id}>
      {item.kind==='task'?<button className="cs-task-check" disabled={!ready||!view.actionable} aria-label={(view.done?'Mở lại ':'Hoàn thành ')+view.title} aria-pressed={view.done} onClick={()=>toggleTask(item)}>{view.done&&<Check size={15}/>}</button>:<span className="cs-item-glyph">{view.image?<img src={view.image} alt=""/>:<Icon size={21}/>} {item.kind==='file'&&<small>{collectionFileLabel(item)}</small>}</span>}
      {item.kind==='link'||item.kind==='file'?<a className="cs-item-open" href={item.url} target="_blank" rel="noopener noreferrer"><small>{view.kindLabel}</small><strong>{view.title}</strong><span>{view.subtitle}</span></a>:<button className="cs-item-open" disabled={view.missing} onClick={()=>openSource(item)}><small>{view.kindLabel}</small><strong>{view.title}</strong><span>{view.subtitle}</span>{view.total!==undefined&&<i className="cs-item-progress"><i style={{width:Math.min(100,(view.doneCount||0)/view.total*100)+'%'}}/></i>}</button>}
      <button className="cs-item-options" aria-label={'Tuỳ chọn '+view.title} onClick={()=>setModal({kind:'item-menu',item})}><MoreHorizontal size={18}/></button>
    </article>;
  };

  if(!store.ready)return <div className="mini-app-content cs-workspace"><p className="cs-caption" role="status">Đang mở bộ sưu tập…</p></div>;
  return <div className="mini-app-content cs-workspace" ref={workspace}>
    {folder&&<div className="cs-topline"><button className="cs-round" disabled={!!store.error} aria-label="Tuỳ chọn bộ sưu tập" onClick={()=>setModal({kind:'menu'})}><MoreHorizontal size={21}/></button></div>}
    {(error||store.error)&&<p className="cs-error" role="alert">{error||store.error}</p>}
    {connections.errors.length>0&&<p className="cs-caption" role="status">Một số nội dung gốc chưa đọc được. Bạn có thể mở lại Checklist để kiểm tra.</p>}
    {folder?<section className="cs-detail" key={'detail:'+folder.id}>
      <div className="cs-detail-cover"><CollectionFolderArt folder={folder} images={imagesFor(folder,context)}/></div>
      <div className="cs-detail-heading"><span className="cs-eyebrow">BỘ SƯU TẬP CỦA TÔI {folder.pinned&&<Pin size={11}/>}</span><h2 ref={detailTitle} tabIndex={-1}>{folder.name}</h2>{folder.description&&<p>{folder.description}</p>}<div className="cs-detail-meta"><span>{folder.items.length} mục</span>{taskRows.length>0&&<span>{taskRows.filter(value=>value.view.done).length}/{taskRows.length} việc đã xong</span>}</div></div>
      {next&&<button className="cs-next" disabled={!ready} onClick={()=>openSource(next.item)}><span className="cs-next-glyph"><ArrowUpRight size={23}/></span><span><small>BƯỚC TIẾP THEO</small><strong>{next.view.title}</strong><span>{next.item.kind==='task'?'Mở việc đang cần làm':'Mở checklist để tiếp tục'}</span></span><ChevronRight size={18}/></button>}
      <div className="cs-section-label"><h3>Những điều đã giữ</h3><button className="cs-text-button" onClick={()=>setModal({kind:'add'})}><Plus size={15}/>Thêm</button></div>
      {currentItems.length?<>
        <div className="cs-content-toolbar"><label className="cs-search"><Search size={16}/><input type="search" aria-label="Tìm trong bộ sưu tập" placeholder="Tìm trong bộ…" value={itemQuery} onChange={event=>{setItemQuery(event.target.value);setContentFilter('all');}}/>{itemQuery&&<button aria-label="Xoá từ tìm trong bộ" onClick={()=>setItemQuery('')}><X size={15}/></button>}</label><button className="cs-round" aria-label={'Sắp xếp nội dung: '+sortOptions.find(option=>option.id===sortOrder)?.label} onClick={()=>setModal({kind:'sort'})}><ArrowDownWideNarrow size={18}/></button></div>
        {itemQuery.trim()&&<p className="cs-result-count" role="status">{searchedItems.length} mục phù hợp</p>}
        {groups.length>1&&<nav className="cs-filters cs-content-filters" aria-label="Lọc nội dung trong bộ"><button aria-pressed={visibleFilter==='all'} onClick={()=>setContentFilter('all')}>Tất cả <small>{searchedItems.length}</small></button>{groups.map(group=><button key={group.id} aria-pressed={visibleFilter===group.id} onClick={()=>setContentFilter(group.id)}>{group.short}<small>{group.items.length}</small></button>)}</nav>}
        {searchedItems.length?<div className="cs-content-groups">{groups.filter(group=>visibleFilter==='all'||group.id===visibleFilter).map(group=><section className="cs-content-group" data-group={group.id} key={group.id}><header><h4>{group.label}</h4><span>{group.items.length}</span></header><div className="cs-item-list" data-layout={group.id}>{group.items.map(renderItem)}</div></section>)}</div>:<div className="cs-empty-detail"><Search size={26}/><h3>Chưa tìm thấy mục phù hợp.</h3><p>Thử tên, ghi chú hoặc định dạng tệp.</p><button className="cs-text-button" onClick={()=>setItemQuery('')}>Xem lại mọi mục</button></div>}
      </>:<div className="cs-empty-detail"><FolderOpen size={30}/><h3>Một chỗ cho điều bạn đang lo.</h3><p>{folder.presentation==='auto'?'Giữ tài liệu, thẻ, ghi chú, ảnh hoặc liên kết đến tệp vào đây.':({documents:'Giữ checklist và cẩm nang cần xem lại vào đây.',cards:'Giữ việc, công cụ và liên kết cần dùng vào đây.',notes:'Giữ những ghi chú muốn nhớ lại vào đây.',photos:'Giữ những bức ảnh muốn xem lại vào đây.',files:'Giữ liên kết đến các tệp cần tìm lại vào đây.'} as Record<string,string>)[presentation]}</p></div>}
      <button className="cs-add-content" disabled={!ready||!!store.error} onClick={()=>setModal({kind:'add'})}><Plus size={19}/>Thêm vào bộ sưu tập</button>
    </section>:<>
      <header className="cs-heading">
        <div className="cs-heading-copy"><h2>Bộ sưu tập của tôi</h2><p>Gom điều cần nhớ cho từng dự định.</p></div>
        <button type="button" className="cs-create-button" disabled={!!store.error} aria-label="Một bộ sưu tập mới" title="Một bộ sưu tập mới" onClick={()=>setModal({kind:'folder'})}>
          <span className="cs-create-art"><CollectionFolderArt folder={{color:'butter',sticker:'sparkles',cover:''}} variant="create"/></span>
        </button>
      </header>
      <nav className="cs-filters" aria-label="Lọc bộ sưu tập">{([['all','Tất cả'],['pinned','Đã ghim'],['trash','Đã xoá']] as const).map(([id,title])=><button key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{id==='pinned'&&<Pin size={12}/>} {title}{id==='trash'&&trashed.length>0&&<small>{trashed.length}</small>}</button>)}</nav>
      {store.data.folders.length>0&&<label className="cs-search"><Search size={17}/><input type="search" aria-label="Tìm bộ sưu tập và nội dung" placeholder="Tìm bộ sưu tập, ghi chú…" value={query} onChange={event=>setQuery(event.target.value)}/>{query&&<button aria-label="Xoá từ tìm kiếm" onClick={()=>setQuery('')}><X size={15}/></button>}</label>}
      {filter==='all'&&!query&&<section className="cs-style-shelf" aria-label="Dáng thư mục mới"><div className="cs-section-label"><h3>Dáng thư mục mới</h3><span>Chọn để tạo bộ riêng</span></div><div>{COLLECTION_STYLE_STARTERS.map((style,index)=><CollectionStarterTile key={style.presentation} folder={style} label={COLLECTION_STYLE_OPTIONS.find(value=>value.id===style.presentation)?.label||'Tài liệu'} detail={COLLECTION_COLOR_LABELS[style.color]} onOpen={()=>setModal({kind:'folder',style:index})}/>)}</div></section>}
      {filter==='trash'?<div className="cs-trash-list">{displayed.length?displayed.map(value=><article key={value.id}><span className="cs-destination-art"><CollectionFolderArt folder={value}/></span><div><strong>{value.name}</strong><small>{value.items.length} mục đang giữ</small></div><button className="cs-round" aria-label={'Khôi phục '+value.name} onClick={()=>change({type:'restore',folderId:value.id},'Đã khôi phục '+value.name+'.')}><RotateCcw size={18}/></button></article>):<div className="cs-empty-detail"><RotateCcw size={28}/><h3>Chưa có bộ đã xoá.</h3><p>Các bộ sưu tập được xoá sẽ chờ bạn ở đây.</p></div>}</div>:active.length===0&&!query&&filter==='all'?<section className="cs-starters"><div className="cs-section-label"><h3>Bắt đầu từ điều đang cần</h3><span>Mẫu gợi ý</span></div><div className="cs-grid">{COLLECTION_PRESETS.slice(0,3).map((preset,index)=><CollectionTile key={preset.name} folder={newCollection({...preset,id:'preset-'+index,items:[]}) as CollectionFolder} images={COLLECTION_COVERS.slice(index,index+3)} detail="3 nội dung gợi ý" onOpen={()=>setModal({kind:'folder',preset:index})}/>)}<NewCollectionTile label="Tạo bộ riêng" detail="Theo cách của bạn" onCreate={()=>setModal({kind:'folder'})}/></div><p className="cs-bottom-note">Chọn một mẫu để xem và tạo bộ của riêng bạn.</p></section>:displayed.length?<div className="cs-grid">{displayed.map(value=>{const unfinished=value.items.filter(item=>item.kind==='task'&&resolveCollectionContent(item,context).actionable&&!resolveCollectionContent(item,context).done).length;return <CollectionTile key={value.id} folder={value} images={imagesFor(value,context)} detail={value.items.length+' mục'+(unfinished?' · '+unfinished+' việc chưa xong':'')} onOpen={button=>openFolder(value.id,button)}/>;})}<NewCollectionTile label="Bộ sưu tập mới" onCreate={()=>setModal({kind:'folder'})}/></div>:<div className="cs-empty-detail"><Search size={27}/><h3>{filter==='pinned'?'Chưa có bộ được ghim.':'Chưa tìm thấy nội dung.'}</h3><p>{filter==='pinned'?'Mở một bộ sưu tập và chọn Ghim.':'Thử tên bộ, ghi chú hoặc điều bạn đã lưu.'}</p><button className="cs-text-button" onClick={()=>{setQuery('');setFilter('all');}}>Xem tất cả</button></div>}
    </>}
    {undo&&<div className="cs-undo" role="status"><span>{undo.message}</span><button onClick={()=>{if(JSON.stringify(store.data)!==undo.after){report(new Error('Bộ này vừa thay đổi. Mở lại nội dung để kiểm tra.'));return;}try{store.write(undo.before);setUndo(null);notify('Đã hoàn tác.');}catch(cause){report(cause);}}}>Hoàn tác</button></div>}
    <p className="cs-storage-note">{account.isMember?'Bộ sưu tập lưu riêng theo tài khoản.':'Bộ sưu tập lưu trên trình duyệt này.'}</p>

    {modal?.kind==='folder'&&<FolderEditor key={'editor:'+(modal.folder?.id||'new-'+(modal.preset??'style-'+(modal.style??'blank')))} folder={modal.folder} context={context} preset={modal.preset} style={modal.style} onPreset={index=>setModal({kind:'folder',preset:index})} onClose={close} onSave={saveFolder}/>}
    {folder&&modal?.kind==='add'&&<CollectionAddPanel folder={folder} onClose={close} onChoose={choice=>{if(choice.kind==='native')setModal({kind:'native-pick'});else if(choice.kind==='entry')setModal({kind:'edit-item',itemKind:choice.itemKind,draft:choice.draft});else if(choice.kind==='photos')setModal({kind:'photo-pick',source:choice.source});else setModal({kind:'pick',mode:choice.kind==='tasks'?'tasks':'content',...(choice.kind==='content'?{tab:choice.tab}:{})});}}/>}
    {folder&&modal?.kind==='native-pick'&&<CollectionSourcePicker folder={folder} onClose={close} onChoose={addSource}/>}
    {folder&&modal?.kind==='pick'&&<ContentPicker mode={modal.mode} initialTab={modal.tab} tasks={tasks} checklists={connections.extras.checklists} savedGuides={life.values.guides.saved} folder={folder} onClose={close} onChoose={addSource}/>}
    {folder&&modal?.kind==='photo-pick'&&<CollectionPhotoPicker source={modal.source} folder={folder} folders={store.data.folders} onBack={()=>setModal({kind:'add'})} onClose={close} onChoose={draft=>setModal({kind:'edit-item',itemKind:'photo',draft})}/>}
    {folder&&modal?.kind==='edit-item'&&<EntryEditor kind={modal.itemKind} item={modal.item} draft={modal.draft} onClose={close} onSave={saveEntry}/>}
    {folder&&modal?.kind==='menu'&&<LifeDialog title={folder.name} onClose={close} className="cs-dialog"><div className="cs-action-list"><button onClick={()=>setModal({kind:'folder',folder})}><span><FolderOpen size={21}/></span><span><strong>Chỉnh sửa bộ sưu tập</strong><small>Kiểu thư mục, chất liệu, màu và ảnh bìa</small></span><ChevronRight size={17}/></button><button onClick={()=>{if(change({type:'pin',folderId:folder.id},folder.pinned?'Đã bỏ ghim.':'Đã ghim lên Màn hình chính.'))close();}}><span><Pin size={21}/></span><span><strong>{folder.pinned?'Bỏ ghim':'Ghim lên Màn hình chính'}</strong><small>Giữ một bộ bạn đang cần ở gần</small></span><ChevronRight size={17}/></button><button onClick={()=>setModal({kind:'trash'})}><span><Trash2 size={21}/></span><span><strong>Chuyển vào Đã xoá</strong><small>Có thể khôi phục bộ này sau</small></span><ChevronRight size={17}/></button></div></LifeDialog>}
    {folder&&modal?.kind==='trash'&&<LifeDialog title="Cất bộ này vào Đã xoá?" onClose={close} className="cs-dialog"><p className="cs-caption">“{folder.name}” cùng các mục sẽ chờ trong Đã xoá. Việc, checklist và nội dung gốc vẫn được giữ.</p><div className="cs-dialog-actions"><button className="cs-secondary" onClick={close}>Giữ lại</button><button className="cs-primary" onClick={()=>{if(change({type:'trash',folderId:folder.id},'Đã chuyển vào Đã xoá.')){close();onSelect(null);}}}>Chuyển vào Đã xoá</button></div></LifeDialog>}
    {folder&&modal?.kind==='item-menu'&&<LifeDialog title={resolveCollectionContent(modal.item,context).title} onClose={close} className="cs-dialog"><div className="cs-action-list">{['note','link','photo','file'].includes(modal.item.kind)&&<button onClick={()=>setModal({kind:'edit-item',item:modal.item,itemKind:modal.item.kind as EntryKind})}><span><FileText size={21}/></span><span><strong>Chỉnh sửa nội dung</strong></span><ChevronRight size={17}/></button>}{modal.item.kind==='task'&&<button onClick={()=>{onOpenSource(modal.item);close();}}><span><ArrowUpRight size={21}/></span><span><strong>Mở trong Việc</strong></span><ChevronRight size={17}/></button>}<button onClick={()=>setModal({kind:'move-item',item:modal.item})}><span><ArrowRight size={21}/></span><span><strong>Di chuyển sang bộ khác</strong><small>Chuyển cùng ghi chú, ảnh và liên kết gốc</small></span><ChevronRight size={17}/></button><button onClick={()=>setModal({kind:'remove-item',item:modal.item})}><span><X size={21}/></span><span><strong>Bỏ khỏi bộ sưu tập</strong><small>{modal.item.refId?'Nội dung gốc vẫn được giữ':'Có thể hoàn tác ngay sau khi bỏ'}</small></span><ChevronRight size={17}/></button></div></LifeDialog>}
    {folder&&modal?.kind==='move-item'&&<MoveCollectionItem item={{...modal.item,title:resolveCollectionContent(modal.item,context).title}} origin={folder} folders={store.data.folders} onClose={close} onMove={(destination,isNew)=>{const before=store.data,after=store.change({type:'move-item',folderId:folder.id,itemId:modal.item.id,toFolderId:destination.id,...(isNew?{folder:destination}:{})});setUndo({before,after:JSON.stringify(after),message:'Đã chuyển sang '+destination.name+'.'});setItemQuery('');setError('');close();notify('Đã chuyển sang '+destination.name+'.');}}/>}
    {folder&&modal?.kind==='sort'&&<LifeDialog title="Sắp xếp nội dung" onClose={close} className="cs-dialog"><p className="cs-caption">Áp dụng trong từng nhóm nội dung.</p><div className="cs-action-list">{sortOptions.map(option=><button key={option.id} aria-pressed={sortOrder===option.id} onClick={()=>{setSortOrder(option.id);close();}}><span><ArrowDownWideNarrow size={20}/></span><span><strong>{option.label}</strong><small>{option.hint}</small></span>{sortOrder===option.id&&<Check size={18}/>}</button>)}</div></LifeDialog>}
    {folder&&modal?.kind==='remove-item'&&<LifeDialog title="Bỏ mục này khỏi bộ?" onClose={close} className="cs-dialog"><p className="cs-caption">{modal.item.title}{modal.item.refId?' · Chỉ bỏ liên kết trong bộ này.':''}</p><div className="cs-dialog-actions"><button className="cs-secondary" onClick={close}>Giữ lại</button><button className="cs-primary" onClick={()=>{try{const before=store.data,after=store.change({type:'remove-item',folderId:folder.id,itemId:modal.item.id});setUndo({before,after:JSON.stringify(after),message:'Đã bỏ mục khỏi bộ.'});close();}catch(cause){report(cause);}}}>Bỏ khỏi bộ</button></div></LifeDialog>}
    {modal?.kind==='preview'&&<LifeDialog title={modal.item.title} onClose={close} className="cs-dialog" scrollBody>{modal.item.image&&<img className="cs-preview-image" src={modal.item.image} alt={modal.item.title}/>}<p className="cs-note-content">{modal.item.note||'Chưa có ghi chú kèm theo.'}</p><button className="cs-secondary" onClick={()=>setModal({kind:'edit-item',item:modal.item,itemKind:modal.item.kind as 'note'|'photo'})}>Chỉnh sửa</button></LifeDialog>}
  </div>;
}

function PhotoField({value,onChange,label='Ảnh bìa',onBusy}:{value:string;onChange:(value:string)=>void;label?:string;onBusy?:(value:boolean)=>void}){
  const input=useRef<HTMLInputElement>(null),active=useRef(true),sequence=useRef(0),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  return <div className="cs-photo-field"><label>{label}</label>{value&&<img src={value} alt={label+' đã chọn'}/>}<div><button type="button" className="cs-secondary" disabled={busy} onClick={()=>input.current?.click()}><ImagePlus size={17}/>{busy?'Đang đọc ảnh…':value?'Đổi ảnh':'Chọn ảnh'}</button>{value&&<button type="button" className="cs-text-button" onClick={()=>{sequence.current++;onChange('');setBusy(false);onBusy?.(false);}}>Bỏ ảnh</button>}</div><small>Ảnh được lưu dạng thu nhỏ · JPG, PNG, WebP, HEIC dưới 8 MB.</small><input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" hidden aria-label={'Chọn '+label.toLowerCase()} onChange={async event=>{const file=event.target.files?.[0];event.target.value='';if(!file)return;const request=++sequence.current;setBusy(true);onBusy?.(true);setError('');try{const data=await collectionThumbnail(file);if(active.current&&request===sequence.current)onChange(data);}catch(cause){if(active.current&&request===sequence.current)setError((cause as Error).message);}finally{if(active.current&&request===sequence.current){setBusy(false);onBusy?.(false);}}}}/>{error&&<p className="cs-error" role="alert">{error}</p>}</div>;
}
function FolderEditor({folder,context,preset,style,onPreset,onClose,onSave}:{folder?:CollectionFolder;context:CollectionContentContext;preset?:number;style?:number;onPreset:(index:number)=>void;onClose:()=>void;onSave:(draft:ReturnType<typeof newCollection>,suggestions:boolean,preset?:number)=>void}){
  const initial=folder||(preset!==undefined?COLLECTION_PRESETS[preset]:style!==undefined?COLLECTION_STYLE_STARTERS[style]:undefined);
  const [name,setName]=useState(initial?.name||''),[description,setDescription]=useState(initial?.description||''),[color,setColor]=useState<string>(initial?.color||'butter'),[sticker,setSticker]=useState<string>(folder?.sticker||(initial?.sticker&&COLLECTION_PICKER_STICKERS.includes(initial.sticker)?initial.sticker:'today')),[covers,setCovers]=useState<string[]>(collectionCoverImages(initial||{})),[suggestions,setSuggestions]=useState(true),[error,setError]=useState('');
  const [presentation,setPresentation]=useState<CollectionPresentation>(initial?.presentation||'photos');
  const [photoBusy,setPhotoBusy]=useState(false);
  const formId='collection-editor-'+useId(),draft=newCollection({id:folder?.id||'draft',name:name||'Bộ sưu tập của tôi',description,color,sticker,covers,presentation,items:folder?.items||[]}) as CollectionFolder;
  const suggestionCount=preset===undefined?0:COLLECTION_PRESETS[preset].items.filter(item=>collectionAcceptsSource(draft,item)).length;
  const submit=(event:FormEvent)=>{event.preventDefault();try{if(photoBusy)throw new Error('Đang đọc ảnh, chờ một chút trước khi lưu.');onSave(newCollection({id:folder?.id||'col-'+createRecordId(),name,description,color,sticker,covers,presentation}),suggestions,preset);}catch(cause){setError((cause as Error).message);}};
  return <LifeDialog title={folder?'Chỉnh sửa bộ sưu tập':'Một bộ sưu tập mới'} onClose={onClose} className="cs-dialog cs-folder-editor" initialFocus="panel" scrollBody footer={<button type="submit" form={formId} className="cs-primary" disabled={!name.trim()||photoBusy}><Check size={17}/>{folder?'Lưu thay đổi':'Tạo bộ sưu tập'}</button>}><form id={formId} onSubmit={submit}>
    {!folder&&<CollectionPresetStrip selected={preset} onSelect={onPreset}/>}
    <div className="cs-editor-preview"><CollectionFolderArt folder={draft} images={folder?imagesFor(folder,context):[]}/></div>
    <label className="cs-field">Tên bộ sưu tập<input required maxLength={48} placeholder="Ví dụ: Góc sống mới" value={name} onChange={event=>setName(event.target.value)}/></label>
    <label className="cs-field">Một dòng mô tả <small>· Tuỳ chọn</small><textarea rows={2} maxLength={180} value={description} onChange={event=>setDescription(event.target.value)} placeholder="Bạn muốn gom điều gì vào đây?"/></label>
    <fieldset className="cs-style-choices"><legend>Chọn loại thư mục</legend><div>{COLLECTION_STYLE_OPTIONS.map(option=><button type="button" className="cs-style-choice" disabled={photoBusy} aria-label={'Loại thư mục '+option.label} aria-pressed={presentation===option.id} key={option.id} onClick={()=>{setPresentation(option.id);setColor(option.color);}}><CollectionFolderArt folder={{presentation:option.id,color:option.color,sticker,cover:option.id==='photos'?covers[0]||COLLECTION_COVERS[0]:'',...(option.id==='photos'&&covers.length?{covers}:{}),name:'a'}}/><span>{option.label}{presentation===option.id&&<Check size={11}/>}</span></button>)}</div><p className="cs-style-hint">{COLLECTION_STYLE_OPTIONS.find(option=>option.id===presentation)?.hint}. {presentation==='auto'?'Tự động nhận nhiều loại nội dung.':'Chỉ thêm mới nội dung theo loại này.'} Đổi loại giữ nguyên các mục đã lưu.</p></fieldset>
    <fieldset className="cs-choices"><legend>Màu thư mục</legend><div className="cs-color-grid">{COLLECTION_COLORS.map((value:string)=><button type="button" key={value} className={'cs-color cs-color-'+value} aria-label={COLLECTION_COLOR_LABELS[value]} aria-pressed={color===value} onClick={()=>setColor(value)}>{color===value&&<Check size={15}/>}</button>)}</div></fieldset>
    {!['cards','files'].includes(collectionPresentation(draft))&&<fieldset className="cs-choices"><legend>Biểu tượng thư mục</legend><div className="cs-sticker-grid">{COLLECTION_PICKER_STICKERS.map((value:string)=>{const {Icon:Glyph,label}=COLLECTION_ICON_OPTIONS[value];return <button className="cs-sticker-choice" type="button" key={value} aria-label={'Biểu tượng '+label} title={label} aria-pressed={sticker===value} onClick={()=>setSticker(value)}><Glyph size={17} strokeWidth={1.6}/></button>;})}</div></fieldset>}
    {presentation==='photos'&&<CollectionCoverPicker values={covers} onChange={setCovers} onBusy={setPhotoBusy}/>}
    {preset!==undefined&&!folder&&suggestionCount>0&&<label className="cs-check-label"><input type="checkbox" checked={suggestions} onChange={event=>setSuggestions(event.target.checked)}/><span>Thêm {suggestionCount} nội dung gợi ý<small>Nội dung có sẵn theo loại thư mục. Bạn tự chọn khi nào bắt đầu.</small></span></label>}{error&&<p className="cs-error" role="alert">{error}</p>}
  </form></LifeDialog>;
}
function EntryEditor({kind,item,draft,onClose,onSave}:{kind:EntryKind;item?:CollectionItem;draft?:CollectionSource;onClose:()=>void;onSave:(source:CollectionSource,existing?:CollectionItem)=>void}){
  const initial=item||draft;
  const [title,setTitle]=useState(initial?.title||''),[note,setNote]=useState(initial?.note||''),[url,setUrl]=useState(initial?.url||''),[image,setImage]=useState(initial?.image||''),[error,setError]=useState(''),id='collection-entry-'+useId();
  const [fileType,setFileType]=useState<CollectionFileType>(initial?.fileType||'other'),[photoBusy,setPhotoBusy]=useState(false),isURL=kind==='link'||kind==='file';
  return <LifeDialog title={item?'Chỉnh sửa nội dung':({note:'Giữ một ghi chú',link:'Lưu một liên kết',photo:'Giữ một tấm ảnh',task:'Một việc cần làm',file:'Giữ một tệp'})[kind]} onClose={onClose} className="cs-dialog" initialFocus="panel" scrollBody footer={<button form={id} type="submit" className="cs-primary" disabled={!title.trim()||photoBusy||(kind==='photo'&&!image)}><Check size={17}/>{kind==='task'?'Tạo việc và liên kết':'Lưu vào bộ sưu tập'}</button>}><form id={id} onSubmit={event=>{event.preventDefault();try{if(photoBusy)throw new Error('Đang đọc ảnh, chờ một chút trước khi lưu.');if(isURL&&!collectionURL(url))throw new Error('Nhập địa chỉ http:// hoặc https:// hợp lệ.');onSave({kind,title,note,url:isURL?url:'',image:kind==='photo'?image:'',...(kind==='file'?{fileType}:{})},item);}catch(cause){setError((cause as Error).message);}}}>
    {kind==='task'&&<p className="cs-caption">Việc này cũng xuất hiện trong trang Việc. Dấu hoàn thành được cập nhật ở cả hai nơi.</p>}
    {kind==='file'&&<p className="cs-file-help">Dán liên kết đến tệp từ Drive hoặc nơi bạn đang lưu. Khi mở, bạn sẽ xem tệp ở nơi gốc.</p>}
    <label className="cs-field">{kind==='task'?'Việc bạn cần làm':kind==='file'?'Tên tệp':'Tiêu đề'}<input required maxLength={160} value={title} onChange={event=>setTitle(event.target.value)} placeholder={kind==='task'?'Ví dụ: Hẹn xem phòng vào cuối tuần':kind==='file'?'Ví dụ: Hợp đồng phòng trọ.pdf':'Đặt một tên dễ tìm lại'}/></label>
    {isURL&&<label className="cs-field">{kind==='file'?'Liên kết đến tệp':'Địa chỉ trang'}<input type="url" required inputMode="url" maxLength={2000} value={url} onChange={event=>setUrl(event.target.value)} placeholder="https://…"/></label>}
    {kind==='file'&&<label className="cs-field">Loại tệp<select value={fileType} onChange={event=>setFileType(event.target.value as CollectionFileType)}>{Object.entries(COLLECTION_FILE_LABELS).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>}
    {kind==='photo'&&<PhotoField label="Ảnh muốn giữ" value={image} onChange={setImage} onBusy={setPhotoBusy}/>}
    <label className="cs-field">Ghi chú <small>· Tuỳ chọn</small><textarea maxLength={kind==='note'?6000:1000} rows={4} value={note} onChange={event=>setNote(event.target.value)} placeholder="Điều cần nhớ hoặc cần hỏi thêm…"/></label>{error&&<p className="cs-error" role="alert">{error}</p>}
  </form></LifeDialog>;
}
function ContentPicker({mode,initialTab,tasks,checklists,savedGuides,folder,onClose,onChoose}:{mode:'content'|'tasks';initialTab?:CollectionPickTab;tasks:PersonalTask[];checklists:any;savedGuides:string[];folder:CollectionFolder;onClose:()=>void;onChoose:(source:CollectionSource)=>void}){
  const editorialGuides=useCmsExploreGuides();
  const allowed=collectionAllowedKinds(folder);
  const tabs=([['checklist','Checklist'],['guide','Cẩm nang'],['tool','Công cụ'],['saved','Đã lưu'],['custom','Của tôi']] as const).filter(([id])=>id==='saved'?allowed.some(kind=>['checklist','guide'].includes(kind)):allowed.includes(id==='custom'?'checklist':id));
  const [query,setQuery]=useState(''),[tab,setTab]=useState<string>(initialTab||tabs[0]?.[0]||'checklist'),[error,setError]=useState('');
  const activeTab=tabs.some(([id])=>id===tab)?tab:tabs[0]?.[0];
  const sources:CollectionSource[]=useMemo(()=>mode==='tasks'?tasks.filter(task=>task.promoted&&!task.deletedAt&&!task.archivedAt).map(task=>({kind:'task',refId:task.id,title:task.text,note:task.done?'Đã xong':'Việc đang giữ'})):[
    ...[...CHECKLIST_TEMPLATES,...(checklists?.custom||[])].filter(value=>activeTab==='checklist'||activeTab==='custom'&&(checklists?.custom||[]).some((custom:any)=>custom.id===value.id)||activeTab==='saved'&&(checklists?.saved||[]).includes(value.id)).map(value=>({kind:'checklist' as const,refId:value.id,title:value.title,note:value.group})),
    ...editorialGuides.filter(cmsListed).filter(value=>activeTab==='guide'||activeTab==='saved'&&savedGuides.includes(value.id)).map(value=>({kind:'guide' as const,refId:value.id,title:value.title,note:value.category+' · '+value.duration})),
    ...(activeTab==='tool'?COLLECTION_TOOLS.map((refId:string)=>({kind:'tool' as const,refId,title:COLLECTION_TOOL_NAMES[refId],note:'Mở dữ liệu hiện có trong công cụ'})):[])
  ],[mode,tasks,checklists,savedGuides,activeTab]);
  const results=sources.filter(source=>collectionAcceptsSource(folder,source)&&(!query||fold(source.title+' '+source.note).includes(fold(query))));
  return <LifeDialog title={mode==='tasks'?'Liên kết việc đang giữ':allowed.includes('tool')&&!allowed.includes('guide')?'Chọn công cụ trong app':'Chọn nội dung trong app'} onClose={onClose} className="cs-dialog cs-content-picker" initialFocus="panel" scrollBody>
    <label className="cs-search"><Search size={17}/><input aria-label="Tìm nội dung để thêm" value={query} placeholder="Tìm nội dung…" onChange={event=>setQuery(event.target.value)}/></label>
    {mode==='content'&&tabs.length>1&&<nav className="cs-filters" aria-label="Loại nội dung">{tabs.map(([value,label])=><button key={value} aria-pressed={activeTab===value} onClick={()=>setTab(value)}>{label}</button>)}</nav>}
    <p className="cs-caption">{mode==='tasks'?'Chọn một việc để liên kết, giữ nguyên trạng thái hiện tại.':'Chọn nội dung phù hợp với loại thư mục.'}</p><div className="cs-picker-list">{results.map(source=>{const Icon=kindIcons[source.kind],existing=folder.items.some(item=>item.kind===source.kind&&item.refId===source.refId);return <button key={source.kind+':'+source.refId} disabled={existing} onClick={()=>{try{onChoose(source);}catch(cause){setError((cause as Error).message);}}}><span><Icon size={19}/></span><span><strong>{source.title}</strong><small>{source.note}</small></span>{existing?<Check size={17}/>:<Plus size={17}/>}</button>;})}</div>{!results.length&&<div className="cs-empty-detail"><FolderOpen size={26}/><p>{mode==='tasks'?'Chưa có việc phù hợp. Bạn có thể tạo một việc mới trong bộ sưu tập.':'Chưa có nội dung phù hợp với lựa chọn này.'}</p></div>}{error&&<p className="cs-error" role="alert">{error}</p>}
  </LifeDialog>;
}

export function CollectionProfileEntry({onOpen}:{onOpen:()=>void}){
  const {data,ready}=useCollections(),folders=data.folders.filter(folder=>!folder.deletedAt);
  return <button className="cs-profile-entry" onClick={onOpen} disabled={!ready}><span className="cs-profile-folder"><CollectionFolderArt folder={folders.find(folder=>folder.pinned)||folders[0]||{color:'butter',sticker:'sparkles',cover:''}}/></span><span><small>GÓC RIÊNG CỦA BẠN</small><strong>Bộ sưu tập của tôi</strong><span>{folders.length?folders.length+' bộ · '+folders.reduce((n,folder)=>n+folder.items.length,0)+' mục đang giữ':'Gom điều cần nhớ cho từng dự định'}</span></span><ChevronRight size={18}/></button>;
}
export function PinnedCollectionShortcut({onOpen}:{onOpen:(id:string)=>void}){
  const {data,ready}=useCollections(),folder=data.folders.find(value=>value.pinned&&!value.deletedAt);
  if(!ready||!folder)return null;
  return <button className="cs-home-pin" onClick={()=>onOpen(folder.id)}><span><Pin size={16}/></span><span><small>BỘ SƯU TẬP ĐÃ GHIM</small><strong>{folder.name}</strong></span><span>{folder.items.length} mục</span><ChevronRight size={16}/></button>;
}

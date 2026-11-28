'use client';
import {useMemo,useState,type ReactNode} from 'react';
import {SavedContentLibrary} from './saved-content-library';
import {ArrowDownWideNarrow,ArrowUpRight,Bookmark,BookOpen,Check,ChevronRight,FolderOpen,FolderPlus,Plus,RefreshCw,Search,Sparkles,X} from 'lucide-react';
import {useLife} from './life-workspace';
import {useCollections} from './use-collections';
import {useCollectionConnections} from './use-collection-connections';
import {useSavedCommunity} from './use-saved-community';
import {CollectionFolderArt,CollectionTile} from './collection-folder';
import {CollectionSourcePicker} from './collection-source-picker';
import {SaveToCollection} from './collection-save';
import {LifeDialog} from './life-dialog';
import {appStorage} from '../lib/app-storage';
import {CHECKLIST_KEY,validChecklistRecord} from '../lib/checklists.mjs';
import {resolveCollectionContent,type CollectionContentContext} from '../lib/collections-content';
import {buildSavedLibrary,filterSavedLibrary,SAVED_FILTERS,savedText,savedSourceName,type SavedLibraryItem,type SavedMark} from '../lib/saved-library';
import type {CollectionSource} from '../lib/collections';
import type {SavedEntry} from './personal-menu';

const markNames={legacy:'Sự Cố',laundry:'Giặt đồ',guide:'Cẩm nang',checklist:'Checklist',meal:'Ăn uống',look:'Mặc gì',pet:'Thú cưng',community:'Khám phá'};
type Props={renderAppIcon?:(id:string)=>ReactNode;entries:SavedEntry[];savedIds:string[];savedReady:boolean;savedError:string;onToggleSaved:(id:string)=>boolean;onOpenSource:(source:CollectionSource)=>void;onOpenCollections:(id?:string|null)=>void;onOpenExplore:(postId?:string)=>void;notify:(message:string)=>void};
export function SavedWorkspace({renderAppIcon,entries,savedIds,savedReady,savedError,onToggleSaved,onOpenSource,onOpenCollections,onOpenExplore,notify}:Props){
 const life=useLife(),store=useCollections(),native=useCollectionConnections(),community=useSavedCommunity(true);
 const [query,setQuery]=useState(''),[category,setCategory]=useState('all'),[sort,setSort]=useState('kept'),[sourceApp,setSourceApp]=useState(''),[limit,setLimit]=useState(30);
 const [panel,setPanel]=useState<'add'|'catalog'|null>(null),[catalogQuery,setCatalogQuery]=useState(''),[picking,setPicking]=useState(false),[saving,setSaving]=useState<CollectionSource|null>(null),[itemKey,setItemKey]=useState<string|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const ready=life.ready&&store.ready&&native.ready&&savedReady,folders=store.data.folders.filter(f=>!f.deletedAt).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updatedAt-a.updatedAt);
 const context:CollectionContentContext={tasks:native.tasks,checklists:native.checklists,reading:life.values.guides,editorialGuides:native.editorialGuides,at:Date.now(),nativeRecords:native.records,nativeReady:native.ready,nativeIssues:{clothing:life.conflicts.clothing?'conflict':life.recovery?.clothing?'unreadable':undefined}};
 const items=useMemo(()=>ready?buildSavedLibrary({entries,savedIds,folders,records:native.records,context,values:life.values,conflicts:life.conflicts,checklists:native.checklists,feed:community.feed}):[],[ready,entries,savedIds,store.data,native.records,native.tasks,native.checklists,life.values,life.conflicts,community.feed,native.editorialGuides]);
 const counts=Object.fromEntries(SAVED_FILTERS.map(([id])=>[id,id==='all'?items.length:id==='folders'?folders.length:items.filter(i=>i.category===id).length]));
 const results=filterSavedLibrary(items,{query,category,sort,app:sourceApp}),shownFolders=folders.filter(f=>!query.trim()||savedText(f.name+' '+f.description).includes(savedText(query.trim()))),item=items.find(i=>i.key===itemKey);
 const catalog=entries.filter(e=>e.kind==='Hướng dẫn'&&!e.id.startsWith('app:')&&savedText(e.title+' '+e.note).includes(savedText(catalogQuery.trim())));
 const reset=()=>{setQuery('');setCategory('all');setSourceApp('');setSort('kept');setLimit(30);};
 const open=(row:SavedLibraryItem)=>{
  if(row.postId){onOpenExplore(row.postId);return;}
  if(['note','photo','file','link'].includes(row.source.kind)&&row.folders.length){onOpenCollections(row.folders[0].id);return;}
  onOpenSource(row.source);
 };
 const remove=async(mark:SavedMark)=>{
  if(busy)return;setBusy(true);setError('');
  try{
   let ok=false;
   if(mark.kind==='legacy'||mark.kind==='laundry')ok=onToggleSaved(mark.id);
   else if(mark.kind==='guide')ok=onToggleSaved('life:'+mark.id);
   else if(mark.kind==='community')ok=await community.remove(mark.id);
   else if(mark.kind==='checklist'){
    const value=JSON.parse(appStorage.getItem(CHECKLIST_KEY)||'null');if(!validChecklistRecord(value))throw new Error('Chưa đọc được Checklist. Mở nguồn để kiểm tra lại.');
    ok=appStorage.setItem(CHECKLIST_KEY,JSON.stringify({...value,saved:value.saved.filter((id:string)=>id!==mark.id),updatedAt:Date.now()}));
   }else if(mark.kind==='meal'){
    const value=life.values.pantry;if(!life.conflicts.pantry&&value.os)ok=life.set('pantry',{...value,os:{...value.os,favorites:value.os.favorites.filter(id=>id!==mark.id)},updatedAt:Date.now()});
   }else if(mark.kind==='look'){
    const value=life.values.clothing;if(!life.conflicts.clothing)ok=life.set('clothing',{...value,pins:value.pins.filter(id=>id!==mark.id),updatedAt:Date.now()});
   }else if(mark.kind==='pet'){
    const value=life.values.pets;if(!life.conflicts.pets&&value.extras)ok=life.set('pets',{...value,extras:{...value.extras,savedGuides:value.extras.savedGuides.filter(id=>id!==mark.id)},updatedAt:Date.now()});
   }
   if(!ok)throw new Error('Chưa bỏ được dấu lưu. Dữ liệu vẫn được giữ; hãy kiểm tra nguồn rồi thử lại.');
   setItemKey(null);notify('Đã bỏ dấu lưu ở '+markNames[mark.kind]+'. Các mục trong thư mục vẫn được giữ.');
  }catch(e){setError((e as Error).message);}finally{setBusy(false);}
 };
 const folderImages=(id:string)=>folders.find(f=>f.id===id)?.items.map(i=>resolveCollectionContent(i,context).image).filter(Boolean)||[];
 return <div className="sv-workspace">
  <header className="sv-intro"><div className="sv-heading"><h2 aria-label="Mục đã lưu. Dễ tìm lại"><span className="sv-title-main">Mục đã lưu</span><span className="sv-title-sub">Dễ tìm lại</span></h2><div className="sv-art" aria-hidden="true"><img src="/images/saved-library/saved-inbox-v1.webp" width={384} height={384} alt="" decoding="async"/></div></div><div className="sv-summary" role="group" aria-label="Tóm tắt mục đã lưu"><div className="sv-stat"><strong>{ready?items.length:'—'}</strong><span>Nội dung</span></div><div className="sv-stat"><strong>{store.ready?folders.length:'—'}</strong><span>Bộ sưu tập</span></div><button onClick={()=>{setError('');setPanel('add');}}><Plus size={15}/>Giữ thêm</button></div></header>
  <label className="sv-search"><Search size={18}/><input aria-label="Tìm trong mục Đã lưu" placeholder="Tìm tên, nguồn hoặc thư mục…" value={query} onChange={e=>{setQuery(e.target.value);setLimit(30);}}/>{query&&<button aria-label="Xoá từ khoá tìm kiếm" onClick={()=>setQuery('')}><X size={16}/></button>}</label>
  <nav className="sv-filters" aria-label="Loại nội dung đã lưu">{SAVED_FILTERS.filter(([id])=>['all','folders'].includes(id)||id===category||counts[id]>0).map(([id,title])=><button key={id} aria-pressed={category===id} onClick={()=>{setCategory(id);setLimit(30);}}>{title}<span>{counts[id]}</span></button>)}</nav>
  {ready&&category==='all'&&!query&&!sourceApp&&<section className="sv-folders"><div className="sv-section-heading"><h3>Bộ sưu tập của bạn</h3><button onClick={()=>onOpenCollections()}>Xem tất cả<ChevronRight size={14}/></button></div>{folders.length?<div className="sv-folder-strip">{folders.slice(0,4).map(f=><CollectionTile key={f.id} folder={f} images={folderImages(f.id)} detail={f.items.length+' mục'} onOpen={()=>onOpenCollections(f.id)}/>)}</div>:<button className="sv-folder-invite" onClick={()=>onOpenCollections()}><CollectionFolderArt folder={{color:'butter',sticker:'sparkles',cover:'',presentation:'auto'}}/><span><strong>Một thư mục cho điều đang cần.</strong><small>Gom nội dung theo dự định của bạn.</small></span><ArrowUpRight size={18}/></button>}</section>}
  {category!=='folders'&&<div className="sv-toolbar"><label>Nguồn<select aria-label="Lọc nguồn đã lưu" value={sourceApp} onChange={e=>{setSourceApp(e.target.value);setLimit(30);}}><option value="">Mọi nguồn</option>{[...new Set(items.map(i=>i.app||'personal'))].map(id=><option key={id} value={id}>{savedSourceName(id)}</option>)}</select></label><label><ArrowDownWideNarrow size={15}/><select aria-label="Sắp xếp nội dung đã lưu" value={sort} onChange={e=>setSort(e.target.value)}><option value="kept">Mới giữ trước</option><option value="name">Tên A–Z</option><option value="source">Theo nguồn</option></select></label></div>}
  {!ready?<div className="sv-loading" role="status"><span/><span/><span/>Đang gom nội dung đã lưu…</div>:category==='folders'?<><p className="sv-result-count" role="status">{shownFolders.length} bộ sưu tập</p><div className="sv-folder-grid">{shownFolders.map(f=><CollectionTile key={f.id} folder={f} images={folderImages(f.id)} detail={f.items.length+' mục'} onOpen={()=>onOpenCollections(f.id)}/>)}</div>{!shownFolders.length&&<div className="sv-empty"><FolderOpen size={34}/><h3>{query?'Chưa có thư mục phù hợp.':'Gom một bộ cho riêng bạn.'}</h3><p>Tạo thư mục và chọn nội dung từ các mini app.</p><button onClick={()=>onOpenCollections()}>Mở Bộ sưu tập<ArrowUpRight size={15}/></button></div>}</>:<><div className="sv-section-heading"><h3>{sourceApp?savedSourceName(sourceApp):category==='all'?'Những điều đã giữ':SAVED_FILTERS.find(([id])=>id===category)?.[1]}</h3><span className="sv-result-count" role="status">{results.length} mục{community.loading?' · Đang tải thêm…':''}</span></div><SavedContentLibrary items={results} focused={!!sourceApp||category!=='all'||!!query.trim()} limit={limit} data={{context,values:life.values,receipts:native.laundry?.receipts||[],feed:community.feed}} onOpen={open} onOptions={key=>{setError('');setItemKey(key);}} onFolder={onOpenCollections} onSource={id=>{setSourceApp(id==='all'?'':id);setCategory('all');setLimit(30);}} renderAppIcon={renderAppIcon}/>{(!!sourceApp||category!=='all'||!!query.trim())&&results.length>limit&&<button className="sv-load-more" onClick={()=>setLimit(n=>n+30)}>Xem thêm {Math.min(30,results.length-limit)} mục</button>}{!results.length&&!community.loading&&<div className="sv-empty"><span className="sv-empty-icon"><Bookmark size={32}/><Sparkles size={16}/></span><h3>{query||sourceApp||category!=='all'?'Chưa tìm thấy nội dung phù hợp.':'Điều hữu ích, để dành ở đây.'}</h3><p>{query||sourceApp||category!=='all'?'Thử từ khoá ngắn hơn hoặc xem mọi nguồn.':'Giữ món ăn, cẩm nang, Checklist hoặc một nội dung vào thư mục để xem lại tại đây.'}</p><button onClick={query||sourceApp||category!=='all'?reset:()=>setPanel('add')}>{query||sourceApp||category!=='all'?'Xoá bộ lọc':'Chọn nội dung để giữ'}<Plus size={15}/></button></div>}</>}
  {community.feed.next&&<button className="sv-load-more" disabled={community.loading} onClick={()=>void community.loadMore()}>{community.loading?'Đang tải…':'Tải thêm nội dung Khám phá'}</button>}
  {community.error&&<div className="sv-notice" role="status"><p>{community.error}</p><button onClick={community.refresh}><RefreshCw size={14}/>Thử lại</button><button onClick={()=>onOpenExplore()}>Mở Khám phá</button></div>}
  {(savedError||store.error||native.errors.length>0)&&<p className="sv-notice" role="status">{savedError||store.error||'Một số nguồn đang chờ kiểm tra hoặc chọn bản dữ liệu. Mở mini app gốc để tiếp tục.'}</p>}
  <footer className="sv-footer"><Bookmark size={14}/><p>Nội dung được cập nhật từ nơi bạn đã lưu. Một mục ở nhiều thư mục được hiển thị một lần.</p></footer>
  {panel==='add'&&<LifeDialog title="Giữ thêm một điều" className="cs-dialog" onClose={()=>setPanel(null)}><p className="cs-caption">Chọn cách bạn muốn tìm lại lần sau.</p><div className="sv-add-options"><button onClick={()=>{setPanel(null);setPicking(true);}}><FolderPlus size={25}/><span><strong>Gom vào bộ sưu tập</strong><small>Ảnh, ghi chú, tài liệu và nội dung từ mini app</small></span><ChevronRight size={17}/></button><button onClick={()=>{setCatalogQuery('');setPanel('catalog');}}><BookOpen size={24}/><span><strong>Lưu một cẩm nang</strong><small>Chọn hướng dẫn hữu ích để xem lại</small></span><ChevronRight size={17}/></button></div></LifeDialog>}
  {panel==='catalog'&&<LifeDialog title="Chọn cẩm nang" className="cs-dialog sv-catalog" scrollBody onClose={()=>setPanel(null)}><label className="cs-search"><Search size={17}/><input aria-label="Tìm cẩm nang để lưu" value={catalogQuery} onChange={e=>setCatalogQuery(e.target.value)} placeholder="Tên hướng dẫn, tình huống…"/></label><div className="sv-catalog-list">{catalog.map(entry=>{const kept=savedIds.includes(entry.id);return <article key={entry.id}><span className={'personal-row-icon tone-'+entry.tone}><entry.Icon size={20}/></span><span><strong>{entry.title}</strong><small>{entry.kind}</small></span><button disabled={!savedReady||!!savedError} aria-pressed={kept} aria-label={(kept?'Bỏ lưu ':'Lưu ')+entry.title} onClick={()=>{if(!onToggleSaved(entry.id))notify("Chưa thay đổi được dấu lưu. Hãy kiểm tra nguồn dữ liệu rồi thử lại.");}}>{kept?<Check size={18}/>:<Plus size={18}/>}</button></article>;})}</div>{!catalog.length&&<p className="cs-caption">Chưa có hướng dẫn phù hợp. Thử từ khoá khác.</p>}</LifeDialog>}
  {picking&&!saving&&<CollectionSourcePicker includeTools={false} onClose={()=>setPicking(false)} onChoose={source=>{setPicking(false);setSaving(source);}}/>}
  {saving&&<SaveToCollection source={saving} onClose={()=>setSaving(null)} onSaved={f=>notify('Đã giữ vào '+f.name+'.')}/>}
  {item&&<LifeDialog title={item.title} className="cs-dialog" onClose={()=>{if(!busy)setItemKey(null);}}><p className="cs-caption">{item.label}{item.folders.length?' · Trong '+item.folders.length+' bộ sưu tập':''}</p><div className="sv-item-actions"><button onClick={()=>{setItemKey(null);open(item);}}><ArrowUpRight size={19}/>Mở nội dung gốc</button>{!item.postId&&<button onClick={()=>{setItemKey(null);setSaving(item.source);}}><FolderPlus size={19}/>Giữ vào bộ sưu tập</button>}{item.folders.map(f=><button key={f.id} onClick={()=>{setItemKey(null);onOpenCollections(f.id);}}><FolderOpen size={19}/><span>Mở thư mục {f.name}</span></button>)}{item.marks.map(mark=><button className="sv-unmark" disabled={busy} key={mark.kind+mark.id} onClick={()=>void remove(mark)}><Bookmark size={18}/><span>Bỏ dấu lưu ở {markNames[mark.kind]}</span></button>)}</div>{item.marks.length>0&&<p className="cs-caption">Bỏ dấu lưu tại nguồn này. Nội dung gốc và các mục đã giữ trong thư mục vẫn còn.</p>}{error&&<p className="cs-error" role="alert">{error}</p>}</LifeDialog>}
 </div>;
}

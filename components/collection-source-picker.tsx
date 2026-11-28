'use client';
import {useEffect,useMemo,useState} from 'react';
import {Archive,Check,FileText,FolderPlus,Image,Layers,Plus,Search,StickyNote} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {useCollectionConnections} from './use-collection-connections';
import {useAccount} from './account-provider';
import {SaveToCollection} from './collection-save';
import {COLLECTION_APP_NAMES} from '../lib/collection-sources.mjs';
import {collectionAcceptsSource,collectionItemGroup} from '../lib/collection-presentation.mjs';
import {collectionSameSource} from '../lib/collections-records.mjs';
import {nativeCollectionSource,type CollectionNativeRecord} from '../lib/collection-native';
import type {CollectionFolder,CollectionSource} from '../lib/collections';
import {cmsListed} from '../lib/cms-guide-presentation';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
const fold=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase();
const icons={cards:Layers,documents:FileText,notes:StickyNote,photos:Image,files:Archive};
const sourceApp=(source:CollectionSource)=>source.kind==='record'?(source as CollectionNativeRecord).app:source.kind==='task'?'tasks':source.kind==='guide'?'explore':source.kind==='checklist'?'checklist':source.refId||'';
export function CollectionSourcePicker({folder,app,includeTools=true,onClose,onChoose}:{folder?:CollectionFolder;app?:string;includeTools?:boolean;onClose:()=>void;onChoose:(source:CollectionSource)=>void}){
  const {records,ready,errors,tasks,checklists,savedGuides,editorialGuides}=useCollectionConnections();
  const [query,setQuery]=useState(''),[appId,setAppId]=useState(app||''),[tab,setTab]=useState<'mine'|'library'|'tools'>('mine'),[limit,setLimit]=useState(40),[error,setError]=useState('');
  useEffect(()=>setLimit(40),[query,appId,tab]);
  const tools=Object.entries(COLLECTION_APP_NAMES).map(([refId,title])=>({kind:'tool',refId,title}) as CollectionSource);
  const results=useMemo(()=>{
    const guides=editorialGuides.filter(cmsListed).filter(g=>tab==='library'||savedGuides.includes(g.id)).map(g=>({kind:'guide' as const,refId:g.id,title:g.title}));
    const checklistSources=[...CHECKLIST_TEMPLATES,...(checklists?.custom||[])].filter(c=>tab==='library'||(checklists?.saved||[]).includes(c.id)||(checklists?.custom||[]).some((r:any)=>r.id===c.id)).map(c=>({kind:'checklist' as const,refId:c.id,title:c.title}));
    const candidates:CollectionSource[]=tab==='tools'?tools:[...records.filter(record=>!record.unlisted&&record.library===(tab==='library')),...guides,...checklistSources,...(tab==='mine'?tasks.filter((t:any)=>t.promoted&&!t.deletedAt).map((t:any)=>({kind:'task',refId:t.id,title:t.text} as CollectionSource)):[])];
    return candidates.filter(source=>(includeTools||source.kind!=='tool')&&(!folder||collectionAcceptsSource(folder,source))&&(!appId||sourceApp(source)===appId||source.kind==='record'&&(appId==='profile'&&source.refId==='note'||appId==='mood'&&source.refId==='journal'))&&(!query.trim()||fold(source.title+' '+(COLLECTION_APP_NAMES[sourceApp(source) as keyof typeof COLLECTION_APP_NAMES]||sourceApp(source))).includes(fold(query.trim()))));
  },[records,tab,folder,appId,query,tasks,checklists,savedGuides,includeTools,editorialGuides]);
  const choose=(source:CollectionSource)=>{if(!includeTools&&source.kind==='tool')return;try{onChoose(source.kind==='record'?nativeCollectionSource(source as CollectionNativeRecord):source);}catch(cause){setError((cause as Error).message);}};
  return <LifeDialog title={app?'Giữ từ '+COLLECTION_APP_NAMES[app as keyof typeof COLLECTION_APP_NAMES]:'Nội dung từ mini app'} onClose={onClose} initialFocus="panel" className="cs-dialog cs-source-picker" scrollBody>
    <p className="cs-caption">Liên kết về bản gốc. Nội dung và trạng thái được cập nhật khi bạn mở lại.</p>
    {includeTools&&app&&(!folder||collectionAcceptsSource(folder,{kind:'tool'}))&&<button className="cs-source-tool" onClick={()=>choose({kind:'tool',refId:app,title:COLLECTION_APP_NAMES[app as keyof typeof COLLECTION_APP_NAMES]})}><FolderPlus size={19}/><span>Lưu mini app này</span><Plus size={17}/></button>}
    <label className="cs-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} aria-label="Tìm nội dung mini app" placeholder="Tìm tên nội dung…"/></label>
    <label className="cs-field cs-source-app">Nguồn nội dung<select value={appId} onChange={e=>setAppId(e.target.value)}><option value="">Mọi mini app</option>{Object.entries(COLLECTION_APP_NAMES).map(([id,name])=><option key={id} value={id}>{name}</option>)}{tab!=='tools'&&<option value="checklist">Checklist</option>}</select></label>
    <nav className="cs-filters" aria-label="Nguồn giữ vào thư mục">{([['mine','Của bạn'],['library','Có sẵn'],['tools','Mini app']] as const).filter(([id])=>id!=='tools'||includeTools&&(!folder||collectionAcceptsSource(folder,{kind:'tool'}))).map(([id,name])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)}>{name}</button>)}</nav>
    {!ready?<p className="cs-caption" role="status">Đang đọc nội dung của bạn…</p>:<><p className="cs-result-count" role="status">{results.length} nội dung phù hợp{folder?' · Theo loại thư mục':''}</p><div className="cs-picker-list">{results.slice(0,limit).map(source=>{const record=source.kind==='record'?source as CollectionNativeRecord:null,Icon=icons[collectionItemGroup(source) as keyof typeof icons]||FileText,exists=folder?.items.some(item=>collectionSameSource(item,source));return <button key={source.kind+':'+source.refId+':'+source.runId} disabled={exists} onClick={()=>choose(source)}><span><Icon size={19}/></span><span><strong>{source.title}</strong><small>{record?COLLECTION_APP_NAMES[record.app as keyof typeof COLLECTION_APP_NAMES]+' · '+record.label+(record.done?' · Đã xong':''):source.kind==='tool'?'Lối mở công cụ với dữ liệu của bạn':source.kind==='task'?'Việc của bạn':source.kind==='checklist'?'Checklist trong app':'Cẩm nang trong app'}</small></span>{exists?<Check size={17}/>:<Plus size={17}/>}</button>;})}</div>{results.length>limit&&<button className="cs-secondary" onClick={()=>setLimit(limit+40)}>Xem thêm {Math.min(40,results.length-limit)} mục</button>}{!results.length&&<div className="cs-empty-detail"><FileText size={26}/><h3>Chưa có nội dung phù hợp.</h3><p>{tab==='mine'?'Chọn nguồn khác hoặc xem nội dung có sẵn. Nội dung bạn tạo và lưu ở mini app sẽ xuất hiện tại đây.':'Thử nguồn khác hoặc từ khoá ngắn hơn.'}</p></div>}</>}
    {!!errors.length&&<p className="cs-caption" role="status">Một số nguồn chưa đọc được hoặc đang chờ bạn chọn bản dữ liệu. Mở công cụ gốc để kiểm tra.</p>}{error&&<p className="cs-error" role="alert">{error}</p>}
  </LifeDialog>;
}
export function CollectionAppButton({app}:{app:string}){
  const account=useAccount(),owner=account.session.account?.id||'guest';
  const [scope,setScope]=useState(owner);
  const [open,setOpen]=useState(false),[source,setSource]=useState<CollectionSource|null>(null);
  useEffect(()=>{setOpen(false);setSource(null);setScope(owner);},[owner]);
  return <><button type="button" className="round-icon-button cs-app-button" aria-label={'Bộ sưu tập từ '+COLLECTION_APP_NAMES[app as keyof typeof COLLECTION_APP_NAMES]} title="Giữ vào Bộ sưu tập" onClick={()=>{setScope(owner);setSource(null);setOpen(true);}}><FolderPlus size={20}/></button>{scope===owner&&open&&!source&&<CollectionSourcePicker app={app} onClose={()=>setOpen(false)} onChoose={setSource}/>} {scope===owner&&open&&source&&<SaveToCollection source={source} onClose={()=>setSource(null)} onSaved={()=>{setOpen(false);setSource(null);}}/>}</>;
}
export function CollectionRecordDialog({source,onClose,onContinue}:{source:CollectionSource;onClose:()=>void;onContinue:(record:CollectionNativeRecord)=>void}){
  const {records,ready}=useCollectionConnections(),record=records.find(r=>r.refId===source.refId&&r.runId===source.runId);
  return <LifeDialog title={record?.title||source.title} onClose={onClose} className="cs-dialog" initialFocus="panel" scrollBody footer={record&&(record.url?<a className="cs-primary" href={record.url} target="_blank" rel="noopener noreferrer">Mở nguồn gốc</a>:<button className="cs-primary" onClick={()=>onContinue(record)}>Mở {COLLECTION_APP_NAMES[record.app as keyof typeof COLLECTION_APP_NAMES]}</button>)}>
    {!ready?<p role="status">Đang đọc bản gốc…</p>:record?<><p className="cs-caption">{record.label} · {record.library?'Nội dung có sẵn trong app':'Bản gốc đang lưu trong công cụ'}{record.done?' · Đã xong':''}</p>{record.image&&<img className="cs-preview-image" src={record.image} alt={record.title}/>}<p className="cs-note-content">{record.body||'Mở công cụ để xem nội dung và các thao tác liên quan.'}</p><p className="cs-caption">Nút bên dưới mở công cụ gốc. Thao tác xem tại đây không thay đổi dữ liệu.</p></>:<p role="status">Nội dung gốc không còn hoặc nguồn đang chờ kiểm tra dữ liệu. Liên kết trong thư mục vẫn được giữ.</p>}
  </LifeDialog>;
}

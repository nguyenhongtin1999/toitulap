'use client';
import {LaundryRunCard} from './laundry-flow-workspace';
import {laundryFlow} from '../lib/laundry-flow.mjs';
import {MovingBoxCard} from './moving-box-card';
import {WardrobeGarmentCard,WardrobeLocationCard,WardrobeOrganizeCard,WardrobeGuideCard,WardrobeCareSessionCard} from './wardrobe-cards';
import {WARDROBE_GUIDES} from '../content/wardrobe-guides';
import {clothingStorage} from '../lib/clothing-storage.mjs';
import {clothingWearer,wearerCatalog} from '../lib/clothing-wearer.mjs';
import {wardrobeCare,wardrobeEntry} from '../lib/wardrobe-domain.mjs';
import type {WardrobeCareState} from '../lib/wardrobe-types';
import {useEffect,useId,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowLeft,ArrowUpRight,BookmarkCheck,BookOpen,ChevronLeft,ChevronRight,FileText,FolderOpen,Image as ImageIcon,Link2,MoreHorizontal,Search} from 'lucide-react';
import {HousingRoomCard,HousingRecordCard} from './housing-shared';
import {housingView} from '../lib/housing-domain.mjs';
import {BudgetJar,BudgetStatus} from './wallet-budget-ui';
import {SourceContentCard} from './source-content-card';
import {ChecklistLibraryCard,type ChecklistCardTemplate} from './checklist-card';
import {RecipeCard} from './recipe-card';
import {KitchenMealCard,KitchenPortionCard} from './kitchen-cards';
import {ClothingSavedCard} from './clothing-ui';
import {NotesCard} from './notes-genz';
import {LaundryReceiptCard,type LaundryReceipt} from './laundry-receipt-card';
import {UserAvatar} from './user-avatar';
import {ExploreEditorialCard,ExploreVideoCard,ExplorePodcastCard} from './explore-content-card';
import {GuideCard} from './guide-card';
import {findExploreContent} from '../lib/explore-content';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {RECIPES} from '../content/meal-catalog';
import {CLOTHING_LOOKS,type ClothingPiece} from '../content/clothing-catalog';
import {GUIDES} from '../content/guides';
import {currentChecklistRuns} from '../lib/checklists.mjs';
import {groupSavedLibrary,type SavedLibraryItem,type SavedFeed} from '../lib/saved-library';
import type {CollectionContentContext} from '../lib/collections-content';
import type {LifeValues} from '../lib/life-tools';

type CardContext={context:CollectionContentContext;values:Partial<LifeValues>;receipts: LaundryReceipt[];feed:SavedFeed};
export function SavedContentCard({row,data,onOpen}:{row:SavedLibraryItem;data:CardContext;onOpen:()=>void}){
 const {source}=row,record=data.context.nativeRecords?.find(r=>r.refId===source.refId&&r.runId===source.runId),body=record?.body||source.note||row.subtitle;
 const footer=<span className="th-record-footer"><strong>{row.missing?'Kiểm tra nguồn':'Mở nội dung'}<ArrowUpRight size={14}/></strong></span>;
 const base={title:row.title,label:row.label,status:row.missing?'Cần kiểm tra':'Đã lưu',onOpen,footer};
 if(row.missing)return <SourceContentCard {...base} kind="saved" lead={<span className="sv-document-mark"><Search size={29}/></span>} note={row.subtitle}/>;
 if(source.kind==='checklist'){
  const t=[...CHECKLIST_TEMPLATES,...(data.context.checklists?.custom||[])].find(t=>t.id===source.refId);
  if(t){const run=source.runId?data.context.checklists?.runs.find((r:any)=>r.id===source.runId):currentChecklistRuns(data.context.checklists||{runs:[]},t,data.context.at).sort((a:any,b:any)=>b.updatedAt-a.updatedAt)[0];
   const template:ChecklistCardTemplate={...t,...(run?{title:run.title,items:run.items}:{}),kind:run?.kind||t.kind};
   return <ChecklistLibraryCard template={template} run={run} compact className="th-checklist-mini" ariaLabel={'Checklist đã lưu: '+row.title} onOpen={onOpen}/>;
  }
 }
 if(source.refId==='moving-box'&&data.values.moving){const box=data.values.moving.boxes?.find(b=>b.id===source.runId);if(box)return <MovingBoxCard box={box} onOpen={onOpen}/>;}
 if(source.refId==='room'&&data.values.moving){const room=data.values.moving.rooms.find(r=>r.id===source.runId);if(room)return <HousingRoomCard room={room} moving={data.values.moving} onOpen={onOpen}/>;}
 if(source.refId?.startsWith('housing-')&&data.values.moving){const item=housingView(data.values.moving).records.find(r=>r.id===source.runId&&'housing-'+r.kind===source.refId);if(item)return <HousingRecordCard record={item} onOpen={onOpen}/>;}
 if(source.refId==='wallet-cycle'){const cycle=data.values.finance?.budget?.cycles.find(c=>c.id===source.runId);if(cycle)return <button type="button" className="wb-saved-plan wallet-budget-plan" onClick={onOpen} aria-label={'Mở kế hoạch '+cycle.title}><header><BudgetStatus>Kế hoạch kỳ nhận tiền</BudgetStatus><ArrowUpRight size={18}/></header><div className="wb-saved-jars">{cycle.envelopes.slice(0,3).map(e=><BudgetJar key={e.id} item={e}/>)}</div><h4>{cycle.title}</h4><small>{cycle.startDate.split('-').reverse().join('/')} · {cycle.envelopes.length} hũ · {cycle.status==='closed'?'Đã kết thúc':'Đang dùng'}</small><footer>Mở đúng kỳ trong Ví<ArrowUpRight size={15}/></footer></button>;}
 if(source.refId==='recipe'){const recipe=RECIPES.find(r=>r.id===source.runId);if(recipe)return <RecipeCard recipe={recipe} onOpen={onOpen}/>;}
 if(source.refId==='meal'){const meal=data.values.pantry?.meals.find(m=>m.id===source.runId);if(meal)return <KitchenMealCard meal={meal} onOpen={onOpen}/>;}
 if(source.refId==='stored-portion'){const kitchen=data.values.pantry?.kitchen,portion=kitchen?.portions.find(p=>p.id===source.runId);if(portion)return <KitchenPortionCard portion={portion} batch={kitchen?.batches.find(b=>b.id===portion.batchId)} onOpen={onOpen}/>;}
 if(source.refId==='wardrobe-guide'){const guide=WARDROBE_GUIDES.find(g=>g.id===source.runId);if(guide)return <WardrobeGuideCard guide={guide} onOpen={onOpen}/>;}
 if(data.values.clothing){const c=data.values.clothing;
  if(source.refId==='laundry-run'){const run=laundryFlow(c).runs.find((r:any)=>r.id===source.runId);if(run)return <LaundryRunCard run={run} onOpen={onOpen}/>;}
  if(source.refId==='clothing-item'){const piece=(wearerCatalog(clothingWearer(c),c.personal||[]) as ClothingPiece[]).find(p=>p.id===source.runId);if(piece&&wardrobeEntry(c,piece.id))return <WardrobeGarmentCard piece={piece} state={c} onOpen={onOpen}/>;}
  if(source.refId==='clothing-location'){const location=clothingStorage(c).locations.find((l:any)=>l.id===source.runId);if(location)return <WardrobeLocationCard location={location} state={c} onOpen={onOpen}/>;}
  if(source.refId==='clothing-organize'){const run=clothingStorage(c).runs.find((r:any)=>r.id===source.runId);if(run)return <WardrobeOrganizeCard run={run} onOpen={onOpen}/>;}
  if(source.refId==='clothing-care'){const session=(wardrobeCare(c) as WardrobeCareState).sessions.find(r=>r.id===source.runId);if(session)return <WardrobeCareSessionCard session={session} state={c} onOpen={onOpen}/>;}
 }
 if(source.refId==='clothing-board'||source.refId==='clothing-look'){
  const look=CLOTHING_LOOKS.find(l=>l.id===source.runId),board=source.refId==='clothing-board'?data.values.clothing?.boards.find(b=>b.id===source.runId):look?{id:look.id,name:look.title,note:look.note,occasion:look.occasions[0],selection:look.selection,day:''}:null;
  if(board)return <ClothingSavedCard board={board} catalog={wearerCatalog(look?.who||clothingWearer(data.values.clothing),data.values.clothing?.personal||[]) as ClothingPiece[]} onOpen={onOpen}/>;
 }
 if(source.refId==='laundry-receipt'){const receipt=data.receipts.find(r=>r.id===source.runId);if(receipt)return <article className="th-record th-record--receipt"><LaundryReceiptCard receipt={receipt} compact onOpen={onOpen}/></article>;}
 if(source.kind==='note'||source.refId==='note'){
  const task=source.kind==='record'?data.context.tasks.find(n=>n.id===source.runId):undefined;
  return <NotesCard item={task||{id:row.key,text:row.title,notes:source.note||record?.body||'',createdAt:'Trong bộ sưu tập',promoted:false,done:false}} onOpen={onOpen}/>;
 }
 if(source.kind==='guide'){
  const guide=(data.context.editorialGuides??GUIDES).find(g=>g.id===source.refId);
  if(guide&&!('cmsVisibility' in guide&&guide.cmsVisibility==='withdrawn'))return <div className="sv-guide-native life-discovery"><GuideCard guide={guide} onOpen={onOpen} preview checks={data.context.reading.checks[guide.id]||[]}/></div>;
 }
 if(source.kind==='record'&&['media','editorial'].includes(source.refId||'')){
  const content=findExploreContent(source.runId||'');
  if(content?.kind==='video')return <ExploreVideoCard item={content.item} onOpen={onOpen}/>;
  if(content?.kind==='podcast')return <ExplorePodcastCard item={content.item} onOpen={onOpen}/>;
  if(content?.kind==='editorial')return <ExploreEditorialCard item={content.item} onOpen={onOpen}/>;
 }
 if(row.postId){const post=data.feed.posts.find(p=>p.id===row.postId);return <article className="ex-post sv-post"><header><UserAvatar name={post?.author_name||row.subtitle} accountId={post?.author_id} version={post?.author_avatar_version}/><div><strong>{post?.author_name||row.subtitle}</strong><small>Bài viết đã lưu</small></div></header><button type="button" className="sv-post-open" onClick={onOpen} aria-label={'Mở '+row.title}>{row.image&&<img src={row.image} alt="" loading="lazy"/>}<span>{post?.body||row.title}</span><small>Xem bài viết<ArrowUpRight size={14}/></small></button></article>;}
 if(source.kind==='photo')return <SourceContentCard {...base} kind="photo" lead={row.image?<span className="sv-photo-print"><img src={row.image} alt="" loading="lazy"/></span>:<span className="sv-document-mark"><ImageIcon size={32}/></span>} note={source.note}/>;
 if(source.kind==='guide'||row.category==='guides'){
  const steps=body.split('\n\n').filter(Boolean).slice(1);
  return <SourceContentCard {...base} kind="guide" note={body.split('\n\n')[0]} lead={<span className="th-guide-mark"><BookOpen size={29}/></span>}><span className="sv-preview-lines">{steps.slice(0,2).map((s,i)=><span key={i}><i>{i+1}</i><span>{s}</span></span>)}</span></SourceContentCard>;
 }
 const kind=source.kind==='file'||source.refId?.startsWith('paper')||source.refId==='dossier'?'dossier':source.kind==='link'?'link':source.refId==='journal'||source.refId==='message'?'letter':row.app==='money'?'payment':row.app==='calendar'?'agenda':'saved';
 const Icon=kind==='link'?Link2:FileText;
 return <SourceContentCard {...base} kind={kind} note={body} lead={row.image?<span className="th-home-photo"><img src={row.image} alt="" loading="lazy"/></span>:<span className={kind==='dossier'?'th-dossier-tab':'sv-document-mark'}><Icon size={31}/>{kind==='dossier'&&<span>{source.kind==='file'?'TỆP ĐÃ GIỮ':'TÀI LIỆU'}<small>{source.fileType||row.label}</small></span>}</span>}/>;
}

function SavedShelf({id,name,items,focused,limit,data,onOpen,onOptions,onSource,onFolder,renderAppIcon,initialOffset,onOffset}:{id:string;name:string;items:SavedLibraryItem[];focused:boolean;limit:number;data:CardContext;onOpen:(row:SavedLibraryItem)=>void;onOptions:(key:string)=>void;onSource:(id:string)=>void;onFolder:(id:string)=>void;renderAppIcon?:(id:string)=>ReactNode;initialOffset:number;onOffset:(id:string,left:number)=>void}){
 const regionId=useId(),rail=useRef<HTMLDivElement>(null),[edges,setEdges]=useState({left:false,right:false});
 const shown=items.slice(0,focused?limit:4);
 const measure=()=>{const n=rail.current;if(n)setEdges(prev=>{const left=n.scrollLeft>2,right=n.scrollLeft+n.clientWidth<n.scrollWidth-2;return prev.left===left&&prev.right===right?prev:{left,right};});};
 useLayoutEffect(()=>{const n=rail.current;if(n&&!focused){n.scrollLeft=Math.min(Math.max(0,initialOffset),Math.max(0,n.scrollWidth-n.clientWidth));measure();}},[focused]);
 useEffect(()=>{measure();const n=rail.current;if(!n||focused)return;const resize=new ResizeObserver(measure);resize.observe(n);return()=>resize.disconnect();},[focused,shown.length]);
 const move=(direction:number)=>{const n=rail.current;if(!n)return;const still=matchMedia('(prefers-reduced-motion: reduce)').matches||document.documentElement.dataset.reduceMotion==='true';n.scrollBy({left:direction*Math.max(180,n.clientWidth*.8),behavior:still?'auto':'smooth'});};
 return <section className="sv-source-shelf" data-source={id} aria-labelledby={regionId+'-title'}><header className="sv-source-heading"><span className="sv-source-glyph" aria-hidden="true">{renderAppIcon?.(id)||<FolderOpen size={22}/>}</span><div><h4 id={regionId+'-title'} tabIndex={-1}>{name}</h4><small>{items.length} nội dung đã giữ</small></div><button type="button" className="sv-source-all" onClick={()=>onSource(focused?'all':id)}>{focused?<><ArrowLeft size={12}/>Mọi nguồn</>:<>Xem tất cả<ArrowUpRight size={12}/></>}</button></header>
  <div ref={rail} id={regionId} className={focused?'sv-native-grid':'sv-source-rail'} data-left={edges.left||undefined} data-right={edges.right||undefined} onScroll={focused?undefined:()=>{const n=rail.current;if(n)onOffset(id,n.scrollLeft);measure();}} role="region" aria-label={'Nội dung đã lưu từ '+name} tabIndex={!focused&&items.length>1?0:undefined}>
   {shown.map(row=><div className="sv-native-item" key={row.key} data-saved-key={row.key} data-category={row.category}><SavedContentCard row={row} data={data} onOpen={()=>onOpen(row)}/><div className="sv-card-tools">{row.folders.length?<button type="button" className="sv-card-folder" aria-label={'Mở thư mục '+row.folders[0].name} onClick={()=>onFolder(row.folders[0].id)}><FolderOpen size={12}/><span>{row.folders[0].name}{row.folders.length>1?' · +'+(row.folders.length-1):''}</span></button>:<span className="sv-card-kept"><BookmarkCheck size={12}/>Đã giữ tại nguồn</span>}<button type="button" className="sv-card-menu" aria-label={'Tuỳ chọn '+row.title} onClick={()=>onOptions(row.key)}><MoreHorizontal size={19}/></button></div></div>)}
  </div>{!focused&&shown.length>1&&<div className="sv-shelf-bottom"><span>{shown.length<items.length?`Đang xem ${shown.length}/${items.length} nội dung`:'Vuốt ngang để xem thêm'}</span><div><button type="button" aria-label={'Cuộn '+name+' về trước'} aria-controls={regionId} disabled={!edges.left} onClick={()=>move(-1)}><ChevronLeft size={15}/></button><button type="button" aria-label={'Cuộn '+name+' tiếp theo'} aria-controls={regionId} disabled={!edges.right} onClick={()=>move(1)}><ChevronRight size={15}/></button></div></div>}{!focused&&items.length>shown.length&&<button type="button" className="sv-source-more" onClick={()=>onSource(id)}>Xem thêm {items.length-shown.length} nội dung trong {name}<ChevronRight size={14}/></button>}
 </section>;
}
export function SavedContentLibrary({items,focused,limit,data,onOpen,onOptions,onSource,onFolder,renderAppIcon}:{items:SavedLibraryItem[];focused:boolean;limit:number;data:CardContext;onOpen:(row:SavedLibraryItem)=>void;onOptions:(key:string)=>void;onSource:(id:string)=>void;onFolder:(id:string)=>void;renderAppIcon?:(id:string)=>ReactNode}){
 const root=useRef<HTMLDivElement>(null),anchor=useRef<string|null>(null),offsets=useRef<Record<string,number>>({});
 const groups=groupSavedLibrary(items);let remaining=limit;
 useEffect(()=>{if(!anchor.current||!root.current)return;const id=anchor.current;anchor.current=null;const section=Array.from(root.current.querySelectorAll<HTMLElement>('.sv-source-shelf')).find(n=>n.dataset.source===id),heading=section?.querySelector<HTMLElement>('h4');if(!section)return;const pane=root.current.closest<HTMLElement>('.mini-app-scroll');if(pane){const inset=Math.max(0,Number.parseFloat(getComputedStyle(pane).paddingTop)||0);pane.scrollTop=Math.max(0,pane.scrollTop+section.getBoundingClientRect().top-pane.getBoundingClientRect().top-inset-12);}else section.scrollIntoView?.({block:'nearest'});heading?.focus?.({preventScroll:true});},[items,focused]);
 return <div ref={root} className="task-hub sv-native-library" data-focused={focused||undefined}>{groups.map(group=>{const available=focused?Math.min(group.items.length,remaining):limit;remaining-=focused?available:0;return available>0?<SavedShelf {...group} key={group.id+':'+focused} focused={focused} limit={available} data={data} onOpen={onOpen} onOptions={onOptions} onSource={next=>{anchor.current=next==='all'?group.id:next;onSource(next);}} onFolder={onFolder} renderAppIcon={renderAppIcon} initialOffset={offsets.current[group.id]||0} onOffset={(id,left)=>{if(Number.isFinite(left))offsets.current[id]=Math.max(0,left);}}/>:null;})}</div>;
}

'use client';
import {useWebEditorial} from './use-web-editorial';
import {useCmsChannel} from './use-cms-channel';
import {cmsGuideCollection,cmsListed,cmsProject,cmsGuideRecord,newClothingGuide} from '../lib/cms-guide-presentation';
import {orderWebEditorialItems,presentGuide} from '../lib/editorial-presentation';

import type {ClothingReturnView,CaptureClothingView,WardrobeCareView,WardrobeStorageView} from '../lib/wardrobe-navigation';
import {WardrobeCareHub} from './wardrobe-care';
import {prepareClothingWrite,wardrobeChange,wardrobeEntryLabel,wardrobeEntry} from '../lib/wardrobe-domain.mjs';
import type {WardrobeLaunch,WardrobeTarget} from '../lib/wardrobe-types';
import {useCallback,useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ClothingFind,ClothingSwitch} from './clothing-find';
import {Images,Shirt,Bookmark,Search,Layers,Sun,Moon,WashingMachine,Heart,ArrowUpRight,Check,ChevronDown,ChevronRight,RotateCcw,Boxes} from 'lucide-react';
import { BentoDock, type DockAccent } from './bento-dock';
import {CLOTHING_APPS,CLOTHING_SLOTS,CLOTHING_PIECES,CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_GUIDES,CLOTHING_CARE,CLOTHING_PREPARE,CLOTHING_SOURCES,type ClothingPalette,type ClothingWearer,type ClothingView,type ClothingSlot,type ClothingSelection,type ClothingLook,type ClothingGuide,type ClothingOccasion,type ClothingPiece} from '../content/clothing-catalog';
import {clothingView,foldClothing,effectiveClothing,clothingReady,shuffleClothing,capsuleCombinations,recommendClothing,shuffleOwnedClothing,clothingExport} from '../lib/clothing-os.mjs';
import {CLOTHING_BOARD_LIMIT} from '../lib/clothing-records.mjs';
import type {ClothingBoard,ClothingLayout,ClothingState,ClothingWeather} from '../lib/clothing-types';
import {clothingDayKey,swapClothingPiece,wearClothingToday} from '../lib/clothing-fit.mjs';
import {chooseWearer,clothingWearer,otherWearer,wearerBoards,wearerLooks,wearerPalettes,wearerPieces} from '../lib/clothing-wearer.mjs';
import {useLife,LifeSaveStatus} from './life-workspace';
import {useAccount} from './account-provider';
import {LifeDialog} from './life-dialog';
import {TextExport,WorkspaceAlert} from './everyday-shared';
import {GarmentPhotos,OutfitCanvas} from './clothing-art';
import {ClothingItemEditor} from './clothing-item-editor';
import {undoClothingRemix,setClothingBoardDay} from '../lib/clothing-remix.mjs';
import type {ClothingCareScope} from './clothing-dayflow';
import {changeClothingCare,undoClothingCare} from '../lib/clothing-care.mjs';
import type {ClothingGarmentState} from './clothing-sections';
import {ClothingCompareTray,type ClothingAlbumSort} from './clothing-discovery';
import {toggleClothingCompare,filterClothingBoards,holdClothingPiece} from '../lib/clothing-discovery.mjs';
import {ClothingWardrobeModel} from './clothing-wardrobe-model';
import {ClothingStorageWorkspace,type ClothingStorageGuard} from './clothing-storage';
import {reconcileClothingStorage,clothingPlacementLabel} from '../lib/clothing-storage.mjs';
import {ClothingNow,type ClothingCorner} from './clothing-now';
import {ClothingAsk,ClothingSentence,ClothingTones,type ClothingAnswer} from './clothing-ask';
import {ClothingWho,ClothingWhoSwitch} from './clothing-who';
import {ClothingStudio,emptyClothingLayout,type ClothingStudioMode} from './clothing-studio';
import {ClothingRail} from './clothing-rail';
import {ClothingCareFolds,ClothingComparePage,ClothingGuidePage,ClothingGuideRows,ClothingLookPage,ClothingReadyPage,ClothingRewearPage} from './clothing-detail';
import {ClothingAlbum,ClothingDayPicker,ClothingDeck,ClothingLookCards,ClothingWeek} from './clothing-week';

export type ClothingExitGuard=(leave:()=>void)=>void;
export type ClothingLive={title:string;detail:string}|null;
type Props={resume?:ClothingReturnView;onCaptureView?:(capture:CaptureClothingView|null)=>void;initialWardrobe?:WardrobeLaunch|null;onWardrobeHandled?:()=>void;onWardrobeLaundry?:(target:WardrobeLaunch)=>void;onWardrobeRelated?:(app:'homecare'|'moving',id:string)=>void;onWardrobeNote?:(note:{title:string;body:string;source:string})=>void;view:ClothingView;onViewChange:(view:ClothingView)=>void;isDark:boolean;onAppearance:()=>void;onOpen:(app:'laundry'|'pack'|'calendar'|'money')=>void;onExitGuardChange:(guard:ClothingExitGuard|null)=>void;onLiveChange:(live:ClothingLive)=>void};
type Panel='search'|'control'|'switcher'|'replace'|'export'|'exit'|'delete'|'reload'|'item'|'delete-piece'|'schedule'|'pick-day'|null;
const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(x=>x!==id):[...items,id];
const sameSelection=(a:ClothingSelection,b:ClothingSelection)=>CLOTHING_SLOTS.every(s=>a[s.id]===b[s.id]);
const FIRST_PALETTE='blues';
const DOCK_TONE:Partial<Record<ClothingView,DockAccent>>={mix:'lime',capsule:'mint',palette:'ice',looks:'pink'};
const sameLayout=(a:ClothingLayout|undefined,b:ClothingLayout)=>JSON.stringify(a||emptyClothingLayout())===JSON.stringify(b);

export function ClothingWorkspace({resume,onCaptureView,initialWardrobe,onWardrobeHandled,onWardrobeLaundry,onWardrobeRelated,onWardrobeNote,view:rawView,onViewChange,isDark,onAppearance,onOpen,onExitGuardChange,onLiveChange}:Props){
 const life=useLife(),account=useAccount(),owner=account.isMember?account.session.account!.id:'guest';
 const restored=useRef(resume?.owner===owner?resume:undefined).current;
 const view=clothingView(rawView,CLOTHING_APPS) as ClothingView,page=useRef<HTMLDivElement>(null),pending=useRef<(()=>void)|null>(null),detailOrigin=useRef<{panel:'search'|null;top:number;focusLabel:string}>({panel:null,top:0,focusLabel:''}),activeOwner=useRef(owner);
 activeOwner.current=owner;
 const wardrobeGuard=useRef<ClothingStorageGuard|null>(null),registerWardrobeGuard=useCallback((guard:ClothingStorageGuard|null)=>{wardrobeGuard.current=guard;},[]);
 const [wardrobeLaunch,setWardrobeLaunch]=useState<WardrobeLaunch|null>(null),[storageLaunch,setStorageLaunch]=useState<WardrobeLaunch|null>(null),[draftBase,setDraftBase]=useState<ClothingState|null>(null);
 const storageGuard=useRef<ClothingStorageGuard|null>(null),registerStorageGuard=useCallback((guard:ClothingStorageGuard|null)=>{storageGuard.current=guard;},[]);
 const [host,setHost]=useState<Element|null>(null),[panel,setPanel]=useState<Panel>(restored?.panel||null),[detail,setDetail]=useState<'look'|'guide'|'compare'|'rewear'|null>(null),[draft,setDraft]=useState<ClothingState|null>(null),[feedback,setFeedback]=useState('');
 const [recent,setRecent]=useState<ClothingView[]>(['home']),[query,setQuery]=useState(restored?.query||''),[libraryQuery,setLibraryQuery]=useState(''),[style,setStyle]=useState('Tất cả'),[askStyle,setAskStyle]=useState('Tất cả'),[filterOccasion,setFilterOccasion]=useState('Tất cả'),[onlyPinned,setOnlyPinned]=useState(false);
 const [look,setLook]=useState(CLOTHING_LOOKS[0]),[selectedGuide,setGuide]=useState(CLOTHING_GUIDES[0]),[guideCategory,setGuideCategory]=useState('Tất cả'),[guideQuery,setGuideQuery]=useState('');
 const [replacement,setReplacement]=useState<{title:string;selection:ClothingSelection;board?:ClothingBoard}|null>(null),[removeBoard,setRemoveBoard]=useState<ClothingBoard|null>(null),[undoBoard,setUndoBoard]=useState<ClothingBoard|null>(null);
 const [care,setCare]=useState(CLOTHING_CARE[0].id),[wardrobeSlot,setWardrobeSlot]=useState<ClothingSlot>(restored?.slot||'top'),[wardrobeFilter,setWardrobeFilter]=useState(restored?.filter||'Tất cả'),[savedTab,setSavedTab]=useState<'boards'|'pins'>('boards');
 const [heroPick,setHeroPick]=useState(0),[mixMode,setMixMode]=useState<ClothingStudioMode>('board'),[mixLayout,setMixLayout]=useState<ClothingLayout>(emptyClothingLayout),[mixSlot,setMixSlot]=useState<ClothingSlot>('top'),[editingItem,setEditingItem]=useState<ClothingPiece|null>(null),[removeItem,setRemoveItem]=useState<ClothingPiece|null>(null);
 const [dayPick,setDayPick]=useState(''),[modelOpen,setModelOpen]=useState(false),[scheduleBoard,setScheduleBoard]=useState<{id:string;name:string;originalDay:string;day:string}|null>(null),[scheduleError,setScheduleError]=useState(''),[remixMessage,setRemixMessage]=useState('');
 const [paletteId,setPaletteId]=useState(FIRST_PALETTE);
 const [careScope,setCareScope]=useState<ClothingCareScope>('laundry'),[carePiece,setCarePiece]=useState(''),[careFeedback,setCareFeedback]=useState('');
 const [careUndo,setCareUndo]=useState<{owner:string;name:string;change:{id:string;before:ClothingGarmentState;after:'ready'|'laundry'}}|null>(null);
 const [compareIds,setCompareIds]=useState<string[]>([]),[compareMessage,setCompareMessage]=useState('');
 const [rewearSlot,setRewearSlot]=useState<ClothingSlot>('top'),[rewearPiece,setRewearPiece]=useState(''),[rewearTab,setRewearTab]=useState<'looks'|'boards'>('looks'),[rewearMessage,setRewearMessage]=useState('');
 const [savedQuery,setSavedQuery]=useState(''),[savedOccasion,setSavedOccasion]=useState('Tất cả'),[savedSort,setSavedSort]=useState<ClothingAlbumSort>('saved-order');
 const [savedDateScope,setSavedDateScope]=useState<'all'|'undated'>('all');
 const os=draft||life.values.clothing,catalog=[...CLOTHING_PIECES,...(os.personal||[])],who=clothingWearer(os) as ClothingWearer|null,side=who||'nam';
 // Mọi thứ bày ra đều lọc theo bên đang xem; os.boards, os.pins và os.wardrobe vẫn giữ đủ khi ghi.
 const looks=wearerLooks(side) as ClothingLook[],styles=[...new Set(looks.map(item=>item.style))],closet=wearerPieces(catalog,side,Object.values(os.selection)) as ClothingPiece[],boards=wearerBoards(os.boards,side,catalog) as ClothingBoard[],pins=os.pins.filter(id=>looks.some(item=>item.id===id)),wardrobe=Object.fromEntries(Object.entries(os.wardrobe).filter(([id])=>closet.some(piece=>piece.id===id))) as ClothingState['wardrobe'];
 const pieces=effectiveClothing(os.selection,catalog) as ClothingPiece[],dress=pieces.some(p=>p.kind==='dress'),ready=clothingReady(os.selection,catalog),today=clothingDayKey();
 const readyIds=Object.keys(wardrobe).filter(id=>wardrobe[id]==='ready'),combos=capsuleCombinations(readyIds,closet);
 const currentOccasion=CLOTHING_OCCASIONS.find(o=>o.id===os.occasion)!,prepChecks=os.checks.prepare||[];
 const answers=recommendClothing(looks,catalog,{occasion:os.occasion,weather:os.weather,style:askStyle,wardrobe:os.wardrobe}) as ClothingAnswer[],exact=answers.filter(entry=>askStyle==='Tất cả'||entry.look.style===askStyle),near=answers.filter(entry=>!exact.includes(entry)).slice(0,3);
 const terms=foldClothing(libraryQuery).split(/\s+/).filter(Boolean),visibleBeforeStyle=looks.filter(l=>(filterOccasion==='Tất cả'||l.occasions.includes(filterOccasion as ClothingOccasion))&&(!onlyPinned||os.pins.includes(l.id))&&terms.every(t=>foldClothing(l.title+' '+l.style+' '+l.note+' '+l.occasions.join(' ')).includes(t))),filtered=visibleBeforeStyle.filter(l=>style==='Tất cả'||l.style===style);
 // Trang chính mở bằng câu “Đi đâu”: bộ lớn ngay dưới là bộ hợp nhất với câu đó, nút đổi bộ lần lượt đi qua các bộ còn lại.
 const heroes=exact.length?exact:near,featured=heroes[heroPick%heroes.length].look;
 const releases=useWebEditorial('clothing');
 const cms=useCmsChannel('clothing');
 const allGuides=cmsGuideCollection('clothing',orderWebEditorialItems('clothing',CLOTHING_GUIDES,g=>g.id,releases).map(g=>presentGuide('clothing',g,releases)),cms,newClothingGuide);
 const publishedGuides=allGuides.filter(cmsListed);
 const guide=allGuides.find(g=>g.id===selectedGuide.id)??cmsProject(presentGuide('clothing',selectedGuide,releases),cmsGuideRecord(cms,selectedGuide.id));
 const guideTerms=foldClothing(guideQuery).split(/\s+/).filter(Boolean),filteredGuides=publishedGuides.filter(g=>(guideCategory==='Tất cả'||g.category===guideCategory)&&guideTerms.every(t=>foldClothing([g.title,g.note,g.editorialHint,...(g.editorialTerms??[]),...g.steps].join(' ')).includes(t)));
 const compared=compareIds.flatMap(id=>{const look=looks.find(item=>item.id===id);return look?[look]:[];});
 const savedBoards=filterClothingBoards(boards,{query:savedQuery,occasion:savedOccasion,sort:savedSort,dateScope:savedDateScope}) as ClothingBoard[];
 const exportText=clothingExport(os,CLOTHING_LOOKS,catalog),savedTwin=os.boards.find(board=>board.name===(os.name.trim()||'Bộ cho '+os.occasion.toLowerCase())&&board.note===os.note&&board.occasion===os.occasion&&board.day===os.planDay&&sameSelection(board.selection,os.selection)),currentSaved=!!savedTwin&&sameLayout(savedTwin.layout,mixLayout);
 const captureCare=useRef<(()=>WardrobeCareView)|null>(null),captureStorage=useRef<(()=>WardrobeStorageView)|null>(null);
 const pendingCareResume=useRef(restored?.care),pendingStorageResume=useRef(restored?.storage);
 const registerCareView=useCallback((capture:(()=>WardrobeCareView)|null)=>{captureCare.current=capture;},[]),registerStorageView=useCallback((capture:(()=>WardrobeStorageView)|null)=>{captureStorage.current=capture;},[]);
 const screenCapture=useRef<CaptureClothingView>(()=>null);screenCapture.current=()=>activeOwner.current===owner?{owner,view,slot:wardrobeSlot,filter:wardrobeFilter,query,panel:panel==='search'?'search':null,care:captureCare.current?.()||null,storage:captureStorage.current?.()||null}:null;
 useEffect(()=>{onCaptureView?.(()=>screenCapture.current());return()=>onCaptureView?.(null);},[onCaptureView,owner]);
 const firstView=useRef(true),resetOwner=useRef(owner);
 const navigate=useCallback((target:ClothingView)=>{onViewChange(target);setPanel(null);setDetail(null);setRemixMessage('');setCareUndo(null);setCareFeedback('');setFeedback('');page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[onViewChange]);
 useEffect(()=>setHost(page.current?.closest('.app-clothing')||null),[]);
 useEffect(()=>{if(firstView.current){firstView.current=false;if(restored)return;}setRecent(items=>[view,...items.filter(x=>x!==view)].slice(0,4));page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[view]);
 useEffect(()=>{if(resetOwner.current===owner)return;resetOwner.current=owner;setDraft(null);setDraftBase(null);setWardrobeLaunch(null);setStorageLaunch(null);setPanel(null);setDetail(null);setUndoBoard(null);setRemoveBoard(null);setReplacement(null);setMixLayout(emptyClothingLayout());setDayPick('');setModelOpen(false);setRemixMessage('');setScheduleBoard(null);setScheduleError('');setEditingItem(null);setRemoveItem(null);setQuery('');setLibraryQuery('');setGuideQuery('');setStyle('Tất cả');setAskStyle('Tất cả');setFilterOccasion('Tất cả');setOnlyPinned(false);setWardrobeSlot('top');setWardrobeFilter('Tất cả');setMixSlot('top');setMixMode('board');setHeroPick(0);setPaletteId(FIRST_PALETTE);detailOrigin.current={panel:null,top:0,focusLabel:''};pending.current=null;},[owner]);
 useEffect(()=>{setCareScope('laundry');setCarePiece('');setCareUndo(null);setCareFeedback('');},[owner]);
 useEffect(()=>{setCompareIds([]);setCompareMessage('');setRewearSlot('top');setRewearPiece('');setRewearTab('looks');setRewearMessage('');setSavedQuery('');setSavedOccasion('Tất cả');setSavedSort('saved-order');},[owner]);
 useEffect(()=>setSavedDateScope('all'),[owner]);
 useEffect(()=>{const guard:ClothingExitGuard=leave=>{const proceed=()=>{if(draft){pending.current=leave;setPanel('exit');}else leave();};if(wardrobeGuard.current)wardrobeGuard.current(proceed);else if(storageGuard.current)storageGuard.current(proceed);else proceed();};onExitGuardChange(guard);return()=>onExitGuardChange(null);},[draft,onExitGuardChange]);
 useEffect(()=>{if(!draft)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[draft]);
 useEffect(()=>{onLiveChange(life.ready&&!life.conflicts.clothing&&os.mixEntered?{title:os.name.trim()||'Bản phối của mình',detail:pieces.length+' món · '+os.occasion}:null);},[life.ready,life.conflicts.clothing,os.mixEntered,os.name,pieces.length,os.occasion,onLiveChange]);
 useEffect(()=>()=>onLiveChange(null),[onLiveChange]);
 const save=(next:ClothingState)=>{if(activeOwner.current!==owner)return false;try{const normalized=prepareClothingWrite(life.values.clothing,next,[...CLOTHING_PIECES,...(next.personal||[])]) as ClothingState,value=reconcileClothingStorage(normalized,[...CLOTHING_PIECES,...(next.personal||[])],os) as ClothingState;if(life.set('clothing',value,{track:false,base:draftBase||life.values.clothing})){setDraft(null);setDraftBase(null);return true;}setDraft(value);setDraftBase(draftBase||life.values.clothing);return false;}catch(e){setFeedback(e instanceof Error?e.message:'Chưa cập nhật được tủ.');return false;}};
 const saveStorage=(next:ClothingState)=>{if(activeOwner.current!==owner)return false;if(life.set('clothing',{...next,updatedAt:Date.now()},{track:false,base:life.values.clothing})){setDraft(null);setDraftBase(null);return true;}return false;};
 const openWardrobe=(id:string)=>{navigate('care');setWardrobeLaunch({kind:'garment',id,nonce:Date.now()});};
 const openStorage=(target:WardrobeTarget)=>{navigate(target.kind==='putaway'?'care':'capsule');setStorageLaunch({...target,nonce:Date.now()});};
 const consumedWardrobe=useRef<number|null>(null);
 useEffect(()=>{if(!initialWardrobe||consumedWardrobe.current===initialWardrobe.nonce||!life.ready||life.conflicts.clothing)return;consumedWardrobe.current=initialWardrobe.nonce;if(['location','organize','putaway','organize-start','group-new'].includes(initialWardrobe.kind)){navigate(initialWardrobe.kind==='putaway'?'care':'capsule');setStorageLaunch(initialWardrobe);}else{navigate('care');setWardrobeLaunch(initialWardrobe);}onWardrobeHandled?.();},[initialWardrobe?.nonce,life.ready,life.conflicts.clothing]);
 useEffect(()=>{if(carePiece){setWardrobeLaunch({kind:'garment',id:carePiece,nonce:Date.now()});setCarePiece('');}},[carePiece]);

 useEffect(()=>{if(!feedback)return;const timer=window.setTimeout(()=>setFeedback(''),5200);return()=>window.clearTimeout(timer);},[feedback]);
 const patch=(value:Partial<ClothingState>)=>save({...os,...value});
 const tick=(key:string,item:string)=>patch({checks:{...os.checks,[key]:toggle(os.checks[key]||[],item)}});
 const captureDetailOrigin=()=>{detailOrigin.current={panel:panel==='search'?'search':null,top:page.current?.closest('.mini-app-scroll')?.scrollTop||0,focusLabel:document.activeElement?.getAttribute('aria-label')||''};};
 const showLook=(item:ClothingLook)=>{captureDetailOrigin();setLook(item);setFeedback('');setPanel(null);setDetail('look');};
 const showGuide=(item:ClothingGuide)=>{captureDetailOrigin();setGuide(item);setPanel(null);setDetail('guide');};
 const comparePick=(id:string)=>{const result=toggleClothingCompare(compareIds,id,looks);setCompareIds(result.ids);setCompareMessage(result.ok?'':result.reason==='full'?'Bỏ một bộ đã chọn trước khi thêm bộ khác.':'Bộ này không còn trong Lookbook.');};
 const showCompare=()=>{if(compared.length!==2)return;captureDetailOrigin();setPanel(null);setDetail('compare');setFeedback('');};
 const showRewear=()=>{captureDetailOrigin();setRewearSlot('top');setRewearPiece(os.selection.top);setRewearTab(os.selection.top.startsWith('own-')?'boards':'looks');setRewearMessage('');setPanel(null);setDetail('rewear');setFeedback('');};
 const closeDetail=()=>{const origin=detailOrigin.current;setDetail(null);setPanel(origin.panel);requestAnimationFrame(()=>{const surface=page.current;if(activeOwner.current===owner&&surface?.dataset.clothingView===view){surface.closest('.mini-app-scroll')?.scrollTo({top:origin.top});if(!origin.panel&&origin.focusLabel)Array.from(surface.querySelectorAll<HTMLElement>('button[aria-label]')).find(button=>button.getAttribute('aria-label')===origin.focusLabel)?.focus({preventScroll:true});}});};
 useEffect(()=>{if(detail){page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});const surface=page.current;(surface?.querySelector<HTMLElement>('[data-page-title]')||surface?.querySelector<HTMLElement>('.cl-back'))?.focus({preventScroll:true});}},[detail]);
 useEffect(()=>{if(dress&&mixSlot==='bottom')setMixSlot('top');},[dress,mixSlot]);
 const pin=(id:string)=>patch({pins:toggle(os.pins,id)});
 const commitSelection=(title:string,next:ClothingSelection,board?:ClothingBoard)=>{setRemixMessage('');setMixLayout(board?.layout||(sameSelection(next,os.selection)?mixLayout:{...emptyClothingLayout(),tone:mixLayout.tone}));save({...os,selection:{...next},locked:[],mixEntered:true,...(board?{name:board.name,note:board.note,occasion:board.occasion,planDay:board.day}:{name:os.name||title})});navigate('mix');};
 const choosePreset=(title:string,next:ClothingSelection)=>{if(os.mixEntered&&!sameSelection(os.selection,next)){setReplacement({title,selection:{...next}});setPanel('replace');}else commitSelection(title,next);};
 const choosePiece=(slot:ClothingSlot,id:string)=>{
  setRemixMessage('');const next=swapClothingPiece(os.selection,slot,id,catalog) as ClothingSelection;
  patch({selection:next,locked:next.bottom==='bottom-none'?os.locked.filter(item=>item!=='bottom'):os.locked,mixEntered:true});
 };
 const startRewear=(piece:ClothingPiece,onUnavailable?:(message:string)=>void)=>{
  if(activeOwner.current!==owner)return;
  const result=holdClothingPiece(os.selection,os.locked,piece.id,closet,{wardrobe:os.wardrobe,onlyOwned:os.onlyOwned});
  if(!result.ok||!result.selection||!result.locked){const message=result.reason==='locked-pair'?'Phần cần đổi cùng váy liền đang được giữ. Mở khóa ở Phòng phối trước.':result.reason==='missing-pair'?'Tủ chưa có áo hoặc phần dưới sẵn sàng để đổi khỏi váy liền. Cập nhật Tủ đồ trước.':result.reason==='unavailable'?'Món này chưa sẵn sàng. Kiểm tra Tủ đồ hoặc đổi cài đặt chỉ dùng đồ sẵn sàng.':'Món này không còn dùng được trong bản phối. Chọn lại món.';setRewearMessage(message);onUnavailable?.(message);return;}
  const saved=patch({selection:result.selection as ClothingSelection,locked:result.locked as ClothingSlot[],mixEntered:true});
  setMixSlot(piece.slot==='shoes'?'bag':'shoes');navigate('mix');setFeedback((saved?'Đã giữ ':'Bản đang mở giữ ')+piece.name+'.'+(result.adjusted?' Đã điều chỉnh phần áo, váy và phần dưới cho bản phối này.':'')+' Thử đổi các phần còn lại theo gu của bạn.');
 };
 const resetSavedFilters=()=>{setSavedQuery('');setSavedOccasion('Tất cả');setSavedSort('saved-order');setSavedDateScope('all');};
 const shuffle=()=>{
  if(CLOTHING_SLOTS.filter(s=>!(dress&&s.id==='bottom')).every(s=>os.locked.includes(s.id))){setRemixMessage('Bỏ giữ một món để thử bản phối khác.');return null;}
  const result=os.onlyOwned?shuffleOwnedClothing(os.selection,os.locked,closet,wardrobe):{ok:true,selection:shuffleClothing(os.selection,os.locked,closet),missing:[]};
  if(!result.ok){setRemixMessage('Chưa đủ đồ sẵn sàng để phối. Kiểm tra '+(side==='nam'?'áo, quần':'áo hoặc váy, phần dưới')+', giày và những món đang giữ trong Tủ đồ.');return null;}
  const next=result.selection as ClothingSelection,locked=catalog.find(p=>p.id===next.top)?.kind==='dress'?os.locked.filter(s=>s!=='bottom'):os.locked;
  setRemixMessage('');patch({selection:next,locked,mixEntered:true});return next;
 };
 const restoreMix=(before:ClothingSelection,after:ClothingSelection)=>{
  if(activeOwner.current!==owner)return false;
  const result=undoClothingRemix(os.selection,{before,after},catalog);
  if(!result.ok){setRemixMessage(result.reason==='unavailable'?'Món cũ không còn trong tủ; giữ bản đang phối.':'Bạn đã đổi tiếp. Giữ bản đang phối để không mất thay đổi mới.');return false;}
  setRemixMessage('');patch({selection:result.selection as ClothingSelection,mixEntered:true});return true;
 };
 const wornToday=(selection:ClothingSelection)=>os.boards.some(board=>board.day===today&&sameSelection(board.selection,selection));
 const wear=(title:string,selection:ClothingSelection)=>{
  if(activeOwner.current!==owner)return;if(wornToday(selection)){setSavedTab('boards');navigate('saved');return;}
  const result=wearClothingToday(os.boards,selection,{today,name:title||'Bộ hôm nay',occasion:os.occasion,id:crypto.randomUUID(),limit:CLOTHING_BOARD_LIMIT});
  if(!result.ok){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bộ trong album. Bỏ bớt một bộ trong Đã lưu rồi chọn lại.');return;}
  if(patch({boards:result.boards as ClothingBoard[]}))setFeedback('Hôm nay mặc bộ này. Bạn xem lại trong Đã lưu.');
 };
 const keepSelection=(title:string,selection:ClothingSelection,day='')=>{
  if(activeOwner.current!==owner)return false;const twin=os.boards.find(board=>sameSelection(board.selection,selection)&&(!day||!board.day||board.day===day));
  if(twin&&!day){setFeedback('Bộ này đã có trong Đã lưu với tên “'+twin.name+'”.');return true;}
  if(twin)return patch({boards:os.boards.map(board=>board.id===twin.id?{...board,day}:board)});
  if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bộ trong album. Bỏ bớt một bộ trong Đã lưu rồi thử lại.');return false;}
  const board:ClothingBoard={id:crypto.randomUUID(),name:title||'Bộ cho '+os.occasion.toLowerCase(),note:'',occasion:os.occasion,selection:{...selection},day};
  if(patch({boards:[board,...os.boards]})){if(!day)setFeedback('Đã lưu bộ này. Bạn xem lại trong Đã lưu.');return true;}return false;
 };
 const chooseDay=(day:string)=>{setDayPick(day);setPanel('pick-day');};
 const giveDay=(board:ClothingBoard)=>{const result=setClothingBoardDay(os.boards,board.id,board.day,dayPick);if(result.ok&&patch({boards:result.boards as ClothingBoard[]}))setPanel(null);};
 const markWorn=(board:ClothingBoard)=>patch({boards:os.boards.map(item=>{if(item.id!==board.id)return item;const next={...item};if(item.wornOn===today)delete next.wornOn;else next.wornOn=today;return next;})});
 const openCorner=(corner:ClothingCorner)=>{if(corner==='rewear')showRewear();else navigate(corner==='compare'?'looks':corner);};
 const openBoard=(board:ClothingBoard)=>{if(os.mixEntered&&!currentSaved){setReplacement({title:board.name,selection:{...board.selection},board});setPanel('replace');}else commitSelection(board.name,board.selection,board);};
 const planBoard=(board:ClothingBoard,day=board.day)=>{setScheduleBoard({id:board.id,name:board.name,originalDay:board.day,day});setScheduleError('');setPanel('schedule');};
 const saveBoardDay=()=>{if(!scheduleBoard||activeOwner.current!==owner)return;const result=setClothingBoardDay(os.boards,scheduleBoard.id,scheduleBoard.originalDay,scheduleBoard.day);if(!result.ok){setScheduleError(result.reason==='invalid'?'Chọn một ngày hợp lệ.':result.reason==='changed'?'Ngày của bộ này đã đổi. Đóng và mở lại để xem bản mới.':'Bản phối này không còn trong Đã lưu.');return;}if(patch({boards:result.boards as ClothingBoard[]})){setPanel(null);setScheduleBoard(null);setFeedback('Đã lưu ngày dự định mặc. Không tạo sự kiện hoặc thông báo.');}else{setScheduleBoard({...scheduleBoard,originalDay:scheduleBoard.day});setScheduleError('Thiết bị chưa lưu được. Giữ bản đang mở hoặc thử lưu lại.');}};
 const boardFromCurrent=():ClothingBoard=>({id:crypto.randomUUID(),name:os.name.trim()||'Bộ cho '+os.occasion.toLowerCase(),note:os.note,occasion:os.occasion,selection:{...os.selection},day:os.planDay,...(sameLayout(undefined,mixLayout)?{}:{layout:mixLayout})});
 const keepBoard=()=>{
  if(!ready){setRemixMessage(side==='nam'?'Chọn đủ áo, quần và giày rồi lưu.':'Chọn đủ áo hoặc váy, phần dưới và giày rồi lưu.');return;}
  if(currentSaved){setFeedback('Bản phối này đã có trong Đã lưu.');return;}
  if(savedTwin){if(patch({boards:os.boards.map(board=>board.id===savedTwin.id?{...board,layout:mixLayout}:board)}))setFeedback('Đã cập nhật bảng dán của bộ này.');return;}
  if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bản phối. Xuất và bỏ bản không cần trước khi lưu thêm.');return;}
  if(patch({boards:[boardFromCurrent(),...os.boards],mixEntered:true}))setFeedback('Đã lưu bản phối. Bạn có thể mở lại sau khi rời Mặc gì.');
 };
 const setWardrobe=(id:string,value:string)=>{const next={...os.wardrobe};if(value==='unrecorded')delete next[id];else next[id]=value as 'ready'|'laundry';patch({wardrobe:next});};
 // “Đã giặt xong” chỉ khép việc giặt. Món còn việc khác (ủi, sửa…) thì mở đúng món để người dùng tự đối chiếu.
 const onlyWash=(id:string)=>{const entry=wardrobeEntry(os,id);return !entry||entry.pendingCare.every((task:string)=>task==='needsWash')&&!['needsIron','repair'].includes(entry.careStage);};
 const finishWash=(piece:ClothingPiece)=>{
  const entry=wardrobeEntry(os,piece.id);if(!entry?.pendingCare.length&&onlyWash(piece.id)){setWardrobe(piece.id,'ready');return;}
  if(!entry||!onlyWash(piece.id)){openWardrobe(piece.id);return;}
  const result=wardrobeChange(os,{type:'entry',pieceId:piece.id,baseline:JSON.stringify(entry),value:{availability:'ready',careStage:'none',pendingCare:[]}}) as {ok:boolean;value?:ClothingState;error?:string};
  if(result.ok&&result.value)save(result.value);else setFeedback(result.error||'Chưa ghi được. Mở Nhãn và chăm đồ để đối chiếu.');
 };
 const updateCare=(piece:ClothingPiece,expected:ClothingGarmentState,next:'ready'|'laundry')=>{
  if(activeOwner.current!==owner)return;
  const result=changeClothingCare(os.wardrobe,piece.id,expected,next,catalog);
  if(!result.ok||!result.change||!result.wardrobe){setCareFeedback(result.reason==='missing'?'Món này không còn trong tủ.':'Trạng thái đã đổi. Chọn lại món trước khi cập nhật.');return;}
  const saved=patch({wardrobe:result.wardrobe});setCareUndo({owner,name:piece.name,change:result.change});
  setCareFeedback((saved?'Đã ghi ':'Chưa lưu trên thiết bị: ')+piece.name+' · '+(next==='ready'?'Sẵn sàng.':'Đang giặt.'));
  if(careScope==='laundry'&&next==='ready')requestAnimationFrame(()=>{if(activeOwner.current===owner&&page.current?.dataset.clothingView==='care')page.current.querySelector<HTMLElement>('.clothing-care-receipt')?.focus({preventScroll:true});});
 };
 const undoCare=()=>{
  if(!careUndo||careUndo.owner!==owner||activeOwner.current!==owner){setCareUndo(null);setCareFeedback('');return;}
  const result=undoClothingCare(os.wardrobe,careUndo.change,catalog);
  if(!result.ok||!result.wardrobe){setCareUndo(null);setCareFeedback(result.reason==='missing'?'Món này đã được bỏ khỏi tủ.':'Bạn đã đổi trạng thái tiếp. Giữ trạng thái mới.');return;}
  const saved=patch({wardrobe:result.wardrobe});setCareUndo(null);setCareFeedback(saved?'Đã hoàn tác trạng thái của '+careUndo.name+'.':'Đã hoàn tác trên bản đang mở; thiết bị chưa lưu được.');
 };
 const replaceDeparturePiece=(slot:ClothingSlot)=>{setMixSlot(slot);navigate('mix');};
 const careDeparturePiece=(piece:ClothingPiece)=>{setCareScope('outfit');setCarePiece(piece.id);navigate('care');};
 const addOwn=(piece:ClothingPiece,state:'ready'|'laundry')=>{const existing=(os.personal||[]).some(p=>p.id===piece.id);if(!existing&&(os.personal||[]).length>=16){setFeedback('Tủ nhanh giữ tối đa 16 món thường mặc.');return false;}const personal=existing?(os.personal||[]).map(p=>p.id===piece.id?piece:p):[piece,...os.personal||[]];if(patch({personal,wardrobe:{...os.wardrobe,[piece.id]:state}})){setPanel(null);setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');setFeedback(existing?'Đã cập nhật món đồ.':'Đã thêm món của bạn vào tủ.');return true;}return false;};
 const openItem=(piece:ClothingPiece|null=null)=>{setEditingItem(piece);setPanel('item');};
 const itemInUse=(id:string)=>Object.values(os.selection).includes(id)||os.boards.some(b=>Object.values(b.selection).includes(id));
 const resetFilters=()=>{setStyle('Tất cả');setFilterOccasion('Tất cả');setOnlyPinned(false);setLibraryQuery('');};
 // Đổi bên thì mọi lựa chọn đang lọc dở về đầu; bộ đã lưu, món đã ghi và mục đã ghim của bên kia vẫn còn nguyên.
 const pickWearer=(next:ClothingWearer,after:ClothingView='home')=>{
  if(next===who){setPanel(null);return;}
  const first=!who;patch(chooseWearer(os,next,catalog) as Partial<ClothingState>);
  setHeroPick(0);setAskStyle('Tất cả');resetFilters();setCompareIds([]);setCompareMessage('');setRewearSlot('top');setRewearPiece('');setRewearMessage('');setRemixMessage('');setPaletteId(FIRST_PALETTE);setWardrobeSlot('top');setWardrobeFilter('Tất cả');setMixSlot('top');resetSavedFilters();
  if(first){page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});return;}
  navigate(after);setFeedback(next==='nam'?'Trang đang hiện đồ nam.':'Trang đang hiện đồ nữ.');
 };
 const setOccasion=(occasion:ClothingOccasion)=>{setHeroPick(0);patch({occasion});};
 const sentence=<ClothingSentence {...{occasion:os.occasion,weather:os.weather,style:askStyle,styles}} onOccasion={setOccasion} onWeather={value=>{setHeroPick(0);patch({weather:value});}} onStyle={value=>{setHeroPick(0);setAskStyle(value);}}/>;
 const header=(title:string,description:string)=><header className="clothing-heading cl-heading"><h2>{title}</h2><p>{description}</p></header>;
 const ownPieces=(os.personal||[]).filter(p=>p.slot===wardrobeSlot&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id])));
 const referencePieces=(wearerPieces(CLOTHING_PIECES,side) as ClothingPiece[]).filter(p=>p.slot===wardrobeSlot&&p.kind!=='none'&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id])));
 const switcher=(cls:string)=><button type="button" className={cls} disabled={!life.ready||!!life.conflicts.clothing} aria-label="Chuyển hướng trang Mặc gì" title="Chuyển hướng trang" onClick={()=>setPanel('switcher')}><Layers size={21} aria-hidden="true"/></button>;
 const footer=<footer className="clothing-footer clothing-bold-footer"><BentoDock label="Dock Mặc gì" accent={(!detail&&!(view==='mix'&&mixMode==='rows')&&DOCK_TONE[view])||'amber'} disabled={!life.ready||!!life.conflicts.clothing} current={detail?'':['looks','occasion','palette','care','prepare','guides'].includes(view)?'home':view} onPick={id=>navigate(id as ClothingView)} items={[{id:'home',label:'Khám phá',icon:Images},{id:'mix',label:'Phối đồ',icon:Shirt},{id:'capsule',label:'Tủ đồ',icon:Layers},{id:'saved',label:'Đã lưu',icon:Bookmark}]} add={{label:'Thêm món đồ của bạn',onClick:()=>openItem()}}/></footer>;

 return <GarmentPhotos.Provider value={true}><div ref={page} data-clothing-view={view} data-clothing-detail={detail||undefined} className={'clothing-os'+(os.still?' clothing-still':'')+' clothing-bold cl'}>
 {!life.ready?<p className="clothing-empty" role="status">Đang mở Mặc gì…</p>:life.conflicts.clothing?<section className="clothing-card"><h2>Chọn bản Mặc gì muốn tiếp tục</h2><LifeSaveStatus group="clothing"/>{draft&&<TextExport title="mac-gi-chua-luu" text={exportText}/>}</section>:<>
 <WorkspaceAlert/>{draft&&<section className="clothing-save-error" role="alert"><strong>Còn thay đổi chưa lưu</strong><p>Giữ trang mở để không mất bản đang chỉnh.</p><div className="clothing-actions"><button className="clothing-primary" onClick={()=>save(draft)}>Thử lưu lại</button><button className="clothing-secondary" onClick={()=>setPanel('export')}>Xuất bản sao</button><button className="clothing-secondary" onClick={()=>setPanel('reload')}>Tải bản mới</button></div></section>}
 {feedback&&<div className="cl-toast"><p className="clothing-feedback" role="status" aria-live="polite">{feedback}</p></div>}
 {!who?<ClothingWho onPick={next=>pickWearer(next)}/>
  :detail==='look'?<ClothingLookPage key={owner+':'+look.id} look={look} catalog={catalog} wardrobe={os.wardrobe} onlyOwned={os.onlyOwned} pinned={os.pins.includes(look.id)} worn={wornToday(look.selection)} onBack={closeDetail} onPin={()=>pin(look.id)} onWear={()=>wear(look.title,look.selection)} onUse={()=>choosePreset(look.title,look.selection)} onHold={startRewear} onCare={piece=>{setCareScope('laundry');setCarePiece(piece.id);navigate('care');}} onPiece={piece=>{if(os.wardrobe[piece.id]){setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');navigate('capsule');}else setWardrobe(piece.id,'ready');}}/>
  :detail==='guide'?<ClothingGuidePage guide={guide} onBack={closeDetail} onUse={()=>navigate(guide.target)}/>
  :detail==='compare'?<ClothingComparePage key={owner} who={side} looks={compared} catalog={catalog} wardrobe={wardrobe} onBack={closeDetail} onUse={look=>choosePreset(look.title,look.selection)}/>
  :detail==='rewear'?<ClothingRewearPage key={owner} who={side} looks={looks} catalog={closet} wardrobe={wardrobe} boards={boards} slot={rewearSlot} selectedId={rewearPiece} tab={rewearTab} onlyOwned={os.onlyOwned} message={rewearMessage} onBack={closeDetail} onSlot={slot=>{setRewearSlot(slot);setRewearPiece('');setRewearTab('looks');setRewearMessage('');}} onPick={id=>{setRewearPiece(id);setRewearMessage('');if(id.startsWith('own-'))setRewearTab('boards');}} onTab={setRewearTab} onUsePiece={startRewear} onUseLook={look=>choosePreset(look.title,look.selection)} onOpenBoard={openBoard} onCare={piece=>{setCareScope('laundry');setCarePiece(piece.id);navigate('care');}}/>
  :view==='home'?<ClothingNow key={owner+side} who={side} look={featured} matched={exact.length} onOccasion={setOccasion} more={heroes.length>1} occasion={os.occasion} catalog={catalog} closet={closet} wardrobe={wardrobe} pinned={os.pins.includes(featured.id)} isWorn={wornToday} sentence={sentence} suggestions={[...exact,...near].filter(entry=>entry.look.id!==featured.id).slice(0,3)} mixing={os.mixEntered?{name:os.name.trim()||'Bản phối của mình',selection:os.selection,count:pieces.length}:null} tools={<><button type="button" className="clothing-round" aria-label="Tìm outfit và cẩm nang" onClick={()=>{setQuery('');setPanel('search');}}><Search size={21}/></button>{switcher('clothing-round')}</>} onNext={()=>setHeroPick(value=>value+1)} onOpen={showLook} onPin={()=>pin(featured.id)} onWear={wear} onTune={(title,selection)=>choosePreset(title||'Bộ vừa đổi',selection)} onKeep={keepSelection} onMix={()=>navigate('mix')} onAdd={()=>openItem()} onCorner={openCorner} onWho={()=>pickWearer(otherWearer(side) as ClothingWearer)}/>
 :view==='occasion'?<ClothingAsk key={owner} occasion={os.occasion} weather={os.weather} style={askStyle} styles={styles} exact={exact} near={near} boards={boards} catalog={catalog} wardrobe={wardrobe} pins={os.pins} items={currentOccasion.checks} checked={os.checks[os.occasion]||[]} isWorn={wornToday} onOccasion={value=>patch({occasion:value})} onWeather={(value:ClothingWeather)=>patch({weather:value})} onStyle={setAskStyle} onOpen={showLook} onWear={wear} onTune={choosePreset} onPin={pin} onBoard={openBoard} onCheck={item=>tick(os.occasion,item)} onPrepare={()=>navigate('prepare')} onGuide={id=>{const entry=publishedGuides.find(guide=>guide.id===id);if(entry)showGuide(entry);}}/>
 :view==='mix'?<ClothingStudio key={owner} who={side} mode={mixMode} slot={mixSlot} selection={os.selection} catalog={catalog} closet={closet} wardrobe={os.wardrobe} locked={os.locked} onlyOwned={os.onlyOwned} still={os.still} name={os.name} occasion={os.occasion} day={os.planDay} note={os.note} layout={mixLayout} message={remixMessage} kept={currentSaved} full={!savedTwin&&os.boards.length>=CLOTHING_BOARD_LIMIT} onMode={setMixMode} onSlot={setMixSlot} onPick={choosePiece} onLock={slot=>{setRemixMessage('');patch({locked:toggle(os.locked,slot) as ClothingSlot[]});}} onShuffle={shuffle} onRestore={restoreMix} onOwned={value=>{setRemixMessage('');patch({onlyOwned:value});}} onName={value=>patch({name:value,mixEntered:true})} onOccasion={value=>patch({occasion:value})} onDay={value=>patch({planDay:value,mixEntered:true})} onNote={value=>patch({note:value,mixEntered:true})} onLayout={setMixLayout} onKeep={keepBoard} onSaved={()=>{resetSavedFilters();setSavedTab('boards');navigate('saved');}}/>
 :view==='palette'?<ClothingTones key={owner} who={side} palettes={wearerPalettes(side) as ClothingPalette[]} selectedId={paletteId} looks={looks} catalog={closet} wardrobe={wardrobe} onSelect={setPaletteId} onLook={showLook} onUse={piece=>startRewear(piece,setFeedback)} onCloset={piece=>{setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');navigate('capsule');}}/>
 :view==='capsule'?<ClothingRail key={owner} who={side} slot={wardrobeSlot} filter={wardrobeFilter} pieces={[...ownPieces,...referencePieces]} catalog={closet} wardrobe={wardrobe} looks={looks} boards={boards} still={os.still} own={(os.personal||[]).length} combos={combos.total} placement={id=>clothingPlacementLabel(os,id)} care={id=>{if(!wardrobeEntry(os,id))return '';const text=wardrobeEntryLabel(os,id);return ['Sẵn sàng theo bạn ghi','Chưa ghi tình trạng','Mẫu tham khảo','Chưa rõ bước chăm','Chưa ghi việc chăm còn lại'].includes(text)?'Nhãn và chăm đồ':text;}} onSlot={setWardrobeSlot} onFilter={setWardrobeFilter} onSearch={()=>{setQuery('');setPanel('search');}} onAdd={()=>openItem()} onUse={piece=>startRewear(piece,setFeedback)} onState={setWardrobe} onWashed={finishWash} onlyWash={onlyWash} onEdit={openItem} onRemove={piece=>{setRemoveItem(piece);setPanel('delete-piece');}} onDetail={openWardrobe} onPair={(piece,other)=>choosePreset('Phối với '+piece.name.toLowerCase(),[piece,other].reduce((next,item)=>swapClothingPiece(next,item.slot,item.id,catalog) as ClothingSelection,os.selection))} onLook={showLook} onBoard={openBoard} onMix={()=>{patch({onlyOwned:true});navigate('mix');}} onLaundry={()=>onOpen('laundry')}>
  <button type="button" className="cl-go" aria-label="Tìm cách mặc lại một món trong Tủ đồ" onClick={showRewear}><Shirt size={20} strokeWidth={2.1}/>Giữ một món, tìm bộ mặc lại<ChevronRight size={19} strokeWidth={2.1}/></button>
  <div className="cl-line"><h2>Nơi cất đồ</h2></div>
  <ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerStorageView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={()=>showGuide(publishedGuides.find(guide=>guide.id==='label')!)} onAddItem={()=>openItem()} onExitGuardChange={registerStorageGuard}/>
  <details className="cl-fold" open={modelOpen} onToggle={event=>setModelOpen(event.currentTarget.open)}><summary><Boxes size={20} strokeWidth={2.1}/><span>Tủ 3D để tập sắp xếp<small>Mở cửa tủ, treo hay gấp, cất hộp trái mùa</small></span><ChevronDown size={20} strokeWidth={2.1}/></summary>{modelOpen&&<ClothingWardrobeModel onCare={openWardrobe} key={owner} catalog={closet} wardrobe={wardrobe} still={os.still} onAdd={()=>openItem()} onCloset={()=>page.current?.closest('.mini-app-scroll')?.scrollTo({top:0,behavior:os.still?'auto':'smooth'})} onState={setWardrobe} onGuideTool={(target,seed)=>target==='season'?openStorage({kind:'location',id:'new-closed-box',seed}):target==='putaway'?openStorage({kind:'putaway',id:''}):target==='label'?navigate('care'):navigate(target==='mix'?'mix':'capsule')} onUse={piece=>{choosePiece(piece.slot,piece.id);navigate('mix');}}/>}</details>
 </ClothingRail>
 :view==='saved'?<><ClothingWeek key={owner} today={today} boards={boards} catalog={catalog} wardrobe={os.wardrobe} onOpen={openBoard} onPlan={planBoard} onChoose={chooseDay} onWorn={markWorn} onWash={piece=>{setWardrobe(piece.id,'laundry');}}/>{undoBoard&&<div className="clothing-undo" role="status"><span>Đã bỏ “{undoBoard.name}”.</span><button onClick={()=>{if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Chưa đủ chỗ để khôi phục. Bản vừa bỏ vẫn được giữ ở đây.');return;}if(patch({boards:[undoBoard,...os.boards.filter(b=>b.id!==undoBoard.id)]}))setUndoBoard(null);}}><RotateCcw size={15}/>Hoàn tác</button></div>}<ClothingAlbum tab={savedTab} boards={boards} shown={savedBoards} pins={pins} looks={looks} apart={os.boards.length-boards.length} other={side==='nam'?'đồ nữ':'đồ nam'} onOther={()=>pickWearer(otherWearer(side) as ClothingWearer,'saved')} catalog={catalog} query={savedQuery} occasion={savedOccasion} sort={savedSort} undated={savedDateScope==='undated'} onTab={setSavedTab} onQuery={setSavedQuery} onOccasion={setSavedOccasion} onSort={setSavedSort} onUndated={value=>setSavedDateScope(value?'undated':'all')} onReset={resetSavedFilters} onOpen={openBoard} onPlan={planBoard} onRemove={board=>{setRemoveBoard(board);setPanel('delete');}} onLook={showLook} onUnpin={pin} onMix={()=>navigate('mix')} onLooks={()=>navigate('looks')} onExport={()=>setPanel('export')}/></>
 :view==='looks'?<><ClothingDeck key={owner} looks={looks} catalog={catalog} pins={pins} still={os.still} onPin={pin} onOpen={showLook}/><section className="cl-library"><div className="cl-line"><h2>Cả Lookbook</h2><span>{filtered.length} bộ</span></div>
  <div className="clothing-search-row"><label className="clothing-search"><Search size={18}/><input aria-label="Tìm outfit" placeholder="Denim, đi làm, xanh…" value={libraryQuery} onChange={e=>setLibraryQuery(e.target.value)}/></label>{switcher('clothing-page-switch')}</div>
  <div className="cl-chips" role="group" aria-label="Lọc outfit theo dịp">{['Tất cả',...CLOTHING_OCCASIONS.map(o=>o.id)].map(o=><button type="button" key={o} aria-pressed={filterOccasion===o} onClick={()=>setFilterOccasion(o)}>{o}</button>)}</div>
  <div className="cl-filter-line"><span className="cl-blank is-small" data-tone="card"><span aria-hidden="true">{style==='Tất cả'?'Mọi gu':'Gu '+style.toLowerCase()}<ChevronDown size={17} strokeWidth={2.4}/></span><select aria-label="Lọc outfit theo gu" value={style} onChange={event=>setStyle(event.target.value)}>{['Tất cả',...styles].map(item=><option key={item} value={item}>{item==='Tất cả'?'Mọi gu':item}</option>)}</select></span><button type="button" className="cl-pill" aria-pressed={onlyPinned} onClick={()=>setOnlyPinned(!onlyPinned)}><Bookmark size={17} strokeWidth={2.1} fill={onlyPinned?'currentColor':'none'}/>Đã ghim</button></div>
  <ClothingCompareTray looks={compared} message={compareMessage} onRemove={comparePick} onOpen={showCompare}/>
  {filtered.length?<ClothingLookCards looks={filtered} catalog={catalog} pins={os.pins} compare={compareIds} onOpen={showLook} onPin={pin} onCompare={comparePick}/>:<div className="cl-blank-state"><Search size={26} strokeWidth={1.9}/><p>Chưa có bộ phù hợp. Thử ít từ khóa hơn hoặc đổi bộ lọc.</p><button type="button" className="cl-button is-card" onClick={resetFilters}>Xem tất cả</button></div>}</section></>
 :view==='prepare'?<ClothingReadyPage key={owner} selection={os.selection} catalog={catalog} wardrobe={os.wardrobe} mixEntered={os.mixEntered} name={os.name} occasion={os.occasion} day={os.planDay} items={CLOTHING_PREPARE} checked={prepChecks} onMix={()=>navigate('mix')} onReplace={replaceDeparturePiece} onCare={careDeparturePiece} onCheck={item=>tick('prepare',item)} onReset={()=>patch({checks:{...os.checks,prepare:[]}})} onPack={()=>onOpen('pack')} onCalendar={()=>onOpen('calendar')}/>
 :<div className={'clothing-main clothing-view-'+view}>
 {view==='care'&&<>
  {header('Chăm đồ để mặc lâu','Chọn một món trong tủ, kiểm tra nhãn và ghi lại khi đồ sẵn sàng.')}
  <ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerStorageView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} compact state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={()=>showGuide(publishedGuides.find(guide=>guide.id==='label')!)} onAddItem={()=>openItem()} onExitGuardChange={registerStorageGuard}/>
  <WardrobeCareHub resume={pendingCareResume.current} onResumeHandled={()=>{pendingCareResume.current=null;}} onCaptureView={registerCareView} onNote={onWardrobeNote} key={owner} initial={wardrobeLaunch} onHandled={()=>setWardrobeLaunch(null)} onStorage={openStorage} onLaundry={onWardrobeLaundry} onExitGuardChange={registerWardrobeGuard} disabled={!!draft}/>
  {careFeedback&&<div className="clothing-care-receipt" role="status" aria-live="polite" tabIndex={-1}><span>{careFeedback}</span>{careUndo&&<button type="button" onClick={undoCare}><RotateCcw size={15}/>Hoàn tác trạng thái</button>}</div>}
  <ClothingCareFolds entries={CLOTHING_CARE} selectedId={care} guides={publishedGuides} onGroup={setCare} onGuide={showGuide}/>
  <div className="cl-line"><h2>Đọc thêm một phút</h2></div><ClothingGuideRows guides={publishedGuides.filter(g=>g.category==='Chăm đồ')} onOpen={showGuide}/>
  <button type="button" className="cl-go" onClick={()=>onOpen('laundry')}><WashingMachine size={20} strokeWidth={2.1}/>Mở Giặt đồ<ArrowUpRight size={19} strokeWidth={2.1}/></button>
 </>}
 {view==='guides'&&<>
  {header('Cẩm nang một phút','Mẹo ngắn về độ vừa, cách ghép, tủ đồ và chăm món bạn thích.')}
  <div className="clothing-search-row"><label className="clothing-search"><Search size={18}/><input aria-label="Tìm cẩm nang Mặc gì" placeholder="Đồ len, dress code, mặc lại…" value={guideQuery} onChange={e=>setGuideQuery(e.target.value)}/></label>{switcher('clothing-page-switch')}</div>
  <div className="cl-chips" role="group" aria-label="Lọc cẩm nang">{['Tất cả',...new Set(publishedGuides.map(g=>g.category))].map(c=><button type="button" key={c} aria-pressed={guideCategory===c} onClick={()=>setGuideCategory(c)}>{c}</button>)}</div>
  <div className="cl-line"><h2>{guideQuery.trim()?'Kết quả':guideCategory==='Tất cả'?'Chọn điều bạn đang cần':guideCategory}</h2><span>{filteredGuides.length} bài</span></div>
  {filteredGuides.length?<ClothingGuideRows guides={filteredGuides} onOpen={showGuide}/>:<div className="cl-blank-state"><Search size={26} strokeWidth={1.9}/><p>Chưa tìm thấy. Thử từ khóa khác hoặc xem tất cả.</p><button type="button" className="cl-button is-card" onClick={()=>{setGuideQuery('');setGuideCategory('Tất cả');}}>Xem tất cả</button></div>}
  <details className="clothing-sources"><summary>Nguồn tham khảo phong cách</summary><p>Các hướng dẫn có nguồn giữ ngày đọc 03/10/2026; không phải bảng xếp hạng xu hướng theo thời gian thực.</p>{Object.values(CLOTHING_SOURCES).map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}<ArrowUpRight size={15}/></a>)}</details>
 </>}
 </div>}
 {who&&<div className="clothing-save-status cl-pad"><LifeSaveStatus group="clothing"/></div>}
 </>}
 {host&&who&&createPortal(footer,host)}
 {panel&&<LifeDialog title={panel==='search'?'Tìm trong Mặc gì':panel==='control'?'Trung tâm điều khiển':panel==='switcher'?'Chuyển hướng trang':panel==='replace'?'Thử một bộ khác?':panel==='exit'?'Còn bản chưa lưu':panel==='delete'?'Bỏ bản phối này?':panel==='item'?(editingItem?'Sửa món đồ':'Thêm món của bạn'):panel==='schedule'?'Ngày dự định mặc':panel==='pick-day'?'Chọn bộ cho '+(dayPick===today?'hôm nay':dayPick.split('-').reverse().slice(0,2).join('/')):panel==='delete-piece'?'Bỏ món đồ này?':panel==='reload'?'Tải lại bản trên thiết bị?':'Bản của mình · xem và xuất'} initialFocus={panel==='search'||panel==='schedule'?'field':'first-control'} onClose={()=>{setPanel(null);if(panel==='exit')pending.current=null;}}><div className="clothing-sheet">
 {panel==='search'&&<ClothingFind query={query} onQuery={setQuery} looks={looks} guides={publishedGuides} apps={CLOTHING_APPS} onLook={showLook} onGuide={showGuide} onApp={id=>navigate(id)}/>}
 {panel==='control'&&<>
  <div className="clothing-control-grid"><button onClick={onAppearance}>{isDark?<Moon size={25}/>:<Sun size={25}/>}<strong>{isDark?'Giao diện tối':'Giao diện sáng'}</strong><span>Đổi cùng toàn ứng dụng</span></button><button aria-pressed={os.still} onClick={()=>patch({still:!os.still})}><Layers size={25}/><strong>{os.still?'Giảm chuyển động':'Chuyển động nhẹ'}</strong><span>Thay đổi cho Mặc gì</span></button><button onClick={()=>setPanel('export')}><Bookmark size={25}/><strong>Xuất lựa chọn</strong><span>Bản phối, tủ đồ và mục ghim</span></button><button onClick={()=>navigate('saved')}><Heart size={25}/><strong>{pins.length+boards.length} mục đã lưu</strong><span>Xem hoặc chọn ngày mặc</span></button></div><LifeSaveStatus group="clothing"/>
 </>}
 {panel==='switcher'&&who&&<ClothingWhoSwitch who={who} onPick={next=>pickWearer(next)}/>}
 {panel==='switcher'&&<ClothingSwitch view={view} apps={CLOTHING_APPS} meta={{looks:`${looks.length} outfit`,...(readyIds.length?{capsule:`${readyIds.length} món sẵn sàng`}:{}),guides:`${publishedGuides.length} bài`,...(pins.length+boards.length?{saved:`${pins.length+boards.length} mục đã lưu`}:{})}} onOpen={navigate}/>}
 {panel==='switcher'&&<div className="cl-switches is-sheet"><label className="cl-switch"><span>Giảm chuyển động<small>Chỉ áp dụng trong Mặc gì</small></span><input type="checkbox" role="switch" checked={os.still} onChange={event=>patch({still:event.target.checked})}/></label></div>}
 {panel==='schedule'&&scheduleBoard&&<div className="clothing-plan-form"><h3>{scheduleBoard.name}</h3><label>Ngày bạn muốn mặc<input autoFocus type="date" value={scheduleBoard.day} onChange={e=>{setScheduleBoard({...scheduleBoard,day:e.target.value});setScheduleError('');}}/></label><p className="clothing-caption">Chỉ ghi kế hoạch trong Mặc gì, không tự tạo sự kiện hay thông báo.</p>{scheduleError&&<p className="clothing-plan-error" role="alert">{scheduleError}</p>}<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Để sau</button><button className="clothing-primary" onClick={saveBoardDay}>Lưu ngày mặc<Check size={17}/></button><button className="clothing-secondary" onClick={()=>{setScheduleBoard({...scheduleBoard,day:''});setScheduleError('');}}>Không đặt ngày</button></div></div>}
 {panel==='pick-day'&&<ClothingDayPicker boards={boards} looks={looks} catalog={catalog} onBoard={giveDay} onLook={item=>{if(keepSelection(item.title,item.selection,dayPick))setPanel(null);}} onMix={()=>{patch({planDay:dayPick,mixEntered:true});navigate('mix');}}/>}
 {panel==='item'&&<ClothingItemEditor who={side} key={owner+'-'+(editingItem?.id||'new')} initial={editingItem||undefined} state={editingItem?os.wardrobe[editingItem.id]||'ready':'ready'} fixedCategory={!!editingItem&&itemInUse(editingItem.id)} synchronizing={life.consent.clothing} onAdd={addOwn}/>}
 {panel==='delete-piece'&&removeItem&&<><p>Bỏ <strong>{removeItem.name}</strong> khỏi tủ?</p>{itemInUse(removeItem.id)?<><p className="clothing-caption">Món này còn trong bộ đang phối hoặc bản đã lưu. Thay món ở những bộ đó trước khi bỏ để không làm hỏng bản phối.</p><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button></>:<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button><button className="clothing-primary" onClick={()=>{const wardrobe={...os.wardrobe};delete wardrobe[removeItem.id];if(patch({personal:(os.personal||[]).filter(p=>p.id!==removeItem.id),wardrobe})){setPanel(null);setRemoveItem(null);}}}>Bỏ món đồ</button></div>}</>}
 {panel==='replace'&&replacement&&<>
  <p>{replacement.board?<>Mở bản đã lưu <strong>{replacement.title}</strong> cùng tên, ghi chú và ngày mặc của bộ đó.</>:<>Đổi các món đang chọn sang <strong>{replacement.title}</strong>. Tên và ghi chú được giữ; các nút Giữ sẽ mở.</>}</p><OutfitCanvas selection={replacement.selection} catalog={catalog}/><p className="clothing-caption">Lưu bộ đang phối trước nếu muốn giữ cả hai.</p><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>{setPanel(null);setReplacement(null);}}>Giữ bộ hiện tại</button><button className="clothing-primary" onClick={()=>commitSelection(replacement.title,replacement.selection,replacement.board)}>Dùng bộ mới</button><button className="clothing-secondary" onClick={()=>{if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Chưa đủ chỗ lưu thêm bản phối.');setPanel(null);return;}const next:ClothingState={...os,boards:[boardFromCurrent(),...os.boards],selection:{...replacement.selection},locked:[],mixEntered:true,...(replacement.board?{name:replacement.board.name,note:replacement.board.note,occasion:replacement.board.occasion,planDay:replacement.board.day}:{})};if(save(next)){navigate('mix');setFeedback('Đã giữ bản cũ trong Đã lưu và mở bộ mới.');}}}>Lưu bộ cũ rồi đổi</button></div>
 </>}
 {panel==='delete'&&removeBoard&&<><p>Bỏ <strong>{removeBoard.name}</strong> khỏi các bản đã lưu. Tủ đồ và outfit đã ghim không đổi.</p><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button><button className="clothing-primary" onClick={()=>{if(patch({boards:os.boards.filter(b=>b.id!==removeBoard.id)})){setUndoBoard(removeBoard);setPanel(null);}}}>Bỏ bản phối</button></div></>}
 {panel==='reload'&&<><p>Tải lại sẽ thay bản chưa lưu đang mở bằng bản mới nhất trên thiết bị. Xuất bản đang chỉnh trước nếu muốn giữ cả hai.</p><TextExport title="mac-gi-ban-dang-chinh" text={exportText}/><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ bản đang chỉnh</button><button className="clothing-primary" onClick={()=>{if(life.reload('clothing')){setDraft(null);setPanel(null);setFeedback('Đã tải lại bản trên thiết bị.');}}}>Tải lại và thay bản đang mở</button></div></>}
 {(panel==='export'||panel==='exit')&&<><p>{panel==='exit'?'Thiết bị chưa lưu được thay đổi. Tải hoặc sao chép bản này trước khi rời.':'Xuất đúng các món, ghi chú, ngày mặc và trạng thái bạn đã ghi.'}</p><TextExport title="mac-gi-lua-chon" text={exportText}/>{panel==='exit'&&<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>{pending.current=null;setPanel(null);}}>Ở lại</button><button className="clothing-primary" onClick={()=>{const leave=pending.current;pending.current=null;setPanel(null);leave?.();}}>Rời dù chưa lưu</button></div>}</>}
 </div></LifeDialog>}
 </div></GarmentPhotos.Provider>;
}

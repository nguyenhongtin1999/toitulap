'use client';
import {useWebEditorial} from './use-web-editorial';
import {useCmsChannel} from './use-cms-channel';
import {cmsGuideCollection,cmsListed,cmsProject,cmsGuideRecord,newClothingGuide} from '../lib/cms-guide-presentation';
import {CmsGuideContent,CmsGuideUnavailable} from './cms-guide-content';
import {orderWebEditorialItems,presentGuide} from '../lib/editorial-presentation';

import type {ClothingReturnView,CaptureClothingView,WardrobeCareView,WardrobeStorageView} from '../lib/wardrobe-navigation';
import {WardrobeCareHub} from './wardrobe-care';
import {prepareClothingWrite,wardrobeEntryLabel,wardrobeEntry} from '../lib/wardrobe-domain.mjs';
import type {WardrobeLaunch,WardrobeTarget} from '../lib/wardrobe-types';
import {useCallback,useEffect,useRef,useState,type CSSProperties} from 'react';
import {createPortal} from 'react-dom';
import Image from 'next/image';
import {Images,Shirt,MapPin,Bookmark,Shuffle,Search,SlidersHorizontal,Layers,Sun,Moon,LockKeyhole,UnlockKeyhole,ClipboardCheck,WashingMachine,Heart,ArrowUpRight,ArrowRight,ChevronRight,ChevronDown,Check,CloudRain,CalendarDays,Plus,RotateCcw,Trash2,Palette,ChevronLeft,Camera} from 'lucide-react';
import {CLOTHING_APPS,CLOTHING_SLOTS,CLOTHING_PIECES,CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_PALETTES,CLOTHING_GUIDES,CLOTHING_CARE,CLOTHING_PREPARE,CLOTHING_SOURCES,type ClothingView,type ClothingSlot,type ClothingSelection,type ClothingLook,type ClothingGuide,type ClothingOccasion,type ClothingPiece} from '../content/clothing-catalog';
import {clothingView,foldClothing,searchClothing,effectiveClothing,clothingReady,shuffleClothing,capsuleCombinations,recommendClothing,shuffleOwnedClothing,clothingExport} from '../lib/clothing-os.mjs';
import {CLOTHING_BOARD_LIMIT} from '../lib/clothing-records.mjs';
import type {ClothingBoard,ClothingState,ClothingWeather} from '../lib/clothing-types';
import {useLife,LifeSaveStatus} from './life-workspace';
import {useAccount} from './account-provider';
import {LifeDialog} from './life-dialog';
import {TextExport,WorkspaceAlert} from './everyday-shared';
import {OutfitCanvas,GarmentSketch} from './clothing-art';
import {ClothingContextPicker,ClothingMixPicker,ClothingGuideDetail,ClothingCollections,ClothingRemixActions,ClothingSavedCard,ClothingSamePieceStory,ClothingPaletteLab} from './clothing-ui';
import {ClothingItemEditor} from './clothing-item-editor';
import {remixClothingPiece,undoClothingRemix,setClothingBoardDay} from '../lib/clothing-remix.mjs';
import {ClothingSticker,ClothingPinSparkles,type ClothingStickerId} from './clothing-stickers';
import {ClothingLookStudio} from './clothing-look-studio';
import {ClothingStyleRail} from './clothing-styles';
import {ClothingClosetOverview,ClothingWardrobeCard,ClothingEmptyWardrobe,ClothingSavedEmpty,ClothingGuideCards,ClothingGuideFeature} from './clothing-sections';
import {ClothingOccasionShortlist,ClothingSelfCheckList,ClothingDepartureOutfit,ClothingCareQueue,type ClothingCareScope} from './clothing-dayflow';
import {changeClothingCare,undoClothingCare} from '../lib/clothing-care.mjs';
import type {ClothingGarmentState} from './clothing-sections';
import {ClothingCompareLab,ClothingRewearLab} from './clothing-style-lab';
import {ClothingDiscoveryDesk,ClothingCompareTray,ClothingAlbumFilters,type ClothingAlbumSort} from './clothing-discovery';
import {toggleClothingCompare,filterClothingBoards,holdClothingPiece} from '../lib/clothing-discovery.mjs';
import {ClothingOutfitMemo} from './clothing-materials';
import {ClothingAlbumBinder,ClothingWardrobeHanger} from './clothing-volumes';
import {ClothingContextWallet,ClothingReadyCase} from './clothing-departure';
import {ClothingDrawerRack,ClothingCareBook} from './clothing-atelier';
import {ClothingCassetteDesk,ClothingDateBlocks} from './clothing-retro-desk';
import {ClothingColorTray,ClothingGuideBox} from './clothing-color-desk';
import {ClothingDayStation,ClothingDepartureFocus} from './clothing-day-station';
import {ClothingSampleBench,ClothingArchiveKeyring} from './clothing-sample-bench';
import {ClothingBoldHero,ClothingBoldQuick} from './clothing-bold';
import {applyClothingSample} from '../lib/clothing-sample-bench.mjs';
import {ClothingWardrobeModel} from './clothing-wardrobe-model';
import {ClothingStorageWorkspace,type ClothingStorageGuard} from './clothing-storage';
import {reconcileClothingStorage,clothingPlacementLabel} from '../lib/clothing-storage.mjs';

export type ClothingExitGuard=(leave:()=>void)=>void;
export type ClothingLive={title:string;detail:string}|null;
type Props={resume?:ClothingReturnView;onCaptureView?:(capture:CaptureClothingView|null)=>void;initialWardrobe?:WardrobeLaunch|null;onWardrobeHandled?:()=>void;onWardrobeLaundry?:(target:WardrobeLaunch)=>void;onWardrobeRelated?:(app:'homecare'|'moving',id:string)=>void;onWardrobeNote?:(note:{title:string;body:string;source:string})=>void;view:ClothingView;onViewChange:(view:ClothingView)=>void;isDark:boolean;onAppearance:()=>void;onOpen:(app:'laundry'|'pack'|'calendar'|'money')=>void;onExitGuardChange:(guard:ClothingExitGuard|null)=>void;onLiveChange:(live:ClothingLive)=>void};
type Panel='search'|'control'|'switcher'|'replace'|'export'|'exit'|'delete'|'reload'|'item'|'delete-piece'|'schedule'|null;
const swatch=(hex:string)=>({'--swatch':hex} as CSSProperties);
const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(x=>x!==id):[...items,id];
const sameSelection=(a:ClothingSelection,b:ClothingSelection)=>CLOTHING_SLOTS.every(s=>a[s.id]===b[s.id]);
function OutfitImage({look,priority=false}:{look:ClothingLook;priority?:boolean}){return <Image unoptimized src={look.editorialImage||look.image} alt={look.alt} width={800} height={1000} priority={priority}/>;}

export function ClothingWorkspace({resume,onCaptureView,initialWardrobe,onWardrobeHandled,onWardrobeLaundry,onWardrobeRelated,onWardrobeNote,view:rawView,onViewChange,isDark,onAppearance,onOpen,onExitGuardChange,onLiveChange}:Props){
 const life=useLife(),account=useAccount(),owner=account.isMember?account.session.account!.id:'guest';
 const restored=useRef(resume?.owner===owner?resume:undefined).current;
 const view=clothingView(rawView,CLOTHING_APPS) as ClothingView,page=useRef<HTMLDivElement>(null),pending=useRef<(()=>void)|null>(null),resultsRef=useRef<HTMLElement>(null),detailOrigin=useRef<{panel:'search'|null;top:number;focusLabel:string}>({panel:null,top:0,focusLabel:''}),activeOwner=useRef(owner);
 activeOwner.current=owner;
 const wardrobeGuard=useRef<ClothingStorageGuard|null>(null),registerWardrobeGuard=useCallback((guard:ClothingStorageGuard|null)=>{wardrobeGuard.current=guard;},[]);
 const [wardrobeLaunch,setWardrobeLaunch]=useState<WardrobeLaunch|null>(null),[storageLaunch,setStorageLaunch]=useState<WardrobeLaunch|null>(null),[draftBase,setDraftBase]=useState<ClothingState|null>(null);
 const storageGuard=useRef<ClothingStorageGuard|null>(null),registerStorageGuard=useCallback((guard:ClothingStorageGuard|null)=>{storageGuard.current=guard;},[]);
 const [host,setHost]=useState<Element|null>(null),[panel,setPanel]=useState<Panel>(restored?.panel||null),[detail,setDetail]=useState<'look'|'guide'|'compare'|'rewear'|null>(null),[draft,setDraft]=useState<ClothingState|null>(null),[feedback,setFeedback]=useState('');
 const [recent,setRecent]=useState<ClothingView[]>(['home']),[query,setQuery]=useState(restored?.query||''),[libraryQuery,setLibraryQuery]=useState(''),[style,setStyle]=useState('Tất cả'),[filterOccasion,setFilterOccasion]=useState('Tất cả'),[onlyPinned,setOnlyPinned]=useState(false);
 const [look,setLook]=useState(CLOTHING_LOOKS[0]),[selectedGuide,setGuide]=useState(CLOTHING_GUIDES[0]),[guideCategory,setGuideCategory]=useState('Tất cả'),[guideQuery,setGuideQuery]=useState('');
 const [replacement,setReplacement]=useState<{title:string;selection:ClothingSelection;board?:ClothingBoard}|null>(null),[removeBoard,setRemoveBoard]=useState<ClothingBoard|null>(null),[undoBoard,setUndoBoard]=useState<ClothingBoard|null>(null);
 const [care,setCare]=useState(CLOTHING_CARE[0].id),[wardrobeSlot,setWardrobeSlot]=useState<ClothingSlot>(restored?.slot||'top'),[wardrobeFilter,setWardrobeFilter]=useState(restored?.filter||'Tất cả'),[recommendationsVisible,setRecommendationsVisible]=useState(false),[savedTab,setSavedTab]=useState<'boards'|'pins'>('boards');
 const [heroPick,setHeroPick]=useState(0),[mixMode,setMixMode]=useState<'pieces'|'save'>('pieces'),[mixSlot,setMixSlot]=useState<ClothingSlot>('top'),[editingItem,setEditingItem]=useState<ClothingPiece|null>(null),[removeItem,setRemoveItem]=useState<ClothingPiece|null>(null);
 const [undoMix,setUndoMix]=useState<{owner:string;before:ClothingSelection;after:ClothingSelection}|null>(null),[scheduleBoard,setScheduleBoard]=useState<{id:string;name:string;originalDay:string;day:string}|null>(null),[scheduleError,setScheduleError]=useState(''),[remixMessage,setRemixMessage]=useState('');
 const [paletteId,setPaletteId]=useState(CLOTHING_PALETTES[0].id);
 const [stickerId,setStickerId]=useState<ClothingStickerId>('gu-rieng');
 const [careScope,setCareScope]=useState<ClothingCareScope>('laundry'),[carePiece,setCarePiece]=useState(''),[careFeedback,setCareFeedback]=useState('');
 const [careUndo,setCareUndo]=useState<{owner:string;name:string;change:{id:string;before:ClothingGarmentState;after:'ready'|'laundry'}}|null>(null);
 const [compareIds,setCompareIds]=useState<string[]>([]),[compareMessage,setCompareMessage]=useState('');
 const [rewearSlot,setRewearSlot]=useState<ClothingSlot>('top'),[rewearPiece,setRewearPiece]=useState(''),[rewearTab,setRewearTab]=useState<'looks'|'boards'>('looks'),[rewearMessage,setRewearMessage]=useState('');
 const [savedQuery,setSavedQuery]=useState(''),[savedOccasion,setSavedOccasion]=useState('Tất cả'),[savedSort,setSavedSort]=useState<ClothingAlbumSort>('saved-order');
 const [savedLayout,setSavedLayout]=useState<'book'|'grid'>('book');
 const [savedDateScope,setSavedDateScope]=useState<'all'|'undated'>('all');
 const os=draft||life.values.clothing,catalog=[...CLOTHING_PIECES,...(os.personal||[])],pieces=effectiveClothing(os.selection,catalog) as ClothingPiece[],dress=pieces.some(p=>p.kind==='dress'),ready=clothingReady(os.selection,catalog);
 const readyIds=Object.keys(os.wardrobe).filter(id=>os.wardrobe[id]==='ready'),laundryIds=Object.keys(os.wardrobe).filter(id=>os.wardrobe[id]==='laundry'),combos=capsuleCombinations(readyIds,catalog);
 const currentOccasion=CLOTHING_OCCASIONS.find(o=>o.id===os.occasion)!,prepChecks=os.checks.prepare||[];
 const recs=(recommendClothing(CLOTHING_LOOKS,catalog,{occasion:os.occasion,weather:os.weather,style,wardrobe:os.wardrobe}) as {look:ClothingLook;reason:string;available:number;total:number;laundry:string[]}[]).filter(entry=>style==='Tất cả'||entry.look.style===style);
 const terms=foldClothing(libraryQuery).split(/\s+/).filter(Boolean),visibleBeforeStyle=CLOTHING_LOOKS.filter(l=>(filterOccasion==='Tất cả'||l.occasions.includes(filterOccasion as ClothingOccasion))&&(!onlyPinned||os.pins.includes(l.id))&&terms.every(t=>foldClothing(l.title+' '+l.style+' '+l.note+' '+l.occasions.join(' ')).includes(t))),filtered=visibleBeforeStyle.filter(l=>style==='Tất cả'||l.style===style);
 const featurePool=style==='Tất cả'?[CLOTHING_LOOKS[2],...CLOTHING_LOOKS.filter(l=>l.id!==CLOTHING_LOOKS[2].id)]:CLOTHING_LOOKS.filter(l=>l.style===style);
 const featured=featurePool[heroPick%featurePool.length]||CLOTHING_LOOKS[2],featureIndex=featurePool.indexOf(featured),featureAlternatives=featurePool.length>1?[...featurePool.slice(featureIndex+1),...featurePool.slice(0,featureIndex)]:[];
 const releases=useWebEditorial('clothing');
 const cms=useCmsChannel('clothing');
 const allGuides=cmsGuideCollection('clothing',orderWebEditorialItems('clothing',CLOTHING_GUIDES,g=>g.id,releases).map(g=>presentGuide('clothing',g,releases)),cms,newClothingGuide);
 const publishedGuides=allGuides.filter(cmsListed);
 const guide=allGuides.find(g=>g.id===selectedGuide.id)??cmsProject(presentGuide('clothing',selectedGuide,releases),cmsGuideRecord(cms,selectedGuide.id));
 const guideTerms=foldClothing(guideQuery).split(/\s+/).filter(Boolean),filteredGuides=publishedGuides.filter(g=>(guideCategory==='Tất cả'||g.category===guideCategory)&&guideTerms.every(t=>foldClothing([g.title,g.note,g.editorialHint,...(g.editorialTerms??[]),...g.steps].join(' ')).includes(t)));
 const compared=compareIds.flatMap(id=>{const look=CLOTHING_LOOKS.find(item=>item.id===id);return look?[look]:[];});
 const savedBoards=filterClothingBoards(os.boards,{query:savedQuery,occasion:savedOccasion,sort:savedSort,dateScope:savedDateScope}) as ClothingBoard[];
 const exportText=clothingExport(os,CLOTHING_LOOKS,catalog),currentSaved=os.boards.some(board=>board.name===(os.name.trim()||'Bộ cho '+os.occasion.toLowerCase())&&board.note===os.note&&board.occasion===os.occasion&&board.day===os.planDay&&sameSelection(board.selection,os.selection));
 const captureCare=useRef<(()=>WardrobeCareView)|null>(null),captureStorage=useRef<(()=>WardrobeStorageView)|null>(null);
 const pendingCareResume=useRef(restored?.care),pendingStorageResume=useRef(restored?.storage);
 const registerCareView=useCallback((capture:(()=>WardrobeCareView)|null)=>{captureCare.current=capture;},[]),registerStorageView=useCallback((capture:(()=>WardrobeStorageView)|null)=>{captureStorage.current=capture;},[]);
 const screenCapture=useRef<CaptureClothingView>(()=>null);screenCapture.current=()=>activeOwner.current===owner?{owner,view,slot:wardrobeSlot,filter:wardrobeFilter,query,panel:panel==='search'?'search':null,care:captureCare.current?.()||null,storage:captureStorage.current?.()||null}:null;
 useEffect(()=>{onCaptureView?.(()=>screenCapture.current());return()=>onCaptureView?.(null);},[onCaptureView,owner]);
 const firstView=useRef(true),resetOwner=useRef(owner);
 const navigate=useCallback((target:ClothingView)=>{if(target==='mix')setMixMode('pieces');onViewChange(target);setPanel(null);setDetail(null);setUndoMix(null);setRemixMessage('');setCareUndo(null);setCareFeedback('');setFeedback('');page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[onViewChange]);
 useEffect(()=>setHost(page.current?.closest('.app-clothing')||null),[]);
 useEffect(()=>{if(firstView.current){firstView.current=false;if(restored)return;}setRecent(items=>[view,...items.filter(x=>x!==view)].slice(0,4));page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});},[view]);
 useEffect(()=>{if(resetOwner.current===owner)return;resetOwner.current=owner;setDraft(null);setDraftBase(null);setWardrobeLaunch(null);setStorageLaunch(null);setPanel(null);setDetail(null);setUndoBoard(null);setRemoveBoard(null);setReplacement(null);setUndoMix(null);setRemixMessage('');setScheduleBoard(null);setScheduleError('');setEditingItem(null);setRemoveItem(null);setQuery('');setLibraryQuery('');setGuideQuery('');setStyle('Tất cả');setFilterOccasion('Tất cả');setOnlyPinned(false);setWardrobeSlot('top');setWardrobeFilter('Tất cả');setMixSlot('top');setMixMode('pieces');setHeroPick(0);setPaletteId(CLOTHING_PALETTES[0].id);setStickerId('gu-rieng');setRecommendationsVisible(false);detailOrigin.current={panel:null,top:0,focusLabel:''};pending.current=null;},[owner]);
 useEffect(()=>{setCareScope('laundry');setCarePiece('');setCareUndo(null);setCareFeedback('');},[owner]);
 useEffect(()=>{setCompareIds([]);setCompareMessage('');setRewearSlot('top');setRewearPiece('');setRewearTab('looks');setRewearMessage('');setSavedQuery('');setSavedOccasion('Tất cả');setSavedSort('saved-order');setSavedLayout('book');},[owner]);
 useEffect(()=>setSavedDateScope('all'),[owner]);
 useEffect(()=>{const guard:ClothingExitGuard=leave=>{const proceed=()=>{if(draft){pending.current=leave;setPanel('exit');}else leave();};if(wardrobeGuard.current)wardrobeGuard.current(proceed);else if(storageGuard.current)storageGuard.current(proceed);else proceed();};onExitGuardChange(guard);return()=>onExitGuardChange(null);},[draft,onExitGuardChange]);
 useEffect(()=>{if(!draft)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[draft]);
 useEffect(()=>{onLiveChange(life.ready&&!life.conflicts.clothing&&os.mixEntered?{title:os.name.trim()||'Bản phối của mình',detail:pieces.length+' món · '+os.occasion}:null);},[life.ready,life.conflicts.clothing,os.mixEntered,os.name,pieces.length,os.occasion,onLiveChange]);
 useEffect(()=>()=>onLiveChange(null),[onLiveChange]);
 useEffect(()=>{if(recommendationsVisible)resultsRef.current?.scrollIntoView({block:'nearest',behavior:os.still||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});},[recommendationsVisible,os.still]);
 const save=(next:ClothingState)=>{if(activeOwner.current!==owner)return false;try{const normalized=prepareClothingWrite(life.values.clothing,next,[...CLOTHING_PIECES,...(next.personal||[])]) as ClothingState,value=reconcileClothingStorage(normalized,[...CLOTHING_PIECES,...(next.personal||[])],os) as ClothingState;if(life.set('clothing',value,{track:false,base:draftBase||life.values.clothing})){setDraft(null);setDraftBase(null);return true;}setDraft(value);setDraftBase(draftBase||life.values.clothing);return false;}catch(e){setFeedback(e instanceof Error?e.message:'Chưa cập nhật được tủ.');return false;}};
 const saveStorage=(next:ClothingState)=>{if(activeOwner.current!==owner)return false;if(life.set('clothing',{...next,updatedAt:Date.now()},{track:false,base:life.values.clothing})){setDraft(null);setDraftBase(null);return true;}return false;};
 const openWardrobe=(id:string)=>{navigate('care');setWardrobeLaunch({kind:'garment',id,nonce:Date.now()});};
 const openStorage=(target:WardrobeTarget)=>{navigate(target.kind==='putaway'?'care':'capsule');setStorageLaunch({...target,nonce:Date.now()});};
 const consumedWardrobe=useRef<number|null>(null);
 useEffect(()=>{if(!initialWardrobe||consumedWardrobe.current===initialWardrobe.nonce||!life.ready||life.conflicts.clothing)return;consumedWardrobe.current=initialWardrobe.nonce;if(['location','organize','putaway','organize-start','group-new'].includes(initialWardrobe.kind)){navigate(initialWardrobe.kind==='putaway'?'care':'capsule');setStorageLaunch(initialWardrobe);}else{navigate('care');setWardrobeLaunch(initialWardrobe);}onWardrobeHandled?.();},[initialWardrobe?.nonce,life.ready,life.conflicts.clothing]);
 useEffect(()=>{if(carePiece){setWardrobeLaunch({kind:'garment',id:carePiece,nonce:Date.now()});setCarePiece('');}},[carePiece]);

 const patch=(value:Partial<ClothingState>)=>save({...os,...value});
 const tick=(key:string,item:string)=>patch({checks:{...os.checks,[key]:toggle(os.checks[key]||[],item)}});
 const captureDetailOrigin=()=>{detailOrigin.current={panel:panel==='search'?'search':null,top:page.current?.closest('.mini-app-scroll')?.scrollTop||0,focusLabel:document.activeElement?.getAttribute('aria-label')||''};};
 const showLook=(item:ClothingLook)=>{captureDetailOrigin();setLook(item);setFeedback('');setPanel(null);setDetail('look');};
 const showGuide=(item:ClothingGuide)=>{captureDetailOrigin();setGuide(item);setPanel(null);setDetail('guide');};
 const comparePick=(id:string)=>{const result=toggleClothingCompare(compareIds,id,CLOTHING_LOOKS);setCompareIds(result.ids);setCompareMessage(result.ok?'':result.reason==='full'?'Bỏ một bộ đã chọn trước khi thêm bộ khác.':'Bộ này không còn trong Lookbook.');};
 const showCompare=()=>{if(compared.length!==2)return;captureDetailOrigin();setPanel(null);setDetail('compare');setFeedback('');};
 const showRewear=()=>{captureDetailOrigin();setRewearSlot('top');setRewearPiece(os.selection.top);setRewearTab(os.selection.top.startsWith('own-')?'boards':'looks');setRewearMessage('');setPanel(null);setDetail('rewear');setFeedback('');};
 const closeDetail=()=>{const origin=detailOrigin.current;setDetail(null);setPanel(origin.panel);requestAnimationFrame(()=>{const surface=page.current;if(activeOwner.current===owner&&surface?.dataset.clothingView===view){surface.closest('.mini-app-scroll')?.scrollTo({top:origin.top});if(!origin.panel&&origin.focusLabel)Array.from(surface.querySelectorAll<HTMLElement>('button[aria-label]')).find(button=>button.getAttribute('aria-label')===origin.focusLabel)?.focus({preventScroll:true});}});};
 useEffect(()=>{if(detail){page.current?.closest('.mini-app-scroll')?.scrollTo({top:0});page.current?.querySelector<HTMLElement>('.clothing-scene-heading button')?.focus({preventScroll:true});}},[detail]);
 useEffect(()=>{if(dress&&mixSlot==='bottom')setMixSlot('top');},[dress,mixSlot]);
 const pin=(id:string)=>patch({pins:toggle(os.pins,id)});
 const commitSelection=(title:string,next:ClothingSelection,board?:ClothingBoard)=>{setUndoMix(null);setRemixMessage('');save({...os,selection:{...next},locked:[],mixEntered:true,...(board?{name:board.name,note:board.note,occasion:board.occasion,planDay:board.day}:{name:os.name||title})});navigate('mix');};
 const choosePreset=(title:string,next:ClothingSelection)=>{if(os.mixEntered&&!sameSelection(os.selection,next)){setReplacement({title,selection:{...next}});setPanel('replace');}else commitSelection(title,next);};
 const choosePiece=(slot:ClothingSlot,id:string)=>{
  setUndoMix(null);setRemixMessage('');const next={...os.selection,[slot]:id};let locked=os.locked;
  if(slot==='top'){if(catalog.find(p=>p.id===id)?.kind==='dress'){next.bottom='bottom-none';locked=locked.filter(s=>s!=='bottom');}else if(next.bottom==='bottom-none')next.bottom='trouser-charcoal';}
  patch({selection:next,locked,mixEntered:true});
 };
 const startRewear=(piece:ClothingPiece,onUnavailable?:(message:string)=>void)=>{
  if(activeOwner.current!==owner)return;
  const result=holdClothingPiece(os.selection,os.locked,piece.id,catalog,{wardrobe:os.wardrobe,onlyOwned:os.onlyOwned});
  if(!result.ok||!result.selection||!result.locked){const message=result.reason==='locked-pair'?'Phần cần đổi cùng váy liền đang được giữ. Mở khóa ở Phòng phối trước.':result.reason==='missing-pair'?'Tủ chưa có áo hoặc phần dưới sẵn sàng để đổi khỏi váy liền. Cập nhật Tủ đồ trước.':result.reason==='unavailable'?'Món này chưa sẵn sàng. Kiểm tra Tủ đồ hoặc đổi cài đặt chỉ dùng đồ sẵn sàng.':'Món này không còn dùng được trong bản phối. Chọn lại món.';setRewearMessage(message);onUnavailable?.(message);return;}
  const saved=patch({selection:result.selection as ClothingSelection,locked:result.locked as ClothingSlot[],mixEntered:true});
  setMixSlot(piece.slot==='shoes'?'bag':'shoes');navigate('mix');setFeedback((saved?'Đã giữ ':'Bản đang mở giữ ')+piece.name+'.'+(result.adjusted?' Đã điều chỉnh phần áo / váy và phần dưới cho bản phối này.':'')+' Thử đổi các phần còn lại theo gu của bạn.');
 };
 const resetSavedFilters=()=>{setSavedQuery('');setSavedOccasion('Tất cả');setSavedSort('saved-order');setSavedDateScope('all');};
 const shuffle=()=>{
  if(CLOTHING_SLOTS.filter(s=>!(dress&&s.id==='bottom')).every(s=>os.locked.includes(s.id))){setFeedback('Bỏ giữ một món để thử bản phối khác.');return;}
  const result=os.onlyOwned?shuffleOwnedClothing(os.selection,os.locked,catalog,os.wardrobe):{ok:true,selection:shuffleClothing(os.selection,os.locked,catalog),missing:[]};
  if(!result.ok){setFeedback('Chưa đủ đồ sẵn sàng để phối. Kiểm tra áo / váy, phần dưới, giày và những món đang giữ trong Tủ đồ.');return;}
  const next=result.selection as ClothingSelection,locked=catalog.find(p=>p.id===next.top)?.kind==='dress'?os.locked.filter(s=>s!=='bottom'):os.locked;
  setUndoMix(null);setRemixMessage('');if(patch({selection:next,locked,mixEntered:true}))setFeedback(os.onlyOwned?'Đã phối từ món bạn đánh dấu sẵn sàng.':'Đã đổi phần không giữ. Đây là bộ mẫu để bạn thử.');
 };
 const remix=(slot:'shoes'|'bag'|'layer')=>{
  if(activeOwner.current!==owner)return;setFeedback('');const result=remixClothingPiece(os.selection,slot,catalog,{locked:os.locked,wardrobe:os.wardrobe,onlyOwned:os.onlyOwned});
  if(!result.ok){setRemixMessage(result.reason==='locked'?'Món này đang giữ. Mở khóa trước nếu muốn đổi.':result.reason==='no-alternative'?(os.onlyOwned?'Chưa có món khác sẵn sàng trong nhóm này. Thêm hoặc cập nhật món trong Tủ đồ.':'Nhóm này chưa có lựa chọn khác.'):'Chọn đủ các phần chính trước khi remix.');return;}
  const selection=result.selection as ClothingSelection,before={...os.selection},saved=patch({selection,mixEntered:true});
  setMixSlot(slot);setUndoMix({owner,before,after:{...selection}});setRemixMessage((saved?'Đã thử ':'Bản thử chưa lưu: ')+result.piece!.name+'. Các phần khác giữ nguyên.');
 };
 const applySample=(slot:'shoes'|'bag'|'layer',id:string,expected:ClothingSelection)=>{
  if(activeOwner.current!==owner)return false;
  const result=applyClothingSample(os.selection,expected,slot,id,catalog,{locked:os.locked,wardrobe:os.wardrobe,onlyOwned:os.onlyOwned});
  if(!result.ok){setRemixMessage(result.reason==='changed'?'Bản phối đã đổi. Xem lại món trước khi áp dụng.':result.reason==='locked'?'Món này đang giữ. Bỏ giữ trước khi đổi.':'Món thử không còn phù hợp với lựa chọn hiện tại. Chọn lại trên bàn thử.');return false;}
  const selection=result.selection as ClothingSelection,before={...os.selection},saved=patch({selection,mixEntered:true});setFeedback('');setMixSlot(slot);setUndoMix({owner,before,after:{...selection}});setRemixMessage((saved?'Đã áp dụng ':'Đã áp dụng trên bản đang mở, chưa lưu trên thiết bị: ')+result.piece!.name+'. Các phần khác giữ nguyên.');return true;
 };
 const undoRemix=()=>{
  if(!undoMix||undoMix.owner!==owner||activeOwner.current!==owner){setUndoMix(null);setRemixMessage('');return;}
  const result=undoClothingRemix(os.selection,undoMix,catalog);
  if(!result.ok){setUndoMix(null);setRemixMessage('');setRemixMessage(result.reason==='unavailable'?'Món cũ không còn trong tủ; giữ bản đang phối.':'Bạn đã đổi tiếp. Giữ bản đang phối để không mất thay đổi mới.');return;}
  const saved=patch({selection:result.selection as ClothingSelection,mixEntered:true});setUndoMix(null);setRemixMessage('');setRemixMessage(saved?'Đã hoàn tác đổi món.':'Đã hoàn tác trên bản đang mở; thiết bị chưa lưu được.');
 };
 const openCollection=(occasion:ClothingOccasion)=>{setFilterOccasion(occasion);setStyle('Tất cả');setLibraryQuery('');setOnlyPinned(false);setHeroPick(0);navigate('looks');};
 const openBoard=(board:ClothingBoard)=>{if(os.mixEntered&&!currentSaved){setReplacement({title:board.name,selection:{...board.selection},board});setPanel('replace');}else commitSelection(board.name,board.selection,board);};
 const planBoard=(board:ClothingBoard,day=board.day)=>{setScheduleBoard({id:board.id,name:board.name,originalDay:board.day,day});setScheduleError('');setPanel('schedule');};
 const saveBoardDay=()=>{if(!scheduleBoard||activeOwner.current!==owner)return;const result=setClothingBoardDay(os.boards,scheduleBoard.id,scheduleBoard.originalDay,scheduleBoard.day);if(!result.ok){setScheduleError(result.reason==='invalid'?'Chọn một ngày hợp lệ.':result.reason==='changed'?'Ngày của bộ này đã đổi. Đóng và mở lại để xem bản mới.':'Bản phối này không còn trong Đã lưu.');return;}if(patch({boards:result.boards as ClothingBoard[]})){setPanel(null);setScheduleBoard(null);setFeedback('Đã lưu ngày dự định mặc. Không tạo sự kiện hoặc thông báo.');}else{setScheduleBoard({...scheduleBoard,originalDay:scheduleBoard.day});setScheduleError('Thiết bị chưa lưu được. Giữ bản đang mở hoặc thử lưu lại.');}};
 const boardFromCurrent=():ClothingBoard=>({id:crypto.randomUUID(),name:os.name.trim()||'Bộ cho '+os.occasion.toLowerCase(),note:os.note,occasion:os.occasion,selection:{...os.selection},day:os.planDay});
 const keepBoard=()=>{
  if(currentSaved){setFeedback('Bản phối này đã có trong Đã lưu.');return;}
  if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bản phối. Xuất và bỏ bản không cần trước khi lưu thêm.');return;}
  if(patch({boards:[boardFromCurrent(),...os.boards],mixEntered:true}))setFeedback('Đã lưu bản phối. Bạn có thể mở lại sau khi rời Mặc gì.');
 };
 const setWardrobe=(id:string,value:string)=>{const next={...os.wardrobe};if(value==='unrecorded')delete next[id];else next[id]=value as 'ready'|'laundry';patch({wardrobe:next});};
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
 const focusWardrobeState=(filter:'Sẵn sàng'|'Đang giặt')=>{const status=filter==='Sẵn sàng'?'ready':'laundry',first=catalog.find(piece=>piece.kind!=='none'&&os.wardrobe[piece.id]===status);if(first)setWardrobeSlot(first.slot);setWardrobeFilter(filter);};
 const addOwn=(piece:ClothingPiece,state:'ready'|'laundry')=>{const existing=(os.personal||[]).some(p=>p.id===piece.id);if(!existing&&(os.personal||[]).length>=16){setFeedback('Tủ nhanh giữ tối đa 16 món thường mặc.');return false;}const personal=existing?(os.personal||[]).map(p=>p.id===piece.id?piece:p):[piece,...os.personal||[]];if(patch({personal,wardrobe:{...os.wardrobe,[piece.id]:state}})){setPanel(null);setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');setFeedback(existing?'Đã cập nhật món đồ.':'Đã thêm món của bạn vào tủ.');return true;}return false;};
 const openItem=(piece:ClothingPiece|null=null)=>{setEditingItem(piece);setPanel('item');};
 const inspectWardrobePiece=(piece:ClothingPiece)=>{
  if(activeOwner.current!==owner)return;
  const card=Array.from(page.current?.querySelectorAll<HTMLElement>('[data-piece-id]')||[]).find(element=>element.dataset.pieceId===piece.id),select=card?.querySelector<HTMLSelectElement>('select');
  if(!card||!select){setFeedback('Món này không còn trong nhóm đang xem. Chọn lại món trên thẻ.');return;}
  card.scrollIntoView({block:'center',behavior:os.still||window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});select.focus({preventScroll:true});
 };
 const itemInUse=(id:string)=>Object.values(os.selection).includes(id)||os.boards.some(b=>Object.values(b.selection).includes(id));
 const resetFilters=()=>{setStyle('Tất cả');setFilterOccasion('Tất cả');setOnlyPinned(false);setLibraryQuery('');};
 const header=(kicker:string,title:string,description:string)=><header className="clothing-heading"><button type="button" className="clothing-back-inline" onClick={()=>navigate('home')}><ChevronLeft size={18}/>Mặc gì</button><span className="clothing-kicker">{kicker}</span><h2>{title}</h2><p>{description}</p></header>;
 const lookCards=(items:ClothingLook[],rail=false)=><div className={'clothing-look-grid'+(rail?' clothing-look-rail':'')}>{items.map((l,i)=><article className="clothing-look" key={l.id}>
  <div className="clothing-look-photo"><button className="clothing-photo-open" aria-label={'Xem outfit '+l.title} onClick={()=>showLook(l)}><OutfitImage look={l} priority={view==='home'&&i===0}/></button><span className="clothing-look-index" aria-hidden="true">{String(CLOTHING_LOOKS.indexOf(l)+1).padStart(2,'0')}</span><button className="clothing-pin" aria-label={(os.pins.includes(l.id)?'Bỏ ghim':'Ghim')+' outfit '+l.title} aria-pressed={os.pins.includes(l.id)} onClick={()=>pin(l.id)}><Bookmark size={18} fill={os.pins.includes(l.id)?'currentColor':'none'}/><ClothingPinSparkles key={os.pins.includes(l.id)?'pinned':'unpinned'}/></button></div>
  <button className="clothing-look-caption" onClick={()=>showLook(l)}><span className="clothing-kicker">{l.style}</span><strong>{l.title}</strong><span className="clothing-look-palette" aria-label="Màu gợi ý">{[...new Set((effectiveClothing(l.selection,catalog) as ClothingPiece[]).map(p=>p.hex))].slice(0,4).map(hex=><i key={hex} style={swatch(hex)}/>)}</span><span>{l.occasions.slice(0,2).join(' · ')}<ArrowUpRight size={15}/></span></button>
  {view==='looks'&&<button type="button" className="clothing-compare-add" aria-label={(compareIds.includes(l.id)?'Bỏ so sánh: ':'Thêm vào so sánh: ')+l.title} aria-pressed={compareIds.includes(l.id)} onClick={()=>comparePick(l.id)}>{compareIds.includes(l.id)?<Check size={15}/>:<Plus size={15}/>}So sánh</button>}
 </article>)}</div>;
 const occasionPicker=<div className="clothing-chips" aria-label="Chọn dịp mặc">{CLOTHING_OCCASIONS.map(o=><button type="button" key={o.id} aria-pressed={os.occasion===o.id} onClick={()=>{patch({occasion:o.id});setRecommendationsVisible(false);}}>{o.id}</button>)}</div>;
 const contextPicker=<ClothingContextPicker occasion={os.occasion} weather={os.weather} onOccasion={value=>{patch({occasion:value});setRecommendationsVisible(false);}} onWeather={value=>{patch({weather:value});setRecommendationsVisible(false);}}/>;

 const ownPieces=(os.personal||[]).filter(p=>p.slot===wardrobeSlot&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id])));
 const referencePieces=CLOTHING_PIECES.filter(p=>p.slot===wardrobeSlot&&p.kind!=='none'&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id]))),hangerPieces=[...ownPieces,...referencePieces];
 const appGrid=<div className="clothing-tool-grid">{CLOTHING_APPS.filter(a=>['care','prepare','guides'].includes(a.id)).map(({id,title,note,Icon,tone})=><button key={id} onClick={()=>navigate(id)}><span className={'clothing-glyph '+tone}><Icon size={22}/></span><span><strong>{title}</strong><small>{note}</small></span><ChevronRight size={16}/></button>)}</div>;
 const guideCards=(items:ClothingGuide[],tiles=false)=><ClothingGuideCards guides={items} tiles={tiles} onOpen={showGuide}/>;
 const recommendationList=<section ref={resultsRef} className="clothing-recommendations" aria-label="Gợi ý theo lựa chọn của bạn"><div className="clothing-section-line"><h3>Thử những bộ này</h3><span>{os.occasion}</span></div><p className="clothing-caption">Dựa trên dịp, điều kiện đã chọn và món bạn ghi trong tủ.</p>{recs.slice(0,3).map(({look:l,reason,available,total,laundry})=><button className="clothing-rec-row" key={l.id} aria-label={'Xem outfit '+l.title} onClick={()=>showLook(l)}><OutfitImage look={l}/><span><small>{l.style}</small><strong>{l.title}</strong><span>{reason}</span>{Object.keys(os.wardrobe).length>0&&<em>{available}/{total} món sẵn sàng{laundry.length?' · có món đang giặt':''}</em>}</span><ChevronRight size={18}/></button>)}{!recs.length&&<div className="clothing-empty"><h3>Thử một phong cách khác</h3><p>Thư viện chưa có bộ {style.toLowerCase()} cho dịp {os.occasion.toLowerCase()}.</p><button className="clothing-secondary" onClick={()=>setStyle('Tất cả')}>Xem các gu khác</button></div>}</section>;
 const footer=<footer className="clothing-footer clothing-bold-footer"><div className="clothing-utilities"><button disabled={!life.ready||!!life.conflicts.clothing} aria-label="Tìm trong Mặc gì" onClick={()=>{setQuery('');setPanel('search');}}><Search size={19}/></button><button disabled={!life.ready||!!life.conflicts.clothing} aria-label="Trung tâm điều khiển Mặc gì" onClick={()=>setPanel('control')}><SlidersHorizontal size={19}/></button><button disabled={!life.ready||!!life.conflicts.clothing} aria-label="Chuyển mini app Mặc gì" onClick={()=>setPanel('switcher')}><Layers size={19}/></button></div><nav className="clothing-dock" aria-label="Dock Mặc gì">{[{id:'home' as ClothingView,label:'Khám phá',Icon:Images},{id:'mix' as ClothingView,label:'Phối đồ',Icon:Shirt},{id:'capsule' as ClothingView,label:'Tủ đồ',Icon:Layers},{id:'saved' as ClothingView,label:'Đã lưu',Icon:Bookmark}].map(({id,label,Icon})=><button key={id} disabled={!life.ready||!!life.conflicts.clothing} aria-current={!detail&&(view===id||(id==='home'&&['looks','occasion','palette','care','prepare','guides'].includes(view)))?'page':undefined} onClick={()=>navigate(id)}><Icon size={21}/><span>{label}</span></button>)}</nav></footer>;
 const boardCards=<div className="clothing-board-album">{savedBoards.map(board=><ClothingSavedCard key={board.id} board={board} catalog={catalog} onOpen={()=>openBoard(board)} onDelete={()=>{setRemoveBoard(board);setPanel('delete');}} onPlan={()=>planBoard(board)}/>)}</div>;

 return <div ref={page} data-clothing-view={view} className={'clothing-os'+(os.still?' clothing-still':'')+' clothing-bold'}>
 {!life.ready?<p className="clothing-empty" role="status">Đang mở Mặc gì…</p>:life.conflicts.clothing?<section className="clothing-card"><h2>Chọn bản Mặc gì muốn tiếp tục</h2><LifeSaveStatus group="clothing"/>{draft&&<TextExport title="mac-gi-chua-luu" text={exportText}/>}</section>:<>
 <WorkspaceAlert/>{draft&&<section className="clothing-save-error" role="alert"><strong>Còn thay đổi chưa lưu</strong><p>Giữ trang mở để không mất bản đang chỉnh.</p><div className="clothing-actions"><button className="clothing-primary" onClick={()=>save(draft)}>Thử lưu lại</button><button className="clothing-secondary" onClick={()=>setPanel('export')}>Xuất bản sao</button><button className="clothing-secondary" onClick={()=>setPanel('reload')}>Tải bản mới</button></div></section>}
 {feedback&&<p className="clothing-feedback" role="status" aria-live="polite">{feedback}</p>}
 {undoBoard&&<div className="clothing-undo" role="status"><span>Đã bỏ “{undoBoard.name}”.</span><button onClick={()=>{if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Chưa đủ chỗ để khôi phục. Bản vừa bỏ vẫn được giữ ở đây.');return;}if(patch({boards:[undoBoard,...os.boards.filter(b=>b.id!==undoBoard.id)]}))setUndoBoard(null);}}><RotateCcw size={15}/>Hoàn tác</button></div>}
 {detail==='look'?<ClothingLookStudio key={owner+':'+look.id} still={os.still} catalog={catalog} onlyOwned={os.onlyOwned} onHold={startRewear} onCare={piece=>{setCareScope('laundry');setCarePiece(piece.id);navigate('care');}} onCloset={piece=>{setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');navigate('capsule');}} look={look} pieces={effectiveClothing(look.selection,catalog) as ClothingPiece[]} wardrobe={os.wardrobe} pinned={os.pins.includes(look.id)} onBack={closeDetail} onPin={()=>pin(look.id)} onUse={()=>choosePreset(look.title,look.selection)} onPiece={piece=>{if(os.wardrobe[piece.id]){setWardrobeSlot(piece.slot);navigate('capsule');}else setWardrobe(piece.id,'ready');}}/>:detail==='guide'?<ClothingGuideDetail guide={guide} onBack={closeDetail} onUse={()=>navigate(guide.target)}/>:detail==='compare'?<ClothingCompareLab key={owner} still={os.still} looks={compared} catalog={catalog} wardrobe={os.wardrobe} onBack={closeDetail} onUse={look=>choosePreset(look.title,look.selection)}/>:detail==='rewear'?<ClothingRewearLab key={owner} still={os.still} catalog={catalog} wardrobe={os.wardrobe} boards={os.boards} slot={rewearSlot} selectedId={rewearPiece} tab={rewearTab} onlyOwned={os.onlyOwned} message={rewearMessage} onBack={closeDetail} onSlot={slot=>{setRewearSlot(slot);setRewearPiece('');setRewearTab('looks');setRewearMessage('');}} onPick={id=>{setRewearPiece(id);setRewearMessage('');if(id.startsWith('own-'))setRewearTab('boards');}} onTab={setRewearTab} onUsePiece={startRewear} onUseLook={look=>choosePreset(look.title,look.selection)} onOpenBoard={openBoard} onCare={piece=>{setCareScope('laundry');setCarePiece(piece.id);navigate('care');}}/>:view==='home'?<div className="clothing-home">
  <header className="clothing-home-intro"><div><span className="clothing-kicker">TỦ NHỎ. GU RIÊNG.</span><h2>Gu hôm nay<span>.</span></h2></div><button type="button" className="clothing-round" aria-label="Tìm outfit và cẩm nang" onClick={()=>{setQuery('');setPanel('search');}}><Search size={21}/></button></header>
  <div className="clothing-bold-gu-restored"><ClothingStyleRail looks={CLOTHING_LOOKS} selected={style} onSelect={style=>{setStyle(style);setHeroPick(0);setRecommendationsVisible(false);}}/></div>
  <ClothingBoldHero looks={CLOTHING_LOOKS} catalog={catalog} look={featured} alternatives={featureAlternatives} index={featureIndex} total={featurePool.length} pinned={os.pins.includes(featured.id)} stickerId={stickerId} still={os.still} onOpen={showLook} onUse={item=>choosePreset(item.title,item.selection)} onPick={item=>setHeroPick(Math.max(0,featurePool.findIndex(look=>look.id===item.id)))} onPin={()=>pin(featured.id)} onStickerPick={setStickerId} onMotionToggle={()=>patch({still:!os.still})}/>
  <ClothingWardrobeModel onCare={openWardrobe} key={owner} catalog={catalog} wardrobe={os.wardrobe} still={os.still} onAdd={()=>openItem()} onCloset={()=>navigate('capsule')} onState={setWardrobe} onGuideTool={(target,seed)=>target==='season'?openStorage({kind:'location',id:'new-closed-box',seed}):target==='putaway'?openStorage({kind:'putaway',id:''}):target==='label'?navigate('care'):navigate(target==='mix'?'mix':'capsule')} onUse={piece=>{choosePiece(piece.slot,piece.id);navigate('mix');}}/>
  {os.mixEntered&&<button type="button" className="clothing-resume" onClick={()=>navigate('mix')}><OutfitCanvas selection={os.selection} catalog={catalog} small/><span><small>BỘ ĐANG PHỐI</small><strong>{os.name.trim()||'Bản phối của mình'}</strong><span>Tiếp tục chỉnh · {pieces.length} món</span></span><ChevronRight size={19}/></button>}
  <section className="clothing-context-card"><details className="clothing-context-disclosure"><summary><span className="clothing-context-icon"><MapPin size={21}/></span><span><strong>Mặc cho buổi nào?</strong><small>{os.occasion} · {os.weather==='Chưa chọn'?'Chọn điều kiện nơi đến':os.weather}</small></span><ChevronRight size={18}/></summary><div>{contextPicker}<p className="clothing-caption">Điều kiện do bạn chọn, không phải dự báo thời tiết.</p></div></details><button type="button" className="clothing-context-go" onClick={()=>setRecommendationsVisible(true)}>Xem bộ phù hợp<ArrowRight size={17}/></button></section>
  {recommendationsVisible&&recommendationList}
  <ClothingBoldQuick looks={CLOTHING_LOOKS.length} palettes={CLOTHING_PALETTES.length} boards={os.boards.length} palette={CLOTHING_PALETTES.find(item=>item.id===paletteId)||CLOTHING_PALETTES[0]} onOpen={destination=>{if(destination==='rewear')showRewear();else if(destination==='calendar'){setSavedTab('boards');resetSavedFilters();navigate('saved');}else navigate(destination==='cassette'?'looks':'palette');}}/>
  <div className="clothing-section-line"><div><span className="clothing-kicker">CẢM HỨNG DỄ MẶC</span><h3>Chọn một bộ, thử gu mới.</h3></div><button onClick={()=>navigate('looks')}>Tất cả<ArrowUpRight size={15}/></button></div>
  {lookCards((style==='Tất cả'?CLOTHING_LOOKS:CLOTHING_LOOKS.filter(l=>l.style===style)).filter(l=>l.id!==featured.id).slice(0,5),true)}
  {style!=='Tất cả'&&featurePool.length===1&&<p className="clothing-caption">Bộ theo gu {style} đang ở thẻ bìa. Đổi gu để xem thêm cách phối.</p>}
  <div className="clothing-section-line"><div><span className="clothing-kicker">THEO NHỊP SỐNG</span><h3>Một buổi đi. Một cách mặc.</h3></div></div>
  <ClothingCollections looks={CLOTHING_LOOKS} onOpen={openCollection}/>
  <div className="clothing-personal-pair"><button onClick={()=>navigate('capsule')}><span className="clothing-kicker">TỦ ĐỒ CỦA BẠN</span><Layers size={28}/><strong>{readyIds.length?readyIds.length+' món sẵn sàng':'Có gì trong tủ?'}</strong><span>{laundryIds.length?laundryIds.length+' món đang giặt':'Phối từ những món đang có'}</span><ArrowUpRight size={20}/></button><button onClick={()=>navigate('saved')}><span className="clothing-kicker">ĐỂ SẴN CHO LẦN SAU</span><Bookmark size={28}/><strong>{os.boards.length?os.boards.length+' bộ đã lưu':'Bớt nghĩ mỗi sáng'}</strong><span>{os.boards.some(b=>b.day)?'Bạn đã chọn ngày mặc':'Lưu bộ thích, chọn ngày mặc'}</span><ArrowUpRight size={20}/></button></div>
  <details className="clothing-bold-home-more"><summary><span>Khám phá thêm<small>So sánh, chăm đồ và cẩm nang</small></span><ChevronDown size={18}/></summary><div>
   <details className="clothing-bold-extra"><summary><span>So sánh &amp; mặc lại</span><ChevronRight size={17}/></summary><ClothingDiscoveryDesk still={os.still} onCompare={()=>navigate('looks')} onRewear={showRewear}/></details>
   <div className="clothing-section-line"><h3>Chăm đồ &amp; chuẩn bị</h3><span>3 công cụ</span></div>{appGrid}
   <ClothingSamePieceStory looks={CLOTHING_LOOKS.filter(look=>['denim','utility'].includes(look.id))} piece={CLOTHING_PIECES.find(piece=>piece.id==='tee-white')!} onOpen={showLook} onUse={look=>choosePreset(look.title,look.selection)}/>
   <div className="clothing-section-line"><h3>Một phút có gu</h3><button onClick={()=>navigate('guides')}>Cẩm nang<ArrowUpRight size={15}/></button></div>{guideCards(publishedGuides.filter(g=>['repeat','fit','buy'].includes(g.id)))}
  </div></details>
  <p className="clothing-caption">Ảnh minh hoạ cách phối, không phải ảnh sản phẩm hay thử đồ trên người.</p>
 </div>:<div className={'clothing-main clothing-view-'+view}>
 {view==='looks'&&<>
  {header('LOOKBOOK / '+CLOTHING_LOOKS.length+' BỘ MINH HOẠ','Tìm gu bạn thích.','Một bộ tham khảo, nhiều cách mặc với đồ tương tự đang có.')}
  <label className="clothing-search"><Search size={18}/><input aria-label="Tìm outfit" placeholder="Denim, đi làm, xanh…" value={libraryQuery} onChange={e=>setLibraryQuery(e.target.value)}/></label>
  <div className="clothing-chips" aria-label="Lọc outfit theo dịp">{['Tất cả',...CLOTHING_OCCASIONS.map(o=>o.id)].map(o=><button key={o} aria-pressed={filterOccasion===o} onClick={()=>setFilterOccasion(o)}>{o}</button>)}</div>
  <details className="clothing-bold-library-filter"><summary><span>Chọn phong cách<small>{style==='Tất cả'?'Toàn bộ gu trong thư viện':style}</small></span><ChevronDown size={18}/></summary><ClothingCassetteDesk key={owner} looks={CLOTHING_LOOKS} visible={visibleBeforeStyle} selected={style} still={os.still} onSelect={setStyle} onOpen={showLook}/></details>
  <button type="button" className="clothing-secondary clothing-full" aria-pressed={onlyPinned} onClick={()=>setOnlyPinned(!onlyPinned)}><Bookmark size={16}/>{onlyPinned?'Đã ghim':'Chỉ xem đã ghim'}</button>
  <ClothingCompareTray looks={compared} message={compareMessage} onRemove={comparePick} onOpen={showCompare}/>
  <div className="clothing-section-line"><span>{filtered.length} bộ phù hợp</span><button onClick={resetFilters}>Bỏ bộ lọc</button></div>{filtered.length?lookCards(filtered):<div className="clothing-empty"><Search size={28}/><h3>Chưa có bộ phù hợp</h3><p>Thử ít từ khóa hơn hoặc đổi bộ lọc.</p><button className="clothing-secondary" onClick={resetFilters}>Xem tất cả</button></div>}
 </>}
 {view==='mix'&&<>
  {header('PHÒNG PHỐI / GIỮ MÓN BẠN THÍCH','Phối theo gu mình.','Chọn món, giữ phần thích và đổi phần còn lại.')}
  <div className="clothing-bold-mix-intro"><span><strong>Đồ quen, gu mới.</strong><small>Giữ món thích. Thử phần còn lại.</small></span><ClothingSticker id="remix"/></div>
  <div className="clothing-tabs clothing-bold-mix-tabs" aria-label="Công cụ Phòng phối"><button type="button" aria-pressed={mixMode==='pieces'} onClick={()=>setMixMode('pieces')}>Đổi món</button><button type="button" aria-pressed={mixMode==='save'} onClick={()=>setMixMode('save')}>Lưu bộ</button></div>
  <label className="clothing-owned-toggle"><input type="checkbox" checked={os.onlyOwned} onChange={e=>{setUndoMix(null);setRemixMessage('');patch({onlyOwned:e.target.checked});}}/><span>Chỉ đổi từ đồ sẵn sàng trong tủ<small>Không dùng món bạn đánh dấu đang giặt</small></span></label>
  {mixMode==='pieces'&&<div className="clothing-studio-actions"><button className="clothing-primary" onClick={shuffle}><Shuffle size={18}/>Đổi phần không giữ</button><button className="clothing-secondary" onClick={()=>setMixMode('save')}><Bookmark size={17}/>Lưu bộ</button></div>}
  <ClothingSampleBench key={owner} mode={mixMode} composed selection={os.selection} catalog={catalog} locked={os.locked} wardrobe={os.wardrobe} onlyOwned={os.onlyOwned} still={os.still} message={remixMessage} onApply={applySample} onUnlock={slot=>{setUndoMix(null);setRemixMessage('');patch({locked:os.locked.filter(item=>item!==slot)});}} onCloset={()=>navigate('capsule')} quick={<ClothingRemixActions locked={os.locked} selection={os.selection} catalog={catalog} onRemix={remix}/>}/>
  {undoMix&&<div className="clothing-remix-undo" role="status"><span>Vừa thử đổi một món.</span><button type="button" onClick={undoRemix}><RotateCcw size={15}/>Hoàn tác đổi món</button></div>}
  {mixMode==='pieces'&&<details className="clothing-bold-cabinet"><summary><span>Ngăn kéo món đồ</span><ChevronRight size={17}/></summary><ClothingMixPicker slotControl={<ClothingDrawerRack key={owner} selection={os.selection} catalog={catalog} wardrobe={os.wardrobe} locked={os.locked} activeSlot={mixSlot} still={os.still} onSlot={setMixSlot} onCare={careDeparturePiece}/>} selection={os.selection} catalog={catalog} wardrobe={os.wardrobe} locked={os.locked} activeSlot={mixSlot} dress={dress} onlyOwned={os.onlyOwned} onSlot={setMixSlot} onSelect={choosePiece} onLock={slot=>patch({locked:toggle(os.locked,slot) as ClothingSlot[]})}/></details>}

  {os.onlyOwned&&pieces.some(p=>os.wardrobe[p.id]!=='ready')&&<p className="clothing-feedback" role="status">Bộ đang chọn còn món chưa sẵn sàng. Thay món hoặc dùng “Đổi phần không giữ” để chọn từ tủ.</p>}

  {mixMode==='save'&&<section className="clothing-card clothing-bold-save-form"><h3>Để sẵn cho lần tới</h3>{occasionPicker}<label>Tên bản phối<input maxLength={60} placeholder="Ví dụ: cà phê cuối tuần" value={os.name} onChange={e=>patch({name:e.target.value,mixEntered:true})}/></label><label>Ngày dự định mặc · không bắt buộc<input type="date" value={os.planDay} onChange={e=>patch({planDay:e.target.value,mixEntered:true})}/></label><ClothingOutfitMemo key={owner} value={os.note} onChange={value=>patch({note:value,mixEntered:true})}/><div className="clothing-actions"><button className="clothing-primary" disabled={!ready} onClick={keepBoard}><Bookmark size={17}/>Lưu bản phối</button><button className="clothing-secondary" onClick={()=>navigate('saved')}>Xem đã lưu</button></div><p className="clothing-caption">Ngày mặc chỉ lưu trong Mặc gì, không tự tạo sự kiện hay thông báo.</p></section>}
 </>}
 {view==='occasion'&&<>
  {header('ĐI ĐÂU / ĐÚNG DỊP, ĐÚNG NHỊP','Đi đâu? Lên đồ thôi.','Chọn buổi sắp tới, xem bộ đã lưu hoặc tìm một cách phối mới.')}
  <ClothingDayStation key={owner+':'+os.occasion} occasion={os.occasion} weather={os.weather} day={os.planDay} items={currentOccasion.checks} checked={os.checks[os.occasion]||[]} still={os.still} onLookbook={()=>openCollection(os.occasion)} onPrepare={()=>navigate('prepare')} onGuide={id=>{const entry=publishedGuides.find(guide=>guide.id===id);if(entry)showGuide(entry);}}/>
  <ClothingContextWallet key={owner} occasion={os.occasion} weather={os.weather} still={os.still} onOccasion={value=>{patch({occasion:value});setRecommendationsVisible(false);}} onWeather={value=>{patch({weather:value});setRecommendationsVisible(false);}}/>
  <ClothingOccasionShortlist boards={os.boards} occasion={os.occasion} catalog={catalog} onOpen={openBoard} onExplore={()=>openCollection(os.occasion)}/>
  {recommendationList}
  <ClothingSelfCheckList key={os.occasion} occasion items={currentOccasion.checks} checked={os.checks[os.occasion]||[]} onToggle={item=>tick(os.occasion,item)} onReset={()=>patch({checks:{...os.checks,[os.occasion]:[]}})} onPrepare={()=>navigate('prepare')}/>
 </>}
 {view==='capsule'&&<>
  {header('TỦ ĐỒ / CÓ GÌ, MẶC NẤY','Tủ nhỏ, dễ chọn.','Đánh dấu món tương tự bạn có; không cần nhập cả tủ một lần.')}
  <button type="button" className="clothing-primary clothing-full" onClick={()=>openItem()}><Plus size={18}/>Thêm món của bạn</button>
  <ClothingClosetOverview ready={readyIds.length} laundry={laundryIds.length} combinations={combos.total} onFilter={focusWardrobeState}/><p className="clothing-caption">Số liệu tính toàn bộ tủ. Cách ghép chỉ tính áo / váy, phần dưới và giày sẵn sàng; chưa xét độ vừa hay hoàn cảnh.</p>
  <ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerStorageView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={()=>showGuide(publishedGuides.find(guide=>guide.id==='label')!)} onAddItem={()=>openItem()} onExitGuardChange={registerStorageGuard}/>
  <button type="button" className="clothing-rewear-entry" aria-label="Tìm cách mặc lại một món trong Tủ đồ" onClick={showRewear}><Shirt size={25} strokeWidth={1.5}/><span><strong>Món quen, thêm cách ghép.</strong><small>Giữ một món và tìm bộ mặc lại</small></span><ArrowUpRight size={18}/></button>
  <div className="clothing-chips" aria-label="Nhóm đồ">{CLOTHING_SLOTS.map(s=><button key={s.id} aria-pressed={wardrobeSlot===s.id} onClick={()=>setWardrobeSlot(s.id)}>{s.title}</button>)}</div>
  <div className="clothing-chips clothing-subchips" aria-label="Trạng thái tủ đồ">{['Tất cả','Sẵn sàng','Đang giặt','Chưa ghi'].map(s=><button key={s} aria-pressed={wardrobeFilter===s} onClick={()=>setWardrobeFilter(s)}>{s==='Đang giặt'?'Chờ chăm':s}</button>)}</div>
  {!!hangerPieces.length&&<details className="clothing-bold-closet-view"><summary><span>Xem thẻ món đồ<small>Lật thẻ để xem ghi chú và trạng thái</small></span><ChevronDown size={18}/></summary><ClothingWardrobeHanger key={owner} pieces={hangerPieces} wardrobe={os.wardrobe} still={os.still} onInspect={inspectWardrobePiece} onEdit={openItem}/></details>}
  <div className="clothing-section-line"><h3>Đồ của bạn</h3><span>{(os.personal||[]).length}/16 món</span></div>
  {(os.personal||[]).length?<div className="clothing-own-grid">{ownPieces.map(p=><ClothingWardrobeCard key={p.id} piece={p} state={os.wardrobe[p.id]||'unrecorded'} storageLabel={clothingPlacementLabel(os,p.id)} careLabel={wardrobeEntryLabel(os,p.id)} onDetail={wardrobeEntry(os,p.id)?()=>openWardrobe(p.id):undefined} personal onState={state=>setWardrobe(p.id,state)} onEdit={()=>openItem(p)} onRemove={()=>{setRemoveItem(p);setPanel('delete-piece');}}/>)}</div>:<ClothingEmptyWardrobe onAdd={()=>openItem()}/>}
  {!!(os.personal||[]).length&&!ownPieces.length&&<p className="clothing-caption">Chưa có món cá nhân khớp nhóm và trạng thái đang chọn. Đổi nhóm hoặc thêm món mới.</p>}
  <div className="clothing-section-line"><h3>Món mẫu để ghi nhanh</h3><span>Đồ tương tự bạn có</span></div>
  <div className="clothing-wardrobe-grid">{referencePieces.map(p=><ClothingWardrobeCard key={p.id} piece={p} state={os.wardrobe[p.id]||'unrecorded'} storageLabel={clothingPlacementLabel(os,p.id)} careLabel={wardrobeEntryLabel(os,p.id)} onDetail={wardrobeEntry(os,p.id)?()=>openWardrobe(p.id):undefined} onState={state=>setWardrobe(p.id,state)}/>)}</div>
  {!referencePieces.length&&<div className="clothing-empty"><p>Nhóm này chưa có món ở trạng thái đã chọn.</p><button className="clothing-secondary" onClick={()=>setWardrobeFilter('Tất cả')}>Xem cả nhóm</button></div>}
  <p className="clothing-caption">“Chưa ghi” không có nghĩa là bạn thiếu món. Chỉ đánh dấu mẫu khi bạn có đồ tương tự.</p><button className="clothing-primary clothing-full" onClick={()=>{patch({onlyOwned:true});navigate('mix');}}>Phối từ đồ trong tủ<Shuffle size={18}/></button><button className="clothing-secondary" onClick={()=>onOpen('laundry')}><WashingMachine size={18}/>Mở Giặt đồ</button>
 </>}
 {view==='saved'&&<>
  {header('ĐÃ LƯU / DÀNH CHO LẦN TỚI','Album gu của bạn.','Ghim cảm hứng hoặc lưu một bản phối với ngày bạn muốn mặc.')}
  <ClothingArchiveKeyring boards={os.boards} pins={os.pins} looks={CLOTHING_LOOKS} still={os.still} active={savedTab} dateScope={savedDateScope} onBoards={()=>{resetSavedFilters();setSavedTab('boards');}} onPins={()=>setSavedTab('pins')} onUndated={()=>{resetSavedFilters();setSavedDateScope('undated');setSavedTab('boards');}}/>
  <div className="clothing-tabs" aria-label="Chọn loại đã lưu"><button aria-pressed={savedTab==='boards'} onClick={()=>setSavedTab('boards')}>Bản phối <span>{os.boards.length}</span></button><button aria-pressed={savedTab==='pins'} onClick={()=>setSavedTab('pins')}>Outfit đã ghim <span>{os.pins.length}</span></button></div>
  {savedTab==='boards'&&os.boards.length>0&&<div className="clothing-chips clothing-subchips" aria-label="Lọc bộ theo ngày đã chọn"><button type="button" aria-pressed={savedDateScope==='all'} onClick={()=>setSavedDateScope('all')}>Tất cả ngày</button><button type="button" aria-pressed={savedDateScope==='undated'} onClick={()=>setSavedDateScope('undated')}>Chưa chọn ngày <CalendarDays size={14}/></button></div>}
  {savedTab==='boards'&&os.boards.length>0&&<ClothingAlbumFilters query={savedQuery} occasion={savedOccasion} sort={savedSort} count={savedBoards.length} total={os.boards.length} onQuery={setSavedQuery} onOccasion={setSavedOccasion} onSort={setSavedSort} onReset={resetSavedFilters}/>}
  {savedTab==='boards'&&<ClothingDateBlocks key={owner} boards={savedBoards} catalog={catalog} still={os.still} onOpen={openBoard} onPlan={planBoard}/>}
  {savedTab==='boards'&&savedBoards.length>0&&<div className="clothing-volume-layout" aria-label="Cách xem bản phối"><button type="button" aria-pressed={savedLayout==='book'} onClick={()=>setSavedLayout('book')}><Images size={16}/>Album</button><button type="button" aria-pressed={savedLayout==='grid'} onClick={()=>setSavedLayout('grid')}><Layers size={16}/>Lưới ảnh</button></div>}
  {savedTab==='boards'?(os.boards.length?(savedBoards.length?(savedLayout==='book'?<ClothingAlbumBinder key={owner} boards={savedBoards} catalog={catalog} still={os.still} onOpen={openBoard} onPlan={planBoard} onRemove={board=>{setRemoveBoard(board);setPanel('delete');}}/>:boardCards):<div className="clothing-folded-empty"><Search size={27}/><h3>Chưa có bộ khớp bộ lọc.</h3><p>Thử tên khác, đổi dịp hoặc xem lại toàn bộ album.</p><button type="button" className="clothing-secondary" onClick={resetSavedFilters}>Xem cả album<ArrowRight size={16}/></button></div>):<ClothingSavedEmpty mode="boards" onExplore={()=>navigate('mix')}/>):(os.pins.length?lookCards(CLOTHING_LOOKS.filter(l=>os.pins.includes(l.id))):<ClothingSavedEmpty mode="pins" onExplore={()=>navigate('looks')}/>)}
  <button className="clothing-secondary" onClick={()=>setPanel('export')}>Xuất bản phối và tủ đồ<ArrowUpRight size={17}/></button>
 </>}
 {view==='palette'&&<>
  {header('COLOR PLAY / '+CLOTHING_PALETTES.length+' BẢNG MÀU','Chơi với tông màu.','Chọn một nền, thêm điểm nhấn. Không có bảng màu bắt buộc cho làn da hay giới tính.')}
  <ClothingPaletteLab materialStage={<ClothingColorTray key={owner} palette={CLOTHING_PALETTES.find(item=>item.id===paletteId)||CLOTHING_PALETTES[0]} catalog={catalog} wardrobe={os.wardrobe} still={os.still} onUse={piece=>startRewear(piece,setFeedback)} onCare={piece=>{setCareScope('laundry');setCarePiece(piece.id);navigate('care');}} onCloset={()=>navigate('capsule')}/>} palettes={CLOTHING_PALETTES} selectedId={paletteId} looks={CLOTHING_LOOKS} still={os.still} onSelect={setPaletteId} onLook={showLook}/>
 </>}
 {view==='care'&&<>
  {header('CHĂM ĐỒ / GIỮ MÓN BẠN THÍCH','Mặc lâu. Vẫn có gu.','Chọn một món trong tủ, kiểm tra nhãn và ghi lại khi đồ sẵn sàng.')}
  <ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerStorageView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} compact state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={()=>showGuide(publishedGuides.find(guide=>guide.id==='label')!)} onAddItem={()=>openItem()} onExitGuardChange={registerStorageGuard}/>
  <WardrobeCareHub resume={pendingCareResume.current} onResumeHandled={()=>{pendingCareResume.current=null;}} onCaptureView={registerCareView} onNote={onWardrobeNote} key={owner} initial={wardrobeLaunch} onHandled={()=>setWardrobeLaunch(null)} onStorage={openStorage} onLaundry={onWardrobeLaundry} onExitGuardChange={registerWardrobeGuard} disabled={!!draft}/>
  {careFeedback&&<div className="clothing-care-receipt" role="status" aria-live="polite" tabIndex={-1}><span>{careFeedback}</span>{careUndo&&<button type="button" onClick={undoCare}><RotateCcw size={15}/>Hoàn tác trạng thái</button>}</div>}
  <ClothingCareBook key={owner} entries={CLOTHING_CARE} selectedId={care} still={os.still} onGroup={setCare} onGuide={id=>{const entry=publishedGuides.find(item=>item.id===id);if(entry)showGuide(entry);}}/>
  <div className="clothing-section-line"><h3>Đọc thêm một phút.</h3></div>{guideCards(publishedGuides.filter(g=>g.category==='Chăm đồ'),true)}<button className="clothing-primary clothing-full" onClick={()=>onOpen('laundry')}><WashingMachine size={18}/>Mở Giặt đồ<ArrowUpRight size={17}/></button>
 </>}
 {view==='prepare'&&<>
  {header('TRƯỚC KHI ĐI / MỘT LƯỢT LÀ ĐỦ','Đồ xong. Đi thôi.','Xem lại bản phối, thử cả bộ và kiểm tra những món cần mang.')}
  <ClothingDepartureOutfit selection={os.selection} catalog={catalog} wardrobe={os.wardrobe} mixEntered={os.mixEntered} name={os.name} occasion={os.occasion} day={os.planDay} onMix={()=>navigate('mix')} onReplace={replaceDeparturePiece} onCare={careDeparturePiece}/>
  <ClothingDepartureFocus key={owner} items={CLOTHING_PREPARE} checked={prepChecks} still={os.still} onCheck={item=>tick('prepare',item)} onReset={()=>patch({checks:{...os.checks,prepare:[]}})} onMix={()=>navigate('mix')} list={<ClothingReadyCase key={owner} items={CLOTHING_PREPARE} checked={prepChecks} still={os.still} onCheck={item=>tick('prepare',item)} onReset={()=>patch({checks:{...os.checks,prepare:[]}})}/>}/>
  <div className="clothing-linked"><button onClick={()=>onOpen('pack')}><ClipboardCheck size={22}/><span><strong>Soạn đồ nhanh</strong><small>Chuẩn bị món cần mang cho chuyến đi</small></span><ArrowUpRight size={18}/></button><button onClick={()=>onOpen('calendar')}><CalendarDays size={22}/><span><strong>Lịch của mình</strong><small>Xem buổi hẹn sắp tới</small></span><ArrowUpRight size={18}/></button></div>
 </>}
 {view==='guides'&&<>
  {header('CẨM NANG / '+publishedGuides.length+' HƯỚNG DẪN','Một phút có gu.','Mẹo ngắn về độ vừa, cách ghép, tủ đồ và chăm món bạn thích.')}
  <label className="clothing-search"><Search size={18}/><input aria-label="Tìm cẩm nang Mặc gì" placeholder="Đồ len, dress code, mặc lại…" value={guideQuery} onChange={e=>setGuideQuery(e.target.value)}/></label><div className="clothing-chips" aria-label="Lọc cẩm nang">{['Tất cả',...new Set(publishedGuides.map(g=>g.category))].map(c=><button key={c} aria-pressed={guideCategory===c} onClick={()=>setGuideCategory(c)}>{c}</button>)}</div>{!guideQuery.trim()&&guideCategory==='Tất cả'&&<ClothingGuideFeature guide={publishedGuides.find(guide=>guide.id==='repeat')!} onOpen={showGuide}/>}<div className="clothing-section-line"><h3>Chọn điều bạn đang cần.</h3><span>{filteredGuides.length} hướng dẫn</span></div>{filteredGuides.length?<ClothingGuideBox key={owner} guides={filteredGuides} still={os.still} onOpen={showGuide} onUse={entry=>navigate(entry.target)} list={guideCards(filteredGuides,true)}/>:<p className="clothing-empty">Chưa tìm thấy. Thử từ khóa khác.</p>}
  <details className="clothing-sources"><summary>Nguồn tham khảo phong cách</summary><p>Các hướng dẫn có nguồn giữ ngày đọc 03/10/2026; không phải bảng xếp hạng xu hướng theo thời gian thực.</p>{Object.values(CLOTHING_SOURCES).map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}<ArrowUpRight size={15}/></a>)}</details>
 </>}
 </div>}
 <div className="clothing-save-status"><LifeSaveStatus group="clothing"/></div>
 </>}
 {host&&createPortal(footer,host)}
 {panel&&<LifeDialog title={panel==='search'?'Tìm trong Mặc gì':panel==='control'?'Trung tâm điều khiển':panel==='switcher'?'Không gian Mặc gì':panel==='replace'?'Thử một bộ khác?':panel==='exit'?'Còn bản chưa lưu':panel==='delete'?'Bỏ bản phối này?':panel==='item'?(editingItem?'Sửa món đồ':'Thêm món của bạn'):panel==='schedule'?'Ngày dự định mặc':panel==='delete-piece'?'Bỏ món đồ này?':panel==='reload'?'Tải lại bản trên thiết bị?':'Bản của mình · xem và xuất'} initialFocus={panel==='search'||panel==='schedule'?'field':'first-control'} onClose={()=>{setPanel(null);if(panel==='exit')pending.current=null;}}><div className="clothing-sheet">
 {panel==='search'&&<>
  <label className="clothing-search"><Search size={18}/><input autoFocus aria-label="Từ khóa trong Mặc gì" placeholder="Outfit, denim, đồ len, đi làm…" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="clothing-search-results">{searchClothing(query,CLOTHING_LOOKS,publishedGuides,CLOTHING_APPS).slice(0,query?24:8).map(result=><button key={result.kind+'-'+result.id} onClick={()=>{if(result.kind==='look')showLook(CLOTHING_LOOKS.find(l=>l.id===result.id)!);else if(result.kind==='guide')showGuide(publishedGuides.find(g=>g.id===result.id)!);else navigate(result.id as ClothingView);}}><span className="clothing-kicker">{result.kind==='look'?'OUTFIT':result.kind==='guide'?'CẨM NANG':'CÔNG CỤ'}</span><strong>{result.title}</strong><span>{result.note}</span><ArrowUpRight size={16}/></button>)}{query&&!searchClothing(query,CLOTHING_LOOKS,publishedGuides,CLOTHING_APPS).length&&<p>Chưa tìm thấy. Thử từ khóa ngắn hơn.</p>}</div>
 </>}
 {panel==='control'&&<>
  <div className="clothing-control-grid"><button onClick={onAppearance}>{isDark?<Moon size={25}/>:<Sun size={25}/>}<strong>{isDark?'Giao diện tối':'Giao diện sáng'}</strong><span>Đổi cùng toàn ứng dụng</span></button><button aria-pressed={os.still} onClick={()=>patch({still:!os.still})}><Layers size={25}/><strong>{os.still?'Giảm chuyển động':'Chuyển động nhẹ'}</strong><span>Thay đổi cho Mặc gì</span></button><button onClick={()=>setPanel('export')}><Bookmark size={25}/><strong>Xuất lựa chọn</strong><span>Bản phối, tủ đồ và mục ghim</span></button><button onClick={()=>navigate('saved')}><Heart size={25}/><strong>{os.pins.length+os.boards.length} mục đã lưu</strong><span>Xem hoặc chọn ngày mặc</span></button></div><LifeSaveStatus group="clothing"/>
 </>}
 {panel==='switcher'&&<><span className="clothing-kicker">MỞ GẦN ĐÂY</span><div className="clothing-switcher">{recent.map(id=>{const app=CLOTHING_APPS.find(a=>a.id===id),Icon=app?.Icon||Images;return <button key={id} onClick={()=>navigate(id)}><Icon size={23}/><strong>{app?.title||'Khám phá'}</strong><span>{view===id?'Đang mở':'Mở lại'}</span></button>;})}</div><span className="clothing-kicker">TẤT CẢ CÔNG CỤ</span><div className="clothing-tool-grid">{CLOTHING_APPS.map(({id,title,note,Icon,tone})=><button key={id} onClick={()=>navigate(id)}><span className={'clothing-glyph '+tone}><Icon size={21}/></span><span><strong>{title}</strong><small>{note}</small></span><ChevronRight size={16}/></button>)}</div></>}
 {panel==='schedule'&&scheduleBoard&&<div className="clothing-plan-form"><span className="clothing-kicker">BỘ ĐÃ LƯU</span><h3>{scheduleBoard.name}</h3><label>Ngày bạn muốn mặc<input autoFocus type="date" value={scheduleBoard.day} onChange={e=>{setScheduleBoard({...scheduleBoard,day:e.target.value});setScheduleError('');}}/></label><p className="clothing-caption">Chỉ ghi kế hoạch trong Mặc gì, không tự tạo sự kiện hay thông báo.</p>{scheduleError&&<p className="clothing-plan-error" role="alert">{scheduleError}</p>}<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Để sau</button><button className="clothing-primary" onClick={saveBoardDay}>Lưu ngày mặc<Check size={17}/></button><button className="clothing-secondary" onClick={()=>{setScheduleBoard({...scheduleBoard,day:''});setScheduleError('');}}>Không đặt ngày</button></div></div>}
 {panel==='item'&&<ClothingItemEditor key={owner+'-'+(editingItem?.id||'new')} initial={editingItem||undefined} state={editingItem?os.wardrobe[editingItem.id]||'ready':'ready'} fixedCategory={!!editingItem&&itemInUse(editingItem.id)} synchronizing={life.consent.clothing} onAdd={addOwn}/>}
 {panel==='delete-piece'&&removeItem&&<><p>Bỏ <strong>{removeItem.name}</strong> khỏi tủ?</p>{itemInUse(removeItem.id)?<><p className="clothing-caption">Món này còn trong bộ đang phối hoặc bản đã lưu. Thay món ở những bộ đó trước khi bỏ để không làm hỏng bản phối.</p><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button></>:<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button><button className="clothing-primary" onClick={()=>{const wardrobe={...os.wardrobe};delete wardrobe[removeItem.id];if(patch({personal:(os.personal||[]).filter(p=>p.id!==removeItem.id),wardrobe})){setPanel(null);setRemoveItem(null);}}}>Bỏ món đồ</button></div>}</>}
 {panel==='replace'&&replacement&&<>
  <p>{replacement.board?<>Mở bản đã lưu <strong>{replacement.title}</strong> cùng tên, ghi chú và ngày mặc của bộ đó.</>:<>Đổi các món đang chọn sang <strong>{replacement.title}</strong>. Tên và ghi chú được giữ; các nút Giữ sẽ mở.</>}</p><OutfitCanvas selection={replacement.selection} catalog={catalog}/><p className="clothing-caption">Lưu bộ đang phối trước nếu muốn giữ cả hai.</p><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>{setPanel(null);setReplacement(null);}}>Giữ bộ hiện tại</button><button className="clothing-primary" onClick={()=>commitSelection(replacement.title,replacement.selection,replacement.board)}>Dùng bộ mới</button><button className="clothing-secondary" onClick={()=>{if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Chưa đủ chỗ lưu thêm bản phối.');setPanel(null);return;}const next:ClothingState={...os,boards:[boardFromCurrent(),...os.boards],selection:{...replacement.selection},locked:[],mixEntered:true,...(replacement.board?{name:replacement.board.name,note:replacement.board.note,occasion:replacement.board.occasion,planDay:replacement.board.day}:{})};if(save(next)){navigate('mix');setFeedback('Đã giữ bản cũ trong Đã lưu và mở bộ mới.');}}}>Lưu bộ cũ rồi đổi</button></div>
 </>}
 {panel==='delete'&&removeBoard&&<><p>Bỏ <strong>{removeBoard.name}</strong> khỏi các bản đã lưu. Tủ đồ và outfit đã ghim không đổi.</p><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button><button className="clothing-primary" onClick={()=>{if(patch({boards:os.boards.filter(b=>b.id!==removeBoard.id)})){setUndoBoard(removeBoard);setPanel(null);}}}>Bỏ bản phối</button></div></>}
 {panel==='reload'&&<><p>Tải lại sẽ thay bản chưa lưu đang mở bằng bản mới nhất trên thiết bị. Xuất bản đang chỉnh trước nếu muốn giữ cả hai.</p><TextExport title="mac-gi-ban-dang-chinh" text={exportText}/><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ bản đang chỉnh</button><button className="clothing-primary" onClick={()=>{if(life.reload('clothing')){setDraft(null);setPanel(null);setFeedback('Đã tải lại bản trên thiết bị.');}}}>Tải lại và thay bản đang mở</button></div></>}
 {(panel==='export'||panel==='exit')&&<><p>{panel==='exit'?'Thiết bị chưa lưu được thay đổi. Tải hoặc sao chép bản này trước khi rời.':'Xuất đúng các món, ghi chú, ngày mặc và trạng thái bạn đã ghi.'}</p><TextExport title="mac-gi-lua-chon" text={exportText}/>{panel==='exit'&&<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>{pending.current=null;setPanel(null);}}>Ở lại</button><button className="clothing-primary" onClick={()=>{const leave=pending.current;pending.current=null;setPanel(null);leave?.();}}>Rời dù chưa lưu</button></div>}</>}
 </div></LifeDialog>}
 </div>;
}

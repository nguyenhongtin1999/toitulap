'use client';
import {useWebEditorial} from './use-web-editorial';
import {useCmsChannel} from './use-cms-channel';
import {cmsGuideCollection,cmsListed,cmsProject,cmsGuideRecord,newClothingGuide} from '../lib/cms-guide-presentation';
import {orderWebEditorialItems,presentGuide} from '../lib/editorial-presentation';

import type {ClothingReturnView,CaptureClothingView,WardrobeCareView,WardrobeStorageView} from '../lib/wardrobe-navigation';
import {WardrobeCareHub} from './wardrobe-care';
import {prepareClothingWrite,wardrobeChange,wardrobeEntryLabel,wardrobeEntry} from '../lib/wardrobe-domain.mjs';
import type {WardrobeLaunch,WardrobeTarget} from '../lib/wardrobe-types';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ClothingFind,ClothingSwitch} from './clothing-find';
import {Images,Shirt,Bookmark,Search,Layers,Sun,Moon,WashingMachine,Heart,ArrowUpRight,Check,ChevronDown,ChevronRight,RotateCcw,Boxes} from 'lucide-react';
import { BentoDock, type DockAccent } from './bento-dock';
import {CLOTHING_APPS,CLOTHING_SLOTS,CLOTHING_PIECES,CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_GUIDES,CLOTHING_CARE,CLOTHING_PREPARE,CLOTHING_SOURCES,type ClothingPalette,type ClothingWearer,type ClothingView,type ClothingSlot,type ClothingSelection,type ClothingLook,type ClothingGuide,type ClothingOccasion,type ClothingPiece} from '../content/clothing-catalog';
import {clothingView,foldClothing,effectiveClothing,clothingReady,capsuleCombinations,clothingExport} from '../lib/clothing-os.mjs';
import {CLOTHING_BOARD_LIMIT,PERSONAL_LIMIT} from '../lib/clothing-records.mjs';
import type {ClothingBoard,ClothingLayout,ClothingOutfit,ClothingReason,ClothingState,ClothingWeather} from '../lib/clothing-types';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {CLOTHING_WEAR,swapClothingPiece,tidyClothingBoards,wearClothingToday} from '../lib/clothing-fit.mjs';
import {clothingHistory,feltSky,mixClothing,outfitFit,outfitKey,outfitName,outfitReasons,suggestOutfits,swapForReady} from '../lib/clothing-match.mjs';
import {garmentCall,noteDay,recordWear,tonightList,usualOccasion,wornCount} from '../lib/clothing-day.mjs';
import {useClothingDay} from './use-clothing-day';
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
import {ClothingAsk,ClothingSentence,ClothingTones} from './clothing-ask';
import {ClothingPick,styleChoices} from './clothing-pick';
import {ClothingWho,ClothingWhoSwitch} from './clothing-who';
import {ClothingStudio,emptyClothingLayout,type ClothingStudioMode} from './clothing-studio';
import {ClothingRail} from './clothing-rail';
import {ClothingRoll,ClothingRollBar,ClothingSimilar} from './clothing-roll';
import {ClothingSnap} from './clothing-snap';
import {useKeepGarmentImage} from './garment-images';
import {putGarmentPhoto} from '../lib/garment-photos';
import {recolour,rollOrder} from '../lib/clothing-roll.mjs';
import {ClothingHowtoShelf,guideHowto} from './clothing-howto';
import {ClothingCareFolds,ClothingComparePage,ClothingGuidePage,ClothingGuideRows,ClothingLookPage,ClothingReadyPage,ClothingRewearPage} from './clothing-detail';
import {ClothingAlbum,ClothingDayPicker,ClothingDeck,ClothingLookCards,ClothingWeek} from './clothing-week';

export type ClothingExitGuard=(leave:()=>void)=>void;
export type ClothingLive={title:string;detail:string}|null;
type Props={resume?:ClothingReturnView;onCaptureView?:(capture:CaptureClothingView|null)=>void;initialWardrobe?:WardrobeLaunch|null;onWardrobeHandled?:()=>void;onWardrobeLaundry?:(target:WardrobeLaunch)=>void;onWardrobeRelated?:(app:'homecare'|'moving',id:string)=>void;onWardrobeNote?:(note:{title:string;body:string;source:string})=>void;view:ClothingView;onViewChange:(view:ClothingView)=>void;isDark:boolean;onAppearance:()=>void;onOpen:(app:'laundry'|'pack'|'calendar'|'money')=>void;onExitGuardChange:(guard:ClothingExitGuard|null)=>void;onLiveChange:(live:ClothingLive)=>void};
type Panel='search'|'control'|'switcher'|'replace'|'export'|'exit'|'delete'|'reload'|'item'|'delete-piece'|'schedule'|'pick-day'|'similar'|null;
const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(x=>x!==id):[...items,id];
const sameSelection=(a:ClothingSelection,b:ClothingSelection)=>CLOTHING_SLOTS.every(s=>a[s.id]===b[s.id]);
const FIRST_PALETTE='blues',NO_WEARS:SuggestInput['wears']=[],NO_CHECKS:ClothingState['checks']={};
const DOCK_TONE:Partial<Record<ClothingView,DockAccent>>={mix:'lime',capsule:'mint',palette:'ice',looks:'pink'};
const sameLayout=(a:ClothingLayout|undefined,b:ClothingLayout)=>JSON.stringify(a||emptyClothingLayout())===JSON.stringify(b);

const LEAD=Object.keys(CLOTHING_WEAR);
/** Bộ không có trong Lookbook vẫn mở xem kỹ được: dựng một trang giới thiệu từ chính các món của bộ đó. */
function outfitLook(selection:ClothingSelection,title:string,id:string,reasons:ClothingReason[],{looks,catalog,occasion,who}:{looks:ClothingLook[];catalog:ClothingPiece[];occasion:ClothingOccasion;who:ClothingWearer}):ClothingLook{
 const known=looks.find(look=>sameSelection(look.selection,selection));if(known)return known;
 const names=(effectiveClothing(selection,catalog) as ClothingPiece[]).map((piece,index)=>index?piece.name.toLowerCase():piece.name);
 return {id,title,style:'Bộ ghép',note:names.slice(0,3).join(' · '),image:'',alt:'Bộ gồm '+names.join(', ').toLowerCase(),occasions:[occasion],selection,tips:[...reasons.map(reason=>reason.text+'.'),'Thử ngồi, đứng và bước đi trước khi ra cửa.'],who};
}
type SuggestInput={catalog:ClothingPiece[];closet:ClothingPiece[];looks:ClothingLook[];wardrobe:Record<string,'ready'|'laundry'>;occasion:ClothingOccasion;sky:{t:number|null;rain?:boolean;ac?:boolean};style:string;pins:string[];boards:ClothingBoard[];wears:{pieceId:string;day:string}[];day:string;who:ClothingWearer};
/** Bộ từ tủ thật đứng trước; tủ chưa đủ để có bốn bộ hợp thì nối thêm bộ mẫu, ghi rõ là mẫu. */
function suggestFor({catalog,closet,looks,wardrobe,occasion,sky,style,pins,boards,wears,day,who}:SuggestInput):ClothingOutfit[]{
 const base={catalog:closet,wardrobe,occasion,sky,style,looks,pins,boards,wears,day},own=suggestOutfits(base),sample=own.filter(item=>item.exact).length>=4?[]:suggestOutfits({...base,sample:true,lead:LEAD}),seen=new Set<string>(),fits=(exact:boolean)=>[...own,...sample].filter(item=>item.exact===exact);
 return [...fits(true),...fits(false)].filter(item=>{const key=outfitKey(item.selection);if(seen.has(key))return false;seen.add(key);return true;}).slice(0,10).map(item=>{
  const selection=item.selection as ClothingSelection,used=effectiveClothing(selection,catalog) as ClothingPiece[],reasons=item.reasons as ClothingReason[];
  return {key:item.id,title:item.title,selection,look:outfitLook(selection,item.title,item.id,reasons,{looks,catalog,occasion,who}),mine:item.mine,exact:item.exact,reasons,available:used.filter(piece=>wardrobe[piece.id]==='ready').length,total:used.length,laundry:used.filter(piece=>wardrobe[piece.id]==='laundry').map(piece=>piece.id)};
 });
}

export function ClothingWorkspace({resume,onCaptureView,initialWardrobe,onWardrobeHandled,onWardrobeLaundry,onWardrobeRelated,onWardrobeNote,view:rawView,onViewChange,isDark,onAppearance,onOpen,onExitGuardChange,onLiveChange}:Props){
 const life=useLife(),account=useAccount(),owner=account.isMember?account.session.account!.id:'guest';
 const restored=useRef(resume?.owner===owner?resume:undefined).current;
 const view=clothingView(rawView,CLOTHING_APPS) as ClothingView,page=useRef<HTMLDivElement>(null),pending=useRef<(()=>void)|null>(null),detailOrigin=useRef<{panel:'search'|null;top:number;focusLabel:string}>({panel:null,top:0,focusLabel:''}),activeOwner=useRef(owner);
 activeOwner.current=owner;
 const wardrobeGuard=useRef<ClothingStorageGuard|null>(null),registerWardrobeGuard=useCallback((guard:ClothingStorageGuard|null)=>{wardrobeGuard.current=guard;},[]);
 const [wardrobeLaunch,setWardrobeLaunch]=useState<WardrobeLaunch|null>(null),[storageLaunch,setStorageLaunch]=useState<WardrobeLaunch|null>(null),[draftBase,setDraftBase]=useState<ClothingState|null>(null);
 const storageGuard=useRef<ClothingStorageGuard|null>(null),registerStorageGuard=useCallback((guard:ClothingStorageGuard|null)=>{storageGuard.current=guard;},[]);
 const [host,setHost]=useState<Element|null>(null),[panel,setPanel]=useState<Panel>(restored?.panel||null),[detail,setDetail]=useState<'look'|'guide'|'compare'|'rewear'|'roll'|'snap'|null>(null),[draft,setDraft]=useState<ClothingState|null>(null),[feedback,setFeedback]=useState('');
 const [recent,setRecent]=useState<ClothingView[]>(['home']),[query,setQuery]=useState(restored?.query||''),[libraryQuery,setLibraryQuery]=useState(''),[style,setStyle]=useState('Tất cả'),[askStyle,setAskStyle]=useState('Tất cả'),[filterOccasion,setFilterOccasion]=useState('Tất cả'),[onlyPinned,setOnlyPinned]=useState(false);
 const [look,setLook]=useState(CLOTHING_LOOKS[0]),[selectedGuide,setGuide]=useState(CLOTHING_GUIDES[0]),[guideCategory,setGuideCategory]=useState('Tất cả'),[guideQuery,setGuideQuery]=useState('');
 const [replacement,setReplacement]=useState<{title:string;selection:ClothingSelection;board?:ClothingBoard}|null>(null),[removeBoard,setRemoveBoard]=useState<ClothingBoard|null>(null),[undoBoard,setUndoBoard]=useState<ClothingBoard|null>(null);
 const [care,setCare]=useState(CLOTHING_CARE[0].id),[wardrobeSlot,setWardrobeSlot]=useState<ClothingSlot>(restored?.slot||'top'),[wardrobeFilter,setWardrobeFilter]=useState(restored?.filter||'Tất cả'),[wardrobeFocus,setWardrobeFocus]=useState(''),[savedTab,setSavedTab]=useState<'boards'|'pins'>('boards');
 const [heroPick,setHeroPick]=useState(0),[mixMode,setMixMode]=useState<ClothingStudioMode>('board'),[mixLayout,setMixLayout]=useState<ClothingLayout>(emptyClothingLayout),[mixSlot,setMixSlot]=useState<ClothingSlot>('top'),[editingItem,setEditingItem]=useState<ClothingPiece|null>(null),[removeItem,setRemoveItem]=useState<ClothingPiece|null>(null);
 const [dayPick,setDayPick]=useState(''),[modelOpen,setModelOpen]=useState(false),[scheduleBoard,setScheduleBoard]=useState<{id:string;name:string;originalDay:string;day:string}|null>(null),[scheduleError,setScheduleError]=useState(''),[remixMessage,setRemixMessage]=useState('');
 const [paletteId,setPaletteId]=useState(FIRST_PALETTE);
 const [snap,setSnap]=useState<{edit:ClothingPiece|null;from:'roll'|'view'}>({edit:null,from:'view'}),keepImage=useKeepGarmentImage();
 const [similar,setSimilar]=useState<{title:string;selection:ClothingSelection;pieces:ClothingPiece[];picked:string[]}|null>(null);
 const [careScope,setCareScope]=useState<ClothingCareScope>('laundry'),[carePiece,setCarePiece]=useState(''),[careFeedback,setCareFeedback]=useState('');
 const [careUndo,setCareUndo]=useState<{owner:string;name:string;change:{id:string;before:ClothingGarmentState;after:'ready'|'laundry'}}|null>(null);
 const [compareIds,setCompareIds]=useState<string[]>([]),[compareMessage,setCompareMessage]=useState('');
 const [rewearSlot,setRewearSlot]=useState<ClothingSlot>('top'),[rewearPiece,setRewearPiece]=useState(''),[rewearTab,setRewearTab]=useState<'looks'|'boards'>('looks'),[rewearMessage,setRewearMessage]=useState('');
 const [savedQuery,setSavedQuery]=useState(''),[savedOccasion,setSavedOccasion]=useState('Tất cả'),[savedSort,setSavedSort]=useState<ClothingAlbumSort>('saved-order');
 const [savedDateScope,setSavedDateScope]=useState<'all'|'undated'>('all');
 const os=draft||life.values.clothing,catalog=[...CLOTHING_PIECES,...(os.personal||[])],who=clothingWearer(os) as ClothingWearer|null,side=who||'nam';
 // Mọi thứ bày ra đều lọc theo bên đang xem; os.boards, os.pins và os.wardrobe vẫn giữ đủ khi ghi.
 const looks=wearerLooks(side) as ClothingLook[],styles=styleChoices('Nào cũng được',looks,catalog),closet=wearerPieces(catalog,side,Object.values(os.selection)) as ClothingPiece[],boards=wearerBoards(os.boards,side,catalog) as ClothingBoard[],pins=os.pins.filter(id=>looks.some(item=>item.id===id)),wardrobe=Object.fromEntries(Object.entries(os.wardrobe).filter(([id])=>closet.some(piece=>piece.id===id))) as ClothingState['wardrobe'];
 const pieces=effectiveClothing(os.selection,catalog) as ClothingPiece[],dress=pieces.some(p=>p.kind==='dress'),ready=clothingReady(os.selection,catalog);
 const day=useClothingDay(owner,life.values.clothing?.cityId||undefined),{today}=day;
 const readyIds=Object.keys(wardrobe).filter(id=>wardrobe[id]==='ready'),combos=capsuleCombinations(readyIds,closet);
 // Câu đầu trang tự điền: buổi theo điều đã chọn cho ngày đó, rồi bộ đã hẹn, rồi thói quen của đúng thứ này; trời theo dự báo trừ khi người dùng tự chọn.
 const dayNote=day.book.days[day.day]||{},dayBoards=boards.filter(board=>board.day===day.day),plan=dayBoards.find(board=>board.occasion===dayNote.o)||dayBoards[0]||null,occasion=(dayNote.o||plan?.occasion||usualOccasion(day.book,boards,day.day)||os.occasion) as ClothingOccasion;
 const ownSky=(dayNote.w||'') as ClothingWeather|'',sky=(ownSky?feltSky(ownSky):day.sky?{t:day.sky.t,rain:day.sky.rain}:feltSky('Chưa chọn')) as SuggestInput['sky'],skyKey=[sky.t,sky.rain,sky.ac].join();
 const wears=(os.care?.wears||NO_WEARS) as SuggestInput['wears'];
 const outfits=useMemo(()=>{const all=[...CLOTHING_PIECES,...(os.personal||[])],mine=wearerPieces(all,side) as ClothingPiece[];return suggestFor({catalog:all,closet:mine,looks:wearerLooks(side) as ClothingLook[],wardrobe:os.wardrobe,occasion,sky,style:askStyle,pins:os.pins,boards:wearerBoards(os.boards,side,all) as ClothingBoard[],wears,day:day.day,who:side});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- skyKey thay cho sky, vốn là đối tượng mới ở mỗi lần vẽ
 },[os.personal,os.wardrobe,os.boards,os.pins,wears,side,occasion,skyKey,askStyle,day.day]);
 const exact=outfits.filter(outfit=>outfit.exact),near=outfits.filter(outfit=>!outfit.exact).slice(0,3),explain=(selection:ClothingSelection)=>outfitReasons({selection,catalog,occasion,sky,history:clothingHistory({boards,wears,day:day.day}),looks}) as ClothingReason[],rate=(selection:ClothingSelection)=>outfitFit({selection,catalog,occasion,sky,looks});
 // Dấu kiểm chỉ đúng trong một ngày: sang ngày mới thì cả hai danh sách về đầu.
 const checks=day.book.checks===today?os.checks:NO_CHECKS,currentOccasion=CLOTHING_OCCASIONS.find(o=>o.id===occasion)!,prepChecks=checks.prepare||[];
 const terms=foldClothing(libraryQuery).split(/\s+/).filter(Boolean),visibleBeforeStyle=looks.filter(l=>(filterOccasion==='Tất cả'||l.occasions.includes(filterOccasion as ClothingOccasion))&&(!onlyPinned||os.pins.includes(l.id))&&terms.every(t=>foldClothing(l.title+' '+l.style+' '+l.note+' '+l.occasions.join(' ')).includes(t))),filtered=visibleBeforeStyle.filter(l=>style==='Tất cả'||l.style===style);
 // Trang chính mở bằng câu “Đi đâu”: bộ lớn ngay dưới là bộ hợp nhất với câu đó, nút đổi bộ lần lượt đi qua các bộ còn lại.
 // Bộ đã chọn cho ngày đang xem luôn đứng đầu; đi hết một vòng gợi ý là quay về nó.
 const planParts=plan?effectiveClothing(plan.selection,catalog) as ClothingPiece[]:[],planReasons=plan?explain(plan.selection):[];
 const planned:ClothingOutfit|null=plan?{key:'hen-'+plan.id,title:plan.name,selection:plan.selection,look:outfitLook(plan.selection,plan.name,'hen-'+plan.id,planReasons,{looks,catalog,occasion:plan.occasion,who:side}),mine:planParts.every(piece=>os.wardrobe[piece.id]),exact:true,reasons:planReasons,available:planParts.filter(piece=>os.wardrobe[piece.id]==='ready').length,total:planParts.length,laundry:planParts.filter(piece=>os.wardrobe[piece.id]==='laundry').map(piece=>piece.id),board:plan}:null;
 const heroes=(exact.length?exact:near).filter(outfit=>!dayBoards.some(board=>sameSelection(outfit.selection,board.selection))),picks=planned?[planned,...heroes]:heroes,featured=picks[heroPick%picks.length];
 const wetPiece=planParts.find(piece=>piece.slot!=='bag'&&os.wardrobe[piece.id]==='laundry')||null,partner=wetPiece?planParts.find(piece=>piece.slot===(wetPiece.slot==='top'?'bottom':'top')&&piece.id!==wetPiece.id):undefined;
 const planFix=wetPiece&&plan?{piece:wetPiece,other:swapForReady({selection:plan.selection,slot:wetPiece.slot,catalog:closet,wardrobe:os.wardrobe,occasion:plan.occasion,sky,looks}) as ClothingPiece|null,rest:partner?(garmentCall(partner) as string).toLowerCase():''}:null;
 // Sau 18 giờ trang nói chuyện ngày mai, nhưng vẫn nhắc một câu về bộ hôm nay để ghi lần mặc và đưa đồ đi giặt.
 const todays=day.target==='tomorrow'&&day.evening?boards.filter(board=>board.day===today):[],todayPlan=todays.find(board=>board.wornOn!==today)||todays[0]||null,todayWash=todayPlan?.wornOn===today?(effectiveClothing(todayPlan.selection,catalog) as ClothingPiece[]).filter(piece=>['top','bottom','layer'].includes(piece.slot)&&os.wardrobe[piece.id]):[],evening=todayPlan&&(todayPlan.wornOn!==today||day.book.closed!==today&&todayWash.length)?{board:todayPlan,wash:todayPlan.wornOn===today?todayWash:null}:null;
 const has=(slot:ClothingSlot,test:(piece:ClothingPiece)=>boolean=()=>true)=>closet.some(piece=>piece.slot===slot&&os.wardrobe[piece.id]&&test(piece)),missingParts=!Object.keys(wardrobe).length?'':[has('top')?'':side==='nam'?'áo':'áo hoặc váy',has('bottom')||has('top',piece=>piece.kind==='dress')?'':'quần',has('shoes')?'':'giày'].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' và $1');
 const releases=useWebEditorial('clothing');
 const cms=useCmsChannel('clothing');
 const allGuides=cmsGuideCollection('clothing',orderWebEditorialItems('clothing',CLOTHING_GUIDES,g=>g.id,releases).map(g=>presentGuide('clothing',g,releases)),cms,newClothingGuide);
 const publishedGuides=allGuides.filter(cmsListed);
 const guide=allGuides.find(g=>g.id===selectedGuide.id)??cmsProject(presentGuide('clothing',selectedGuide,releases),cmsGuideRecord(cms,selectedGuide.id));
 const guideTerms=foldClothing(guideQuery).split(/\s+/).filter(Boolean),filteredGuides=publishedGuides.filter(g=>(guideCategory==='Tất cả'||g.category===guideCategory)&&guideTerms.every(t=>foldClothing([g.title,g.note,g.editorialHint,...(g.editorialTerms??[]),...g.steps].join(' ')).includes(t)));
 const picturedGuides=filteredGuides.filter(guideHowto),plainGuides=filteredGuides.filter(g=>!guideHowto(g)),guideBrowsing=guideCategory==='Tất cả'&&!guideTerms.length&&picturedGuides.length>0;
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
 const tick=(key:string,item:string)=>{day.update(book=>({...book,checks:today}));return patch({checks:{...checks,[key]:toggle(checks[key]||[],item)}});};
 const captureDetailOrigin=()=>{detailOrigin.current={panel:panel==='search'?'search':null,top:page.current?.closest('.mini-app-scroll')?.scrollTop||0,focusLabel:document.activeElement?.getAttribute('aria-label')||''};};
 const showLook=(item:ClothingLook)=>{captureDetailOrigin();setLook(item);setFeedback('');setPanel(null);setDetail('look');};
 const showGuide=(item:ClothingGuide)=>{captureDetailOrigin();setGuide(item);setPanel(null);setDetail('guide');},showLabelGuide=()=>{const item=publishedGuides.find(row=>row.id==='nhan-giat')||publishedGuides.find(row=>row.id==='label');if(item)showGuide(item);};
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
  if(!result.ok||!result.selection||!result.locked){const whole=isAoDai(pieces.find(part=>part.kind==='dress')||piece)?'áo dài':'váy liền',message=result.reason==='locked-pair'?'Phần cần đổi cùng '+whole+' đang được giữ. Mở khóa ở Phòng phối trước.':result.reason==='missing-pair'?'Tủ chưa có áo hoặc '+(side==='nam'?'quần':'phần dưới')+' sẵn sàng để đổi khỏi '+whole+'. Cập nhật Tủ đồ trước.':result.reason==='unavailable'?'Món này chưa sẵn sàng. Kiểm tra Tủ đồ hoặc đổi cài đặt chỉ dùng đồ sẵn sàng.':'Món này không còn dùng được trong bản phối. Chọn lại món.';setRewearMessage(message);onUnavailable?.(message);return;}
  const saved=patch({selection:result.selection as ClothingSelection,locked:result.locked as ClothingSlot[],mixEntered:true});
  const chosen=isAoDai(piece)?(['shoes','bag'] as const).filter(slot=>!result.locked!.includes(slot)&&result.selection![slot]&&result.selection![slot]!==slot+'-none'):[];
  setMixSlot(piece.slot==='shoes'?'bag':'shoes');navigate('mix');setFeedback((saved?'Đã giữ ':'Bản đang mở giữ ')+piece.name+'.'+(chosen.length?(chosen.length===2?' Giày và túi':chosen[0]==='shoes'?' Đôi giày':' Chiếc túi')+' hợp với áo dài đã được chọn sẵn, bạn đổi lại được.':(result.adjusted?' Đã điều chỉnh phần '+(side==='nam'?'áo và quần':'áo, váy và phần dưới')+' cho bản phối này.':'')+' Thử đổi các phần còn lại theo gu của bạn.'));
 };
 const resetSavedFilters=()=>{setSavedQuery('');setSavedOccasion('Tất cả');setSavedSort('saved-order');setSavedDateScope('all');};
 const shuffle=()=>{
  if(CLOTHING_SLOTS.filter(s=>!(dress&&s.id==='bottom')).every(s=>os.locked.includes(s.id))){setRemixMessage('Bỏ giữ một món để thử bản phối khác.');return null;}
  const result=mixClothing({selection:os.selection,locked:os.locked,catalog:closet,wardrobe,onlyOwned:os.onlyOwned,occasion:os.occasion,sky,looks});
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
 // Bộ do trang tự ghi khi bấm “Mặc bộ này”: chưa ai đặt tên, ghi chú hay dán bảng, nên thay được mà không mất gì của người dùng.
 const roomy=()=>tidyClothingBoards(os.boards,today,{limit:CLOTHING_BOARD_LIMIT}) as ClothingBoard[];
 const autoBoard=(board:ClothingBoard)=>!!board.auto&&!board.note&&!board.layout&&!board.wornOn;
 const chosen=(selection:ClothingSelection)=>os.boards.some(board=>board.day===day.day&&sameSelection(board.selection,selection));
 const commitWear=(title:string,selection:ClothingSelection,add:string[]=[],skip:string[]=[])=>{
  const others=roomy().filter(board=>!(board.day===day.day&&board.occasion===occasion&&!sameSelection(board.selection,selection)&&autoBoard(board))).map(board=>board.day===day.day&&board.occasion===occasion&&!sameSelection(board.selection,selection)&&board.wornOn!==day.day?{...board,day:''}:board);
  const result=wearClothingToday(others,selection,{today:day.day,name:title||outfitName(selection,catalog),occasion,id:crypto.randomUUID(),limit:CLOTHING_BOARD_LIMIT});
  if(!result.ok){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bộ trong album. Bỏ bớt một bộ trong Đã lưu rồi chọn lại.');return;}
  const boards=(result.boards as ClothingBoard[]).map((board,index)=>index?board:{...board,occasion,...(others.some(old=>old.id===board.id)?{}:{auto:true})});
  if(!patch({boards,occasion,...(add.length?{wardrobe:{...os.wardrobe,...Object.fromEntries(add.map(id=>[id,'ready' as const]))}}:{})}))return;
  day.update(book=>noteDay({...book,skip:[...new Set([...book.skip,...skip])]},day.day,{o:occasion}));setHeroPick(0);setPanel(null);
  setFeedback((add.length?'Đã ghi '+add.length+' món vào tủ. ':'')+(day.target==='today'?'Hôm nay mặc bộ này.':'Mai mặc bộ này.'));
 };
 /** Bộ có món chưa ghi trong tủ thì hỏi luôn bạn có món nào giống không; món đã nói là không có thì không hỏi lại. */
 const wear=(title:string,selection:ClothingSelection)=>{
  if(activeOwner.current!==owner)return;if(chosen(selection)){setSavedTab('boards');navigate('saved');return;}
  const unknown=(effectiveClothing(selection,catalog) as ClothingPiece[]).filter(piece=>!os.wardrobe[piece.id]&&!piece.id.startsWith('own-')&&!day.book.skip.includes(piece.id));
  if(unknown.length){setSimilar({title,selection,pieces:unknown,picked:unknown.map(piece=>piece.id)});setPanel('similar');return;}
  commitWear(title,selection);
 };
 /** Bộ trang tự ghi mà người dùng bấm lưu thì từ đó là bộ của họ, không bị dọn nữa. */
 const ownBoard=(board:ClothingBoard)=>{const own={...board};delete own.auto;if(!patch({boards:os.boards.map(item=>item.id===board.id?own:item)}))return false;setFeedback('Đã lưu bộ này. Bạn xem lại trong Đã lưu.');return true;};
 const keepSelection=(title:string,selection:ClothingSelection,day='',when:ClothingOccasion=occasion)=>{
  if(activeOwner.current!==owner)return false;const twins=os.boards.filter(board=>sameSelection(board.selection,selection)&&(!day||!board.day||board.day===day)),twin=twins.find(board=>!board.auto)||twins[0];
  if(twin?.auto&&!day)return ownBoard(twin);
  if(twin&&!day){setFeedback('Bộ này đã có trong Đã lưu với tên “'+twin.name+'”.');return true;}
  if(twin)return patch({boards:os.boards.map(board=>board.id===twin.id?{...board,day}:board)});
  const kept=roomy();
  if(kept.length>=CLOTHING_BOARD_LIMIT){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bộ trong album. Bỏ bớt một bộ trong Đã lưu rồi thử lại.');return false;}
  const board:ClothingBoard={id:crypto.randomUUID(),name:title||outfitName(selection,catalog),note:'',occasion:when,selection:{...selection},day,...(day?{auto:true}:{})};
  if(patch({boards:[board,...kept]})){if(!day)setFeedback('Đã lưu bộ này. Bạn xem lại trong Đã lưu.');return true;}return false;
 };
 const chooseDay=(date:string)=>{setDayPick(date);setPanel('pick-day');};
 const giveDay=(board:ClothingBoard)=>{const result=setClothingBoardDay(os.boards,board.id,board.day,dayPick);if(result.ok&&patch({boards:result.boards as ClothingBoard[]}))setPanel(null);};
 // “Đã mặc” ghi cho từng món có trong tủ để lần sau biết món nào lâu chưa dùng; bấm lại là gỡ đúng những dòng đó.
 const markWorn=(board:ClothingBoard)=>{
  const on=board.wornOn!==today,parts=effectiveClothing(board.selection,catalog) as ClothingPiece[],next=recordWear(os,parts,today,{on}) as ClothingState;
  if(!save({...next,boards:os.boards.map(item=>{if(item.id!==board.id)return item;const copy={...item};if(on)copy.wornOn=today;else delete copy.wornOn;return copy;})}))return;
  const count=wornCount(next,parts,today);day.update(book=>({...book,closed:''}));setFeedback(on?count?'Đã ghi lần mặc cho '+count+' món trong tủ.':'Đã ghi hôm nay mặc bộ này.':'Đã bỏ ghi lần mặc hôm nay.');
 };
 /** Tối hỏi mà người dùng bảo không mặc: bỏ ngày của bộ đó để sổ không tính là đã dùng; bộ trang tự ghi thì bỏ hẳn. */
 const skipDay=(board:ClothingBoard)=>{if(patch({boards:autoBoard(board)?os.boards.filter(item=>item.id!==board.id):os.boards.map(item=>item.id===board.id?{...item,day:''}:item)}))setFeedback('Đã bỏ bộ này khỏi hôm nay.');};
 const washPiece=(piece:ClothingPiece,wash:boolean)=>{if(wash)setWardrobe(piece.id,'laundry');else finishWash(piece);};
 /** Đổi một món trong bộ đã hẹn: bộ trang tự ghi thì sửa tại chỗ, bộ người dùng đã đặt tên thì giữ nguyên và hẹn một bản mới. */
 const swapPlan=(slot:ClothingSlot,id:string)=>{
  if(!plan)return;const selection=swapClothingPiece(plan.selection,slot,id,catalog) as ClothingSelection,name=outfitName(selection,catalog) as string;
  if(autoBoard(plan)){if(patch({boards:os.boards.map(board=>board.id===plan.id?{...board,selection,name}:board)}))setFeedback('Đã đổi. Bộ mới là '+name.toLowerCase()+'.');return;}
  const kept=roomy();
  if(kept.length>=CLOTHING_BOARD_LIMIT){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bộ trong album. Bỏ bớt một bộ trong Đã lưu rồi đổi lại.');return;}
  if(patch({boards:[{id:crypto.randomUUID(),name,note:'',occasion:plan.occasion,selection,day:plan.day,auto:true},...kept.map(board=>board.id===plan.id?{...board,day:''}:board)]}))setFeedback('Đã đổi. “'+plan.name+'” vẫn nằm nguyên trong Đã lưu.');
 };
 /** Bộ ghép từ tủ cho một ngày bất kỳ trong tuần: buổi theo thói quen của thứ đó, trời theo dự báo nếu đã có. */
 const occasionOn=(date:string)=>(usualOccasion(day.book,boards,date)||occasion) as ClothingOccasion;
 const ownFor=(date:string)=>{const when=occasionOn(date),then=day.skyOn(date);return suggestFor({catalog,closet:wearerPieces(catalog,side) as ClothingPiece[],looks,wardrobe:os.wardrobe,occasion:when,sky:then?{t:then.t,rain:then.rain}:feltSky('Chưa chọn') as SuggestInput['sky'],style:'Tất cả',pins:os.pins,boards,wears,day:date,who:side}).filter(outfit=>outfit.mine).slice(0,6);};
 const curated=(look:ClothingLook)=>CLOTHING_LOOKS.some(item=>item.id===look.id),savedLook=(look:ClothingLook)=>curated(look)?os.pins.includes(look.id):os.boards.some(board=>!board.auto&&sameSelection(board.selection,look.selection));
 /** Bộ trong Lookbook thì ghim; bộ tự ghép thì cất vào album. Bấm lại để bỏ, trừ khi bộ đó đã có ngày hẹn hay ghi chú. */
 const saveLook=(look:ClothingLook)=>{
  if(curated(look)){pin(look.id);return;}const twin=os.boards.find(board=>sameSelection(board.selection,look.selection));
  if(!twin||twin.auto){keepSelection(look.title,look.selection);return;}
  if(twin.day||twin.wornOn||twin.note||twin.layout){setFeedback('Bộ này đang có ngày hẹn hoặc ghi chú. Mở Đã lưu nếu muốn bỏ.');return;}
  if(patch({boards:os.boards.filter(board=>board.id!==twin.id)}))setFeedback('Đã bỏ lưu bộ này.');
 };
 const openCorner=(corner:ClothingCorner)=>navigate(corner);
 const showRoll=()=>{captureDetailOrigin();setPanel(null);setDetail('roll');setFeedback('');};
 // Trang chụp mở từ Điểm danh hay Tủ đồ thì xong lại về đúng chỗ đó. Món đã có ảnh tách nền cũng sửa ở đây.
 const showSnap=(piece:ClothingPiece|null=null)=>{setSnap({edit:piece,from:detail==='roll'?'roll':'view'});if(detail!=='roll')captureDetailOrigin();setPanel(null);setDetail('snap');setFeedback('');};
 const leaveSnap=(piece:ClothingPiece|null,count:number)=>{
  const back=snap.from;if(piece){setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');setWardrobeFocus(piece.id);}
  if(back==='roll')setDetail('roll');else{if(piece&&!snap.edit)detailOrigin.current={panel:null,top:0,focusLabel:''};closeDetail();}
  if(piece)setFeedback(snap.edit?'Đã lưu món đồ.':count>1?'Đã thêm '+count+' món vào tủ.':'Đã thêm '+piece.name.toLowerCase()+' vào tủ.');
 };
 const latest=useRef(os);latest.current=os;
 /** Ảnh cất vào kho riêng trước rồi mới ghi món, để tủ không bao giờ có món trỏ tới một ảnh chưa có. */
 const saveSnap=async(piece:ClothingPiece,photo:Blob|null)=>{
  if(photo&&piece.photo){try{await putGarmentPhoto(owner,piece.photo,photo);}catch{setFeedback('Máy chưa cất được ảnh. Dọn bớt dung lượng rồi bấm lại.');return false;}keepImage(piece.photo,photo);}
  if(activeOwner.current!==owner)return false;const now=latest.current,items=now.personal||[],known=items.some(item=>item.id===piece.id);
  if(!known&&items.length>=PERSONAL_LIMIT){setFeedback('Tủ giữ tối đa '+PERSONAL_LIMIT+' món tự thêm. Bỏ bớt một món trong Tủ đồ rồi thử lại.');return false;}
  return save({...now,personal:known?items.map(item=>item.id===piece.id?piece:item):[piece,...items],wardrobe:{...now.wardrobe,[piece.id]:now.wardrobe[piece.id]||'ready'}});
 };
 // Điểm danh. Món đã có nơi cất, nhãn hay đang giặt thì không gỡ bằng một cái chạm; món đang nằm trong bộ đã lưu cũng vậy.
 const rollPieces=[...(os.personal||[]),...(rollOrder(wearerPieces(CLOTHING_PIECES,side)) as ClothingPiece[])],busyPiece=(id:string)=>!!os.storage?.placements[id]||!!os.care?.labels.some(label=>label.pieceId===id);
 const rollToggle=(piece:ClothingPiece)=>{
  const own=piece.id.startsWith('own-');
  if(!own&&!os.wardrobe[piece.id]){patch({wardrobe:{...os.wardrobe,[piece.id]:'ready'}});return;}
  if(own&&(!piece.like||piece.image||piece.photo||itemInUse(piece.id))){openItem(piece);return;}
  if(busyPiece(piece.id)||os.wardrobe[piece.id]==='laundry'){setFeedback('Món này đang '+(os.wardrobe[piece.id]==='laundry'?'giặt':'có nơi cất hoặc nhãn đã ghi')+'. Bỏ món trong Tủ đồ nếu bạn không còn dùng.');return;}
  const wardrobe={...os.wardrobe};delete wardrobe[piece.id];patch({wardrobe,...(own?{personal:(os.personal||[]).filter(item=>item.id!==piece.id)}:{})});
 };
 const rollColour=(piece:ClothingPiece,colour:{name:string;hex:string})=>{
  const change=recolour({piece,colour,pieces:wearerPieces(CLOTHING_PIECES,side) as ClothingPiece[],personal:os.personal||[],id:'own-'+crypto.randomUUID()}) as {add:ClothingPiece;known:boolean;remove:string}|null;if(!change||change.add.id===piece.id&&change.known)return;
  const own=piece.id.startsWith('own-'),stay=!!change.remove&&(busyPiece(piece.id)||own&&itemInUse(piece.id)),fresh=!change.known&&!(os.personal||[]).some(item=>item.id===change.add.id);
  if(fresh&&(os.personal||[]).length>=PERSONAL_LIMIT){setFeedback('Tủ giữ tối đa '+PERSONAL_LIMIT+' món tự thêm. Bỏ bớt một món trong Tủ đồ rồi đổi màu tiếp.');return;}
  const wardrobe={...os.wardrobe},state=wardrobe[piece.id]||'ready';if(change.remove&&!stay)delete wardrobe[change.remove];wardrobe[change.add.id]=wardrobe[change.add.id]||state;
  const personal=(os.personal||[]).filter(item=>stay||item.id!==change.remove).map(item=>item.id===change.add.id?change.add:item);
  patch({wardrobe,personal:fresh?[change.add,...personal]:personal});
 };
 // Món tìm được: đồ của mình trước, món mẫu của bên đang xem sau. `recorded` chỉ dùng để xếp thứ tự trong ô tìm.
 const findable=[...(os.personal||[]),...(wearerPieces(CLOTHING_PIECES,side) as ClothingPiece[]).map(piece=>os.wardrobe[piece.id]?{...piece,recorded:true}:piece)].sort((a,b)=>Number(!!os.wardrobe[b.id])-Number(!!os.wardrobe[a.id])) as ClothingPiece[];
 const rollCount=Object.keys(wardrobe).length+(os.personal||[]).filter(item=>!wardrobe[item.id]).length,rollDone=()=>{if(view==='home')detailOrigin.current={panel:null,top:0,focusLabel:''};closeDetail();setHeroPick(0);if(rollCount)setFeedback(combos.total?'Tủ có '+rollCount+' món. Trang ghép bộ từ đúng đồ của bạn.':'Đã ghi '+rollCount+' món vào tủ.');};
 const openBoard=(board:ClothingBoard)=>{if(os.mixEntered&&!currentSaved){setReplacement({title:board.name,selection:{...board.selection},board});setPanel('replace');}else commitSelection(board.name,board.selection,board);};
 const planBoard=(board:ClothingBoard,day=board.day)=>{setScheduleBoard({id:board.id,name:board.name,originalDay:board.day,day});setScheduleError('');setPanel('schedule');};
 const saveBoardDay=()=>{if(!scheduleBoard||activeOwner.current!==owner)return;const result=setClothingBoardDay(os.boards,scheduleBoard.id,scheduleBoard.originalDay,scheduleBoard.day);if(!result.ok){setScheduleError(result.reason==='invalid'?'Chọn một ngày hợp lệ.':result.reason==='changed'?'Ngày của bộ này đã đổi. Đóng và mở lại để xem bản mới.':'Bản phối này không còn trong Đã lưu.');return;}if(patch({boards:result.boards as ClothingBoard[]})){setPanel(null);setScheduleBoard(null);setFeedback('Đã lưu ngày dự định mặc. Không tạo sự kiện hoặc thông báo.');}else{setScheduleBoard({...scheduleBoard,originalDay:scheduleBoard.day});setScheduleError('Thiết bị chưa lưu được. Giữ bản đang mở hoặc thử lưu lại.');}};
 const boardFromCurrent=():ClothingBoard=>({id:crypto.randomUUID(),name:os.name.trim()||'Bộ cho '+os.occasion.toLowerCase(),note:os.note,occasion:os.occasion,selection:{...os.selection},day:os.planDay,...(sameLayout(undefined,mixLayout)?{}:{layout:mixLayout})});
 const keepBoard=()=>{
  if(!ready){setRemixMessage(side==='nam'?'Chọn đủ áo, quần và giày rồi lưu.':'Chọn đủ áo hoặc váy, phần dưới và giày rồi lưu.');return;}
  if(currentSaved){if(savedTwin?.auto)ownBoard(savedTwin);else setFeedback('Bản phối này đã có trong Đã lưu.');return;}
  if(savedTwin){if(patch({boards:os.boards.map(board=>{if(board.id!==savedTwin.id)return board;const own={...board,layout:mixLayout};delete own.auto;return own;})}))setFeedback('Đã cập nhật bảng dán của bộ này.');return;}
  const kept=roomy();
  if(kept.length>=CLOTHING_BOARD_LIMIT){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bản phối. Xuất và bỏ bản không cần trước khi lưu thêm.');return;}
  if(patch({boards:[boardFromCurrent(),...kept],mixEntered:true}))setFeedback('Đã lưu bản phối. Bạn có thể mở lại sau khi rời Mặc gì.');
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
 const departing=plan||boards.find(board=>board.day===today)||null;
 const replaceDeparturePiece=(slot:ClothingSlot)=>{if(departing)openBoard(departing);else navigate('mix');setMixSlot(slot);};
 const careDeparturePiece=(piece:ClothingPiece)=>{setCareScope('outfit');setCarePiece(piece.id);navigate('care');};
 const addOwn=(piece:ClothingPiece,state:'ready'|'laundry')=>{const existing=(os.personal||[]).some(p=>p.id===piece.id);if(!existing&&(os.personal||[]).length>=PERSONAL_LIMIT){setFeedback('Tủ giữ tối đa '+PERSONAL_LIMIT+' món tự thêm.');return false;}const personal=existing?(os.personal||[]).map(p=>p.id===piece.id?piece:p):[piece,...os.personal||[]];if(patch({personal,wardrobe:{...os.wardrobe,[piece.id]:state}})){setPanel(null);setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');setFeedback(existing?'Đã cập nhật món đồ.':'Đã thêm món của bạn vào tủ.');return true;}return false;};
 const openItem=(piece:ClothingPiece|null=null)=>{if(piece?.photo){showSnap(piece);return;}setEditingItem(piece);setPanel('item');};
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
 // Sửa một chỗ trong câu chỉ đúng cho ngày đang xem, hôm sau trang lại tự điền. Bộ đã hẹn nhường chỗ cho gợi ý mới, bấm “Về bộ đã chọn” là quay lại.
 const freshPick=()=>setHeroPick(plan?1:0);
 const setOccasion=(value:ClothingOccasion)=>{day.update(book=>noteDay(book,day.day,{o:value}));setHeroPick(!dayBoards.length||dayBoards.some(board=>board.occasion===value)?0:1);patch({occasion:value});};
 const setWeather=(value:ClothingWeather|'')=>{day.update(book=>noteDay(book,day.day,{w:value}));freshPick();patch({weather:value||'Chưa chọn'});};
 const sentence=<ClothingSentence target={day.target} {...{occasion,styles}} weather={ownSky} sky={day.sky} cityId={day.cityId} style={askStyle} onTarget={target=>{setHeroPick(0);day.show(target);}} onOccasion={setOccasion} onWeather={setWeather} onCity={day.chooseCity} onStyle={value=>{freshPick();setAskStyle(value);}}/>;
 const header=(title:string,description:string)=><header className="clothing-heading cl-heading"><h2>{title}</h2><p>{description}</p></header>;
 const ownPieces=(os.personal||[]).filter(p=>p.slot===wardrobeSlot&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id])));
 const referencePieces=(wearerPieces(CLOTHING_PIECES,side) as ClothingPiece[]).slice().sort((a,b)=>Number(!!os.wardrobe[b.id])-Number(!!os.wardrobe[a.id])).filter(p=>p.slot===wardrobeSlot&&p.kind!=='none'&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id])));
 const switcher=(cls:string)=><button type="button" className={cls} disabled={!life.ready||!!life.conflicts.clothing} aria-label="Chuyển hướng trang Mặc gì" title="Chuyển hướng trang" onClick={()=>setPanel('switcher')}><Layers size={21} aria-hidden="true"/></button>;
 const footer=<footer className="clothing-footer clothing-bold-footer"><BentoDock label="Dock Mặc gì" accent={(!detail&&!(view==='mix'&&mixMode==='rows')&&DOCK_TONE[view])||'amber'} disabled={!life.ready||!!life.conflicts.clothing} current={detail?'':['looks','occasion','palette','care','prepare','guides'].includes(view)?'home':view} onPick={id=>navigate(id as ClothingView)} items={[{id:'home',label:'Khám phá',icon:Images},{id:'mix',label:'Phối đồ',icon:Shirt},{id:'capsule',label:'Tủ đồ',icon:Layers},{id:'saved',label:'Đã lưu',icon:Bookmark}]} add={{label:'Thêm món đồ của bạn',onClick:showRoll}}/></footer>;

 return <GarmentPhotos.Provider value={true}><div ref={page} data-clothing-view={view} data-clothing-detail={detail||undefined} className={'clothing-os'+(os.still?' clothing-still':'')+' clothing-bold cl'}>
 {!life.ready?<p className="clothing-empty" role="status">Đang mở Mặc gì…</p>:life.conflicts.clothing?<section className="clothing-card"><h2>Chọn bản Mặc gì muốn tiếp tục</h2><LifeSaveStatus group="clothing"/>{draft&&<TextExport title="mac-gi-chua-luu" text={exportText}/>}</section>:<>
 <WorkspaceAlert/>{draft&&<section className="clothing-save-error" role="alert"><strong>Còn thay đổi chưa lưu</strong><p>Giữ trang mở để không mất bản đang chỉnh.</p><div className="clothing-actions"><button className="clothing-primary" onClick={()=>save(draft)}>Thử lưu lại</button><button className="clothing-secondary" onClick={()=>setPanel('export')}>Xuất bản sao</button><button className="clothing-secondary" onClick={()=>setPanel('reload')}>Tải bản mới</button></div></section>}
 {feedback&&<div className="cl-toast"><p className="clothing-feedback" role="status" aria-live="polite">{feedback}</p></div>}
 {!who?<ClothingWho onPick={next=>pickWearer(next)}/>
  :detail==='look'?<ClothingLookPage key={owner+':'+look.id} look={look} catalog={catalog} wardrobe={os.wardrobe} onlyOwned={os.onlyOwned} pinned={savedLook(look)} worn={chosen(look.selection)} tomorrow={day.target==='tomorrow'} onBack={closeDetail} onPin={()=>saveLook(look)} onWear={()=>wear(look.title,look.selection)} onUse={()=>choosePreset(look.title,look.selection)} onHold={startRewear} onCare={piece=>{setCareScope('laundry');setCarePiece(piece.id);navigate('care');}} onPiece={piece=>{if(os.wardrobe[piece.id]){setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');navigate('capsule');}else setWardrobe(piece.id,'ready');}}/>
  :detail==='roll'?<ClothingRoll key={owner+side} who={side} slot={wardrobeSlot} pieces={rollPieces} wardrobe={os.wardrobe} onSlot={slot=>{setWardrobeSlot(slot);setWardrobeFilter('Tất cả');}} onToggle={rollToggle} onColour={rollColour} onPhoto={()=>showSnap()}/>
  :detail==='snap'?<ClothingSnap key={owner+side+(snap.edit?.id||'')} who={side} group={{top:'ao',bottom:'quan',layer:'khoac',shoes:'giay',bag:'tui'}[wardrobeSlot]} cloud={account.isMember&&life.consent.clothing} left={PERSONAL_LIMIT-(os.personal||[]).length+(snap.edit?1:0)} host={host} edit={snap.edit} fixed={!!snap.edit&&itemInUse(snap.edit.id)} onSave={saveSnap} onDone={leaveSnap} onPlain={()=>{setDetail(snap.from==='roll'?'roll':null);openItem();}}/>
  :detail==='guide'?<ClothingGuidePage guide={guide} who={side} catalog={catalog} onBack={closeDetail} onUse={()=>navigate(guide.target)} onTry={choosePreset}/>
  :detail==='compare'?<ClothingComparePage key={owner} who={side} looks={compared} catalog={catalog} wardrobe={wardrobe} onBack={closeDetail} onUse={look=>choosePreset(look.title,look.selection)}/>
  :detail==='rewear'?<ClothingRewearPage key={owner} who={side} looks={looks} catalog={closet} wardrobe={wardrobe} boards={boards} slot={rewearSlot} selectedId={rewearPiece} tab={rewearTab} onlyOwned={os.onlyOwned} message={rewearMessage} onBack={closeDetail} onSlot={slot=>{setRewearSlot(slot);setRewearPiece('');setRewearTab('looks');setRewearMessage('');}} onPick={id=>{setRewearPiece(id);setRewearMessage('');if(id.startsWith('own-'))setRewearTab('boards');}} onTab={setRewearTab} onUsePiece={startRewear} onUseLook={look=>choosePreset(look.title,look.selection)} onOpenBoard={openBoard} onCare={piece=>{setCareScope('laundry');setCarePiece(piece.id);navigate('care');}}/>
  :view==='home'?<ClothingNow key={owner+side} who={side} pick={featured} plan={plan} target={day.target} total={picks.length} matched={exact.length} others={heroes.filter(outfit=>outfit.key!==featured.key).slice(0,3)} worn={plan?.wornOn===today&&day.target==='today'} saved={savedLook(featured.look)} missing={missingParts} occasion={occasion} catalog={catalog} closet={closet} wardrobe={wardrobe} sentence={sentence} explain={explain} rate={rate}
   tools={<><button type="button" className="clothing-round" aria-label="Tìm outfit và cẩm nang" onClick={()=>{setQuery('');setPanel('search');}}><Search size={21}/></button>{switcher('clothing-round')}</>}
   fix={planFix} tonight={plan&&day.target==='tomorrow'?{items:tonightList({selection:plan.selection,catalog,sky}) as string[],checked:day.book.tonight.day===day.day?day.book.tonight.items:[]}:null} earlier={evening} mixing={os.mixEntered&&!currentSaved?{name:os.name.trim()||'Bản phối của mình',selection:os.selection,count:pieces.length}:null}
   onOccasion={setOccasion} onNext={()=>setHeroPick(value=>value+1)} onPlan={()=>setHeroPick(0)} onOpen={outfit=>showLook(outfit.look)} onSave={()=>saveLook(featured.look)} onWear={wear} onWorn={markWorn} onWeek={()=>{setSavedTab('boards');navigate('saved');}} onSwap={swapPlan} onWash={washPiece} onClose={()=>day.update(book=>({...book,closed:today}))} onSkip={skipDay} onTonight={item=>day.update(book=>({...book,tonight:{day:day.day,items:toggle(book.tonight.day===day.day?book.tonight.items:[],item)}}))}
   onTune={(title,selection)=>choosePreset(title||'Bộ vừa đổi',selection)} onKeep={keepSelection} onMix={()=>navigate('mix')} onRoll={showRoll} onAll={()=>navigate('occasion')} onCorner={openCorner} onWho={()=>pickWearer(otherWearer(side) as ClothingWearer)}/>
 :view==='occasion'?<ClothingAsk key={owner} occasion={occasion} exact={exact} near={near} boards={boards} catalog={catalog} items={currentOccasion.checks} checked={checks[occasion]||[]} target={day.target} sentence={sentence} isWorn={chosen} isSaved={outfit=>savedLook(outfit.look)} onAnyStyle={()=>setAskStyle('Tất cả')} onOpen={outfit=>showLook(outfit.look)} onWear={wear} onTune={choosePreset} onSave={outfit=>saveLook(outfit.look)} onBoard={openBoard} onCheck={item=>tick(occasion,item)} onPrepare={()=>navigate('prepare')} onGuide={id=>{const entry=publishedGuides.find(guide=>guide.id===id);if(entry)showGuide(entry);}}/>
 :view==='mix'?<ClothingStudio key={owner} who={side} mode={mixMode} slot={mixSlot} selection={os.selection} catalog={catalog} closet={closet} wardrobe={os.wardrobe} locked={os.locked} onlyOwned={os.onlyOwned} still={os.still} name={os.name} occasion={os.occasion} day={os.planDay} note={os.note} layout={mixLayout} message={remixMessage} kept={currentSaved&&!savedTwin?.auto} full={!savedTwin&&roomy().length>=CLOTHING_BOARD_LIMIT} onMode={setMixMode} onSlot={setMixSlot} onPick={choosePiece} onLock={slot=>{setRemixMessage('');patch({locked:toggle(os.locked,slot) as ClothingSlot[]});}} onShuffle={shuffle} onRestore={restoreMix} onOwned={value=>{setRemixMessage('');patch({onlyOwned:value});}} onName={value=>patch({name:value,mixEntered:true})} onOccasion={value=>patch({occasion:value})} onDay={value=>patch({planDay:value,mixEntered:true})} onNote={value=>patch({note:value,mixEntered:true})} onLayout={setMixLayout} onKeep={keepBoard} onSaved={()=>{resetSavedFilters();setSavedTab('boards');navigate('saved');}}/>
 :view==='palette'?<ClothingTones key={owner} who={side} palettes={wearerPalettes(side) as ClothingPalette[]} selectedId={paletteId} looks={looks} catalog={closet} wardrobe={wardrobe} onSelect={setPaletteId} onLook={showLook} onUse={piece=>startRewear(piece,setFeedback)} onCloset={piece=>{setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');navigate('capsule');}}/>
 :view==='capsule'?<ClothingRail key={owner+':'+wardrobeFocus} who={side} start={wardrobeFocus} slot={wardrobeSlot} filter={wardrobeFilter} pieces={[...ownPieces,...referencePieces]} catalog={closet} wardrobe={wardrobe} looks={looks} boards={boards} still={os.still} own={(os.personal||[]).length} combos={combos.total} placement={id=>clothingPlacementLabel(os,id)} care={id=>{if(!wardrobeEntry(os,id))return '';const text=wardrobeEntryLabel(os,id);return ['Sẵn sàng theo bạn ghi','Chưa ghi tình trạng','Mẫu tham khảo','Chưa rõ bước chăm','Chưa ghi việc chăm còn lại'].includes(text)?'Nhãn và chăm đồ':text;}} onSlot={setWardrobeSlot} onFilter={setWardrobeFilter} onSearch={()=>{setQuery('');setPanel('search');}} onAdd={showRoll} onUse={piece=>startRewear(piece,setFeedback)} onState={setWardrobe} onWashed={finishWash} onlyWash={onlyWash} onEdit={openItem} onRemove={piece=>{setRemoveItem(piece);setPanel('delete-piece');}} onDetail={openWardrobe} onPair={(piece,other)=>choosePreset('Phối với '+piece.name.toLowerCase(),[piece,other].reduce((next,item)=>swapClothingPiece(next,item.slot,item.id,catalog) as ClothingSelection,os.selection))} onLook={showLook} onBoard={openBoard} onMix={()=>{patch({onlyOwned:true});navigate('mix');}} onLaundry={()=>onOpen('laundry')}>
  <button type="button" className="cl-go" aria-label="Tìm cách mặc lại một món trong Tủ đồ" onClick={showRewear}><Shirt size={20} strokeWidth={2.1}/>Giữ một món, tìm bộ mặc lại<ChevronRight size={19} strokeWidth={2.1}/></button>
  <div className="cl-line"><h2>Nơi cất đồ</h2></div>
  <ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerStorageView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={showLabelGuide} onAddItem={()=>showSnap()} onExitGuardChange={registerStorageGuard}/>
  <details className="cl-fold" open={modelOpen} onToggle={event=>setModelOpen(event.currentTarget.open)}><summary><Boxes size={20} strokeWidth={2.1}/><span>Tủ 3D để tập sắp xếp<small>Mở cửa tủ, treo hay gấp, cất hộp trái mùa</small></span><ChevronDown size={20} strokeWidth={2.1}/></summary>{modelOpen&&<ClothingWardrobeModel onCare={openWardrobe} key={owner} catalog={closet} wardrobe={wardrobe} still={os.still} onAdd={()=>showSnap()} onCloset={()=>page.current?.closest('.mini-app-scroll')?.scrollTo({top:0,behavior:os.still?'auto':'smooth'})} onState={setWardrobe} onGuideTool={(target,seed)=>target==='season'?openStorage({kind:'location',id:'new-closed-box',seed}):target==='putaway'?openStorage({kind:'putaway',id:''}):target==='label'?navigate('care'):navigate(target==='mix'?'mix':'capsule')} onUse={piece=>{choosePiece(piece.slot,piece.id);navigate('mix');}}/>}</details>
 </ClothingRail>
 :view==='saved'?<><ClothingWeek key={owner} today={today} boards={boards} catalog={catalog} wardrobe={os.wardrobe} onOpen={openBoard} onPlan={planBoard} onChoose={chooseDay} onWorn={markWorn} onWash={piece=>{setWardrobe(piece.id,'laundry');}}/>{undoBoard&&<div className="clothing-undo" role="status"><span>Đã bỏ “{undoBoard.name}”.</span><button onClick={()=>{if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Chưa đủ chỗ để khôi phục. Bản vừa bỏ vẫn được giữ ở đây.');return;}if(patch({boards:[undoBoard,...os.boards.filter(b=>b.id!==undoBoard.id)]}))setUndoBoard(null);}}><RotateCcw size={15}/>Hoàn tác</button></div>}<ClothingAlbum tab={savedTab} boards={boards} shown={savedBoards} pins={pins} looks={looks} apart={os.boards.length-boards.length} other={side==='nam'?'đồ nữ':'đồ nam'} onOther={()=>pickWearer(otherWearer(side) as ClothingWearer,'saved')} catalog={catalog} query={savedQuery} occasion={savedOccasion} sort={savedSort} undated={savedDateScope==='undated'} onTab={setSavedTab} onQuery={setSavedQuery} onOccasion={setSavedOccasion} onSort={setSavedSort} onUndated={value=>setSavedDateScope(value?'undated':'all')} onReset={resetSavedFilters} onOpen={openBoard} onPlan={planBoard} onRemove={board=>{setRemoveBoard(board);setPanel('delete');}} onLook={showLook} onUnpin={pin} onMix={()=>navigate('mix')} onLooks={()=>navigate('looks')} onExport={()=>setPanel('export')}/></>
 :view==='looks'?<><ClothingDeck key={owner} looks={looks} catalog={catalog} pins={pins} still={os.still} onPin={pin} onOpen={showLook}/><section className="cl-library"><div className="cl-line"><h2>Cả Lookbook</h2><span>{filtered.length} bộ</span></div>
  <div className="clothing-search-row"><label className="clothing-search"><Search size={18}/><input aria-label="Tìm outfit" placeholder="Denim, đi làm, xanh…" value={libraryQuery} onChange={e=>setLibraryQuery(e.target.value)}/></label>{switcher('clothing-page-switch')}</div>
  <div className="cl-chips" role="group" aria-label="Lọc outfit theo dịp">{['Tất cả',...CLOTHING_OCCASIONS.map(o=>o.id)].map(o=><button type="button" key={o} aria-pressed={filterOccasion===o} onClick={()=>setFilterOccasion(o)}>{o}</button>)}</div>
  <div className="cl-filter-line"><ClothingPick small label="Lọc outfit theo gu" value={style} choices={styleChoices('Mọi gu',looks,catalog)} say={style==='Tất cả'?'Mọi gu':'Gu '+style.toLowerCase()} tone="card" onChange={setStyle}/><button type="button" className="cl-pill" aria-pressed={onlyPinned} onClick={()=>setOnlyPinned(!onlyPinned)}><Bookmark size={17} strokeWidth={2.1} fill={onlyPinned?'currentColor':'none'}/>Đã ghim</button></div>
  <ClothingCompareTray looks={compared} message={compareMessage} onRemove={comparePick} onOpen={showCompare}/>
  {filtered.length?<ClothingLookCards looks={filtered} catalog={catalog} pins={os.pins} compare={compareIds} onOpen={showLook} onPin={pin} onCompare={comparePick}/>:<div className="cl-blank-state"><Search size={26} strokeWidth={1.9}/><p>Chưa có bộ phù hợp. Thử ít từ khóa hơn hoặc đổi bộ lọc.</p><button type="button" className="cl-button is-card" onClick={resetFilters}>Xem tất cả</button></div>}</section></>
 :view==='prepare'?<ClothingReadyPage key={owner} selection={departing?.selection||os.selection} catalog={catalog} wardrobe={os.wardrobe} mixEntered={!!departing||os.mixEntered} name={departing?.name||os.name} occasion={departing?.occasion||os.occasion} day={departing?.day||os.planDay} items={CLOTHING_PREPARE} checked={prepChecks} onMix={()=>departing?openBoard(departing):navigate('mix')} onReplace={replaceDeparturePiece} onCare={careDeparturePiece} onCheck={item=>tick('prepare',item)} onReset={()=>patch({checks:{...checks,prepare:[]}})} onPack={()=>onOpen('pack')} onCalendar={()=>onOpen('calendar')}/>
 :<div className={'clothing-main clothing-view-'+view}>
 {view==='care'&&<>
  {header('Chăm đồ để mặc lâu','Chọn một món trong tủ, kiểm tra nhãn và ghi lại khi đồ sẵn sàng.')}
  <ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerStorageView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} compact state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={showLabelGuide} onAddItem={()=>showSnap()} onExitGuardChange={registerStorageGuard}/>
  <WardrobeCareHub resume={pendingCareResume.current} onResumeHandled={()=>{pendingCareResume.current=null;}} onCaptureView={registerCareView} onNote={onWardrobeNote} key={owner} initial={wardrobeLaunch} onHandled={()=>setWardrobeLaunch(null)} onStorage={openStorage} onLaundry={onWardrobeLaundry} onExitGuardChange={registerWardrobeGuard} disabled={!!draft}/>
  {careFeedback&&<div className="clothing-care-receipt" role="status" aria-live="polite" tabIndex={-1}><span>{careFeedback}</span>{careUndo&&<button type="button" onClick={undoCare}><RotateCcw size={15}/>Hoàn tác trạng thái</button>}</div>}
  <ClothingCareFolds entries={CLOTHING_CARE} selectedId={care} guides={publishedGuides} onGroup={setCare} onGuide={showGuide}/>
  <div className="cl-line"><h2>Làm theo hình</h2></div><ClothingHowtoShelf guides={publishedGuides.filter(g=>g.category==='Chăm đồ')} onOpen={showGuide}/>
  <div className="cl-line"><h2>Đọc thêm một phút</h2></div><ClothingGuideRows guides={publishedGuides.filter(g=>g.category==='Chăm đồ'&&!guideHowto(g))} onOpen={showGuide}/>
  <button type="button" className="cl-go" onClick={()=>onOpen('laundry')}><WashingMachine size={20} strokeWidth={2.1}/>Mở Giặt đồ<ArrowUpRight size={19} strokeWidth={2.1}/></button>
 </>}
 {view==='guides'&&<>
  {header('Cẩm nang một phút','Làm theo hình hoặc đọc nhanh một mẹo.')}
  <div className="clothing-search-row"><label className="clothing-search"><Search size={18}/><input aria-label="Tìm cẩm nang Mặc gì" placeholder="Đồ len, dress code, mặc lại…" value={guideQuery} onChange={e=>setGuideQuery(e.target.value)}/></label>{switcher('clothing-page-switch')}</div>
  <div className="cl-chips" role="group" aria-label="Lọc cẩm nang">{['Tất cả',...new Set(publishedGuides.map(g=>g.category))].map(c=><button type="button" key={c} aria-pressed={guideCategory===c} onClick={()=>setGuideCategory(c)}>{c}</button>)}</div>
  <div className="cl-line"><h2>{guideQuery.trim()?'Kết quả':guideCategory==='Tất cả'?'Làm theo hình':guideCategory}</h2><span>{guideBrowsing?picturedGuides.length:filteredGuides.length} bài</span></div>
  {picturedGuides.length>0&&<ClothingHowtoShelf guides={picturedGuides} onOpen={showGuide} grid={!guideBrowsing}/>}
  {guideBrowsing&&<div className="cl-line"><h2>Đọc nhanh một phút</h2><span>{plainGuides.length} bài</span></div>}
  {plainGuides.length?<ClothingGuideRows guides={plainGuides} onOpen={showGuide}/>:!filteredGuides.length&&<div className="cl-blank-state"><Search size={26} strokeWidth={1.9}/><p>Chưa tìm thấy. Thử từ khóa khác hoặc xem tất cả.</p><button type="button" className="cl-button is-card" onClick={()=>{setGuideQuery('');setGuideCategory('Tất cả');}}>Xem tất cả</button></div>}
  <details className="clothing-sources"><summary>Nguồn tham khảo phong cách</summary><p>Các hướng dẫn có nguồn giữ ngày đọc 03/10/2026; không phải bảng xếp hạng xu hướng theo thời gian thực.</p>{Object.values(CLOTHING_SOURCES).map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}<ArrowUpRight size={15}/></a>)}</details>
 </>}
 </div>}
 {who&&detail!=='snap'&&<div className="clothing-save-status cl-pad"><LifeSaveStatus group="clothing"/></div>}
 </>}
 {host&&who&&createPortal(detail==='roll'?<ClothingRollBar who={side} count={rollCount} combos={capsuleCombinations([...readyIds,...Object.keys(wardrobe).filter(id=>wardrobe[id]==='laundry')],closet)} onDone={rollDone}/>:detail==='snap'?null:footer,host)}
 {panel&&<LifeDialog title={panel==='search'?'Tìm trong Mặc gì':panel==='control'?'Trung tâm điều khiển':panel==='switcher'?'Chuyển hướng trang':panel==='replace'?'Thử một bộ khác?':panel==='exit'?'Còn bản chưa lưu':panel==='delete'?'Bỏ bản phối này?':panel==='item'?(editingItem?'Sửa món đồ':'Thêm món của bạn'):panel==='schedule'?'Ngày dự định mặc':panel==='similar'?'Bạn có món nào giống thế này?':panel==='pick-day'?'Chọn bộ cho '+(dayPick===today?'hôm nay':dayPick.split('-').reverse().slice(0,2).join('/')):panel==='delete-piece'?'Bỏ món đồ này?':panel==='reload'?'Tải lại bản trên thiết bị?':'Bản của mình · xem và xuất'} initialFocus={panel==='search'||panel==='schedule'?'field':'first-control'} onClose={()=>{setPanel(null);if(panel==='exit')pending.current=null;}}><div className="clothing-sheet">
 {panel==='search'&&<ClothingFind query={query} onQuery={setQuery} pieces={findable} wardrobe={os.wardrobe} looks={looks} guides={publishedGuides} apps={CLOTHING_APPS} catalog={catalog} onPiece={piece=>{setWardrobeFocus(piece.id);setWardrobeSlot(piece.slot);setWardrobeFilter('Tất cả');navigate('capsule');}} onLook={showLook} onGuide={showGuide} onApp={id=>navigate(id)}/>}
 {panel==='control'&&<>
  <div className="clothing-control-grid"><button onClick={onAppearance}>{isDark?<Moon size={25}/>:<Sun size={25}/>}<strong>{isDark?'Giao diện tối':'Giao diện sáng'}</strong><span>Đổi cùng toàn ứng dụng</span></button><button aria-pressed={os.still} onClick={()=>patch({still:!os.still})}><Layers size={25}/><strong>{os.still?'Giảm chuyển động':'Chuyển động nhẹ'}</strong><span>Thay đổi cho Mặc gì</span></button><button onClick={()=>setPanel('export')}><Bookmark size={25}/><strong>Xuất lựa chọn</strong><span>Bản phối, tủ đồ và mục ghim</span></button><button onClick={()=>navigate('saved')}><Heart size={25}/><strong>{pins.length+boards.length} mục đã lưu</strong><span>Xem hoặc chọn ngày mặc</span></button></div><LifeSaveStatus group="clothing"/>
 </>}
 {panel==='switcher'&&who&&<ClothingWhoSwitch who={who} onPick={next=>pickWearer(next)}/>}
 {panel==='switcher'&&<ClothingSwitch view={view} meta={{home:'Bộ của hôm nay',occasion:'Gợi ý theo buổi',looks:looks.length+' bộ mẫu',palette:'Ghép theo màu',mix:'Tự ghép một bộ',capsule:rollCount?rollCount+' món':'Chưa có món nào',care:'Nhãn, giặt, ủi',prepare:'Trước khi ra cửa',guides:publishedGuides.length+' bài ngắn',saved:pins.length+boards.length?pins.length+boards.length+' bộ':'Lịch mặc bảy ngày'}} onOpen={navigate}/>}
 {panel==='switcher'&&<div className="cl-switches is-sheet"><label className="cl-switch"><span>Giảm chuyển động<small>Chỉ áp dụng trong Mặc gì</small></span><input type="checkbox" role="switch" checked={os.still} onChange={event=>patch({still:event.target.checked})}/></label></div>}
 {panel==='similar'&&similar&&<ClothingSimilar pieces={similar.pieces} picked={similar.picked} today={day.target==='today'} onToggle={id=>setSimilar({...similar,picked:toggle(similar.picked,id)})} onKeep={()=>commitWear(similar.title,similar.selection,similar.picked,similar.pieces.filter(piece=>!similar.picked.includes(piece.id)).map(piece=>piece.id))} onSkip={()=>commitWear(similar.title,similar.selection,[],similar.pieces.map(piece=>piece.id))}/>}
 {panel==='schedule'&&scheduleBoard&&<div className="clothing-plan-form"><h3>{scheduleBoard.name}</h3><label>Ngày bạn muốn mặc<input autoFocus type="date" value={scheduleBoard.day} onChange={e=>{setScheduleBoard({...scheduleBoard,day:e.target.value});setScheduleError('');}}/></label><p className="clothing-caption">Chỉ ghi kế hoạch trong Mặc gì, không tự tạo sự kiện hay thông báo.</p>{scheduleError&&<p className="clothing-plan-error" role="alert">{scheduleError}</p>}<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Để sau</button><button className="clothing-primary" onClick={saveBoardDay}>Lưu ngày mặc<Check size={17}/></button><button className="clothing-secondary" onClick={()=>{setScheduleBoard({...scheduleBoard,day:''});setScheduleError('');}}>Không đặt ngày</button></div></div>}
 {panel==='pick-day'&&<ClothingDayPicker boards={boards} own={ownFor(dayPick)} when={occasionOn(dayPick)} looks={looks} catalog={catalog} onBoard={giveDay} onOwn={item=>{if(keepSelection(item.title,item.selection,dayPick,occasionOn(dayPick)))setPanel(null);}} onLook={item=>{if(keepSelection(item.title,item.selection,dayPick))setPanel(null);}} onMix={()=>{patch({planDay:dayPick,mixEntered:true});navigate('mix');}}/>}
 {panel==='item'&&<ClothingItemEditor who={side} key={owner+'-'+(editingItem?.id||'new')} initial={editingItem||undefined} state={editingItem?os.wardrobe[editingItem.id]||'ready':'ready'} fixedCategory={!!editingItem&&itemInUse(editingItem.id)} synchronizing={life.consent.clothing} onAdd={addOwn} onSnap={()=>showSnap(editingItem)}/>}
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

'use client';
import {useWebEditorial} from './use-web-editorial';
import {useCmsChannel} from './use-cms-channel';
import {cmsGuideCollection,cmsListed,cmsProject,cmsGuideRecord,newClothingGuide} from '../lib/cms-guide-presentation';
import {orderWebEditorialItems,presentGuide} from '../lib/editorial-presentation';

import type {ClothingReturnView,CaptureClothingView,WardrobeCareView,WardrobeStorageView} from '../lib/wardrobe-navigation';
import {WardrobeCareHub} from './wardrobe-care';
import {prepareClothingWrite,wardrobeChange,wardrobeEntryLabel,wardrobeEntry,wardrobeOwned} from '../lib/wardrobe-domain.mjs';
import type {WardrobeLaunch,WardrobeTarget} from '../lib/wardrobe-types';
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {ClothingFind,ClothingSwitch,type ClothingSeek} from './clothing-find';
import {Archive,ArrowUpRight,Images,Luggage,Shirt,ShoppingBag,Bookmark,Search,Layers,Sun,Moon,Tags,WashingMachine,Heart,Check,ChevronDown,ChevronRight,RotateCcw,Boxes,PackageOpen,Palette,Ruler,Camera,LifeBuoy} from 'lucide-react';
import { BentoDock, type DockAccent } from './bento-dock';
import {CLOTHING_APPS,CLOTHING_SLOTS,CLOTHING_PIECES,CLOTHING_LOOKS,CLOTHING_OCCASIONS,CLOTHING_GUIDES,CLOTHING_CARE,CLOTHING_PREPARE,CLOTHING_SOURCES,type ClothingPalette,type ClothingWearer,type ClothingView,type ClothingSlot,type ClothingSelection,type ClothingLook,type ClothingGuide,type ClothingOccasion,type ClothingPiece} from '../content/clothing-catalog';
import type {ClothingExtra} from '../content/clothing-extras';
import type {ClothingTrend} from '../content/clothing-trends';
import {clothingView,foldClothing,effectiveClothing,clothingReady,capsuleCombinations,clothingExport} from '../lib/clothing-os.mjs';
import {CLOTHING_BOARD_LIMIT,PERSONAL_LIMIT} from '../lib/clothing-records.mjs';
import {CLOTHING_RESCUE} from '../content/clothing-rescue';
import type {ClothingBoard,ClothingLayout,ClothingOutfit,ClothingReason,ClothingState,ClothingWeather} from '../lib/clothing-types';
import {isAoDai} from '../lib/clothing-kinds.mjs';
import {CLOTHING_WEAR,swapClothingPiece,tidyClothingBoards,wearClothingToday,wornCatalog} from '../lib/clothing-fit.mjs';
import {clothingHistory,feltSky,garmentShort,mixClothing,outfitFit,outfitKey,outfitName,outfitReasons,suggestOutfits,swapForReady} from '../lib/clothing-match.mjs';
import {dayAfter,dayNames,garmentCall,noteDay,recordWear,tonightList,usualOccasion,wornCount} from '../lib/clothing-day.mjs';
import {boardWhen,calendarCall,clothingEvent,type ClothingEvent} from '../lib/clothing-events.mjs';
import {forgottenPieces,guessWeek,planWeek,reachOf,weekSpent,weekWash,weekdayOf} from '../lib/clothing-plan.mjs';
import {tripPacking,type ClothingTrip} from '../lib/clothing-trip';
import {createRecordId} from '../lib/record-id.mjs';
import {clothingOccasionMinute} from '../lib/clothing-day-station.mjs';
import {remindersOnDay} from '../lib/workspace-view.mjs';
import {tetClimate,tetDay} from '../lib/clothing-tet.mjs';
import {useClothingDay,type ClothingHabits,type ClothingHue,type ClothingSky,type ClothingSortNote} from './use-clothing-day';
import {chooseWearer,clothingWearer,otherWearer,wearerBoards,wearerCatalog,wearerLooks,wearerPalettes,wearerPieces} from '../lib/clothing-wearer.mjs';
import {useLife,LifeSaveStatus} from './life-workspace';
import {useAccount} from './account-provider';
import {LifeDialog} from './life-dialog';
import {TextExport,WorkspaceAlert} from './everyday-shared';
import {GarmentPhotos,OutfitCanvas} from './clothing-art';
import {ClothingItemEditor} from './clothing-item-editor';
import {undoClothingRemix,setClothingBoardDay} from '../lib/clothing-remix.mjs';
import {busiestBasket,careBasket,careBaskets,careTasks,careWord,changeCare,undoCare} from '../lib/clothing-baskets.mjs';
import {CareWordContext} from './clothing-care-word';
import {TrailPage,holdScroll,type BackSteps} from './clothing-trail';
import {TRAIL_ALIVE,TRAIL_TABS,amendTrail,backTrail,dockTrail,openTrail,type TrailStep} from '../lib/clothing-trail';
import {ClothingCareDesk,type CareBasketId} from './clothing-baskets';
import type {ClothingGarmentState} from './clothing-sections';
import {ClothingCompareTray,type ClothingAlbumSort} from './clothing-discovery';
import {toggleClothingCompare,filterClothingBoards,holdClothingPiece} from '../lib/clothing-discovery.mjs';
import {ClothingWardrobeModel} from './clothing-wardrobe-model';
import {ClothingStorageWorkspace,type ClothingStorageGuard} from './clothing-storage';
import {clothingPlacementLabel,clothingStorage,reconcileClothingStorage,storagePath} from '../lib/clothing-storage.mjs';
import {ClothingNow,type ClothingCorner} from './clothing-now';
import {ClothingAsk,ClothingTones} from './clothing-ask';
import {ClothingFront} from './clothing-front';
import {ClothingPick,SkyMark,styleChoices,whenChoices,type ClothingChoice} from './clothing-pick';
import {ClothingWeekHabits,restChoice,uniformChoice} from './clothing-habits';
import {ClothingWho,ClothingWhoSwitch} from './clothing-who';
import {ClothingStudio,emptyClothingLayout,type ClothingMixExtras,type ClothingStudioMode} from './clothing-studio';
import {ClothingExtraRail} from './clothing-extras';
import {clothingExtra,dailyExtra,extrasAdvice,readExtras,sameExtras,suggestExtras,toggleExtra} from '../lib/clothing-extras.mjs';
import {ClothingTrendPage,ClothingTrends} from './clothing-trend';
import {clothingTrend,styleWord,trendOccasion,trendOfStyle} from '../lib/clothing-trends.mjs';
import {ClothingRail} from './clothing-rail';
import {ClothingRoll,ClothingRollBar,ClothingSimilar} from './clothing-roll';
import {ClothingSnap} from './clothing-snap';
import {useKeepGarmentImage} from './garment-images';
import {getGarmentPhoto,putGarmentPhoto} from '../lib/garment-photos';
import {recolour,rollOrder} from '../lib/clothing-roll.mjs';
import {ClothingHowtoShelf,guideHowto} from './clothing-howto';
import {CLOTHING_FORMULAS,REPLACED_GUIDES,clothingFormula} from '../content/clothing-formulas';
import {CLOTHING_POSES,LEVEL_WORDS,clothingPose} from '../content/clothing-poses';
import {CLOTHING_HAIR,clothingHair} from '../content/clothing-hair';
import {posesFor,togglePose} from '../lib/clothing-poses.mjs';
import {hairFor,looksForHair,toggleHair} from '../lib/clothing-hair.mjs';
import {drawCards,rememberDraw,type Drawn} from '../lib/clothing-draw.mjs';
import {formulaOutfits,formulasOf} from '../lib/clothing-formulas.mjs';
import {ClothingFormulaPage,ClothingFormulaShelf,type FormulaOutfit} from './clothing-formula';
import {ClothingCopyPage,type CopyShot} from './clothing-copy';
import {ClothingHuePage,HueSwatch} from './clothing-hue';
import {hueOf,hueSay} from '../lib/clothing-hue.mjs';
import {ClothingSizePage,type ClothingSizeType} from './clothing-size';
import {ClothingCareFolds,ClothingComparePage,ClothingGuidePage,ClothingGuideRows,ClothingLookPage,ClothingReadyPage,ClothingRewearPage} from './clothing-detail';
import {OutfitFit} from './clothing-fit';
import {ClothingFriendsPage} from './clothing-friends';
import {PoseRail} from './clothing-pose-rail';
import {ClothingPosePage,ClothingShotPage} from './clothing-poses';
import {HairRail} from './clothing-hair-rail';
import {ClothingBarberPage,ClothingHairPage,ClothingHairShelf} from './clothing-hair';
import {ClothingLookCardPage,ClothingPromptPage} from './clothing-share';
import {ClothingDrawPage} from './clothing-draw';
import {ClothingTripPage,FIRST_TRIP,type TripDraft,type TripGiven} from './clothing-trip';
import {ClothingTryPage,firstTrial,type ClothingTrial} from './clothing-try';
import {ClothingTetCard,ClothingTetPage} from './clothing-tet';
import {useClothingTet} from './use-clothing-tet';
import {ClothingGroupPage} from './clothing-group';
import {ClothingRescuePage} from './clothing-rescue';
import {ClothingSortPage,type SortOffer,type SortUndo} from './clothing-sort';
import type {FriendOutfit} from '../lib/clothing-card';
import type {ClothingPlaceId} from './clothing-find';
import {ClothingAlbum,ClothingDayPicker,ClothingDeck,ClothingLookCards,ClothingWeek,type ClothingDayOutlook} from './clothing-week';
import {clothingIssue} from '../content/clothing-issues';
import {issueOutfit,issueWeek} from '../lib/clothing-issue.mjs';
import {monthDays,monthStory,monthTurn,noteWorn,wornMonths} from '../lib/clothing-month.mjs';
import {ClothingMonthCard,ClothingMonthPage} from './clothing-month';
import {ClothingIssueReader,ClothingIssueStand,issueDates,type IssueOutfit} from './clothing-issue';

export type ClothingExitGuard=(leave:()=>void)=>void;
export type ClothingLive={title:string;detail:string}|null;
type Props={resume?:ClothingReturnView;onCaptureView?:(capture:CaptureClothingView|null)=>void;initialWardrobe?:WardrobeLaunch|null;onWardrobeHandled?:()=>void;onWardrobeLaundry?:(target:WardrobeLaunch)=>void;onWardrobeRelated?:(app:'homecare'|'moving',id:string)=>void;onWardrobeNote?:(note:{title:string;body:string;source:string})=>void;view:ClothingView;onViewChange:(view:ClothingView)=>void;isDark:boolean;onAppearance:()=>void;onOpen:(app:'laundry'|'pack'|'calendar'|'money')=>void;onExitGuardChange:(guard:ClothingExitGuard|null)=>void;onLiveChange:(live:ClothingLive)=>void;/** Đăng ký với nút trở về trên thanh tiêu đề. `deep` là còn trang bên dưới, chưa phải lúc rời Mặc gì. */onBackChange?:(back:(()=>void)|null,deep?:boolean)=>void;/** Tăng lên mỗi lần nơi khác trong app mở Mặc gì, kể cả khi đang đứng sẵn ở đây. */asked?:number};
type Detail='look'|'guide'|'compare'|'rewear'|'roll'|'snap'|'week'|'buy'|'pack'|'friends'|'tet'|'sort'|'group'|'rescue'|'formula'|'copy'|'hue'|'size'|'issue'|'month'|'trend'|'store'|'pose'|'shot'|'hairs'|'hair'|'barber'|'card'|'prompt'|'draw';
type Run={ids:string[];at:number};
/** Một trang trong đường đi và những gì trang đó đang bày. Mở cùng một loại trang hai lần là hai bản riêng, nên trở về thì đúng bộ, đúng gu, đúng dáng, đúng nhóm đồ. */
type Place=TrailStep&{view:ClothingView;detail:Detail|null;look:ClothingLook;selectedGuide:ClothingGuide;trendId:string;poseRun:Run;hairRun:Run;hairFilter:string;/** Bộ đang làm thẻ hay câu lệnh. */craft:{look:ClothingLook;extras:string[]}|null;drawn:{cards:Drawn;turn:number}|null;friends:{first:FriendOutfit;second:FriendOutfit|null;when:string}|null;formulaId:string;issueOpen:{id:string;page:number};monthPick:string;sizeStart:ClothingSizeType;groupStart:string;rescueStart:string;/** Trang chụp: sửa món nào, hay chụp thử món định mua. */snap:{edit:ClothingPiece|null;trial:boolean};wardrobeSlot:ClothingSlot;wardrobeFilter:string;wardrobeFocus:string;extrasOpen:boolean;extraFocus:string;guideCategory:string;mixOpen:boolean;rewearSlot:ClothingSlot;rewearPiece:string;rewearTab:'looks'|'boards';rewearMessage:string;/** Ô tìm đang mở trên trang này tìm gì, xem tới đâu. */seek:ClothingSeek|null};
const NO_RUN:Run={ids:[],at:0},NO_SEEK:ClothingSeek={q:'',kind:'all',limit:0,top:0};
/** Trang mở mới từ một mục: chưa chọn gì riêng. */
const PLAIN={detail:null,wardrobeFocus:'',extrasOpen:false,extraFocus:'',guideCategory:'Tất cả',mixOpen:false} satisfies Partial<Place>;
const PLACE:Place={n:0,view:'home',top:0,panel:null,seek:null,...PLAIN,look:CLOTHING_LOOKS[0],selectedGuide:CLOTHING_GUIDES[0],trendId:'',poseRun:NO_RUN,hairRun:NO_RUN,hairFilter:'',craft:null,drawn:null,friends:null,formulaId:'',issueOpen:{id:'',page:0},monthPick:'',sizeStart:'ao',groupStart:'',rescueStart:'',snap:{edit:null,trial:false},wardrobeSlot:'top',wardrobeFilter:'Tất cả',rewearSlot:'top',rewearPiece:'',rewearTab:'looks',rewearMessage:''};
/** Chỗ đứng của một nút trong trang. Đo theo bố cục chứ không theo hình đang vẽ, vì lúc bấm nút lún xuống vài điểm. */
const depthOf=(node:HTMLElement)=>{let y=0;for(let item:HTMLElement|null=node;item;item=item.offsetParent as HTMLElement|null)y+=item.offsetTop||0;return y;};
/** Chỗ đang đứng của một trang lúc rời đi: những hàng đang kéo và nút vừa bấm, để lúc trở về mọi thứ nằm yên như cũ. */
type Spot={moved:[HTMLElement,number,number][];button:HTMLElement|null;y:number;/** Nút được chạm, không phải bấm bằng bàn phím. */touched:boolean};
type Panel='search'|'control'|'switcher'|'replace'|'export'|'exit'|'delete'|'reload'|'item'|'delete-piece'|'schedule'|'pick-day'|'similar'|null;
const toggle=(items:string[],id:string)=>items.includes(id)?items.filter(x=>x!==id):[...items,id];
const sameSelection=(a:ClothingSelection,b:ClothingSelection)=>CLOTHING_SLOTS.every(s=>a[s.id]===b[s.id]);
const NO_REMINDERS:{title:string;time?:string}[]=[],FIRST_PALETTE='blues',NO_WEARS:SuggestInput['wears']=[],NO_CHECKS:ClothingState['checks']={};
const DOCK_TONE:Partial<Record<ClothingView,DockAccent>>={mix:'lime',capsule:'mint',palette:'ice',looks:'pink'};
const NO_EXTRAS:ClothingMixExtras={list:[],at:{}},sameSpots=(a:ClothingMixExtras['at']={},b:ClothingMixExtras['at']={})=>JSON.stringify(Object.entries(a).sort())===JSON.stringify(Object.entries(b).sort());
const sameLayout=(a:ClothingLayout|undefined,b:ClothingLayout)=>JSON.stringify(a||emptyClothingLayout())===JSON.stringify(b);

const LEAD=Object.keys(CLOTHING_WEAR);
/** Bài nào đọc xong thì thử món định mua, bài nào thì xếp vali. */
const TRY_GUIDES=['buy','do-cu','vai-mat'],TRIP_GUIDES=['trip-light','gap-ao'];
/** Thứ tự các kệ trong Cẩm nang: việc hay cần nhất đứng trước. */
const GUIDE_ORDER=['Chăm đồ','Mua đồ','Theo dịp','Phối đồ','Tủ đồ'];
/** Bài làm theo hình đi cùng từng giỏ của trang Chăm đồ, và các bài về cất đồ. */
const BASKET_GUIDES:Record<CareBasketId,string[]>={wash:['vet-ban','nhan-giat','giay-trang','giat-len','mui-giay','mua-nom'],iron:['la-so-mi','nhan-giat','treo-gap'],mend:['cuc-ao','len-gau','xu-long']},STORE_GUIDES=['treo-gap','cat-do-am','mua-nom','gap-ao'];
/** Bộ không có trong Lookbook vẫn mở xem kỹ được: dựng một trang giới thiệu từ chính các món của bộ đó. */
function outfitLook(selection:ClothingSelection,title:string,id:string,reasons:ClothingReason[],{looks,catalog,occasion,event,who,extras}:{looks:ClothingLook[];catalog:ClothingPiece[];occasion:ClothingOccasion;event?:ClothingEvent|null;who:ClothingWearer;/** Phụ kiện của bộ đã lưu; có ghi thì dùng đúng những món đó. */extras?:string[]}):ClothingLook{
 const known=!event&&looks.find(look=>sameSelection(look.selection,selection));if(known)return extras?{...known,extras}:known;
 const names=(effectiveClothing(selection,catalog) as ClothingPiece[]).map((piece,index)=>index?piece.name.toLowerCase():piece.name);
 return {id,title,style:'Bộ ghép',note:names.slice(0,3).join(' · '),image:'',alt:'Bộ gồm '+names.join(', ').toLowerCase(),occasions:[occasion],selection,...(extras?{extras}:{}),tips:[...reasons.map(reason=>reason.text+'.'),'Thử ngồi, đứng và bước đi trước khi ra cửa.'],who,...(event?{go:event.go}:{})};
}
type SuggestInput={catalog:ClothingPiece[];closet:ClothingPiece[];looks:ClothingLook[];wardrobe:Record<string,'ready'|'laundry'>;occasion:ClothingOccasion;sky:{t:number|null;rain?:boolean;ac?:boolean};style:string;pins:string[];boards:ClothingBoard[];wears:{pieceId:string;day:string}[];day:string;who:ClothingWearer;event:ClothingEvent|null;ride:boolean;/** Bảng màu người dùng tự chọn. */hue:ClothingHue|null};
/** Lịch gợi ra buổi nào cho một ngày: lời nhắc trong app trước, rồi tới việc hay làm của ngày Tết. */
type DayCall={event:string;occasion:ClothingOccasion;title:string;time:string;word:string;own:boolean};
/** Một ngày trong tuần định mặc cho việc gì. */
type DayWhen={occasion:ClothingOccasion;event:ClothingEvent|null;call:DayCall|null;rest:boolean;uniform:boolean};
const COUNT=['','một','hai','ba','bốn','năm','sáu','bảy'];
/** Bộ từ tủ thật đứng trước; tủ chưa đủ để có bốn bộ hợp thì nối thêm bộ mẫu, ghi rõ là mẫu. */
function suggestFor({catalog,closet,looks,wardrobe,occasion,sky,style,pins,boards,wears,day,who,event,ride,hue}:SuggestInput):ClothingOutfit[]{
 const base={catalog:closet,wardrobe,occasion,sky,style,looks,pins,boards,wears,day,event,who,ride,hue},own=suggestOutfits(base),sample=own.filter(item=>item.exact).length>=4?[]:suggestOutfits({...base,sample:true,lead:LEAD}),seen=new Set<string>(),fits=(exact:boolean)=>[...own,...sample].filter(item=>item.exact===exact);
 return [...fits(true),...fits(false)].filter(item=>{const key=outfitKey(item.selection);if(seen.has(key))return false;seen.add(key);return true;}).slice(0,10).map(item=>{
  const selection=item.selection as ClothingSelection,used=effectiveClothing(selection,catalog) as ClothingPiece[],reasons=item.reasons as ClothingReason[];
  return {key:item.id,title:item.title,selection,look:outfitLook(selection,item.title,item.id,reasons,{looks,catalog,occasion,event,who}),mine:item.mine,exact:item.exact,reasons,available:used.filter(piece=>wardrobe[piece.id]==='ready').length,total:used.length,laundry:used.filter(piece=>wardrobe[piece.id]==='laundry').map(piece=>piece.id)};
 });
}

export function ClothingWorkspace({resume,onCaptureView,initialWardrobe,onWardrobeHandled,onWardrobeLaundry,onWardrobeRelated,onWardrobeNote,view:rawView,onViewChange,isDark,onAppearance,onOpen,onExitGuardChange,onLiveChange,onBackChange,asked=0}:Props){
 const life=useLife(),account=useAccount(),owner=account.isMember?account.session.account!.id:'guest';
 const restored=useRef(resume?.owner===owner?resume:undefined).current;
 const wanted=clothingView(rawView,CLOTHING_APPS) as ClothingView,page=useRef<HTMLDivElement>(null),pending=useRef<(()=>void)|null>(null),activeOwner=useRef(owner);
 // Đường đi: trang cuối là trang đang xem, những trang trước nằm nguyên bên dưới. Nút trở về trên thanh tiêu đề chỉ việc gỡ trang cuối.
 const [trail,setTrail]=useState<Place[]>(()=>restored?.trail?.length?restored.trail as Place[]:[{...PLACE,view:wanted,detail:restored?.storage&&(wanted!=='care'||!!restored.storage.target&&restored.storage.target.kind!=='putaway')?'store':null,panel:restored?.panel||null,wardrobeSlot:restored?.slot||'top',wardrobeFilter:restored?.filter||'Tất cả'}]),now=useRef(trail),serial=useRef(Math.max(...trail.map(page=>page.n))),spots=useRef(new Map<number,Spot>()),steps=useRef<BackSteps>(new Map()),tap=useRef<HTMLElement|null>(null),touched=useRef(false),sheet=useRef<HTMLDivElement>(null),seek=useRef<ClothingSeek>(NO_SEEK),untouched=useRef(!restored);
 const here=trail[trail.length-1],{view,detail,look,selectedGuide,trendId,poseRun,hairRun,hairFilter,craft,drawn,friends,formulaId,issueOpen,monthPick,sizeStart,groupStart,rescueStart,snap,wardrobeSlot,wardrobeFilter,wardrobeFocus,extrasOpen,extraFocus,guideCategory,mixOpen,rewearSlot,rewearPiece,rewearTab,rewearMessage}=here;
 activeOwner.current=owner;
 const wardrobeGuard=useRef<ClothingStorageGuard|null>(null),registerWardrobeGuard=useCallback((guard:ClothingStorageGuard|null)=>{wardrobeGuard.current=guard;},[]);
 const [wardrobeLaunch,setWardrobeLaunch]=useState<WardrobeLaunch|null>(null),[storageLaunch,setStorageLaunch]=useState<WardrobeLaunch|null>(null),[draftBase,setDraftBase]=useState<ClothingState|null>(null);
 // Chỗ cất nằm ở hai nơi: một ô trong Chăm đồ và cả trang Nơi cất đồ. Hai nơi có thể cùng mở nên mỗi nơi giữ cách hỏi riêng.
 const storageGuard=useRef<ClothingStorageGuard|null>(null),registerStorageGuard=useCallback((guard:ClothingStorageGuard|null)=>{storageGuard.current=guard;},[]),putawayGuard=useRef<ClothingStorageGuard|null>(null),registerPutawayGuard=useCallback((guard:ClothingStorageGuard|null)=>{putawayGuard.current=guard;},[]);
 const [host,setHost]=useState<Element|null>(null),[panel,setPanel]=useState<Panel>(here.panel),[draft,setDraft]=useState<ClothingState|null>(null),[feedback,setFeedback]=useState('');
 const [query,setQuery]=useState(restored?.query||''),[libraryQuery,setLibraryQuery]=useState(''),[style,setStyle]=useState('Tất cả'),[askStyle,setAskStyle]=useState('Tất cả'),[filterOccasion,setFilterOccasion]=useState('Tất cả'),[onlyPinned,setOnlyPinned]=useState(false);
 const [guideQuery,setGuideQuery]=useState('');
 const [replacement,setReplacement]=useState<{title:string;selection:ClothingSelection;board?:ClothingBoard;extras?:string[]}|null>(null),[removeBoard,setRemoveBoard]=useState<ClothingBoard|null>(null),[undoBoard,setUndoBoard]=useState<ClothingBoard|null>(null);
 const [care,setCare]=useState(''),[savedTab,setSavedTab]=useState<'boards'|'pins'>('boards');
 const [heroPick,setHeroPick]=useState(0),[mixMode,setMixMode]=useState<ClothingStudioMode>('figure'),[mixTuck,setMixTuck]=useState<{pair:string;value:boolean}|null>(null),[mixLayout,setMixLayout]=useState<ClothingLayout>(emptyClothingLayout),[mixSlot,setMixSlot]=useState<ClothingSlot>('top'),[editingItem,setEditingItem]=useState<ClothingPiece|null>(null),[removeItem,setRemoveItem]=useState<ClothingPiece|null>(null);
 const [mixExtras,setMixExtras]=useState<ClothingMixExtras>(NO_EXTRAS);
 const [dayPick,setDayPick]=useState(''),[modelOpen,setModelOpen]=useState(false),[scheduleBoard,setScheduleBoard]=useState<{id:string;name:string;originalDay:string;day:string}|null>(null),[scheduleError,setScheduleError]=useState(''),[remixMessage,setRemixMessage]=useState('');
 const [paletteId,setPaletteId]=useState(FIRST_PALETTE),[weekUndo,setWeekUndo]=useState<{before:ClothingBoard[];after:string;text:string}|null>(null);
 const keepImage=useKeepGarmentImage();
 // Những việc nghĩ hộ: món định mua và chuyến sắp đi.
 const [trial,setTrial]=useState<ClothingTrial|null>(null),[trialKept,setTrialKept]=useState<''|'later'|'soon'>(''),trialPhoto=useRef<Blob|null>(null),[tripDraft,setTripDraft]=useState<TripDraft>(FIRST_TRIP);
 // Phụ kiện đang chọn trên trang của từng bộ, để đi thật xa rồi trở về vẫn còn nguyên. Mở bộ đó lại từ đầu thì về như cũ.
 const dressed=useRef(new Map<string,string[]>()),drawnBefore=useRef<string[]>([]);
 const [similar,setSimilar]=useState<{title:string;selection:ClothingSelection;pieces:ClothingPiece[];picked:string[];extras?:string[]}|null>(null);
 const [basketAt,setBasketAt]=useState<CareBasketId|''>(''),[careMore,setCareMore]=useState(false),[carePiece,setCarePiece]=useState(''),[careFeedback,setCareFeedback]=useState('');
 const [careUndo,setCareUndo]=useState<{owner:string;before:ReturnType<typeof changeCare>['before'];after:ReturnType<typeof changeCare>['after']}|null>(null);
 const [compareIds,setCompareIds]=useState<string[]>([]),[compareMessage,setCompareMessage]=useState('');
 const [savedQuery,setSavedQuery]=useState(''),[savedOccasion,setSavedOccasion]=useState('Tất cả'),[savedSort,setSavedSort]=useState<ClothingAlbumSort>('saved-order');
 const [savedDateScope,setSavedDateScope]=useState<'all'|'undated'>('all');
 const os=draft||life.values.clothing,who=clothingWearer(os) as ClothingWearer|null,side=who||'nam',catalog=wearerCatalog(side,os.personal||[]) as ClothingPiece[];
 // Mọi thứ bày ra đều lọc theo bên đang xem; os.boards, os.pins và os.wardrobe vẫn giữ đủ khi ghi.
 const looks=wearerLooks(side) as ClothingLook[],styles=styleChoices('Nào cũng được',looks,catalog),closet=wearerPieces(catalog,side,Object.values(os.selection)) as ClothingPiece[],boards=wearerBoards(os.boards,side,catalog) as ClothingBoard[],pins=os.pins.filter(id=>looks.some(item=>item.id===id)),wardrobe=Object.fromEntries(Object.entries(os.wardrobe).filter(([id])=>closet.some(piece=>piece.id===id))) as ClothingState['wardrobe'];
 const pieces=effectiveClothing(os.selection,catalog) as ClothingPiece[],dress=pieces.some(p=>p.kind==='dress'),ready=clothingReady(os.selection,catalog);
 const day=useClothingDay(owner,life.values.clothing?.cityId||undefined),{today}=day;
 const readyIds=Object.keys(wardrobe).filter(id=>wardrobe[id]==='ready'),combos=capsuleCombinations(readyIds,closet);
 // Câu đầu trang tự điền: buổi theo điều đã chọn cho ngày đó, rồi bộ đã hẹn, rồi thói quen của đúng thứ này; trời theo dự báo trừ khi người dùng tự chọn.
 const dayNote=day.book.days[day.day]||{},dayBoards=boards.filter(board=>board.day===day.day),plan=dayBoards.find(board=>board.occasion===dayNote.o&&(board.event||'')===(dayNote.e||''))||dayBoards[0]||null;
 const reminders=life.values.diary?.reminders||NO_REMINDERS,callOn=(date:string):DayCall|null=>{const found=calendarCall(remindersOnDay(reminders,date) as typeof reminders);if(found)return {...found,own:true};const tet=tetDay(date),word=tet?tet.label+(tet.lunar.month===1?' Tết':''):'';return tet?{event:tet.event,occasion:clothingEvent(tet.event)!.base,title:word,time:'',word,own:false}:null;};
 // Tuần thường người dùng đã ghi: mỗi thứ một buổi, “đồng phục” thì theo bộ đồng phục, “ở nhà” thì khỏi xếp.
 const habits=(day.book.week||null) as ClothingHabits|null,uniform=boards.find(board=>board.uniform&&!board.auto)||null,habitOf=(date:string,week=habits,base=uniform?.occasion||'')=>{const id=week?.o[weekdayOf(date)]||'';return id==='nghi'?'':id==='dong-phuc'?base:id;};
 const called=dayNote.o||plan?null:callOn(day.day),event=clothingEvent(dayNote.o?dayNote.e:plan?plan.event:called?.event),ride=!!day.book.week?.ride,occasion=(dayNote.o||plan?.occasion||called?.occasion||habitOf(day.day)||usualOccasion(day.book,boards,day.day)||os.occasion) as ClothingOccasion;
 const ownSky=(dayNote.w||'') as ClothingWeather|'',sky=(ownSky?feltSky(ownSky):day.sky?{t:day.sky.t,rain:day.sky.rain}:feltSky('Chưa chọn')) as SuggestInput['sky'],skyKey=[sky.t,sky.rain,sky.ac].join();
 const wears=(os.care?.wears||NO_WEARS) as SuggestInput['wears'],hue=day.book.hue||null,hueKey=JSON.stringify(hue);
 const outfits=useMemo(()=>{const all=wearerCatalog(side,os.personal||[]) as ClothingPiece[],mine=wearerPieces(all,side) as ClothingPiece[];return suggestFor({catalog:all,closet:mine,looks:wearerLooks(side) as ClothingLook[],wardrobe:os.wardrobe,occasion,sky,style:askStyle,pins:os.pins,boards:wearerBoards(os.boards,side,all) as ClothingBoard[],wears,day:day.day,who:side,event,ride,hue});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- skyKey thay cho sky, vốn là đối tượng mới ở mỗi lần vẽ; hueKey cũng vậy với bảng màu
 },[os.personal,os.wardrobe,os.boards,os.pins,wears,side,occasion,event?.id,ride,skyKey,askStyle,day.day,hueKey]);
 const exact=outfits.filter(outfit=>outfit.exact),near=outfits.filter(outfit=>!outfit.exact).slice(0,3),explain=(selection:ClothingSelection)=>outfitReasons({selection,catalog,occasion,sky,history:clothingHistory({boards,wears,day:day.day}),looks,event,who:side,hue}) as ClothingReason[],rate=(selection:ClothingSelection)=>outfitFit({selection,catalog,occasion,sky,looks,event,who:side,ride});
 // Dấu kiểm chỉ đúng trong một ngày: sang ngày mới thì cả hai danh sách về đầu.
 const checks=day.book.checks===today?os.checks:NO_CHECKS,currentOccasion=CLOTHING_OCCASIONS.find(o=>o.id===occasion)!,prepChecks=checks.prepare||[],eventChecks=event&&day.book.event?.day===day.day&&day.book.event.id===event.id?day.book.event.items:[];
 const terms=foldClothing(libraryQuery).split(/\s+/).filter(Boolean),visibleBeforeStyle=looks.filter(l=>(filterOccasion==='Tất cả'||l.occasions.includes(filterOccasion as ClothingOccasion))&&(!onlyPinned||os.pins.includes(l.id))&&terms.every(t=>foldClothing(l.title+' '+l.style+' '+l.note+' '+l.occasions.join(' ')).includes(t))),filtered=visibleBeforeStyle.filter(l=>style==='Tất cả'||l.style===style);
 // Trang chính mở bằng bìa “Lựa chọn”: bộ lớn ngay dưới là bộ hợp nhất với những gì đang chọn, nút đổi bộ lần lượt đi qua các bộ còn lại.
 // Món hai tháng chưa mặc được ghép sẵn một bộ mới, để nhìn là muốn mặc lại.
 const forgotten=useMemo(()=>{if(view!=='home'&&view!=='capsule')return [];const all=wearerCatalog(side,os.personal||[]) as ClothingPiece[];return (forgottenPieces({catalog:wearerPieces(all,side) as ClothingPiece[],wardrobe:os.wardrobe,entries:os.entries,boards:wearerBoards(os.boards,side,all) as ClothingBoard[],wears,day:day.day,occasion,sky,looks:wearerLooks(side) as ClothingLook[],who:side,ride,limit:view==='home'?1:4}) as {piece:ClothingPiece;days:number;never:boolean;selection:ClothingSelection;title:string;occasion:ClothingOccasion}[]).map(item=>({...item,text:item.never?'Chưa mặc lần nào':item.days+' ngày chưa mặc'}));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- skyKey thay cho sky, vốn là đối tượng mới ở mỗi lần vẽ
 },[view,os.personal,os.wardrobe,os.entries,os.boards,wears,side,occasion,ride,skyKey,day.day]);
 const forgottenLook=(item:(typeof forgotten)[number])=>outfitLook(item.selection,item.title,'quen-'+item.piece.id,[{icon:'again',text:garmentShort(item.piece)+(item.never?' chưa mặc lần nào':' '+item.days+' ngày chưa mặc')}],{looks,catalog,occasion:item.occasion,event:null,who:side});
 // Bộ đã chọn cho ngày đang xem luôn đứng đầu; đi hết một vòng gợi ý là quay về nó.
 const planParts=plan?effectiveClothing(plan.selection,catalog) as ClothingPiece[]:[],planReasons=plan?explain(plan.selection):[];
 const planned:ClothingOutfit|null=plan?{key:'hen-'+plan.id,title:plan.name,selection:plan.selection,look:outfitLook(plan.selection,plan.name,'hen-'+plan.id,planReasons,{looks,catalog,occasion:plan.occasion,event:clothingEvent(plan.event),who:side,extras:plan.extras||[]}),mine:planParts.every(piece=>os.wardrobe[piece.id]),exact:true,reasons:planReasons,available:planParts.filter(piece=>os.wardrobe[piece.id]==='ready').length,total:planParts.length,laundry:planParts.filter(piece=>os.wardrobe[piece.id]==='laundry').map(piece=>piece.id),board:plan}:null;
 const heroes=(exact.length?exact:near).filter(outfit=>!dayBoards.some(board=>sameSelection(outfit.selection,board.selection))),picks=planned?[planned,...heroes]:heroes,featured=picks[heroPick%picks.length];
 const dusty=!event&&forgotten[0]?.occasion===occasion&&!picks.some(outfit=>outfitKey(outfit.selection)===outfitKey(forgotten[0].selection))?forgotten[0]:null,restPicks=heroes.filter(outfit=>outfit.key!==featured.key),lastWorn=clothingHistory({boards,wears,day:day.day}),idle=(selection:ClothingSelection)=>Math.max(0,...Object.values(selection).map(id=>lastWorn.gap(id)).filter(gap=>gap<Infinity));
 // Trong ba bộ gợi ý, bộ nào có món lâu nhất chưa mặc (từ hai tháng) thì nói ra; không có thì thêm bộ ghép riêng cho món đó.
 const stale=event?undefined:restPicks.slice(0,3).filter(outfit=>outfit.mine&&idle(outfit.selection)>=60).sort((a,b)=>idle(b.selection)-idle(a.selection))[0];
 const others:ClothingOutfit[]=stale?restPicks.slice(0,3).map(outfit=>outfit===stale?{...outfit,label:idle(outfit.selection)+' ngày chưa mặc'}:outfit):[...restPicks.slice(0,dusty?2:3),...(dusty?[{key:'quen-'+dusty.piece.id,title:dusty.title,selection:dusty.selection,look:forgottenLook(dusty),mine:true,exact:true,reasons:[],available:0,total:0,laundry:[],label:dusty.text}]:[])];
 const wetPiece=planParts.find(piece=>piece.slot!=='bag'&&os.wardrobe[piece.id]==='laundry')||null,partner=wetPiece?planParts.find(piece=>piece.slot===(wetPiece.slot==='top'?'bottom':'top')&&piece.id!==wetPiece.id):undefined;
 const planFix=wetPiece&&plan?{piece:wetPiece,other:swapForReady({selection:plan.selection,slot:wetPiece.slot,catalog:closet,wardrobe:os.wardrobe,occasion:plan.occasion,sky,looks,event:clothingEvent(plan.event),who:side,ride}) as ClothingPiece|null,rest:partner?(garmentCall(partner) as string).toLowerCase():''}:null;
 // Sau 18 giờ trang nói chuyện ngày mai, nhưng vẫn nhắc một câu về bộ hôm nay để ghi lần mặc và đưa đồ đi giặt.
 const todays=day.target==='tomorrow'&&day.evening?boards.filter(board=>board.day===today):[],todayPlan=todays.find(board=>board.wornOn!==today)||todays[0]||null,todayWash=todayPlan?.wornOn===today?(effectiveClothing(todayPlan.selection,catalog) as ClothingPiece[]).filter(piece=>['top','bottom','layer'].includes(piece.slot)&&os.wardrobe[piece.id]):[],evening=todayPlan&&(todayPlan.wornOn!==today||day.book.closed!==today&&todayWash.length)?{board:todayPlan,wash:todayPlan.wornOn===today?todayWash:null}:null;
 const has=(slot:ClothingSlot,test:(piece:ClothingPiece)=>boolean=()=>true)=>closet.some(piece=>piece.slot===slot&&os.wardrobe[piece.id]&&test(piece)),missingParts=!Object.keys(wardrobe).length?'':[has('top')?'':side==='nam'?'áo':'áo hoặc váy',has('bottom')||has('top',piece=>piece.kind==='dress')?'':'quần',has('shoes')?'':'giày'].filter(Boolean).join(', ').replace(/, ([^,]*)$/,' và $1');
 // Phối đồ mở ra là người mẫu mặc đồ trong tủ. Tủ chưa có đủ một áo và một phần dưới thì mời điểm danh, kèm vài bộ mẫu thử được ngay.
 const dressable=has('top',piece=>piece.kind==='dress')||has('top')&&has('bottom'),ownIdeas=view==='mix'?outfits.filter(outfit=>{const parts=effectiveClothing(outfit.selection,catalog) as ClothingPiece[];return parts.filter(piece=>piece.slot==='top'||piece.slot==='bottom').every(piece=>os.wardrobe[piece.id]);}).sort((a,b)=>Number(b.mine)-Number(a.mine)).map(outfit=>outfit.selection).filter((item,index,all)=>all.findIndex(other=>sameSelection(other,item))===index).slice(0,6):[];
 const mixStart=view==='mix'&&!os.mixEntered&&!dressable?{title:Object.keys(wardrobe).length?'Tủ còn thiếu '+missingParts:'Tủ còn trống',text:Object.keys(wardrobe).length?'Điểm danh thêm, người mẫu mặc thử ngay.':side==='nam'?'Điểm danh một áo và một quần, người mẫu mặc thử ngay.':'Điểm danh một áo với quần hoặc váy, người mẫu mặc thử ngay.',looks:[...new Map([...looks].reverse().filter(item=>item.extras).map(item=>[item.style,item])).values()].reverse().slice(0,3)}:null;
 const tuckPair=os.selection.top+'|'+os.selection.bottom,firstIdea=ownIdeas[0];
 const releases=useWebEditorial('clothing');
 const cms=useCmsChannel('clothing');
 const allGuides=cmsGuideCollection('clothing',orderWebEditorialItems('clothing',CLOTHING_GUIDES,g=>g.id,releases).map(g=>presentGuide('clothing',g,releases)),cms,newClothingGuide);
 const publishedGuides=allGuides.filter(item=>cmsListed(item)&&(!item.who||item.who===side)),/** Bài chỉ có chữ đã có bài làm theo hình hay công thức thay cho thì không bày nữa, trừ khi người quản trị đã soạn lại bài đó. */readGuides=publishedGuides.filter(g=>!REPLACED_GUIDES.includes(g.id)||!!g.cmsDocument);
 const guide=allGuides.find(g=>g.id===selectedGuide.id)??cmsProject(presentGuide('clothing',selectedGuide,releases),cmsGuideRecord(cms,selectedGuide.id));
 const guideTerms=foldClothing(guideQuery).split(/\s+/).filter(Boolean),filteredGuides=readGuides.filter(g=>(guideCategory==='Tất cả'||g.category===guideCategory)&&guideTerms.every(t=>foldClothing([g.title,g.note,g.editorialHint,...(g.editorialTerms??[]),...g.steps].join(' ')).includes(t)));
 const picturedGuides=filteredGuides.filter(guideHowto),plainGuides=filteredGuides.filter(g=>!guideHowto(g)),guideBrowsing=guideCategory==='Tất cả'&&!guideTerms.length&&picturedGuides.length>0,shownFormulas=guideCategory==='Tất cả'||guideCategory==='Phối đồ'?CLOTHING_FORMULAS.filter(item=>guideTerms.every(t=>foldClothing([item.title,item.say,item.words].join(' ')).includes(t))):[];
 const compared=compareIds.flatMap(id=>{const look=looks.find(item=>item.id===id);return look?[look]:[];});
 const savedBoards=filterClothingBoards(boards.filter(board=>!board.week),{query:savedQuery,occasion:savedOccasion,sort:savedSort,dateScope:savedDateScope}) as ClothingBoard[];
 const exportText=clothingExport(os,CLOTHING_LOOKS,catalog),savedTwin=os.boards.find(board=>board.name===(os.name.trim()||'Bộ cho '+os.occasion.toLowerCase())&&board.note===os.note&&board.occasion===os.occasion&&board.day===os.planDay&&sameSelection(board.selection,os.selection)),currentSaved=!!savedTwin&&sameLayout(savedTwin.layout,mixLayout)&&sameExtras(savedTwin.extras||[],mixExtras.list)&&sameSpots(savedTwin.extraAt,mixExtras.at);
 const trendShown=clothingTrend(trendId,side) as ClothingTrend|null,mixRows=view==='mix'?suggestExtras({selection:os.selection,catalog,occasion:os.occasion,sky,who:side,style:looks.find(item=>sameSelection(item.selection,os.selection))?.style||(askStyle==='Tất cả'?'':askStyle),wardrobe:os.wardrobe,picked:mixExtras.list,limit:Math.min(8,mixExtras.list.length+4)}):[];
 // Trang chính chỉ nhắc một dòng: bộ đã hẹn thì là món đang đeo kèm, bộ mẫu thì là món của bộ, còn lại là một món hợp trời và buổi đi. Đồng phục thì để yên.
 const homeExtras=(selection:ClothingSelection,pick:ClothingOutfit|null)=>{const worn=pick?.board?.extras;if(worn?.length)return worn.slice(0,2).flatMap(id=>clothingExtra(id,side)||[]);if(pick?.board?.uniform)return [];const known=looks.find(item=>sameSelection(item.selection,selection)),set=clothingExtra(known?.extras?.[0]||'',side);return set?[set]:dailyExtra(suggestExtras({selection,catalog,occasion,event,sky,who:side,style:known?.style||'',wardrobe:os.wardrobe}),day.day+outfitKey(selection));};
 const captureCare=useRef<(()=>WardrobeCareView)|null>(null),captureStorage=useRef<(()=>WardrobeStorageView)|null>(null),capturePutaway=useRef<(()=>WardrobeStorageView)|null>(null);
 const pendingCareResume=useRef(restored?.care),pendingStorageResume=useRef(restored?.storage);
 const registerCareView=useCallback((capture:(()=>WardrobeCareView)|null)=>{captureCare.current=capture;},[]),registerStorageView=useCallback((capture:(()=>WardrobeStorageView)|null)=>{captureStorage.current=capture;},[]),registerPutawayView=useCallback((capture:(()=>WardrobeStorageView)|null)=>{capturePutaway.current=capture;},[]);
 const screenCapture=useRef<CaptureClothingView>(()=>null);screenCapture.current=()=>activeOwner.current===owner?{owner,view,slot:wardrobeSlot,filter:wardrobeFilter,query,panel:panel==='search'?'search':null,care:captureCare.current?.()||null,storage:(captureStorage.current||capturePutaway.current)?.()||null,trail:amendTrail(now.current,leave())}:null;
 useEffect(()=>{onCaptureView?.(()=>screenCapture.current());return()=>onCaptureView?.(null);},[onCaptureView,owner]);
 const resetOwner=useRef(owner),[copyShot,setCopyShot]=useState<CopyShot|null>(null);
 const settle=useRef<(()=>void)|null>(null),scroller=()=>page.current?.closest<HTMLElement>('.mini-app-scroll')||null,toTop=(smooth=false)=>{settle.current?.();scroller()?.scrollTo({top:0,...(smooth&&!os.still&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?{behavior:'smooth' as const}:{})});};
 /** Ghi lại chỗ đang đứng của trang đang xem trước khi trang khác đè lên. */
 const leave=():Partial<Place>=>{
  const layer=page.current?.querySelector<HTMLElement>('[data-page="'+here.n+'"]'),button=tap.current&&layer?.contains(tap.current)?tap.current:null,searching=panel==='search';
  spots.current.set(here.n,{moved:layer?Array.from(layer.querySelectorAll<HTMLElement>('*')).flatMap(item=>item.scrollLeft||item.scrollTop?[[item,item.scrollLeft,item.scrollTop] as [HTMLElement,number,number]]:[]):[],button,y:button?depthOf(button):0,touched:touched.current});
  return {top:scroller()?.scrollTop||0,panel:searching?'search':null,seek:searching?{...seek.current,q:query.trim(),top:sheet.current?.closest('.life-editor')?.scrollTop||0}:null};
 };
 /** Mọi lối đi đều qua đây. Trang đang xem đã đổi thì cú bấm đến muộn hay việc làm xong muộn không kéo người dùng đi nữa. */
 const move=(make:(trail:Place[])=>Place[],say=false)=>{
  const before=now.current,after=make(before),to=after[after.length-1];if(before[before.length-1].n!==here.n||after===before)return;
  untouched.current=false;now.current=after;setTrail(after);setPanel(to.panel);if(to.seek)setQuery(to.seek.q);if(!say)setFeedback('');setRemixMessage('');setCareUndo(null);setCareFeedback('');
  // Ảnh bạn thích chỉ nằm trong bộ nhớ của trang ghép: đóng trang đó là bỏ ảnh ngay.
  if(copyShot&&!after.some(page=>page.detail==='copy'))setCopyShot(null);
  const kept=new Set(after.map(page=>page.n));for(const n of spots.current.keys())if(!kept.has(n))spots.current.delete(n);
  if(to.view!==wanted)onViewChange(to.view);
 };
 const noteSeek=useCallback((work:ClothingSeek)=>{seek.current=work;},[]);
 const newPlace=(next:Partial<Place>):Place=>({...here,...next,n:++serial.current,top:0,panel:null,seek:null});
 /** Mở một trang lên trên trang đang xem. */
 const open=(next:Partial<Place>)=>{const fresh=newPlace(next),left=leave();move(trail=>openTrail(trail,fresh,left));};
 /** Sửa trang đang xem mà không mở trang mới. */
 const amend=(change:Partial<Place>)=>{if(now.current[now.current.length-1].n!==here.n)return;now.current=amendTrail(now.current,change);setTrail(now.current);};
 /** Trở về trang trước; `change` sửa luôn trang vừa hiện lại, `say` giữ lời báo vừa nói. */
 const back=(change:Partial<Place>={},say=false)=>{const home=newPlace({...PLACE,view:'home'});move(trail=>backTrail(trail,home,change),say);};
 /** Sang một mục. Đang đứng sẵn ở mục đó thì về đầu trang, trừ khi vừa tới từ ô tìm. */
 const navigate=(view:ClothingView,change:Partial<Place>={})=>{const next={...PLAIN,view,...change};if(here.view===view&&!detail&&panel!=='search'){amend(next);setPanel(null);setFeedback('');toTop();}else open(next);};
 /** Thanh dưới và Chuyển hướng trang: mục đã mở thì về đúng chỗ đang xem dở, bấm lần nữa thì lên đầu trang. */
 const dock=(view:ClothingView)=>{
  if(here.view===view&&!detail){if(view==='home'&&now.current.length>1)move(trail=>[trail[trail.length-1]]);setPanel(null);toTop(true);return;}
  if(!(TRAIL_TABS as readonly string[]).includes(view)){navigate(view);return;}
  const fresh=newPlace({...PLAIN,view}),left=leave();move(trail=>dockTrail(trail,view,fresh,{...left,panel:null,seek:null}));
 };
 /** Việc của nút trở về trên thanh tiêu đề: trang đang làm theo bước thì lùi một bước, hết bước thì về trang trước. Đang ghi dở chỗ cất hay nhãn thì hỏi trước. */
 const goBack=()=>{const step=steps.current.get(here.n),guard=detail==='store'?storageGuard.current:view==='care'&&!detail?wardrobeGuard.current||putawayGuard.current:null;if(step)step();else if(guard)guard(()=>back());else back();},backNow=useRef(goBack),deep=trail.length>1,canBack=deep||view!=='home'||!!detail;
 useEffect(()=>{backNow.current=goBack;});
 // Trả nút lại cho app ngay lúc gỡ trang, không đợi sau khi vẽ: trang dựng lại đã nhận nút rồi thì không bị gỡ nhầm.
 useLayoutEffect(()=>{onBackChange?.(canBack?()=>backNow.current():null,deep);return()=>onBackChange?.(null);},[canBack,deep,onBackChange]);
 // Trang vừa đổi: trang mở mới đứng ở đầu, trang trở về đứng đúng chỗ cũ, từng hàng ngang cũng vậy. Nút đã bấm mà xê dịch vì phía trên vừa thêm bớt thì trang bù lại cho khớp.
 useLayoutEffect(()=>{
  let live=true;
  // Đợi thanh tiêu đề thêm bớt nút trở về xong rồi mới đo, trước khi màn hình vẽ: máy chỉ phải dàn trang một lần.
  queueMicrotask(()=>{
   const box=scroller(),spot=spots.current.get(here.n),layer=page.current?.querySelector<HTMLElement>('[data-page="'+here.n+'"]');if(!live||!box||!layer)return;
   const button=spot?.button?.isConnected?spot.button:null,top=here.top+(spot&&button&&here.top?depthOf(button)-spot.y:0);box.scrollTo({top});
   for(const [item,left,down] of spot?.moved||[]){if(item.scrollLeft!==left)item.scrollLeft=left;if(item.scrollTop!==down)item.scrollTop=down;}
   if(!spot)layer.querySelector<HTMLElement>('[data-page-title]')?.focus({preventScroll:true});
   else if(button){if(spot.touched){button.dataset.came='';button.addEventListener('blur',()=>{delete button.dataset.came;},{once:true});}button.focus({preventScroll:true});}
   settle.current=holdScroll(box,top);
  });
  return()=>{live=false;settle.current?.();settle.current=null;};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ chạy khi đổi trang; sửa ngay trong trang thì trang tự lo chỗ cuộn
 },[here.n,life.ready]);
 useEffect(()=>setHost(page.current?.closest('.app-clothing')||null),[]);
 // Nơi khác trong app mở một mục của Mặc gì: mở chồng lên như mọi trang, để nút trở về dẫn đúng lại chỗ đang xem.
 const asks=useRef({wanted,asked});
 useEffect(()=>{const before=asks.current;asks.current={wanted,asked};if(before.asked===asked&&(before.wanted===wanted||now.current[now.current.length-1].view===wanted))return;if(now.current[now.current.length-1].view===wanted&&!detail)toTop();else open({...PLAIN,view:wanted});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ nghe lời gọi từ ngoài
 },[wanted,asked]);
 useEffect(()=>{if(resetOwner.current===owner)return;resetOwner.current=owner;setDraft(null);setDraftBase(null);setWardrobeLaunch(null);setStorageLaunch(null);setPanel(null);now.current=[{...PLACE,view:wanted,n:++serial.current}];setTrail(now.current);spots.current.clear();setUndoBoard(null);setRemoveBoard(null);setReplacement(null);setMixLayout(emptyClothingLayout());setMixExtras(NO_EXTRAS);setDayPick('');setModelOpen(false);setRemixMessage('');setScheduleBoard(null);setScheduleError('');setEditingItem(null);setRemoveItem(null);setQuery('');setLibraryQuery('');setGuideQuery('');setStyle('Tất cả');setAskStyle('Tất cả');setFilterOccasion('Tất cả');setOnlyPinned(false);setMixSlot('top');setMixMode('figure');setMixTuck(null);setHeroPick(0);setPaletteId(FIRST_PALETTE);pending.current=null;},[owner]);
 useEffect(()=>{setBasketAt('');setCarePiece('');setCareUndo(null);setCareFeedback('');setWeekUndo(null);setTrial(null);setTrialKept('');trialPhoto.current=null;setTripDraft(FIRST_TRIP);setCopyShot(null);dressed.current.clear();drawnBefore.current=[];},[owner]);
 useEffect(()=>{setCompareIds([]);setCompareMessage('');setSavedQuery('');setSavedOccasion('Tất cả');setSavedSort('saved-order');},[owner]);
 useEffect(()=>setSavedDateScope('all'),[owner]);
 useEffect(()=>{const guard:ClothingExitGuard=leave=>{const proceed=()=>{if(draft){pending.current=leave;setPanel('exit');}else leave();};const guard=wardrobeGuard.current||storageGuard.current||putawayGuard.current;if(guard)guard(proceed);else proceed();};onExitGuardChange(guard);return()=>onExitGuardChange(null);},[draft,onExitGuardChange]);
 useEffect(()=>{if(!draft)return;const warn=(e:BeforeUnloadEvent)=>{e.preventDefault();e.returnValue='';};window.addEventListener('beforeunload',warn);return()=>window.removeEventListener('beforeunload',warn);},[draft]);
 useEffect(()=>{onLiveChange(life.ready&&!life.conflicts.clothing&&os.mixEntered?{title:os.name.trim()||'Bản phối của mình',detail:pieces.length+' món · '+os.occasion}:null);},[life.ready,life.conflicts.clothing,os.mixEntered,os.name,pieces.length,os.occasion,onLiveChange]);
 useEffect(()=>()=>onLiveChange(null),[onLiveChange]);
 const save=(next:ClothingState)=>{if(activeOwner.current!==owner)return false;try{const normalized=prepareClothingWrite(life.values.clothing,next,[...CLOTHING_PIECES,...(next.personal||[])]) as ClothingState,value=reconcileClothingStorage(normalized,[...CLOTHING_PIECES,...(next.personal||[])],os) as ClothingState;if(life.set('clothing',value,{track:false,base:draftBase||life.values.clothing})){setDraft(null);setDraftBase(null);return true;}setDraft(value);setDraftBase(draftBase||life.values.clothing);return false;}catch(e){setFeedback(e instanceof Error?e.message:'Chưa cập nhật được tủ.');return false;}};
 const saveStorage=(next:ClothingState)=>{if(activeOwner.current!==owner)return false;if(life.set('clothing',{...next,updatedAt:Date.now()},{track:false,base:life.values.clothing})){setDraft(null);setDraftBase(null);return true;}return false;};
 const openWardrobe=(id:string)=>{toCare();setWardrobeLaunch({kind:'garment',id,nonce:Date.now()});};
 // Nơi cất đồ là một trang riêng, mở được từ bất kỳ đâu. Cất đồ sau giặt thì ở lại Chăm đồ, làm xong là quay về giỏ.
 const toCare=()=>{if(view!=='care'||detail)navigate('care');},showStore=()=>open({detail:'store'});
 const openStorage=(target:WardrobeTarget)=>{if(target.kind==='putaway'&&detail!=='store')toCare();else if(detail!=='store')showStore();setStorageLaunch({...target,nonce:Date.now()});};
 // Mở thẳng vào đây từ nơi khác thì trang này là trang đầu tiên: trở về là về đúng nơi vừa bấm, không ghé qua mục chưa từng xem.
 const consumedWardrobe=useRef<number|null>(null),land=(next:Partial<Place>)=>{if(!untouched.current)open(next);else{const first=newPlace(next);move(()=>[first]);}};
 useEffect(()=>{if(!initialWardrobe||consumedWardrobe.current===initialWardrobe.nonce||!life.ready||life.conflicts.clothing)return;consumedWardrobe.current=initialWardrobe.nonce;if(['location','organize','putaway','organize-start','group-new'].includes(initialWardrobe.kind)){if(initialWardrobe.kind==='putaway')land({...PLAIN,view:'care'});else land({detail:'store'});setStorageLaunch(initialWardrobe);}else{land({...PLAIN,view:'care'});setWardrobeLaunch(initialWardrobe);}onWardrobeHandled?.();},[initialWardrobe?.nonce,life.ready,life.conflicts.clothing]);
 useEffect(()=>{if(carePiece){setWardrobeLaunch({kind:'garment',id:carePiece,nonce:Date.now()});setCarePiece('');}},[carePiece]);

 useEffect(()=>{if(!feedback)return;const timer=window.setTimeout(()=>setFeedback(''),5200);return()=>window.clearTimeout(timer);},[feedback]);
 const patch=(value:Partial<ClothingState>)=>save({...os,...value});
 const tick=(key:string,item:string)=>{day.update(book=>({...book,checks:today}));return patch({checks:{...checks,[key]:toggle(checks[key]||[],item)}});};
 const showLook=(item:ClothingLook)=>{dressed.current.delete(item.id);open({detail:'look',look:item});};
 const showGuide=(item:ClothingGuide)=>open({detail:'guide',selectedGuide:item}),showLabelGuide=()=>{const item=publishedGuides.find(row=>row.id==='nhan-giat')||publishedGuides.find(row=>row.id==='label');if(item)showGuide(item);};
 const comparePick=(id:string)=>{const result=toggleClothingCompare(compareIds,id,looks);setCompareIds(result.ids);setCompareMessage(result.ok?'':result.reason==='full'?'Bỏ một bộ đã chọn trước khi thêm bộ khác.':'Bộ này không còn trong Lookbook.');};
 const showCompare=()=>{if(compared.length===2)open({detail:'compare'});};
 const showRewear=()=>open({detail:'rewear',rewearSlot:'top',rewearPiece:os.selection.top,rewearTab:os.selection.top.startsWith('own-')?'boards':'looks',rewearMessage:''});
 useEffect(()=>{if(dress&&mixSlot==='bottom')setMixSlot('top');},[dress,mixSlot]);
 const pin=(id:string)=>patch({pins:toggle(os.pins,id)});
 const commitSelection=(title:string,next:ClothingSelection,board?:ClothingBoard,extras?:string[])=>{setRemixMessage('');setMixExtras(board?{list:readExtras(board.extras) as string[],at:board.extraAt||{}}:extras?{list:readExtras(extras) as string[],at:{}}:sameSelection(next,os.selection)?mixExtras:NO_EXTRAS);setMixLayout(board?.layout||(sameSelection(next,os.selection)?mixLayout:{...emptyClothingLayout(),tone:mixLayout.tone}));if(board)setMixMode(Object.keys(board.layout?.items||{}).length?'board':'figure');save({...os,selection:{...next},locked:[],mixEntered:true,...(board?{name:board.name,note:board.note,occasion:board.occasion,planDay:board.day}:{name:os.name||title})});navigate('mix');};
 // Chưa phối bao giờ thì người mẫu mặc sẵn bộ hợp nhất ghép từ đồ trong tủ; đã chọn món nào rồi thì giữ nguyên.
 useEffect(()=>{if(view==='mix'&&life.ready&&!life.conflicts.clothing&&!draft&&!os.mixEntered&&firstIdea&&!sameSelection(firstIdea,os.selection))patch({selection:{...firstIdea},locked:[]});
  // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ xét lại khi mở Phối đồ hoặc khi bộ hợp nhất đổi
 },[view,life.ready,os.mixEntered,firstIdea&&outfitKey(firstIdea)]);
 const choosePreset=(title:string,next:ClothingSelection,extras?:string[])=>{if(os.mixEntered&&!sameSelection(os.selection,next)){setReplacement({title,selection:{...next},...(extras?{extras}:{})});setPanel('replace');}else commitSelection(title,next,undefined,extras);};
 // Phụ kiện của bản đang phối: bấm một món là đeo hoặc tháo, món cùng chỗ thì thay nhau.
 const changeExtras=(next:ClothingMixExtras|string)=>{
  if(typeof next!=='string'){setMixExtras(next);return true;}
  const result=toggleExtra(mixExtras.list,next);if(!result.ok){setRemixMessage('Đủ bốn phụ kiện rồi, tháo bớt một món trước nhé.');return false;}
  setRemixMessage('');const at=Object.fromEntries(Object.entries(mixExtras.at).filter(([id])=>result.list.includes(id)));setMixExtras({list:result.list as string[],at});return true;
 };
 const tryExtra=(extra:ClothingExtra)=>{setMixExtras(value=>value.list.includes(extra.id)?value:{...value,list:(toggleExtra(value.list,extra.id).ok?toggleExtra(value.list,extra.id).list:[...value.list.slice(1),extra.id]) as string[]});setMixMode('board');navigate('mix',{mixOpen:true});};
 const showExtra=(id:string)=>navigate('capsule',{extrasOpen:true,extraFocus:id}),showTrend=(id:string)=>open({detail:'trend',trendId:id});
 const setExtraOwn=(id:string,own:boolean)=>{const next={...os.wardrobe};if(own)next[id]='ready';else delete next[id];patch({wardrobe:next});};
 const choosePiece=(slot:ClothingSlot,id:string)=>{
  setRemixMessage('');const next=swapClothingPiece(os.selection,slot,id,catalog) as ClothingSelection;
  patch({selection:next,locked:next.bottom==='bottom-none'?os.locked.filter(item=>item!=='bottom'):os.locked,mixEntered:true});
 };
 const startRewear=(piece:ClothingPiece,onUnavailable?:(message:string)=>void)=>{
  if(activeOwner.current!==owner)return;
  const result=holdClothingPiece(os.selection,os.locked,piece.id,closet,{wardrobe:os.wardrobe,onlyOwned:os.onlyOwned});
  if(!result.ok||!result.selection||!result.locked){const whole=isAoDai(pieces.find(part=>part.kind==='dress')||piece)?'áo dài':'váy liền',message=result.reason==='locked-pair'?'Phần cần đổi cùng '+whole+' đang được giữ. Mở khóa ở Phòng phối trước.':result.reason==='missing-pair'?'Tủ chưa có áo hoặc '+(side==='nam'?'quần':'phần dưới')+' sẵn sàng để đổi khỏi '+whole+'. Cập nhật Tủ đồ trước.':result.reason==='unavailable'?'Món này chưa sẵn sàng. Kiểm tra Tủ đồ hoặc đổi cài đặt chỉ dùng đồ sẵn sàng.':'Món này không còn dùng được trong bản phối. Chọn lại món.';if(detail==='rewear')amend({rewearMessage:message});onUnavailable?.(message);return;}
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
 const sameWhen=(board:ClothingBoard)=>board.occasion===occasion&&(board.event||'')===(event?.id||''),withWhen=(board:ClothingBoard)=>{const next={...board,occasion};if(event)next.event=event.id;else delete next.event;return next;};
 /** Ghi phụ kiện vào bản phối; không nói gì thì giữ nguyên những món bản đó đang có. */
 const withExtras=(board:ClothingBoard,extras?:string[],at:ClothingMixExtras['at']={}):ClothingBoard=>{if(!extras)return board;const next={...board};delete next.extras;delete next.extraAt;if(extras.length)next.extras=[...extras];if(Object.keys(at).length)next.extraAt=at;return next;};
 const chosen=(selection:ClothingSelection)=>os.boards.some(board=>board.day===day.day&&sameSelection(board.selection,selection));
 const commitWear=(title:string,selection:ClothingSelection,add:string[]=[],skip:string[]=[],extras?:string[])=>{
  const others=roomy().filter(board=>!(board.day===day.day&&sameWhen(board)&&!sameSelection(board.selection,selection)&&autoBoard(board))).map(board=>board.day===day.day&&sameWhen(board)&&!sameSelection(board.selection,selection)&&board.wornOn!==day.day?{...board,day:''}:board);
  const result=wearClothingToday(others,selection,{today:day.day,name:title||outfitName(selection,catalog),occasion,id:crypto.randomUUID(),limit:CLOTHING_BOARD_LIMIT});
  if(!result.ok){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bộ trong album. Bỏ bớt một bộ trong Đã lưu rồi chọn lại.');return;}
  const boards=(result.boards as ClothingBoard[]).map((board,index)=>index?board:withExtras({...withWhen(board),...(others.some(old=>old.id===board.id)?{}:{auto:true})},extras));
  if(!patch({boards,...(event||day.target==='later'?{}:{occasion}),...(add.length?{wardrobe:{...os.wardrobe,...Object.fromEntries(add.map(id=>[id,'ready' as const]))}}:{})}))return;
  day.update(book=>noteDay({...book,skip:[...new Set([...book.skip,...skip])]},day.day,{o:occasion,e:event?.id||''}));setHeroPick(0);setPanel(null);
  setFeedback((add.length?'Đã ghi '+add.length+' món vào tủ. ':'')+(day.target==='today'?'Hôm nay mặc bộ này.':day.target==='tomorrow'?'Mai mặc bộ này.':'Đã hẹn bộ này cho '+day.names.low+'.'));
 };
 /** Bộ có món chưa ghi trong tủ thì hỏi luôn bạn có món nào giống không; món đã nói là không có thì không hỏi lại. */
 const wear=(title:string,selection:ClothingSelection,extras?:string[])=>{
  if(activeOwner.current!==owner)return;if(chosen(selection)){setSavedTab('boards');navigate('saved');return;}
  const unknown=(effectiveClothing(selection,catalog) as ClothingPiece[]).filter(piece=>!os.wardrobe[piece.id]&&!piece.id.startsWith('own-')&&!day.book.skip.includes(piece.id));
  if(unknown.length){setSimilar({title,selection,pieces:unknown,picked:unknown.map(piece=>piece.id),...(extras?{extras}:{})});setPanel('similar');return;}
  commitWear(title,selection,[],[],extras);
 };
 /** Bộ trang tự ghi mà người dùng bấm lưu thì từ đó là bộ của họ, không bị dọn nữa. */
 const ownBoard=(board:ClothingBoard)=>{const own={...board};delete own.auto;delete own.week;if(!patch({boards:os.boards.map(item=>item.id===board.id?own:item)}))return false;setFeedback('Đã lưu bộ này. Bạn xem lại trong Đã lưu.');return true;};
 const keepSelection=(title:string,selection:ClothingSelection,day='',when:{occasion:ClothingOccasion;event:ClothingEvent|null}={occasion,event})=>{
  if(activeOwner.current!==owner)return false;const twins=os.boards.filter(board=>sameSelection(board.selection,selection)&&(!day||!board.day||board.day===day)),twin=twins.find(board=>!board.auto)||twins[0];
  if(twin?.auto&&!day)return ownBoard(twin);
  if(twin&&!day){setFeedback('Bộ này đã có trong Đã lưu với tên “'+twin.name+'”.');return true;}
  if(twin)return patch({boards:os.boards.map(board=>board.id===twin.id?{...board,day}:board)});
  const kept=roomy();
  if(kept.length>=CLOTHING_BOARD_LIMIT){setFeedback('Đã có '+CLOTHING_BOARD_LIMIT+' bộ trong album. Bỏ bớt một bộ trong Đã lưu rồi thử lại.');return false;}
  const board:ClothingBoard={id:crypto.randomUUID(),name:title||outfitName(selection,catalog),note:'',occasion:when.occasion,selection:{...selection},day,...(when.event?{event:when.event.id}:{}),...(day?{auto:true}:{})};
  if(patch({boards:[board,...kept]})){if(!day)setFeedback('Đã lưu bộ này. Bạn xem lại trong Đã lưu.');return true;}return false;
 };
 const chooseDay=(date:string)=>{setDayPick(date);setPanel('pick-day');};
 const giveDay=(board:ClothingBoard)=>{const result=setClothingBoardDay(os.boards,board.id,board.day,dayPick);if(result.ok&&patch({boards:result.boards as ClothingBoard[]}))setPanel(null);};
 // “Đã mặc” ghi cho từng món có trong tủ để lần sau biết món nào lâu chưa dùng; bấm lại là gỡ đúng những dòng đó.
 const markWorn=(board:ClothingBoard)=>{
  const on=board.wornOn!==today,parts=effectiveClothing(board.selection,catalog) as ClothingPiece[],next=recordWear(os,parts,today,{on}) as ClothingState;
  if(!save({...next,boards:os.boards.map(item=>{if(item.id!==board.id)return item;const copy={...item};if(on)copy.wornOn=today;else delete copy.wornOn;return copy;})}))return;
  const count=wornCount(next,parts,today);day.update(book=>noteWorn({...book,closed:''},today,board,on));setFeedback(on?count?'Đã ghi lần mặc cho '+count+' món trong tủ.':'Đã ghi hôm nay mặc bộ này.':'Đã bỏ ghi lần mặc hôm nay.');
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
  if(patch({boards:[{id:crypto.randomUUID(),name,note:'',occasion:plan.occasion,...(plan.event?{event:plan.event}:{}),selection,day:plan.day,auto:true},...kept.map(board=>board.id===plan.id?{...board,day:''}:board)]}))setFeedback('Đã đổi. “'+plan.name+'” vẫn nằm nguyên trong Đã lưu.');
 };
 /** Bộ ghép từ tủ cho một ngày bất kỳ trong tuần: buổi theo thói quen của thứ đó, trời theo dự báo nếu đã có. */
 const whenOn=(date:string,week=habits,dressed=uniform?.occasion||''):DayWhen=>{
  const note=day.book.days[date]||{},call=note.o||note.r||note.u?null:callOn(date),usual=note.o||note.r||note.u||call?'':week?.o[weekdayOf(date)]||'',uniformed=(!!note.u||usual==='dong-phuc')&&!!dressed;
  return {occasion:(note.o||call?.occasion||(uniformed?dressed:'')||(usual?habitOf(date,week,dressed):'')||usualOccasion(day.book,boards,date)||occasion) as ClothingOccasion,event:clothingEvent(note.o?note.e:call?.event),call,rest:!!note.r||usual==='nghi',uniform:uniformed};
 };
 const ownFor=(date:string)=>{const {occasion:when,event:special}=whenOn(date),then=day.skyOn(date);return suggestFor({catalog,closet:wearerPieces(catalog,side) as ClothingPiece[],looks,wardrobe:os.wardrobe,occasion:when,sky:then?{t:then.t,rain:then.rain}:feltSky('Chưa chọn') as SuggestInput['sky'],style:'Tất cả',pins:os.pins,boards,wears,day:date,who:side,event:special,ride,hue}).filter(outfit=>outfit.mine).slice(0,6);};
 // Bảy ngày để xếp: qua 18 giờ thì hôm nay coi như đã xong.
 const weekDates=Array.from({length:7},(_,index)=>dayAfter(today,index)).filter(date=>date!==today||!day.evening),onDay=(date:string)=>boards.filter(board=>board.day===date);
 const planned7=weekDates.filter(date=>onDay(date).some(board=>board.week)),openDays=weekDates.filter(date=>!onDay(date).length&&!whenOn(date).rest),short=!readyIds.length||!!missingParts;
 const pickFor=(date:string,when:{occasion:ClothingOccasion;event:ClothingEvent|null},others:ClothingBoard[],spent:Record<string,number>,{onBike=ride,limit=8,must='',without=[]}:{onBike?:boolean;limit?:number;must?:string;/** Món không được chọn dù đang sạch, ví dụ món vừa bỏ vào túi cho đi. */without?:string[]}={})=>{const then=day.skyOn(date);return suggestOutfits({catalog:wearerPieces(catalog,side) as ClothingPiece[],wardrobe:without.length?Object.fromEntries(Object.entries(os.wardrobe).filter(([id])=>!without.includes(id))):os.wardrobe,occasion:when.occasion,sky:then?{t:then.t,rain:then.rain}:feltSky('Chưa chọn') as SuggestInput['sky'],looks,pins:os.pins,boards:others,wears,day:date,event:when.event,who:side,ride:onBike,spent,limit,must,hue}) as {selection:ClothingSelection;title:string;exact:boolean;score:number}[];};
 const weekBoard=(date:string,when:{occasion:ClothingOccasion;event:ClothingEvent|null},outfit:{selection:ClothingSelection;title:string},more:Partial<ClothingBoard>={}):ClothingBoard=>({id:crypto.randomUUID(),name:outfit.title,note:'',occasion:when.occasion,selection:outfit.selection,day:date,auto:true,week:1,...(when.event?{event:when.event.id}:{}),...more});
 /** Bộ trang đã xếp mà chưa mặc, chưa ghi chú: thay được khi xếp lại hay khi vuốt. */
 const loose=(board:ClothingBoard)=>autoBoard(board)&&!!board.week;
 /**
  * Một chạm là những ngày còn trống có bộ. `again` xếp lại cả những ngày trang đã xếp; đổi tuần thường thì chỉ ngày nào khác buổi mới xếp lại.
  * Ngày người dùng tự chọn luôn đứng yên, và lần xếp nào cũng hoàn tác được.
  */
 const fillWeek=({again=false,week=habits,dress=uniform?.selection||null}:{again?:boolean;week?:ClothingHabits|null;dress?:ClothingSelection|null}={})=>{
  if(activeOwner.current!==owner)return false;
  const work=(week?.o.includes('dong-phuc')||!!uniform)&&dress?uniform?.occasion||(['Đi học','Đi làm'].includes(os.occasion)?os.occasion:'Đi làm') as ClothingOccasion:'',swiped=planned7.every(date=>onDay(date).every(board=>board.week!==1));
  const slots=weekDates.flatMap(date=>{const own=onDay(date),when=whenOn(date,week,work),old=own.length===1&&loose(own[0])?own[0]:null,moved=!!old&&(when.rest||!!old.uniform!==when.uniform||!when.uniform&&(old.occasion!==when.occasion||(old.event||'')!==(when.event?.id||'')));
   return own.length&&!(old&&(again?old.week===1||swiped:moved||!!old.uniform&&!!dress&&!sameSelection(old.selection,dress)))?[]:[{...when,day:date,board:old,old:old?.selection||null,uniform:when.uniform?dress:null}];});
  const gone=new Set(slots.flatMap(slot=>slot.board?[slot.board.id]:[])),kept=roomy().filter(board=>!gone.has(board.id)),{chosen,empty}=planWeek({slots:slots.filter(slot=>!slot.rest),boards:wearerBoards(kept,side,catalog) as ClothingBoard[],catalog,pick:(slot,taken,spent)=>pickFor(slot.day,slot,taken as ClothingBoard[],spent,{onBike:!!week?.ride,limit:14})});
  const template:ClothingBoard[]=work&&dress&&!uniform?[{id:crypto.randomUUID(),name:'Đồng phục',note:'',occasion:work,selection:{...dress},day:'',uniform:true}]:[],next=[...chosen.map(slot=>weekBoard(slot.day,slot,slot as {selection:ClothingSelection;title:string},slot.uniform?{uniform:true}:{})),...template,...kept.map(board=>board.id===uniform?.id&&dress?{...board,selection:{...dress}}:board)];
  if(next.length>CLOTHING_BOARD_LIMIT){setFeedback('Album chỉ giữ '+CLOTHING_BOARD_LIMIT+' bộ. Bỏ bớt '+(next.length-CLOTHING_BOARD_LIMIT)+' bộ trong Đã lưu rồi xếp lại.');return false;}
  const lack=empty.map(slot=>dayNames(slot.day,today).title+(slot.event?' '+slot.event.go:'')).join(', ');
  if((chosen.length||gone.size||template.length)&&!patch({boards:next}))return false;
  if(week!==habits)day.update(book=>({...book,week:week||undefined}));
  if(!chosen.length&&!gone.size){if(lack)setFeedback('Chưa xếp được: tủ chưa có bộ sạch hợp cho '+lack.replace(/^./,letter=>letter.toLowerCase())+'.');setWeekUndo(null);return true;}
  setWeekUndo({before:os.boards,after:JSON.stringify(next),text:(chosen.length?'Đã xếp '+COUNT[chosen.length]+' ngày.':'Đã cập nhật.')+(lack?' '+lack+': tủ chưa có bộ hợp.':'')});return true;
 };
 /** Vuốt một ngày: bộ kế tiếp hợp với đúng ngày đó, biết những ngày kia đã mặc gì. */
 const turnDay=(date:string,step:1|-1)=>{
  const board=onDay(date)[0];if(!board||!autoBoard(board)||board.uniform||activeOwner.current!==owner)return false;
  const others=boards.filter(item=>item.id!==board.id),when={occasion:board.occasion,event:clothingEvent(board.event)},list=pickFor(date,when,others,weekSpent(others,date,catalog,reachOf(when.event))).filter((item,_,all)=>item.exact||!all.some(other=>other.exact)),at=list.findIndex(item=>outfitKey(item.selection)===outfitKey(board.selection)),next=list[at<0?0:(at+step+list.length)%list.length];
  if(!next||outfitKey(next.selection)===outfitKey(board.selection)){setFeedback('Tủ chưa có bộ sạch nào khác hợp với '+dayNames(date,today).low+'.');return false;}
  return patch({boards:os.boards.map(item=>item.id===board.id?{...item,name:next.title,selection:next.selection,...(item.week?{week:2 as const}:{})}:item)});
 };
 /** Đổi buổi của một ngày ngay trên lịch: trang chọn lại bộ cho đúng buổi mới. */
 const whenDay=(date:string,value:string)=>{
  const special=clothingEvent(value),rest=value==='nghi',dressed=value==='dong-phuc'&&uniform,base=(special?.base||(dressed?dressed.occasion:rest?'':value)) as ClothingOccasion,kept=os.boards.filter(board=>!(board.day===date&&autoBoard(board)));
  day.update(book=>noteDay(book,date,{o:rest||dressed?'':base,e:special?.id||'',r:rest?1:0,u:dressed?1:0}));
  if(rest){patch({boards:kept});return;}
  const others=wearerBoards(kept,side,catalog) as ClothingBoard[],when={occasion:base,event:special},best=dressed?{selection:{...dressed.selection},title:'Đồng phục'}:pickFor(date,when,others,weekSpent(others,date,catalog,reachOf(special))).find(item=>item.exact||!special||special.tet);
  if(!best){patch({boards:kept});setFeedback('Tủ chưa có bộ sạch hợp cho '+dayNames(date,today).low+(special?' '+special.go:'')+'.');return;}
  patch({boards:[weekBoard(date,when,best,{week:2,...(dressed?{uniform:true}:{})}),...kept]});
 };
 const wash=weekWash(weekDates.flatMap(onDay).filter(board=>!board.uniform&&!board.wornOn),catalog) as {piece:ClothingPiece;day:string}|null,undoable=!!weekUndo&&JSON.stringify(os.boards)===weekUndo.after;
 const outlook=(date:string):ClothingDayOutlook=>{const board=onDay(date)[0],when=whenOn(date),met=board&&!board.uniform&&when.call?.occasion===board.occasion&&when.call.event===(board.event||'')?when.call:null;return {tet:!!tetDay(date),sky:day.skyOn(date),rest:!board&&when.rest,say:board?board.uniform?'Đồng phục':met?met.word:boardWhen(board):'Ở nhà',time:met?.time.replace(/^0/,'')||'',value:board?board.uniform?'dong-phuc':board.event||board.occasion:'nghi',turns:!!board&&autoBoard(board)&&!board.uniform};};
 const showHabits=()=>open({detail:'week'});
 const weekPlan={state:short?'thieu' as const:openDays.length?planned7.length?'not' as const:'xep' as const:planned7.length?'lai' as const:'du' as const,free:openDays.length,done:undoable?weekUndo!.text:'',hint:wash&&planned7.length?(garmentCall(wash.piece) as string)+' mặc lại vào '+dayNames(wash.day,today).low+', nhớ giặt trước.':'',onFill:()=>{if(!habits)showHabits();else fillWeek({again:!openDays.length});},onHabits:showHabits,onUndo:undoable?()=>{if(patch({boards:weekUndo!.before}))setWeekUndo(null);}:null,onRoll:()=>showRoll(),onTurn:turnDay,onWhen:whenDay};
 // Bộ trang xếp cho từng ngày nằm trong lịch, không tính là bộ đã lưu cho tới khi người dùng bấm lưu.
 const album=boards.filter(board=>!board.week);
 const curated=(look:ClothingLook)=>CLOTHING_LOOKS.some(item=>item.id===look.id),savedLook=(look:ClothingLook)=>curated(look)?os.pins.includes(look.id):os.boards.some(board=>!board.auto&&sameSelection(board.selection,look.selection));
 /** Bộ trong Lookbook thì ghim; bộ tự ghép thì cất vào album. Bấm lại để bỏ, trừ khi bộ đó đã có ngày hẹn hay ghi chú. */
 const saveLook=(look:ClothingLook)=>{
  if(curated(look)){pin(look.id);return;}const twin=os.boards.find(board=>sameSelection(board.selection,look.selection));
  if(!twin||twin.auto){keepSelection(look.title,look.selection);return;}
  if(twin.day||twin.wornOn||twin.note||twin.layout){setFeedback('Bộ này đang có ngày hẹn hoặc ghi chú. Mở Đã lưu nếu muốn bỏ.');return;}
  if(patch({boards:os.boards.filter(board=>board.id!==twin.id)}))setFeedback('Đã bỏ lưu bộ này.');
 };
 // Mùa Tết: lịch từ 28 Chạp tới mùng 5, mở từ thẻ đỏ ở Đã lưu.
 const tet=useClothingTet({active:detail==='tet',owner,who:side,today,short,boards,all:os.boards,catalog,closet:wearerPieces(catalog,side) as ClothingPiece[],wardrobe:os.wardrobe,entries:os.entries,looks,pins:os.pins,wears,book:day.book,cityId:day.cityId,ride,update:day.update,roomy,write:next=>activeOwner.current===owner&&patch({boards:next}),say:setFeedback});
 const showTet=()=>open({detail:'tet'});
 const openCorner=(corner:ClothingCorner)=>navigate(corner);
 const showRoll=()=>open({detail:'roll'});
 // Dọn tủ: giữ thì có ngay một bộ và một ngày, sửa thì ghi vào việc chăm đồ, cho đi thì chỉ rời tủ khi người dùng xác nhận.
 const showSort=()=>open({detail:'sort'});
 const repairPiece=(piece:ClothingPiece,on:boolean)=>{
  const entry=wardrobeEntry(os,piece.id);if(!entry||activeOwner.current!==owner)return false;
  const result=wardrobeChange(os,{type:'entry',pieceId:piece.id,baseline:JSON.stringify(entry),value:on?{availability:'unavailable',careStage:'repair',pendingCare:['repair']}:{availability:'ready',careStage:'none',pendingCare:[]}}) as {ok:boolean;value?:ClothingState;error?:string};
  if(result.ok&&result.value)return save(result.value);setFeedback(result.error||'Chưa ghi được món cần sửa.');return false;
 };
 const offerFor=(piece:ClothingPiece,taken:SortOffer[],without:string[]):SortOffer|null=>{
  // Những bộ vừa gợi trong lượt này cũng tính như đã hẹn, để ba bộ liền nhau không lặp lại một chiếc váy hay áo khoác.
  const seen=[...boards,...taken.map(offer=>({id:'don-'+offer.piece,name:offer.title,note:'',occasion:whenOn(offer.day).occasion,selection:offer.selection,day:offer.day}) as ClothingBoard)];
  const dates=Array.from({length:14},(_,index)=>dayAfter(today,index+1)).filter(date=>!taken.some(offer=>offer.day===date)&&!onDay(date).length&&!whenOn(date).rest&&!whenOn(date).uniform).slice(0,7);
  for(const date of dates){const [best]=pickFor(date,whenOn(date),seen,weekSpent(seen,date,catalog),{limit:1,must:piece.id,without});if(best?.exact)return {piece:piece.id,day:date,label:tetDay(date)?.label||dayNames(date,today).title,selection:best.selection,title:best.title};}
  return null;
 };
 // Cứu nguy: mở thẳng đúng sự cố khi tới từ ô Tìm hay từ món cần sửa ở Dọn tủ.
 const showRescue=(problem='')=>open({detail:'rescue',rescueStart:problem});
 const rescueSwap=(slot:ClothingSlot)=>{const piece=plan&&day.day===today&&!plan.wornOn?planParts.find(part=>part.slot===slot&&part.kind!=='dress'):undefined;if(!plan||!piece)return null;const other=swapForReady({selection:plan.selection,slot,catalog:closet,wardrobe:os.wardrobe,occasion:plan.occasion,sky,looks,event:clothingEvent(plan.event),who:side,ride}) as ClothingPiece|null;return other&&other.id!==piece.id?{piece,other}:null;};
 // Công thức phối: tìm những bộ trong tủ đang đúng công thức; tủ chưa đủ món thì bày bộ mẫu để xem cách ghép.
 const formula=clothingFormula(formulaId)||CLOTHING_FORMULAS[0],showFormula=(id:string)=>open({detail:'formula',formulaId:id});
 const formulaKey=JSON.stringify([detail==='formula',formula.id,side,os.wardrobe,occasion,skyKey]),formulaFound=useMemo(()=>{
  if(detail!=='formula')return {outfits:[],sample:false};const base={id:formula.id,occasion,catalog:closet,wardrobe,sky:sky as SuggestInput['sky'],looks,pins:os.pins,boards,wears,day:today,who:side},own=formulaOutfits(base) as FormulaOutfit[];
  return own.length?{outfits:own,sample:false}:{outfits:formulaOutfits({...base,sample:true}) as FormulaOutfit[],sample:true};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- formulaKey gom đủ những gì làm kết quả đổi; phần còn lại là đối tượng mới ở mỗi lần vẽ
 },[formulaKey]);
 // Số tuần này: số nào ra tuần nào tính từ ngày và thành phố đang xem trời; bộ của trang cuối ghép từ tủ và đứng yên cả tuần.
 const issues=issueWeek(today,day.cityId),[looksTab,setLooksTab]=useState<'hot'|'deck'|'all'>('hot'),issueShown=(detail==='issue'?clothingIssue(issueOpen.id):null)||issues.now,showIssue=(id=issues.now.id,page=0)=>open({detail:'issue',issueOpen:{id,page}});
 const issueKey=JSON.stringify([view==='looks'||detail==='issue',issueShown.id,issues.monday,side,os.wardrobe,(os.personal||[]).map(piece=>piece.id),ride,hueKey]),issueOwn=useMemo<IssueOutfit|null>(()=>{
  if(view!=='looks'&&detail!=='issue')return null;const found=issueOutfit({issue:issueShown,catalog:closet,wardrobe,looks,pins:os.pins,boards,wears,day:issues.monday,who:side,ride,hue});if(found)return {...(found as Omit<IssueOutfit,'sample'>),sample:false};
  const sample=looks.find(item=>item.id===issueShown.trio[side][1][0]);return sample?{selection:sample.selection,title:sample.title,reasons:[],occasion:sample.occasions[0],miss:false,sample:true}:null;
  // eslint-disable-next-line react-hooks/exhaustive-deps -- issueKey gom đủ những gì làm kết quả đổi; phần còn lại là đối tượng mới ở mỗi lần vẽ
 },[issueKey]),showIssueOwn=(own:IssueOutfit)=>own.sample?showRoll():showLook(outfitLook(own.selection,own.title,'so-'+outfitKey(own.selection),own.reasons,{looks,catalog,occasion:own.occasion,event:null,who:side}));
 // Nhìn lại tháng: đọc từ nhật ký “Đã mặc” trên máy này; những ngày trước khi có nhật ký thì đọc từ bộ đã đánh dấu và sổ lần mặc.
 const monthOn=view==='saved'||detail==='month',monthKey=monthOn?JSON.stringify([today,detail==='month'?monthPick:'',side,day.book.log,boards.map(board=>board.wornOn||''),wears,(os.personal||[]).map(piece=>piece.id)]):'',monthly=useMemo(()=>{
  if(!monthKey)return null;const base={log:day.book.log,boards,wears,catalog:closet},turn=monthTurn(today),read=(month:string)=>{const days=monthDays({...base,month});return {month,days,story:monthStory(days)};};
  if(detail==='month'&&monthPick)return {...read(monthPick),due:false};const past=turn.due?read(turn.month):null;return past?.story.days?{...past,due:true}:{...read(today.slice(0,7)),due:false};
  // eslint-disable-next-line react-hooks/exhaustive-deps -- monthKey gom đủ những gì làm kết quả đổi; phần còn lại là đối tượng mới ở mỗi lần vẽ
 },[monthKey]),showMonth=()=>open({detail:'month',monthPick:''}),monthCard=monthly&&<ClothingMonthCard month={monthly.month} story={monthly.story} due={monthly.due} onOpen={showMonth}/>;
 // Hẹn màu chụp ảnh: mở từ Tông màu thì bắt đầu bằng đúng bảng màu đang xem.
 // Ảnh bạn thích chỉ nằm trong bộ nhớ của trang: rời trang ghép là bỏ ngay.
 const showCopy=()=>open({detail:'copy'}),copyFill=(must:string)=>{const base={catalog:closet,wardrobe:os.wardrobe,occasion,sky,looks,boards,wears,day:day.day,who:side,ride,must,limit:1};return ((suggestOutfits(base)[0]||suggestOutfits({...base,sample:true})[0])?.selection||null) as ClothingSelection|null;};
 useEffect(()=>{const url=copyShot?.url;return()=>{if(url)URL.revokeObjectURL(url);};},[copyShot?.url]);
 const showSize=(type:ClothingSizeType='ao')=>open({detail:'size',sizeStart:type}),sizeGuide=(type:ClothingSizeType)=>publishedGuides.find(item=>item.id===(type==='giay'?'do-chan':'do-do'));
 const showHue=()=>open({detail:'hue'}),/** Mở Tủ đồ đúng món này. */showPiece=(piece:ClothingPiece)=>navigate('capsule',{wardrobeFocus:piece.id,wardrobeSlot:piece.slot,wardrobeFilter:'Tất cả'});
 const showGroup=(palette='')=>open({detail:'group',groupStart:palette});
 const mineFor=(piece:ClothingPiece):FriendOutfit|null=>{for(const when of ['Đi chơi','Hẹn gặp','Dự tiệc','Đi làm'] as const){const [best]=suggestOutfits({catalog:closet,wardrobe,occasion:when,sky:feltSky('Chưa chọn'),looks,boards:[],wears:[],day:today,who:side,limit:1,must:piece.id}) as {selection:ClothingSelection;title:string}[];if(best)return {title:best.title,selection:best.selection};}return null;};
 const seal=(state:Partial<ClothingState>)=>JSON.stringify([state.boards,state.personal||[],state.wardrobe]);
 const bookOffers=(offers:SortOffer[]):SortUndo|null=>{
  const kept=roomy(),over=kept.length+offers.length-CLOTHING_BOARD_LIMIT;if(over>0){setFeedback('Album chỉ giữ '+CLOTHING_BOARD_LIMIT+' bộ. Bỏ bớt '+over+' bộ trong Đã lưu rồi hẹn lại.');return null;}
  const next=[...offers.map(offer=>{const {occasion:when,event:special}=whenOn(offer.day);return {id:crypto.randomUUID(),name:offer.title,note:'',occasion:when,selection:offer.selection,day:offer.day,auto:true,...(special?{event:special.id}:{})} as ClothingBoard;}),...kept];
  return patch({boards:next})?{before:{boards:os.boards},after:seal({...os,boards:next})}:null;
 };
 /** Bộ người dùng tự lưu có món tự thêm sắp bỏ: món mất thì bộ cũng không còn dựng lại được. */
 const keptWith=(gone:ClothingPiece[])=>os.boards.filter(board=>!loose(board)&&gone.some(piece=>piece.id.startsWith('own-')&&Object.values(board.selection).includes(piece.id)));
 const giveAway=async(gone:ClothingPiece[]):Promise<SortUndo|null>=>{
  // Ảnh không còn món nào dùng chỉ được giữ thêm một ngày kể từ lần cất, nên cất lại để kịp hoàn tác.
  for(const {photo} of gone)if(photo)try{const row=await getGarmentPhoto(owner,photo);if(row)await putGarmentPhoto(owner,photo,new Blob([row.bytes],{type:row.type}),row.cloud);}catch{/* máy không đọc được kho ảnh: vẫn bỏ món như thường */}
  if(activeOwner.current!==owner)return null;const now=latest.current,ids=new Set(gone.map(piece=>piece.id)),lose=new Set(keptWith(gone).map(board=>board.id)),wardrobe=Object.fromEntries(Object.entries(now.wardrobe).filter(([id])=>!ids.has(id))) as ClothingState['wardrobe'];
  const mine=wearerPieces(CLOTHING_PIECES,side) as ClothingPiece[],selection=gone.filter(piece=>piece.id.startsWith('own-')&&Object.values(now.selection).includes(piece.id)).reduce((next,piece)=>swapClothingPiece(next,piece.slot,mine.find(item=>item.slot===piece.slot&&item.kind!=='dress')!.id,catalog) as ClothingSelection,now.selection);
  const next={wardrobe,selection,personal:(now.personal||[]).filter(piece=>!ids.has(piece.id)),boards:now.boards.filter(board=>!lose.has(board.id)&&!(loose(board)&&Object.values(board.selection).some(id=>ids.has(id))))};
  return save({...now,...next})?{before:{wardrobe:now.wardrobe,selection:now.selection,personal:now.personal,boards:now.boards,entries:now.entries,storage:now.storage,care:now.care},after:seal(next)}:null;
 };
 const undoSort=({before,after}:SortUndo)=>{if(seal(os)!==after){setFeedback('Bạn đã đổi tiếp nên trang giữ bản mới nhất.');return false;}return patch(before);};
 // Trang chụp mở từ đâu thì xong lại về đúng chỗ đó. Món vừa thêm thì Tủ đồ mở đúng món, Điểm danh mở đúng nhóm. Món đã có ảnh tách nền cũng sửa ở đây.
 const showSnap=(piece:ClothingPiece|null=null)=>open({detail:'snap',snap:{edit:piece,trial:detail==='buy'}});
 const leaveSnap=(piece:ClothingPiece|null,count:number)=>{
  const under=trail[trail.length-2],inRoll=under?.detail==='roll',inCloset=under?.view==='capsule'&&!under.detail;if(!piece||snap.trial){back();return;}
  back(inRoll?{wardrobeSlot:piece.slot}:inCloset?{wardrobeSlot:piece.slot,wardrobeFilter:'Tất cả',wardrobeFocus:piece.id,extrasOpen:false,...(snap.edit?{}:{top:0})}:{});
  setFeedback(snap.edit?'Đã lưu món đồ.':count>1?'Đã thêm '+count+' món vào tủ.':'Đã thêm '+piece.name.toLowerCase()+' vào tủ.');
 };
 const latest=useRef(os);latest.current=os;
 /** Ảnh cất vào kho riêng trước rồi mới ghi món, để tủ không bao giờ có món trỏ tới một ảnh chưa có. */
 const saveSnap=async(piece:ClothingPiece,photo:Blob|null)=>{
  if(photo&&piece.photo){try{await putGarmentPhoto(owner,piece.photo,photo);}catch{setFeedback('Máy chưa cất được ảnh. Dọn bớt dung lượng rồi bấm lại.');return false;}keepImage(piece.photo,photo);}
  if(activeOwner.current!==owner)return false;const now=latest.current,items=now.personal||[],known=items.some(item=>item.id===piece.id);
  if(!known&&items.length>=PERSONAL_LIMIT){setFeedback('Tủ giữ tối đa '+PERSONAL_LIMIT+' món tự thêm. Bỏ bớt một món trong Tủ đồ rồi thử lại.');return false;}
  return save({...now,personal:known?items.map(item=>item.id===piece.id?piece:item):[piece,...items],wardrobe:{...now.wardrobe,[piece.id]:now.wardrobe[piece.id]||'ready'}});
 };
 // Món định mua: ảnh chụp thử chỉ nằm trong bộ nhớ của trang, chưa cất vào kho ảnh hay vào tủ.
 const trySnap=async(piece:ClothingPiece,photo:Blob|null)=>{if(!photo||!piece.photo)return false;keepImage(piece.photo,photo);trialPhoto.current=photo;setTrialKept('');setTrial({kindId:piece.make||'',colour:{name:piece.color,hex:piece.hex},photo:piece});return true;};
 const showBuy=(want?:Pick<ClothingTrial,'kindId'|'colour'>)=>{if(want){trialPhoto.current=null;setTrial(want);}else if(!trial)setTrial(firstTrial(side));setTrialKept('');open({detail:'buy'});},showTrip=(given?:TripGiven)=>{setTripDraft(given?{days:given.outfits.length,kind:'visit',place:'',drop:[],given}:{...tripDraft,given:undefined});open({detail:'pack'});};
 const keepTrial=(title:string,need:'later'|'soon')=>{
  if(life.conflicts.shopping){setFeedback('Danh sách Cần mua đang có hai bản khác nhau. Mở Cần mua chọn bản muốn giữ trước nhé.');return;}
  const list=life.values.shopping,same=list.items.some(item=>!item.deletedAt&&!item.bought&&item.title.toLocaleLowerCase('vi-VN')===title.toLocaleLowerCase('vi-VN'));
  if(!same&&!life.set('shopping',{...list,updatedAt:Date.now(),items:[{id:crypto.randomUUID(),title,quantity:1,unit:'món',price:'',need,bought:false,source:'Mặc gì'},...list.items]})){setFeedback('Chưa ghi được. Thử lại giúp mình.');return;}
  setTrialKept(need);setFeedback(same?'Món này đã có trong Cần mua.':need==='later'?'Đã cất vào mục Để sau của Cần mua. Mai xem lại nhé.':'Đã ghi vào danh sách Cần mua.');
 };
 const boughtTrial=async(piece:ClothingPiece)=>{
  const own=piece.id.startsWith('own-'),kept=own?{...piece,id:piece.id==='own-thu'?'own-'+crypto.randomUUID():piece.id}:piece;if(!(own?await saveSnap(kept,piece.photo?trialPhoto.current:null):patch({wardrobe:{...os.wardrobe,[piece.id]:'ready'}})))return;
  // Mua rồi thì trang hỏi có nên mua đã xong việc: đóng lại, Tủ đồ mở đúng món vừa cất.
  const closet=newPlace({...PLAIN,view:'capsule',wardrobeFocus:kept.id,wardrobeSlot:kept.slot});setTrial(firstTrial(side));trialPhoto.current=null;
  move(trail=>{const rest=trail.slice(0,-1),last=rest[rest.length-1];return last&&last.view==='capsule'&&!last.detail?[...rest.slice(0,-1),closet]:[...rest,closet];});setFeedback('Đã cất '+kept.name.toLowerCase()+' vào tủ.');
 };
 const packUp=(trip:ClothingTrip)=>{
  if(life.conflicts.packing){setFeedback('Soạn đồ đang có hai bản khác nhau. Mở Soạn đồ chọn bản muốn giữ trước nhé.');return;}
  try{if(life.set('packing',tripPacking(life.values.packing,trip,createRecordId))){onOpen('pack');return;}setFeedback('Chưa chuyển được sang Soạn đồ. Thử lại giúp mình.');}
  catch(error){setFeedback(error instanceof Error?error.message:'Chưa chuyển được sang Soạn đồ.');}
 };
 const savedPoses=(day.book.poses||[]).flatMap(id=>{const pose=clothingPose(id);return pose&&pose.who===side?[pose]:[];}),poseShown=clothingPose(poseRun.ids[poseRun.at]||'');
 const showPose=(ids:string[],id:string)=>open({detail:'pose',poseRun:{ids,at:Math.max(0,ids.indexOf(id))}});
 const savePose=(id:string)=>{const kept=!savedPoses.some(pose=>pose.id===id);day.update(book=>{const poses=togglePose(book.poses||[],id) as string[],next={...book,poses};if(!poses.length)delete (next as {poses?:string[]}).poses;return next;});setFeedback(kept?'Đã lưu dáng này. Xem lại ở trang Đã lưu.':'Đã bỏ lưu dáng này.');};
 // Kiểu tóc: xem cả kệ, mở một kiểu, đưa thợ xem. Kiểu đã lưu chỉ nằm trong sổ ở máy này.
 const savedHairs=(day.book.hairs||[]).flatMap(id=>{const hair=clothingHair(id);return hair&&hair.who===side?[hair]:[];}),hairShown=clothingHair(hairRun.ids[hairRun.at]||''),allHair=CLOTHING_HAIR.filter(hair=>hair.who===side).map(hair=>hair.id);
 const showHairs=()=>open({detail:'hairs',hairFilter:''}),showHair=(ids:string[],id:string)=>open({detail:'hair',hairRun:{ids,at:Math.max(0,ids.indexOf(id))}});
 const saveHair=(id:string)=>{const kept=!savedHairs.some(hair=>hair.id===id);day.update(book=>{const hairs=toggleHair(book.hairs||[],id) as string[],next={...book,hairs};if(!hairs.length)delete (next as {hairs?:string[]}).hairs;return next;});setFeedback(kept?'Đã lưu kiểu tóc này. Xem lại ở trang Đã lưu.':'Đã bỏ lưu kiểu tóc này.');};
 // Khoe một bộ: tấm thẻ để gửi bạn bè, hoặc câu lệnh để chép sang công cụ tạo ảnh.
 const showCraft=(to:'card'|'prompt',item:ClothingLook,extras:string[])=>open({detail:to,craft:{look:item,extras}});
 const craftFit=craft?{pieces:effectiveClothing(craft.look.selection,catalog) as ClothingPiece[],who:side,extras:craft.extras,event:craft.look.go?event:null}:null;
 // Rút một thẻ: mỗi lần mở là một lượt mới; mở thẻ ra xem rồi lùi về thì vẫn là ba thẻ đó.
 const deal=()=>{const cards=drawCards({looks:CLOTHING_LOOKS,catalog,who:side,t:sky.t,tet:tet.season.open,recent:drawnBefore.current});if(cards)drawnBefore.current=rememberDraw(drawnBefore.current,cards.look.id);return cards;};
 const drawAgain=()=>{const cards=deal();if(!cards)return false;amend({drawn:{cards,turn:(drawn?.turn||0)+1}});return true;},showDraw=()=>{const cards=deal();if(cards)open({detail:'draw',drawn:{cards,turn:1}});},drawnFit=drawn?{pieces:effectiveClothing(drawn.cards.look.selection,catalog) as ClothingPiece[],who:side,extras:drawn.cards.look.extras||[]}:null;
 const showFriends=(first:FriendOutfit,second:FriendOutfit|null=null)=>open({detail:'friends',friends:{first,second,when:second?'Mình đang phân vân hai bộ này':day.names.title+' '+(event?.go||occasion.toLowerCase())+(day.sky&&!ownSky?', '+day.sky.text:'')}});
 /** Mở một chỗ từ ô tìm: dịp thì chọn luôn dịp đó cho ngày đang xem, việc nghĩ hộ thì mở đúng trang của nó. */
 const openPlace=(id:ClothingPlaceId)=>{if(id.startsWith('dip-')){setOccasion(id.slice(4));navigate('occasion');}else if(id==='tuan'){setSavedTab('boards');navigate('saved');}else if(id==='mua')showBuy();else if(id==='vali')showTrip();else if(id==='tet')showTet();else if(id==='don-tu')showSort();else if(id==='hen-mau')showGroup();else if(id==='cong-thuc')navigate('guides');else if(id==='tu-anh')showCopy();else if(id==='mau-hop')showHue();else if(id==='so-do')showSize();else if(id==='noi-cat')showStore();else if(id==='thang')showMonth();else if(id==='bao')showIssue();else if(id.startsWith('bao-'))showIssue(id.slice(4));else if(id.startsWith('ct-'))showFormula(id.slice(3));else if(id.startsWith('cuu-'))showRescue(id.slice(4));else if(id.startsWith('gu-'))showTrend(id.slice(3));else if(id==='phu-kien')showExtra('');else if(id==='toc')showHairs();else if(id==='rut-the')showDraw();else navigate(id as ClothingView);};
 // Điểm danh. Món đã có nơi cất, nhãn hay đang giặt thì không gỡ bằng một cái chạm; món đang nằm trong bộ đã lưu cũng vậy.
 const rollPieces=[...(wornCatalog(os.personal||[],side) as ClothingPiece[]),...(rollOrder(wearerPieces(CLOTHING_PIECES,side)) as ClothingPiece[])],busyPiece=(id:string)=>!!os.storage?.placements[id]||!!os.care?.labels.some(label=>label.pieceId===id);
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
 const findable=[...(wornCatalog(os.personal||[],side) as ClothingPiece[]),...(wearerPieces(CLOTHING_PIECES,side) as ClothingPiece[]).map(piece=>os.wardrobe[piece.id]?{...piece,recorded:true}:piece)].sort((a,b)=>Number(!!os.wardrobe[b.id])-Number(!!os.wardrobe[a.id])) as ClothingPiece[];
 const rollCount=Object.keys(wardrobe).length+(os.personal||[]).filter(item=>!wardrobe[item.id]).length,rollDone=()=>{const under=trail[trail.length-2];back(under&&under.view==='home'&&!under.detail?{top:0}:{});setHeroPick(0);if(rollCount)setFeedback(combos.total?'Tủ có '+rollCount+' món. Trang ghép bộ từ đúng đồ của bạn.':'Đã ghi '+rollCount+' món vào tủ.');};
 const openBoard=(board:ClothingBoard)=>{if(os.mixEntered&&!currentSaved){setReplacement({title:board.name,selection:{...board.selection},board});setPanel('replace');}else commitSelection(board.name,board.selection,board);};
 const planBoard=(board:ClothingBoard,day=board.day)=>{setScheduleBoard({id:board.id,name:board.name,originalDay:board.day,day});setScheduleError('');setPanel('schedule');};
 const saveBoardDay=()=>{if(!scheduleBoard||activeOwner.current!==owner)return;const result=setClothingBoardDay(os.boards,scheduleBoard.id,scheduleBoard.originalDay,scheduleBoard.day);if(!result.ok){setScheduleError(result.reason==='invalid'?'Chọn một ngày hợp lệ.':result.reason==='changed'?'Ngày của bộ này đã đổi. Đóng và mở lại để xem bản mới.':'Bản phối này không còn trong Đã lưu.');return;}if(patch({boards:result.boards as ClothingBoard[]})){setPanel(null);setScheduleBoard(null);setFeedback('Đã lưu ngày dự định mặc. Không tạo sự kiện hoặc thông báo.');}else{setScheduleBoard({...scheduleBoard,originalDay:scheduleBoard.day});setScheduleError('Thiết bị chưa lưu được. Giữ bản đang mở hoặc thử lưu lại.');}};
 /** Ghép thử một gu cho ngày đang xem. Gu không hợp buổi đang chọn (áo đấu đi làm) thì đổi sang buổi gu đó hay mặc, và nói rõ là đã đổi. */
 const tryTrend=(trend:ClothingTrend)=>{
  const best=trendOccasion(trend,looks,occasion) as ClothingOccasion,moved=best!==occasion;if(moved)setOccasion(best);
  setAskStyle(trend.style);setHeroPick((moved?dayBoards.some(board=>board.occasion===best&&!board.event):plan)?1:0);navigate('home');
  setFeedback(moved?'Gu '+styleWord(trend.style)+' hợp '+best.toLowerCase()+' hơn '+(event?.say||occasion.toLowerCase())+', nên trang đổi sang buổi đó.':'Trang đang ghép theo gu '+styleWord(trend.style)+'. Bỏ gu ở phần Lựa chọn bất cứ lúc nào.');
 };
 const boardFromCurrent=():ClothingBoard=>({id:crypto.randomUUID(),name:os.name.trim()||'Bộ cho '+os.occasion.toLowerCase(),note:os.note,occasion:os.occasion,selection:{...os.selection},day:os.planDay,...(sameLayout(undefined,mixLayout)?{}:{layout:mixLayout}),...(mixExtras.list.length?{extras:mixExtras.list}:{}),...(Object.keys(mixExtras.at).length?{extraAt:mixExtras.at}:{})});
 const keepBoard=()=>{
  if(!ready){setRemixMessage(side==='nam'?'Chọn đủ áo, quần và giày rồi lưu.':'Chọn đủ áo hoặc váy, phần dưới và giày rồi lưu.');return;}
  if(currentSaved){if(savedTwin?.auto)ownBoard(savedTwin);else setFeedback('Bản phối này đã có trong Đã lưu.');return;}
  if(savedTwin){if(patch({boards:os.boards.map(board=>{if(board.id!==savedTwin.id)return board;const own=withExtras({...board,layout:mixLayout},mixExtras.list,mixExtras.at);delete own.auto;delete own.week;return own;})}))setFeedback('Đã cập nhật bảng dán của bộ này.');return;}
  const kept=roomy().filter(board=>!(os.planDay&&board.day===os.planDay&&loose(board)));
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
 // Chăm đồ: bỏ vào giỏ hay làm xong đều ghi thẳng vào tình trạng của món, và hoàn tác được ngay.
 const tendCare=(items:ClothingPiece[],basket:CareBasketId,on:boolean)=>{
  if(activeOwner.current!==owner)return;const {task,title}=careBasket(basket),result=changeCare(os,items.map(piece=>piece.id),task,on);setBasketAt(basket);
  if(!result.ok||!result.value){setCareUndo(null);setCareFeedback(result.error||'Món này vừa đổi ở nơi khác. Xem lại rồi bấm lần nữa nhé.');return;}
  if(!save(result.value)){setCareUndo(null);setCareFeedback('Chưa lưu được trên thiết bị. Bạn thử lại nhé.');return;}
  setCareUndo({owner,before:result.before,after:result.after});const low=title.toLowerCase(),waiting=result.after.filter(entry=>careTasks(entry).length);
  if(on){setCareFeedback(items.length>1?items.length+' món đã vào giỏ '+low+'.':items[0].name+' đã vào giỏ '+low+'.');return;}
  const next=waiting.length?careBaskets({state:result.value,pieces:items,wears:[],today}).find(item=>item.items.length)?.title.toLowerCase():'',spot=items.length===1?storagePath(clothingStorage(result.value),clothingStorage(result.value).placements[items[0].id]?.locationId||''):'';
  setCareFeedback(items.length>1?items.length+' món đã '+low+' xong'+(waiting.length?', '+waiting.length+' món còn chờ '+next:'')+'.':items[0].name+(next?' '+low+' xong, còn chờ '+next+'.':' sẵn sàng mặc.'+(spot?' Chỗ cất: '+spot+'.':'')));
 };
 const undoTend=()=>{
  if(!careUndo||careUndo.owner!==owner||activeOwner.current!==owner){setCareUndo(null);setCareFeedback('');return;}
  const result=undoCare(os,careUndo.before,careUndo.after);setCareUndo(null);setCareFeedback(!result.ok?'Bạn đã đổi tiếp sau đó, trang giữ bản mới.':save(result.value)?'Đã trả lại như trước.':'Chưa lưu được trên thiết bị. Bạn thử lại nhé.');
 };
 const departing=plan||boards.find(board=>board.day===today)||null;
 const replaceDeparturePiece=(slot:ClothingSlot)=>{if(departing)openBoard(departing);else navigate('mix');setMixSlot(slot);};
 const careDeparturePiece=(piece:ClothingPiece)=>{setCarePiece(piece.id);navigate('care');};
 const addOwn=(piece:ClothingPiece,state:'ready'|'laundry')=>{const existing=(os.personal||[]).some(p=>p.id===piece.id);if(!existing&&(os.personal||[]).length>=PERSONAL_LIMIT){setFeedback('Tủ giữ tối đa '+PERSONAL_LIMIT+' món tự thêm.');return false;}const personal=existing?(os.personal||[]).map(p=>p.id===piece.id?piece:p):[piece,...os.personal||[]];if(patch({personal,wardrobe:{...os.wardrobe,[piece.id]:state}})){setPanel(null);amend({wardrobeSlot:piece.slot,wardrobeFilter:'Tất cả'});setFeedback(existing?'Đã cập nhật món đồ.':'Đã thêm món của bạn vào tủ.');return true;}return false;};
 const openItem=(piece:ClothingPiece|null=null)=>{if(piece?.photo){showSnap(piece);return;}setEditingItem(piece);setPanel('item');};
 const itemInUse=(id:string)=>Object.values(os.selection).includes(id)||os.boards.some(b=>Object.values(b.selection).includes(id));
 const resetFilters=()=>{setStyle('Tất cả');setFilterOccasion('Tất cả');setOnlyPinned(false);setLibraryQuery('');};
 // Đổi bên thì mọi lựa chọn đang lọc dở về đầu; bộ đã lưu, món đã ghi và mục đã ghim của bên kia vẫn còn nguyên.
 const pickWearer=(next:ClothingWearer,after:ClothingView='home')=>{
  if(next===who){setPanel(null);return;}
  const first=!who;patch(chooseWearer(os,next,catalog) as Partial<ClothingState>);
  setHeroPick(0);setAskStyle('Tất cả');resetFilters();setCompareIds([]);setCompareMessage('');setRemixMessage('');setPaletteId(FIRST_PALETTE);setMixSlot('top');resetSavedFilters();
  if(first){toTop();return;}
  // Những trang đang nằm bên dưới bày đồ của bên kia, nên đường đi bắt đầu lại từ trang chính.
  const home=newPlace({...PLACE,view:'home'}),next2=after==='home'?null:newPlace({...PLACE,view:after});move(()=>next2?[home,next2]:[home]);setFeedback(next==='nam'?'Trang đang hiện đồ nam.':'Trang đang hiện đồ nữ.');
 };
 // Sửa một lựa chọn chỉ đúng cho ngày đang xem, hôm sau trang lại tự điền. Bộ đã hẹn nhường chỗ cho gợi ý mới, bấm “Về bộ đã chọn” là quay lại.
 const freshPick=()=>setHeroPick(plan?1:0);
 // Dịp riêng và ngày xa chỉ đúng cho ngày đó, nên không đổi buổi mặc định của những ngày khác.
 const setOccasion=(value:string)=>{const special=clothingEvent(value),base=(special?.base||value) as ClothingOccasion;day.update(book=>noteDay(book,day.day,{o:base,e:special?.id||''}));setHeroPick(!dayBoards.length||dayBoards.some(board=>board.occasion===base&&(board.event||'')===(special?.id||''))?0:1);if(!special&&day.target!=='later')patch({occasion:base});};
 const setWeather=(value:ClothingWeather|'')=>{day.update(book=>noteDay(book,day.day,{w:value}));freshPick();patch({weather:value||'Chưa chọn'});};
 // Vừa chọn “đám cưới” rồi mới đổi sang thứ Bảy: dịp đi theo sang ngày mới, hôm nay trở lại như thường. Ngày mới đã có dự định riêng thì giữ nguyên.
 const changeDay=(date:string)=>{
  if(event&&dayNote.e&&!plan&&!day.book.days[date]?.o&&!boards.some(board=>board.day===date)&&!callOn(date))day.update(book=>noteDay(noteDay(book,day.day,{o:'',e:''}),date,{o:event.base,e:event.id}));
  setHeroPick(0);day.show(date);
 };
 // Bảy ngày để chọn ngay trên bìa, mỗi ngày kèm trời của đúng ngày đó.
 const skyNote=(sky:ClothingSky|null)=>sky?<><SkyMark sky={sky}/>{sky.t}°</>:undefined,days:ClothingChoice[]=Array.from({length:7},(_,index)=>{const date=dayAfter(today,index);return {id:date,title:dayNames(date,today).choice,note:skyNote(day.skyOn(date))};});
 const front=(wearing:ClothingSelection|null)=><ClothingFront who={side} wearing={wearing} catalog={catalog} names={day.names} day={day.day} days={days} event={event} called={called?{title:called.own?'Lịch của bạn: '+called.title:called.title,time:called.time}:null} {...{occasion,styles}} weather={ownSky} sky={day.sky} cityId={day.cityId} style={askStyle} onDay={changeDay} onOccasion={setOccasion} onWeather={setWeather} onCity={day.chooseCity} onStyle={value=>{freshPick();setAskStyle(value);}}/>;
 const header=(title:string,description:string)=><header className="clothing-heading cl-heading"><h2>{title}</h2><p>{description}</p></header>;
 const ownPieces=(wornCatalog(os.personal||[],side) as ClothingPiece[]).filter(p=>p.slot===wardrobeSlot&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id])));
 const referencePieces=(wearerPieces(CLOTHING_PIECES,side) as ClothingPiece[]).slice().sort((a,b)=>Number(!!os.wardrobe[b.id])-Number(!!os.wardrobe[a.id])).filter(p=>p.slot===wardrobeSlot&&p.kind!=='none'&&(wardrobeFilter==='Tất cả'||(wardrobeFilter==='Sẵn sàng'?os.wardrobe[p.id]==='ready':wardrobeFilter==='Đang giặt'?os.wardrobe[p.id]==='laundry':!os.wardrobe[p.id])));
 // Chăm đồ và Nơi cất đồ chỉ đọc lại những gì đã ghi cho từng món.
 const baskets=view==='care'&&!detail&&life.ready?careBaskets({state:os,pieces:wearerPieces(wardrobeOwned(os,catalog),side) as ClothingPiece[],wears:wears||[],today}):null,guideRow=(ids:string[])=>ids.flatMap(id=>publishedGuides.filter(item=>item.id===id)),plainCare=readGuides.filter(item=>item.category==='Chăm đồ'&&!guideHowto(item)),places=clothingStorage(os).locations.length,storeNote=places?places+' chỗ đã ghi':'Treo, ngăn kéo, hộp';
 const switcher=(cls:string)=><button type="button" className={cls} disabled={!life.ready||!!life.conflicts.clothing} aria-label="Chuyển hướng trang Mặc gì" title="Chuyển hướng trang" onClick={()=>setPanel('switcher')}><Layers size={21} aria-hidden="true"/></button>;
 const footer=<footer className="clothing-footer clothing-bold-footer"><BentoDock label="Dock Mặc gì" accent={(!detail&&!(view==='mix'&&mixMode==='rows')&&DOCK_TONE[view])||'amber'} disabled={!life.ready||!!life.conflicts.clothing} current={detail?'':['looks','occasion','palette','care','prepare','guides'].includes(view)?'home':view} onPick={id=>dock(id as ClothingView)} items={[{id:'home',label:'Khám phá',icon:Images},{id:'mix',label:'Phối đồ',icon:Shirt},{id:'capsule',label:'Tủ đồ',icon:Layers},{id:'saved',label:'Đã lưu',icon:Bookmark}]} add={{label:'Thêm món đồ của bạn',onClick:showRoll}}/></footer>;

 return <GarmentPhotos.Provider value={true}><CareWordContext.Provider value={id=>careWord(wardrobeEntry(os,id))}><div ref={page} data-clothing-view={view} data-clothing-detail={detail||undefined} className={'clothing-os'+(os.still?' clothing-still':'')+' clothing-bold cl'} onClickCapture={event=>{tap.current=(event.target as Element).closest?.<HTMLElement>('button,a,summary')||null;touched.current=event.detail>0;}}>
 {!life.ready?<p className="clothing-empty" role="status">Đang mở Mặc gì…</p>:life.conflicts.clothing?<section className="clothing-card"><h2>Chọn bản Mặc gì muốn tiếp tục</h2><LifeSaveStatus group="clothing"/>{draft&&<TextExport title="mac-gi-chua-luu" text={exportText}/>}</section>:<>
 <WorkspaceAlert/>{draft&&<section className="clothing-save-error" role="alert"><strong>Còn thay đổi chưa lưu</strong><p>Giữ trang mở để không mất bản đang chỉnh.</p><div className="clothing-actions"><button className="clothing-primary" onClick={()=>save(draft)}>Thử lưu lại</button><button className="clothing-secondary" onClick={()=>setPanel('export')}>Xuất bản sao</button><button className="clothing-secondary" onClick={()=>setPanel('reload')}>Tải bản mới</button></div></section>}
 {feedback&&<div className="cl-toast"><p className="clothing-feedback" role="status" aria-live="polite">{feedback}</p></div>}
 <div className="cl-trail">{trail.slice(-TRAIL_ALIVE).map(item=>item.n!==here.n?<TrailPage key={item.n} n={item.n} on={false} steps={steps}>{null}</TrailPage>:<TrailPage key={item.n} n={item.n} on steps={steps}>
 {!who?<ClothingWho onPick={next=>pickWearer(next)}/>
  :detail==='look'?<ClothingLookPage key={owner+':'+look.id} look={look} catalog={catalog} wardrobe={os.wardrobe} onlyOwned={os.onlyOwned} pinned={savedLook(look)} worn={chosen(look.selection)} occasion={look.occasions.includes(occasion)?occasion:look.occasions[0]} event={look.go?event:null} sky={sky} trend={trendOfStyle(look.style,side)?.title} onTrend={()=>{const found=trendOfStyle(look.style,side);if(found)showTrend(found.id);}} formulas={(formulasOf(look.selection,catalog) as string[]).map(id=>clothingFormula(id)!)} onFormula={showFormula} wearLabel={day.names.wear} onPin={()=>saveLook(look)} onAsk={extras=>showFriends({title:look.title,selection:look.selection,extras})} wearing={dressed.current.get(look.id)} onWearing={extras=>dressed.current.set(look.id,extras)} onPose={showPose} onHair={showHair} onCard={extras=>showCraft('card',look,extras)} onPrompt={extras=>showCraft('prompt',look,extras)} onWear={extras=>wear(look.title,look.selection,extras)} onUse={extras=>choosePreset(look.title,look.selection,extras)} onHold={startRewear} onCare={piece=>{setCarePiece(piece.id);navigate('care');}} onPiece={piece=>{if(os.wardrobe[piece.id])showPiece(piece);else setWardrobe(piece.id,'ready');}}/>
  :detail==='pose'&&poseShown?<ClothingPosePage key={poseShown.id} pose={poseShown} at={poseRun.at} more={poseRun.ids.length>1} saved={savedPoses.some(pose=>pose.id===poseShown.id)} onSave={()=>savePose(poseShown.id)} onNext={()=>{amend({poseRun:{ids:poseRun.ids,at:(poseRun.at+1)%poseRun.ids.length}});toTop();}} onSend={()=>open({detail:'shot'})}/>
  :detail==='shot'&&poseShown?<ClothingShotPage key={poseShown.id} pose={poseShown}/>
  :detail==='hairs'?<ClothingHairShelf key={side} who={side} filter={hairFilter} onFilter={value=>amend({hairFilter:value})} onOpen={showHair}/>
  :detail==='hair'&&hairShown?<ClothingHairPage key={hairShown.id} hair={hairShown} at={hairRun.at} more={hairRun.ids.length>1} saved={savedHairs.some(hair=>hair.id===hairShown.id)} looks={looksForHair(hairShown,looks,catalog) as ClothingLook[]} catalog={catalog} onSave={()=>saveHair(hairShown.id)} onNext={()=>{amend({hairRun:{ids:hairRun.ids,at:(hairRun.at+1)%hairRun.ids.length}});toTop();}} onBarber={()=>open({detail:'barber'})} onLook={showLook}/>
  :detail==='barber'&&hairShown?<ClothingBarberPage key={hairShown.id} hair={hairShown}/>
  :detail==='card'&&craft?<ClothingLookCardPage key={owner+craft.look.id} {...craft} catalog={catalog} owner={owner} cloud={account.isMember&&life.consent.clothing}/>
  :detail==='prompt'&&craft&&craftFit?<ClothingPromptPage key={owner+craft.look.id} {...craft} catalog={catalog} poses={posesFor(craftFit).map(({pose})=>pose)} hairs={hairFor({...craftFit,style:craft.look.style,branch:craft.look.branch||''}).map(({hair})=>hair)}/>
  :detail==='draw'&&drawn&&drawnFit?<ClothingDrawPage key={owner+side} drawn={drawn.cards} turn={drawn.turn} t={sky.t} catalog={catalog} worn={chosen(drawn.cards.look.selection)} wearLabel={day.names.wear} onAgain={drawAgain} onWear={()=>wear(drawn.cards.look.title,drawn.cards.look.selection,drawn.cards.look.extras)} onLook={()=>showLook(drawn.cards.look)} onPose={()=>showPose(posesFor(drawnFit).map(({pose})=>pose.id),drawn.cards.pose.pose.id)} onHair={()=>showHair(hairFor({...drawnFit,style:drawn.cards.look.style,branch:drawn.cards.look.branch||''}).map(({hair})=>hair.id),drawn.cards.hair.hair.id)}/>
  :detail==='trend'&&trendShown?<ClothingTrendPage key={owner+side+trendShown.id} trend={trendShown} who={side} looks={looks} catalog={catalog} wardrobe={os.wardrobe} personal={os.personal||[]} pins={pins} onPin={pin} onLook={showLook} onPiece={showPiece} onExtra={showExtra} onStyle={()=>tryTrend(trendShown)} guide={publishedGuides.find(item=>item.id===trendShown.guide)||null} onGuide={showGuide} onNext={showTrend}/>
  :detail==='week'?<ClothingWeekHabits key={owner+side} who={side} week={habits||{o:guessWeek((weekday:number)=>usualOccasion(day.book,boards,dayAfter(today,(weekday-weekdayOf(today)+7)%7)),os.occasion),ride:false}} first={!habits} uniform={uniform?.selection||null} base={uniform?.occasion||occasion} catalog={closet} wardrobe={os.wardrobe} onSave={(week,dress)=>{if(fillWeek({week,dress}))back({top:0},true);}}/>
  :detail==='roll'?<ClothingRoll key={owner+side} who={side} slot={wardrobeSlot} pieces={rollPieces} wardrobe={os.wardrobe} onSlot={slot=>amend({wardrobeSlot:slot})} onToggle={rollToggle} onColour={rollColour} onPhoto={()=>showSnap()} onExtra={setExtraOwn}/>
  :detail==='snap'?<ClothingSnap key={owner+side+(snap.edit?.id||'')} who={side} group={{top:'ao',bottom:'quan',layer:'khoac',shoes:'giay',bag:'tui'}[wardrobeSlot]} cloud={account.isMember&&life.consent.clothing} left={PERSONAL_LIMIT-(os.personal||[]).length+(snap.edit?1:0)} host={host} edit={snap.edit} fixed={!!snap.edit&&itemInUse(snap.edit.id)} trial={snap.trial} onSave={snap.trial?trySnap:saveSnap} onDone={leaveSnap} onPlain={()=>{back();openItem();}}/>
  :detail==='guide'?<ClothingGuidePage guide={guide} goes={TRY_GUIDES.includes(guide.id)?'Thử với tủ của mình':TRIP_GUIDES.includes(guide.id)?'Xếp vali gọn':guide.id==='do-do'||guide.id==='do-chan'?'Ghi vào thẻ số đo':undefined} who={side} catalog={catalog} onUse={()=>TRY_GUIDES.includes(guide.id)?showBuy():TRIP_GUIDES.includes(guide.id)?showTrip():guide.id==='do-do'||guide.id==='do-chan'?showSize(guide.id==='do-chan'?'giay':'ao'):navigate(guide.target)} onTry={choosePreset}/>
  :detail==='compare'?<ClothingComparePage key={owner} who={side} looks={compared} catalog={catalog} wardrobe={wardrobe} onUse={look=>choosePreset(look.title,look.selection)} onAsk={([a,b])=>showFriends({title:a.title,selection:a.selection,extras:a.extras},{title:b.title,selection:b.selection,extras:b.extras})}/>
  :detail==='buy'&&trial?<ClothingTryPage key={owner+side} who={side} trial={trial} catalog={wearerPieces(catalog,side) as ClothingPiece[]} wardrobe={wardrobe} wears={wears||[]} looks={looks} kept={trialKept} onTrial={next=>{trialPhoto.current=null;setTrialKept('');setTrial(next);}} onSnap={()=>showSnap()} onRoll={showRoll} onKeep={keepTrial} onBought={piece=>void boughtTrial(piece)} onTwin={showPiece} guide={publishedGuides.find(item=>item.id==='do-cu')?.title||''} onGuide={()=>{const item=publishedGuides.find(row=>row.id==='do-cu');if(item)showGuide(item);}} hue={hue} onHue={showHue} onSize={showSize}/>
  :detail==='pack'?<ClothingTripPage key={owner+side} draft={tripDraft} onDraft={setTripDraft} who={side} today={today} cityId={day.cityId} catalog={closet} wardrobe={os.wardrobe} looks={looks} onRoll={showRoll} onPack={packUp} onLook={(title,selection)=>showLook(outfitLook(selection,title,'vali-'+outfitKey(selection),[],{looks,catalog,occasion:'Di chuyển',event:null,who:side}))}/>
  :detail==='tet'?<ClothingTetPage key={owner+side} tet={tet} catalog={catalog} onRoll={showRoll} onChoose={chooseDay} onTune={openBoard} onSort={showSort} onGroup={()=>showGroup()} onTrip={()=>showTrip({name:'Về quê ăn Tết',...tet.trip(),sky:tetClimate(tet.place)})}/>
  :detail==='sort'?<ClothingSortPage key={owner+side} who={side} tet={tet.season.open} today={today} note={day.book.sort} catalog={closet} wardrobe={wardrobe} entries={os.entries} boards={boards} wears={wears} looks={looks} t={sky.t} dayLabel={date=>tetDay(date)?.label.replace('Mùng','mùng')||dayNames(date,today).low} onNote={change=>day.update(book=>({...book,sort:change(book.sort as ClothingSortNote)}))} onRepair={repairPiece} onOffer={offerFor} onBook={bookOffers} onGive={giveAway} onUndo={undoSort} lost={list=>keptWith(list).length} onFix={(fix,piece)=>{const problem=CLOTHING_RESCUE.find(item=>item.title===fix);if(problem)showRescue(problem.id);else openWardrobe(piece.id);}} canFix={fix=>CLOTHING_RESCUE.some(item=>item.title===fix)} onLook={offer=>showLook(outfitLook(offer.selection,offer.title,'don-'+offer.piece,[],{looks,catalog,occasion:whenOn(offer.day).occasion,event:whenOn(offer.day).event,who:side}))} onRoll={showRoll}/>
  :detail==='group'?<ClothingGroupPage key={owner+side} who={side} tet={tet.season.open} note={day.book.group} start={groupStart} palettes={wearerPalettes(side) as ClothingPalette[]} catalog={catalog} closet={closet} wardrobe={wardrobe} owner={owner} cloud={account.isMember&&life.consent.clothing} onNote={group=>day.update(book=>({...book,group}))} onMine={mineFor} onLook={outfit=>showLook(outfitLook(outfit.selection,outfit.title,'anh-'+outfitKey(outfit.selection),[],{looks,catalog,occasion:'Đi chơi',event:null,who:side}))} onRoll={showRoll}/>
  :detail==='formula'?<ClothingFormulaPage formula={formula} who={side} catalog={catalog} outfits={formulaFound.outfits} sample={formulaFound.sample} empty={!Object.keys(wardrobe).length} still={os.still} guide={formula.guide?publishedGuides.find(item=>item.id===formula.guide):undefined} onGuide={showGuide} onLook={outfit=>showLook(outfitLook(outfit.selection,outfit.title,'ct-'+formula.id,[],{looks,catalog,occasion:outfit.occasion as ClothingOccasion,event:null,who:side}))} onNext={showFormula}/>
  :detail==='copy'?<ClothingCopyPage key={owner+side} who={side} shot={copyShot} closet={closet} wardrobe={wardrobe} complete={copyFill} onShot={setCopyShot} onLook={selection=>showLook(outfitLook(selection,outfitName(selection,catalog) as string,'anh-'+outfitKey(selection),[],{looks,catalog,occasion,event:null,who:side}))} onBuy={(kindId,colour)=>showBuy({kindId,colour})} onRoll={showRoll}/>
  :detail==='hue'?<ClothingHuePage key={owner+side} who={side} hue={hue} closet={closet} wardrobe={wardrobe} still={os.still} onSave={choices=>day.update(book=>({...book,hue:{d:today,c:choices}}))} onUse={use=>day.update(book=>book.hue?{...book,hue:{d:book.hue.d,c:book.hue.c,...(use?{}:{off:1 as const})}}:book)} onClear={()=>day.update(book=>{const next={...book};delete next.hue;return next;})} onPiece={showPiece}/>
  :detail==='size'?<ClothingSizePage key={owner+sizeStart} start={sizeStart} card={day.book.fit||null} onSave={(type,row)=>day.update(book=>{const fit={...book.fit,[type]:row};if(!Object.keys(row).length)delete fit[type];const next={...book,fit};if(!Object.keys(fit).length)delete (next as {fit?:unknown}).fit;return next;})} guide={type=>sizeGuide(type)?.title||''} onGuide={type=>{const item=sizeGuide(type);if(item)showGuide(item);}}/>
  :detail==='issue'?<ClothingIssueReader key={owner+side+issueShown.id} issue={issueShown} when={issueShown.id===issues.now.id?'Tuần này, '+issueDates(issues.monday,issues.sunday):issueShown.id===issues.next.id?'Số tuần sau':issues.past.some(item=>item.id===issueShown.id)?'Số đã ra':'Một số của Lookbook'} who={side} looks={looks} catalog={catalog} own={issueOwn} worn={!!issueOwn&&chosen(issueOwn.selection)} wearLabel={day.names.wear} page={issueOpen.page} still={os.still} next={issueShown.id===issues.now.id?issues.next:null} onPage={page=>amend({issueOpen:{id:issueShown.id,page}})} onLook={showLook} onFormula={showFormula} onGuide={id=>{const item=publishedGuides.find(row=>row.id===id);if(item)showGuide(item);}} onWear={own=>wear(own.title,own.selection)} onOwn={showIssueOwn} onRoll={showRoll} onNext={id=>showIssue(id)}/>
  :detail==='month'&&monthly?<ClothingMonthPage key={owner+side} month={monthly.month} months={wornMonths({log:day.book.log,boards,wears,today})} today={today} days={monthly.days} story={monthly.story} catalog={catalog} owner={owner} cloud={account.isMember&&life.consent.clothing} onMonth={month=>amend({monthPick:month})} onLook={(selection,when)=>showLook(outfitLook(selection,outfitName(selection,catalog) as string,'mac-'+outfitKey(selection),[],{looks,catalog,occasion:(when||os.occasion) as ClothingOccasion,event:null,who:side}))} onChoose={()=>navigate('home')}/>
  :detail==='store'?<><ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerStorageView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={showLabelGuide} onAddItem={()=>showSnap()} onExitGuardChange={registerStorageGuard}/>
   <div className="cl-line"><h2>Làm theo hình</h2></div><ClothingHowtoShelf who={side} guides={guideRow(STORE_GUIDES)} onOpen={showGuide}/>
   <details className="cl-fold" open={modelOpen} onToggle={event=>setModelOpen(event.currentTarget.open)}><summary><Boxes size={20} strokeWidth={2.1}/><span>Tủ 3D để tập sắp xếp<small>Mở cửa tủ, treo hay gấp, cất hộp trái mùa</small></span><ChevronDown size={20} strokeWidth={2.1}/></summary>{modelOpen&&<ClothingWardrobeModel onCare={openWardrobe} key={owner} catalog={closet} wardrobe={wardrobe} still={os.still} onAdd={()=>showSnap()} onCloset={()=>navigate('capsule')} onState={setWardrobe} onGuideTool={(target,seed)=>target==='season'?openStorage({kind:'location',id:'new-closed-box',seed}):target==='putaway'?openStorage({kind:'putaway',id:''}):target==='label'?navigate('care'):navigate(target==='mix'?'mix':'capsule')} onUse={piece=>{choosePiece(piece.slot,piece.id);navigate('mix');}}/>}</details></>
  :detail==='rescue'?<ClothingRescuePage key={owner+side+rescueStart} who={side} start={rescueStart} swap={rescueSwap} onSwap={(slot,id)=>{swapPlan(slot,id);back({},true);}} guide={id=>publishedGuides.find(item=>item.id===id)} onGuide={showGuide} onDone={()=>back()}/>
  :detail==='friends'&&friends?<ClothingFriendsPage key={owner+side} {...friends} options={picks.slice(0,6).map(({title,selection,board,look:known})=>({title,selection,extras:board?board.extras:known.extras}))} catalog={catalog} owner={owner} cloud={account.isMember&&life.consent.clothing}/>
  :detail==='rewear'?<ClothingRewearPage key={owner} who={side} looks={looks} catalog={closet} wardrobe={wardrobe} boards={album} slot={rewearSlot} selectedId={rewearPiece} tab={rewearTab} onlyOwned={os.onlyOwned} message={rewearMessage} onSlot={slot=>amend({rewearSlot:slot,rewearPiece:'',rewearTab:'looks',rewearMessage:''})} onPick={id=>amend({rewearPiece:id,rewearMessage:'',...(id.startsWith('own-')?{rewearTab:'boards' as const}:{})})} onTab={tab=>amend({rewearTab:tab})} onUsePiece={startRewear} onUseLook={look=>choosePreset(look.title,look.selection,look.extras)} onOpenBoard={openBoard} onCare={piece=>{setCarePiece(piece.id);navigate('care');}}/>
  :view==='home'?<ClothingNow key={owner+side} who={side} pick={featured} plan={plan} names={day.names} ahead={day.target!=='today'} tet={!!tetDay(day.day)} event={event} total={picks.length} matched={exact.length} others={others} worn={plan?.wornOn===today&&day.target==='today'} saved={savedLook(featured.look)} missing={missingParts} occasion={occasion} catalog={catalog} closet={closet} wardrobe={wardrobe} front={front} explain={explain} rate={rate} extras={homeExtras}
   tools={<><button type="button" className="clothing-round" aria-label="Tìm outfit và cẩm nang" onClick={()=>{setQuery('');setPanel('search');}}><Search size={21}/></button>{switcher('clothing-round')}</>}
   fix={planFix} tonight={plan&&day.target==='tomorrow'?{items:tonightList({selection:plan.selection,catalog,sky,event:clothingEvent(plan.event)}) as string[],checked:day.book.tonight.day===day.day?day.book.tonight.items:[]}:null} earlier={evening} mixing={os.mixEntered&&!currentSaved?{name:os.name.trim()||'Bản phối của mình',selection:os.selection,count:pieces.length}:null}
   onOccasion={setOccasion} onNext={()=>setHeroPick(value=>value+1)} onPlan={()=>setHeroPick(0)} onOpen={outfit=>showLook(outfit.look)} onSave={()=>saveLook(featured.look)} onWear={wear} onWorn={markWorn} onWeek={()=>{setSavedTab('boards');navigate('saved');}} onSwap={swapPlan} onWash={washPiece} onClose={()=>day.update(book=>({...book,closed:today}))} onSkip={skipDay} onTonight={item=>day.update(book=>({...book,tonight:{day:day.day,items:toggle(book.tonight.day===day.day?book.tonight.items:[],item)}}))}
   onTune={(title,selection)=>choosePreset(title||'Bộ vừa đổi',selection)} onKeep={keepSelection} onMix={()=>navigate('mix')} onRoll={showRoll} onAll={()=>navigate('occasion')} issue={issues.now} onCorner={openCorner} onWho={()=>pickWearer(otherWearer(side) as ClothingWearer)}/>
 :view==='occasion'?<ClothingAsk key={owner} who={side} event={event} occasion={occasion} exact={exact} near={near} boards={album} catalog={catalog} items={event?.checks||currentOccasion.checks} checked={event?eventChecks:checks[occasion]||[]} names={day.names} guide={publishedGuides.find(item=>item.id===(event?event.guide:clothingOccasionMinute(occasion)?.guide))||null} onTrip={()=>showTrip()} front={front} isWorn={chosen} isSaved={outfit=>savedLook(outfit.look)} onAnyStyle={()=>setAskStyle('Tất cả')} onOpen={outfit=>showLook(outfit.look)} onWear={wear} onTune={choosePreset} onSave={outfit=>saveLook(outfit.look)} onBoard={openBoard} onCheck={item=>{if(event)day.update(book=>({...book,event:{day:day.day,id:event.id,items:toggle(eventChecks,item)}}));else tick(occasion,item);}} onPrepare={()=>navigate('prepare')} onGuide={id=>{const entry=publishedGuides.find(guide=>guide.id===id);if(entry)showGuide(entry);}}/>
 :view==='mix'?<ClothingStudio key={owner} open={mixOpen} ideas={ownIdeas} start={mixStart} tuck={mixTuck?.pair===tuckPair?mixTuck.value:null} onTuck={value=>setMixTuck({pair:tuckPair,value})} onRoll={showRoll} onTry={item=>commitSelection(item.title,item.selection,undefined,item.extras)} extras={mixExtras} extraRows={mixRows} extraSay={extrasAdvice(mixExtras.list,{selection:os.selection,catalog,occasion:os.occasion,sky})} onExtras={changeExtras} who={side} mode={mixMode} slot={mixSlot} selection={os.selection} catalog={catalog} closet={closet} wardrobe={os.wardrobe} locked={os.locked} onlyOwned={os.onlyOwned} still={os.still} name={os.name} occasion={os.occasion} day={os.planDay} note={os.note} layout={mixLayout} message={remixMessage} kept={currentSaved&&!savedTwin?.auto} full={!savedTwin&&roomy().length>=CLOTHING_BOARD_LIMIT} onMode={setMixMode} onSlot={setMixSlot} onPick={choosePiece} onLock={slot=>{setRemixMessage('');patch({locked:toggle(os.locked,slot) as ClothingSlot[]});}} onShuffle={shuffle} onRestore={restoreMix} onOwned={value=>{setRemixMessage('');patch({onlyOwned:value});}} onName={value=>patch({name:value,mixEntered:true})} onOccasion={value=>patch({occasion:value})} onDay={value=>patch({planDay:value,mixEntered:true})} onNote={value=>patch({note:value,mixEntered:true})} onLayout={setMixLayout} onKeep={keepBoard} onSaved={()=>{resetSavedFilters();setSavedTab('boards');navigate('saved');}} onPhoto={showCopy} onCard={ready?()=>showCraft('card',outfitLook(os.selection,os.name.trim()||outfitName(os.selection,catalog) as string,'phoi-'+outfitKey(os.selection),[],{looks,catalog,occasion:os.occasion,event:null,who:side,extras:mixExtras.list}),mixExtras.list):undefined}/>
 :view==='palette'?<><ClothingTones key={owner} who={side} palettes={wearerPalettes(side) as ClothingPalette[]} selectedId={paletteId} looks={looks} catalog={closet} wardrobe={wardrobe} onSelect={setPaletteId} onLook={showLook} onUse={piece=>startRewear(piece,setFeedback)} onCloset={showPiece}/><button type="button" className="cl-go" onClick={showHue}>{hue?<span className="cl-hue-mini" aria-hidden="true">{hue.c.slice(0,4).map((choice,round)=><HueSwatch key={round} colours={hueOf(round,choice)}/>)}</span>:<Palette size={20} strokeWidth={2.1}/>}<span>{hue?'Bảng màu của bạn':'Màu hợp với bạn'}<small>{hue?hueSay(hue.c):'Tám lượt chọn là có bảng màu riêng'}</small></span><ChevronRight size={19} strokeWidth={2.1}/></button><button type="button" className="cl-go" onClick={()=>showGroup(paletteId)}><Camera size={20} strokeWidth={2.1}/><span>Hẹn màu chụp ảnh<small>Chia sẵn ai mặc màu gì, gửi một tấm vào nhóm</small></span><ChevronRight size={19} strokeWidth={2.1}/></button></>
 :view==='capsule'&&extrasOpen?<ClothingExtraRail key={owner+side+':pk:'+extraFocus} who={side} start={extraFocus} looks={looks} catalog={catalog} wardrobe={os.wardrobe} still={os.still} onSlot={slot=>amend({extrasOpen:false,wardrobeSlot:slot,wardrobeFilter:'Tất cả'})} onSearch={()=>{setQuery('');setPanel('search');}} onState={setExtraOwn} onLook={showLook} onTry={tryExtra}/>
 :view==='capsule'?<ClothingRail key={owner+':'+wardrobeFocus} who={side} start={wardrobeFocus} slot={wardrobeSlot} filter={wardrobeFilter} pieces={[...ownPieces,...referencePieces]} catalog={closet} wardrobe={wardrobe} looks={looks} boards={album} still={os.still} own={(os.personal||[]).length} combos={combos.total} placement={id=>clothingPlacementLabel(os,id)} care={id=>{if(!wardrobeEntry(os,id))return '';const text=wardrobeEntryLabel(os,id);return ['Sẵn sàng theo bạn ghi','Chưa ghi tình trạng','Mẫu tham khảo','Chưa rõ bước chăm','Chưa ghi việc chăm còn lại'].includes(text)?'Nhãn và chăm đồ':text;}} onExtras={()=>amend({extrasOpen:true,extraFocus:''})} onSlot={slot=>amend({wardrobeSlot:slot})} onFilter={value=>amend({wardrobeFilter:value})} onSearch={()=>{setQuery('');setPanel('search');}} onAdd={showRoll} onUse={piece=>startRewear(piece,setFeedback)} onState={setWardrobe} onWashed={finishWash} onlyWash={onlyWash} onEdit={openItem} onRemove={piece=>{setRemoveItem(piece);setPanel('delete-piece');}} onDetail={openWardrobe} onPair={(piece,other)=>choosePreset('Phối với '+piece.name.toLowerCase(),[piece,other].reduce((next,item)=>swapClothingPiece(next,item.slot,item.id,catalog) as ClothingSelection,os.selection))} onLook={showLook} onBoard={openBoard} onMix={()=>{patch({onlyOwned:true});navigate('mix');}} onLaundry={()=>onOpen('laundry')}>
  {forgotten.length>0&&<><div className="cl-line"><h2>Lâu rồi chưa mặc</h2></div><div className="cl-shelf is-idle">{forgotten.map((item,index)=><button type="button" key={item.piece.id} data-tone={(['peach','sky','pink','lime'] as const)[index]} aria-label={item.piece.name+', '+item.text.toLowerCase()+'. Xem bộ ghép sẵn'} onClick={()=>showLook(forgottenLook(item))}><OutfitFit selection={item.selection} catalog={catalog} bag={false}/><strong>{(garmentShort(item.piece) as string).replace(/^./,letter=>letter.toUpperCase())}</strong><small>{item.text}</small></button>)}</div></>}
  <div className="cl-corners cl-closet-tiles" role="group" aria-label="Việc với tủ đồ">
   <button type="button" data-tone="mint" onClick={showStore}><Archive size={22} strokeWidth={2} aria-hidden="true"/><strong>Nơi cất đồ</strong><small>{storeNote}</small></button>
   <button type="button" data-tone="card" onClick={showSort}><PackageOpen size={22} strokeWidth={2} aria-hidden="true"/><strong>{tet.season.open?'Dọn tủ đón Tết':'Dọn tủ'}</strong><small>Mặc tiếp hay cho đi</small></button>
   <button type="button" data-tone="card" onClick={()=>showBuy()}><ShoppingBag size={22} strokeWidth={2} aria-hidden="true"/><strong>Có nên mua?</strong><small>Ghép thử với tủ</small></button>
   <button type="button" data-tone="card" onClick={()=>showSize()}><Ruler size={22} strokeWidth={2} aria-hidden="true"/><strong>Thẻ số đo</strong><small>So với bảng size</small></button>
   <button type="button" data-tone="card" onClick={()=>showTrip()}><Luggage size={22} strokeWidth={2} aria-hidden="true"/><strong>Vali gọn</strong><small>Ít món, đủ bộ</small></button>
   <button type="button" data-tone="card" aria-label="Tìm cách mặc lại một món trong Tủ đồ" onClick={showRewear}><Shirt size={22} strokeWidth={2} aria-hidden="true"/><strong>Giữ một món</strong><small>Tìm bộ mặc lại</small></button>
  </div>
 </ClothingRail>
 :view==='saved'?<>{tet.season.open&&<ClothingTetCard tet={tet} onOpen={showTet}/>}{monthly?.due&&monthCard}<ClothingWeek key={owner} today={today} boards={boards} catalog={catalog} wardrobe={os.wardrobe} outlook={outlook} choices={[...whenChoices(),...(uniform?[uniformChoice]:[]),restChoice]} plan={weekPlan} onOpen={openBoard} onPlan={planBoard} onChoose={chooseDay} onWorn={markWorn} onWash={piece=>{setWardrobe(piece.id,'laundry');}}/>{!monthly?.due&&monthCard}{undoBoard&&<div className="clothing-undo" role="status"><span>Đã bỏ “{undoBoard.name}”.</span><button onClick={()=>{if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Chưa đủ chỗ để khôi phục. Bản vừa bỏ vẫn được giữ ở đây.');return;}if(patch({boards:[undoBoard,...os.boards.filter(b=>b.id!==undoBoard.id)]}))setUndoBoard(null);}}><RotateCcw size={15}/>Hoàn tác</button></div>}<PoseRail title="Dáng đã lưu" count={savedPoses.length+' dáng'} poses={savedPoses.map(pose=>({pose,why:pose.shot?LEVEL_WORDS[pose.shot.level].replace(/^m/,'M'):'Chụp một mình'}))} onOpen={id=>showPose(savedPoses.map(pose=>pose.id),id)}/><HairRail title="Kiểu tóc đã lưu" count={savedHairs.length+' kiểu'} hairs={savedHairs.map(hair=>({hair,why:hair.wears}))} onOpen={id=>showHair(savedHairs.map(hair=>hair.id),id)}/><ClothingAlbum tab={savedTab} boards={album} shown={savedBoards} pins={pins} looks={looks} apart={os.boards.filter(board=>!board.week).length-album.length} other={side==='nam'?'đồ nữ':'đồ nam'} onOther={()=>pickWearer(otherWearer(side) as ClothingWearer,'saved')} catalog={catalog} query={savedQuery} occasion={savedOccasion} sort={savedSort} undated={savedDateScope==='undated'} onTab={setSavedTab} onQuery={setSavedQuery} onOccasion={setSavedOccasion} onSort={setSavedSort} onUndated={value=>setSavedDateScope(value?'undated':'all')} onReset={resetSavedFilters} onOpen={openBoard} onPlan={planBoard} onRemove={board=>{setRemoveBoard(board);setPanel('delete');}} onLook={showLook} onUnpin={pin} onMix={()=>navigate('mix')} onLooks={()=>navigate('looks')} onExport={()=>setPanel('export')}/></>
 :view==='looks'?<><ClothingIssueStand week={issues} who={side} looks={looks} catalog={catalog} own={issueOwn} onOpen={id=>showIssue(id)} onLook={showLook} onOwn={()=>issueOwn&&showIssueOwn(issueOwn)}/>
  <div className="cl-switcher cl-look-tabs" role="group" aria-label="Xem Lookbook theo cách nào"><button type="button" aria-pressed={looksTab==='hot'} onClick={()=>setLooksTab('hot')}>Đang hot</button><button type="button" aria-pressed={looksTab==='deck'} onClick={()=>setLooksTab('deck')}>Quẹt chọn gu</button><button type="button" aria-pressed={looksTab==='all'} onClick={()=>setLooksTab('all')}>Cả {looks.length} bộ</button></div>
  {looksTab==='hot'?<ClothingTrends key={owner+side} who={side} looks={looks} catalog={catalog} wardrobe={os.wardrobe} onOpen={showTrend} onExtra={showExtra} onHair={showHair} onHairs={showHairs} onDraw={showDraw}/>:looksTab==='deck'?<ClothingDeck key={owner+side} looks={looks} today={today} catalog={catalog} pins={pins} still={os.still} onPin={pin} onOpen={showLook}/>:<section className="cl-library">
  <div className="clothing-search-row"><label className="clothing-search"><Search size={18}/><input aria-label="Tìm outfit" placeholder="Denim, đi làm, xanh…" value={libraryQuery} onChange={e=>setLibraryQuery(e.target.value)}/></label>{switcher('clothing-page-switch')}</div>
  <div className="cl-chips" role="group" aria-label="Lọc outfit theo dịp">{['Tất cả',...CLOTHING_OCCASIONS.map(o=>o.id)].map(o=><button type="button" key={o} aria-pressed={filterOccasion===o} onClick={()=>setFilterOccasion(o)}>{o}</button>)}</div>
  <div className="cl-filter-line"><ClothingPick small label="Lọc outfit theo gu" value={style} choices={styleChoices('Mọi gu',looks,catalog)} say={style==='Tất cả'?'Mọi gu':'Gu '+styleWord(style)} tone="card" onChange={setStyle}/><button type="button" className="cl-pill" aria-pressed={onlyPinned} onClick={()=>setOnlyPinned(!onlyPinned)}><Bookmark size={17} strokeWidth={2.1} fill={onlyPinned?'currentColor':'none'}/>Đã ghim</button></div>
  <ClothingCompareTray looks={compared} message={compareMessage} onRemove={comparePick} onOpen={showCompare}/>
  {filtered.length?<ClothingLookCards key={[filterOccasion,style,onlyPinned,libraryQuery].join()} looks={filtered} catalog={catalog} pins={os.pins} compare={compareIds} onOpen={showLook} onPin={pin} onCompare={comparePick}/>:<div className="cl-blank-state"><Search size={26} strokeWidth={1.9}/><p>Chưa có bộ phù hợp. Thử ít từ khóa hơn hoặc đổi bộ lọc.</p><button type="button" className="cl-button is-card" onClick={resetFilters}>Xem tất cả</button></div>}</section>}</>
 :view==='prepare'?<ClothingReadyPage key={owner} selection={departing?.selection||os.selection} catalog={catalog} wardrobe={os.wardrobe} mixEntered={!!departing||os.mixEntered} name={departing?.name||os.name} occasion={departing?boardWhen(departing):os.occasion} day={departing?.day||os.planDay} items={CLOTHING_PREPARE} checked={prepChecks} onMix={()=>departing?openBoard(departing):navigate('mix')} onReplace={replaceDeparturePiece} onCare={careDeparturePiece} onCheck={item=>tick('prepare',item)} onReset={()=>patch({checks:{...checks,prepare:[]}})} onRescue={()=>showRescue()} onTrip={()=>showTrip()} onPack={()=>onOpen('pack')} onCalendar={()=>onOpen('calendar')}/>
 :<div className={'clothing-main clothing-view-'+view}>
 {view==='care'&&<>
  {baskets&&<ClothingCareDesk key={owner+side} baskets={baskets} active={basketAt||busiestBasket(baskets)} owned={baskets[2].items.length+baskets[2].rest.length} disabled={!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} said={careFeedback} canUndo={!!careUndo} onBasket={id=>{setBasketAt(id);setCareUndo(null);setCareFeedback('');}} onAdd={piece=>tendCare([piece],basketAt||busiestBasket(baskets),true)} onDone={items=>tendCare(items,basketAt||busiestBasket(baskets),false)} onPiece={piece=>openWardrobe(piece.id)} onUndo={undoTend} onRoll={showRoll}/>}
  <div className="cl-line"><h2>Làm theo hình</h2></div><ClothingHowtoShelf who={side} guides={guideRow(BASKET_GUIDES[baskets?basketAt||busiestBasket(baskets):'wash'])} onOpen={showGuide}/>
  <div className="cl-corners cl-care-tiles" role="group" aria-label="Việc đi cùng chăm đồ">
   <button type="button" data-tone="card" onClick={()=>showRescue()}><LifeBuoy size={22} strokeWidth={2} aria-hidden="true"/><strong>Cứu nguy</strong><small>Ngay trước giờ đi</small></button>
   <ClothingStorageWorkspace resume={pendingStorageResume.current} onResumeHandled={()=>{pendingStorageResume.current=null;}} onCaptureView={registerPutawayView} onRelated={onWardrobeRelated} sessionKey={owner} initial={storageLaunch} onHandled={()=>setStorageLaunch(null)} onGarment={openWardrobe} key={owner} compact state={os} catalog={catalog} disabled={!life.ready||!!life.conflicts.clothing||!!life.recovery?.clothing||!!draft} onCommit={saveStorage} onGuide={showLabelGuide} onAddItem={()=>showSnap()} onExitGuardChange={registerPutawayGuard}/>
   <button type="button" data-tone="card" onClick={showStore}><Boxes size={22} strokeWidth={2} aria-hidden="true"/><strong>Nơi cất đồ</strong><small>{storeNote}</small></button>
   <button type="button" data-tone="card" onClick={()=>onOpen('laundry')}><WashingMachine size={22} strokeWidth={2} aria-hidden="true"/><strong>Mở Giặt đồ</strong><small>Phân loại, hẹn giờ</small></button>
  </div>
  <details className="cl-fold cl-care-more" open={careMore||!!os.care?.drafts.length} onToggle={event=>setCareMore(event.currentTarget.open)}><summary><Tags size={20} strokeWidth={2.1}/><span>Nhãn, thiết bị và sổ tay<small>Tra từng món, ghi bàn ủi, đọc nhãn</small></span><ChevronDown size={20} strokeWidth={2.1}/></summary><div>
   <WardrobeCareHub resume={pendingCareResume.current} onResumeHandled={()=>{pendingCareResume.current=null;}} onCaptureView={registerCareView} onNote={onWardrobeNote} key={owner} initial={wardrobeLaunch} onHandled={()=>setWardrobeLaunch(null)} onStorage={openStorage} onLaundry={onWardrobeLaundry} onExitGuardChange={registerWardrobeGuard} disabled={!!draft}/>
   <ClothingCareFolds entries={CLOTHING_CARE} selectedId={care} guides={publishedGuides} onGroup={setCare} onGuide={showGuide}/>
   {plainCare.length>0&&<ClothingGuideRows guides={plainCare} onOpen={showGuide}/>}
  </div></details>
 </>}
 {view==='guides'&&<>
  {header('Cẩm nang','Bài nào cũng làm theo được ngay, mỗi bước một hình.')}
  <div className="clothing-search-row"><label className="clothing-search"><Search size={18}/><input aria-label="Tìm cẩm nang Mặc gì" placeholder="Đồ len, dress code, mặc lại…" value={guideQuery} onChange={e=>setGuideQuery(e.target.value)}/></label>{switcher('clothing-page-switch')}</div>
  <div className="cl-chips" role="group" aria-label="Lọc cẩm nang">{['Tất cả',...[...new Set([...GUIDE_ORDER,...readGuides.map(g=>g.category)])].filter(c=>readGuides.some(g=>g.category===c))].map(c=><button type="button" key={c} aria-pressed={guideCategory===c} onClick={()=>amend({guideCategory:c})}>{c}</button>)}</div>
  {shownFormulas.length>0&&<><div className="cl-line"><h2>Công thức phối</h2><span>{shownFormulas.length} công thức</span></div><ClothingFormulaShelf who={side} items={shownFormulas} onOpen={showFormula} grid={!guideBrowsing}/></>}
  {guideBrowsing?[...new Set([...GUIDE_ORDER,...picturedGuides.map(g=>g.category)])].map(category=>{const rows=picturedGuides.filter(g=>g.category===category);return rows.length>0&&<section key={category} aria-label={category}><div className="cl-line"><h2>{category}</h2><button type="button" className="cl-all" aria-label={'Xem cả '+rows.length+' bài '+category} onClick={()=>open({guideCategory:category})}>{rows.length} bài</button></div><ClothingHowtoShelf who={side} guides={rows} onOpen={showGuide}/></section>;}):<>{(filteredGuides.length>0||!shownFormulas.length)&&<div className="cl-line"><h2>{guideQuery.trim()?'Bài làm theo hình':guideCategory==='Phối đồ'||guideCategory==='Tất cả'?'Làm theo hình':guideCategory}</h2><span>{filteredGuides.length} bài</span></div>}{picturedGuides.length>0&&<ClothingHowtoShelf who={side} guides={picturedGuides} onOpen={showGuide} grid/>}</>}
  {guideBrowsing&&plainGuides.length>0&&<div className="cl-line"><h2>Đọc thêm</h2><span>{plainGuides.length} bài</span></div>}
  {plainGuides.length?<ClothingGuideRows guides={plainGuides} onOpen={showGuide}/>:!filteredGuides.length&&!shownFormulas.length&&<div className="cl-blank-state"><Search size={26} strokeWidth={1.9}/><p>Chưa tìm thấy. Thử từ khóa khác hoặc xem tất cả.</p><button type="button" className="cl-button is-card" onClick={()=>{setGuideQuery('');amend({guideCategory:'Tất cả'});}}>Xem tất cả</button></div>}
  {plainGuides.length>0&&<details className="clothing-sources"><summary>Nguồn tham khảo phong cách</summary><p>Các hướng dẫn có nguồn giữ ngày đọc 03/10/2026; không phải bảng xếp hạng xu hướng theo thời gian thực.</p>{Object.values(CLOTHING_SOURCES).map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.label}<ArrowUpRight size={15}/></a>)}</details>}
 </>}
 </div>}
 </TrailPage>)}</div>
 {who&&detail!=='snap'&&<div className="clothing-save-status cl-pad"><LifeSaveStatus group="clothing"/></div>}
 </>}
 {host&&who&&createPortal(detail==='roll'?<ClothingRollBar who={side} count={rollCount} combos={capsuleCombinations([...readyIds,...Object.keys(wardrobe).filter(id=>wardrobe[id]==='laundry')],closet)} onDone={rollDone}/>:detail==='snap'?null:footer,host)}
 {panel&&<LifeDialog title={panel==='search'?'Tìm trong Mặc gì':panel==='control'?'Trung tâm điều khiển':panel==='switcher'?'Chuyển hướng trang':panel==='replace'?'Thử một bộ khác?':panel==='exit'?'Còn bản chưa lưu':panel==='delete'?'Bỏ bản phối này?':panel==='item'?(editingItem?'Sửa món đồ':'Thêm món của bạn'):panel==='schedule'?'Ngày dự định mặc':panel==='similar'?'Bạn có món nào giống thế này?':panel==='pick-day'?'Chọn bộ cho '+(dayPick===today?'hôm nay':dayPick.split('-').reverse().slice(0,2).join('/')):panel==='delete-piece'?'Bỏ món đồ này?':panel==='reload'?'Tải lại bản trên thiết bị?':'Bản của mình · xem và xuất'} initialFocus={panel==='search'&&here.seek?'panel':panel==='search'||panel==='schedule'?'field':'first-control'} onClose={()=>{setPanel(null);if(panel==='search')amend({panel:null,seek:null});if(panel==='exit')pending.current=null;}}><div className="clothing-sheet" ref={sheet}>
 {panel==='search'&&<ClothingFind query={query} onQuery={setQuery} tet={tet.season.open} who={side} pieces={findable} wardrobe={os.wardrobe} looks={looks} guides={readGuides} apps={CLOTHING_APPS} catalog={catalog} from={here.seek} onSeek={noteSeek} onPiece={showPiece} onExtra={showExtra} onPose={id=>showPose(CLOTHING_POSES.filter(pose=>pose.who===side).map(pose=>pose.id),id)} onHair={id=>showHair(allHair,id)} onLook={showLook} onGuide={showGuide} onApp={openPlace}/>}
 {panel==='control'&&<>
  <div className="clothing-control-grid"><button onClick={onAppearance}>{isDark?<Moon size={25}/>:<Sun size={25}/>}<strong>{isDark?'Giao diện tối':'Giao diện sáng'}</strong><span>Đổi cùng toàn ứng dụng</span></button><button aria-pressed={os.still} onClick={()=>patch({still:!os.still})}><Layers size={25}/><strong>{os.still?'Giảm chuyển động':'Chuyển động nhẹ'}</strong><span>Thay đổi cho Mặc gì</span></button><button onClick={()=>setPanel('export')}><Bookmark size={25}/><strong>Xuất lựa chọn</strong><span>Bản phối, tủ đồ và mục ghim</span></button><button onClick={()=>navigate('saved')}><Heart size={25}/><strong>{pins.length+album.length} mục đã lưu</strong><span>Xem hoặc chọn ngày mặc</span></button></div><LifeSaveStatus group="clothing"/>
 </>}
 {panel==='switcher'&&who&&<ClothingWhoSwitch who={who} onPick={next=>pickWearer(next)}/>}
 {panel==='switcher'&&<ClothingSwitch view={view} meta={{home:'Bộ của hôm nay',occasion:'Gợi ý theo buổi',looks:looks.length+' bộ mẫu',palette:'Ghép theo màu',mix:'Tự ghép một bộ',capsule:rollCount?rollCount+' món':'Chưa có món nào',care:'Giặt, ủi hay sửa',prepare:'Trước khi ra cửa',guides:readGuides.length+' bài, '+CLOTHING_FORMULAS.length+' công thức',saved:pins.length+album.length?pins.length+album.length+' bộ':'Lịch mặc bảy ngày'}} onOpen={dock}/>}
 {panel==='switcher'&&<div className="cl-switches is-sheet"><label className="cl-switch"><span>Giảm chuyển động<small>Chỉ áp dụng trong Mặc gì</small></span><input type="checkbox" role="switch" checked={os.still} onChange={event=>patch({still:event.target.checked})}/></label></div>}
 {panel==='similar'&&similar&&<ClothingSimilar pieces={similar.pieces} picked={similar.picked} when={day.names.low} onToggle={id=>setSimilar({...similar,picked:toggle(similar.picked,id)})} onKeep={()=>commitWear(similar.title,similar.selection,similar.picked,similar.pieces.filter(piece=>!similar.picked.includes(piece.id)).map(piece=>piece.id),similar.extras)} onSkip={()=>commitWear(similar.title,similar.selection,[],similar.pieces.map(piece=>piece.id),similar.extras)}/>}
 {panel==='schedule'&&scheduleBoard&&<div className="clothing-plan-form"><h3>{scheduleBoard.name}</h3><label>Ngày bạn muốn mặc<input autoFocus type="date" value={scheduleBoard.day} onChange={e=>{setScheduleBoard({...scheduleBoard,day:e.target.value});setScheduleError('');}}/></label><p className="clothing-caption">Chỉ ghi kế hoạch trong Mặc gì, không tự tạo sự kiện hay thông báo.</p>{scheduleError&&<p className="clothing-plan-error" role="alert">{scheduleError}</p>}<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Để sau</button><button className="clothing-primary" onClick={saveBoardDay}>Lưu ngày mặc<Check size={17}/></button><button className="clothing-secondary" onClick={()=>{setScheduleBoard({...scheduleBoard,day:''});setScheduleError('');}}>Không đặt ngày</button></div></div>}
 {panel==='pick-day'&&<ClothingDayPicker boards={album} own={ownFor(dayPick)} when={whenOn(dayPick).event?.title||whenOn(dayPick).occasion} looks={looks} catalog={catalog} onBoard={giveDay} onOwn={item=>{if(keepSelection(item.title,item.selection,dayPick,whenOn(dayPick)))setPanel(null);}} onLook={item=>{if(keepSelection(item.title,item.selection,dayPick))setPanel(null);}} onMix={()=>{patch({planDay:dayPick,mixEntered:true});navigate('mix');}}/>}
 {panel==='item'&&<ClothingItemEditor who={side} key={owner+'-'+(editingItem?.id||'new')} initial={editingItem||undefined} state={editingItem?os.wardrobe[editingItem.id]||'ready':'ready'} fixedCategory={!!editingItem&&itemInUse(editingItem.id)} synchronizing={life.consent.clothing} onAdd={addOwn} onSnap={()=>showSnap(editingItem)}/>}
 {panel==='delete-piece'&&removeItem&&<><p>Bỏ <strong>{removeItem.name}</strong> khỏi tủ?</p>{itemInUse(removeItem.id)?<><p className="clothing-caption">Món này còn trong bộ đang phối hoặc bản đã lưu. Thay món ở những bộ đó trước khi bỏ để không làm hỏng bản phối.</p><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button></>:<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button><button className="clothing-primary" onClick={()=>{const wardrobe={...os.wardrobe};delete wardrobe[removeItem.id];if(patch({personal:(os.personal||[]).filter(p=>p.id!==removeItem.id),wardrobe})){setPanel(null);setRemoveItem(null);}}}>Bỏ món đồ</button></div>}</>}
 {panel==='replace'&&replacement&&<>
  <p>{replacement.board?<>Mở bản đã lưu <strong>{replacement.title}</strong> cùng tên, ghi chú và ngày mặc của bộ đó.</>:<>Đổi các món đang chọn sang <strong>{replacement.title}</strong>. Tên và ghi chú được giữ; các nút Giữ sẽ mở.</>}</p><OutfitCanvas selection={replacement.selection} catalog={catalog}/><p className="clothing-caption">Lưu bộ đang phối trước nếu muốn giữ cả hai.</p><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>{setPanel(null);setReplacement(null);}}>Giữ bộ hiện tại</button><button className="clothing-primary" onClick={()=>commitSelection(replacement.title,replacement.selection,replacement.board,replacement.extras)}>Dùng bộ mới</button><button className="clothing-secondary" onClick={()=>{if(os.boards.length>=CLOTHING_BOARD_LIMIT){setFeedback('Chưa đủ chỗ lưu thêm bản phối.');setPanel(null);return;}const next:ClothingState={...os,boards:[boardFromCurrent(),...os.boards],selection:{...replacement.selection},locked:[],mixEntered:true,...(replacement.board?{name:replacement.board.name,note:replacement.board.note,occasion:replacement.board.occasion,planDay:replacement.board.day}:{})};if(save(next)){setMixExtras(replacement.board?{list:readExtras(replacement.board.extras) as string[],at:replacement.board.extraAt||{}}:{list:readExtras(replacement.extras) as string[],at:{}});navigate('mix');setFeedback('Đã giữ bản cũ trong Đã lưu và mở bộ mới.');}}}>Lưu bộ cũ rồi đổi</button></div>
 </>}
 {panel==='delete'&&removeBoard&&<><p>Bỏ <strong>{removeBoard.name}</strong> khỏi các bản đã lưu. Tủ đồ và outfit đã ghim không đổi.</p><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ lại</button><button className="clothing-primary" onClick={()=>{if(patch({boards:os.boards.filter(b=>b.id!==removeBoard.id)})){setUndoBoard(removeBoard);setPanel(null);}}}>Bỏ bản phối</button></div></>}
 {panel==='reload'&&<><p>Tải lại sẽ thay bản chưa lưu đang mở bằng bản mới nhất trên thiết bị. Xuất bản đang chỉnh trước nếu muốn giữ cả hai.</p><TextExport title="mac-gi-ban-dang-chinh" text={exportText}/><div className="clothing-actions"><button className="clothing-secondary" onClick={()=>setPanel(null)}>Giữ bản đang chỉnh</button><button className="clothing-primary" onClick={()=>{if(life.reload('clothing')){setDraft(null);setPanel(null);setFeedback('Đã tải lại bản trên thiết bị.');}}}>Tải lại và thay bản đang mở</button></div></>}
 {(panel==='export'||panel==='exit')&&<><p>{panel==='exit'?'Thiết bị chưa lưu được thay đổi. Tải hoặc sao chép bản này trước khi rời.':'Xuất đúng các món, ghi chú, ngày mặc và trạng thái bạn đã ghi.'}</p><TextExport title="mac-gi-lua-chon" text={exportText}/>{panel==='exit'&&<div className="clothing-actions"><button className="clothing-secondary" onClick={()=>{pending.current=null;setPanel(null);}}>Ở lại</button><button className="clothing-primary" onClick={()=>{const leave=pending.current;pending.current=null;setPanel(null);leave?.();}}>Rời dù chưa lưu</button></div>}</>}
 </div></LifeDialog>}
 </div></CareWordContext.Provider></GarmentPhotos.Provider>;
}

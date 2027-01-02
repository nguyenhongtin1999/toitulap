import type {ClothingSlot,ClothingView} from '../content/clothing-catalog';
import type {WardrobeTarget} from './wardrobe-types';
import type {TrailStep} from './clothing-trail';
import {backAppNavigation,type AppNavigation} from './app-navigation.ts';

export type CarePanelRef={kind:'entry'|'label'|'device'|'session'|'wear'|'receipt';id:string;pieceId?:string;deviceRef?:string};
export type WardrobeCareView={target:WardrobeTarget|null;form:CarePanelRef|null;query:string;filter:string;location:string;contextPiece:string;contextLocation:string;scrollTop:number};
export type WardrobeStorageView={query:string;target:WardrobeTarget|null;scrollTop:number};
/** Screen references only. Draft values, photos and inventories stay in their owning records. */
export type ClothingReturnView={owner:string;view:ClothingView;slot:ClothingSlot;filter:string;query:string;panel:'search'|null;care:WardrobeCareView|null;storage:WardrobeStorageView|null;/** Những trang đang mở chồng lên nhau trong Mặc gì, để quay lại từ ứng dụng khác vẫn đúng trang và đúng chỗ. */trail?:TrailStep[]};
export type CaptureClothingView=()=>ClothingReturnView|null;

export function wardrobeReturnNavigation<AppId extends string>(state:AppNavigation<AppId>,target:WardrobeTarget):AppNavigation<AppId>|null{
 const previous=state.history.at(-1),saved=previous?.clothing;
 if(state.current.app!=='laundry'||previous?.app!=='clothing'||!saved||saved.owner!==state.owner)return null;
 const source=saved.care?.target||saved.storage?.target;
 const exact=source?.kind===target.kind&&source.id===target.id;
 const piece=source&&['garment','label','putaway'].includes(source.kind)?source.id:saved.care?.form?.pieceId||saved.care?.contextPiece;
 return exact||target.kind==='garment'&&!!piece&&piece===target.id?backAppNavigation(state):null;
}

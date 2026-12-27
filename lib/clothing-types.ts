import type {LaundryFlow} from './laundry-flow-types';
import type {WardrobeEntry,WardrobeCareState} from './wardrobe-types';
import type {ClothingLook,ClothingOccasion,ClothingSelection,ClothingSlot,ClothingPiece} from '../content/clothing-catalog';

export type ClothingWeather='Chưa chọn'|'Nóng'|'Có thể mưa'|'Phòng máy lạnh'|'Se lạnh';
/** Chỗ dán của từng món: tâm ngang, tâm dọc (phần nghìn), cỡ (phần trăm), góc xoay (độ); thứ tự khóa là thứ tự chồng. */
export type ClothingPlace=[number,number,number,number];
export type ClothingLayout={tone:'grass'|'sun'|'pink'|'sky'|'white';items:Partial<Record<ClothingSlot|'sticker',ClothingPlace>>;sticker?:string};
export type ClothingBoard={id:string;name:string;note:string;occasion:ClothingOccasion;selection:ClothingSelection;day:string;layout?:ClothingLayout;/** Ngày gần nhất người dùng bấm “Đã mặc”. */wornOn?:string;/** Trang tự ghi khi bấm “Mặc bộ này”, người dùng chưa bấm lưu. */auto?:boolean;/** Dịp cần để ý hơn (lib/clothing-events); `occasion` khi đó là buổi quen gần nhất. */event?:string;/** Bộ đồng phục, dùng khi xếp cả tuần. */uniform?:boolean;/** Bộ do “Xếp giúp cả tuần” chọn: 1 là trang chọn, 2 là người dùng đã vuốt đổi. */week?:1|2;/** Phụ kiện đeo kèm (content/clothing-extras), tối đa bốn món. */extras?:string[];/** Chỗ dán của từng phụ kiện trên bảng, khi người dùng đã dời. */extraAt?:Record<string,ClothingPlace>};
export type ClothingReason={icon:'rain'|'hot'|'warm'|'cold'|'occasion'|'again'|'colour'|'warn'|'do'|'avoid';text:string};
/** Một bộ đem ra gợi ý: ghép từ tủ của người dùng, bộ mẫu, hoặc bộ đã chọn cho ngày đang xem (có board). */
export type ClothingOutfit={/** Dòng nhỏ riêng dưới hình, ví dụ món trong bộ đã lâu chưa mặc. */label?:string;key:string;title:string;selection:ClothingSelection;look:ClothingLook;mine:boolean;exact:boolean;reasons:ClothingReason[];available:number;total:number;laundry:string[];board?:ClothingBoard};
export type ClothingStorageKind='rail'|'shelf'|'drawer'|'open-box'|'closed-box'|'other';
export type ClothingLocation={id:string;name:string;kind:ClothingStorageKind;parentId:string;note:string;opening?:'unknown'|'top'|'front'|'side';reviewOn?:string;dimensions?:{width:string;depth:string;height:string};reach?:'unknown'|'easy'|'high'|'hard';photo?:string;revision?:number};
export type ClothingStorageGroup={id:string;locationId:string;name:string;note:string;review?:'unknown'|'keep'|'care'|'review'|'move'};
export type ClothingPlacement={locationId:string;state:'unknown'|'pending'|'in-place';confirmedAt:number};
export type ClothingOrganizeRun={id:string;locationId:string;locationName:string;step:number;reviewed:boolean;layout:string;note:string;tried:boolean;fits:boolean;status:'active'|'done';updatedAt:number};
export type ClothingPutaway={pieceId:string;locationId:string;dry:boolean;clear:boolean;ironing:'unknown'|'no'|'needed';updatedAt:number};
export type ClothingStorageState={version:1;revision:number;locations:ClothingLocation[];groups:ClothingStorageGroup[];placements:Record<string,ClothingPlacement>;runs:ClothingOrganizeRun[];putaway:ClothingPutaway|null};
export type ClothingState={
 version:1|2;updatedAt:number;selection:ClothingSelection;locked:ClothingSlot[];
 name:string;note:string;planDay:string;mixEntered:boolean;pins:string[];boards:ClothingBoard[];
 wardrobe:Record<string,'ready'|'laundry'>;occasion:ClothingOccasion;weather:ClothingWeather;
 checks:Record<string,string[]>;still:boolean;onlyOwned:boolean;
 personal?:ClothingPiece[];cityId?:string;shape?:'all'|'separates'|'dress';
 laundryFlow?:LaundryFlow;storage?:ClothingStorageState;entries?:Record<string,WardrobeEntry>;care?:WardrobeCareState;
};

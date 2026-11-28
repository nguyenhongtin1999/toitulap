import type {HousingState,HousingRoomReview,HousingLedger} from './housing-types';
import { createRecordId } from './record-id.mjs';
export const ROOM_CRITERIA=[{id:'commute',label:'Thuận đường đi'},{id:'privacy',label:'Riêng tư'},{id:'noise',label:'Tiếng ồn phù hợp'},{id:'facilities',label:'Tiện ích đủ dùng'},{id:'access',label:'Giờ giấc phù hợp'},{id:'condition',label:'Hiện trạng đã kiểm tra'}];
export type Room={id:string;name:string;area:string;review?:HousingRoomReview;rent:string;utilities:string;travel:string;deposit:string;minutes:string;ratings:Record<string,'yes'|'no'|'unknown'>;note:string};
export type MoveCost={id:string;title:string;amount:string;kind:'expense'|'deposit'|'refund';day:string;settled:boolean;ledger?:HousingLedger};
export type HandoverItem={id:string;title:string;done:boolean;note:string};
export type MovingBox={id:string;name:string;sourceLocationId:string;contents:string;destination:string;opening:'unknown'|'top'|'front'|'side';note:string;state:'planning'|'packed'|'arrived';revision:number;updatedAt:number};
export type Moving={boxes?:MovingBox[];boxDrafts?:{id:string;data:string;baseline:string;at:number}[];version:1;updatedAt:number;housing?:HousingState;rooms:Room[];selected:string;priorities:string[];title:string;day:string;costs:MoveCost[];buy:string;handover:HandoverItem[]};
export const HANDOVER_STEPS=[
 ['agreement','Đọc lại các mục bàn giao trong thỏa thuận của mình'],
 ['time','Chốt ngày, giờ và người cùng bàn giao'],
 ['condition','Ghi hiện trạng và vị trí lưu ảnh mình đã chụp'],
 ['inventory','Đối chiếu đồ, chìa khóa và thẻ đã nhận'],
 ['meters','Ghi chỉ số điện/nước và khoản còn cần đối chiếu'],
 ['deposit','Ghi khoản cọc, khoản đã nhận và phần còn chờ'],
 ['confirmation','Lưu lại nội dung hai bên đã xác nhận'],
 ];
export const emptyMoving=():Moving=>({version:1,updatedAt:0,rooms:[],selected:'',priorities:[],title:'Chuyển phòng của tôi',day:'',costs:[],buy:'',handover:HANDOVER_STEPS.map(([id,title])=>({id,title,done:false,note:''}))});
export const newRoom=():Room=>({id:createRecordId(),name:'',area:'',rent:'',utilities:'',travel:'',deposit:'',minutes:'',ratings:Object.fromEntries(ROOM_CRITERIA.map(c=>[c.id,'unknown'])),note:''});

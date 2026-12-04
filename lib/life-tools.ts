import type {DeskDecorState} from './desk-decor-types';
import type {ActivityLog} from './day-activity-types';
import type {PetState} from './pet-types';
import type {Moving} from './moving';
import type {HouseOSState,CleaningState} from './house-types';
import type {DeskWorkspace} from './desk-types';
import type {Papers} from './papers';
import type {ClothingState} from './clothing-types';
import type {Shopping,Finance,Diary,Pantry} from './everyday';
export type PackStatus = 'UNDECIDED'|'PACKED'|'NEEDS_PREP'|'AVAILABLE_THERE'|'NOT_TAKING'|'WAITING';
export const PACK_STATES: Record<PackStatus,string> = {UNDECIDED:'Chưa quyết định',PACKED:'Đã xếp',NEEDS_PREP:'Cần chuẩn bị',AVAILABLE_THERE:'Có ở nơi đến',NOT_TAKING:'Không mang',WAITING:'Đang chờ'};
export type PackContext = {days:number;purpose:'personal'|'work'|'visit'|'everyday'|'move';weather:'none'|'sun'|'rain'|'cold';air:boolean};
export type PackItem = {id:string;title:string;note:string;quantity:number;round:0|1|2;state:PackStatus;core:boolean;custom:boolean;edited:boolean;active:boolean};
export type PackedTrip={id:string;name:string;savedAt:number;data:Omit<Packing,'trips'|'activity'>};
export type Packing = {activity?:ActivityLog;title?:string;trips?:PackedTrip[];version:1;templateVersion:string;context:PackContext;items:PackItem[];ready:boolean;round:number;updatedAt:number};
export const DEFAULT_CONTEXT:PackContext={days:2,purpose:'personal',weather:'none',air:false};
export function emptyPacking():Packing{return {version:1,templateVersion:'pack-2026-09-28',context:{...DEFAULT_CONTEXT},items:[],ready:false,round:0,updatedAt:0};}
export function resolvePacking(context:PackContext,previous:PackItem[]=[]):PackItem[]{
 const days=Math.min(7,Math.max(1,context.days));
 const candidates:PackItem[]=[];
 const add=(id:string,title:string,note:string,round:0|1|2=0,quantity=1,core=false)=>candidates.push({id,title,note,round,quantity,core,state:'UNDECIDED',custom:false,edited:false,active:true});
 add('access_key','Chìa khóa / thẻ ra vào','Cả nơi đi lẫn nơi cần quay về, nếu có.',0,1,true);
 add('phone','Điện thoại','Để ở chỗ dễ lấy.',0,1,true);
 add('payment','Cách thanh toán','Thẻ, tiền mặt hoặc cách bạn thực sự dùng.',0,1,true);
 if(context.purpose!=='everyday')add('travel_documents','Giấy tờ / vé cần mang','Kiểm tra yêu cầu của nơi đến hoặc đơn vị vận chuyển.',0,1,true);
 if(context.purpose!=='everyday')add('booking_address_offline','Thông tin chuyến đi đã lưu','Lưu bản dùng được khi mất mạng, nếu cần.');
 if(days>1){
  add('phone_charger','Sạc điện thoại','Đúng dây và củ sạc bạn đang dùng.',0,1,true);
  add('underwear','Đồ lót','Số lượng gợi ý, sửa theo nhu cầu của bạn.',1,days+1);
  add('tops','Áo mặc hằng ngày','Có thể giặt hoặc mặc lại nếu phù hợp.',1,days<=3?days:4);
  add('bottoms','Quần / váy','Số lượng này chưa tính đồ đang mặc.',1,days<=2?1:days<=5?2:3);
  add('sleepwear','Đồ ngủ','Một bộ để bắt đầu.',1);
  add('oral_care','Bàn chải + kem đánh răng','Nếu đã chắc nơi đến có, chọn Có ở nơi đến.',1);
  add('personal_hygiene','Đồ cá nhân thiết yếu','Chỉ những món bạn thực sự dùng.',1);
  add('laundry_bag','Túi đồ đã mặc','Có thể dùng túi sẵn có.',1);
 }
 if(context.days>=8)add('laundry_plan','Dự định giặt / mặc lại','Danh sách bắt đầu bằng bộ 7 ngày. Sửa số lượng theo chuyến.',1);
 if(context.purpose==='work'){
  add('work_access','Thẻ / giấy tờ công việc','Chỉ những gì cần để vào nơi làm hoặc học.',0,1,true);
  add('laptop_tablet','Thiết bị làm việc','Chỉ thiết bị thực sự cần.',1);
  add('device_charger','Sạc thiết bị làm việc','Không tự gộp với sạc điện thoại.',1);
  add('work_materials','Tài liệu cần dùng','Kiểm tra mở được; không lưu mật khẩu vào danh sách.',1);
 }
 if(context.purpose==='everyday'){
  add('daily_water','Nước uống / bình cá nhân','Theo nhu cầu và điều kiện nơi bạn đến.',1);
  add('daily_hygiene','Đồ vệ sinh cá nhân thường dùng','Chọn lượng vừa đủ; không bắt buộc mua thêm.',1);
  add('daily_return','Đồ cần trả hoặc mang về','Bỏ qua khi không cần.',1);
 }
 if(context.purpose==='move'){
  add('move_access','Chìa khóa / cách nhận phòng mới','Tự đối chiếu giờ và người bàn giao.',0,1,true);
  add('move_first_night','Bộ đồ dùng cho đêm đầu','Để riêng trong túi dễ lấy, theo nhu cầu thực tế.',0,1,true);
  add('move_bedding','Đồ dùng chỗ ngủ','Kiểm tra nơi đến đã có gì trước khi mang.',1);
  add('move_kitchen','Đồ bếp thực sự dùng','Gói vật sắc, dễ vỡ riêng; không cần mua cả bộ mới.',1);
  add('move_labels','Nhãn túi / thùng','Ghi tên đồ và nơi sẽ đặt để dễ tìm.',1);
  add('move_personal_records','Đồ và giấy tờ riêng','Tự giữ trong túi dễ kiểm soát; không ghi mật khẩu vào đây.',0,1,true);
 }
 if(context.purpose==='visit')add('items_to_return','Đồ cần trả / gửi','Bỏ qua nếu chuyến này không cần.',1);
 if(context.weather==='sun')add('sun_hat','Mũ / nón','Nếu sẽ ở ngoài trời.',1);
 if(context.weather==='rain')add('rain_cover','Áo mưa hoặc ô','Chọn một món phù hợp.',1);
 if(context.weather==='cold')add('light_layer','Một lớp áo ấm','Theo thời tiết bạn đã chọn.',1);
 add('door_heat_sources','Kiểm tra bếp đã tắt','Chỉ kiểm tra khi có thể tiếp cận an toàn.',2);
 add('door_taps','Kiểm tra vòi nước','Không còn vòi mở hoặc rò dễ thấy.',2);
 add('door_nonessential_plugs','Thiết bị không cần hoạt động','Giữ nguồn cho tủ lạnh, thiết bị y tế và thiết bị cần duy trì.',2);
 add('door_windows_locks','Cửa sổ / cửa ra vào','Kiểm tra theo nơi ở của bạn.',2);
 if(context.air)add('air_check','Kiểm tra quy định của hãng','Mở thông tin hãng về pin, chất lỏng, kích thước và cân nặng hành lý. App không dùng một quy định chung.',2);
 const old=new Map(previous.map(i=>[i.id,i]));
 const next=candidates.map(i=>{const saved=old.get(i.id);return saved?.edited?{...i,...saved}:saved?{...i,state:saved.state}:i;});
 const ids=new Set(next.map(i=>i.id));
 for(const i of previous)if(!ids.has(i.id)){next.push({...i,active:i.active&&(i.custom||i.edited||i.state!=='UNDECIDED')});ids.add(i.id);}
 return next;
}
export function patchPacking(p:Packing,id:string,patch:Partial<PackItem>):Packing{return {...p,ready:false,items:p.items.map(i=>i.id===id?{...i,...patch,id:i.id,edited:true}:i),updatedAt:Date.now()};}
export function packCounts(p:Packing){const a=p.items.filter(i=>i.active);return {packed:a.filter(i=>i.state==='PACKED'&&i.round!==2).length,prep:a.filter(i=>i.state==='NEEDS_PREP').length,undecided:a.filter(i=>i.state==='UNDECIDED').length,corePending:a.filter(i=>i.core&&['UNDECIDED','NEEDS_PREP','WAITING'].includes(i.state)).length};}
export type Writing={version:1;scenario:string;tone:'gentle'|'direct';subject:string;impact:string;when:string;draft:string;updatedAt:number};
export function emptyWriting():Writing{return {version:1,scenario:'roommate',tone:'gentle',subject:'',impact:'',when:'',draft:'',updatedAt:0};}
export function composeMessage(w:Writing):string{
 const what=w.subject.trim(),impact=w.impact.trim(),when=w.when.trim();
 const end=when?` Bạn sắp xếp giúp mình ${when} nhé.`:' Mình cùng chốt một thời điểm phù hợp nhé.';
 if(w.scenario==='move')return `${w.tone==='gentle'?'Em chào anh/chị. ':''}Em muốn trao đổi việc chuyển phòng${when?` dự kiến vào ${when}`:''}.${what?` ${what}.`:''} Em muốn cùng anh/chị kiểm tra điều kiện bàn giao, tiền cọc và các khoản còn lại theo thỏa thuận.${impact?` Em cũng muốn hỏi thêm: ${impact}.`:''} Anh/chị cho em xin thời điểm thuận tiện để trao đổi nhé.`;
 if(w.scenario==='leave')return `${w.tone==='gentle'?'Em chào anh/chị. ':''}Em muốn xin nghỉ${when?` vào ${when}`:''}${what?` vì ${what}`:''}.${impact?` Phần bàn giao em dự kiến: ${impact}.`:''} Anh/chị xem giúp em yêu cầu này và cho em biết cần bổ sung gì nhé.`;
 if(w.scenario==='cook')return `${w.tone==='gentle'?'Mình rủ bạn ': 'Bạn có muốn '}cùng nấu ${what||'một bữa'}${when?` vào ${when}`:''} không?${impact?` Mình dự tính ${impact}.`:''} Mình cùng chốt món, nguyên liệu và cách chia tiền trước nhé. Không tiện thì để dịp khác cũng được.`;
 if(w.scenario==='wish')return `${w.tone==='gentle'?'Gửi bạn một lời chúc nhỏ':'Chúc bạn'}${what?` nhân ${what}`:''}: ${impact||'có những ngày vừa sức và những điều khiến bạn thấy vui'}.${when?` ${when}.`:''}`;
 if(w.scenario==='support')return `${w.tone==='gentle'?'Mình muốn nhờ bạn một việc. ':'Mình cần hỗ trợ một việc: '}${what||'Mình đang cần sắp xếp lại một phần việc'}. Bạn có thể giúp mình ${impact||'một bước cụ thể'}${when?` trước ${when}`:''} không? Nếu không tiện, cứ nói để mình tìm cách khác.`;
 if(w.scenario==='work')return `${w.tone==='gentle'?'Mình muốn báo trước: ':'Mình cập nhật tiến độ: '}${what||'phần việc đã hẹn'} đang chậm hơn dự kiến.${impact?` Việc này ảnh hưởng ${impact}.`:''}${when?` Mốc mình dự kiến hoàn thành là ${when}.`:' Mình cần chốt lại mốc hoàn thành thực tế.'}${w.tone==='gentle'?' Nếu cần, mình cùng chọn phần ưu tiên trước.':''}`;
 if(w.scenario==='reschedule')return `${w.tone==='gentle'?'Mình xin lỗi vì cần đổi lịch ':'Mình cần đổi lịch '}${what||'buổi hẹn của mình'}.${impact?` ${impact.replace(/^[a-zà-ỹ]/u,c=>c.toLocaleUpperCase('vi-VN'))}.`:''}${when?` Mình có thể vào ${when}; bạn thấy giờ nào tiện hơn?${w.tone==='gentle'?' Nếu không được, bạn cứ gợi ý giúp mình nhé.':''}`:' Bạn thấy khi nào tiện thì báo mình nhé.'}`;
 if(w.scenario==='decline')return `${w.tone==='gentle'?'Cảm ơn bạn đã nghĩ tới mình. ':''}Lần này mình chưa thể ${what||'nhận lời'}.${impact?` ${impact.replace(/^[a-zà-ỹ]/u,c=>c.toLocaleUpperCase('vi-VN'))}.`:''} Mong bạn thông cảm.`;
 if(w.scenario==='landlord')return `${w.tone==='gentle'?'Em chào anh/chị. ':''}Em muốn báo ${what||'một việc cần kiểm tra ở phòng'}.${impact?` Hiện việc này khiến ${impact}.`:''} Anh/chị có thể cùng em chốt cách xử lý${when?` vào ${when}`:''} được không?`;
 return `${w.tone==='gentle'?'Mình muốn nhờ bạn một việc: ':'Mình muốn thống nhất lại: '}${what||'dọn phần đồ của bạn ở khu vực chung'}.${impact?` Hiện mình ${impact}.`:''}${end} Nếu chưa tiện, bạn cho mình biết thời điểm khác nhé.`;
}
export type HomeSession={checks:string[];done:boolean};
export type HomeState={activity?:ActivityLog;version:1;zone:string;light:boolean;sessions:Record<string,HomeSession>;os?:HouseOSState;cleaning?:CleaningState;workspace?:DeskWorkspace;deskDecor?:DeskDecorState;updatedAt:number};
export const HOME_PLANS=[
 {id:'desk',label:'Mặt bàn',minutes:10,title:'Đủ chỗ cho việc tiếp theo',done:'Có một khoảng trống đủ đặt món bạn cần dùng.',steps:['Gom rác trên mặt bàn','Đưa đồ sai chỗ vào một giỏ','Lau nhanh vùng cần dùng','Đặt lại những món cần thiết'],light:['Cất ba món đang chiếm chỗ']},
 {id:'kitchen',label:'Góc bếp',minutes:10,title:'Đủ chỗ cho bữa tiếp theo',done:'Một vùng chuẩn bị và bồn rửa đã dùng được.',steps:['Bỏ rác, cất thức ăn còn lại phù hợp','Gom đồ cần rửa; để dao sắc riêng','Lau vùng chuẩn bị và mặt bếp đã nguội','Để việc còn lại cho lần sau'],light:['Bỏ rác và làm trống một vùng nhỏ']},
 {id:'bed',label:'Giường / ghế',minutes:5,title:'Một chỗ để nghỉ',done:'Có chỗ ngồi hoặc nằm thoải mái.',steps:['Gom đồ đang để trên chỗ nghỉ','Đặt đồ cần giặt sang một bên','Trả lại một khoảng trống'],light:['Cất một món khỏi chỗ ngồi']},
 {id:'entry',label:'Gần lối ra',minutes:7,title:'Một chỗ cho đồ cần mang',done:'Chìa khóa có chỗ cố định, lối đi thông thoáng.',steps:['Chọn chỗ không lộ từ bên ngoài','Đặt chìa khóa vào khay hoặc móc','Gom đồ cần mang trong một túi riêng','Kiểm tra không cản lối đi'],light:['Chọn một chỗ cố định cho chìa khóa']},
 {id:'guest',label:'Sắp có khách',minutes:10,title:'Một khoảng đón người thân',done:'Có chỗ ngồi và lối đi để dùng.',steps:['Chọn chỗ sẽ ngồi cùng khách','Gom đồ cản chỗ vào một vị trí xác định','Thu rác nhìn thấy ở khoảng đó','Kiểm tra lối đi rồi dừng'],light:['Chừa một chỗ ngồi và lối đi']},
 {id:'clothes',label:'Quần áo',minutes:5,title:'Tách một nhóm trước',done:'Bạn biết món nào đang chờ giặt và món nào cần cất.',steps:['Chọn một chồng đồ đang vướng','Tách đồ cần giặt khỏi đồ sạch','Đặt mỗi nhóm vào chỗ riêng','Chọn một nhóm để xử lý lần sau'],light:['Gom đồ cần giặt vào một chỗ']},
 {id:'clutter',label:'Đồ chưa có chỗ',minutes:5,title:'Cho vài món một chỗ về',done:'Ba món thường dùng có chỗ bạn dễ tìm.',steps:['Chọn ba món hay phải tìm','Chọn chỗ phù hợp nơi bạn dùng','Đặt lại ba món đó','Để phần còn lại cho lần sau'],light:['Chọn một chỗ cố định cho một món']},
];
export function emptyHome():HomeState{return {version:1,zone:'desk',light:false,sessions:{},updatedAt:0};}
export type Reading={interests?:string[];version:1;saved:string[];checks:Record<string,string[]>;notes:Record<string,string>;updatedAt:number};
export function emptyReading():Reading{return {version:1,saved:[],checks:{},notes:{},updatedAt:0};}
export type LifeGroup='packing'|'writing'|'home'|'guides'|'shopping'|'finance'|'diary'|'pantry'|'moving'|'papers'|'clothing'|'pets';
export type LifeValues={packing:Packing;writing:Writing;home:HomeState;guides:Reading;shopping:Shopping;finance:Finance;diary:Diary;pantry:Pantry;moving:Moving;papers:Papers;clothing:ClothingState;pets:PetState};
export const LIFE_KEYS:Record<LifeGroup,string>={packing:'ttl-life-packing-v1',writing:'ttl-life-writing-v1',home:'ttl-life-home-v1',guides:'ttl-life-guides-v1',shopping:'ttl-life-shopping-v1',finance:'ttl-life-finance-v1',diary:'ttl-life-diary-v1',pantry:'ttl-life-pantry-v1',moving:'ttl-life-moving-v1',papers:'ttl-life-papers-v1',clothing:'ttl-life-clothing-v1',pets:'ttl-life-pets-v1'};
export const LIFE_CONSENT='ttl-life-consent-v1';

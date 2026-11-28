import {LAUNDRY_FABRICS,LAUNDRY_LABELS,LAUNDRY_COLORS,LAUNDRY_MACHINES,LAUNDRY_SOURCES,type LaundrySourceId,type LaundryGuide} from '../content/laundry-catalog.ts';
export type LaundryPlanInput={fabric:string;label:string;color:string;machine:string};
export type LaundryPlan={title:string;blocked:boolean;steps:string[];avoid:string;sources:LaundrySourceId[]};
const includes=(choices:readonly(readonly[string,string])[],value:string)=>choices.some(([id])=>id===value);
export function buildLaundryPlan(input:LaundryPlanInput):LaundryPlan|null{
 if(!includes(LAUNDRY_FABRICS,input.fabric)||!includes(LAUNDRY_LABELS,input.label)||!includes(LAUNDRY_COLORS,input.color)||!includes(LAUNDRY_MACHINES,input.machine))return null;
 if(input.label==='unknown')return {title:'Đọc nhãn trước, chưa chọn chu trình',blocked:true,steps:['Mở Tra nhãn giặt để đối chiếu ký hiệu.','Không tìm được nhãn: hỏi nơi bán / tiệm chăm đồ, nhất là đồ len, lụa hoặc món đắt tiền.'],avoid:'Nước mát, túi giặt hay chế độ nhẹ không bảo đảm món đồ được phép giặt nước.',sources:['labels']};
 if(input.label==='no-water')return {title:'Món này không giặt nước',blocked:true,steps:['Để riêng khỏi mẻ đang chuẩn bị.','Đưa nhãn cho tiệm xem và hỏi cách xử lý phù hợp.'],avoid:'Không ngâm, vò hoặc cho vào máy chỉ vì có chế độ Delicate.',sources:['labels']};
 const hand=input.label==='hand'||input.machine==='hand',steps:string[]=[];
 steps.push(input.color==='new'?'Tách món mới / dễ ra màu, chưa ghép với đồ sáng.':input.color==='dark'?'Giặt cùng nhóm tối màu, có nhãn chăm sóc tương thích.':'Tách khỏi đồ tối và món chưa biết có ra màu.');
 steps.push('Lấy vật trong túi; xử lý vết bẩn trước. Nhãn khác cách giặt thì chia mẻ.');
 if(hand)steps.push('Giặt tay theo nhiệt độ và sản phẩm trên nhãn; không thay bằng chế độ Handwash của máy khi nhãn yêu cầu giặt tay.');
 else if(input.fabric==='wool')steps.push('Chỉ dùng chương trình len / cách giặt được nhãn cho phép, với chất giặt dành cho len. Không chọn Cotton thay thế.');
 else if(input.fabric==='delicate')steps.push('Dùng đúng chế độ đồ mỏng mà nhãn cho phép; túi giặt không thay cho yêu cầu này.');
 else steps.push('Chọn chương trình theo nhãn và tải của chương trình; nhiệt độ trên nhãn là mức tối đa. Không nhồi kín lồng.');
 if(input.fabric==='printed'||input.fabric==='denim')steps.push('Lộn trái, bảo vệ phần in / bề mặt; phơi theo nhãn, tránh nắng gắt làm phai màu.');
 else if(input.fabric==='wool')steps.push('Không vắt xoắn; phơi nằm ngang, đỡ thân áo. Chỉ sấy khi nhãn cho phép.');
 else if(input.fabric==='towels'||input.fabric==='bedding')steps.push('Chọn mẻ riêng khỏi đồ mỏng; trải thoáng để khô cả mép, túi và đường may trước khi cất.');
 else steps.push('Lấy đồ ra khi máy đã kết thúc; phơi / sấy theo nhãn và kiểm tra khô hoàn toàn trước khi cất.');
 if(input.machine==='shared'&&!hand)steps.unshift('Máy chung: xem lồng, ngăn giặt và nội quy trước; có bẩn / mùi bất thường thì báo quản lý.');
 return {title:hand?'Tách nhóm này để giặt tay':'Giặt riêng một nhóm có nhãn tương thích',blocked:false,steps,avoid:input.fabric==='sport'?'Không tự tăng nước xả; kiểm tra nhãn đồ thể thao trước khi dùng.':'Đo chất giặt theo đúng sản phẩm và máy; không tự tăng liều để rút ngắn chu trình.',sources:input.fabric==='wool'?['labels','load','wool','woolDry']:['labels','load','detergent']};
}

export type LaundryDryInput={place:string;weather:string;fabric:string;dryer:string};
export function buildLaundryDryPlan(input:LaundryDryInput):LaundryPlan|null{
 if(!['balcony','room'].includes(input.place)||!['wet','dry'].includes(input.weather)||!['normal','wool'].includes(input.fabric)||!['allowed','forbidden','none','unknown'].includes(input.dryer))return null;
 const useDryer=input.dryer==='allowed'&&input.weather==='wet';
 const steps=[useDryer?'Nhãn cho sấy: chọn đúng nhiệt / chế độ trên nhãn; kiểm tra cả tải sấy của máy.':input.dryer==='unknown'?'Chưa rõ nhãn sấy: chọn cách phơi, đừng thử nhiệt cao.':'Dùng cách phơi phù hợp nhãn thay vì cố sấy nóng.'];
 steps.push(input.fabric==='wool'&&!useDryer?'Đồ len: đỡ thân áo, phơi nằm ngang trên mặt thoáng; không treo nặng ở vai.':'Giũ và dàn đồ; để khoảng hở giữa các món, tách món dày khỏi món mỏng.');
 steps.push(input.place==='room'?'Chọn chỗ có luồng khí, tránh phơi sát tường hoặc trong tủ kín. Quạt chỉ giúp lưu thông khí, không bảo đảm khô đúng giờ.':'Chọn chỗ có mái che khi mưa; tránh khói bếp và mưa tạt. Dời đồ nếu chỗ phơi bị ẩm lại.');
 if(input.weather==='wet')steps.push('Giảm lượng đồ mỗi đợt phơi. Cần mặc gấp mà chưa khô: chuẩn bị bộ khác hoặc hỏi tiệm sấy nếu nhãn cho phép.');
 steps.push('Sờ kiểm tra cạp, cổ, túi và đường may dày; chỉ cất khi khô cả những chỗ này.');
 return {title:useDryer?'Có thể ưu tiên sấy đúng nhãn':input.weather==='wet'?'Chia nhỏ mẻ phơi trong ngày ẩm':'Phơi thoáng theo chỗ đang có',blocked:false,steps,avoid:'Không dùng bếp hoặc áp đồ sát thiết bị sưởi để hong gấp. Công cụ không đo thời tiết hay dự báo giờ đồ khô.',sources:input.fabric==='wool'?['drying','woolDry','labels']:['drying','labels']};
}

function weight(value:string,allowZero=false):number|null{
 if(!/^\d{1,4}(?:[.,]\d{1,2})?$/.test(value.trim()))return null;
 const [whole,fraction='']=value.trim().replace(',','.').split('.'),scaled=Number(whole)*100+Number(fraction.padEnd(2,'0'));
 return scaled<=(1000*100)&&(allowZero?scaled>=0:scaled>0)?scaled:null;
}
function amount(value:string):number|null{return /^\d{1,10}$/.test(value)&&Number(value)<=1_000_000_000?Number(value):null;}
export const LAUNDRY_ROUNDING=[['exact','Tính đúng kg đã cân'],['half','Làm tròn lên mỗi 0,5 kg'],['whole','Làm tròn lên mỗi 1 kg']] as const;
export type LaundryServiceInput={kg:string;minimum:string;rate:string;extra:string;rounding:string};
/** Apply the shop's minimum first, then its rounding step, using integer hundredths of a kg. */
export function laundryServiceQuote(input:LaundryServiceInput){
 const kg=weight(input.kg),minimum=weight(input.minimum,true),rate=amount(input.rate),extra=input.extra.trim()===''?0:amount(input.extra);
 if(kg===null||minimum===null||rate===null||extra===null||!includes(LAUNDRY_ROUNDING,input.rounding))return null;
 const step=input.rounding==='half'?50:input.rounding==='whole'?100:1;
 const floor=Math.max(kg,minimum),billed=Math.ceil(floor/step)*step,base=Math.ceil(billed*rate/100);
 return {billedKg:billed/100,base,extra,total:base+extra,minimumApplied:minimum>kg,roundingApplied:billed>floor};
}
export function validLaundryMinutes(value:unknown):value is number{return typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=240;}
export function laundryRestartSeconds(minutes:unknown){return (validLaundryMinutes(minutes)?minutes:35)*60;}
export function laundryRemainingSeconds(deadline:number,now:number){return Number.isFinite(deadline)&&Number.isFinite(now)?Math.max(0,Math.ceil((deadline-now)/1000)):0;}

export const LAUNDRY_ITEM_TYPES=[['shirts','Áo các loại'],['bottoms','Quần / váy'],['towels','Khăn'],['bedding','Ga / vỏ gối'],['other','Món khác']] as const;
export type LaundryItemId=typeof LAUNDRY_ITEM_TYPES[number][0];
export type LaundryInventoryInput=Record<LaundryItemId,string>;
export const emptyLaundryInventory=():LaundryInventoryInput=>({shirts:'',bottoms:'',towels:'',bedding:'',other:''});
/** User counts only: blank categories mean none sent, never an estimate of garment weight. */
export function laundryInventory(input:LaundryInventoryInput){
 const items:{id:LaundryItemId;label:string;count:number}[]=[];
 for(const [id,label] of LAUNDRY_ITEM_TYPES){
  const raw=input[id].trim();
  if(raw==='')continue;
  if(!/^\d{1,2}$/.test(raw))return {status:'invalid' as const,total:null,items:[]};
  const count=Number(raw);if(count>0)items.push({id,label,count});
 }
 const total=items.reduce((sum,item)=>sum+item.count,0);
 return {status:total>0?'ready' as const:'empty' as const,total,items};
}
export function laundryGuideText(guide:LaundryGuide){
 return ['TÔI TỰ LẬP · '+guide.title,'Dành cho món đồ có nhãn phù hợp cách xử lý. Không áp dụng bước của đồ thường cho len / lụa.',...guide.steps.map((step,i)=>`${i+1}. ${step}`),'Đừng làm: '+guide.avoid,'Dừng khi: '+guide.stop,'Nguồn: '+guide.sources.map(id=>LAUNDRY_SOURCES[id].url).join(' · ')].join('\n');
}
export function laundryNextTool(guideId:string):{panel:'dry'|'machine'|'service'|'labels';label:string}{
 if(['odor','residue','tissue','lint'].includes(guideId))return {panel:'machine',label:'Kiểm tra máy giặt'};
 if(['ink','transfer','mildew'].includes(guideId))return {panel:'service',label:'Chuẩn bị lời dặn tiệm giặt'};
 if(['oil','coffee','blood','mud','sauce','collar'].includes(guideId))return {panel:'dry',label:'Xem cách phơi khi vết đã hết'};
 return {panel:'labels',label:'Đọc lại nhãn chăm sóc'};
}

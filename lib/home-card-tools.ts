import {validDay,type PersonalTask} from './task-board';
export type HomeCardTool='gift'|'repair';
export type HomeToolDraft={recipient:string;occasion:string;preferences:string;idea:string;item:string;issue:string;shop:string;amount:string;next:string;dueOn:string};
export const EMPTY_HOME_TOOL_DRAFT:HomeToolDraft={recipient:'',occasion:'Sinh nhật',preferences:'',idea:'',item:'',issue:'',shop:'',amount:'',next:'Hỏi báo giá',dueOn:''};
export const HOME_TOOL_SOURCES={gift:'Chọn quà',repair:'Sổ sửa chữa'} as const;
export const GIFT_DIRECTIONS=[
 {title:'Theo sở thích',note:'Một món liên quan đến điều người nhận thường nhắc tới.'},
 {title:'Đồ dùng đang cần',note:'Một vật dụng họ muốn có hoặc đang cần thay.'},
 {title:'Món có thể dùng hết',note:'Một món họ thích; xem điều họ muốn tránh trước khi chọn.'},
 {title:'Một trải nghiệm chung',note:'Một buổi gặp hoặc hoạt động cả hai đều muốn thử.'},
 {title:'Một món tự tay làm',note:'Nhỏ, có nét riêng và vừa thời gian bạn muốn dành.'},
 {title:'Để người nhận chọn',note:'Hỏi một vài lựa chọn cụ thể khi bạn chưa chắc sở thích.'},
] as const;
export const REPAIR_NEXT_STEPS=['Hỏi báo giá','Mang đi kiểm tra','Chờ sửa xong','Kiểm tra sau sửa'] as const;
function amountText(raw:string){
 const text=raw.trim();if(!text)return 'Chưa ghi';
 const compact=text.replace(/ /g,'');
 if(!/^\d+$/.test(compact)&&!/^\d{1,3}(?:\.\d{3})+$/.test(compact)&&!/^\d{1,3}(?:,\d{3})+$/.test(compact))throw new Error('Nhập khoản tiền bằng số đồng, ví dụ 300000.');
 const value=Number(compact.replace(/[.,]/g,''));
 if(!Number.isSafeInteger(value)||value<0||value>1_000_000_000_000)throw new Error('Khoản tiền chưa hợp lệ.');
 return new Intl.NumberFormat('vi-VN').format(value)+' đ · bạn nhập';
}
export function createHomeCardTask(kind:HomeCardTool,draft:HomeToolDraft,id:string,at=Date.now()):PersonalTask{
 if(kind!=='gift'&&kind!=='repair')throw new Error('Công cụ chưa hợp lệ.');
 if(!id||!Number.isSafeInteger(at)||at<=0)throw new Error('Chưa thể lưu bản ghi này.');
 const limits:Record<keyof HomeToolDraft,number>={recipient:80,occasion:60,preferences:180,idea:120,item:80,issue:260,shop:100,amount:30,next:60,dueOn:10};
 for(const key of Object.keys(limits) as (keyof HomeToolDraft)[])if(typeof draft[key]!=='string'||draft[key].length>limits[key])throw new Error('Nội dung quá dài hoặc chưa hợp lệ.');
 if(draft.dueOn&&!validDay(draft.dueOn))throw new Error('Mốc dự kiến chưa hợp lệ.');
 const amount=amountText(draft.amount),waiting=kind==='repair'&&draft.next==='Chờ sửa xong';
 let text:string,notes:string;
 if(kind==='gift'){
  if(!draft.idea.trim())throw new Error('Chọn một hướng quà hoặc ghi ý tưởng của bạn.');
  text=`Chuẩn bị quà${draft.recipient.trim()?' cho '+draft.recipient.trim():''}: ${draft.idea.trim()}`;
  notes=[`Dịp: ${draft.occasion.trim()||'Chưa ghi'}`,`Người nhận: ${draft.recipient.trim()||'Chưa ghi'}`,`Sở thích / điều tránh: ${draft.preferences.trim()||'Chưa ghi'}`,`Ý tưởng: ${draft.idea.trim()}`,`Khoản dự tính: ${amount}`].join('\n');
 }else{
  if(!draft.item.trim())throw new Error('Ghi món đồ cần sửa trước khi lưu.');
  if(!REPAIR_NEXT_STEPS.includes(draft.next as typeof REPAIR_NEXT_STEPS[number]))throw new Error('Chọn bước xử lý tiếp theo.');
  text=`Sửa ${draft.item.trim()} · ${draft.next}`;
  notes=[`Đồ cần sửa: ${draft.item.trim()}`,`Tình trạng: ${draft.issue.trim()||'Chưa ghi'}`,`Nơi sửa / liên hệ: ${draft.shop.trim()||'Chưa ghi'}`,`Báo giá đã nhận: ${amount}`,`Bước tiếp theo: ${draft.next}`].join('\n');
 }
 if(notes.length>1000||text.length>500)throw new Error('Nội dung quá dài để lưu vào Việc.');
 return {id,text,notes,source:HOME_TOOL_SOURCES[kind],createdAt:new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}).format(at),promoted:true,done:false,...(draft.dueOn?{dueOn:draft.dueOn}:{}),hub:{stage:waiting?'waiting':kind==='gift'?'intention':'doing',app:'tasks',waitingFor:waiting?(draft.shop.trim()||'Nơi sửa phản hồi'):'',updatedAt:at}};
}

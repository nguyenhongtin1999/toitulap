import {HOME_APP_NAME} from './app-names.mjs';
import {validAssistantAction} from './assistant-protocol.mjs';

const destinations={
 reminder:{label:'Mở Lịch',appId:'calendar'},
 task:{label:'Mở Việc',appId:'tasks'},
 note:{label:'Mở Ghi nhanh',appId:'notes'},
 shopping:{label:'Mở Cần mua',appId:'shopping'},
 bill:{label:'Xem bảng chia tiền trong Ví',appId:'money',variant:'bill'},
 writing:{label:'Mở bản nháp trong Soạn lời',appId:'message'},
 packing:{label:'Mở danh sách Soạn đồ',appId:'pack'},
 home:{label:'Mở '+HOME_APP_NAME,appId:'homecare'},
 expense:{label:'Xem trong Dòng tiền',appId:'money',variant:'cash'},
};
const names={reminder:'Lịch',task:'Việc',note:'Ghi nhanh',shopping:'Cần mua',bill:'Ví',writing:'Soạn lời',packing:'Soạn đồ',expense:'Ví'};

/** Only a successful user-confirmed save supplies a record ID. Navigation still
 * resolves it against live owner-scoped data and never creates a missing record.
 * @param {import('./quick-actions').PreparedQuick|null} prepared
 * @param {{reminderId?:string;taskId?:string;homeZone?:string}} receipt
 * @returns {import('./quick-actions').QuickRoute|null} */
export function quickSavedDestination(prepared,receipt={}){
 if(!Object.hasOwn(destinations,prepared?.kind))return null;
 const base=destinations[prepared.kind];
 let action={...base};
 if(prepared.kind==='reminder'&&receipt.reminderId)action={...action,label:'Mở lời nhắc trong Lịch',recordKind:'reminder',recordId:receipt.reminderId};
 if(prepared.kind==='task'&&receipt.taskId)action={...action,label:'Mở việc vừa thêm',recordKind:'task',recordId:receipt.taskId};
 if(prepared.kind==='home')action={...action,label:'Xem bước dọn '+HOME_APP_NAME,variant:receipt.homeZone??prepared.zone};
 return validAssistantAction(action)?action:{...base};
}

export function quickReceiptLabel(prepared,saved){
 if(prepared?.kind==='route')return 'Mở công cụ';
 if(!saved)return 'Chưa lưu · bạn có thể sửa';
 if(prepared?.kind==='home')return 'Đã chọn · '+HOME_APP_NAME;
 return Object.hasOwn(names,prepared?.kind)?`Đã lưu · ${names[prepared.kind]}`:'Đã lưu';
}

export function quickCopyReceipt(kind){
 return kind==='writing'?'Đã sao chép. Chưa gửi tin nhắn và chưa lưu bản này trong Soạn lời.':'Đã sao chép kết quả. Bảng này chưa lưu vào Ví.';
}

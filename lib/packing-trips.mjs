import { createRecordId } from './record-id.mjs';
export const PACK_PRESETS=[
 {id:'personal',name:'Đi chơi / du lịch',days:2},
 {id:'work',name:'Công tác',days:2},
 {id:'visit',name:'Về quê / thăm nhà',days:3},
 {id:'everyday',name:'Túi hằng ngày',days:1},
 {id:'move',name:'Ra riêng / chuyển phòng',days:1},
];
export function packingSnapshot(p){const {trips,activity,...snapshot}=p;return structuredClone(snapshot);}
export function archivePacking(p,id=createRecordId(),at=Date.now()){
 if(!p.items.length)throw new Error('Danh sách chưa có món để lưu.');
 if((p.trips||[]).length>=8)throw new Error('Đã có 8 chuyến lưu. Tải bản sao và xóa chuyến không cần trước.');
 return {...p,trips:[{id,name:p.title?.trim()||'Chuyến chưa đặt tên',savedAt:at,data:packingSnapshot(p)},...(p.trips||[])],updatedAt:at};
}
export function switchPacking(p,id,archiveCurrent,currentId=createRecordId(),at=Date.now()){
 const target=(p.trips||[]).find(t=>t.id===id);if(!target)throw new Error('Không tìm thấy chuyến đã chọn.');
 const rest=(p.trips||[]).filter(t=>t.id!==id);
 if(archiveCurrent&&p.items.length)rest.unshift({id:currentId,name:p.title?.trim()||'Chuyến chưa đặt tên',savedAt:at,data:packingSnapshot(p)});
 return {...structuredClone(target.data),...(p.activity?{activity:p.activity}:{}),trips:rest,updatedAt:at};
}
export function resetPacking(p,empty,preset,archiveCurrent,id=createRecordId(),at=Date.now()){
 const saved=archiveCurrent&&p.items.length?archivePacking(p,id,at):p;
 return {...empty,...(p.activity?{activity:p.activity}:{}),title:preset.name,context:{...empty.context,days:preset.days,purpose:preset.id},trips:saved.trips||[],updatedAt:at};
}

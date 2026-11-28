import {ensureChecklistRun,validChecklistRecord,currentChecklistRun} from './checklists.mjs';
export function prepareWardrobeChecklist(state,location,id,runId,at=Date.now()){
 if(!validChecklistRecord(state))throw Error('Checklist đang lưu chưa đọc được. Giữ bản gốc trước khi tạo.');
 let template=state.custom.find(t=>t.wardrobeLocationId===location.id),next=state;
 if(!template){template={id:'custom-'+id,title:('Sắp lại · '+location.name).slice(0,80),description:('Khu đã chọn: '+location.name+'. Chỉ xác nhận việc đã tự làm; không tự đổi tình trạng quần áo.').slice(0,180),cadence:'once',style:'paper',kind:'checklist',group:'Nhà cửa',minutes:0,tool:'clothing',wardrobeLocationId:location.id,items:[{id:'review',label:'Xem lại nhóm đang giữ, cần chăm và muốn chuyển chỗ'},{id:'arrange',label:'Thử bố trí bằng đồ đang có trong khu đã chọn'},{id:'try',label:'Tự lấy và cất lại một món, ghi chỗ cần chỉnh'}]};next={...state,custom:[...state.custom,template],updatedAt:at};}
 next=ensureChecklistRun(next,template,at,runId);if(!validChecklistRecord(next))throw Error('Checklist đã đầy hoặc nội dung chưa hợp lệ. Không thay bản đang lưu.');return {value:next,template,run:currentChecklistRun(next,template,at)};
}

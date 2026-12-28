import {ASSISTANT_APPS,ASSISTANT_SCOPES} from './assistant-catalog.mjs';
import {COMMUNITY_OPEN} from './launch-locks.ts';
import {RETIRED_APPS} from './retired-apps.mjs';

/** Mẫu 134 "Bản đồ nguồn": tên nhóm ngắn, công cụ bật/tắt riêng, và điều mỗi công cụ được xem. */
export const COACH_SCOPE_SHORT={plans:'Việc & lịch',life:'Đời sống',wellbeing:'Hoạt động & lựa chọn',community:'Bạn bè & nhóm'};
/** Nhóm Bạn bè & nhóm chưa hiện khi Góc cộng đồng còn khoá; lựa chọn đã lưu của người dùng vẫn giữ nguyên. */
export const COACH_DATA_SCOPES=ASSISTANT_SCOPES.filter(scope=>COMMUNITY_OPEN||scope.id!=='community').map(scope=>({...scope,short:COACH_SCOPE_SHORT[scope.id]||scope.title}));
/** Every tool whose data Cò Vàng may read can be switched off on its own. */
export const COACH_DATA_TOOLS=ASSISTANT_APPS.filter(app=>app.scope&&app.id!=='coach');
const TOOL_IDS=new Set(COACH_DATA_TOOLS.map(app=>app.id));
const KNOWN_IDS=new Set([...TOOL_IDS,...Object.keys(RETIRED_APPS)]);
export function validCoachSourcesOff(list){
 return Array.isArray(list)&&list.length<=KNOWN_IDS.size&&new Set(list).size===list.length&&list.every(id=>typeof id==='string'&&KNOWN_IDS.has(id));
}
/** Turning a tool off adds it to the list; turning it back on removes it. */
export const toggleCoachSourceOff=(list,id)=>Array.isArray(list)&&list.includes(id)?list.filter(value=>value!==id):[...(Array.isArray(list)?list:[]),id];
export const cleanCoachSourcesOff=list=>Array.isArray(list)?[...new Set(list.filter(id=>typeof id==='string'&&TOOL_IDS.has(id)))]:[];

// Only what buildAssistantContext actually reads. "Không xem" lists stay within what never enters the view.
const READS={
 tasks:['Tên việc, ngày dự kiến, trạng thái và tiến độ kế hoạch','Ghi chú của việc, tệp đính kèm'],
 notes:['Số ghi chú đang giữ','Nội dung ghi chú'],
 calendar:['Tên lời nhắc, ngày giờ, lặp lại, bật hay tắt','Nội dung nhật ký riêng'],
 checklist:['Lượt kiểm tra đang dở và tiến độ','Ảnh, tệp đính kèm'],
 today:['Giờ bắt đầu và nhịp ngày bạn chọn','Nội dung nhật ký riêng'],
 journal:['Hoạt động đã ghi nhận hôm nay, lựa chọn bạn đã xác nhận','Nội dung nhật ký riêng'],
 mood:['Cảm nhận bạn tự ghi hôm nay','Nội dung nhật ký riêng'],
 money:['Số dư bạn nhập, tổng đã chi trong tuần, khoản cần trả, số tiền và hạn','Ghi chú riêng của từng khoản'],
 pausebuy:['Món đang so sánh','Ghi chú riêng'],
 shopping:['Tên món chưa mua, mức cần thiết','Ghi chú riêng'],
 meal:['Bữa đã chọn, đồ đang có, ngày bạn ghi','Ảnh, ghi chú riêng'],
 pack:['Tên danh sách, món đang soạn và trạng thái','Ghi chú riêng của từng món'],
 documents:['Tên giấy tờ, mốc hết hạn, đang có hay cần chuẩn bị','Số giấy tờ, nơi cất, ghi chú'],
 homecare:['Góc đang dọn và bước đã đánh dấu','Ảnh trong nhà'],
 message:['Có bản nháp đang giữ hay không','Nội dung bản nháp, người nhận'],
 explore:['Số bạn đang hoạt động, số bài mới trong nhóm','Tin nhắn riêng, nội dung bài viết'],
 profile:['Cách hỗ trợ bạn chọn, số mục đã lưu','Thông tin đăng nhập'],
};
/** @returns {{yes:string,no:string}} */
export function coachSourceReads(id){
 const known=READS[id];if(known)return {yes:known[0],no:known[1]};
 const app=ASSISTANT_APPS.find(item=>item.id===id);
 return {yes:app?.note||'Trạng thái bạn đã lưu trong công cụ',no:'Ảnh, tệp đính kèm, mật khẩu'};
}

const MAP_ORDER=['tasks','calendar','money','documents','meal','pack','journal','explore','shopping','checklist','notes','homecare','mood'];
/** Up to `count` tools around Cò Vàng: one per group first (with data if possible), then tools with data, in a stable order. */
export function coachDataMapNodes(context,count=8){
 const tools=MAP_ORDER.map(id=>COACH_DATA_TOOLS.find(app=>app.id===id)).filter(app=>app&&COACH_DATA_SCOPES.some(scope=>scope.id===app.scope));
 const state=id=>context?.sources?.find(source=>source.id===id)?.state;
 const picked=[];
 for(const scope of COACH_DATA_SCOPES){const inScope=tools.filter(app=>app.scope===scope.id);const best=inScope.find(app=>state(app.id)==='ready')||inScope[0];if(best)picked.push(best.id);}
 for(const app of tools)if(picked.length<count&&!picked.includes(app.id)&&state(app.id)==='ready')picked.push(app.id);
 for(const app of tools)if(picked.length<count&&!picked.includes(app.id))picked.push(app.id);
 return tools.filter(app=>picked.slice(0,count).includes(app.id));
}

/** Node centres in a 340×300 box (percentages in the UI), first node at the top. */
export function coachDataMapLayout(n,width=340,height=300){
 const cx=width/2,cy=height/2-6,rx=width/2-44,ry=height/2-46;
 return Array.from({length:n},(_,k)=>{const angle=-Math.PI/2+k*2*Math.PI/n;return {x:Math.round(cx+rx*Math.cos(angle)),y:Math.round(cy+ry*Math.sin(angle))};});
}

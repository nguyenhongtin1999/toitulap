import {foldText} from './everyday-math.mjs';

/** "Làm ngay trong trò chuyện" (mẫu 124): a chip in the composer turns the next
 * message into an editable in-chat draft. Nothing is saved until the person
 * confirms the draft; the draft card itself offers Hoàn tác after saving. */
export const COACH_QUICK_TOOLS=[
 {id:'reminder',label:'Nhắc',art:'/fix-art/t-alarm.webp',prefix:'Nhắc tôi: ',verb:/^(?:nhac|dat loi nhac|dat nhac)\b/,placeholder:'Nhắc gì, lúc nào? Ví dụ: Chuyển tiền điện 20:00 thứ năm'},
 {id:'task',label:'Thêm việc',art:'/fix-art/t-planner.webp',prefix:'Thêm việc: ',verb:/^(?:them|tao) (?:mot )?viec\b/,placeholder:'Việc gì cần làm? Ví dụ: Gửi CV thứ sáu'},
 {id:'shopping',label:'Cần mua',art:'/fix-art/t-groceries.webp',prefix:'Cần mua ',verb:/^(?:can mua|mua)\b/,placeholder:'Cần mua gì? Ví dụ: trứng, rau, sữa'},
 {id:'expense',label:'Ghi chi',art:'/fix-art/t-shared-bill.webp',prefix:'Ghi chi: ',verb:/^(?:ghi (?:mot )?(?:khoan )?chi|ghi tieu|vua chi|da chi|chi (?:het )?\d)/,placeholder:'Chi gì, bao nhiêu? Ví dụ: 45k ăn trưa'},
 {id:'writing',label:'Soạn tin',art:'/writing-art/messages-v1.webp',prefix:'Soạn tin: ',verb:/^(?:soan|viet) (?:tin|loi)\b/,placeholder:'Muốn nhắn gì? Ví dụ: báo trễ 15 phút'},
];
export const COACH_QUICK_TOOL_IDS=COACH_QUICK_TOOLS.map(tool=>tool.id);
export const coachQuickTool=id=>COACH_QUICK_TOOLS.find(tool=>tool.id===id)||null;

/** The request the in-chat draft understands, e.g. "Nhắc tôi: Chuyển tiền điện 20:00 thứ năm". */
export function coachQuickRequest(id,text){
 const tool=coachQuickTool(id),value=String(text??'').normalize('NFC').trim();
 if(!tool||!value)return value;
 return (tool.verb.test(foldText(value))?value:tool.prefix+value).slice(0,500);
}

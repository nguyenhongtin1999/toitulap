const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
const str=(x,max)=>typeof x==='string'&&x.length<=max;
export const CHECKLIST_SITUATIONS={send:'Gửi hồ sơ',appointment:'Cuộc hẹn',trip:'Đi xa',room:'Xem phòng',bill:'Kiểm tra hóa đơn',meal:'Chuẩn bị bữa ăn'};
export const CHECKLIST_SITUATION_TEMPLATES={'before-send':'send','before-appointment':'appointment','trip-bag':'trip','view-room':'room','monthly-bills':'bill','quick-meal':'meal'};
const field=(key,label,max=300,type='text',placeholder='')=>({key,label,max,type,placeholder});
export const CHECKLIST_SITUATION_FIELDS={
 send:[field('recipient','Người hoặc nơi nhận',100),field('subject','Tiêu đề / việc cần gửi',150),field('body','Nội dung muốn gửi',1200,'textarea'),field('files','Tên tệp, phiên bản cần dùng',200)],
 appointment:[field('day','Ngày hẹn',10,'date'),field('time','Giờ hẹn',5,'time'),field('place','Địa điểm / đường dẫn',150),field('carry','Đồ hoặc tài liệu cần mang',400,'textarea','Mỗi dòng một món'),field('preparation','Điều cần chuẩn bị',400,'textarea')],
 trip:[field('day','Ngày khởi hành',10,'date'),field('destination','Nơi đến',120),field('transport','Phương án di chuyển',150),field('pending','Phần cần chuẩn bị hoặc còn chờ',400,'textarea')],
 room:[field('rent','Tiền thuê / tháng đã hỏi',80),field('fees','Các khoản phí đã hỏi',250,'textarea'),field('deposit','Tiền cọc và điều kiện hoàn cọc',250,'textarea'),field('questions','Câu hỏi chưa rõ',500,'textarea'),field('observations','Điều đã quan sát / nơi cất ảnh',500,'textarea')],
 bill:[field('amount','Số tiền trên hóa đơn',80),field('due','Ngày đến hạn đã đối chiếu',10,'date'),field('unclear','Thông tin hoặc phụ phí chưa rõ',500,'textarea'),field('proof','Nơi cất hóa đơn / xác nhận',250)],
 meal:[field('ingredients','Nguyên liệu cần dùng',600,'textarea','Mỗi dòng một nguyên liệu'),field('missing','Món còn thiếu bạn muốn mua',600,'textarea','Mỗi dòng một món'),field('note','Lượng cần dùng / điều cần kiểm tra',300,'textarea')],
};
const sources={send:['manual','dossier'],appointment:['manual','reminder'],trip:['manual','packing','trip'],room:['manual','room'],bill:['manual','payment'],meal:['manual','meal','recipe']};
export function checklistSituationKind(templateId){return Object.hasOwn(CHECKLIST_SITUATION_TEMPLATES,templateId)?CHECKLIST_SITUATION_TEMPLATES[templateId]:null;}
export function validChecklistContextDay(x){if(x==='')return true;if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x)||x<'1900-01-01'||x>'2200-12-31')return false;const d=new Date(x+'T12:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===x;}
export function validChecklistContext(x,templateId){
 if(!object(x)||x.version!==1||!Object.hasOwn(sources,x.kind)||checklistSituationKind(templateId)!==x.kind||!sources[x.kind].includes(x.recordKind)||!str(x.recordId,120)||!x.recordId.trim()||!str(x.label,80)||!x.label.trim()||!str(x.fingerprint,16)||!/^([a-f0-9]{8}|)$/.test(x.fingerprint)||!str(x.occurrence,10)||!validChecklistContextDay(x.occurrence)||!object(x.fields))return false;
 const definitions=CHECKLIST_SITUATION_FIELDS[x.kind];
 if(!Object.entries(x.fields).every(([key,value])=>{const f=definitions.find(field=>field.key===key);return f&&str(value,f.max)&&(f.type!=='date'||validChecklistContextDay(value))&&(f.type!=='time'||value===''||/^([01]\d|2[0-3]):[0-5]\d$/.test(value));}))return false;
 return x.paperIds===undefined||(x.kind==='send'&&Array.isArray(x.paperIds)&&x.paperIds.length<=8&&new Set(x.paperIds).size===x.paperIds.length&&x.paperIds.every(id=>str(id,120)&&id.trim()));
}
export function checklistContextKey(context){return context?JSON.stringify([context.kind,context.recordKind,context.recordId,context.occurrence]):'';}
export function checklistContextTemplate(template,context){
 if(!context)return template;
 const labels=context.kind==='bill'?['Đối chiếu tên khoản, số tiền và nơi nhận với hóa đơn gốc','Kiểm tra ngày đến hạn của khoản này','Làm rõ phụ phí, kỳ tính tiền và thông tin còn thiếu','Chọn bước xử lý cho khoản đã đối chiếu','Ghi nơi cất xác nhận nếu đã tự thanh toán']:null;
 return labels?{...template,items:template.items.map((item,index)=>({...item,label:labels[index]||item.label}))}:template;
}

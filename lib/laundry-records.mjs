export const LAUNDRY_RECEIPTS_KEY='ttl-os-laundry-receipts-v1';
export const LAUNDRY_RECEIPT_LIMIT=20;
const itemIds=['shirts','bottoms','towels','bedding','other'];
const labels={shirts:'Áo các loại',bottoms:'Quần / váy',towels:'Khăn',bedding:'Ga / vỏ gối',other:'Món khác'};
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const text=(v,max)=>typeof v==='string'&&v.length<=max;
export const emptyLaundryReceipts=()=>({version:1,receipts:[]});
export function validLaundryDate(value){
 if(value==='')return true;
 if(typeof value!=='string'||!/^20\d{2}-\d{2}-\d{2}$/.test(value))return false;
 const d=new Date(value+'T00:00:00.000Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===value;
}
export function laundryReceiptDifference(receipt){
 const differences=receipt.items.map(item=>({id:item.id,label:labels[item.id],sent:item.count,received:receipt.received[item.id],missing:Math.max(0,item.count-receipt.received[item.id]),extra:Math.max(0,receipt.received[item.id]-item.count)}));
 return {items:differences,total:receipt.items.reduce((n,i)=>n+i.count,0),received:differences.reduce((n,i)=>n+i.received,0),missing:differences.reduce((n,i)=>n+i.missing,0),extra:differences.reduce((n,i)=>n+i.extra,0),matched:differences.every(i=>i.sent===i.received)};
}
export function validLaundryReceipt(receipt){
 if(!object(receipt)||Object.keys(receipt).some(k=>!['id','createdAt','shop','pickupDate','note','issueNote','estimatedTotal','items','received','qualityChecked','status'].includes(k)))return false;
 if(!object(receipt)||!text(receipt.id,64)||!/^[-a-zA-Z0-9]{8,64}$/.test(receipt.id)||!text(receipt.createdAt,24)||!Number.isFinite(Date.parse(receipt.createdAt))||new Date(receipt.createdAt).toISOString()!==receipt.createdAt)return false;
 if(!text(receipt.shop,80)||!text(receipt.note,600)||!text(receipt.issueNote,600)||!validLaundryDate(receipt.pickupDate)||!['waiting','done'].includes(receipt.status)||typeof receipt.qualityChecked!=='boolean')return false;
 if(receipt.estimatedTotal!==null&&(!Number.isSafeInteger(receipt.estimatedTotal)||receipt.estimatedTotal<0||receipt.estimatedTotal>1_100_000_000_000))return false;
 if(!Array.isArray(receipt.items)||receipt.items.length<1||receipt.items.length>5||!receipt.items.every(i=>object(i)&&Object.keys(i).length===2&&itemIds.includes(i.id)&&Number.isInteger(i.count)&&i.count>=1&&i.count<=99)||new Set(receipt.items.map(i=>i.id)).size!==receipt.items.length)return false;
 if(!object(receipt.received)||Object.keys(receipt.received).length!==receipt.items.length||!receipt.items.every(i=>Number.isInteger(receipt.received[i.id])&&receipt.received[i.id]>=0&&receipt.received[i.id]<=99))return false;
 return receipt.status!=='done'||(receipt.qualityChecked&&laundryReceiptDifference(receipt).matched);
}
export function validLaundryReceipts(value){return object(value)&&Object.keys(value).length===2&&value.version===1&&Array.isArray(value.receipts)&&value.receipts.length<=LAUNDRY_RECEIPT_LIMIT&&value.receipts.every(validLaundryReceipt)&&new Set(value.receipts.map(r=>r.id)).size===value.receipts.length;}
export function restoreLaundryReceipts(raw){try{const value=JSON.parse(raw||'null');return validLaundryReceipts(value)?value:emptyLaundryReceipts();}catch{return emptyLaundryReceipts();}}
export function addLaundryReceipt(book,draft,id,createdAt){
 if(!validLaundryReceipts(book)||book.receipts.length>=LAUNDRY_RECEIPT_LIMIT)return null;
 if(!object(draft)||!text(draft.shop,80)||!text(draft.note,600)||!Array.isArray(draft.items)||!draft.items.every(i=>object(i)))return null;
 const receipt={id,createdAt,shop:draft.shop.trim(),pickupDate:draft.pickupDate,note:draft.note.trim(),issueNote:'',estimatedTotal:draft.estimatedTotal,items:draft.items.map(i=>({id:i.id,count:i.count})),received:Object.fromEntries(draft.items.map(i=>[i.id,0])),qualityChecked:false,status:'waiting'};
 if(!validLaundryReceipt(receipt)||book.receipts.some(r=>r.id===id))return null;
 return {...book,receipts:[receipt,...book.receipts]};
}
export function reviewLaundryReceipt(book,id,received,qualityChecked,issueNote,complete=false){
 if(!validLaundryReceipts(book))return null;const current=book.receipts.find(r=>r.id===id);if(!current||current.status==='done')return null;
 const next={...current,received,qualityChecked,issueNote:typeof issueNote==='string'?issueNote.trim():issueNote,status:complete?'done':'waiting'};
 if(!validLaundryReceipt(next))return null;
 return {...book,receipts:book.receipts.map(r=>r.id===id?next:r)};
}
export function removeLaundryReceipt(book,id){if(!validLaundryReceipts(book))return null;return {...book,receipts:book.receipts.filter(r=>r.id!==id)};}
export function laundryReceiptText(receipt){
 const d=laundryReceiptDifference(receipt);
 return ['TÔI TỰ LẬP · PHIẾU GỬI GIẶT',receipt.shop?'Tiệm: '+receipt.shop:'Tiệm: chưa ghi tên',receipt.pickupDate?'Ngày hẹn nhận: '+receipt.pickupDate:'Ngày hẹn nhận: chưa chốt',`Đã gửi: ${d.total} món.`,...d.items.map(i=>`${i.label}: gửi ${i.sent}, đã đối chiếu nhận ${i.received}${i.missing?`, còn thiếu ${i.missing}`:''}${i.extra?`, dư ${i.extra} cần kiểm tra đúng chủ`:''}.`),receipt.estimatedTotal===null?'Chưa lưu giá tạm tính.':`Giá tạm tính: ${new Intl.NumberFormat('vi-VN').format(receipt.estimatedTotal)} đồng; cần xác nhận giá cuối cùng.`,receipt.note?'Lời dặn khi gửi: '+receipt.note:'',receipt.issueNote?'Vấn đề khi nhận: '+receipt.issueNote:'',receipt.status==='done'?'Đã xác nhận nhận đủ và kiểm tra tình trạng.':'Chưa xác nhận nhận đủ / đúng tình trạng.'].filter(Boolean).join('\n');
}
export function laundryMissingMessage(receipt){
 const d=laundryReceiptDifference(receipt),problems=d.items.filter(i=>i.missing||i.extra).map(i=>`${i.label.toLowerCase()}: gửi ${i.sent}, nhận ${i.received}`);
 return ['Mình đang đối chiếu đồ giặt'+(receipt.shop?' ở '+receipt.shop:'')+'.',problems.length?'Hiện có chênh lệch: '+problems.join('; ')+'.':'Số món đã khớp.',receipt.issueNote.trim(),problems.length||receipt.issueNote.trim()?'Nhờ tiệm kiểm tra giúp trước khi mình chốt nhận đồ.':'Mình sẽ kiểm tra đồ khô, đúng đồ và tình trạng trước khi chốt nhận.'].filter(Boolean).join(' ');
}

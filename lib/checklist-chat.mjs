import {checklistAnalysisSpec,validateChecklistAnalysisSnapshot,parseChecklistAnalysis,checklistSimulatedAnalysis,checklistSuggestedStep} from './checklist-analysis.mjs';
import {validChecklistFeedback} from './checklist-benefits.mjs';
import {foldText} from './everyday-math.mjs';

const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const text=(value,max)=>typeof value==='string'&&value.trim().length>0&&value.length<=max;
const fields=['version','templateId','runId','updatedAt','title','description','group','kind','cadence','style','minutes','items','analysis','mode','feedback'];
const snapshotOf=value=>({templateId:value.templateId,runId:value.runId,updatedAt:value.updatedAt,items:value.items.map(({id,state,answer,note,result})=>({id,state,answer,note,result}))});

/** The attachment is a copy of the selected checklist, never a reference to another account's store. */
export function validChecklistChatAttachment(value){
 try{
  if(!object(value)||Object.keys(value).some(key=>!fields.includes(key))||value.version!==1||!text(value.title,150)||!text(value.description,600)||!text(value.group,100)||!['checklist','survey','reminder','event'].includes(value.kind)||!['day','week','month','once'].includes(value.cadence)||!text(value.style,30)||!Number.isInteger(value.minutes)||value.minutes<0||value.minutes>120||!['simulated','live'].includes(value.mode)||!Array.isArray(value.items))return false;
  const clean=validateChecklistAnalysisSnapshot(snapshotOf(value));
  if(value.updatedAt>8_640_000_000_000_000||value.kind!==(checklistAnalysisSpec(value.templateId).template.kind||'checklist'))return false;
  if(value.items.some(item=>!object(item)||Object.keys(item).some(key=>!['id','label','state','answer','note','result'].includes(key))||!text(item.label,500)))return false;
  parseChecklistAnalysis(value.analysis,clean);
  if(value.feedback!==undefined&&!validChecklistFeedback(value.feedback,{kind:value.kind,items:value.items}))return false;
  return JSON.stringify(value).length<=16000;
 }catch{return false;}
}

export function createChecklistChatAttachment(snapshot,analysis,mode,feedback){
 const clean=validateChecklistAnalysisSnapshot(snapshot),template=checklistAnalysisSpec(clean.templateId).template;
 const attachment={version:1,templateId:clean.templateId,runId:clean.runId,updatedAt:clean.updatedAt,title:template.title,description:template.description,group:template.group,kind:template.kind||'checklist',cadence:template.cadence,style:template.style,minutes:template.minutes,items:clean.items.map(item=>({...item,label:template.items.find(row=>row.id===item.id).label})),analysis:parseChecklistAnalysis(analysis,clean),mode,...(feedback?{feedback:structuredClone(feedback)}:{})};
 if(!validChecklistChatAttachment(attachment))throw new Error('Chưa chuyển được nội dung checklist. Hãy mở lại phần phân tích.');
 return structuredClone(attachment);
}

export const checklistChatAction=value=>({label:'Mở nội dung checklist',destination:'checklist',recordKind:'checklist',recordId:value.runId});
export function checklistChatIntro(attachment,at){
 return {text:attachment.analysis.summary,detail:{title:attachment.mode==='simulated'?'Phân tích giả lập':'Phân tích AI',mode:'check',sourceIds:[],steps:[],actions:[checklistChatAction(attachment)],followUps:['Bước tiếp theo là gì?','Vì sao chọn việc này?','Chuẩn bị một việc từ checklist'],at}};
}

/** Resolve only this branch. A new topic stops implicit checklist follow-ups. */
export function checklistChatContext(messages,requireFocus=true){
 if(!Array.isArray(messages))return null;
 const message=messages.findLast(row=>row.role==='user'&&validChecklistChatAttachment(row.checklist));
 if(!message)return null;
 const latest=messages.findLast(row=>row.role==='assistant');
 return !requireFocus||latest?.detail?.actions?.some(action=>action.destination==='checklist'&&action.recordKind==='checklist'&&action.recordId===message.checklist.runId)?message.checklist:null;
}

const brief=(value,max=150)=>{const line=value.replace(/\s+/g,' ').trim();return line.length>max?line.slice(0,max-1).trimEnd()+'…':line;};
export function checklistChatReply(query,messages,context){
 const q=foldText(query).trim(),explicit=/checklist|khao sat|danh sach (nay|vua)|ket qua (nay|vua)|phan tich (nay|vua)/.test(q);
 const attachment=checklistChatContext(messages,!explicit);
 if(!attachment)return null;
 if(!explicit&&messages.findLast(row=>row.role==='assistant')?.quickRequest)return null;
 const next=/^(buoc tiep theo|lam gi tiep|tiep tuc|chia nho|mot buoc|toi nen lam gi|nen lam gi)|goi y.*(buoc|tiep)|giup toi.*(checklist|chia nho)/.test(q);
 const why=/^(vi sao|tai sao|giai thich)|phan tich (them|ky|sau)/.test(q),short=/^(ngan hon|noi ngan|gon hon|tom tat)/.test(q),refresh=/^(cap nhat lai|kiem tra lai|xem lai)/.test(q);
 const prepare=/(chuan bi|tao|them|lap).*(mot viec|viec tu checklist)|chuyen.*(vao viec|thanh viec)/.test(q);
 const named=attachment.items.find(item=>q.includes(foldText(item.label)));
 if(!explicit&&!next&&!why&&!short&&!refresh&&!prepare&&!named)return null;
 const pending=attachment.items.filter(item=>['needs_action','waiting'].includes(item.state));
 const referenced=attachment.analysis.observations.flatMap(point=>point.itemIds);
 const point=named||pending.find(item=>referenced.includes(item.id))||pending[0]||attachment.items.find(item=>item.state==='checked');
 const step=point?checklistSuggestedStep(attachment.templateId,point.id):'Chọn một điều trong lượt này bạn muốn giữ khi tiếp tục.';
 const evidence=point?(point.note?` Bạn ghi: “${brief(point.note)}”.`:point.result?` Kết quả bạn đã lưu: “${brief(point.result)}”.`:''):'';
 const basis='Dựa trên bản “'+attachment.title+'” đã chuyển vào chat';
 let title='Một bước phù hợp với lượt này',copy=attachment.analysis.summary,steps=[];
 if(prepare){
  const request=brief('Tạo việc '+step,480);
  return {text:'Mình chuẩn bị một việc từ “'+attachment.title+'”. Xem lại tên và ngày dự kiến rồi xác nhận lưu vào Việc của tôi.',quickRequest:request,quickAt:context.at,detail:{title:'Một việc từ checklist để bạn duyệt',mode:'prepare',sourceIds:[],steps:[],actions:[checklistChatAction(attachment)],followUps:[],at:context.at}};
 }
 if(next||named){
  copy=point?basis+': '+(point.state==='waiting'?'“'+point.label+'” đang chờ. Làm rõ điều còn phụ thuộc và đặt mốc xem lại.':pending.length?'hãy bắt đầu từ “'+point.label+'”. Chọn một kết quả nhỏ có thể kiểm chứng khi làm xong.':'các mục áp dụng đã được bạn xác nhận. Chọn một bước để biến sự chuẩn bị thành kết quả thực tế.')+evidence:basis+': xem lại mục bạn muốn tiếp tục.';
  steps=[step];
 }else if(why){
  title='Vì sao ưu tiên phần này?';
  copy=basis+': '+(pending.length?pending.length+' mục còn cần xử lý hoặc đang chờ. '+attachment.analysis.summary:'chưa có mục áp dụng nào được ghi là cần xử lý. '+attachment.analysis.summary)+evidence;
 }else if(short){title='Gợi ý ngắn cho lượt này';copy=step;}
 else if(refresh){title='Nhìn lại bản checklist đã chuyển';copy=basis+'. '+checklistSimulatedAnalysis(snapshotOf(attachment),1).summary+' Nếu vừa sửa checklist, chuyển bản mới vào chat để dùng đúng nội dung mới.';}
 else{copy=basis+'. '+attachment.analysis.summary+evidence;steps=[step];}
 return {text:copy,detail:{title,mode:why||refresh?'check':'help',sourceIds:[],steps,actions:[checklistChatAction(attachment)],followUps:['Bước tiếp theo là gì?','Chuẩn bị một việc từ checklist','Ngắn hơn'],at:context.at}};
}

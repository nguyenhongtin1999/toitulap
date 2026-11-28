import {incidentBranchBook,incidentTicketCase} from './incident-branch';
import {incidentTicketCaseId,normalizeIncidentCase,validIncidentCaseId} from './incident-context-record.mjs';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {emptyIncidentToolDraft,incidentCaseMessage,type IncidentToolDraft} from './incident-tools';
import type {IncidentPlaybook} from './incident-playbook-types';
import type {Incident,IncidentTicket,IncidentFollowup,IncidentTab} from './incident-types';
import {validChecklistContextDay} from './checklist-context.mjs';
import {INCIDENT_FOLLOWUP_STATUS,validIncidentFollowup,validIncidentFollowupDraft,sameIncidentFollowup,incidentFollowupProblem} from './incident-followup-record.mjs';
import {validReminderHandoffId,type ReminderHandoffDraft} from './reminder-handoff';
import {readIncidentFollowupProposal,type IncidentFollowupProposal} from './incident-followup-proposal';

export type IncidentFollowupEditor={value:IncidentFollowup;expected:IncidentFollowup|null;replacesCurrent?:true};
export type IncidentFollowupRequest=IncidentFollowupEditor&{incidentId:string};
export type IncidentCaseView={stages:number[];tool:boolean;message:boolean;related:boolean;obstacles?:string[]};
export type IncidentWorkspace={branchId:string;tool:IncidentToolDraft;drafts?:Record<string,IncidentToolDraft>;views?:Record<string,IncidentCaseView>;followup?:IncidentFollowupEditor;proposal?:IncidentFollowupProposal;reminders?:Record<string,IncidentReminderDraft>};
export type IncidentSession={owner:string;entries:Record<string,IncidentWorkspace>};
export const createIncidentSession=(owner:string):IncidentSession=>({owner,entries:{}});
export const emptyIncidentWorkspace=(id:string,caseId?:string):IncidentWorkspace=>{const book=INCIDENT_PLAYBOOKS[id],branchId=validIncidentCaseId(id,caseId)?caseId!:book.branches[0].id;return {branchId,tool:emptyIncidentToolDraft(book,incidentCaseMessage(id,branchId,book.message).draft)};};
const cloneTool=(tool:IncidentToolDraft):IncidentToolDraft=>({...tool,values:{...tool.values},checked:[...tool.checked]});
const cloneWorkspace=(value:IncidentWorkspace):IncidentWorkspace=>({branchId:value.branchId,tool:cloneTool(value.tool),...(value.drafts?{drafts:Object.fromEntries(Object.entries(value.drafts).map(([id,tool])=>[id,cloneTool(tool)]))}:{}),...(value.views?{views:Object.fromEntries(Object.entries(value.views).map(([id,view])=>[id,{...view,stages:[...view.stages],...(view.obstacles?{obstacles:[...view.obstacles]}:{})}]))}:{}),...(value.followup?{followup:{value:{...value.followup.value},expected:value.followup.expected?{...value.followup.expected}:null,...(value.followup.replacesCurrent?{replacesCurrent:true as const}:{})}}:{}),...(value.proposal?{proposal:{...value.proposal}}:{}),...(value.reminders?{reminders:Object.fromEntries(Object.entries(value.reminders).map(([id,draft])=>[id,{...draft}]))}:{})});
function validTool(baseBook:IncidentPlaybook,t:IncidentToolDraft,branchId:string){
 const book=incidentBranchBook(baseBook,branchId);
 const limits:Record<string,number>=book.tool.kind==='record'?Object.fromEntries((book.tool.fields||[]).map(f=>[f.id,300])):book.tool.kind==='budget'?{cash:18,food:18,travel:18,essential:18}:book.tool.kind==='rent'?{due:18,cash:18,reserve:18,plan:180}:book.tool.kind==='quote'?{fee0:18,fee1:18,fee2:18,vendor:140}:book.tool.kind==='eta'?{start:5,prep:3,travel:3,last:3,buffer:3}:book.tool.kind==='grounding'?{next:300}:book.tool.kind==='bill'?{previous:13,current:13,price:18,fees:18,billed:18}:{};
 return !!t&&typeof t.message==='string'&&t.message.length<=3000&&Number.isInteger(t.ground)&&t.ground>=0&&t.ground<3&&!!t.values&&typeof t.values==='object'&&!Array.isArray(t.values)&&Object.entries(t.values).every(([key,v])=>Object.hasOwn(limits,key)&&typeof v==='string'&&v.length<=limits[key])&&Array.isArray(t.checked)&&new Set(t.checked).size===t.checked.length&&t.checked.every(item=>book.tool.items?.includes(item));
}
function validWorkspace(id:string,value:IncidentWorkspace){
 const book=Object.hasOwn(INCIDENT_PLAYBOOKS,id)?INCIDENT_PLAYBOOKS[id]:undefined;if(!book||!value||!book.branches.some(b=>b.id===value.branchId)||!validTool(book,value.tool,value.branchId))return false;
 const validViews=value.views===undefined||!!value.views&&typeof value.views==='object'&&!Array.isArray(value.views)&&Object.entries(value.views).every(([id,v])=>book.branches.some(b=>b.id===id)&&!!v&&Array.isArray(v.stages)&&v.stages.every(n=>Number.isInteger(n)&&n>=0&&n<=2)&&new Set(v.stages).size===v.stages.length&&typeof v.tool==='boolean'&&typeof v.message==='boolean'&&typeof v.related==='boolean'&&(v.obstacles===undefined||Array.isArray(v.obstacles)&&new Set(v.obstacles).size===v.obstacles.length&&v.obstacles.every(key=>book.branches.find(b=>b.id===id)?.obstacles?.some(item=>item.id===key))));
 const validReminders=value.reminders===undefined||!!value.reminders&&typeof value.reminders==='object'&&!Array.isArray(value.reminders)&&Object.entries(value.reminders).every(([key,draft])=>(key==='unlinked'||validIncidentCaseId(id,key))&&validIncidentReminderDraft(draft));
 return validViews&&validReminders&&(value.proposal===undefined||!!readIncidentFollowupProposal(id,value.proposal))&&(value.drafts===undefined||!!value.drafts&&typeof value.drafts==='object'&&!Array.isArray(value.drafts)&&Object.entries(value.drafts).every(([id,tool])=>book.branches.some(b=>b.id===id)&&validTool(book,tool,id)))&&(value.followup===undefined||!!value.followup&&validIncidentFollowupDraft(value.followup.value)&&(value.followup.replacesCurrent===undefined||value.followup.replacesCurrent===true&&value.followup.expected!==null)&&(value.followup.value.caseId===undefined||validIncidentCaseId(id,value.followup.value.caseId))&&(value.followup.expected===null||validIncidentFollowup(value.followup.expected)&&(value.followup.expected.caseId===undefined||validIncidentCaseId(id,value.followup.expected.caseId))));
}
/** Archive the current case before selecting another; never relabel its private input. */
export function selectIncidentBranch(id:string,workspace:IncidentWorkspace,branchId:string):IncidentWorkspace{
 const book=Object.hasOwn(INCIDENT_PLAYBOOKS,id)?INCIDENT_PLAYBOOKS[id]:undefined;
 if(!book||!validWorkspace(id,workspace)||!book.branches.some(b=>b.id===branchId)||branchId===workspace.branchId)return workspace;
 const drafts={...workspace.drafts,[workspace.branchId]:cloneTool(workspace.tool)},tool=Object.hasOwn(drafts,branchId)?cloneTool(drafts[branchId]):emptyIncidentToolDraft(book,incidentCaseMessage(id,branchId,book.message).draft);
 return {...workspace,branchId,tool,drafts};
}
/** Memory only. Callers discard the entire session when the account changes. */
export function readIncidentWorkspace(session:IncidentSession,owner:string,id:string){const value=session.owner===owner?session.entries[id]:undefined;return value&&validWorkspace(id,value)?cloneWorkspace(value):undefined;}
export function rememberIncidentWorkspace(session:IncidentSession,owner:string,id:string,value:IncidentWorkspace){return session.owner===owner&&validWorkspace(id,value)?{...session,entries:{...session.entries,[id]:cloneWorkspace(value)}}:session;}

/** Ticket entry resumes its saved case; explicit search still wins. Other drafts stay archived. */
export function incidentWorkspaceForRoute(session:IncidentSession,owner:string,id:string,tab:IncidentTab,ticket?:IncidentTicket,requestedCaseId?:string){
 if(session.owner!==owner)return emptyIncidentWorkspace(id,requestedCaseId);
 const linked=ticket?.incidentId===id?incidentTicketCaseId(ticket):undefined;
 const target=requestedCaseId??(tab==='ticket'?linked:undefined),workspace=readIncidentWorkspace(session,owner,id)||emptyIncidentWorkspace(id,linked);
 return target?selectIncidentBranch(id,workspace,target):workspace;
}

export type IncidentCaptureRequest={incidentId:string;text:string;expected:string|null;mode:'append'|'replace';caseId?:string};
export type IncidentActionResult={ok:boolean;message:string};
export const incidentCaptureText=(before:string|null,text:string,mode:'append'|'replace')=>mode==='replace'||!before||before===text?text:before+'\n\n'+text;
export function prepareIncidentCreate(owner:string,currentOwner:string,tickets:Readonly<Record<string,IncidentTicket>>,request:{incidentId:string;caseId?:string}){
 if(owner!==currentOwner)throw new Error('Tài khoản đã thay đổi. Mở lại phiếu trong tài khoản hiện tại.');
 if(!Object.hasOwn(INCIDENT_PLAYBOOKS,request.incidentId)||request.caseId!==undefined&&!validIncidentCaseId(request.incidentId,request.caseId))throw new Error('Chọn đúng tình huống trước khi tạo phiếu.');
 const current=tickets[request.incidentId];if(current){if(current.incidentId!==request.incidentId)throw new Error('Phiếu hiện có chưa khớp. Mở lại danh sách để kiểm tra.');return tickets;}
 return {...tickets,[request.incidentId]:{incidentId:request.incidentId,completedSteps:[],contact:'',evidence:'',checkpoint:'',safe:false,...(request.caseId?{caseId:request.caseId}:{})}};
}
/** Prepare an exact update; never drop old text, reset safety, or accept a stale review. */
export function prepareIncidentCapture(owner:string,currentOwner:string,tickets:Readonly<Record<string,IncidentTicket>>,request:IncidentCaptureRequest){
 if(owner!==currentOwner)throw new Error('Tài khoản đã thay đổi. Mở lại phiếu trong tài khoản hiện tại.');
 if(!Object.hasOwn(INCIDENT_PLAYBOOKS,request.incidentId)||!['append','replace'].includes(request.mode)||typeof request.text!=='string'||!request.text.trim()||request.text.length>2000)throw new Error('Nội dung chưa phù hợp để giữ trong phiếu. Bạn có thể dùng Ghi nhanh.');
 if(request.caseId!==undefined&&!validIncidentCaseId(request.incidentId,request.caseId))throw new Error('Tình huống của kết quả không khớp với phiếu. Mở lại công cụ để giữ kết quả.');
 const current=tickets[request.incidentId];
 if((current?.evidence??null)!==request.expected||current&&current.incidentId!==request.incidentId)throw new Error('Phiếu đã thay đổi. Đóng phần xem lại rồi chọn giữ kết quả một lần nữa.');
 const evidence=incidentCaptureText(current?.evidence??null,request.text,request.mode);
 if(evidence.length>2000)throw new Error('Nội dung ghép vượt 2.000 ký tự. Giữ riêng ở Ghi nhanh, hoặc xem và chọn thay phần thông tin cũ.');
 const ticket:IncidentTicket=current?{...current,evidence}:{incidentId:request.incidentId,completedSteps:[],contact:'',evidence,checkpoint:'',safe:false,...(request.caseId?{caseId:request.caseId}:{})};
 return {...tickets,[request.incidentId]:ticket};
}

export const readIncidentFollowup=(ticket?:IncidentTicket):IncidentFollowup|null=>ticket&&validIncidentFollowup(ticket.followup)?{...normalizeIncidentCase(ticket.followup,ticket.incidentId)}:null;
/** Update only the reviewed follow-up. Other ticket fields may change independently. */
export function prepareIncidentFollowup(owner:string,currentOwner:string,tickets:Readonly<Record<string,IncidentTicket>>,request:IncidentFollowupRequest){
 if(owner!==currentOwner)throw new Error('Tài khoản đã thay đổi. Mở lại phiếu trong tài khoản hiện tại.');
 if(!Object.hasOwn(INCIDENT_PLAYBOOKS,request.incidentId))throw new Error('Không tìm thấy sự cố cần theo dõi.');
 const current=tickets[request.incidentId];
 if(!current||current.incidentId!==request.incidentId)throw new Error('Mở hoặc tạo phiếu trước khi lưu việc theo dõi.');
 if(!sameIncidentFollowup(readIncidentFollowup(current),request.expected))throw new Error('Việc theo dõi đã thay đổi. Chọn “Huỷ sửa” rồi mở bản đã lưu để sửa tiếp.');
 if(request.replacesCurrent!==undefined&&(request.replacesCurrent!==true||request.expected===null))throw new Error('Mở lại gợi ý để xem việc hiện tại trước khi thay.');
 const problem=incidentFollowupProblem(request.value);if(problem)throw new Error(problem);
 const {task,contact,status,outcome,caseId}=request.value;
 if(caseId!==undefined&&!validIncidentCaseId(request.incidentId,caseId))throw new Error('Chọn tình huống thuộc đúng sự cố này.');
 const next:IncidentTicket={...current,followup:{task,contact,status,outcome,...(caseId?{caseId}:{})}};
 if(Object.hasOwn(request.value,'caseId')){if(caseId)next.caseId=caseId;else delete next.caseId;}
 return {...tickets,[request.incidentId]:next};
}

/** Prepare a new task for review. No ticket, reminder or provider action is saved here. */
export function incidentFollowupProposalDraft(id:string,value:IncidentFollowupProposal,current:IncidentFollowup|null):IncidentFollowupEditor{
 const proposal=readIncidentFollowupProposal(id,value);if(!proposal||current!==null&&!validIncidentFollowup(current))throw new Error('Gợi ý chưa khớp. Mở lại đúng điểm vướng để tiếp tục.');
 const branch=INCIDENT_PLAYBOOKS[id].branches.find(b=>b.id===proposal.caseId)!,obstacle=branch.obstacles!.find(item=>item.id===proposal.obstacleId)!;
 const task='Xác nhận: '+obstacle.expect;
 if(task.length>240)throw new Error('Gợi ý quá dài. Hãy tự ghi một việc ngắn hơn trong phiếu.');
 return {expected:current?{...current}:null,value:{task,contact:'',status:'todo',outcome:'',caseId:proposal.caseId},...(current?{replacesCurrent:true}:{})};
}
/** First explicit save creates the ticket and its task in one snapshot. */
export function prepareIncidentFollowupSave(owner:string,currentOwner:string,tickets:Readonly<Record<string,IncidentTicket>>,request:IncidentFollowupRequest){
 const base=Object.hasOwn(tickets,request.incidentId)?tickets:prepareIncidentCreate(owner,currentOwner,tickets,{incidentId:request.incidentId,caseId:request.value.caseId});
 return prepareIncidentFollowup(owner,currentOwner,base,request);
}
export function incidentFollowupMessage(incident:Incident,value:IncidentFollowup){
 if(!validIncidentFollowup(value))throw new Error('Việc theo dõi chưa đầy đủ.');
 const label=validIncidentCaseId(incident.id,value.caseId)?INCIDENT_PLAYBOOKS[incident.id].branches.find(b=>b.id===value.caseId)?.label:undefined;
 return ['Chào '+(value.contact.trim()||'bạn')+',','Mình muốn hỏi lại về việc: '+incident.title+(label?' · '+label:'')+'.','Điều cần xác nhận: '+value.task,...(value.outcome.trim()?['Thông tin mình đã ghi: '+value.outcome]:[]),'Bạn có thể cập nhật kết quả và cho mình biết bước tiếp theo hoặc mốc phản hồi dự kiến không? Cảm ơn bạn.'].join('\n\n');
}

export type IncidentReminderDraft=ReminderHandoffDraft;
/** Incomplete fields are valid session drafts; date/future checks apply on handoff. */
export function validIncidentReminderDraft(value:unknown):value is IncidentReminderDraft{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const draft=value as Record<string,unknown>;
 return Object.keys(draft).every(key=>['id','title','day','time'].includes(key))&&validReminderHandoffId(draft.id)&&typeof draft.title==='string'&&draft.title.length<=150&&typeof draft.day==='string'&&draft.day.length<=10&&typeof draft.time==='string'&&draft.time.length<=5;
}
export function incidentReminderSeed(incident:Incident,at=Date.now(),followup?:IncidentFollowup|null):IncidentReminderDraft{
 const parts=new Intl.DateTimeFormat('en-GB',{year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23',timeZone:'Asia/Ho_Chi_Minh'}).formatToParts(new Date(at+30*60_000));
 const part=(key:string)=>parts.find(p=>p.type===key)?.value||'';
 const title=followup&&validIncidentFollowup(followup)&&followup.status!=='reviewed'?'Kiểm tra: '+followup.task.slice(0,140):'Kiểm tra lại: '+incident.title;
 return {title,day:part('year')+'-'+part('month')+'-'+part('day'),time:part('hour')+':'+part('minute')};
}
export function incidentReminderError(value:IncidentReminderDraft,at=Date.now()){
 if(value.id!==undefined&&!validReminderHandoffId(value.id))return 'Bản nháp lời nhắc chưa hợp lệ. Chọn bỏ nháp rồi đặt mốc mới.';
 if(!value.title.trim()||value.title.length>150)return 'Nhập điều muốn kiểm tra, tối đa 150 ký tự.';
 if(!value.day||!validChecklistContextDay(value.day)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(value.time))return 'Chọn ngày và giờ hợp lệ.';
 if(Date.parse(value.day+'T'+value.time+':00+07:00')<=at)return 'Mốc này đã qua. Chọn một thời điểm phía trước.';
 return '';
}
export function incidentTicketText(incident:Incident,ticket:IncidentTicket){
 const followup=readIncidentFollowup(ticket),linked=incidentTicketCase(ticket);
 return ['TÔI TỰ LẬP · PHIẾU SỰ CỐ',incident.title,'Nội dung riêng do người dùng ghi; chưa được xác minh ngoài thực tế.','','TÌNH HUỐNG ĐÃ CHỌN',linked?linked.label+' · '+linked.title:'Chưa liên kết; không suy đoán từ nội dung phiếu.','',ticket.safe?'Trạng thái: Bạn tự ghi nhận đang an toàn.':'Trạng thái: Phiếu đang mở; chưa ghi nhận an toàn.','',...(ticket.completedSteps.length?['CÁC BƯỚC ĐÃ LƯU TRƯỚC ĐÂY','Giữ dấu tích cũ; các dấu này không tự đánh dấu những bước hướng dẫn mới.',...incident.steps.map(s=>(ticket.completedSteps.includes(s)?'[x] ':'[ ] ')+s)]:[]),'','NƠI / NGƯỜI ĐÃ LIÊN HỆ',ticket.contact||'Chưa ghi','','THÔNG TIN & BẰNG CHỨNG',ticket.evidence||'Chưa ghi',...(followup?['','VIỆC KIỂM TRA LẠI',followup.task,'Trạng thái việc: '+INCIDENT_FOLLOWUP_STATUS[followup.status],'Người hoặc nơi cần hỏi: '+(followup.contact||'Chưa ghi'),'Kết quả / phản hồi: '+(followup.outcome||'Chưa ghi'),'Đây là một việc do bạn ghi; không kết luận sự cố đã được giải quyết.']:[]),'','MỐC GHI TRÊN PHIẾU',ticket.checkpoint||'Chưa ghi','','Mốc ghi chú không xác nhận đã có lời nhắc trong Lịch. Tệp này không gọi hỗ trợ hoặc theo dõi diễn biến.'].join('\n');
}

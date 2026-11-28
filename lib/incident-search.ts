import {CalendarDays,ClipboardCheck,FileText,HeartPulse,MessageSquareText,NotebookPen,PhoneCall,Route,Smile,WalletCards,type LucideIcon} from 'lucide-react';
import {incidentTicketCase} from './incident-branch';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_CASE_MESSAGES} from '../content/incident-messages';
import type {Incident,IncidentTicket} from './incident-types';
import type {IncidentGuideTarget} from './incident-guide-target';
import type {IncidentPlaybook} from './incident-playbook-types';

export type IncidentSearchFilter='all'|'incidents'|'tools'|'tickets';
export type IncidentSearchTool={id:string;title:string;description:string;keywords:readonly string[];Icon:LucideIcon;target:{kind:'help'}|{kind:'tickets'}|{kind:'app';app:'message'|'money'|'documents'|'health'|'transport'|'mood'|'notes'|'calendar'}};
export const INCIDENT_SEARCH_TOOLS:readonly IncidentSearchTool[]=[
 {id:'help',title:'Danh bạ trợ giúp',description:'Chọn kênh liên hệ phù hợp với tình huống.',keywords:['cần trợ giúp','khẩn cấp','gọi hỗ trợ','số điện thoại','người tin cậy','SOS'],Icon:PhoneCall,target:{kind:'help'}},
 {id:'followup',title:'Phiếu theo dõi sự cố',description:'Chọn sự cố để mở phiếu, ghi việc đang chờ và kết quả kiểm tra.',keywords:['bằng chứng','tiến độ','nơi liên hệ','mốc kiểm tra lại','phiếu của tôi','chờ phản hồi','hỏi lại','việc cần kiểm tra','còn việc'],Icon:ClipboardCheck,target:{kind:'tickets'}},
 {id:'message',title:'Soạn lời',description:'Soạn tin nhắn nhờ giúp, báo muộn hoặc trao đổi với chủ trọ.',keywords:['nhờ giúp','nhắn tin','báo đi muộn','đi trễ','gia hạn tiền trọ','xin khất tiền','chủ trọ'],Icon:MessageSquareText,target:{kind:'app',app:'message'}},
 {id:'notes',title:'Ghi nhanh',description:'Ghi lại điều cần nhớ khi xử lý sự cố.',keywords:['ghi chú','bằng chứng','ghi thông tin','ghi lại','nhớ việc'],Icon:NotebookPen,target:{kind:'app',app:'notes'}},
 {id:'money',title:'Ví tự lập',description:'Xem khoản tiền dùng được và các khoản cần ưu tiên.',keywords:['ngân sách','tiền ăn','thiếu tiền','tiền trọ','hóa đơn','khoản chi','72 giờ'],Icon:WalletCards,target:{kind:'app',app:'money'}},
 {id:'documents',title:'Giấy tờ',description:'Mở không gian giấy tờ và hồ sơ cá nhân.',keywords:['mất giấy tờ','cccd','căn cước','bằng lái','hồ sơ','giấy phép lái xe'],Icon:FileText,target:{kind:'app',app:'documents'}},
 {id:'transport',title:'Đi lại',description:'Xem công cụ chuyến đi và sự cố phương tiện.',keywords:['xe hỏng','thủng lốp','xịt lốp','hết xăng','chết máy','cứu hộ','đường đi'],Icon:Route,target:{kind:'app',app:'transport'}},
 {id:'health',title:'Sức khoẻ',description:'Chuẩn bị đi khám và xem hỗ trợ sức khoẻ.',keywords:['ốm một mình','sốt','đau','chóng mặt','triệu chứng','đi khám','bảo hiểm y tế'],Icon:HeartPulse,target:{kind:'app',app:'health'}},
 {id:'mood',title:'Tâm trạng',description:'Chọn công cụ khi căng thẳng hoặc quá tải.',keywords:['stress','quá tải','hoảng','căng thẳng','kiệt sức','mệt','nhẹ lòng'],Icon:Smile,target:{kind:'app',app:'mood'}},
 {id:'calendar',title:'Lịch',description:'Mở lịch để tự đặt mốc muốn kiểm tra lại.',keywords:['nhắc nhở','lời nhắc','mốc kiểm tra lại','hạn thanh toán','theo dõi','ngày mai'],Icon:CalendarDays,target:{kind:'app',app:'calendar'}},
];

const ALIASES:Record<string,readonly string[]>={
 scam:['bị lừa','lừa tiền','scam','giả danh'],key:['bỏ quên chìa khóa','không có chìa'],money:['cháy túi','cạn tiền','thiếu tiền'],
 overload:['stress','căng thẳng','lo lắng','hoang mang'],power:['rò rỉ gas','rò rỉ ga','rò rỉ nước','cúp điện','cúp nước','mất nước','sửa thiết bị'],
 late:['đi trễ','trễ học','trễ làm','muộn làm','trễ deadline'],phone:['rơi điện thoại','mất máy'],
 'lost-documents':['căn cước','căn cước công dân','giấy phép lái xe'],vehicle:['thủng lốp','bể bánh','xe máy','xe chết máy','cứu hộ','phí phát sinh'],
 rent:['tiền nhà','điện nước','xin khất tiền','khất tiền trọ'], 'fire-flood':['hỏa hoạn','lụt','lũ','cháy nhà','ngập nước','điều kiện trở lại'],
 'sick-alone':['bị bệnh','bị ốm','ốm khi ở một mình'],
};
const RELATED_TOOLS:Record<string,readonly string[]>={
 scam:['help','followup','message','notes','money'],key:['help','message','notes'],money:['money','message','followup'],
 overload:['mood','message','health'],power:['help','message','notes','followup'],late:['message','transport','calendar'],
 phone:['help','notes','followup','message'],'lost-documents':['documents','notes','followup','help'],
 vehicle:['transport','message','help','notes'],rent:['money','message','calendar','followup'],
 'fire-flood':['help','message','notes','followup'],'sick-alone':['health','help','message','notes'],
};
const FILLER=new Set(['toi','minh','em','dang','bi','muon','voi','lam','gi','khi','the','nao','sao']);
export function normalizeIncidentQuery(value:string){return value.slice(0,160).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();}
const tokensFor=(query:string)=>{const all=query.split(' ').filter(Boolean),words=all.filter(word=>!FILLER.has(word));return words.length?words:all;};
// Field text is not truncated: every step and safety warning remains searchable.
const normalizeField=(value:string)=>value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const fieldMatches=(text:string,tokens:readonly string[])=>{const words=normalizeField(text).split(' ');return tokens.every((token,index)=>words.some(word=>index===tokens.length-1?word.startsWith(token):word===token));};

type Common={id:string;title:string;description:string;label:string;Icon:LucideIcon};
export type IncidentSearchResult=Common&(
 {kind:'incident';incident:Incident;tab:'guide';branchId?:string;guideTarget?:IncidentGuideTarget}|
 {kind:'ticket';incident:Incident;tab:'ticket';saved:boolean}|
 {kind:'tool';tool:IncidentSearchTool}
);
type Indexed={result:IncidentSearchResult;fields:[string,number][]};

function findGuidePassage(book:IncidentPlaybook,normalized:string,tokens:readonly string[]){
 if(tokens.length<2)return;
 const hits:{branchId:string;target:IncidentGuideTarget;title:string;passage:string;score:number}[]=[];
 for(const branch of book.branches){
  for(const obstacle of branch.obstacles||[]){
   const titleMatch=fieldMatches(obstacle.title,tokens),body=[obstacle.next,obstacle.ask,obstacle.expect].find(value=>tokens.length>=3&&fieldMatches(value,tokens));
   if(titleMatch||body)hits.push({branchId:branch.id,target:{stage:obstacle.stage,obstacleId:obstacle.id},title:obstacle.title,passage:titleMatch?obstacle.title:body!,score:normalizeField(obstacle.title)===normalized?120:titleMatch?90:40});
  }
  branch.workflow?.forEach((step,stage)=>{
   const titleMatch=fieldMatches(step.title,tokens),body=[step.body,step.check].find(value=>tokens.length>=3&&fieldMatches(value,tokens));
   if(titleMatch||body)hits.push({branchId:branch.id,target:{stage:stage as 0|1|2},title:step.title,passage:titleMatch?step.title:body!,score:normalizeField(step.title)===normalized?110:titleMatch?80:30});
  });
 }
 return hits.sort((a,b)=>b.score-a.score)[0];
}

export function searchIncidentLibrary(query:string,filter:IncidentSearchFilter='all',tickets:Readonly<Record<string,IncidentTicket>>={}){
 const normalized=normalizeIncidentQuery(query),tokens=normalized?tokensFor(normalized):[];
 const entries:Indexed[]=INCIDENTS.map(incident=>{
  const messages=Object.values(INCIDENT_CASE_MESSAGES[incident.id]||{}),messageHit=tokens.length?messages.find(message=>fieldMatches(message.title,tokens)):undefined;
  const titleKeywords=[...incident.keywords,...(ALIASES[incident.id]||[])].join(' ');
  const book=INCIDENT_PLAYBOOKS[incident.id];
  // Former names remain public search terms; they never rename or inspect a user's ticket.
  const named=tokens.length?book.branches.flatMap(branch=>[branch.label,...(branch.aliases||[])].map(name=>({branch,name}))).find(({name})=>normalizeField(name)===normalized||tokensFor(normalizeField(name)).join(' ')===tokens.join(' ')):undefined;
  const candidate=normalized&&normalizeField(incident.title)!==normalized?findGuidePassage(book,normalized,tokens):undefined;
  const found=named&&(!candidate||normalizeField(candidate.title)!==normalized)?undefined:candidate;
  const branchPassages=(b:typeof book.branches[number])=>[b.label,...(b.aliases||[]),b.title,...b.actions,b.caution||'',...(b.workflow||[]).flatMap(s=>[s.title,s.body,s.check]),...(b.obstacles||[]).flatMap(item=>[item.title,item.next,item.ask,item.expect]),b.tool?.title||'',b.tool?.description||'',...(b.tool?.fields||[]).map(f=>f.label),b.finish?.result||'',b.finish?.fallback||'',b.finish?.avoid||''];
  const passageMatches=(value:string)=>{const text=normalizeField(value);return text.includes(normalized)||text.includes(tokens.join(' '));};
  const branchHit=found?book.branches.find(b=>b.id===found.branchId):named?.branch||(tokens.length?book.branches.find(b=>fieldMatches(b.label+' '+b.title,tokens)||branchPassages(b).some(passageMatches)):undefined);
  const passages=[book.intro,book.escalation.action,...book.branches.flatMap(branchPassages),...messages.flatMap(message=>[message.title,message.draft])];
  // Narrative matches stay within one passage; unrelated words across cases do not count.
  const passage=found?.passage||named?.name||messageHit?.title||(tokens.length?passages.find(passageMatches):undefined);
  const warning=tokens.length&&!branchHit&&fieldMatches(incident.avoid,tokens)&&!fieldMatches(incident.title+' '+titleKeywords,tokens);
  const description=found&&branchHit?'Tình huống: '+branchHit.label+' · Bước '+(found.target.stage+1)+' · '+found.title:branchHit?'Tình huống: '+branchHit.label+' · '+branchHit.title:warning?'Cần tránh: '+incident.avoid:passage?'Trong hướng dẫn: '+passage:incident.first;
  return {result:{id:'incident:'+incident.id,kind:'incident',incident,tab:'guide',...(branchHit?{branchId:branchHit.id}:{}),...(found?{guideTarget:found.target}:{}),title:incident.title,description,label:incident.category,Icon:incident.Icon},fields:[[incident.title,40],[titleKeywords,25],[incident.category,8],[messageHit?.title||'',14],[named?.name||'',70],[branchHit?.label||'',18],[found?.passage||'',15],[[incident.first,incident.avoid,'hướng dẫn các bước điều cần tránh tải hướng dẫn TXT ngoại tuyến',passage||'',branchHit?.title||''].join(' '),10]]};
 });
 for(const tool of INCIDENT_SEARCH_TOOLS)entries.push({result:{id:'tool:'+tool.id,kind:'tool',tool,title:tool.title,description:tool.description,label:'Công cụ hỗ trợ',Icon:tool.Icon},fields:[[tool.title,40],[tool.keywords.join(' '),25],[tool.description,10]]});
 for(const incident of INCIDENTS){const saved=!!tickets[incident.id],caseLabel=incidentTicketCase(tickets[incident.id])?.label;entries.push({result:{id:'ticket:'+incident.id,kind:'ticket',incident,tab:'ticket',saved,title:incident.title,description:saved?'Đã có phiếu · '+(caseLabel?caseLabel+' · ':'')+'Mở để cập nhật việc đã làm.':'Chưa có phiếu · Mở trang phiếu để tạo khi cần.',label:saved?'Phiếu của bạn':'Phiếu theo dõi',Icon:ClipboardCheck},fields:[[incident.title,40],[[...incident.keywords,...(ALIASES[incident.id]||[])].join(' '),25],['phiếu theo dõi phiếu của tôi tiến độ bằng chứng nơi liên hệ mốc kiểm tra lại tối nay ngày mai',20]]});}
 const matchingGuides=tokens.length?entries.filter(entry=>entry.result.kind==='incident'&&fieldMatches(entry.fields.map(([text])=>text).join(' '),tokens)).map(entry=>entry.result).filter((result):result is IncidentSearchResult&{kind:'incident'}=>result.kind==='incident'):[];
 return entries.filter(({result})=>filter==='incidents'?result.kind==='incident':filter==='tools'?result.kind==='tool':filter==='tickets'?result.kind==='ticket':!!normalized||result.kind!=='ticket'||result.saved).map((entry,index)=>{
  const fields=entry.fields.map(([text,weight])=>({text:normalizeField(text),weight})),all=fields.map(field=>field.text).join(' ');
  if(tokens.length&&!fieldMatches(all,tokens)){
   if(entry.result.kind!=='tool')return null;
   const tool=entry.result.tool,guide=matchingGuides.find(result=>RELATED_TOOLS[result.incident.id]?.includes(tool.id));
   return guide?{result:{...entry.result,label:'Liên quan: '+guide.title},score:5,index}:null;
  }
  const score=tokens.reduce((sum,token)=>sum+Math.max(0,...fields.filter(field=>field.text.split(' ').some(word=>word.startsWith(token))).map(field=>field.weight)),0)+(normalized&&normalizeField(entry.result.title)===normalized?150:0)+(normalized&&fields[0].text.includes(normalized)?40:0);
  return {result:entry.result,score,index};
 }).filter((value):value is {result:IncidentSearchResult;score:number;index:number}=>!!value).sort((a,b)=>b.score-a.score||a.index-b.index).map(value=>value.result);
}

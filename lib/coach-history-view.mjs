import {cleanCoachThreadName,coachConversationTitle,coachThreadTitle} from './coach-history.mjs';
import {foldText} from './everyday-math.mjs';

// A transient view of retained messages. Never includes unsent drafts or other app data.
export function coachHistoryItems(conversations) {
 return conversations.map(thread=>{
  const said=thread.messages.filter(message=>message.id!==1);
  const answer=said.findLast(message=>message.role==='assistant');
  const asked=said.findLast(message=>message.role==='user');
  const toolId=answer?.detail?.sourceIds?.find(id=>id!=='coach')||answer?.action?.appId||answer?.detail?.actions?.find(action=>action.appId&&action.appId!=='coach')?.appId;
  return {
   id:thread.id,title:coachThreadTitle(thread),updatedAt:thread.updatedAt,
   ...(thread.pinnedAt?{pinnedAt:thread.pinnedAt}:{}),...(thread.name?{named:true}:{}),
   preview:thread.messages.at(-1)?.text.slice(0,160)||'',
   searchText:said.flatMap(message=>[
    message.text,message.detail?.title,...(message.detail?.steps||[]),
    ...(message.detail?.choices||[]).map(choice=>choice.title+' — '+choice.note),
   ]).filter(Boolean).join('\n'),
   // Thẻ xem trước (mẫu 162): câu hỏi và câu trả lời cuối, cách hỗ trợ, công cụ liên quan.
   count:said.length,
   ...(asked?{question:(asked.checklist?.title||asked.text).slice(0,200)}:{}),
   ...(answer?{answer:answer.text.slice(0,240)}:{}),
   ...(answer?.detail?.title?{answerTitle:answer.detail.title}:{}),
   ...(answer?.detail?.mode?{mode:answer.detail.mode}:{}),
   ...(toolId?{toolId}:{}),
   // Gợi ý tên (mẫu 179): tiêu đề câu trả lời cuối (trừ câu Cò Vàng tự xưng “Mình…”), câu hỏi cuối, hoặc tên tự động khi đang dùng tên tự đặt.
   names:[...new Set([/^Mình\s/.test(answer?.detail?.title||'')?undefined:answer?.detail?.title,asked?.text,thread.name?coachConversationTitle(thread.messages):undefined].map(cleanCoachThreadName).filter(name=>name&&name!==coachThreadTitle(thread)))].slice(0,2),
  };
 });
}

/** Splits text into plain and matching parts for highlighting a search, with the same rule as filterCoachHistory. */
export function coachHighlight(text,query) {
 const value=String(text??'').normalize('NFC'),{needle,fold}=searchKey(query);
 if(!needle)return [[value,false]];
 let folded='';const map=[];
 for(let index=0;index<value.length;index++)for(const char of fold(value[index]).replace(/\s/g,' ')){folded+=char;map.push(index);}
 const parts=[];let from=0,last=0,found;
 while((found=folded.indexOf(needle,from))!==-1){
  const start=map[found],end=map[found+needle.length-1]+1;
  if(start>last)parts.push([value.slice(last,start),false]);
  parts.push([value.slice(start,end),true]);
  last=end;from=found+needle.length;
 }
 if(last<value.length)parts.push([value.slice(last),false]);
 return parts.length?parts:[[value,false]];
}

/** Gõ không dấu thì khớp mọi dấu ("tien" ra tiền, tiện); gõ có dấu thì khớp đúng dấu ("tiền" chỉ ra tiền). */
function searchKey(query) {
 const raw=String(query??'').trim().normalize('NFC').toLowerCase().replace(/\s+/g,' '),plain=foldText(raw);
 return plain===raw?{needle:plain,fold:foldText}:{needle:raw,fold:text=>String(text).normalize('NFC').toLowerCase()};
}

export function filterCoachHistory(items,query) {
 const {needle,fold}=searchKey(query);
 if(!needle)return items;
 return items.filter(item=>fold(item.title+'\n'+(item.searchText??item.preview)).replace(/\s+/g,' ').includes(needle)).map(item=>{
  const line=(item.searchText??item.preview).split('\n').find(text=>fold(text).replace(/\s+/g,' ').includes(needle));
  if(!line)return item;
  const text=line.normalize('NFC').replace(/\s+/g,' ').trim(),index=fold(text).indexOf(needle);
  const start=Math.max(0,index-40),end=Math.min(text.length,Math.max(start+160,index+needle.length));
  return {...item,preview:(start?'…':'')+text.slice(start,end)+(end<text.length?'…':'')};
 });
}

// Vietnam's UTC+7 has no daylight-saving transitions. Compare calendar days, not 24h ages.
const vietnamDay=timestamp=>Math.floor((timestamp+7*60*60*1000)/(24*60*60*1000));
export function groupCoachHistory(items,at) {
 const groups=[{id:'today',title:'Hôm nay',items:[]},{id:'yesterday',title:'Hôm qua',items:[]},{id:'week',title:'7 ngày gần đây',items:[]},{id:'older',title:'Trước đó',items:[]},{id:'other',title:'Ngày khác',items:[]}];
 for(const item of [...items].sort((a,b)=>b.updatedAt-a.updatedAt)){
  const age=vietnamDay(at)-vietnamDay(item.updatedAt);
  groups[age===0?0:age===1?1:age>1&&age<7?2:age>=7?3:4].items.push(item);
 }
 return groups.filter(group=>group.items.length);
}

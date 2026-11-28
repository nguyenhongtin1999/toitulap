import {coachConversationTitle} from './coach-history.mjs';
import {foldText} from './everyday-math.mjs';

// A transient view of retained messages. Never includes unsent drafts or other app data.
export function coachHistoryItems(conversations) {
 return conversations.map(thread=>({
  id:thread.id,title:coachConversationTitle(thread.messages),updatedAt:thread.updatedAt,
  preview:thread.messages.at(-1)?.text.slice(0,160)||'',
  searchText:thread.messages.filter(message=>message.id!==1).flatMap(message=>[
   message.text,message.detail?.title,...(message.detail?.steps||[]),
   ...(message.detail?.choices||[]).map(choice=>choice.title+' — '+choice.note),
  ]).filter(Boolean).join('\n'),
 }));
}

export function filterCoachHistory(items,query) {
 const needle=foldText(query.trim()).replace(/\s+/g,' ');
 if(!needle)return items;
 return items.filter(item=>foldText(item.title+'\n'+(item.searchText??item.preview)).replace(/\s+/g,' ').includes(needle)).map(item=>{
  const line=(item.searchText??item.preview).split('\n').find(text=>foldText(text).replace(/\s+/g,' ').includes(needle));
  if(!line)return item;
  const text=line.normalize('NFC').replace(/\s+/g,' ').trim(),index=foldText(text).indexOf(needle);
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

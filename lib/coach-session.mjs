import {COACH_HISTORY_LIMIT} from './coach-history.mjs';

// UI drafts and receipts stay only in memory for the current owner.
// Entries follow the retained history limit plus an unsent conversation.
const key=id=>id===null?'new':'conversation:'+id;
export const createCoachSession=owner=>({owner,entries:{}});
export function readCoachSession(memory,owner,id) {
 return memory.owner===owner?memory.entries[key(id)]:undefined;
}
export function rememberCoachSession(memory,owner,id,patch) {
 if(memory.owner!==owner)return memory;
 const name=key(id),entry={...memory.entries[name],...patch};
 const entries={...memory.entries};delete entries[name];entries[name]=entry;
 const names=Object.keys(entries);
 for(const old of names.slice(0,Math.max(0,names.length-COACH_HISTORY_LIMIT-1)))delete entries[old];
 return {owner,entries};
}
export function clearCoachSession(memory,owner,id) {
 if(memory.owner!==owner)return memory;
 const entries={...memory.entries};delete entries[key(id)];return {owner,entries};
}
export function pruneCoachSession(memory,owner,conversations) {
 if(memory.owner!==owner)return createCoachSession(owner);
 const entries={};
 for(const [name,value] of Object.entries(memory.entries)){
  const conversation=conversations.find(item=>key(item.id)===name);
  if(name!=='new'&&!conversation)continue;
  const entry={...value};
  if(entry.draft&&!conversation?.messages.some(message=>message.role==='assistant'&&message.id===entry.draft.id&&message.quickRequest))delete entry.draft;
  entries[name]=entry;
 }
 return {owner,entries};
}
export function latestCoachAnswerId(messages) {
 return messages.findLast(message=>message.role==='assistant'&&message.id!==1)?.id??null;
}

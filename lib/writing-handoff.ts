import {composeMessage,emptyWriting,type Writing} from './life-tools.ts';
import {validLifeRecord} from './life-records.mjs';
import {validTaskRecord} from './task-records.mjs';
import {paperNoteText} from './paper-note.mjs';
import type {PersonalTask} from './task-board.ts';

export type WritingSeed={id:number;scenario?:string;draft?:string;source?:string;owner?:string};
export type WritingPreview={scenario:string;draft:string;source:string;beforeDraft:string};
export type WritingUndo={before:Writing;after:Writing};
const scenarios=new Set(['roommate','landlord','work','decline','support','move','leave','cook','wish','reschedule']);

export function writingSeedForOwner(seed:WritingSeed|undefined,owner:string){
 return seed&&seed.owner===owner&&Number.isSafeInteger(seed.id)&&seed.id>0?seed:undefined;
}

/** Opening a context prepares a preview only; it never writes or sends it. */
export function prepareWritingPreview(current:Writing,seed:Omit<WritingSeed,'id'|'owner'>):WritingPreview|null{
 if(!validLifeRecord('ttl-life-writing-v1',current))return null;
 if(seed.scenario!==undefined&&!scenarios.has(seed.scenario))return null;
 const scenario=seed.scenario||current.scenario;
 if(seed.draft!==undefined&&(typeof seed.draft!=='string'||!seed.draft.trim()||seed.draft.length>3000))return null;
 const draft=seed.draft??composeMessage({...emptyWriting(),scenario});
 return {scenario,draft,source:typeof seed.source==='string'?seed.source.slice(0,100):'Mẫu để bạn sửa',beforeDraft:current.draft};
}

/** Exact manual handoff, with no topic classification or silent truncation. */
export function taskWritingContext(item:PersonalTask){
 if(!validTaskRecord(item)||item.deletedAt||item.archivedAt||item.done)throw new Error('Mục này đã thay đổi. Hãy mở lại để kiểm tra.');
 const note=item.paper?paperNoteText(item.paper):item.notes||'';
 const draft=[item.text,note].filter(text=>text.trim()).join('\n\n');
 if(draft.length>3000)throw new Error('Nội dung dài hơn khung Soạn lời. Chọn một đoạn ngắn để sao chép; bản gốc vẫn được giữ.');
 return {draft,source:'Nội dung bạn chọn từ Việc'};
}

export function applyWritingPreview(current:Writing,preview:WritingPreview,mode:'append'|'replace',confirmed=false,at=Date.now()):{value:Writing;undo:WritingUndo}{
 if(current.draft!==preview.beforeDraft)throw new Error('Bản nháp đã đổi. Xem lại bản đang viết rồi cập nhật mốc trước khi dùng mẫu.');
 if(mode==='replace'&&current.draft.trim()&&!confirmed)throw new Error('Hãy xác nhận thay bản nháp sau khi xem lại nội dung đang có.');
 if(mode!=='append'&&mode!=='replace')throw new Error('Chưa nhận diện cách dùng mẫu.');
 const draft=mode==='append'&&current.draft?current.draft+'\n\n'+preview.draft:preview.draft;
 const value={...current,draft,updatedAt:at};
 if(!validLifeRecord('ttl-life-writing-v1',value))throw new Error('Bản kết hợp dài hơn 3.000 ký tự. Nội dung đang có và mẫu vẫn được giữ.');
 return {value,undo:{before:current,after:value}};
}

export function undoWritingPreview(current:Writing,undo:WritingUndo,at=Date.now()):Writing{
 if(JSON.stringify(current)!==JSON.stringify(undo.after))throw new Error('Bản nháp đã được sửa tiếp. Hoàn tác sẽ không ghi đè nội dung mới.');
 return {...undo.before,updatedAt:at};
}

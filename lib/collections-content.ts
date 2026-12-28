import {GUIDES,type Guide} from '../content/guides';
import type {CmsPresentation} from './cms-guide-presentation';
import {cmsStepKey} from './guide-cms.ts';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {checklistProgress,currentChecklistRuns,checklistRunIsComplete} from './checklists.mjs';
import {collectionTaskState} from './collections-records.mjs';
import {COLLECTION_TOOL_NAMES,type CollectionItem,type CollectionSource} from './collections';
import {liveAppId} from './retired-apps.mjs';
import type {PersonalTask} from './task-board';
import {collectionFileLabel} from './collection-presentation.mjs';
import {collectionRecordMeta} from './collection-sources.mjs';
import {nativeCollectionSource,type CollectionNativeRecord} from './collection-native';

export type CollectionContentContext={tasks:PersonalTask[];checklists:any;reading:{checks:Record<string,string[]>};at:number;editorialGuides?:(Guide&CmsPresentation)[];nativeRecords?:CollectionNativeRecord[];nativeReady?:boolean;nativeIssues?:Partial<Record<string,'conflict'|'unreadable'>>};
export type CollectionContent={title:string;subtitle:string;kindLabel:string;image:string;source:CollectionSource;done:boolean;actionable:boolean;missing:boolean;doneCount?:number;total?:number;next?:string};
export function resolveCollectionContent(item:CollectionItem,context:CollectionContentContext):CollectionContent{
  const result:CollectionContent={title:item.title,subtitle:item.note,kindLabel:({note:'Ghi chú',photo:'Ảnh',link:'Liên kết',task:'Việc liên kết',guide:'Cẩm nang',checklist:'Checklist',tool:'Công cụ',file:'Tệp · '+collectionFileLabel(item),record:'Nội dung gốc'})[item.kind],image:item.image,source:item,done:false,actionable:false,missing:false};
  if(item.kind==='record'){
    const record=context.nativeRecords?.find(r=>r.refId===item.refId&&r.runId===item.runId),meta=collectionRecordMeta(item);
    if(!record)return {...result,kindLabel:meta?.label||'Nội dung gốc',missing:true,subtitle:context.nativeReady===false?'Đang đọc nguồn dữ liệu…':meta?.app&&context.nativeIssues?.[meta.app]==='conflict'?'Nguồn đang có hai bản cần đối chiếu; chưa chọn thay bạn.':meta?.app&&context.nativeIssues?.[meta.app]==='unreadable'?'Bản nguồn chưa đọc được. Giữ bản gốc và kiểm tra trong Lưu trữ.':'Nguồn gốc không còn trong bản đang mở.'};
    return {...result,title:record.title,kindLabel:record.label,image:record.image||'',source:nativeCollectionSource(record),done:!!record.done,doneCount:record.doneCount,total:record.total,subtitle:(record.library?'Có sẵn trong app':'Đang liên kết với bản gốc')+(record.done?' · Đã xong':'')};
  }
  if(item.kind==='task'){
    const task=collectionTaskState(item,context.tasks)!;
    const original=context.tasks.find(value=>value.id===item.refId),today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(context.at));
    const next=task.actionable&&!task.done&&original?.promoted!==false&&original?.hub?.stage!=='waiting'&&original?.hub?.stage!=='intention'&&(!original?.dueOn||original.dueOn<=today);
    return {...result,title:task.title,subtitle:task.label,done:task.done,actionable:task.actionable,missing:task.missing,next:next?task.title:undefined};
  }
  if(item.kind==='checklist'){
    const template=[...CHECKLIST_TEMPLATES,...(context.checklists?.custom||[])].find(value=>value.id===item.refId);
    if(!template)return {...result,missing:true,subtitle:'Mẫu gốc không còn trong thư viện'};
    const run=item.runId?context.checklists?.runs.find((value:any)=>value.id===item.runId):currentChecklistRuns(context.checklists||{runs:[]},template,context.at).sort((a:any,b:any)=>b.updatedAt-a.updatedAt)[0];
    if(item.runId&&!run)return {...result,title:template.title,missing:true,subtitle:'Lượt checklist gốc không còn trong bản lưu'};
    const progress=checklistProgress(run,template),complete=checklistRunIsComplete(run),count=(run?.kind||template.kind)==='survey'?progress.reviewed:progress.done+progress.skipped;
    return {...result,title:run?.title||template.title,subtitle:run?`${count}/${progress.total} mục đã kiểm tra`:'Chưa bắt đầu',source:{...item,runId:run?.id||''},done:complete,doneCount:count,total:progress.total,next:!complete?'Tiếp tục '+(run?.title||template.title):undefined};
  }
  if(item.kind==='guide'){
    const guide=(context.editorialGuides??GUIDES).find(value=>value.id===item.refId) as (Guide&CmsPresentation)|undefined;if(!guide)return {...result,missing:true,subtitle:item.refId.startsWith('cms_')?'Bài chưa đồng bộ hoặc đang được rà soát':'Hướng dẫn gốc không còn trong thư viện'};
    if(guide.cmsVisibility==='withdrawn')return {...result,title:guide.title,subtitle:'Nội dung đang được rà soát',image:'',done:false,doneCount:0,total:0};
    const done=guide.steps.filter((text,i)=>(context.reading.checks[guide.id]||[]).includes(guide.cmsDocument?cmsStepKey(guide.cmsDocument.steps[i].id,text):String(i))).length;
    return {...result,title:guide.title,subtitle:done?`${done}/${guide.steps.length} bước đã đánh dấu`:guide.duration+' · '+guide.category,done:done===guide.steps.length,doneCount:done,total:guide.steps.length};
  }
  if(item.kind==='tool')return {...result,title:COLLECTION_TOOL_NAMES[liveAppId(item.refId)]||item.title,subtitle:'Mở công cụ với dữ liệu của bạn'};
  if(item.kind==='link'||item.kind==='file')return {...result,subtitle:item.note||new URL(item.url).hostname};
  return result;
}

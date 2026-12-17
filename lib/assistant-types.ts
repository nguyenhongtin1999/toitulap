import type {ChecklistChatAttachment} from './checklist-chat';
export type AssistantScope='plans'|'life'|'wellbeing'|'community';
export type AssistantPreferences=Record<AssistantScope,boolean>;
export type AssistantAction={label:string;appId?:string;destination?:string;variant?:string;recordId?:string;recordKind?:'task'|'reminder'|'packing'|'payment'|'meal'|'pantry'|'paper'|'dossier'|'checklist';incidentId?:string};
export type AssistantSource={id:string;title:string;state:'ready'|'empty'|'disabled'|'conflict'|'unavailable'|'loading';summary:string;scope:AssistantScope|null;action:AssistantAction;updatedAt:number|null};
export type AssistantTaskFact={title:string;dueOn:string;state:'pending'|'done'|'archived'|'waiting'|'intention';plan?:{name:string;outcome:string;done:number;total:number;parked:number;waiting?:number;intentions?:number;remaining:{id:string;title:string;dueOn:string}[]}};
export type AssistantFact={id:string;sourceId:string;text:string;day?:string;action?:AssistantAction;task?:AssistantTaskFact;meal?:{title:string;slot:string;status:string}};
export type AssistantSuggestion={id:string;title:string;note:string;prompt:string;icon:string;tone:string;sourceIds:string[]};
export type AssistantDaily={phase:string;label:string;quiet:boolean;slot:string|null;personal:boolean;basis:string;sourceIds:string[];mealEaten:boolean;eveningPreference?:string;countdown?:{title:string;time:string;minutes:number;departure?:string;prepareMinutes?:number;sourceIds:string[];action:AssistantAction}};
export type AssistantRecordMatch={title:string;note:string;sourceId:string;action:AssistantAction;task?:AssistantTaskFact;meal?:AssistantFact['meal']};
export type AssistantLookup={term:string;sourceIds:string[];kind:string|null;blockedIds:string[];total:number;matches:AssistantRecordMatch[];focused?:boolean};
/** Đợt 3 (N6): số liệu tuần này (thứ hai đến chủ nhật, giờ Việt Nam) từ nguồn được phép. */
export type AssistantWeek={start:string;end:string;tasksDone?:number;tasksOpen?:number;tasksLate?:number;spentCount?:number;spentVnd?:number;spentUnknown?:number;unpaid?:number;mealsEaten?:number;activities?:number};
export type AssistantUpcomingItem={title:string;day:string;late:boolean;amount?:number|null;label?:string};
export type AssistantUpcoming={payments:AssistantUpcomingItem[];papers:AssistantUpcomingItem[];food:AssistantUpcomingItem[]};
export type AssistantContext={version:1;at:number;day:string;time:string;ready:boolean;preferences:AssistantPreferences;remembered:boolean;sources:AssistantSource[];facts:AssistantFact[];counts:Record<string,number>;alerts:AssistantSuggestion[];daily?:AssistantDaily;week?:AssistantWeek;upcoming?:AssistantUpcoming;lookup?:AssistantLookup};
export type AssistantChoice={title:string;note:string;action:AssistantAction;sourceIds:string[];prompt?:string};
export type AssistantAttachment={appId:'money'|'tasks'|'calendar'|'documents';recordKind:'payment'|'task'|'reminder'|'paper';recordId:string;title:string;meta:string;value?:string;suggested?:true};
export type AssistantProgress={label:string;done:number;total:number;parked?:number};
/** Mẫu 261: bảng so sánh 2–3 lựa chọn theo cùng tiêu chí. pick là cột Cò Vàng nghiêng về khi có căn cứ; general khi chỉ là gợi ý chung. */
export type AssistantCompare={columns:{title:string;note?:string;prompt?:string}[];rows:{label:string;cells:string[]}[];pick?:number;reason?:string;general?:true};
/** Mẫu 298 (tree, sơ đồ nhánh) và 301 (timed, thời gian từng phần): câu trả lời dài chia 2–5 phần. minutes chỉ có ở timed. */
export type AssistantOutlinePart={title:string;art?:string;items:string[];minutes?:number};
export type AssistantOutline={layout:'tree'|'timed';root:string;art?:string;parts:AssistantOutlinePart[];general?:true};
export type AssistantDetail={title:string;mode:string;sourceIds:string[];steps:string[];followUps:string[];actions:AssistantAction[];at:number;progress?:AssistantProgress;choices?:AssistantChoice[];compare?:AssistantCompare;outline?:AssistantOutline};
export type AssistantReply={text:string;action?:AssistantAction;quickRequest?:string;quickAt?:number;detail?:AssistantDetail};
export type AssistantMessage=AssistantReply&{id:number;role:'assistant'|'user';replyTo?:number;selectedChoice?:number;checklist?:ChecklistChatAttachment;liked?:boolean;attachments?:AssistantAttachment[];tool?:'reminder'|'expense'|'task'|'shopping'|'writing';edited?:boolean;quote?:string};

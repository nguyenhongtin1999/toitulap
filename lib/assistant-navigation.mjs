import {validAssistantAction} from './assistant-protocol.mjs';
import {isWeekMeal} from './meal-merge.ts';

/** Resolve an allowlisted read-only launch against LIVE records. Stale IDs open
 * the app's normal view instead of inventing a record or mutating another item.
 * @param {import('./assistant-types').AssistantAction} action @param {*} input */
export function resolveAssistantLaunch(action,input={}){
 if(!validAssistantAction(action))throw new Error('Hành động chưa được hỗ trợ.');
 if(action.destination)return {destination:action.destination,...(action.destination==='checklist'&&action.recordId?{checklistId:action.recordId}:{})};
 const values=input.values||{},tasks=input.tasks||[],launch={};
 if(action.recordKind==='task'&&tasks.some(t=>t.id===action.recordId&&!t.deletedAt))launch.taskId=action.recordId;
 if(action.recordKind==='reminder'&&values.diary?.reminders.some(r=>r.id===action.recordId))launch.reminderId=action.recordId;
 if(action.recordKind==='packing'&&values.packing?.items.some(i=>i.id===action.recordId))launch.packingItemId=action.recordId;
 if(action.recordKind==='payment'&&values.finance?.lines.some(i=>i.id===action.recordId))launch.paymentId=action.recordId;
 if(action.recordKind==='meal'&&(isWeekMeal(action.recordId)||values.pantry?.meals.some(i=>i.id===action.recordId)))launch.meal={kind:'meal',id:action.recordId};
 if(action.recordKind==='pantry'&&values.pantry?.items.some(i=>i.id===action.recordId))launch.meal={kind:'pantry',id:action.recordId};
 if(action.recordKind==='paper'&&values.papers?.items.some(i=>i.id===action.recordId))launch.paper={kind:'paper',id:action.recordId};
 if(action.recordKind==='dossier'&&Object.hasOwn(values.papers?.dossiers||{},action.recordId))launch.paper={kind:'dossier',id:action.recordId};
 if(action.appId==='tasks'&&action.variant==='library')launch.planLibrary=true;
 if(action.appId==='message'&&action.variant)launch.writing={scenario:action.variant,source:'Tình huống bạn chọn từ Cò Vàng'};
 if(action.appId==='explore'&&action.variant)launch.explore=action.variant==='groups'?{groups:true}:{filter:action.variant==='friends'?'friends':'community'};
 return {appId:action.appId,launch,...(action.appId==='money'?{walletView:action.variant||'home'}:{}),...(action.appId==='meal'&&action.variant?{mealView:action.variant}:{}),...(action.appId==='homecare'&&action.variant?{homeZone:action.variant}:{})};
}

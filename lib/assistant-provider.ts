import type {AssistantReply} from './assistant-types';
import {createAssistantRequest,parseAssistantResponse} from './assistant-protocol.mjs';
export type AssistantRequest=ReturnType<typeof createAssistantRequest>;
export interface AssistantProvider {
 id:string;
 generate:(request:AssistantRequest,options:{signal:AbortSignal})=>Promise<unknown>;
}
// The future server adapter implements this interface. No browser API key,
// network provider or implicit transmission is enabled in this release.
export async function runAssistantProvider(provider:AssistantProvider,request:AssistantRequest,signal:AbortSignal):Promise<AssistantReply>{
 if(signal.aborted)throw new DOMException('Đã dừng yêu cầu.','AbortError');
 const result=await provider.generate(request,{signal});
 if(signal.aborted)throw new DOMException('Đã dừng yêu cầu.','AbortError');
 const reply=parseAssistantResponse(result) as AssistantReply;
 if(reply.quickRequest&&reply.quickAt!==request.context.at)throw new Error('Thời điểm bản chuẩn bị không khớp yêu cầu.');
 if(reply.detail&&(reply.detail.at!==request.context.at||reply.detail.sourceIds.some(id=>!request.context.sources.some(source=>source.id===id))))throw new Error('Nguồn tham chiếu không khớp dữ liệu đã cho phép.');
 const actions=[...(reply.detail?.actions||[]),...(reply.detail?.choices||[]).map(choice=>choice.action),...(reply.action?[reply.action]:[])];
 for(const action of actions.filter(action=>action.recordId)){
  const same=(candidate:typeof action|undefined)=>candidate?.recordId===action.recordId&&candidate?.recordKind===action.recordKind&&candidate?.appId===action.appId&&candidate?.destination===action.destination;
  const observed=request.context.facts.some(fact=>same(fact.action)||action.appId==='tasks'&&action.recordKind==='task'&&fact.sourceId==='tasks'&&fact.task?.plan?.remaining.some(row=>row.id===action.recordId));
  if(!observed&&!same(request.context.daily?.countdown?.action))throw new Error('Mục được mở không nằm trong dữ liệu đã cho phép.');
 }
 if(reply.detail?.progress){
  const progress=reply.detail.progress;
  if(!reply.detail.sourceIds.includes('tasks')||!request.context.facts.some(fact=>fact.sourceId==='tasks'&&fact.task?.plan&&fact.task.plan.name===progress.label&&fact.task.plan.done===progress.done&&fact.task.plan.total===progress.total&&fact.task.plan.parked===(progress.parked||0)))throw new Error('Tiến độ không khớp bản ghi đã cho phép.');
 }
 return reply;
}

import {currentChecklistRuns} from './checklists.mjs';

export type ChecklistLocation={view:'list'|'detail'|'history';id?:string;runId?:string;scrollTop?:number;focusIds?:string[]};
export type ChecklistLaunch={id?:string;runId?:string;view?:ChecklistLocation['view'];scrollTop?:number;focusIds?:string[];nonce:number};
type Run={id:string;templateId:string;archived:boolean};
type Template={id:string};

/** Resume a location only; returning never starts a run or writes user records. */
export function resolveChecklistLaunch(state:{runs:Run[]},templates:Template[],launch:ChecklistLaunch,at:number):
 |{view:'list'}|{view:'detail';id:string;runId?:string}|{view:'history';runId:string}|{view:'missing';message:string}{
 if(launch.view==='list')return {view:'list'};
 const run=state.runs.find(run=>run.id===(launch.runId||launch.id));
 if(launch.runId&&!run)return {view:'missing',message:'Phiếu này không còn trong bản đang lưu.'};
 const id=run?.templateId||launch.id,template=templates.find(template=>template.id===id);
 if(run&&(launch.view==='history'||!template||run.archived||!currentChecklistRuns(state,template,at).some((current:Run)=>current.id===run.id)))return {view:'history',runId:run.id};
 return template?{view:'detail',id:template.id,runId:run?.id}:{view:'missing',message:'Mẫu này không còn trong Checklist.'};
}

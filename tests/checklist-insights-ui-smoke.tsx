import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChecklistBenefitEditor,ChecklistBenefitFields,ChecklistBenefitOverview,ChecklistFeedbackSnapshot,ChecklistHistoryBrowser,ChecklistHistoryList,ChecklistSurveySteps,type ChecklistFeedback} from '../components/checklist-insights';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {answerChecklistItem,emptyChecklists,setChecklistItemState} from '../lib/checklists.mjs';
import {checklistSurveyNextSteps} from '../lib/checklist-profile.mjs';
import {checklistFeedbackFromDraft,setChecklistFeedback} from '../lib/checklist-benefits.mjs';
import {checklistHistoryRows} from '../lib/checklist-history.mjs';
import type {ReviewItem} from '../components/checklist-review';

type Template={id:string;title:string;tool:string;minutes:number;kind?:string;cadence:string;items:ReviewItem[]};
type Run={id:string;templateId:string;title:string;kind?:string;cadence:string;period:string;archived:boolean;updatedAt:number;items:ReviewItem[];feedback?:ChecklistFeedback};
type Draft={usefulness:string;overlookedIds:string[];resolvedIds:string[];reprepared:string;timeSavedMinutes:string;moneySavedVnd:string;note:string};
const catalog=CHECKLIST_TEMPLATES as Template[],template=catalog.find(t=>t.id==='work-start')!,at=Date.parse('2026-10-08T08:00:00Z'),noop=()=>{};
const walk=(tree:any,fn:(element:any)=>void)=>{if(!React.isValidElement(tree))return;fn(tree);React.Children.forEach((tree.props as any).children,child=>walk(child,fn));};
const elements=(tree:any,type:string)=>{const found:any[]=[];walk(tree,element=>{if(element.type===type)found.push(element);});return found;};
let renders=0,actions=0;
const base=setChecklistItemState(emptyChecklists(),template,template.items[0].id,'checked',at,'insights-ui') as {version:1;updatedAt:number;saved:string[];custom:any[];runs:Run[]},before=JSON.stringify(base),run=base.runs[0];

for(const survey of catalog.filter(t=>t.kind==='survey'))for(const item of survey.items){
 const answerState=answerChecklistItem(emptyChecklists(),survey,item.id,'no',at,'survey-ui-'+survey.id),answerRun=answerState.runs[0] as Run,selected:any[]=[];
 const tree=ChecklistSurveySteps({run:answerRun,enabled:true,onSelect:step=>selected.push(step)}),html=renderToStaticMarkup(tree);renders++;assert.ok(html.includes(item.label));assert.equal(selected.length,0);assert.equal(elements(tree,'button').length,1);
 elements(tree,'button')[0].props.onClick();actions++;assert.deepEqual(selected,checklistSurveyNextSteps(answerRun));assert.equal(ChecklistSurveySteps({run:answerRun,enabled:false,onSelect:noop}),null);
}

let draft:Draft={usefulness:'',overlookedIds:[],resolvedIds:[],reprepared:'',timeSavedMinutes:'',moneySavedVnd:'',note:''};
const fields=()=>ChecklistBenefitFields({run,draft,onChange:next=>{draft=next;}}),initial=fields();assert.match(renderToStaticMarkup(initial),/placeholder="Chưa ghi"/);renders++;
elements(initial,'button')[0].props.onClick();actions++;assert.equal(draft.usefulness,'useful');
elements(fields(),'button')[0].props.onClick();actions++;assert.equal(draft.usefulness,'');
elements(fields(),'button')[1].props.onClick();actions++;assert.equal(draft.usefulness,'partly');
for(const type of ['overlookedIds','resolvedIds'] as const){
 const checkbox=elements(fields(),'input').filter(input=>input.props.type==='checkbox')[type==='overlookedIds'?0:1];checkbox.props.onChange({target:{checked:true}});actions++;assert.deepEqual(draft[type],[run.items[0].id]);
}
for(const [index,value,key] of [[0,'0','reprepared'],[1,'0','timeSavedMinutes'],[2,'5000','moneySavedVnd']] as const){elements(fields(),'input').filter(input=>input.props.type==='number')[index].props.onChange({target:{value}});actions++;assert.equal(draft[key],value);}
elements(fields(),'textarea')[0].props.onChange({target:{value:'Nhớ hồ sơ ở lần sau.'}});actions++;
const disabled=ChecklistBenefitFields({run,draft,disabled:true,onChange:noop});assert.equal(disabled.props.disabled,true);assert.match(renderToStaticMarkup(disabled),/fieldset class="ck-benefit-fields" disabled/);renders++;
const reported=checklistFeedbackFromDraft(draft,at) as ChecklistFeedback,withReport=setChecklistFeedback(base,run.id,reported,at+1),reportedRun=withReport.runs[0] as Run;
assert.equal(JSON.stringify(base),before);assert.deepEqual(reportedRun.items,run.items);

for(const state of [emptyChecklists(),base,withReport]){
 const html=renderToStaticMarkup(<ChecklistBenefitOverview state={state}/>);renders++;
 if(state===withReport){assert.match(html,/0 phút/);assert.match(html,/5.000 đ/);assert.match(html,/Bạn xác nhận trong 1 lượt/);}else{assert.match(html,/Chưa có ghi nhận/);assert.ok(!html.includes('0 phút'));assert.ok(!html.includes('0 đ'));}
}
const unknown=setChecklistFeedback(base,run.id,{usefulness:'useful'},at+1),unknownHtml=renderToStaticMarkup(<ChecklistBenefitOverview state={unknown}/>);renders++;assert.match(unknownHtml,/Chưa ghi/);assert.ok(!unknownHtml.includes('0 phút'));
const snapshot=renderToStaticMarkup(<ChecklistFeedbackSnapshot feedback={reported}/>);renders++;assert.match(snapshot,/Nhớ hồ sơ ở lần sau/);assert.match(snapshot,/Thời gian tiết kiệm bạn xác nhận/);
for(const current of [run,reportedRun]){let saves=0;const html=renderToStaticMarkup(<ChecklistBenefitEditor run={current} onSave={()=>{saves++;return true;}} onClear={()=>true}/>);renders++;assert.equal(saves,0);assert.ok(!html.includes('<details class="ck-benefit-editor" open'));assert.ok(html.includes('Lưu ghi nhận'));if(current===reportedRun)assert.match(html,/Bỏ ghi nhận/);}

const archived={...reportedRun,id:'older-ui',archived:true,updatedAt:at-86400000,period:'d:2026-10-07'},historyState={runs:[archived,run]},chosen:string[]=[];
const list=ChecklistHistoryList({rows:checklistHistoryRows(historyState,{},at) as Run[],at,onSelect:row=>chosen.push(row.id)}),listHtml=renderToStaticMarkup(list);renders++;assert.match(listHtml,/Tháng 10\/2026/);assert.match(listHtml,/Lượt trước/);assert.match(listHtml,/Bạn ghi nhận: Một phần/);assert.equal(chosen.length,0);
elements(list,'button').forEach(button=>{button.props.onClick();actions++;});assert.deepEqual(chosen,['insights-ui','older-ui']);
for(const doneOnly of [false,true]){
 const html=renderToStaticMarkup(<ChecklistHistoryBrowser state={historyState} at={at} doneOnly={doneOnly} onSelect={noop}/>);renders++;assert.match(html,/aria-label="Tìm lượt đã lưu"/);assert.match(html,/Tất cả tháng/);assert.match(html,/Tất cả loại/);if(doneOnly)assert.match(html,/Chưa có lượt hoàn tất/);else assert.match(html,/Trạng thái lượt/);
}
const many={runs:Array.from({length:45},(_,i)=>({...run,id:'history-ui-'+i,updatedAt:at-i}))};const large=renderToStaticMarkup(<ChecklistHistoryBrowser state={many} at={at} onSelect={noop}/>);renders++;assert.match(large,/45 lượt phù hợp/);assert.match(large,/Hiện 20 lượt/);assert.match(large,/Xem thêm 20 lượt/);
assert.equal(JSON.stringify(base),before);
console.log(`Checklist phase 3: ${renders} rendered states, ${actions} explicit callbacks; no automatic reports, runs or navigation.`);

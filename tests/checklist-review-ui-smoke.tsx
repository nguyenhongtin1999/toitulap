import React from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ChecklistReviewItem,ChecklistReviewResult,ChecklistReviewSnapshot,type ChecklistItemState,type ReviewItem} from '../components/checklist-review';
import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {CHECKLIST_STATE_LABELS,emptyChecklists,setChecklistItemState,toggleChecklistItem} from '../lib/checklists.mjs';
import {checklistToolTarget,type ChecklistToolTarget} from '../lib/checklist-tools';
import {ChecklistChatCard} from '../components/checklist-chat-card';
import {ChecklistBenefitEditor} from '../components/checklist-insights';
import {createChecklistChatAttachment} from '../lib/checklist-chat.mjs';
import {checklistSimulatedAnalysis} from '../lib/checklist-analysis.mjs';
import type {ChecklistChatAttachment} from '../lib/checklist-chat';

const states:ChecklistItemState[]=['unchecked','checked','needs_action','waiting','not_applicable'],at=Date.parse('2026-10-08T08:00:00Z');
type TestTemplate={id:string;title:string;tool:string;minutes:number;kind?:string;items:ReviewItem[]};
const catalog=CHECKLIST_TEMPLATES as TestTemplate[],physicalTemplate=catalog.find(t=>t.id==='leave-home')!,template={...physicalTemplate,items:physicalTemplate.items.slice(0,3)},noop=()=>{};
const walk=(tree:any,fn:(element:any)=>void)=>{if(!React.isValidElement(tree))return;if(typeof tree.type==='function'){walk((tree.type as any)(tree.props),fn);return;}fn(tree);React.Children.forEach((tree.props as any).children,child=>walk(child,fn));};
const buttons=(tree:any)=>{const result:any[]=[];walk(tree,element=>{if(element.type==='button')result.push(element);});return result;};
let renders=0,clicks=0;

for(const state of states){
 const item:ReviewItem={...template.items[0],done:['checked','not_applicable'].includes(state),state};
 let data=emptyChecklists() as {runs:{items:ReviewItem[]}[]};
 const tree=ChecklistReviewItem({item,onToggle:()=>{data=toggleChecklistItem(data,template,item.id,at,'ui-run');},onState:value=>{data=setChecklistItemState(data,template,item.id,value,at,'ui-run');}});
 const html=renderToStaticMarkup(tree);renders++;
 assert.ok(html.includes('data-item-state="'+state+'"'));assert.ok(html.includes(CHECKLIST_STATE_LABELS[state]));
 assert.ok(html.includes('aria-checked="'+String(state==='checked')+'"'));assert.equal(data.runs.length,0);
 const controls=buttons(tree);assert.equal(controls.length,6);
 controls[0].props.onClick();clicks++;assert.equal(data.runs[0].items[0].state,'checked');
 for(const [index,value] of states.entries()){
  const button=controls[index+1];assert.equal(button.props['aria-pressed'],state===value);
  button.props.onClick({currentTarget:{closest:()=>null}});clicks++;assert.equal(data.runs[0].items[0].state,value);
 }
 const disabled=ChecklistReviewItem({item,disabled:true,onToggle:noop,onState:noop});assert.ok(buttons(disabled).every(control=>control.props.disabled));renders++;
}

const reviewed=(status:ChecklistItemState[])=>({items:template.items.map((item,index)=>({...item,state:status[index],done:['checked','not_applicable'].includes(status[index])}))});
const cases=[
 {run:reviewed(['unchecked','unchecked','unchecked']),tone:'progress',phrase:'Còn 3 mục chưa kiểm tra',actions:0},
 {run:reviewed(['checked','needs_action','waiting']),tone:'attention',phrase:'1 mục cần xử lý · 1 mục đang chờ',actions:1},
 {run:reviewed(['not_applicable','not_applicable','not_applicable']),tone:'neutral',phrase:'3 không áp dụng',actions:0},
 {run:reviewed(['checked','checked','checked']),tone:'complete',phrase:'xác nhận của bạn tại thời điểm kiểm tra',actions:0},
 {run:reviewed(['waiting','waiting','waiting']),tone:'attention',phrase:'3 mục đang chờ',actions:2},
 {run:reviewed(['needs_action','unchecked','unchecked']),tone:'attention',phrase:'Còn 2 mục chưa kiểm tra',actions:1},
];
for(const scenario of cases){
 const opened:ChecklistToolTarget[]=[],tree=ChecklistReviewResult({run:scenario.run,template,onOpen:target=>opened.push(target)});
 const html=renderToStaticMarkup(tree);renders++;
 assert.ok(html.includes('data-result="'+scenario.tone+'"'));assert.ok(html.includes(scenario.phrase));assert.equal(opened.length,0);
 const controls=buttons(tree);assert.equal(controls.length,scenario.actions);
 const expected=scenario.run.items.filter(item=>['needs_action','waiting'].includes(item.state)).map(item=>checklistToolTarget(template,item)).filter(Boolean);
 for(const control of controls){control.props.onClick();clicks++;}assert.deepEqual(opened,expected);
}

const home=catalog.find(t=>t.id==='leave-home')!,physical={items:home.items.map((item,index)=>({...item,done:false,state:(index===2?'needs_action':'unchecked') as ChecklistItemState}))};
const direct=ChecklistReviewResult({run:physical,template:home,onOpen:noop});assert.equal(buttons(direct).length,0);assert.ok(renderToStaticMarkup(direct).includes('Kiểm tra trực tiếp'));renders++;

const survey=catalog.find(t=>t.id==='life-pulse')!;
for(const answer of ['yes','no','skip'] as const){
 const run={kind:'survey',items:survey.items.map(item=>({...item,done:true,answer}))},tree=ChecklistReviewResult({run,template:survey,onOpen:noop}),html=renderToStaticMarkup(tree);renders++;
 assert.ok(html.includes('“Chưa” và “Không áp dụng” không được tính thành “Có”'));
 assert.ok(html.includes('data-result="'+(answer==='no'?'attention':answer==='skip'?'neutral':'complete')+'"'));
 const snapshot=renderToStaticMarkup(<ChecklistReviewSnapshot run={run}/>);renders++;
 if(answer==='no'){assert.ok(snapshot.includes('Chưa'));assert.ok(snapshot.includes('lucide-triangle-alert'));assert.ok(!snapshot.includes('lucide-check'));}
 if(answer==='skip'){assert.ok(snapshot.includes('Không áp dụng'));assert.ok(snapshot.includes('lucide-minus'));assert.ok(!snapshot.includes('lucide-check'));}
}

const snapshot=renderToStaticMarkup(<ChecklistReviewSnapshot run={{items:states.map((state,index)=>({id:'state-'+index,label:'Mục '+index,state,done:['checked','not_applicable'].includes(state)}))}}/>);renders++;
for(const state of states)assert.ok(snapshot.includes(CHECKLIST_STATE_LABELS[state]));

const source=catalog.find(row=>row.id==='interview')!,chatSnapshot={templateId:source.id,runId:'chat-preview',updatedAt:at,items:source.items.map((item,index)=>({id:item.id,state:index?'checked':'needs_action',answer:'',note:index?'':'Ghi chú <script>không thực thi</script>',result:index===1?'Bản CV đã chọn':''}))};
const attachment=createChecklistChatAttachment(chatSnapshot,checklistSimulatedAnalysis(chatSnapshot),'simulated') as ChecklistChatAttachment,opened:any[]=[];
const card=ChecklistChatCard({attachment,onOpen:action=>opened.push(action)}),cardHtml=renderToStaticMarkup(card);renders++;
assert.ok(cardHtml.includes(source.title));assert.ok(cardHtml.includes('Toàn bộ checklist'));assert.ok(cardHtml.includes('Bản CV đã chọn'));assert.ok(cardHtml.includes('&lt;script&gt;'));assert.ok(!cardHtml.includes('<script>'));
assert.ok(cardHtml.includes('ck-card ck-illustrated ck-'+attachment.style));assert.ok(cardHtml.includes('ck-art-sticker'));assert.ok(cardHtml.includes('data-art-theme="work"'));assert.ok(cardHtml.includes('5/5 mục đã xem'));assert.ok(cardHtml.includes('Chưa hoàn tất'));
for(const item of source.items)assert.ok(cardHtml.includes(item.label));
assert.equal(opened.length,0);buttons(card)[0].props.onClick();assert.equal(opened[0].recordId,'chat-preview');assert.equal(opened[0].destination,'checklist');clicks++;
assert.equal(ChecklistChatCard({attachment:{...attachment,items:[]},onOpen:noop}),null);
const surveySnapshot={templateId:survey.id,runId:'chat-survey',updatedAt:at,items:survey.items.map((item,index)=>({id:item.id,state:index?'checked':'needs_action',answer:index?'yes':'no',note:'',result:''}))};
const surveyAttachment=createChecklistChatAttachment(surveySnapshot,checklistSimulatedAnalysis(surveySnapshot),'simulated') as ChecklistChatAttachment,surveyCardHtml=renderToStaticMarkup(<ChecklistChatCard attachment={surveyAttachment} onOpen={noop}/>);renders++;
assert.ok(surveyCardHtml.includes('data-art-theme="survey"'));assert.ok(surveyCardHtml.includes('Đã trả lời'));assert.ok(surveyCardHtml.includes(survey.items.length+'/'+survey.items.length+' câu'));assert.ok(surveyCardHtml.includes('Xem kết quả'));
const benefitHtml=renderToStaticMarkup(<ChecklistBenefitEditor run={{...source,id:'feedback-preview',templateId:source.id,period:'once',archived:false,updatedAt:at,items:source.items.map(item=>({...item,done:true,state:'checked'}))} as any} onSave={()=>true} onClear={()=>true}/>);renders++;
assert.equal(benefitHtml.split('Nội dung có ích với bạn không?').length-1,1);assert.ok(!benefitHtml.includes('Lượt này có ích với bạn không?'));assert.ok(benefitHtml.includes('<legend class="ck-result-status">Mức hữu ích của nội dung</legend>'));

console.log(`Checklist phase 1: ${renders} rendered states, ${clicks} explicit action callbacks; rendering creates no records.`);

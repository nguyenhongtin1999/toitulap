'use client';
import {ChecklistSelect} from './checklist-select';
import {useState,type ReactNode} from 'react';
import {Bell,Bookmark,CalendarDays,Check,CheckCheck,ChevronDown,History,LayoutGrid,ListChecks,MessageCircle,Search,SlidersHorizontal,Sparkles,X,type LucideIcon} from 'lucide-react';
import {checklistProgress,checklistReviewLabel,checklistRunIsComplete,foldChecklist} from '../lib/checklists.mjs';
import {CHECKLIST_SEARCH_ALIASES} from '../content/checklist-catalog.mjs';
import {CHECKLIST_USEFULNESS,checklistBenefitSummary,checklistFeedbackFromDraft,validChecklistFeedback} from '../lib/checklist-benefits.mjs';
import {checklistHistoryDate,checklistHistoryMonth,checklistHistoryRows,checklistHistoryStatus} from '../lib/checklist-history.mjs';
import {checklistSurveyNextSteps} from '../lib/checklist-profile.mjs';
import type {ReviewItem} from './checklist-review';

export type ChecklistFeedback={version:1;updatedAt:number;usefulness?:'useful'|'partly'|'not_useful';overlookedIds?:string[];resolvedIds?:string[];reprepared?:number;timeSavedMinutes?:number;moneySavedVnd?:number;note?:string};
type FeedbackDraft={usefulness:string;overlookedIds:string[];resolvedIds:string[];reprepared:string;timeSavedMinutes:string;moneySavedVnd:string;note:string};
type InsightRun={id:string;templateId:string;title:string;kind?:string;period:string;cadence:string;archived:boolean;updatedAt:number;confirmedAt?:number;items:ReviewItem[];feedback?:ChecklistFeedback};
type SavedTemplate={id:string;title:string;description:string;group:string;items:{id:string;label:string}[]};
type NextStep={questionId:string;question:string;templateId:string;focusIds:string[];action:string;reason:string};
const usefulness=CHECKLIST_USEFULNESS as Record<string,string>;
const number=(value:number)=>value.toLocaleString('vi-VN');
const monthLabel=(value:string)=>'Tháng '+value.slice(5,7)+'/'+value.slice(0,4);
const kindLabels:Record<string,string>={checklist:'Checklist',survey:'Khảo sát',reminder:'Nhắc nhở',event:'Sự kiện'};
const statusLabels:Record<string,string>={active:'Đang dùng',done:'Đã xem đủ',past:'Lượt trước'};
const kindIcons:Record<string,LucideIcon>={checklist:ListChecks,survey:MessageCircle,reminder:Bell,event:CalendarDays};
const historyFilters=[{value:'all',label:'Tất cả',icon:LayoutGrid},{value:'active',label:statusLabels.active,icon:ListChecks},{value:'done',label:statusLabels.done,icon:CheckCheck},{value:'past',label:statusLabels.past,icon:History}];
const blankDraft=(feedback?:ChecklistFeedback):FeedbackDraft=>({usefulness:feedback?.usefulness||'',overlookedIds:[...(feedback?.overlookedIds||[])],resolvedIds:[...(feedback?.resolvedIds||[])],reprepared:feedback?.reprepared===undefined?'':String(feedback.reprepared),timeSavedMinutes:feedback?.timeSavedMinutes===undefined?'':String(feedback.timeSavedMinutes),moneySavedVnd:feedback?.moneySavedVnd===undefined?'':String(feedback.moneySavedVnd),note:feedback?.note||''});

export function ChecklistSurveySteps({run,enabled,onSelect}:{run:InsightRun;enabled:boolean;onSelect:(step:NextStep)=>void}){
 if(!enabled)return null;
 const steps=checklistSurveyNextSteps(run) as NextStep[];
 if(!steps.length)return null;
 return <section className="ck-answer-guidance" aria-label="Bước tiếp theo từ câu trả lời">
  <header><MessageCircle size={18}/><div><h4>Từ câu trả lời của bạn</h4><p>Chọn một điều muốn làm tiếp. Các gợi ý không tự đánh dấu hay tạo việc.</p></div></header>
  {steps.map(step=><article key={step.questionId}><span>Bạn chọn “Chưa”</span><strong>{step.question}</strong><p>{step.action}</p><button type="button" onClick={()=>onSelect(step)}><ListChecks size={16}/>Mở checklist phù hợp</button></article>)}
 </section>;
}

export function ChecklistFeedbackSnapshot({feedback}:{feedback:ChecklistFeedback}){
 const rows:[string,string][]=[];
 if(feedback.usefulness)rows.push(['Mức hữu ích',usefulness[feedback.usefulness]]);
 if(feedback.overlookedIds!==undefined)rows.push(['Mục phát hiện bỏ sót',number(feedback.overlookedIds.length)]);
 if(feedback.resolvedIds!==undefined)rows.push(['Vấn đề đã xử lý',number(feedback.resolvedIds.length)]);
 if(feedback.reprepared!==undefined)rows.push(['Lần phải chuẩn bị lại',number(feedback.reprepared)]);
 if(feedback.timeSavedMinutes!==undefined)rows.push(['Thời gian tiết kiệm bạn xác nhận',number(feedback.timeSavedMinutes)+' phút']);
 if(feedback.moneySavedVnd!==undefined)rows.push(['Tiền tiết kiệm bạn xác nhận',number(feedback.moneySavedVnd)+' đ']);
 return <div className="ck-feedback-snapshot"><dl>{rows.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>{feedback.note&&<p>{feedback.note}</p>}</div>;
}

export function ChecklistBenefitFields({run,draft,disabled=false,onChange}:{run:InsightRun;draft:FeedbackDraft;disabled?:boolean;onChange:(next:FeedbackDraft)=>void}){
 const selected=(key:'overlookedIds'|'resolvedIds',id:string,checked:boolean)=>onChange({...draft,[key]:checked?[...draft[key],id]:draft[key].filter(value=>value!==id)});
 return <fieldset className="ck-benefit-fields" disabled={disabled}>
  <legend className="ck-result-status">Ghi nhận lợi ích của riêng lượt này</legend>
  <fieldset className="ck-benefit-usefulness"><legend className="ck-result-status">Mức hữu ích của nội dung</legend><div className="ck-chips">{Object.entries(usefulness).map(([key,label])=><button key={key} type="button" aria-pressed={draft.usefulness===key} onClick={()=>onChange({...draft,usefulness:draft.usefulness===key?'':key})}>{draft.usefulness===key&&<Check size={14}/>} {label}</button>)}</div></fieldset>
  {run.kind!=='survey'&&<details className="ck-benefit-item-picker"><summary>Ghi điều đã phát hiện hoặc xử lý <ChevronDown size={16}/></summary><p>Tích đúng mục bạn muốn xác nhận. Đây là ghi nhận của bạn; trạng thái trên phiếu được cập nhật riêng.</p>{run.items.map(item=><div className="ck-benefit-item" key={item.id}><strong>{item.label}</strong><div><label><input type="checkbox" checked={draft.overlookedIds.includes(item.id)} onChange={event=>selected('overlookedIds',item.id,event.target.checked)}/>Phát hiện bỏ sót</label><label><input type="checkbox" checked={draft.resolvedIds.includes(item.id)} onChange={event=>selected('resolvedIds',item.id,event.target.checked)}/>Đã xử lý</label></div></div>)}</details>}
  <label className="ck-benefit-number">Trong việc này, bạn phải chuẩn bị lại bao nhiêu lần?<input type="number" inputMode="numeric" min={0} max={99} step={1} value={draft.reprepared} placeholder="Chưa ghi" onChange={event=>onChange({...draft,reprepared:event.target.value})}/><small>Chỉ ghi lần thực tế phải làm lại; mở lượt Checklist mới không được tính tự động.</small></label>
  <details className="ck-benefit-savings"><summary>Ghi số liệu tiết kiệm, nếu bạn biết <ChevronDown size={16}/></summary><p>Chỉ ghi khi bạn có cơ sở xác nhận. Để trống nếu chưa biết.</p><div className="ck-benefit-number-pair"><label>Thời gian tiết kiệm (phút)<input type="number" inputMode="numeric" min={0} max={10080} step={1} placeholder="Chưa ghi" value={draft.timeSavedMinutes} onChange={event=>onChange({...draft,timeSavedMinutes:event.target.value})}/></label><label>Tiền tiết kiệm (đ)<input type="number" inputMode="numeric" min={0} max={1000000000} step={1} placeholder="Chưa ghi" value={draft.moneySavedVnd} onChange={event=>onChange({...draft,moneySavedVnd:event.target.value})}/></label></div></details>
  <label className="ck-benefit-note">Điều muốn nhớ (tùy chọn)<textarea rows={2} maxLength={300} value={draft.note} placeholder="Ví dụ: Nhớ mang đúng bản hồ sơ lần sau" onChange={event=>onChange({...draft,note:event.target.value})}/></label>
 </fieldset>;
}

export function ChecklistBenefitEditor({run,disabled=false,onSave,onClear}:{run:InsightRun;disabled?:boolean;onSave:(feedback:ChecklistFeedback)=>boolean;onClear:()=>boolean}){
 const [draft,setDraft]=useState(()=>blankDraft(run.feedback)),[error,setError]=useState(''),[message,setMessage]=useState('');
 return <details className="ck-benefit-editor"><summary><Sparkles size={18}/><span>Nội dung có ích với bạn không?<small>{run.feedback?'Đã có ghi nhận · Có thể sửa lại':'Tùy chọn · Ghi khi bạn thấy cần'}</small></span><ChevronDown size={16}/></summary>
  {run.feedback&&<ChecklistFeedbackSnapshot feedback={run.feedback}/>}
  <form onSubmit={event=>{event.preventDefault();setError('');setMessage('');try{const feedback=checklistFeedbackFromDraft(draft) as ChecklistFeedback;if(!validChecklistFeedback(feedback,run))throw new Error('Chọn mức hữu ích hoặc điền điều bạn muốn ghi nhận. Bạn cũng có thể bỏ qua bước này.');if(onSave(feedback))setMessage('Đã lưu ghi nhận của riêng lượt này.');}catch(cause){setError((cause as Error).message);}}}>
   <ChecklistBenefitFields run={run} draft={draft} disabled={disabled} onChange={next=>{setDraft(next);setMessage('');setError('');}}/>
   {error&&<p className="ck-error" role="alert">{error}</p>}{message&&<p className="ck-caption" role="status">{message}</p>}
   <div className="ck-benefit-actions"><button type="submit" className="ck-primary" disabled={disabled}>Lưu ghi nhận</button>{run.feedback&&<button type="button" className="ck-text-button" disabled={disabled} onClick={()=>{if(onClear()){setDraft(blankDraft());setError('');setMessage('Đã bỏ ghi nhận. Dấu tích của lượt được giữ nguyên.');}}}>Bỏ ghi nhận</button>}</div>
  </form>
 </details>;
}

export function ChecklistBenefitOverview({state}:{state:{runs:InsightRun[]}}){
 const summary=checklistBenefitSummary(state),ratings=(Object.values(summary.usefulness) as number[]).reduce((sum,count)=>sum+count,0),metrics=[['Mục phát hiện bỏ sót',summary.overlooked,'mục'],['Vấn đề đã xử lý',summary.resolved,'mục'],['Phải chuẩn bị lại',summary.reprepared,'lần'],['Thời gian tiết kiệm',summary.time,'phút'],['Tiền tiết kiệm',summary.money,'đ']] as const;
 return <details className="ck-benefit-overview"><summary><Sparkles size={18}/><span>Giá trị bạn đã ghi nhận<small>{summary.reports?summary.reports+' lượt có ghi nhận':'Chưa có ghi nhận'}</small></span><ChevronDown size={16}/></summary>
  <p>Chỉ tổng hợp các lượt bạn đã tự ghi nhận. Không suy ra lợi ích từ số dấu tích hoặc thời gian mở ứng dụng.</p>
  {summary.reports>0?<><dl className="ck-benefit-metrics">{metrics.map(([label,metric,unit])=><div key={label}><dt>{label}</dt><dd>{metric.value===null?'Chưa ghi':number(metric.value)+' '+unit}</dd><small>{metric.reports?'Bạn xác nhận trong '+metric.reports+' lượt':'Chưa có số liệu'}</small></div>)}</dl>{ratings>0?<div className="ck-usefulness-totals">{Object.entries(usefulness).map(([key,label])=><span key={key}>{label}<b>{summary.usefulness[key]}</b></span>)}</div>:<p>Chưa ghi mức hữu ích.</p>}</>:<p className="ck-benefit-empty">Mở một lượt đã lưu và chọn “Nội dung có ích với bạn không?” để ghi nhận khi muốn.</p>}
 </details>;
}

export function ChecklistHistoryList({rows,at,onSelect}:{rows:InsightRun[];at:number;onSelect:(run:InsightRun)=>void}){
 const months=[...new Set(rows.map(checklistHistoryMonth))] as string[];
 return <div className="ck-history-groups">{months.map(month=><section className="ck-history ck-history-group" key={month} aria-label={monthLabel(month)}><h3>{monthLabel(month)}<span>{rows.filter(run=>checklistHistoryMonth(run)===month).length} lượt</span></h3>{rows.filter(run=>checklistHistoryMonth(run)===month).map(run=>{const Icon=kindIcons[run.kind||'checklist']||ListChecks;return <button type="button" className="ck-history-entry" key={run.id} onClick={()=>onSelect(run)}><span className="ck-history-entry-icon"><Icon size={20} strokeWidth={1.8} aria-hidden="true"/></span><span className="ck-history-entry-content"><strong>{run.title}</strong><small className="ck-history-entry-date">{kindLabels[run.kind||'checklist']} · {checklistHistoryDate(run)}</small><span className="ck-history-status" data-status={checklistHistoryStatus(run,at)}><b>{checklistRunIsComplete(run)?<Check size={14} aria-hidden="true"/>:checklistProgress(run).reviewed+'/'+run.items.length}</b><span>{statusLabels[checklistHistoryStatus(run,at)]}</span></span><small className="ck-history-summary">{checklistReviewLabel(run)}</small>{run.feedback?.usefulness&&<small className="ck-history-feedback">Bạn ghi nhận: {usefulness[run.feedback.usefulness]}</small>}</span></button>;})}</section>)}</div>;
}

export function ChecklistHistoryBrowser({state,at,doneOnly=false,onSelect,savedTemplates=[],renderSaved,onBrowseLibrary}:{state:{runs:InsightRun[]};at:number;doneOnly?:boolean;onSelect:(run:InsightRun)=>void;savedTemplates?:SavedTemplate[];renderSaved?:(id:string)=>ReactNode;onBrowseLibrary?:()=>void}){
 const [view,setView]=useState<'history'|'saved'>('history'),[query,setQuery]=useState(''),[savedQuery,setSavedQuery]=useState(''),[status,setStatus]=useState('all'),[kind,setKind]=useState('all'),[month,setMonth]=useState('all'),[limit,setLimit]=useState(20);
 const hasSaved=!!renderSaved&&!doneOnly,isSaved=hasSaved&&view==='saved',searchQuery=isSaved?savedQuery:query;
 const updateSearch=(value:string)=>{if(isSaved)setSavedQuery(value);else{setQuery(value);setLimit(20);}};
 const savedTerms=foldChecklist(savedQuery.trim()).split(/\s+/).filter(Boolean) as string[],aliases=CHECKLIST_SEARCH_ALIASES as Record<string,string>;
 const savedRows=savedTemplates.filter(template=>{const text=foldChecklist([template.title,template.description,template.group,aliases[template.id]||'',...template.items.map(item=>item.label)].join(' '));return savedTerms.every(term=>text.includes(term));});
 const months=[...new Set(state.runs.filter(run=>!doneOnly||checklistRunIsComplete(run)).map(checklistHistoryMonth))].sort().reverse() as string[];
 const matched=checklistHistoryRows(state,{query,kind,month,doneOnly},at) as InsightRun[],rows=status==='all'?matched:matched.filter(run=>checklistHistoryStatus(run,at)===status);
 const counts:Record<string,number>={all:matched.length,active:0,done:0,past:0};for(const run of matched)counts[checklistHistoryStatus(run,at)]++;
 const filtering=!!query.trim()||status!=='all'||kind!=='all'||month!=='all',reset=()=>{setQuery('');setStatus('all');setKind('all');setMonth('all');setLimit(20);};
 const filterCount=Number(status!=='all')+Number(kind!=='all')+Number(month!=='all');
 return <section className="ck-history-browser" aria-label={doneOnly?'Tra cứu các lượt đã xong':'Tra cứu lịch sử Checklist'}>
  {hasSaved&&<nav className="ck-personal-tabs" aria-label="Lịch sử và mẫu đã lưu"><button type="button" aria-pressed={!isSaved} onClick={()=>setView('history')}><History size={18} aria-hidden="true"/><span>Lịch sử</span><b>{state.runs.length}</b></button><button type="button" aria-pressed={isSaved} onClick={()=>setView('saved')}><Bookmark size={18} fill={isSaved?'currentColor':'none'} aria-hidden="true"/><span>Đã lưu</span><b>{savedTemplates.length}</b></button></nav>}
  <div className="ck-history-search"><Search size={19} aria-hidden="true"/><input type="search" aria-label={isSaved?'Tìm mẫu đã lưu':'Tìm lượt đã lưu'} placeholder={isSaved?'Tìm trong mẫu đã lưu…':'Tìm trong lịch sử…'} autoComplete="off" value={searchQuery} maxLength={100} onChange={event=>updateSearch(event.target.value)}/>{searchQuery&&<button type="button" aria-label={isSaved?'Xóa tìm kiếm mẫu đã lưu':'Xóa tìm kiếm lịch sử'} onClick={()=>updateSearch('')}><X size={17} aria-hidden="true"/></button>}</div>
  {isSaved?<>
   <div className="ck-history-results"><p className="ck-history-count" role="status" aria-atomic="true">{savedRows.length} mẫu đã lưu{savedQuery.trim()?' phù hợp':''}</p>{savedQuery.trim()&&<button type="button" className="ck-text-button" onClick={()=>setSavedQuery('')}>Xóa tìm kiếm</button>}</div>
   {savedRows.length>0?<div className="ck-catalog-grid ck-saved-grid">{savedRows.map(template=>renderSaved!(template.id))}</div>:<div className="ck-empty"><Bookmark size={26} aria-hidden="true"/><h3>{savedTemplates.length?'Không có mẫu phù hợp':'Chưa có mẫu đã lưu'}</h3><p>{savedTemplates.length?'Thử tên khác hoặc xóa từ khóa tìm kiếm.':'Nhấn nút lưu trên thẻ trong thư viện để xem lại ở đây.'}</p>{savedTemplates.length?<button type="button" className="ck-secondary" onClick={()=>setSavedQuery('')}>Xóa tìm kiếm</button>:onBrowseLibrary&&<button type="button" className="ck-secondary" onClick={onBrowseLibrary}>Mở thư viện</button>}</div>}
  </>:<>
  <details className="ck-history-filter-panel"><summary><SlidersHorizontal size={17} aria-hidden="true"/><span>Lọc lịch sử</span>{filterCount>0&&<b>{filterCount}</b>}<ChevronDown size={17} aria-hidden="true"/></summary>
   {!doneOnly&&<nav className="ck-history-tabs" aria-label="Trạng thái lượt">{historyFilters.map(({value,label,icon:Icon})=><button key={value} type="button" aria-pressed={status===value} onClick={()=>{setStatus(value);setLimit(20);}}><Icon size={16} aria-hidden="true"/><span>{label}</span><b>{counts[value]}</b></button>)}</nav>}
  <div className="ck-history-filters"><ChecklistSelect label="Loại nội dung" value={kind} onChange={value=>{setKind(value);setLimit(20);}} options={[{value:'all',label:'Tất cả loại'},...Object.entries(kindLabels).map(([value,label])=>({value,label}))]}/><ChecklistSelect label="Thời gian" value={month} onChange={value=>{setMonth(value);setLimit(20);}} options={[{value:'all',label:'Tất cả tháng'},...months.map(value=>({value,label:monthLabel(value)}))]}/></div>
  </details>
  <div className="ck-history-results"><p className="ck-history-count" role="status" aria-atomic="true">{rows.length} lượt phù hợp{rows.length>limit?' · Hiện '+limit+' lượt':''}</p>{filtering&&<button type="button" className="ck-text-button" onClick={reset}>Bỏ lọc</button>}</div>
  <ChecklistHistoryList rows={rows.slice(0,limit)} at={at} onSelect={onSelect}/>
  {rows.length>limit&&<button className="ck-secondary ck-full" onClick={()=>setLimit(value=>value+20)}>Xem thêm {Math.min(20,rows.length-limit)} lượt</button>}
  {!rows.length&&<div className="ck-empty"><History size={26}/><h3>{doneOnly&&!state.runs.some(checklistRunIsComplete)?'Chưa có lượt hoàn tất':state.runs.length?'Không có lượt phù hợp':'Chưa có lượt đã lưu'}</h3><p>{doneOnly&&!state.runs.some(checklistRunIsComplete)?'Lượt không còn mục chưa kiểm tra, cần xử lý hoặc đang chờ sẽ được cất ở đây.':state.runs.length?'Thử tên khác hoặc bỏ bộ lọc.':'Đánh dấu hoặc trả lời một mục để giữ lượt đầu tiên.'}</p>{state.runs.length>0&&(!doneOnly||state.runs.some(checklistRunIsComplete))&&<button className="ck-secondary" onClick={reset}>Bỏ bộ lọc lịch sử</button>}</div>}
  </>}
 </section>;
}

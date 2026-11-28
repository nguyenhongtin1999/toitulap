'use client';
import {ChecklistSelect} from './checklist-select';
import {useState} from 'react';
import {ClipboardList,FileText,Link2,Plus,RefreshCw,ShoppingBag,Backpack,TriangleAlert} from 'lucide-react';
import {CHECKLIST_SITUATIONS,CHECKLIST_SITUATION_FIELDS} from '../lib/checklist-context.mjs';
import type {ChecklistContext,ChecklistTransfer,SituationKind,SituationOption,SituationView} from '../lib/checklist-situations';
import type {ChecklistToolTarget} from '../lib/checklist-tools';
type SituationField={key:string;label:string;max:number;type:string;placeholder:string};
export type SituationDraft={selected:SituationOption|null;label:string;fields:Record<string,string>;paperIds:string[]};

export function ChecklistSituationSwitcher({kind,runs,runId,onSelect,onCreate}:{kind:SituationKind;runs:{id:string;title:string;context?:ChecklistContext}[];runId:string|null;onSelect:(id:string|null)=>void;onCreate:()=>void}){
 return <section className="ck-situation-switcher" aria-label={'Phiếu '+CHECKLIST_SITUATIONS[kind]}>
  <header><ClipboardList size={19}/><div><strong>{CHECKLIST_SITUATIONS[kind]}</strong><p>Giữ một phiếu riêng cho từng việc cần kiểm tra.</p></div><button className="ck-icon" aria-label="Tạo phiếu kiểm tra riêng" onClick={onCreate}><Plus size={18}/></button></header>
  {runs.length?<ChecklistSelect label="Lượt đang dùng" value={runId||''} onChange={value=>onSelect(value||null)} options={[{value:'',label:'Mẫu chung'},...runs.map(run=>({value:run.id,label:run.context?.label||run.title}))]}/>:<button className="ck-situation-start" onClick={onCreate}>Chọn việc cụ thể để kiểm tra</button>}
 </section>;
}

export function ChecklistSituationFields({kind,fields,onChange}:{kind:SituationKind;fields:Record<string,string>;onChange:(key:string,value:string)=>void}){
 return <div className="ck-situation-fields">{(CHECKLIST_SITUATION_FIELDS[kind] as SituationField[]).map(field=><label key={field.key}>{field.label}{field.type==='textarea'?<textarea rows={field.key==='body'?5:3} maxLength={field.max} value={fields[field.key]||''} placeholder={field.placeholder} onChange={event=>onChange(field.key,event.target.value)}/>:<input type={field.type} maxLength={field.max} value={fields[field.key]||''} placeholder={field.placeholder} onChange={event=>onChange(field.key,event.target.value)}/>}</label>)}</div>;
}

export function ChecklistSituationEditor({kind,options,initial,papers,disabled,error,storageLabel,onSave,onCancel}:{kind:SituationKind;options:SituationOption[];initial?:ChecklistContext;papers:{id:string;title:string}[];disabled:boolean;error:string;storageLabel:string;onSave:(draft:SituationDraft)=>void;onCancel:()=>void}){
 const initialKey=initial?JSON.stringify([initial.recordKind,initial.recordId,initial.occurrence]):'manual';
 const linkedOptions=initial&&initial.recordKind!=='manual'&&!options.some(o=>o.key===initialKey)?[{key:initialKey,label:initial.label+' · Bản gốc chưa mở được',context:initial},...options]:options;
 const [key,setKey]=useState(initial&&initial.recordKind!=='manual'?initialKey:'manual'),[label,setLabel]=useState(initial?.label||''),[fields,setFields]=useState<Record<string,string>>(initial?.fields||{}),[paperIds,setPaperIds]=useState(initial?.paperIds||[]);
 const choose=(key:string)=>{setKey(key);const option=linkedOptions.find(o=>o.key===key);setLabel(option?.context.label||'');setFields(option?.context.fields||{});setPaperIds([]);};
 const paperOptions=[...papers,...paperIds.filter(id=>!papers.some(p=>p.id===id)).map(id=>({id,title:'Giấy tờ không còn trong tủ · bỏ chọn nếu không dùng'}))];
 return <form className="ck-situation-editor" onSubmit={event=>{event.preventDefault();onSave({selected:linkedOptions.find(o=>o.key===key)||null,label,fields,paperIds});}}>
  <header><h4>{initial?'Điều chỉnh phiếu':'Tạo phiếu '+CHECKLIST_SITUATIONS[kind].toLocaleLowerCase('vi-VN')}</h4><p>{initial?'Lưu thành lượt mới; phiếu và dấu tích cũ vẫn được giữ trong Lịch sử.':'Chọn dữ liệu đã có hoặc ghi một việc riêng. Có thể để trống điều chưa biết.'}</p></header>
  <ChecklistSelect label="Liên kết với" value={key} onChange={choose} options={[{value:'manual',label:'Việc riêng · tự ghi thông tin'},...linkedOptions.map(option=>({value:option.key,label:option.label}))]}/>
  <label className="ck-situation-field">Tên phiếu<input value={label} onChange={event=>setLabel(event.target.value)} maxLength={80} placeholder={kind==='room'?'Ví dụ: Phòng A · đường 3/2':kind==='send'?'Ví dụ: Hồ sơ ứng tuyển thiết kế':kind==='appointment'?'Ví dụ: Cuộc hẹn chiều thứ Sáu':'Đặt tên để mở lại đúng việc'} required/></label>
  <ChecklistSituationFields kind={kind} fields={fields} onChange={(key,value)=>setFields(previous=>({...previous,[key]:value}))}/>
  {kind==='send'&&paperOptions.length>0&&<fieldset className="ck-situation-papers"><legend>Giấy tờ đã ghi trong tủ · tối đa 8</legend>{paperOptions.map(paper=><label key={paper.id}><input type="checkbox" checked={paperIds.includes(paper.id)} disabled={!paperIds.includes(paper.id)&&paperIds.length>=8} onChange={event=>setPaperIds(previous=>event.target.checked?[...previous,paper.id]:previous.filter(id=>id!==paper.id))}/><span>{paper.title}</span></label>)}</fieldset>}
  <p className="ck-caption">Tên, thông tin và giấy tờ bạn chọn được lưu cùng phiếu {storageLabel}. Bản trong công cụ được giữ riêng.</p>
  {error&&<p className="ck-error" role="alert">{error}</p>}
  <div className="ck-situation-editor-actions"><button type="button" className="ck-secondary" onClick={onCancel}>Giữ lượt hiện tại</button><button type="submit" className="ck-primary" disabled={disabled||!label.trim()}>{initial?'Lưu lượt mới':'Lưu và bắt đầu kiểm tra'}</button></div>
 </form>;
}

export function ChecklistSituationNotes({context}:{context:ChecklistContext}){
 const fields=(CHECKLIST_SITUATION_FIELDS[context.kind] as SituationField[]).filter(field=>context.fields[field.key]?.trim());
 if(!fields.length)return null;
 return <details className="ck-situation-notes"><summary><FileText size={16}/>Thông tin đã ghi trên phiếu</summary><dl>{fields.map(field=><div key={field.key}><dt>{field.label}</dt><dd>{context.fields[field.key]}</dd></div>)}</dl></details>;
}

export function ChecklistSituationData({context,view,onOpen,onRefresh,onEdit,onTransfer}:{context:ChecklistContext;view:SituationView;onOpen:(target:ChecklistToolTarget)=>void;onRefresh:()=>void;onEdit:()=>void;onTransfer:(kind:'packing'|'shopping',titles:string[])=>void}){
 const available=['live','manual'].includes(view.state);
 return <section className="ck-situation-data" aria-label={'Dữ liệu của '+context.label}>
  <header><Link2 size={18}/><div><span>PHIẾU ĐANG KIỂM TRA</span><h4>{context.label}</h4></div></header>
  {view.changed&&<div className="ck-situation-warning" role="status"><TriangleAlert size={18}/><p>Dữ liệu liên kết đã thay đổi. Dấu tích hiện tại phản ánh lượt trước; kiểm tra lại dữ liệu mới trước khi dùng kết quả.</p><button onClick={onRefresh}><RefreshCw size={16}/>Kiểm tra lại dữ liệu mới</button></div>}
  {!available&&<p className="ck-situation-warning" role="status">{view.sourceNote}</p>}
  {view.facts.length>0&&<dl className="ck-situation-facts">{view.facts.map((fact,index)=><div key={index}><dt>{fact.label}</dt><dd>{fact.value}</dd></div>)}</dl>}
  {view.gaps.length>0&&<details className="ck-situation-gaps"><summary><TriangleAlert size={16}/>{view.gaps.length} điều còn cần xem lại</summary><ul>{view.gaps.map((gap,index)=><li key={index}>{gap}</li>)}</ul></details>}
  <ChecklistSituationNotes context={context}/>
  {view.missing.length>0&&<div className="ck-situation-transfer"><p><ShoppingBag size={17}/>{view.missing.length} món cần đối chiếu trước khi mua</p><ul>{view.missing.map(title=><li key={title}>{title}</li>)}</ul><button disabled={!available} onClick={()=>onTransfer('shopping',view.missing)}>Xem trước danh sách cần mua</button></div>}
  {view.carry.length>0&&<div className="ck-situation-transfer"><p><Backpack size={17}/>{view.carry.length} món bạn ghi cần mang</p><button disabled={!available} onClick={()=>onTransfer('packing',view.carry)}>Xem trước đồ cần mang</button></div>}
  {available&&view.actions.length>0&&<div className="ck-situation-links">{view.actions.map((target,index)=><button key={index} onClick={()=>onOpen(target)}><span>{target.label}<small>{target.description}</small></span></button>)}</div>}
  <p className="ck-caption">{view.sourceNote}</p><button className="ck-text-button" onClick={onEdit}>Điều chỉnh thông tin phiếu</button>
 </section>;
}

export function ChecklistTransferPreview({preview,chosen,error,disabled,onChoose,onConfirm,onCancel}:{preview:ChecklistTransfer;chosen:string[];error:string;disabled:boolean;onChoose:(title:string,selected:boolean)=>void;onConfirm:()=>void;onCancel:()=>void}){
 return <div className="ck-dialog ck-transfer-preview"><p>{preview.kind==='packing'?'Thêm vào danh sách Soạn đồ đang dùng.':'Thêm vào danh sách Đi chợ đang dùng.'} Mỗi món có lượng 1; bạn có thể chỉnh lượng trong công cụ. Món trùng tên đã được bỏ qua.</p>
  <fieldset><legend>Chọn món muốn thêm</legend>{preview.titles.map(title=><label key={title}><input type="checkbox" checked={chosen.includes(title)} onChange={event=>onChoose(title,event.target.checked)}/><span>{title}</span></label>)}</fieldset>
  {!preview.titles.length&&<p>Tất cả các món này đã có trong danh sách. Chưa thêm bản trùng.</p>}
  {error&&<p className="ck-error" role="alert">{error}</p>}
  <div className="ck-situation-editor-actions"><button className="ck-secondary" onClick={onCancel}>Trở lại phiếu</button><button className="ck-primary" disabled={disabled||!chosen.length} onClick={onConfirm}>Thêm {chosen.length} món đã chọn</button></div>
 </div>;
}

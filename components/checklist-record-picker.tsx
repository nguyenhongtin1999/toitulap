'use client';
import {ChecklistSelect} from './checklist-select';

type Choice={id:string;label:string};

export function ChecklistRecordPicker({label,value,choices,emptyLabel,onChange,alwaysShow=false}:{label:string;value:string;choices:Choice[];emptyLabel:string;onChange:(id:string)=>void;alwaysShow?:boolean}){
 if(!choices.length&&!value&&!alwaysShow)return null;
 const missing=!!value&&!choices.some(choice=>choice.id===value);
 return <><ChecklistSelect label={label} value={value} options={[{value:'',label:emptyLabel},...(missing?[{value,label:'Bản ghi đã chọn không còn trong danh sách này',disabled:true}]:[]),...choices.map(choice=>({value:choice.id,label:choice.label}))]} onChange={onChange}/>{missing&&<small role="status">Bản ghi đã chọn không còn trong danh sách này. Chọn lại để tiếp tục; nội dung đang nhập vẫn được giữ.</small>}</>;
}

export function ChecklistTaskChoices({choices,selected,limit,onChange}:{choices:Choice[];selected:string[];limit:number;onChange:(ids:string[])=>void}){
 const missing=selected.filter(id=>!choices.some(choice=>choice.id===id));
 return <fieldset><legend>Chọn tối đa {limit} việc đang làm</legend>
  {missing.length>0&&<div><p role="status">{missing.length} việc đã chọn không còn trong danh sách việc đang làm.</p><button type="button" className="ck-text-button" onClick={()=>onChange(selected.filter(id=>!missing.includes(id)))}>Bỏ chọn các việc này</button></div>}
  {choices.length?choices.map(choice=><label className="ck-inline-check" key={choice.id}><input type="checkbox" checked={selected.includes(choice.id)} disabled={!selected.includes(choice.id)&&selected.length>=limit} onChange={event=>onChange(event.target.checked?[...selected,choice.id]:selected.filter(id=>id!==choice.id))}/><span>{choice.label}</span></label>):<p>Chưa có việc đang làm. Ghi một kết quả bên dưới.</p>}
 </fieldset>;
}

'use client';
import {useEffect,useRef,useState} from 'react';
import {ImagePlus,Plus,X} from 'lucide-react';
import {COLLECTION_COVERS} from '../lib/collections-records.mjs';
import {collectionThumbnail} from '../lib/collection-photo';

export const COLLECTION_COVER_NAMES=['Phòng ngủ','Góc bếp','Phòng khách','Bàn làm việc','Ban công','Góc làm việc'];
export function CollectionCoverPicker({values,onChange,onBusy}:{values:string[];onChange:(values:string[])=>void;onBusy:(value:boolean)=>void}){
  const input=useRef<HTMLInputElement>(null),active=useRef(true),[busy,setBusy]=useState(false),[error,setError]=useState('');
  useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
  const toggle=(value:string)=>{
    setError('');
    if(values.includes(value))onChange(values.filter(image=>image!==value));
    else if(values.length<3)onChange([...values,value]);
    else setError('Đã đủ 3 ảnh bìa. Bỏ một ảnh đang chọn để chọn ảnh khác.');
  };
  return <fieldset className="cs-choices cs-cover-picker"><legend>Chọn ảnh có sẵn <span>{values.length}/3</span></legend>
    <p className="cs-caption">Chọn tối đa 3 ảnh. Thứ tự chọn là thứ tự ảnh trên bìa.</p>
    <div className="cs-cover-choices">{COLLECTION_COVERS.map((value:string,index:number)=><button key={value} type="button" disabled={busy} aria-label={'Ảnh bìa '+COLLECTION_COVER_NAMES[index]} aria-pressed={values.includes(value)} onClick={()=>toggle(value)}><img src={value} alt=""/>{values.includes(value)&&<span className="cs-cover-number">{values.indexOf(value)+1}</span>}</button>)}</div>
    <div className="cs-cover-slots" aria-label="Ba vị trí ảnh bìa">{[0,1,2].map(index=><div className="cs-cover-slot" key={index}>{values[index]?<><img src={values[index]} alt={'Ảnh bìa '+(index+1)+' đã chọn'}/><span>{index+1}</span><button type="button" disabled={busy} aria-label={'Bỏ ảnh bìa '+(index+1)} onClick={()=>{onChange(values.filter((_,i)=>i!==index));setError('');}}><X size={13}/></button></>:<><Plus size={17}/><small>Ảnh {index+1}</small></>}</div>)}</div>
    <button type="button" className="cs-secondary cs-cover-upload" disabled={busy||values.length===3} onClick={()=>input.current?.click()}><ImagePlus size={17}/>{busy?'Đang đọc ảnh…':'Tải ảnh từ thiết bị'}</button>
    <small className="cs-cover-help">Có thể chọn nhiều ảnh cùng lúc hoặc kết hợp với ảnh có sẵn. JPG, PNG, WebP, HEIC dưới 8 MB mỗi ảnh.</small>
    <input ref={input} type="file" multiple hidden accept="image/jpeg,image/png,image/webp,image/heic,image/heif" aria-label="Tải lên ảnh bìa thư mục" onChange={async event=>{
      const files=Array.from(event.target.files||[]);event.target.value='';if(!files.length)return;
      setError('');if(files.length>3-values.length){setError('Còn '+(3-values.length)+' vị trí ảnh bìa. Hãy chọn lại số ảnh phù hợp.');return;}
      setBusy(true);onBusy(true);
      try{const images=await Promise.all(files.map(collectionThumbnail));if(active.current)onChange([...new Set([...values,...images])]);}
      catch(cause){if(active.current)setError((cause as Error).message);}
      finally{if(active.current){setBusy(false);onBusy(false);}}
    }}/>
    {error&&<p className="cs-error" role="alert">{error}</p>}
  </fieldset>;
}

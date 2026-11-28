'use client';

import {useState} from 'react';
import {ArrowUpRight,Check,ChevronDown,Palette} from 'lucide-react';
import {PROFILE_MODELS,PROFILE_MODEL_GUIDE_APP,type ProfileModelDestination,type ProfileModelId} from '../lib/profile-models';
import {MODEL_BACKGROUNDS,modelColours,modelPatterns,modelPatternPreview,type ModelDecor} from '../lib/profile-model-decor';
import {ProfileModelArt} from './profile-model-art';
import {ProfileModelDisplay} from './profile-model-display';

export function ProfileModelViewer({id,look,ready,onSave,onOpenTool}:{id:ProfileModelId;look:ModelDecor;ready:boolean;onSave:(look:ModelDecor)=>boolean;onOpenTool:(destination:ProfileModelDestination)=>void}){
  const model=PROFILE_MODELS.find(item=>item.id===id)!,[draft,setDraft]=useState(look),[saved,setSaved]=useState(false),[error,setError]=useState(''),[zoom,setZoom]=useState(1);
  const dirty=JSON.stringify(draft)!==JSON.stringify(look),colours=modelColours(id),patterns=modelPatterns(id);
  const change=(patch:Partial<ModelDecor>)=>{setDraft(value=>({...value,...patch}));setSaved(false);setError('');};
  return <div className="ps-model-viewer">
    <ProfileModelArt id={id} tone={model.tone} look={draft} zoom={zoom} className="ps-model-exhibit"><ProfileModelDisplay id={id} name={model.name} look={draft} onZoomChange={setZoom}/></ProfileModelArt>
    <div className="ps-model-decoration">
      <div className="ps-decor-heading"><Palette size={16}/><h4>Màu & trang trí</h4></div>
      <fieldset><legend>Màu mô hình</legend><div className="ps-decor-colours">{colours.map(item=><button key={item.id} type="button" aria-label={'Màu mô hình: '+item.name} aria-pressed={draft.colour===item.id} onClick={()=>change({colour:item.id})}><span style={{backgroundColor:item.hex}} data-metallic={item.finish==='metallic'||undefined}>{draft.colour===item.id&&<Check size={16}/>}</span><small>{item.name}</small></button>)}</div></fieldset>
      <fieldset><legend>Mẫu trang trí</legend><div className="ps-decor-patterns">{patterns.map(item=><button type="button" key={item.id} aria-label={'Mẫu trang trí: '+item.name} aria-pressed={draft.decoration===item.id} onClick={()=>change({decoration:item.id})}><span aria-hidden="true" dangerouslySetInnerHTML={{__html:modelPatternPreview(id,draft,item.id)}}/><strong>{item.name}</strong>{draft.decoration===item.id&&<Check size={12} className="ps-decor-pattern-check"/>}</button>)}</div></fieldset>
      <details className="ps-decor-backdrop"><summary><span>Phông nền<small>{MODEL_BACKGROUNDS.find(item=>item.id===draft.background)?.name}</small></span><ChevronDown size={15}/></summary><div className="ps-decor-backgrounds">{MODEL_BACKGROUNDS.map(item=><button key={item.id} type="button" aria-label={'Phông nền: '+item.name} aria-pressed={draft.background===item.id} onClick={()=>change({background:item.id})}><span data-tone={item.id==='original'?model.tone:item.id}>{draft.background===item.id&&<Check size={16}/>}</span><small>{item.id==='original'?'Gốc':item.name}</small></button>)}</div></details>
      {error&&<p className="ps-model-save-error" role="alert">{error}</p>}
      <button type="button" className="ps-decor-apply" disabled={!ready||!dirty} onClick={()=>{if(onSave(draft)){setSaved(true);setError('');}else setError('Chưa lưu được trang trí trên thiết bị này. Bạn có thể thử lại.');}}><Check size={17}/>{saved&&!dirty?'Đã áp dụng':'Áp dụng trang trí'}</button>
      <p className="ps-decor-save-note" role="status">{saved?'Đã cập nhật mô hình trong thư viện.':'Trang trí được lưu riêng trên thiết bị này.'}</p>
    </div>
    <button className="ps-model-guide-link" type="button" onClick={()=>onOpenTool({app:PROFILE_MODEL_GUIDE_APP[id],model:id})}><span><strong>Hướng dẫn & thực hành</strong><small>Mở trong {id==='washer'?'Giặt đồ':id==='wardrobe'?'Mặc gì':id==='suitcase'?'Soạn đồ':'Ăn uống'}</small></span><ArrowUpRight size={19}/></button>
  </div>;
}

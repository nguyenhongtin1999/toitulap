'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Check, ImagePlus, LoaderCircle, Plus } from 'lucide-react';
import { HOME_WALLPAPERS } from '../lib/home-wallpapers.mjs';
import { cropWallpaperImage, loadWallpaperImage, uploadWallpaperImage, type HomeWallpaperState, type LoadedWallpaperImage } from '../lib/wallpaper-image';
import type { WallpaperCrop } from '../lib/wallpaper-crop.mjs';
import { useAccount } from './account-provider';
import { WallpaperCropEditor } from './wallpaper-crop-editor';

function background(value:HomeWallpaperState,dark:boolean) {
  if(value.preset==='photo'&&value.photo) {
    const tint=dark?'rgba(8,14,25,.52)':'rgba(244,246,251,.48)';
    return `linear-gradient(${tint},${tint}),url(${JSON.stringify(value.photo)})`;
  }
  const preset=HOME_WALLPAPERS.find(item=>item.id===value.preset)||HOME_WALLPAPERS[0];
  return dark?preset.dark:preset.light;
}

export function HomeWallpaperLayer({value,dark}:{value:HomeWallpaperState;dark:boolean}) {
  if(value.preset==='default')return null;
  return <div key={value.preset+value.photo} className="home-custom-wallpaper" aria-hidden="true" style={{backgroundImage:background(value,dark)}}/>;
}

export function HomeWallpaperPicker({value,dark,onChange,onBusy}:{value:HomeWallpaperState;dark:boolean;onChange:(value:HomeWallpaperState)=>void;onBusy:(busy:boolean)=>void}) {
  const account=useAccount(),alive=useRef(true),input=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[draft,setDraft]=useState<LoadedWallpaperImage|null>(null);
  const resource=useRef<LoadedWallpaperImage|null>(null),applyLock=useRef(false),uploadButton=useRef<HTMLButtonElement>(null),restoreFocus=useRef(false);
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;resource.current?.dispose();onBusy(false);};},[onBusy]);
  useEffect(()=>onBusy(busy||!!draft),[busy,draft,onBusy]);
  useEffect(()=>{if(!draft&&!busy&&restoreFocus.current){uploadButton.current?.focus({preventScroll:true});restoreFocus.current=false;}},[draft,busy]);
  const clearDraft=()=>{resource.current?.dispose();resource.current=null;restoreFocus.current=true;setDraft(null);setError('');};
  const choose=async(event:ChangeEvent<HTMLInputElement>)=>{
    const file=event.target.files?.[0];event.target.value='';
    if(!file||busy)return;
    setBusy(true);setError('');
    try {
      const source=await loadWallpaperImage(file);
      if(!alive.current){source.dispose();return;}
      resource.current?.dispose();resource.current=source;setDraft(source);
    } catch(error) { if(alive.current)setError(error instanceof Error?error.message:'Chưa đổi được ảnh. Hãy thử lại.'); }
    finally { if(alive.current)setBusy(false); }
  };
  const apply=async(aspect:number,crop:WallpaperCrop)=>{
    if(!draft||applyLock.current)return;
    applyLock.current=true;setBusy(true);setError('');
    try {
      const image=await cropWallpaperImage(draft.image,aspect,crop);
      if(!alive.current)return;
      const photo=await uploadWallpaperImage(image,account.session.account?.id);
      if(alive.current){onChange({preset:'photo',photo});clearDraft();}
    } catch(error) { if(alive.current)setError(error instanceof Error?error.message:'Chưa lưu được ảnh. Hãy thử lại.'); }
    finally { applyLock.current=false;if(alive.current)setBusy(false); }
  };
  const selected=value.preset==='photo'?'Ảnh của bạn':HOME_WALLPAPERS.find(p=>p.id===value.preset)?.name||'Mặc định';
  return <div className="home-wallpaper-picker">
    {draft?<WallpaperCropEditor source={draft} busy={busy} error={error} onCancel={clearDraft} onApply={(aspect,crop)=>void apply(aspect,crop)}/>:<>
    <div className="home-wallpaper-preview" style={{backgroundImage:background(value,dark)}}>
      <span className="home-wallpaper-preview-label"><Check size={14}/> {selected}</span>
      <span className="home-wallpaper-preview-pages">Hôm nay · Checklist · Tiện ích</span>
    </div>
    <button ref={uploadButton} type="button" className="home-wallpaper-upload" disabled={busy} onClick={()=>input.current?.click()}>
      <span>{busy?<LoaderCircle size={23} className="home-wallpaper-loading"/>:<ImagePlus size={23}/>}</span>
      <span><strong>{busy?'Đang chuẩn bị ảnh…':value.photo?'Chọn ảnh khác':'Chọn ảnh từ thiết bị'}</strong><small>Kéo, phóng to và căn khung trước khi đặt</small></span><span className="home-wallpaper-upload-plus" aria-hidden="true"><Plus size={25} strokeWidth={2.7}/></span>
    </button>
    {error&&<p className="home-wallpaper-error" role="alert">{error}</p>}
    <div className="home-app-manager-heading"><strong>Nền có sẵn</strong><span>Chạm để đổi</span></div>
    <div className="home-wallpaper-options" aria-label="Chọn hình nền">
      {HOME_WALLPAPERS.map(preset=><button key={preset.id} type="button" aria-label={'Hình nền '+preset.name} aria-pressed={value.preset===preset.id} disabled={busy} onClick={()=>{setError('');onChange({...value,preset:preset.id});}}><span className="home-wallpaper-swatch" style={{backgroundImage:dark?preset.dark:preset.light}}/><span className="home-wallpaper-option-name">{preset.name}{value.preset===preset.id&&<Check size={16}/>}</span></button>)}
      {value.photo&&<button type="button" aria-label="Hình nền Ảnh của bạn" aria-pressed={value.preset==='photo'} disabled={busy} onClick={()=>{setError('');onChange({...value,preset:'photo'});}}><span className="home-wallpaper-swatch" style={{backgroundImage:background({preset:'photo',photo:value.photo},dark)}}/><span className="home-wallpaper-option-name">Ảnh của bạn{value.preset==='photo'&&<Check size={16}/>}</span></button>}
    </div>
    </>}
    <input ref={input} className="home-wallpaper-file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/heic,image/heif" aria-label="Chọn ảnh nền từ thiết bị" disabled={busy||!!draft} onChange={event=>void choose(event)}/>
  </div>;
}

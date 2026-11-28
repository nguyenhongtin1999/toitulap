'use client';

import {lazy,Suspense,useState} from 'react';
import {Palette} from 'lucide-react';
import {PROFILE_MODELS,PROFILE_MODEL_CATEGORIES,type ProfileModelCategory,type ProfileModelDestination,type ProfileModelId} from '../lib/profile-models';
import {defaultModelDecor} from '../lib/profile-model-decor';
import {LifeDialog} from './life-dialog';
import {useAccount} from './account-provider';
import {useProfileModelDecor} from './use-profile-model-decor';
import {ProfileModelArt} from './profile-model-art';

const ModelViewer=lazy(()=>import('./profile-model-viewer').then(module=>({default:module.ProfileModelViewer})));

export function ProfileSpacePanel({onOpenTool}:{onOpenTool:(destination:ProfileModelDestination)=>void}){
  const account=useAccount(),decor=useProfileModelDecor(),[category,setCategory]=useState<ProfileModelCategory>('all'),[selected,setSelected]=useState<ProfileModelId|null>(null);
  const models=PROFILE_MODELS.filter(model=>category==='all'||model.category===category),model=PROFILE_MODELS.find(item=>item.id===selected);
  return <div className="ps-model-library">
    <div className="ps-model-categories" role="group" aria-label="Nhóm mô hình trang trí">{PROFILE_MODEL_CATEGORIES.map(item=><button type="button" key={item.id} aria-pressed={category===item.id} onClick={()=>setCategory(item.id)}>{item.name}</button>)}</div>
    <section className="ps-model-grid" aria-label="Thư viện mô hình trang trí">{models.map(item=><button type="button" className="ps-model-card" key={item.id} data-model={item.id} onClick={()=>setSelected(item.id)} aria-label={'Trang trí '+item.name} aria-haspopup="dialog">
      <ProfileModelArt id={item.id} tone={item.tone} look={decor.looks[item.id]||defaultModelDecor(item.id)}/>
      <span className="ps-model-card-copy"><strong>{item.name}</strong><span>{PROFILE_MODEL_CATEGORIES.find(c=>c.id===item.category)?.name}<Palette size={14} aria-hidden="true"/></span></span>
    </button>)}</section>
    {!account.accountScreen&&model&&<LifeDialog title={'Trang trí '+model.name.toLocaleLowerCase('vi-VN')} onClose={()=>setSelected(null)} initialFocus="panel" className="ps-dialog ps-model-dialog" scrollBody>
      <Suspense fallback={<div className="ps-model-loading" role="status">Đang mở góc trưng bày…</div>}>{decor.ready?<ModelViewer key={model.id} id={model.id} look={decor.looks[model.id]||defaultModelDecor(model.id)} ready={decor.ready} onSave={look=>decor.save(model.id,look)} onOpenTool={destination=>{setSelected(null);onOpenTool(destination);}}/>:<div className="ps-model-loading" role="status">Đang mở góc trưng bày…</div>}</Suspense>
    </LifeDialog>}
  </div>;
}

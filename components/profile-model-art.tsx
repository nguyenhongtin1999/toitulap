'use client';
import {lazy,Suspense,type ReactNode,type CSSProperties} from 'react';
import {defaultModelDecor,type ModelDecor} from '../lib/profile-model-decor';
import type {ProfileModelId} from '../lib/profile-models';

const Preview=lazy(()=>import('./profile-model-preview').then(module=>({default:module.ProfileModelPreview})));
export function ProfileModelArt({id,tone,look,children,className='',zoom=1}:{id:ProfileModelId;tone:string;look:ModelDecor;children?:ReactNode;className?:string;zoom?:number}){
  const custom=look.colour!==defaultModelDecor(id).colour||look.decoration!=='plain',original=<img className="ps-model-object" src={'/profile-models/'+id+'.svg'} alt="" width="320" height="280" decoding="async" loading="lazy" draggable={false}/>;
  return <div className={'ps-model-art '+className} data-tone={look.background==='original'?tone:look.background} data-colour={look.colour} data-decoration={look.decoration} style={{'--model-zoom':zoom} as CSSProperties}>
    {custom?<Suspense fallback={original}><span className="ps-model-object ps-model-vector" aria-hidden="true" inert><Preview id={id} colour={look.colour} decoration={look.decoration}/></span></Suspense>:original}
    {children}
  </div>;
}

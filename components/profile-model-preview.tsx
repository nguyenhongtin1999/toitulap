'use client';
import {memo,useId,useMemo} from 'react';
import {createMiniFridgeFigure} from '../lib/mini-fridge-figure.mjs';
import {createMiniFridge} from '../lib/mini-fridge-state';
import {createLaundryMachineFigure} from '../lib/laundry-machine-figure.mjs';
import {createLaundryMachineState} from '../lib/laundry-machine-simulation.mjs';
import {createMiniKitchenFigure} from '../lib/mini-kitchen-figure.mjs';
import {createMiniKitchen} from '../lib/mini-kitchen-state';
import {createPackingFigure} from '../lib/packing-figure.mjs';
import {WardrobeFallback} from './clothing-wardrobe-model';
import {wardrobeModelItems} from '../lib/wardrobe-model-state.mjs';
import {CLOTHING_PIECES} from '../content/clothing-catalog';
import type {ProfileModelId} from '../lib/profile-models';

export const ProfileModelPreview=memo(function ProfileModelPreview({id,colour,decoration}:{id:ProfileModelId;colour:string;decoration:string}){
  const scope='model-preview-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),look=useMemo(()=>({colour,decoration}),[colour,decoration]);
  const drawing=useMemo(()=>{
    if(id==='fridge'){const f=createMiniFridgeFigure();return {viewBox:f.viewBox,markup:f.render({...createMiniFridge(),items:[],selected:''},scope,colour,decoration)};}
    if(id==='washer'){const f=createLaundryMachineFigure();return {viewBox:f.viewBox,markup:f.render(createLaundryMachineState(),scope,undefined,look)};}
    if(id==='kitchen'){const f=createMiniKitchenFigure(),frame={...createMiniKitchen(),clean:true,colour,appearance:look};return {viewBox:f.viewBoxFor(frame),markup:f.render(frame,scope)};}
    if(id==='suitcase'){const f=createPackingFigure();return {viewBox:f.viewBox,markup:f.render({open:0,laid:0,appearance:look},scope)};}
    return null;
  },[id,colour,decoration,look,scope]);
  if(id==='wardrobe')return <WardrobeFallback frame={{open:.45,drawers:[0,0],items:wardrobeModelItems(CLOTHING_PIECES,{}).items,selectedId:'',appearance:look}} scope={scope} onAction={()=>{}}/>;
  return drawing?<svg viewBox={drawing.viewBox} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{__html:drawing.markup}}/>:null;
});

'use client';
import {useEffect,type RefObject} from 'react';
import {listenSystemBack} from '../lib/system-back';

/** Rebind after render so portal mounts and busy/unsaved state use the current action. */
export function useSystemBack(target:RefObject<HTMLElement|null>,onBack:()=>void){
 useEffect(()=>{if(target.current)return listenSystemBack(target.current,onBack);});
}

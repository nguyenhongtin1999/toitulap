'use client';
import {useEffect,useRef,useState} from 'react';
import {useLife} from './life-workspace';
import {applyBudgetCommand} from '../lib/wallet-budget.mjs';
import {uid} from '../lib/everyday';
export function useBudgetCommands(){const life=useLife(),finance=life.values.finance,[error,setError]=useState(''),busy=useRef(false),operation=useRef<string|null>(null);useEffect(()=>{busy.current=false;},[finance]);const reset=()=>{setError('');operation.current=null;};const run=(type:string,payload:Record<string,unknown>,done?:()=>void,expectedRevision=finance.budget?.revision||0)=>{if(busy.current)return false;try{const id=operation.current||uid();operation.current=id;const next=applyBudgetCommand(finance,{...payload,type,id,at:Date.now(),expectedRevision});if(!life.set('finance',next)){setError('Chưa lưu được. Phần đang nhập vẫn ở đây; thử lại hoặc tải bản nháp trước khi rời trang.');return false;}busy.current=true;operation.current=null;setError('');done?.();return true;}catch(cause){setError(cause instanceof Error?cause.message:'Chưa lưu được. Phần đang nhập được giữ.');return false;}};return {life,finance,error,setError,run,reset};}

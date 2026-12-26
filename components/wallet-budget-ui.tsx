'use client';
import {useId} from 'react';
import {GraduationCap,Heart,House,PiggyBank,ShieldCheck,ShoppingBasket,Sparkles} from 'lucide-react';
import {money} from '../lib/everyday';
import type {BudgetEnvelope,BudgetTone} from '../lib/wallet-budget-types';
const icons={emergency:ShieldCheck,required:House,groceries:ShoppingBasket,essentials:Heart,learning:GraduationCap,leisure:Sparkles};
export const walletDate=(value:string)=>value?value.split('-').reverse().join('/'):'Chưa chọn ngày';
export const walletStamp=(value:number)=>new Date(value).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
export function BudgetJar({item,small=false}:{item:Pick<BudgetEnvelope,'key'|'tone'>;small?:boolean}){const Icon=icons[item.key as keyof typeof icons]||PiggyBank,id=useId().replaceAll(':','');return <span className={'wb-jar'+(small?' is-small':'')} data-tone={item.tone} aria-hidden="true"><svg viewBox="0 0 100 112" fill="none"><defs><linearGradient id={id} x1="20" y1="30" x2="80" y2="100" gradientUnits="userSpaceOnUse"><stop stopColor="var(--jar-light)"/><stop offset="1" stopColor="var(--jar-color)"/></linearGradient></defs><path d="M25 25H75V37C75 40 87 43 87 54V88C87 100 79 105 68 105H32C21 105 13 100 13 88V54C13 43 25 40 25 37V25Z" fill={`url(#${id})`} stroke="var(--jar-ink)" strokeWidth="2.3"/><path d="M25 57V83C25 90 27 94 32 96" stroke="white" strokeOpacity=".6" strokeWidth="4" strokeLinecap="round"/><rect x="20" y="13" width="60" height="16" rx="6" fill="var(--jar-lid)" stroke="var(--jar-ink)" strokeWidth="2.3"/><path d="M30 18H69" stroke="white" strokeOpacity=".65" strokeWidth="2.5" strokeLinecap="round"/></svg><span className="wb-jar-mark"><Icon strokeWidth={1.8}/></span></span>;}
export function BudgetJarArt(){return <div className="wb-jar-art" aria-hidden="true">{(['blue','mint','peach'] as BudgetTone[]).map((tone,i)=><BudgetJar key={tone} item={{key:['required','emergency','groceries'][i],tone}}/>)}</div>;}
export function BudgetNumber({value}:{value:number|null}){return <>{value===null?'Chưa biết':money(value)}</>;}
export function BudgetStatus({children,warning=false}:{children:React.ReactNode;warning?:boolean}){return <span className="wb-status" data-warning={warning||undefined}>{children}</span>;}

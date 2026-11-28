'use client';
import {useState,type ReactNode} from 'react';

/** Bounded by the enclosing avatar, including portrait/landscape uploads and failed images. */
export function AvatarPhoto({src,alt='',children}:{src?:string;alt?:string;children?:ReactNode}){
 const [failed,setFailed]=useState('');
 return src&&failed!==src?<img key={src} src={src} alt={alt} data-avatar-photo="" draggable={false} onError={()=>setFailed(src)}/>:<>{children}</>;
}

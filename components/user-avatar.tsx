'use client';
import {UserRound} from 'lucide-react';
import {authorAvatarURL} from '../lib/profile-avatar';
import {useOptionalAccount} from './account-provider';
import {AvatarPhoto} from './avatar-photo';

/** Số từ 0 đến 4, không đổi với cùng một người hay nhóm: chữ cái thay ảnh được tô một trong năm màu của Khám phá. */
export const avatarHue=(key:string)=>Array.from(key).reduce((sum,char)=>sum+(char.codePointAt(0)||0),0)%5;

export function UserAvatar({accountId,name,className='ex-avatar',version=0,publicOnly=false}:{accountId?:string;name:string;className?:string;version?:number;publicOnly?:boolean}){
 const account=useOptionalAccount(),own=!publicOnly&&!!accountId&&accountId===account?.session.account?.id;
 const src=own?account!.appearance.avatar:authorAvatarURL(accountId,version,publicOnly);
 const initials=name.trim().split(/\s+/).slice(-2).map(w=>w[0]).join('').toLocaleUpperCase('vi-VN');
 return <span className={'user-avatar '+className} data-hue={avatarHue(accountId||name)} aria-hidden="true"><AvatarPhoto src={src}>{initials||<UserRound size={20}/>}</AvatarPhoto></span>;
}

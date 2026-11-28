'use client';
import {useLayoutEffect,useRef} from 'react';
import {mountRecentScreen,type RecentScreenSnapshot} from '../lib/recent-screen';

export function RecentScreenPreview({snapshot,loading=false}:{snapshot?:RecentScreenSnapshot;loading?:boolean}){
 const host=useRef<HTMLDivElement|null>(null);
 useLayoutEffect(()=>{if(snapshot&&host.current)return mountRecentScreen(host.current,snapshot);},[snapshot]);
 return snapshot?<div key="screen" ref={host} className="recent-screen-preview" data-recent-theme={snapshot.theme} aria-hidden="true" inert style={{backgroundColor:snapshot.background,colorScheme:'only '+snapshot.theme}}/>:<div key="empty" className="recent-screen-empty" aria-hidden="true"><strong>{loading?'Đang tải bản xem trước…':'Chưa có ảnh màn hình'}</strong><span>{loading?'Màn hình đã lưu sẽ hiện ở đây.':'Mở rồi rời ứng dụng để cập nhật bản xem trước.'}</span></div>;
}

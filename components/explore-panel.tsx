'use client';
// Khám phá · Khung chung cho mọi bảng trượt lên (đọc bài, xem video, nghe podcast, kể chuyện, bạn bè, nhóm, báo cáo…).
// Đầu bảng mang đúng màu và hình của ô đã mở ra nó, thân bảng cuộn riêng, nút chính luôn nằm ở chân bảng. Kiểu dáng ở app/home-explore.css.
// Bảng theo bản thiết kế đang dùng: bản “Túi mù” thêm lớp eb-panel (app/explore-bags.css).
import type {ReactNode} from 'react';
import {LifeDialog} from './life-dialog';
import {useExploreDesign} from '../lib/explore-design-live';
import type {ExploreTopic} from '../lib/explore-topics';

export type ExploreTone='read'|'watch'|'listen'|'play'|'story'|'saved'|ExploreTopic['tone'];

export function ExplorePanel({title,note,tone='story',art,className='',footer,onClose,onBack,children}:{title:string;note?:ReactNode;tone?:ExploreTone;/** Hình bên phải tên bảng. */art?:string;className?:string;footer?:ReactNode;onClose:()=>void;onBack?:()=>void;children:ReactNode}){
 const skin=useExploreDesign()==='tui-mu'?'ex-panel eb-panel ':'ex-panel ';
 return <LifeDialog className={(skin+className).trim()} tone={tone} title={title} note={note} art={art?<img className="ex-panel-art" src={art} alt="" width={96} height={96}/>:undefined} onClose={onClose} onBack={onBack} initialFocus="panel" scrollBody footer={footer}>
  <div className="ex-dialog">{children}</div>
 </LifeDialog>;
}

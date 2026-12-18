'use client';
import {useLayoutEffect,useRef,useState} from 'react';
import {ArrowDown,ArrowUp,Pin,type LucideIcon} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {LifeSyncCard} from './life-sync-card';
import type {useLifeSpace} from './use-life-space';
import {arrangeAreas,canMove,isDefaultLayout,moveArea,toggleHidden,togglePin,EMPTY_QUICK_LAYOUT,type QuickLayout} from '../lib/quick-layout';

export type CustomArea={key:string;title:string;icon:LucideIcon;colors:readonly [string,string]};
type Control='pin'|'up'|'down'|'show';

// Xem nhanh, đợt 3: ghim góc hay xem lên đầu, ẩn góc ít dùng, đổi thứ tự bằng nút mũi tên (không cần kéo thả).
// Mỗi lần bấm lưu ngay trên máy; lên tài khoản chỉ khi bạn chọn Lưu vào tài khoản.
export function QuickViewCustomize({areas,layout,space,onChange,onClose,caption='Ghim góc hay xem lên đầu, ẩn góc ít dùng và đổi thứ tự bằng nút mũi tên. Mỗi thay đổi hiện ngay trong Xem nhanh.'}:{areas:readonly CustomArea[];layout:QuickLayout;space:ReturnType<typeof useLifeSpace>;onChange:(next:QuickLayout)=>void;onClose:()=>void;caption?:string}) {
  const keys=areas.map(area=>area.key),rows=arrangeAreas(layout,keys),byKey=new Map(areas.map(area=>[area.key,area]));
  const [note,setNote]=useState('');
  const list=useRef<HTMLUListElement>(null),focusNext=useRef<{key:string;control:Control}|null>(null);
  // A row that moves is re-inserted in the page; keep the focus on the same button of the same corner.
  useLayoutEffect(()=>{
    const wanted=focusNext.current;focusNext.current=null;
    if(!wanted||!list.current)return;
    const row=list.current.querySelector<HTMLElement>(`[data-key="${wanted.key}"]`);
    const target=row?.querySelector<HTMLElement>(`[data-control="${wanted.control}"]:not(:disabled)`)??row?.querySelector<HTMLElement>('[data-control="pin"]');
    if(target&&document.activeElement!==target)target.focus();
  });
  const change=(key:string,control:Control,next:QuickLayout)=>{focusNext.current={key,control};onChange(next);};
  const firstRest=rows.findIndex(row=>!row.pinned);
  return <LifeDialog title="Tuỳ chỉnh Các góc sống" onClose={onClose} scrollBody className="qv-custom-dialog" footer={<div className="life-actions">
    <button type="button" className="life-secondary" disabled={isDefaultLayout(layout)} onClick={()=>{onChange(EMPTY_QUICK_LAYOUT);setNote('Đã đặt lại như ban đầu.');}}>Đặt lại</button>
    <button type="button" className="life-primary" onClick={onClose}>Xong</button>
  </div>}>
    <p className="life-caption">{caption}</p>
    <ul ref={list} className="qv-custom-list">
      {rows.map((row,index)=>{
        const area=byKey.get(row.key)!,Icon=area.icon;
        const head=index===0&&row.pinned?'Đã ghim':index===firstRest?(firstRest>0?'Các góc khác':''):'';
        return <li key={row.key} data-key={row.key} data-hidden={row.hidden||undefined} data-head={head||undefined}>
          {head&&<span className="qv-custom-head" aria-hidden="true">{head}</span>}
          <span className="qv-custom-glyph" style={{background:`linear-gradient(135deg, ${area.colors[0]}, ${area.colors[1]})`}} aria-hidden="true"><Icon size={18} strokeWidth={2.3}/></span>
          <span className="qv-custom-name"><strong>{area.title}</strong>{(row.pinned||row.hidden)&&<small>{row.hidden?'Đang ẩn':'Đã ghim'}</small>}</span>
          <span className="qv-custom-tools">
            <button type="button" data-control="pin" aria-pressed={row.pinned} aria-label={`Ghim ${area.title} lên đầu`} onClick={()=>change(row.key,'pin',togglePin(layout,keys,row.key))}><Pin size={18} fill={row.pinned?'currentColor':'none'} aria-hidden="true"/></button>
            <button type="button" data-control="up" aria-label={`Đưa ${area.title} lên`} disabled={!canMove(rows,row.key,-1)} onClick={()=>change(row.key,'up',moveArea(layout,keys,row.key,-1))}><ArrowUp size={18} aria-hidden="true"/></button>
            <button type="button" data-control="down" aria-label={`Đưa ${area.title} xuống`} disabled={!canMove(rows,row.key,1)} onClick={()=>change(row.key,'down',moveArea(layout,keys,row.key,1))}><ArrowDown size={18} aria-hidden="true"/></button>
            <label className="qv-custom-switch"><input type="checkbox" role="switch" data-control="show" checked={!row.hidden} aria-label={`Hiện ${area.title}`} onChange={()=>change(row.key,'show',toggleHidden(layout,keys,row.key))}/></label>
          </span>
        </li>;
      })}
    </ul>
    <LifeSyncCard space={space} what="cách sắp xếp Xem nhanh" stored="Cách ghim, ẩn và sắp xếp Các góc sống" notify={setNote}/>
    <p className="life-caption qv-custom-note" role="status" aria-live="polite">{note}</p>
  </LifeDialog>;
}

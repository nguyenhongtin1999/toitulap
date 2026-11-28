'use client';
import type {ReactNode} from 'react';
import {useLife} from './life-workspace';
import {CLOTHING_PIECES} from '../content/clothing-catalog';
import {wardrobeEntry} from '../lib/wardrobe-domain.mjs';
import {WardrobeGarmentCard} from './wardrobe-cards';
export function WardrobeLaundryScope({pieceId,onReturn,children}:{pieceId:string|null;onReturn?:(id:string)=>void;children:ReactNode}){
 const life=useLife();if(!pieceId)return <>{children}</>;
 const state=life.values.clothing,piece=[...CLOTHING_PIECES,...(state.personal||[])].find(p=>p.id===pieceId&&wardrobeEntry(state,p.id));
 if(!life.ready||life.conflicts.clothing||life.recovery?.clothing)return <p className="wc-note" role="status">Đang đọc và đối chiếu bản ghi của đúng món. Nội dung đang chọn được giữ.</p>;
 return <><section className="wardrobe-care wc-scope-context"><span className="wc-kicker">ĐANG XEM CÁCH CHĂM CHO MÓN NÀY</span>{piece?<><WardrobeGarmentCard piece={piece} state={state} onOpen={()=>onReturn?.(pieceId)}/><p className="wc-note">Các lựa chọn dưới đây chỉ mở hướng dẫn. Chưa ghi món đã sạch, khô hoặc sẵn sàng.</p></>:<p role="alert">Món gốc không còn trong tủ. Không chọn món khác thay bạn.</p>}<button type="button" className="clothing-secondary" onClick={()=>onReturn?.(pieceId)}>Về đúng món trong Mặc gì</button></section>{piece&&children}</>;
}

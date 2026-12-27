import React from 'react';
import type {RoomBack} from '../components/home-explore';

/** Thanh tiêu đề thu gọn cho các bài mở thử Khám phá: trong app, nút quay lại của một túi nằm ở đây chứ không nằm trong trang. */
export function WithTitleBar({children}:{children:(onRoom:(room:RoomBack|null)=>void)=>React.ReactNode}){
 const [room,setRoom]=React.useState<RoomBack|null>(null);
 return <>{room&&<button type="button" className="app-header-back" aria-label={room.label} onClick={room.back}/>}{children(setRoom)}</>;
}

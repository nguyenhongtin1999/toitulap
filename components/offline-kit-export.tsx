'use client';
import {useState} from 'react';
import {useLife} from './life-workspace';
import {offlineKit} from '../lib/offline-kit.mjs';
import {downloadText} from './everyday-shared';
type Group='shopping'|'packing'|'home';
export function OfflineKitExport(){
 const life=useLife(),[chosen,setChosen]=useState<Group[]>([]);
 const blocked=!life.ready||chosen.some(group=>!!life.conflicts[group]);
 const choices:[Group,string][]=[['shopping','Danh sách mua và giá đã nhập'],['packing','Soạn đồ: danh sách đang mở và các bản đã cất'],['home','Nhà ở: lượt dọn, số khăn và hồ sơ nhãn đã lưu']];
 return <section className="personal-section"><h3>BỘ CÔNG CỤ MANG THEO</h3><div className="personal-group"><article className="personal-prose"><h3>Dùng từ một tệp khi mất mạng</h3><p>Bản tải có máy tính chia đều. Bạn có thể chọn thêm danh sách riêng để đánh dấu đã mua hoặc đã xếp đồ; dữ liệu Nhà ở chỉ để đọc.</p>{choices.map(([id,label])=><label className="life-checkline" key={id}><input type="checkbox" checked={chosen.includes(id)} onChange={()=>setChosen(chosen.includes(id)?chosen.filter(g=>g!==id):[...chosen,id])}/>{label}</label>)}<p>Nếu chọn Nhà ở, tệp chứa dữ liệu riêng của cả nhóm Nhà ở, bao gồm hồ sơ nhãn. Sau khi sửa trong bản ngoại tuyến, tải JSON rồi nhập lại có xem trước. Không đồng bộ tự động và không phải bản đầy đủ của ứng dụng.</p>{blocked&&<p role="status">{!life.ready?'Đang mở dữ liệu của bạn.':'Một nhóm đã chọn có hai bản dữ liệu. Hãy chọn bản muốn dùng trước khi tải.'}</p>}<button className="personal-primary" disabled={blocked} onClick={()=>downloadText('toi-tu-lap-bo-ngoai-tuyen.html',offlineKit(Object.fromEntries(chosen.map(g=>[g,life.values[g]]))),'text/html;charset=utf-8')}>Tải bộ ngoại tuyến · {chosen.length} nhóm riêng</button></article></div></section>;
}

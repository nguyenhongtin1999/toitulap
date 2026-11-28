'use client';
import {useId,useState,type ReactNode} from 'react';
import {ChevronDown,Heart,IdCard,Phone,Trash2,Utensils,type LucideIcon} from 'lucide-react';
import {PetProfilePhoto,type PetPhotoDraft} from './pet-identity';
import {petIdentity} from '../lib/pet-identity.mjs';
import {PET_SPECIES,petDetails,routineFor} from '../lib/pet-care.mjs';
import type {PetDetails,PetIdentity,PetProfile} from '../lib/pet-types';

export type PetProfileGroup='identity'|'personal'|'care'|'contact';
type Props={pet:PetProfile;today:string;routineText:string;photoDraft?:PetPhotoDraft;initialGroup?:PetProfileGroup;onChange:(pet:PetProfile)=>void;onRoutineChange:(text:string)=>void;onPhotoDraft:(draft:PetPhotoDraft|undefined)=>void;onPhoto:(photo:string)=>void;onDelete?:()=>void};

export function PetProfileEditor({pet,today,routineText,photoDraft,initialGroup='identity',onChange,onRoutineChange,onPhotoDraft,onPhoto,onDelete}:Props){
 const [active,setActive]=useState<PetProfileGroup|null>(initialGroup),id=useId(),i=petIdentity(pet),d=petDetails(pet);
 const identity=(patch:Partial<PetIdentity>)=>onChange({...pet,identity:{...i,...patch}});
 const details=(patch:Partial<PetDetails>)=>onChange({...pet,details:{...d,...patch}});
 const group=(key:PetProfileGroup,title:string,hint:string,Icon:LucideIcon,children:ReactNode)=><section className="pet-profile-group" data-open={active===key} key={key}>
  <h4><button type="button" id={id+'-'+key+'-heading'} aria-expanded={active===key} aria-controls={id+'-'+key} onClick={()=>setActive(current=>current===key?null:key)}><span className="pet-profile-group-icon"><Icon size={19} aria-hidden="true"/></span><span><strong>{title}</strong><small>{hint}</small></span><ChevronDown size={17} aria-hidden="true"/></button></h4>
  <div className="pet-profile-fields" id={id+'-'+key} role="region" aria-labelledby={id+'-'+key+'-heading'} hidden={active!==key}>{children}</div>
 </section>;
 return <div className="pet-profile-editor">
  <p className="pet-caption">Chọn nhóm cần sửa. Chỉ tên bé là bắt buộc.</p>
  {group('identity','Căn cước','Ảnh thẻ, thông tin & dấu nhận dạng',IdCard,<>
   <PetProfilePhoto pet={pet} draft={photoDraft} onDraft={onPhotoDraft} onPhoto={onPhoto}/>
   <label>Tên bé <span className="pet-field-required">Bắt buộc</span><input required autoComplete="off" maxLength={60} placeholder="Tên trên chiếc thẻ của bé" value={pet.name} onChange={e=>onChange({...pet,name:e.target.value})}/></label>
   <div className="pet-profile-pair"><label>Bé là<select value={pet.species} onChange={e=>onChange({...pet,species:e.target.value as PetProfile['species']})}>{Object.entries(PET_SPECIES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>Giới tính<select value={d.sex} onChange={e=>details({sex:e.target.value as PetDetails['sex']})}><option value="unknown">Chưa ghi</option><option value="female">Cái</option><option value="male">Đực</option></select></label></div>
   <div className="pet-profile-pair"><label>Ngày sinh<input type="date" max={today} value={pet.birthday} onChange={e=>onChange({...pet,birthday:e.target.value})}/></label><label>Ngày về nhà<input type="date" min={pet.birthday||undefined} max={today} value={i.adoptedOn} onChange={e=>identity({adoptedOn:e.target.value})}/></label></div>
   <label>Giống / mô tả bạn biết<input maxLength={100} placeholder="Ví dụ: mèo ta, Poodle…" value={d.breed} onChange={e=>details({breed:e.target.value})}/></label>
   <label>Màu lông / màu cơ thể<input maxLength={60} placeholder="Ví dụ: vàng kem, chân trắng" value={i.fur} onChange={e=>identity({fur:e.target.value})}/></label>
   <label>Đặc điểm nhận dạng<textarea rows={2} maxLength={240} placeholder="Màu mắt, dáng tai, đốm lông hay dấu riêng…" value={i.features} onChange={e=>identity({features:e.target.value})}/></label>
  </>)}
  {group('personal','Giới thiệu','Một góc riêng, đúng cá tính của bé',Heart,<>
   <label>Tên ở nhà<input maxLength={60} placeholder="Biệt danh bạn hay gọi" value={i.nickname} onChange={e=>identity({nickname:e.target.value})}/></label>
   <label>Vài dòng giới thiệu<textarea rows={3} maxLength={500} placeholder="Em thích ngắm mưa và chiếm chiếc gối êm nhất…" value={i.bio} onChange={e=>identity({bio:e.target.value})}/></label>
   <label>Điều bé thích<textarea rows={2} maxLength={400} placeholder="Món đồ chơi, trò vui hay thói quen yêu thích…" value={d.likes} onChange={e=>details({likes:e.target.value})}/></label>
   <label>Điều cần tránh / lưu ý riêng<textarea rows={2} maxLength={400} value={d.avoid} onChange={e=>details({avoid:e.target.value})}/></label>
   <label>Thành phố / nơi bé sống<input maxLength={100} placeholder="Ví dụ: Đà Nẵng" value={i.hometown} onChange={e=>identity({hometown:e.target.value})}/></label>
  </>)}
  {group('care','Nếp chăm','Nếp ăn, bước chăm & lời dặn',Utensils,<>
   <label>Nếp ăn đang theo<textarea rows={3} maxLength={1500} placeholder="Loại thức ăn, lượng và giờ đã thống nhất…" value={pet.food} onChange={e=>onChange({...pet,food:e.target.value})}/></label>
   <label>Nhịp chăm · mỗi dòng một bước<textarea rows={4} maxLength={1300} value={routineText} onChange={e=>onRoutineChange(e.target.value)}/></label>
   <p className="pet-caption">Tối đa 10 bước. Sửa theo nhu cầu của bé; những ngày đã ghi giữ nguyên danh sách cũ.</p>
   <button type="button" className="life-secondary" onClick={()=>onRoutineChange(routineFor(pet.species).map(r=>r.title).join('\n'))}>Dùng gợi ý theo loài đang chọn</button>
   <label>Điều cần biết về bé<textarea rows={3} maxLength={2000} placeholder="Thói quen, cách chăm và lời dặn riêng…" value={pet.care} onChange={e=>onChange({...pet,care:e.target.value})}/></label>
  </>)}
  {group('contact','Liên hệ','Người chăm & cơ sở thú y',Phone,<>
   <label>Người chăm<input autoComplete="name" maxLength={100} value={i.guardian} onChange={e=>identity({guardian:e.target.value})}/></label>
   <label>Số liên hệ của bạn<input type="tel" autoComplete="tel" maxLength={50} value={pet.ownerPhone} onChange={e=>onChange({...pet,ownerPhone:e.target.value})}/></label>
   <label>Tên cơ sở thú y đã kiểm tra<input maxLength={100} value={pet.vetName} onChange={e=>onChange({...pet,vetName:e.target.value})}/></label>
   <label>Số thú y đã kiểm tra<input type="tel" maxLength={50} value={pet.vetPhone} onChange={e=>onChange({...pet,vetPhone:e.target.value})}/></label>
   <p className="pet-caption">Liên hệ có trong bản nếp chăm khi bạn chọn chia sẻ. Hãy kiểm tra giờ trực với cơ sở.</p>
  </>)}
  {onDelete&&<div className="pet-profile-danger"><button type="button" className="life-text-button" onClick={onDelete}><Trash2 size={15} aria-hidden="true"/>Xóa hồ sơ và dữ liệu của bé…</button></div>}
 </div>;
}

'use client';
import {useState} from 'react';
import {ArrowRight,FolderPlus} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {CollectionDestinations} from './collection-destinations';
import {CollectionFolderArt} from './collection-folder';
import {COLLECTION_STYLE_OPTIONS,type CollectionFolder,type CollectionItem} from '../lib/collections';
import {collectionSameSource,newCollection} from '../lib/collections-records.mjs';
import {collectionDestinationMatch,collectionDestinations,collectionItemGroup} from '../lib/collection-presentation.mjs';
import {createRecordId} from '../lib/record-id.mjs';

export function MoveCollectionItem({item,origin,folders,onClose,onMove}:{item:CollectionItem;origin:CollectionFolder;folders:CollectionFolder[];onClose:()=>void;onMove:(destination:CollectionFolder,isNew:boolean)=>void}){
  const choices=collectionDestinations(folders.filter(folder=>folder.id!==origin.id),item) as CollectionFolder[];
  const blocked=(folder:CollectionFolder)=>folder.items.some(saved=>collectionSameSource(saved,item))?'Đã có nội dung này':folder.items.length>=100?'Đã đủ 100 mục':'';
  const [selected,setSelected]=useState(()=>choices.find(folder=>!blocked(folder))?.id||''),[creating,setCreating]=useState(()=>!choices.some(folder=>!blocked(folder))),[name,setName]=useState(''),[error,setError]=useState('');
  const target=choices.find(folder=>folder.id===selected),style=COLLECTION_STYLE_OPTIONS.find(style=>style.id===collectionItemGroup(item))!;
  const draft=newCollection({id:'move-preview',name:name||'Bộ sưu tập mới',presentation:style.id,color:style.color,sticker:'sparkles',items:[item]}) as CollectionFolder;
  const move=()=>{try{
    if(!creating&&(!target||blocked(target)))throw new Error('Chọn một bộ còn chỗ để nhận mục này.');
    const destination=creating?newCollection({id:'col-'+createRecordId(),name,presentation:style.id,color:style.color,sticker:'sparkles'}) as CollectionFolder:target!;
    onMove(destination,creating);
  }catch(cause){setError((cause as Error).message);}};
  return <LifeDialog title="Di chuyển sang bộ khác" onClose={onClose} className="cs-dialog cs-move-dialog" initialFocus="panel" scrollBody footer={<button className="cs-primary" disabled={creating?!name.trim():!target||!!blocked(target)} onClick={move}><ArrowRight size={17}/>{creating?'Tạo bộ và di chuyển':'Di chuyển mục này'}</button>}>
    <div className="cs-saving-source"><ArrowRight size={21}/><div><span>ĐANG Ở · {origin.name}</span><strong>{item.title}</strong></div></div>
    <p className="cs-caption">Chọn nơi muốn giữ mục này. Ghi chú, ảnh và liên kết đến nội dung gốc được chuyển cùng.</p>
    {creating?<><div className="cs-move-preview"><CollectionFolderArt folder={draft}/><span><strong>{style.label}</strong><small>Tự chọn kiểu theo nội dung</small></span></div><label className="cs-field">Tên bộ mới<input maxLength={48} required value={name} onChange={event=>setName(event.target.value)} placeholder={'Ví dụ: '+({documents:'Giấy tờ của tôi',cards:'Việc đang lo',notes:'Điều cần nhớ',files:'Hồ sơ phòng trọ',photos:'Góc sống mới'} as Record<string,string>)[style.id]}/></label>{choices.length>0&&<button className="cs-text-button" onClick={()=>setCreating(false)}>Chọn bộ đã có</button>}</>:<><CollectionDestinations folders={choices} source={item} selected={selected} onSelect={setSelected} blocked={blocked} label="Chọn bộ để di chuyển"/>{target&&collectionDestinationMatch(target,item)&&<p className="cs-style-hint">Bộ này có kiểu trình bày phù hợp với mục đang chuyển.</p>}<button className="cs-create-link" onClick={()=>setCreating(true)}><FolderPlus size={17}/>Tạo bộ mới</button></>}
    {error&&<p className="cs-error" role="alert">{error}</p>}
  </LifeDialog>;
}

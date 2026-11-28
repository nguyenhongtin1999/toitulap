'use client';
import {ArrowLeft,ImagePlus,Plus} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {COLLECTION_COVER_NAMES} from './collection-cover-picker';
import type {CollectionPhotoSource} from './collection-add-panel';
import type {CollectionFolder,CollectionSource} from '../lib/collections';
import {COLLECTION_COVERS,collectionCoverImages} from '../lib/collections-records.mjs';

export function CollectionPhotoPicker({source,folder,folders,onBack,onClose,onChoose}:{source:CollectionPhotoSource;folder:CollectionFolder;folders:CollectionFolder[];onBack:()=>void;onClose:()=>void;onChoose:(source:CollectionSource)=>void}){
  const title=source==='builtin'?'Chọn ảnh có sẵn':source==='covers'?'Chọn ảnh bìa để giữ':'Ảnh từ bộ sưu tập khác';
  const photos:{image:string;title:string;note:string}[]=source==='builtin'?COLLECTION_COVERS.map((image:string,index:number)=>({image,title:COLLECTION_COVER_NAMES[index],note:'Ảnh có sẵn trong app'})):source==='covers'?collectionCoverImages(folder).map((image:string,index:number)=>({image,title:folder.name+' · Ảnh '+(index+1),note:'Từ ảnh bìa thư mục'})):folders.filter(value=>!value.deletedAt&&value.id!==folder.id).flatMap(value=>[...value.items.filter(item=>item.kind==='photo'&&item.image).map(item=>({image:item.image,title:item.title,note:'Từ '+value.name})),...collectionCoverImages(value).map((image:string,index:number)=>({image,title:value.name+' · Ảnh '+(index+1),note:'Từ ảnh bìa '+value.name}))]);
  const unique=photos.filter((photo,index)=>photos.findIndex(value=>value.image===photo.image)===index);
  return <LifeDialog title={title} onClose={onClose} onBack={onBack} className="cs-dialog" scrollBody footer={<button className="cs-secondary" onClick={onBack}><ArrowLeft size={16}/>Chọn cách khác</button>}><p className="cs-caption">Chọn một ảnh, sau đó đặt tên và ghi chú trước khi lưu.</p><div className="cs-photo-library">{unique.map(photo=><button key={photo.image} onClick={()=>onChoose({kind:'photo',image:photo.image,title:photo.title})}><img src={photo.image} alt=""/><span><strong>{photo.title}</strong><small>{photo.note}</small></span><Plus size={15}/></button>)}</div>{!unique.length&&<div className="cs-empty-detail"><ImagePlus size={28}/><h3>Chưa có ảnh trong bộ khác.</h3><p>Bạn có thể tải ảnh từ thiết bị hoặc chọn ảnh có sẵn.</p></div>}</LifeDialog>;
}

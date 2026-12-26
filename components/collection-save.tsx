'use client';
import {useEffect,useState,type ComponentType} from 'react';
import {useAccount} from './account-provider';
import {Check,FolderPlus,Plus,FolderCheck} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {useCollections} from './use-collections';
import {CollectionDestinations} from './collection-destinations';
import {createRecordId} from '../lib/record-id.mjs';
import {newCollection,newCollectionItem,collectionSameSource} from '../lib/collections-records.mjs';
import type {CollectionFolder,CollectionSource} from '../lib/collections';
import {collectionItemGroup,collectionDestinations} from '../lib/collection-presentation.mjs';

export type SaveToCollectionProps={source:CollectionSource;onClose:()=>void;onSaved?:(folder:CollectionFolder)=>void;privacyNotice?:'health'};
/** Phần chọn nơi giữ và lưu, dùng cho cả hộp thoại chung lẫn bảng tấm vé của Ví (wallet-shared-panels.tsx). */
export function useSaveToCollection(source:CollectionSource,onClose:()=>void,onSaved?:(folder:CollectionFolder)=>void,allowed=true){
  const store=useCollections(),folders=collectionDestinations(store.data.folders,source) as CollectionFolder[];
  const [selected,setSelected]=useState(()=>folders.find(folder=>folder.id===store.data.lastFolderId)?.id||folders[0]?.id||''),[creating,setCreating]=useState(!folders.length),[name,setName]=useState(''),[error,setError]=useState('');
  const blocked=(folder:CollectionFolder)=>folder.items.some(item=>collectionSameSource(item,source))?'Đã có nội dung này':folder.items.length>=100?'Đã đủ 100 mục':'';
  const chosen=folders.find(folder=>folder.id===selected),duplicate=!creating&&chosen?.items.some(item=>collectionSameSource(item,source));
  const save=()=>{
    if(!allowed)return;
    try{
      const item=newCollectionItem({...source,id:'ci-'+createRecordId(),refId:source.refId||''});
      const group=collectionItemGroup(source),color=({documents:'smoke',cards:'cobalt',notes:'coral',files:'pearl',photos:'rose'} as Record<string,string>)[group];
      const folder=creating?newCollection({id:'col-'+createRecordId(),name,color,presentation:group,sticker:'sparkles',items:[item]}):folders.find(folder=>folder.id===selected);
      if(!folder)throw new Error('Chọn một bộ sưu tập để lưu.');
      const result=store.change(creating?{type:'create',folder}:{type:'add',folderId:folder.id,item});
      onSaved?.(result.folders.find(value=>value.id===folder.id)!);onClose();
    }catch(cause){setError(cause instanceof Error?cause.message:'Chưa lưu được nội dung. Thử lại.');}
  };
  return {folders,selected,setSelected,creating,setCreating,name,setName,error:error||store.error,ready:store.ready&&!store.error,blocked,chosen,duplicate,save};
}
export function SaveToCollection({source,onClose,onSaved,privacyNotice}:SaveToCollectionProps){
  const account=useAccount(),[accepted,setAccepted]=useState(false);
  useEffect(()=>setAccepted(false),[source.note,account.isMember,account.session.account?.id]);
  const {folders,selected,setSelected,creating,setCreating,name,setName,error,ready,blocked,chosen,duplicate,save}=useSaveToCollection(source,onClose,onSaved,!privacyNotice||accepted);
  return <LifeDialog title="Lưu vào bộ sưu tập" onClose={onClose} className="cs-dialog cs-save-dialog" initialFocus="panel" scrollBody footer={<button className="cs-primary" disabled={(!!privacyNotice&&!accepted)||!ready||(creating?!name.trim():!chosen||!!blocked(chosen))} onClick={save}><Check size={17}/>{creating?'Tạo và lưu':duplicate?'Đã có trong bộ này':'Lưu vào bộ đã chọn'}</button>}>
    <div className="cs-saving-source"><FolderPlus size={21}/><div><span>GIỮ LẠI CHO MÌNH</span><strong>{source.title}</strong></div></div>
    <p className="cs-caption">{source.kind==='note'&&!source.refId?'Lưu một bản ghi chú tại thời điểm này. Bản tạm trong công cụ vẫn giữ nguyên.':'Liên kết về nội dung gốc để xem lại tên, trạng thái và tiếp tục trong công cụ.'}</p>
    {privacyNotice==='health'&&<section className="cs-sensitive-notice" aria-label="Trước khi lưu thông tin sức khoẻ"><strong>Bản sao có thể có thông tin sức khoẻ</strong><p>{account.isMember?'Phiếu và dấu tích sẽ được giữ trong Bộ sưu tập của tài khoản, rồi đồng bộ khi có kết nối.':'Phiếu và dấu tích sẽ được giữ trong Bộ sưu tập trên trình duyệt này. Nếu sau này nhập dữ liệu khách vào tài khoản, bản sao này cũng có thể được chuyển theo.'} Không gửi cho cơ sở y tế.</p><p>Xoá phiếu tạm không xoá bản sao này. Bạn có thể gỡ bản sao trong Bộ sưu tập; tệp đã tải và nội dung đã sao chép cần xoá tại nơi bạn giữ.</p><label className="wellbeing-consent"><input type="checkbox" checked={accepted} onChange={event=>setAccepted(event.target.checked)}/><span>Tôi đã xem nơi lưu và đồng ý giữ bản sao này.</span></label></section>}
    {!creating&&<CollectionDestinations folders={folders} source={source} selected={selected} onSelect={setSelected} blocked={blocked}/>}
    {creating?<div className="cs-field"><label htmlFor="collection-quick-name">Tên bộ sưu tập</label><input id="collection-quick-name" value={name} maxLength={48} placeholder="Ví dụ: Chuyến đi sắp tới" onChange={event=>setName(event.target.value)}/>{folders.length>0&&<button className="cs-text-button" onClick={()=>setCreating(false)}>Chọn bộ đã có</button>}</div>:<button className="cs-create-link" onClick={()=>setCreating(true)}><Plus size={17}/>Tạo bộ sưu tập mới</button>}
    {error&&<p className="cs-error" role="alert">{error}</p>}
  </LifeDialog>;
}
/** Nội dung này đang nằm trong mấy bộ sưu tập. */
export function useCollectionCount(source:CollectionSource){
  const {data,ready,error}=useCollections();
  return {ready:ready&&!error,count:data.folders.filter(folder=>!folder.deletedAt&&folder.items.some(item=>item.kind===source.kind&&item.refId===source.refId&&(item.runId||'')===(source.runId||'')&&!!source.refId)).length};
}
/** `Panel`: bảng chọn nơi giữ riêng của trang đang mở; để trống thì dùng hộp thoại chung. */
export function CollectionSaveButton({source,compact=false,privacyNotice,Panel=SaveToCollection}:{source:CollectionSource;compact?:boolean;privacyNotice?:'health';Panel?:ComponentType<SaveToCollectionProps>}){
  const {ready,count}=useCollectionCount(source),[open,setOpen]=useState(false),[status,setStatus]=useState('');
  const Icon=count?FolderCheck:FolderPlus;
  return <><button type="button" className={'cs-save-button'+(compact?' is-compact':'')} disabled={!ready} aria-label={'Lưu vào bộ sưu tập: '+source.title} title={count?`Có trong ${count} bộ sưu tập`:'Lưu vào bộ sưu tập'} onClick={()=>setOpen(true)} data-saved={count>0||undefined}><Icon size={18}/>{!compact&&<span>Bộ sưu tập</span>}</button>{status&&<span className="cs-sr-only" role="status">{status}</span>}{open&&<Panel privacyNotice={privacyNotice} source={source} onClose={()=>setOpen(false)} onSaved={folder=>setStatus('Đã lưu vào '+folder.name)}/>}</>;
}
export function CollectionSnapshotButton({title,text,privacyNotice}:{title:string;text:string;privacyNotice?:'health'}){
  return <div className="cs-snapshot-save">{text.length<=6000?<CollectionSaveButton privacyNotice={privacyNotice} source={{kind:'note',title,note:text}}/>:<p className="cs-caption">Phiếu dài hơn 6.000 ký tự. Dùng bản tải xuống để giữ đầy đủ.</p>}<small>Giữ bản ghi chú tại thời điểm lưu trong thư mục Ghi chú.</small></div>;
}

'use client';
import {BookOpen,Bookmark,CalendarDays,Check,ChevronRight,FileArchive,FileSpreadsheet,FileText,ImagePlus,Images,Lightbulb,Link2,ListChecks,NotebookPen,Plus,Presentation,ShoppingBag,StickyNote,type LucideIcon} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {collectionAllowedKinds} from '../lib/collection-presentation.mjs';
import {collectionCoverImages} from '../lib/collections-records.mjs';
import type {CollectionFolder,CollectionSource,CollectionFileType} from '../lib/collections';

export type CollectionEntryKind='note'|'link'|'photo'|'task'|'file';
export type CollectionPickTab='checklist'|'guide'|'saved'|'custom'|'tool';
export type CollectionPhotoSource='builtin'|'saved'|'covers';
export type CollectionAddChoice={kind:'entry';itemKind:CollectionEntryKind;draft?:CollectionSource}|{kind:'content';tab:CollectionPickTab}|{kind:'tasks'|'native'}|{kind:'photos';source:CollectionPhotoSource};
type Choice={id:string;Icon:LucideIcon;title:string;note:string;action:CollectionAddChoice};
export function CollectionAddPanel({folder,onClose,onChoose}:{folder:CollectionFolder;onClose:()=>void;onChoose:(choice:CollectionAddChoice)=>void}){
  const allowed=collectionAllowedKinds(folder),mixed=folder.presentation==='auto';
  const choices:Choice[]=[];
  choices.push({id:'native',Icon:Bookmark,title:'Nội dung từ mini app',note:'Chọn bản đã lưu hoặc nội dung có sẵn, đúng loại thư mục',action:{kind:'native'}});
  if(allowed.includes('checklist')){
    choices.push({id:'checklist',Icon:ListChecks,title:'Checklist trong app',note:'Danh sách kiểm tra cho từng việc đời sống',action:{kind:'content',tab:'checklist'}});
    if(!mixed)choices.push({id:'guide',Icon:BookOpen,title:'Cẩm nang hướng dẫn',note:'Bài hướng dẫn ngắn để mở lại khi cần',action:{kind:'content',tab:'guide'}},{id:'saved',Icon:Bookmark,title:'Tài liệu đã lưu',note:'Checklist và cẩm nang bạn đã đánh dấu',action:{kind:'content',tab:'saved'}},{id:'custom',Icon:NotebookPen,title:'Checklist của tôi',note:'Chọn danh sách riêng đã tạo trong Checklist',action:{kind:'content',tab:'custom'}});
  }
  if(allowed.includes('tool'))choices.push({id:'tools',Icon:ShoppingBag,title:'Công cụ trong app',note:'Mở công cụ với dữ liệu hiện có',action:{kind:'content',tab:'tool'}});
  if(allowed.includes('task'))choices.push({id:'tasks',Icon:Check,title:'Liên kết việc đã có',note:'Giữ chung trạng thái với trang Việc',action:{kind:'tasks'}},{id:'task',Icon:Plus,title:'Một việc mới',note:'Tạo việc rồi gắn vào bộ này',action:{kind:'entry',itemKind:'task'}});
  if(allowed.includes('note')){
    choices.push({id:'note',Icon:StickyNote,title:'Ghi chú nhanh',note:'Bắt đầu bằng một trang ghi chú trống',action:{kind:'entry',itemKind:'note'}});
    if(!mixed)choices.push({id:'idea',Icon:Lightbulb,title:'Ý tưởng mới',note:'Giữ ý tưởng và bước thử đầu tiên',action:{kind:'entry',itemKind:'note',draft:{kind:'note',title:'Ý tưởng mới',note:'Ý tưởng:\n\nCó ích khi:\n\nBước thử đầu tiên:'}}},{id:'meeting',Icon:CalendarDays,title:'Cuộc hẹn & trao đổi',note:'Ghi điều đã thống nhất và cần theo dõi',action:{kind:'entry',itemKind:'note',draft:{kind:'note',title:'Cuộc hẹn & trao đổi',note:'Nội dung trao đổi:\n\nĐiều đã thống nhất:\n\nViệc cần theo dõi:'}}},{id:'remember',Icon:Bookmark,title:'Thông tin cần nhớ',note:'Cất một thông tin để tra lại nhanh',action:{kind:'entry',itemKind:'note',draft:{kind:'note',title:'Thông tin cần nhớ',note:'Điều cần nhớ:\n\nChi tiết:\n\nKhi cần dùng:'}}});
  }
  if(allowed.includes('photo')){
    choices.push({id:'photo',Icon:ImagePlus,title:'Tải ảnh từ thiết bị',note:'Chọn ảnh và thêm ghi chú trước khi lưu',action:{kind:'entry',itemKind:'photo'}});
    if(!mixed){choices.push({id:'builtin',Icon:Images,title:'Chọn ảnh có sẵn',note:'Các góc sống và không gian trong app',action:{kind:'photos',source:'builtin'}},{id:'saved-photos',Icon:Bookmark,title:'Ảnh từ bộ sưu tập khác',note:'Chọn lại ảnh và ảnh bìa bạn đã lưu',action:{kind:'photos',source:'saved'}});if(collectionCoverImages(folder).length)choices.push({id:'covers',Icon:Images,title:'Dùng ảnh bìa thư mục',note:'Giữ một ảnh bìa thành nội dung trong bộ',action:{kind:'photos',source:'covers'}});}
  }
  if(allowed.includes('file')){
    const formats:[CollectionFileType,LucideIcon,string,string][]=[['pdf',FileText,'Tài liệu PDF','Hợp đồng, biểu mẫu, hồ sơ PDF'],['doc',FileText,'Tài liệu Word','Bản thảo và tài liệu cần chỉnh sửa'],['sheet',FileSpreadsheet,'Bảng tính','Bảng chi tiêu, danh sách và số liệu'],['slides',Presentation,'Bản trình chiếu','Slide học tập, công việc và thuyết trình'],['zip',FileArchive,'Tệp nén ZIP','Gom nhiều tệp trong một liên kết'],['text',NotebookPen,'Tệp văn bản','Nội dung TXT hoặc văn bản thuần'],['other',Link2,'Tệp khác','Liên kết đến định dạng tệp khác']];
    if(mixed)choices.push({id:'file',Icon:FileArchive,title:'Tệp qua liên kết',note:'PDF, Word, bảng tính, ZIP…',action:{kind:'entry',itemKind:'file'}});
    else for(const [fileType,Icon,title,note] of formats)choices.push({id:fileType,Icon,title,note:note+' · Qua liên kết',action:{kind:'entry',itemKind:'file',draft:{kind:'file',title:'',fileType}}});
  }
  if(allowed.includes('link'))choices.push({id:'link',Icon:Link2,title:'Liên kết',note:'Địa chỉ trang bạn muốn giữ',action:{kind:'entry',itemKind:'link'}});
  return <LifeDialog title="Thêm điều cần giữ" onClose={onClose} className="cs-dialog" scrollBody><p className="cs-caption">Gom vào “{folder.name}”. Chọn nội dung phù hợp với thư mục.</p><div className="cs-action-list">{choices.map(({id,Icon,title,note,action})=><button key={id} onClick={()=>onChoose(action)}><span><Icon size={21}/></span><span><strong>{title}</strong><small>{note}</small></span><ChevronRight size={17}/></button>)}</div></LifeDialog>;
}

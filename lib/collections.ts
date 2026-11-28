import {HOME_APP_NAME} from './app-names.mjs';
import {COLLECTION_APP_NAMES} from './collection-sources.mjs';
export type CollectionKind = 'checklist'|'guide'|'task'|'tool'|'note'|'link'|'photo'|'file'|'record';
export type CollectionPresentation = 'photos'|'documents'|'cards'|'notes'|'files'|'auto';
export type CollectionFileType = 'pdf'|'doc'|'sheet'|'slides'|'zip'|'text'|'other';
export type CollectionSource = {kind:CollectionKind;title:string;refId?:string;runId?:string;note?:string;image?:string;url?:string;fileType?:CollectionFileType};
export type CollectionItem = {id:string;kind:CollectionKind;title:string;note:string;refId:string;runId?:string;url:string;image:string;fileType?:CollectionFileType;createdAt:number};
export type CollectionFolder = {id:string;name:string;description:string;color:string;sticker:string;cover:string;covers?:string[];presentation?:CollectionPresentation;pinned:boolean;items:CollectionItem[];createdAt:number;updatedAt:number;deletedAt?:number};
export type CollectionsRecord = {version:1;updatedAt:number;lastFolderId:string;folders:CollectionFolder[]};
export type CollectionSession = {open:boolean;selectedId:string|null};
export const COLLECTION_TOOL_NAMES:Record<string,string> = {...COLLECTION_APP_NAMES,moving:'Chỗ ở & chuyển phòng',meal:'Ăn uống',homecare:HOME_APP_NAME,money:'Ví tự lập',pack:'Soạn đồ',shopping:'Danh sách mua',pausebuy:'Cân nhắc mua',notes:'Ghi chú',calendar:'Lịch nhỏ',message:'Soạn lời',laundry:'Giặt đồ'};
export const COLLECTION_PRESETS = [
  {presentation:'auto',name:'Chuyển trọ',description:'Phòng đang xem, việc cần lo và đồ cần chuẩn bị.',color:'butter',sticker:'house',cover:'/house-assets/bedroom.webp',items:[{kind:'checklist',refId:'view-room',title:'Đi xem phòng, nhớ hỏi'},{kind:'checklist',refId:'moving-room',title:'Trước ngày chuyển phòng'},{kind:'tool',refId:'moving',title:'Chỗ ở & chuyển phòng'}]},
  {presentation:'auto',name:'Góc bếp',description:'Gom những điều cần cho bữa ăn và căn bếp của mình.',color:'sage',sticker:'cooking',cover:'/house-assets/kitchen.webp',items:[{kind:'checklist',refId:'quick-meal',title:'Bữa ăn không cuống'},{kind:'checklist',refId:'meal-week',title:'Bếp đủ cho vài bữa'},{kind:'tool',refId:'meal',title:'Ăn uống'}]},
  {presentation:'auto',name:'Đồ định mua',description:'Giữ lại nhu cầu, đối chiếu rồi quyết định.',color:'rose',sticker:'bag',cover:'/house-assets/living.webp',items:[{kind:'checklist',refId:'buy-smart',title:'Mua món này có hợp?'},{kind:'tool',refId:'pausebuy',title:'Cân nhắc mua'},{kind:'tool',refId:'shopping',title:'Danh sách mua'}]},
  {presentation:'auto',name:'Tiền mỗi tháng',description:'Các khoản đến hạn, chi tiêu cần xem lại và kế hoạch tiền tháng này.',color:'mint',sticker:'money',cover:'',items:[{kind:'checklist',refId:'monthly-bills',title:'Đầu tháng, nhớ khoản này'},{kind:'guide',refId:'cnt_daily_income_plan_v1',title:'Lương về, chia cho dễ thở'},{kind:'tool',refId:'money',title:'Ví tự lập'}]},
  {presentation:'documents',name:'Giấy tờ cần dùng',description:'Giữ checklist giấy tờ, bản sao và những hạn cần kiểm tra.',color:'navy',sticker:'documents',cover:'',items:[{kind:'checklist',refId:'documents-check',title:'Giấy tờ ở đúng chỗ'},{kind:'checklist',refId:'digital-care',title:'Dọn góc số của mình'},{kind:'checklist',refId:'check-due',title:'Kiểm tra hạn cần nhớ'}]},
  {presentation:'auto',name:'Ở chung',description:'Chia việc nhà, nói rõ điều đã thống nhất và giữ cách trao đổi phù hợp.',color:'teal',sticker:'house',cover:'',items:[{kind:'checklist',refId:'roommates',title:'Ở chung, nói rõ vài điều'},{kind:'guide',refId:'cnt_rent_shared_chores_agreement_v1',title:'Chốt cách chia việc ở ghép'},{kind:'tool',refId:'message',title:'Soạn lời'}]},
  {presentation:'auto',name:'Việc tuần này',description:'Xem việc đang dở, chọn ưu tiên và đối chiếu lịch tuần tới.',color:'periwinkle',sticker:'tasks',cover:'',items:[{kind:'checklist',refId:'weekly-review',title:'Tuần tới, đừng ôm hết'},{kind:'checklist',refId:'week-ahead',title:'Tuần tới có lịch gì?'},{kind:'tool',refId:'calendar',title:'Lịch nhỏ'}]},
  {presentation:'documents',name:'Học & tập trung',description:'Chuẩn bị góc học và giữ hướng dẫn cho một phiên học có đích.',color:'mauve',sticker:'explore',cover:'',items:[{kind:'checklist',refId:'study-session',title:'Một phiên học có đích'},{kind:'checklist',refId:'workspace-ready',title:'Góc làm việc sẵn sàng?'},{kind:'guide',refId:'cnt_learning_pick_10m_skill_v1',title:'Chọn một kỹ năng để học 10 phút mỗi ngày'}]},
  {presentation:'auto',name:'Chuẩn bị đi xa',description:'Soạn đồ, kiểm tra trước khi đi và lưu hướng dẫn cho chuyến đi của mình.',color:'sand',sticker:'transport',cover:'',items:[{kind:'checklist',refId:'trip-bag',title:'Đi xa, túi đã đủ?'},{kind:'guide',refId:'cnt_mobility_solo_trip_check_v1',title:'Chuẩn bị chuyến đi một mình'},{kind:'tool',refId:'pack',title:'Soạn đồ'}]},
  {presentation:'auto',name:'Tìm việc',description:'Chuẩn bị phỏng vấn, soát nội dung gửi đi và cách trao đổi với nhà tuyển dụng.',color:'cobalt',sticker:'profile',cover:'',items:[{kind:'checklist',refId:'interview',title:'Trước buổi phỏng vấn'},{kind:'checklist',refId:'before-send',title:'Trước khi bấm gửi'},{kind:'tool',refId:'message',title:'Soạn lời'}]},
  {presentation:'auto',name:'Nhà gọn mỗi tuần',description:'Dọn một vòng vừa sức, giữ cách xử lý từng góc và công cụ việc nhà.',color:'terracotta',sticker:'house',cover:'',items:[{kind:'checklist',refId:'weekly-reset',title:'Dọn một vòng, nhẹ cả tuần.'},{kind:'guide',refId:'cnt_home_reset_one_zone_v1',title:'Dành 10 phút cho một góc'},{kind:'tool',refId:'homecare',title:HOME_APP_NAME}]},
  {presentation:'documents',name:'Chăm mình',description:'Một khoảng nghỉ và những bước nhỏ cho ngày cần chậm lại.',color:'peach',sticker:'health',cover:'',items:[{kind:'checklist',refId:'care-day',title:'Một ngày cần chậm lại'},{kind:'checklist',refId:'weekly-rest',title:'Một khoảng cho bản thân'},{kind:'guide',refId:'cnt_daily_gentle_day_v1',title:'Hôm nay, nhìn ít việc hơn'}]},
] as const;
export const COLLECTION_STYLE_OPTIONS = [
  {id:'photos',label:'Ảnh',hint:'Ảnh bìa và những khoảnh khắc',color:'rose'},
  {id:'documents',label:'Tài liệu',hint:'Checklist và cẩm nang trong app',color:'smoke'},
  {id:'cards',label:'Thẻ',hint:'Việc, công cụ và liên kết',color:'cobalt'},
  {id:'notes',label:'Ghi chú',hint:'Những điều cần nhớ',color:'coral'},
  {id:'files',label:'Tệp',hint:'PDF, Word, bảng tính, ZIP',color:'pearl'},
  {id:'auto',label:'Tự động',hint:'Lưu nhiều loại, tự chọn dáng theo nội dung chính',color:'smoke'},
] as const;
export const COLLECTION_STYLE_STARTERS = [
  {presentation:'documents',name:'Tài liệu của tôi',description:'Giữ checklist và cẩm nang theo từng dự định.',color:'smoke',sticker:'house',cover:''},
  {presentation:'cards',name:'Những thẻ cần giữ',description:'Để việc, công cụ và liên kết ở cùng một chỗ.',color:'cobalt',sticker:'sparkles',cover:''},
  {presentation:'notes',name:'Ghi chú mỗi ngày',description:'Một chỗ cho những điều muốn nhớ và ý tưởng nhỏ.',color:'coral',sticker:'heart',cover:''},
  {presentation:'files',name:'Tệp & hồ sơ',description:'Lưu liên kết đến PDF, Word, bảng tính hoặc tệp nén.',color:'pearl',sticker:'bag',cover:''},
] as const;
export const COLLECTION_COLOR_LABELS:Record<string,string>={butter:'Vàng bơ',rose:'Hồng phấn',sage:'Xanh lá',sky:'Xanh trời',lilac:'Tím nhạt',peach:'Cam đào',smoke:'Xanh khói',cobalt:'Xanh lam',coral:'Cam san hô',pearl:'Ngọc trai',graphite:'Than chì',mint:'Bạc hà',teal:'Ngọc lam',navy:'Xanh hải quân',periwinkle:'Xanh dừa cạn',mauve:'Tím mận',terracotta:'Nâu đất',sand:'Be cát'};
export const COLLECTION_FILE_LABELS:Record<CollectionFileType,string>={pdf:'PDF',doc:'Word',sheet:'Bảng tính',slides:'Trình chiếu',zip:'ZIP',text:'Văn bản',other:'Tệp khác'};

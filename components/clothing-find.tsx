'use client';
import {useState,type ReactNode} from 'react';
import {Archive,ArrowRight,Blend,BookOpen,Bookmark,Briefcase,CalendarCheck,Camera,ChevronRight,ClipboardCheck,CloudRain,Coffee,Flame,Gem,Gift,Heart,Home,Images,Layers,LifeBuoy,Luggage,MapPin,Newspaper,PackageOpen,Palette,PartyPopper,Ruler,Search,Shirt,ShoppingBag,WandSparkles,WashingMachine,X,type LucideIcon} from 'lucide-react';
import {CLOTHING_EVENTS} from '../lib/clothing-events.mjs';
import {foldClothing,searchClothing} from '../lib/clothing-os.mjs';
import {CLOTHING_TRENDS} from '../content/clothing-trends';
import {clothingExtra,wearerExtras} from '../lib/clothing-extras.mjs';
import {styleWord,wearerTrends} from '../lib/clothing-trends.mjs';
import {CLOTHING_FORMULAS,clothingFormula} from '../content/clothing-formulas';
import {CLOTHING_ISSUES} from '../content/clothing-issues';
import {CLOTHING_RESCUE,rescuePicture} from '../content/clothing-rescue';
import {type ClothingGuide,type ClothingLook,type ClothingPiece,type ClothingView,type ClothingWearer} from '../content/clothing-catalog';
import {useCareWord} from './clothing-care-word';
import {ExtraTile} from './clothing-extras';
import {GarmentTile,OutfitFit,outfitTitle} from './clothing-fit';
import type {ClothingWardrobe} from './clothing-now';
import {EVENT_ICONS} from './clothing-pick';

type App={id:Exclude<ClothingView,'home'>;title:string;note:string;Icon:LucideIcon;tone:string};
/** Những chỗ mở được từ ô tìm mà không phải một trang riêng: năm dịp cần để ý, những việc nghĩ hộ và tám sự cố trước giờ đi. */
export type ClothingPlaceId=App['id']|`dip-${string}`|`cuu-${string}`|`ct-${string}`|`gu-${string}`|'phu-kien'|'tuan'|'mua'|'vali'|'tet'|'don-tu'|'hen-mau'|'cong-thuc'|'tu-anh'|'mau-hop'|'so-do'|'noi-cat'|'thang'|'bao'|`bao-${string}`;
const PLACES:{id:ClothingPlaceId;title:string;note:string;words:string;Icon:LucideIcon;tone:string}[]=[...CLOTHING_EVENTS.map(({id,title,tone})=>({id:`dip-${id}` as const,title,note:'Nên mặc gì, tránh gì',words:'dịp mặc gì',Icon:EVENT_ICONS[id],tone})),...CLOTHING_TRENDS.map(({id,title,say,style,tone,words=''})=>({id:`gu-${id}` as const,title:'Gu '+(style==='Bóng đá'?'áo bóng đá xuống phố':title),note:say,words:'hot trend xu hướng genz phong cách kiểu '+style+' '+words,Icon:Flame,tone})),{id:'phu-kien',title:'Phụ kiện',note:'Mũ, kính, dây chuyền, thắt lưng',words:'trang sức đồ đeo nơ kẹp tóc tất cà vạt khăn đồng hồ nhẫn vòng hot trend',Icon:Gem,tone:'lilac'},{id:'tuan',title:'Xếp giúp cả tuần',note:'Bảy ngày tới, một chạm',words:'lịch mặc đồng phục tuần này',Icon:WandSparkles,tone:'sun'},{id:'mua',title:'Có nên mua món này?',note:'Ghép thử với tủ đang có',words:'mua sắm định mua trùng món',Icon:ShoppingBag,tone:'lilac'},{id:'vali',title:'Vali gọn',note:'Ít món, ngày nào cũng có bộ',words:'du lịch hành lý chuyến đi soạn đồ',Icon:Luggage,tone:'peach'},{id:'tet',title:'Tết này mặc gì',note:'Từ 28 Chạp tới mùng 5',words:'lịch tết nguyên đán giao thừa mùng một chúc tết',Icon:Gift,tone:'rose'},{id:'don-tu',title:'Dọn tủ mười lăm phút',note:'Mặc tiếp, sửa hay cho đi',words:'dọn dẹp thanh lý bỏ bớt cho đồ cũ',Icon:PackageOpen,tone:'mint'},{id:'hen-mau',title:'Hẹn màu chụp ảnh',note:'Chia sẵn ai mặc màu gì',words:'ảnh nhóm gia đình cả nhà kỷ yếu đồ đôi bảng màu',Icon:Camera,tone:'pink'},{id:'tu-anh',title:'Ghép lại từ ảnh bạn thích',note:'Tìm món giống nhất trong tủ',words:'ảnh mẫu bắt chước copy giống ảnh pinterest instagram tiktok facebook chụp màn hình',Icon:Images,tone:'sky'},{id:'mau-hop',title:'Màu hợp với bạn',note:'Tám lượt chọn là có bảng màu riêng',words:'tông da tone da màu da nước da bảng màu cá nhân personal color sáng da tươi mặt',Icon:Palette,tone:'lilac'},{id:'so-do',title:'Thẻ số đo của bạn',note:'So bảng size của shop với món đang vừa',words:'size sai chật rộng mua online đo áo quần giày bảng size chọn số',Icon:Ruler,tone:'sky'},{id:'cong-thuc',title:'Công thức phối',note:'Tám mẹo, thử ngay với tủ của bạn',words:'cách phối đồ mix học phối quy tắc màu gu',Icon:Blend,tone:'lilac'},...CLOTHING_FORMULAS.map(({id,title,words,tones})=>({id:`ct-${id}` as const,title,note:'Công thức phối',words,Icon:Blend,tone:tones[1]})),{id:'noi-cat',title:'Nơi cất đồ',note:'Khoang treo, ngăn kéo, hộp trái mùa',words:'cất tủ quần áo kệ sắp xếp chỗ để đồ tủ 3d',Icon:Archive,tone:'mint'},{id:'thang',title:'Nhìn lại tháng',note:'Màu hay mặc, ba món chủ lực',words:'thống kê đã mặc nhật ký lịch tổng kết tháng này',Icon:CalendarCheck,tone:'lilac'},{id:'bao',title:'Số tuần này',note:'Lookbook, năm trang',words:'tạp chí bìa chủ đề tuần mới',Icon:Newspaper,tone:'pink'},...CLOTHING_ISSUES.map(({id,title,say,tone})=>({id:`bao-${id}` as const,title,note:'Một số của Lookbook',words:say,Icon:Newspaper,tone})),{id:'cuu-',title:'Cứu nguy trước giờ đi',note:'Chọn sự cố và số phút còn lại',words:'gấp vội chữa cháy sự cố',Icon:LifeBuoy,tone:'sun'},...CLOTHING_RESCUE.map(({id,title,words,tone})=>({id:`cuu-${id}` as const,title,note:'Cứu nguy, làm theo hình',words,Icon:LifeBuoy,tone}))];
/** Từ quá chung thì không kéo cả tám sự cố ra: gõ “áo” là đang tìm áo, gõ “áo nhăn” mới là cần cứu nguy. */
const COMMON=new Set(['ao','quan','giay','tui','do','vay','mac','khoa','mau','len']);
type Kind='all'|'piece'|'extra'|'look'|'guide'|'app';
type Row={kind:Exclude<Kind,'all'>;id:string;title:string;note:string};

/** Gợi ý tìm nhanh; q là từ khóa thật sự được tìm. */
export const CLOTHING_FIND_SUGGEST:{label:string;q:string;Icon:LucideIcon}[]=[
 {label:'Đi làm',q:'đi làm',Icon:Briefcase},{label:'Hẹn gặp',q:'hẹn gặp',Icon:Coffee},{label:'Trời mưa',q:'mưa',Icon:CloudRain},{label:'Dự tiệc',q:'tiệc',Icon:PartyPopper},{label:'Sơ mi',q:'sơ mi',Icon:Shirt},{label:'Giặt đồ',q:'giặt',Icon:WashingMachine}
];
const KINDS:{id:Kind;label:string}[]=[{id:'all',label:'Tất cả'},{id:'piece',label:'Món đồ'},{id:'extra',label:'Phụ kiện'},{id:'look',label:'Outfit'},{id:'guide',label:'Cẩm nang'},{id:'app',label:'Trang'}];
const TONES=['sky','pink','sun','lime','lilac','peach'] as const;
const STEP=8;
/** Mỗi trang của Mặc gì một biểu tượng và một màu, dùng chung cho ô tìm và bảng Chuyển hướng trang. */
export const CLOTHING_PAGES:Record<ClothingView,{title:string;Icon:LucideIcon;tone:string}>={home:{title:'Trang chính',Icon:Home,tone:'sun'},occasion:{title:'Đi đâu',Icon:MapPin,tone:'peach'},looks:{title:'Lookbook',Icon:Heart,tone:'pink'},mix:{title:'Phối đồ',Icon:Shirt,tone:'lime'},palette:{title:'Tông màu',Icon:Palette,tone:'sky'},capsule:{title:'Tủ đồ',Icon:Layers,tone:'mint'},care:{title:'Chăm đồ',Icon:WashingMachine,tone:'mint'},prepare:{title:'Chuẩn bị',Icon:ClipboardCheck,tone:'sun'},guides:{title:'Cẩm nang',Icon:BookOpen,tone:'lilac'},saved:{title:'Đã lưu',Icon:Bookmark,tone:'rose'}};

/** Tìm trong Mặc gì: đồ của mình đứng trước, rồi tới bộ mẫu, bài đọc và các trang. */
export function ClothingFind({tet=false,who='nu',query,onQuery,pieces,wardrobe,looks,guides,apps,catalog,onPiece,onExtra,onLook,onGuide,onApp}:{/** Đang mùa Tết. */tet?:boolean;who?:ClothingWearer;query:string;onQuery:(q:string)=>void;pieces:ClothingPiece[];wardrobe:ClothingWardrobe;looks:ClothingLook[];guides:ClothingGuide[];apps:App[];catalog:ClothingPiece[];onPiece:(piece:ClothingPiece)=>void;onExtra?:(id:string)=>void;onLook:(l:ClothingLook)=>void;onGuide:(g:ClothingGuide)=>void;onApp:(id:ClothingPlaceId)=>void}){
 const q=query.trim(),[work,setWork]=useState<{q:string;kind:Kind;limit:number}>({q:'',kind:'all',limit:STEP}),{kind,limit}=work.q===q?work:{kind:'all' as Kind,limit:STEP};
 // Gõ đúng tên một dịp hay một việc thì chỗ đó đứng đầu, rồi mới tới đồ, bộ mẫu và bài đọc.
 const words=(foldClothing(q) as string).split(/[^a-z0-9]+/).filter(Boolean),plain=words.length>0&&words.every(word=>COMMON.has(word)),starts=(item:(typeof PLACES)[number])=>{const own=(foldClothing([item.title,item.note,item.words].join(' ')) as string).split(/[^a-z0-9]+/);return words.length>0&&words.every(word=>own.some(text=>text.startsWith(word)));},trends=wearerTrends(who).map((trend:{id:string})=>'gu-'+trend.id) as string[],found=q?searchClothing(q,looks,guides,[...PLACES.filter(item=>starts(item)&&(!item.id.startsWith('gu-')||trends.includes(item.id))&&(tet||item.id!=='tet')&&!(plain&&/^(?:cuu|bao)-/.test(item.id))),...apps],pieces,catalog) as Row[]:[],place=(row:Row)=>row.kind==='app'&&PLACES.some(item=>item.id===row.id),// Phụ kiện tìm theo tên, màu và gu; gõ quá chung như “áo” thì không kéo cả danh mục ra.
  extras:Row[]=!q||plain?[]:wearerExtras(who).filter(extra=>{const own=(foldClothing([extra.name,extra.short,extra.color,...extra.styles].join(' ')) as string).split(/[^a-z0-9]+/);return words.every(word=>own.some(text=>text===word||word.length>2&&text.startsWith(word)));}).map(({id,name,note})=>({kind:'extra' as const,id,title:name,note})),
  // Hàng nào có từ đang gõ ngay trong tên thì đứng trước những bộ và bài chỉ nhắc tới từ đó ở phần mẹo.
  aside=(row:Row)=>{if(row.kind!=='look'&&row.kind!=='guide')return 0;const name=foldClothing(row.title) as string;return words.every(word=>name.includes(word))?0:1;},
  all=[...found.filter(place),...extras,...found.filter(row=>!place(row)).sort((a,b)=>aside(a)-aside(b))],count=(k:Kind)=>k==='all'?all.length:all.filter(r=>r.kind===k).length;
 const active=kind!=='all'&&count(kind)===0?'all':kind,rows=active==='all'?all:all.filter(r=>r.kind===active),shown=rows.slice(0,limit),mine=pieces.filter(piece=>wardrobe[piece.id]||piece.id.startsWith('own-'));
 const careWord=useCareWord(),state=(piece:ClothingPiece)=>wardrobe[piece.id]==='ready'?'Trong tủ, sẵn sàng':wardrobe[piece.id]==='laundry'?'Trong tủ, '+careWord(piece.id).toLowerCase():piece.id.startsWith('own-')?'Trong tủ, chưa ghi tình trạng':'Món mẫu';
 const line=(r:Row,index:number):{open:()=>void;art:ReactNode;note:string;doll?:boolean}|null=>{
  if(r.kind==='piece'){const piece=pieces.find(x=>x.id===r.id);return piece?{open:()=>onPiece(piece),art:<GarmentTile piece={piece}/>,note:state(piece)}:null;}
  if(r.kind==='extra'){const extra=clothingExtra(r.id);return extra?{open:()=>onExtra?.(extra.id),art:<ExtraTile extra={extra} size={1.06}/>,note:wardrobe[extra.id]?'Phụ kiện, bạn có':'Phụ kiện'}:null;}
  if(r.kind==='look'){const look=looks.find(x=>x.id===r.id);return look?{open:()=>onLook(look),art:<OutfitFit selection={look.selection} catalog={catalog} bag={false}/>,note:'Outfit, kiểu '+styleWord(look.style),doll:true}:null;}
  if(r.kind==='guide'){const guide=guides.find(x=>x.id===r.id);return guide?{open:()=>onGuide(guide),art:<BookOpen size={22} strokeWidth={1.9}/>,note:guide.note}:null;}
  const place=PLACES.find(x=>x.id===r.id);
  // eslint-disable-next-line @next/next/no-img-element -- hình cắt nền nằm ngay trong app
  if(place)return {open:()=>onApp(place.id),art:place.id.length>4&&place.id.startsWith('cuu-')?<img className="cl-seek-pic" src={rescuePicture(place.id.slice(4))} alt="" width={160} height={150} loading="lazy" decoding="async" draggable={false}/>:place.id.startsWith('ct-')?<OutfitFit selection={clothingFormula(place.id.slice(3))!.pair[who][1]} catalog={catalog} bag={false}/>:<place.Icon size={22} strokeWidth={2}/>,note:place.note,doll:place.id.startsWith('ct-')};
  const page=CLOTHING_PAGES[r.id as App['id']],app=apps.find(x=>x.id===r.id);return app?{open:()=>onApp(app.id),art:<page.Icon size={22} strokeWidth={2}/>,note:app.note}:null;};
 const chips=(list:typeof CLOTHING_FIND_SUGGEST)=><div className="cl-chips is-wrap" role="group" aria-label="Gợi ý tìm nhanh">{list.map(({label,q:word,Icon})=><button type="button" key={label} onClick={()=>onQuery(word)}><Icon size={17} strokeWidth={2.1} aria-hidden="true"/>{label}</button>)}</div>;
 return <div className="cl-seek">
  <label className="cl-seek-field"><Search size={20} strokeWidth={2.2} aria-hidden="true"/><input autoFocus type="search" enterKeyHint="search" aria-label="Từ khóa trong Mặc gì" placeholder="Sơ mi trắng, đi làm, đồ len" value={query} onChange={e=>onQuery(e.target.value)}/>{query&&<button type="button" aria-label="Xoá từ khóa" onClick={()=>onQuery('')}><X size={18} strokeWidth={2.3}/></button>}</label>
  {!q?<>{chips(CLOTHING_FIND_SUGGEST)}
   {mine.length>0?<><h3>Trong tủ của bạn</h3><div className="cl-seek-rail">{mine.map((piece,index)=><button type="button" key={piece.id} aria-label={piece.name} onClick={()=>onPiece(piece)}><span className="cl-tile" data-tone={TONES[index%6]}><GarmentTile piece={piece}/></span><strong>{piece.name}</strong></button>)}</div></>
    :<><h3>Outfit để bắt đầu</h3><div className="cl-seek-rail is-looks">{looks.slice(0,10).map((look,index)=><button type="button" key={look.id} aria-label={'Xem outfit '+look.title} onClick={()=>onLook(look)}><span className="cl-tile" data-tone={TONES[index%6]}><OutfitFit selection={look.selection} catalog={catalog} bag={false}/></span><strong>{outfitTitle(look.title)}</strong></button>)}</div></>}
  </>:<section aria-label="Kết quả tìm trong Mặc gì"><h3 aria-live="polite">{all.length?all.length+' kết quả':'Chưa thấy “'+q+'”'}</h3>
   {all.length>0&&count('all')!==count(rows[0]?.kind||'all')&&<div className="cl-chips is-wrap" role="group" aria-label="Lọc kết quả">{KINDS.filter(k=>k.id==='all'||count(k.id)>0).map(k=><button type="button" key={k.id} aria-pressed={active===k.id} onClick={()=>setWork({q,kind:k.id,limit:STEP})}>{k.label}</button>)}</div>}
   {shown.length>0?<div className="cl-rows">{shown.map((r,index)=>{const item=line(r,index);return item&&<button type="button" key={r.kind+'-'+r.id} onClick={item.open}><span className={'cl-tile'+(item.doll?' is-doll':'')} data-tone={r.kind==='app'?PLACES.find(x=>x.id===r.id)?.tone||CLOTHING_PAGES[r.id as App['id']].tone:r.kind==='guide'?'lilac':TONES[index%6]}>{item.art}</span><span><strong>{r.title}</strong><small>{item.note}</small></span><ChevronRight size={20} strokeWidth={2.1} aria-hidden="true"/></button>;})}</div>:<><p>Thử từ ngắn hơn, hoặc chọn một gợi ý.</p>{chips(CLOTHING_FIND_SUGGEST.slice(0,4))}</>}
   {rows.length>shown.length&&<button type="button" className="cl-button is-soft" onClick={()=>setWork({q,kind,limit:limit+STEP})}>Xem thêm {Math.min(STEP,rows.length-shown.length)} kết quả<ArrowRight size={18} strokeWidth={2.2}/></button>}
  </section>}
 </div>;
}

/** Bảng Chuyển hướng trang: mười trang trong một khung nhìn, trang đang xem viền đậm. */
const SWITCH:ClothingView[]=['home','occasion','looks','palette','mix','capsule','care','prepare','guides','saved'];
export function ClothingSwitch({view,meta,onOpen}:{view:ClothingView;meta:Partial<Record<ClothingView,string>>;onOpen:(view:ClothingView)=>void}){
 return <nav className="cl-corners is-sheet" aria-label="Các trang của Mặc gì">{SWITCH.map(id=>{const {title,Icon,tone}=CLOTHING_PAGES[id],on=view===id;return <button type="button" key={id} data-tone={tone} aria-current={on?'page':undefined} onClick={()=>onOpen(id)}><Icon size={22} strokeWidth={2} aria-hidden="true"/><strong>{title}</strong><small>{on?'Đang xem':meta[id]}</small></button>;})}</nav>;
}

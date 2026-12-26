'use client';
// Khám phá · Các bảng mở từ Bảng tin: đọc bài, xem video, nghe podcast, kể chuyện, đặt tên cộng đồng, bạn bè, xoá bài.
import {useEffect,useRef,type ReactNode} from 'react';
import {ArrowUpRight,BookOpen,Bookmark,Check,ChevronRight,Copy,Globe,Plus,Send,Trash2,Users} from 'lucide-react';
import {ExplorePanel} from './explore-panel';
import {FindBlocks} from './explore-finds';
import {MediaAsks,NextUp,VideoStage} from './explore-media';
import {FriendCame,useMeetFriend} from './explore-shelf';
import {ShareButton} from './explore-share';
import {entryShare} from '../lib/explore-share';
import {FINDS,FINDS_REVIEWED} from '../content/explore-finds';
import {MEDIA} from '../content/explore-media';
import {tidy} from '../lib/explore-finds';
import {lasting} from '../lib/explore-media';
import {useExploreDesign} from '../lib/explore-design-live';
import {UserAvatar} from './user-avatar';
import {COMMUNITY_TOPICS} from '../lib/explore-feed.mjs';
import {findExploreTopic} from '../lib/explore-topics';
import {EXPLORE_EDITORIAL,type ExploreEditorial,type ExplorePodcast,type ExploreVideo} from '../content/explore-catalog';

type Save={saved:boolean;busy:boolean;onSave:()=>void};
const SaveCircle=({saved,busy,onSave}:Save)=><button type="button" className="ex-save" disabled={busy} aria-pressed={saved} aria-label={saved?'Bỏ lưu nội dung':'Lưu để xem sau'} onClick={onSave}><Bookmark size={21} fill={saved?'currentColor':'none'} aria-hidden="true"/></button>;
const Outside=({href,children}:{href:string;children:ReactNode})=><a className="ex-secondary" href={href} target="_blank" rel="noopener noreferrer">{children}<ArrowUpRight size={16} aria-hidden="true"/></a>;

/** Bài kế tiếp trong cùng chủ đề; hết bài thì vòng lại bài đầu. */
const nextOf=(item:ExploreEditorial)=>{const list=EXPLORE_EDITORIAL.filter(other=>other.topic===item.topic);return list[(list.indexOf(item)+1)%list.length];};
/** Bảng của một bài: lời mở đầu, các khối dùng được ngay (tính thử, lật thẻ, tin nhắn mẫu…), ba điều để nhớ, nguồn, và bài kế tiếp.
    Bản “Túi mù” lấy màu của chủ đề; bản “Năm cánh cửa” giữ màu vàng của ô Đọc và ảnh lớn ở hai bài có ảnh chụp. */
export function ArticlePanel({item,save,notice,onOpen,onClose,onNext,onArticle,onShelf}:{item:ExploreEditorial;save:Save;notice:ReactNode;onOpen:(id:string)=>void;onClose:()=>void;onNext?:(id:string)=>void;/** Mở bài dài hơn trong Thư viện. */onArticle?:(id:string)=>void;/** Sang Kệ của bạn. Chỉ bản “Túi mù” có kệ. */onShelf?:()=>void}){
 const bags=useExploreDesign()==='tui-mu',find=FINDS[item.id],art=find.art||item.image,next=nextOf(item),top=useRef<HTMLParagraphElement>(null),shown=useRef(item.id),came=useMeetFriend(item.id);
 useEffect(()=>{if(shown.current===item.id)return;shown.current=item.id;const body=top.current?.closest<HTMLElement>('.life-editor-scroll-body');if(body){body.scrollTop=0;body.focus({preventScroll:true});}},[item.id]);
 return <ExplorePanel tone={bags?findExploreTopic(item.topic)?.tone:'read'} art={bags||!find.art?art:'/assets/read-book.webp'} title={tidy(item.title)} onClose={onClose} footer={<>{bags&&came&&<FriendCame key={item.id} id={item.id} art={art} onShelf={onShelf}/>}<div className="ex-actions"><button type="button" className="ex-primary" onClick={()=>{onClose();onOpen(item.tool);}}>{item.cta}<ArrowUpRight size={20} aria-hidden="true"/></button><ShareButton spec={()=>entryShare(item.id)}/><SaveCircle {...save}/></div></>}>
  {!bags&&!!find.art&&<img className="ex-detail-image" src={item.image} alt={item.alt}/>}<p className="ex-lead" ref={top}>{tidy(item.intro)}</p>{notice}
  <FindBlocks key={item.id} id={item.id} blocks={find.blocks}/>
  <section className="ef-keep" aria-label="Nhớ nhanh"><h4 className="ef-head">Nhớ nhanh</h4><ul>{item.steps.map(step=><li key={step}><Check size={16} strokeWidth={3} aria-hidden="true"/><span>{tidy(step)}</span></li>)}</ul></section>
  {onArticle&&find.read&&<button type="button" className="ef-deep" onClick={()=>{onClose();onArticle(find.read!);}}><BookOpen size={19} strokeWidth={2.2} aria-hidden="true"/><span>Đọc kỹ hơn trong Thư viện</span><ChevronRight size={18} strokeWidth={2.4} aria-hidden="true"/></button>}
  {find.sources&&<details className="ef-sources"><summary>Nguồn tham khảo<ChevronRight size={17} strokeWidth={2.4} aria-hidden="true"/></summary><ul>{find.sources.map(([name,href])=><li key={href}><a href={href} target="_blank" rel="noopener noreferrer">{name}</a></li>)}</ul><p>Đối chiếu tháng {FINDS_REVIEWED}. Bài viết để tham khảo, không thay cho tư vấn của người có chuyên môn.</p></details>}
  {onNext&&next!==item&&<NextUp id={next.id} label="Món kế tiếp trong túi" onNext={onNext}/>}
 </ExplorePanel>;
}
/** Bảng của một video: khung phát, vì sao nên xem, các đoạn bấm là nhảy tới, và bài trong app làm được ngay sau đó. */
export function VideoPanel({item,save,notice,onOpen,onClose,onNext}:{item:ExploreVideo;save:Save;notice:ReactNode;onOpen:(id:string)=>void;onClose:()=>void;onNext?:(id:string)=>void}){
 return <ExplorePanel tone="watch" art={item.image} title={tidy(item.title)} note={`${item.creator}, ${lasting(item.minutes)}`} onClose={onClose} footer={<div className="ex-actions"><button type="button" className="ex-primary" onClick={()=>{onClose();onOpen(item.tool);}}>{item.cta}<ArrowUpRight size={20} aria-hidden="true"/></button><ShareButton spec={()=>entryShare(item.id)}/><SaveCircle {...save}/></div>}>
  <VideoStage key={item.id} item={item}><p className="ex-lead">{tidy(item.description)}</p>{notice}</VideoStage>
  {onNext&&<NextUp id={MEDIA[item.id].pair} label="Xem xong, làm luôn" onNext={onNext}/>}
  <div className="ex-links"><Outside href={`https://www.youtube.com/watch?v=${item.youtube}`}>Mở trên YouTube</Outside><Outside href={item.source}>Trang của tác giả</Outside></div>
 </ExplorePanel>;
}
/** Tên kênh, kèm người làm khi tên kênh chưa nhắc tới người đó. */
const byline=({name,creator}:ExplorePodcast)=>name.toLocaleLowerCase('vi-VN').includes(creator.toLocaleLowerCase('vi-VN'))?name:name+', '+creator;
/** Bảng của một tập podcast: khung phát, vì sao nên nghe, hai câu để tự hỏi, và bài trong app đi cùng. */
export function PodcastPanel({item,save,notice,onClose,onNext}:{item:ExplorePodcast;save:Save;notice:ReactNode;onClose:()=>void;onNext?:(id:string)=>void}){
 return <ExplorePanel tone="listen" art={item.image} title={tidy(item.episode)} note={`${byline(item)}, ${lasting(item.minutes)}`} onClose={onClose} footer={<div className="ex-actions"><a className="ex-primary" href={`https://open.spotify.com/episode/${item.spotify}`} target="_blank" rel="noopener noreferrer">Nghe trên Spotify<ArrowUpRight size={20} aria-hidden="true"/></a><ShareButton spec={()=>entryShare(item.id)}/><SaveCircle {...save}/></div>}>
  <div className="ex-podcast-player"><iframe title={`${item.name} – ${item.episode}`} src={`https://open.spotify.com/embed/episode/${item.spotify}`} allow="encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"/></div>
  <p className="ex-lead">{tidy(item.description)}</p>{notice}
  <MediaAsks id={item.id}/>
  {onNext&&<NextUp id={MEDIA[item.id].pair} label="Nghe xong, thử luôn" onNext={onNext}/>}
  <div className="ex-links"><Outside href={item.source}>Trang của kênh</Outside></div>
 </ExplorePanel>;
}

const AUDIENCES=[['community','Cộng đồng',Globe],['friends','Bạn bè',Users]] as const;
export function ComposePanel({name,userId,draft,audience,topic,busy,notice,onDraft,onAudience,onTopic,onPublish,onClose}:{name:string;userId:string;draft:string;audience:string;topic:string;busy:boolean;notice:ReactNode;onDraft:(value:string)=>void;onAudience:(value:'community'|'friends')=>void;onTopic:(value:string)=>void;onPublish:()=>void;onClose:()=>void}){
 return <ExplorePanel art="/notes-art/quick-thought-v1.webp" title="Kể một chuyện nhỏ" note={audience==='friends'?'Chỉ bạn và bạn bè đã kết nối được xem.':'Hiển thị trong cộng đồng của ứng dụng.'} onClose={onClose} footer={<button type="button" className="ex-primary" disabled={busy||draft.trim().length<2} onClick={onPublish}>{busy?'Đang đăng…':'Đăng bài'}<Send size={19} aria-hidden="true"/></button>}>
  <div className="ex-draft"><div className="ex-draft-by"><UserAvatar accountId={userId} name={name}/><strong>{name}</strong><small>{draft.length}/1.200</small></div><label className="ex-sr-only" htmlFor="ex-post-draft">Nội dung bài viết</label><textarea id="ex-post-draft" rows={5} maxLength={1200} value={draft} onChange={e=>onDraft(e.target.value)} placeholder="Một bữa cơm tự nấu, một mẹo dọn nhà, hay chỉ là chuyện hôm nay…"/></div>
  <fieldset className="ex-choice"><legend>Ai được xem?</legend><div className="ex-segment">{AUDIENCES.map(([value,label,Icon])=><label key={value}><input type="radio" name="ex-audience" value={value} checked={audience===value} onChange={()=>onAudience(value)}/><span><Icon size={18} aria-hidden="true"/>{label}</span></label>)}</div></fieldset>
  <fieldset className="ex-choice"><legend>Chủ đề</legend><TopicPick name="ex-topic" value={topic} onChange={onTopic}/></fieldset>{notice}
 </ExplorePanel>;
}
/** Chọn chủ đề bằng đúng những nút có hình ở Bảng tin. */
export function TopicPick({name,value,onChange}:{name:string;value:string;onChange:(value:string)=>void}){
 return <div className="ex-topic-pick">{COMMUNITY_TOPICS.map((topic:string)=><label key={topic}><input type="radio" name={name} value={topic} checked={value===topic} onChange={()=>onChange(topic)}/><span><img src={findExploreTopic(topic)?.art} alt="" width={26} height={26} loading="lazy"/>{topic}</span></label>)}</div>;
}

/** Ô đặt tên, có thẻ tên đổi theo chữ đang gõ để thấy trước mọi người sẽ gọi mình thế nào. */
export function NameField({name,onChange}:{name:string;onChange:(value:string)=>void}){
 return <><div className="ex-nametag" aria-hidden="true"><small>Chào, mình là</small><strong>{name.trim()||'…'}</strong></div>
  <label className="ex-field"><span>Tên cộng đồng</span><input maxLength={60} value={name} onChange={e=>onChange(e.target.value)} autoComplete="nickname"/></label>
  <p className="ex-caption">Mọi người thấy tên này khi bạn đăng bài, bình luận hoặc kết nối. Email và số điện thoại của bạn không hiển thị ở đây.</p></>;
}
export function NamePanel({name,busy,notice,onName,onSave,onClose}:{name:string;busy:boolean;notice:ReactNode;onName:(value:string)=>void;onSave:()=>void;onClose:()=>void}){
 return <ExplorePanel title="Tên của bạn trong cộng đồng" onClose={onClose} footer={<button type="button" className="ex-primary" disabled={busy||name.trim().length<2} onClick={onSave}>{busy?'Đang lưu…':'Tham gia cộng đồng'}<ArrowUpRight size={20} aria-hidden="true"/></button>}><NameField name={name} onChange={onName}/>{notice}</ExplorePanel>;
}

/** Mã kết nối hoặc mã mời, có nút chép tròn. */
export function CodeCard({label,code,copyLabel,onCopy}:{label:string;code:string;copyLabel:string;onCopy:()=>void}){
 return <div className="ex-code"><span><small>{label}</small><strong>{code}</strong></span><button type="button" className="ex-go" aria-label={copyLabel} onClick={onCopy}><Copy size={19} aria-hidden="true"/></button></div>;
}
export type ExploreFriend={id:string;account_id:string;display_name:string;friend_code:string;avatar_version?:number;requester_id:string;status:'pending'|'accepted'};
export function FriendsPanel({code,mine,friends,loading,userId,busy,notice,onCode,onCopy,onInvite,onAccept,onRemove,onClose}:{code:string;mine:string;friends:ExploreFriend[];loading:boolean;userId:string;busy:boolean;notice:ReactNode;onCode:(value:string)=>void;onCopy:()=>void;onInvite:()=>void;onAccept:(id:string)=>void;onRemove:(id:string)=>void;onClose:()=>void}){
 return <ExplorePanel art="/assets/mood-friends.webp" title="Vòng tròn bạn bè" note="Hai bạn thấy bài dành cho bạn bè sau khi lời mời được chấp nhận." onClose={onClose}>
  <CodeCard label="Mã của bạn" code={mine} copyLabel="Sao chép mã kết nối" onCopy={onCopy}/>
  <label className="ex-field"><span>Mã của bạn bè</span><input value={code} maxLength={12} autoCapitalize="characters" placeholder="Nhập 12 ký tự" onChange={e=>onCode(e.target.value.toUpperCase())}/></label>
  <button type="button" className="ex-primary" disabled={busy||code.trim().length!==12} onClick={onInvite}>Gửi lời mời<Plus size={20} aria-hidden="true"/></button>{notice}
  <h4 className="ex-panel-head">Kết nối của bạn</h4>
  {loading?<p role="status">Đang tải kết nối…</p>:friends.length?<ul className="ex-people">{friends.map(friend=>{const incoming=friend.status==='pending'&&friend.requester_id!==userId;return <li key={friend.id}><UserAvatar accountId={friend.account_id} name={friend.display_name} version={friend.avatar_version}/><div><strong>{friend.display_name}</strong><small>{friend.status==='accepted'?'Đã kết nối':incoming?'Muốn kết nối với bạn':'Đang chờ phản hồi'}</small></div>{incoming&&<button type="button" className="ex-go" disabled={busy} aria-label={`Chấp nhận ${friend.display_name}`} onClick={()=>onAccept(friend.id)}><Check size={20} aria-hidden="true"/></button>}<button type="button" className="ex-icon" disabled={busy} aria-label={`${friend.status==='accepted'?'Bỏ kết nối':'Hủy lời mời'} ${friend.display_name}`} onClick={()=>onRemove(friend.id)}><Trash2 size={18} aria-hidden="true"/></button></li>;})}</ul>:<p className="ex-caption">Chưa có kết nối. Bắt đầu bằng mã của một người bạn.</p>}
 </ExplorePanel>;
}

export function DeletePostPanel({busy,notice,onDelete,onClose}:{busy:boolean;notice:ReactNode;onDelete:()=>void;onClose:()=>void}){
 return <ExplorePanel art="/fix-art/t-wastebasket.webp" title="Xóa bài viết này?" onClose={onClose} footer={<div className="ex-actions"><button type="button" className="ex-secondary" onClick={onClose}>Giữ lại</button><button type="button" className="ex-danger" disabled={busy} onClick={onDelete}>Xóa bài viết</button></div>}><p className="ex-lead">Bài viết và các bình luận trên bài sẽ được xóa khỏi bảng tin.</p>{notice}</ExplorePanel>;
}

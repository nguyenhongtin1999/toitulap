'use client';
// Khám phá · Những mảnh dùng chung bên trong mỗi ô: đầu trang, ô soạn bài, bài đăng, bình luận và trạng thái trống.
import {useLayoutEffect,useRef,type ReactNode,type RefObject} from 'react';
import {ArrowLeft,Globe,Heart,Layers3,MessageCircle,Plus,Send,Users} from 'lucide-react';
import {UserAvatar} from './user-avatar';
import {ExploreTopicMark} from './explore-topics';
import {postAge} from '../lib/explore-feed.mjs';
import {audienceName,PROFILE_MOODS} from '../lib/profile-space';

/** Cánh cửa mở ra: đầu trang bắt đầu từ đúng chỗ và đúng cỡ của ô vừa bấm rồi nở ra bên trên trang, chữ, nút và phần bên dưới hiện sau. Tắt khi người dùng giảm chuyển động. */
function useDoorOpening(room:RefObject<HTMLElement|null>,from:(()=>DOMRect|null)|undefined,key:string){
 useLayoutEffect(()=>{
  const door=from?.(),el=room.current;
  if(!door||!el||typeof el.animate!=='function'||document.documentElement.dataset.reduceMotion==='true'||window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
  const frame=requestAnimationFrame(()=>{const to=el.getBoundingClientRect();if(!to.width||!to.height)return;
   el.animate([{transform:`translate(${door.left-to.left}px,${door.top-to.top}px) scale(${door.width/to.width},${door.height/to.height})`,zIndex:3},{transform:'none',zIndex:3}],{duration:440,easing:'cubic-bezier(.2,1.08,.34,1)'});
   for(const part of [...Array.from(el.children),...Array.from(el.parentElement?.children||[]).filter(item=>item!==el)])part.animate([{opacity:0},{opacity:0,offset:.3},{opacity:1}],{duration:380,easing:'ease-out'});});
  return()=>cancelAnimationFrame(frame);
 },[room,from,key]);
}
/** Đầu trang của một ô: cùng màu, cùng hình với ô vừa bấm ở Bảng tin. `from` trả về chỗ của ô đó. */
export function ExploreRoom({title,note,art,onBack,actions,from,children}:{title:string;note:string;art:string;onBack:()=>void;actions?:ReactNode;from?:()=>DOMRect|null;children?:ReactNode}){
 const ref=useRef<HTMLElement>(null);useDoorOpening(ref,from,title);
 return <header className="ex-room" ref={ref}>
  <div className="ex-room-bar"><button type="button" className="ex-back" onClick={onBack}><ArrowLeft size={18} strokeWidth={2.4} aria-hidden="true"/>Quay lại</button>{actions}</div>
  <div className="ex-room-name"><div><h2 data-long={title.length>8||undefined}>{title}</h2><p>{note}</p></div><img src={art} alt="" width={136} height={136}/></div>
  {children}
 </header>;
}

export function ExploreComposer({avatar,title,onOpen}:{avatar:ReactNode;title:string;onOpen:()=>void}){
 return <button type="button" className="ex-composer" onClick={onOpen}>{avatar}<span>{title}</span><i className="ex-go" aria-hidden="true"><Plus size={21} strokeWidth={2.3}/></i></button>;
}

export type ExplorePostView={author_id:string;author_name:string;author_avatar_version?:number;audience?:string;group_name?:string;topic:string;body:string;created_at:number;likes:number;comments:number;liked:number;mood?:string};
/** Một bài đăng. `menu` là nút xoá hoặc nút “…”, `save` là nút lưu; `href` mở trang của người viết. */
export function ExplorePost({post,href,menu,save,photos,busy,onLike,onComments}:{post:ExplorePostView;href?:string;menu?:ReactNode;save?:ReactNode;photos?:ReactNode;busy?:boolean;onLike:()=>void;onComments:()=>void}){
 const mood=PROFILE_MOODS.find(m=>m.id===post.mood),Seen=post.audience==='friends'?Users:post.audience==='group'?Layers3:Globe,liked=!!post.liked;
 return <article className="ex-post">
  <header><UserAvatar accountId={post.author_id} name={post.author_name} version={post.author_avatar_version}/><div>{href?<a className="ex-post-name" href={href} target="_blank" rel="noopener noreferrer">{post.author_name}</a>:<strong className="ex-post-name">{post.author_name}</strong>}<small>{postAge(post.created_at)}{post.audience&&<><Seen size={14} aria-hidden="true"/><span>{post.audience==='group'?post.group_name||'Nhóm của bạn':audienceName(post.audience)}</span></>}</small></div>{menu}</header>
  <p className="ex-post-body">{post.body}</p>
  {photos}
  <div className="ex-post-tags"><ExploreTopicMark name={post.topic}/>{mood&&<span className="ex-mark"><span aria-hidden="true">{mood.emoji}</span>{mood.label}</span>}</div>
  <footer><button type="button" disabled={busy} aria-pressed={liked} aria-label={(liked?'Bỏ thích bài của ':'Thích bài của ')+post.author_name+(post.likes?`, ${post.likes} lượt thích`:'')} onClick={onLike}><Heart size={19} fill={liked?'currentColor':'none'} aria-hidden="true"/>{post.likes||'Thích'}</button><button type="button" aria-label={(post.comments?post.comments+' bình luận':'Bình luận')+' trong bài của '+post.author_name} onClick={onComments}><MessageCircle size={19} aria-hidden="true"/>{post.comments||'Bình luận'}</button>{save}</footer>
 </article>;
}

export type ExploreComment={id:string;author_id:string;author_name:string;author_avatar_version?:number;body:string;created_at:number};
/** Bài đang bàn tới và các bình luận, bong bóng của mình nằm bên phải. */
export function ExploreThread({post,comments,loading,owner,empty,menu,photos}:{post:{author_name:string;body:string};comments:ExploreComment[];loading:boolean;owner:string;empty:string;menu:(comment:ExploreComment)=>ReactNode;photos?:ReactNode}){
 return <><div className="ex-quote"><strong>{post.author_name}</strong><p>{post.body}</p>{photos}</div>
  {loading?<p role="status">Đang tải bình luận…</p>:comments.length?<div className="ex-comments">{comments.map(c=><article key={c.id} data-own={c.author_id===owner||undefined}><UserAvatar accountId={c.author_id} name={c.author_name} version={c.author_avatar_version}/><div><strong>{c.author_name}</strong><p>{c.body}</p><small>{postAge(c.created_at)}</small></div>{menu(c)}</article>)}</div>:<p className="ex-caption">{empty}</p>}</>;
}
/** Ô viết bình luận ở chân bảng, nút gửi tròn bên phải. */
export function ExploreReply({value,busy,onChange,onSend}:{value:string;busy:boolean;onChange:(value:string)=>void;onSend:()=>void}){
 return <div className="ex-reply"><textarea aria-label="Bình luận của bạn" rows={1} maxLength={400} value={value} onChange={e=>onChange(e.target.value)} placeholder="Một lời tử tế, một mẹo hữu ích…"/><button type="button" className="ex-go" aria-label={busy?'Đang gửi bình luận':'Gửi bình luận'} disabled={busy||!value.trim()} onClick={onSend}><Send size={19} aria-hidden="true"/></button></div>;
}

export function ExploreEmpty({title,text,children}:{title:string;text:string;children?:ReactNode}){
 return <div className="ex-empty"><h4>{title}</h4><p>{text}</p>{children}</div>;
}

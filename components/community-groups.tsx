'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {Check,ChevronLeft,Copy,Heart,Layers3,MessageCircle,Plus,RefreshCw,Send,Users} from 'lucide-react';
import {useAccount} from './account-provider';
import {UserAvatar} from './user-avatar';
import {LifeDialog} from './life-dialog';
import {SafetyMenuButton,SafetySheet,useTermsGate,type SafetyTarget} from './community-safety-ui';
import {useExploreDrafts} from './explore-drafts';
import {useCommunityActivity} from './community-activity';
import {communityRequest} from '../lib/community-request.mjs';
import {communityActivityChanged} from '../lib/community-activity.mjs';
import {COMMUNITY_TOPICS,postAge} from '../lib/explore-feed.mjs';

type GroupPost={id:string;author_id:string;author_name:string;author_avatar_version?:number;body:string;topic:string;created_at:number;likes:number;comments:number;liked:number};
type Comment={id:string;author_id:string;author_name:string;author_avatar_version?:number;body:string;created_at:number};
export function CommunityGroups({initialGroupId,onClose,onChange}:{initialGroupId?:string;onClose:()=>void;onChange?:()=>void}) {
  const account=useAccount(),owner=account.session.account?.id||'',drafts=useExploreDrafts();
  const [safety,setSafety]=useState<SafetyTarget|null>(null),terms=useTermsGate(owner);
  const activity=useCommunityActivity(account.isMember);
  const [selected,setSelected]=useState<string|null>(initialGroupId||null),[mode,setMode]=useState<'list'|'create'|'join'>('list');
  const [name,setName]=useState(''),[description,setDescription]=useState(''),[code,setCode]=useState(''),[profileName,setProfileName]=useState(account.session.account?.name||'');
  const [posts,setPosts]=useState<GroupPost[]>([]),[loading,setLoading]=useState(false),[next,setNext]=useState<string|null>(null),[revision,setRevision]=useState(0),[topic,setTopic]=useState('Chuyện tự lập');
  const [error,setError]=useState(''),[message,setMessage]=useState(''),[commentPost,setCommentPost]=useState<GroupPost|null>(null),[comments,setComments]=useState<Comment[]>([]),[commentsLoading,setCommentsLoading]=useState(false);
  const requestNo=useRef(0);
  const group=activity.data?.groups.find(g=>g.id===selected),draftKey='group-draft:'+selected,draft=drafts.comments[draftKey]||'';
  const api=useCallback((path:string,options:RequestInit={})=>communityRequest(path,owner,options),[owner]);
  const mutate=(path:string,body:unknown,method='POST')=>api(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const changed=()=>{activity.refresh();communityActivityChanged();onChange?.();};
  async function action(work:()=>Promise<void>) {
    const token=drafts.lock();if(!token)return;
    setError('');setMessage('');
    try{await work();}catch(e){if(!terms.needTerms(e))setError(e instanceof Error?e.message:'Chưa thực hiện được. Hãy thử lại.');}finally{drafts.release(token);}
  }
  useEffect(()=>{
    if(!selected||!account.isMember)return;
    const controller=new AbortController(),number=++requestNo.current;
    setLoading(true);setPosts([]);setNext(null);setError('');
    void api('/feed?scope=group&group='+encodeURIComponent(selected),{signal:controller.signal}).then(data=>{
      if(controller.signal.aborted||number!==requestNo.current)return;
      setPosts(data.posts);setNext(data.next);
      void api('/activity/seen',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel:'group:'+selected,at:data.checkedAt}),signal:controller.signal}).then(()=>communityActivityChanged()).catch(()=>{});
    }).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[selected,revision,api,account.isMember]);
  useEffect(()=>{
    if(!commentPost)return;
    const controller=new AbortController();setComments([]);setCommentsLoading(true);
    void api('/posts/'+commentPost.id+'/comments',{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)setComments(data.comments);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);}).finally(()=>{if(!controller.signal.aborted)setCommentsLoading(false);});
    return()=>controller.abort();
  },[commentPost?.id,api,revision]);
  async function more() {
    if(!selected||!next||loading)return;
    const number=requestNo.current;setLoading(true);
    try{const data=await api('/feed?scope=group&group='+encodeURIComponent(selected)+'&before='+encodeURIComponent(next));if(number===requestNo.current){setPosts(current=>[...current,...data.posts.filter((p:GroupPost)=>!current.some(old=>old.id===p.id))]);setNext(data.next);}}catch(e){if(number===requestNo.current)setError((e as Error).message);}finally{if(number===requestNo.current)setLoading(false);}
  }
  const open=(id:string)=>{setSelected(id);setCommentPost(null);setMode('list');setError('');setMessage('');};
  const back=()=>{if(commentPost)setCommentPost(null);else{setSelected(null);setMode('list');}setError('');setMessage('');};
  const notice=<>{(error||activity.error)&&<div className="ex-notice ex-error" role="alert"><p>{error||activity.error}</p><button onClick={()=>{activity.refresh();setRevision(n=>n+1);}}>Thử lại</button></div>}{message&&<p className="ex-notice" role="status">{message}</p>}</>;
  return <><LifeDialog title={commentPost?'Trò chuyện trong nhóm':group?.name||'Nhóm của bạn'} onClose={onClose} initialFocus="panel"><div className="ex-dialog community-group-hub">
    {!account.isMember?<div className="cg-empty"><Layers3 size={34}/><h4>Một nhóm nhỏ, cùng tự lập.</h4><p>Đăng nhập để tham gia nhóm, xem bài mới và các thành viên đang hoạt động.</p><button className="ex-primary ex-full" onClick={()=>{onClose();void account.navigate('login');}}>Đăng nhập</button></div>:
    !activity.data?<><p role="status">{activity.error?'Chưa tải được nhóm của bạn.':'Đang mở các nhóm…'}</p>{notice}</>:
    !activity.data.profile?<><p>Chọn tên để bạn bè và các thành viên trong nhóm nhận ra bạn.</p><label>Tên cộng đồng<input value={profileName} maxLength={60} autoComplete="nickname" onChange={e=>setProfileName(e.target.value)}/></label><button className="ex-primary ex-full" disabled={drafts.busy||profileName.trim().length<2} onClick={()=>void terms.withTerms(()=>void action(async()=>{await mutate('/profile',{name:profileName.trim()});changed();}))}>Tạo tên cộng đồng</button>{notice}</>:
    commentPost?<><button className="cg-back" onClick={back}><ChevronLeft size={17}/>Về bài trong nhóm</button><div className="ex-comment-context"><strong>{commentPost.author_name}</strong><p>{commentPost.body}</p></div>{commentsLoading?<p role="status">Đang tải bình luận…</p>:comments.length?<div className="ex-comments">{comments.map(c=><article key={c.id}><UserAvatar accountId={c.author_id} name={c.author_name} version={c.author_avatar_version}/><div><strong>{c.author_name}</strong><p>{c.body}</p><small>{postAge(c.created_at)}</small></div>{c.author_id!==owner&&<SafetyMenuButton label={`Báo cáo hoặc chặn · bình luận của ${c.author_name}`} onOpen={()=>setSafety({kind:'comment',id:c.id,authorId:c.author_id,authorName:c.author_name})}/>}</article>)}</div>:<p className="ex-caption">Chưa có bình luận. Bạn có thể gửi lời đầu tiên.</p>}<label>Bình luận của bạn<textarea rows={3} maxLength={400} value={drafts.comments[commentPost.id]||''} onChange={e=>drafts.editComment(commentPost.id,e.target.value)}/></label><button className="ex-primary ex-full" disabled={drafts.busy||!(drafts.comments[commentPost.id]||'').trim()} onClick={()=>void terms.withTerms(()=>void action(async()=>{const body=drafts.comments[commentPost.id]||'';await mutate('/posts/'+commentPost.id+'/comments',{body});drafts.clearCommentIf(commentPost.id,body);setRevision(n=>n+1);setMessage('Đã gửi bình luận.');}))}><Send size={16}/>Gửi bình luận</button>{notice}</>:
    selected?<><button className="cg-back" onClick={back}><ChevronLeft size={17}/>Tất cả nhóm</button>{group&&<section className="cg-group-cover"><Layers3 size={26}/><h4>{group.name}</h4>{group.description&&<p>{group.description}</p>}<span><Users size={15}/>{group.members} thành viên · {activity.fresh?group.active+' đang hoạt động':'Chưa cập nhật hoạt động'}</span><div className="cg-invite"><span>Mã mời <b>{group.join_code}</b></span><button aria-label="Sao chép mã mời nhóm" onClick={()=>void navigator.clipboard.writeText(group.join_code).then(()=>setMessage('Đã sao chép mã mời nhóm.')).catch(()=>setError('Bạn có thể chọn và sao chép mã nhóm.'))}><Copy size={18}/></button></div></section>}
      <section className="cg-compose"><label>Chuyện muốn chia sẻ<textarea rows={3} maxLength={1200} value={draft} onChange={e=>drafts.editComment(draftKey,e.target.value)} placeholder="Một mẹo hay, một câu hỏi hoặc chuyện của nhóm…"/></label><div><select aria-label="Chủ đề bài trong nhóm" value={topic} onChange={e=>setTopic(e.target.value)}>{COMMUNITY_TOPICS.map((t:string)=><option key={t}>{t}</option>)}</select><button className="ex-primary" disabled={drafts.busy||draft.trim().length<2||!group} onClick={()=>void terms.withTerms(()=>void action(async()=>{const body=draft;await mutate('/posts',{audience:'group',groupId:selected,topic,body});drafts.clearCommentIf(draftKey,body);setRevision(n=>n+1);changed();setMessage('Đã đăng trong nhóm.');}))}><Send size={16}/>Đăng bài</button></div><small>Chỉ thành viên trong nhóm được xem.</small></section>
      {notice}<div className="cg-feed">{posts.map(post=><article className="ex-post" key={post.id}><header><UserAvatar accountId={post.author_id} name={post.author_name} version={post.author_avatar_version}/><div><strong>{post.author_name}</strong><small>{postAge(post.created_at)} · {post.topic}</small></div>{post.author_id!==owner&&<SafetyMenuButton label={`Báo cáo hoặc chặn · bài của ${post.author_name}`} onOpen={()=>setSafety({kind:'post',id:post.id,authorId:post.author_id,authorName:post.author_name})}/>}</header><p className="ex-post-body">{post.body}</p><footer><button disabled={drafts.busy} aria-pressed={!!post.liked} aria-label={(post.liked?'Bỏ thích ':'Thích ')+post.author_name} onClick={()=>void action(async()=>{await mutate('/posts/'+post.id+'/reaction',{liked:!post.liked},'PUT');setPosts(current=>current.map(p=>p.id===post.id?{...p,liked:post.liked?0:1,likes:p.likes+(post.liked?-1:1)}:p));})}><Heart size={17} fill={post.liked?'currentColor':'none'}/>{post.likes}</button><button onClick={()=>{setCommentPost(post);setError('');}}><MessageCircle size={17}/>{post.comments} bình luận</button></footer></article>)}</div>
      {loading&&<p role="status">Đang tải bài trong nhóm…</p>}{!loading&&!posts.length&&!error&&<div className="cg-empty"><MessageCircle size={29}/><h4>Nhóm chưa có bài đăng</h4><p>Chia sẻ điều đầu tiên với các thành viên.</p></div>}{next&&<button className="ex-secondary ex-full" disabled={loading} onClick={()=>void more()}>Xem thêm bài</button>}<button className="cg-back" disabled={loading} onClick={()=>setRevision(n=>n+1)}><RefreshCw size={16}/>Cập nhật bảng tin</button>
    </>:
    mode==='create'?<><button className="cg-back" onClick={back}><ChevronLeft size={17}/>Nhóm của bạn</button><label>Tên nhóm<input maxLength={60} value={name} onChange={e=>setName(e.target.value)} placeholder="Ví dụ: Góc bếp của tụi mình"/></label><label>Mô tả ngắn<textarea rows={3} maxLength={180} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Nhóm cùng chia sẻ điều gì?"/></label><p className="ex-caption">Mời thành viên bằng mã nhóm. Bài đăng được giữ trong nhóm.</p><button className="ex-primary ex-full" disabled={drafts.busy||name.trim().length<2} onClick={()=>void action(async()=>{const data=await mutate('/groups',{name,description});setName('');setDescription('');changed();open(data.id);})}><Plus size={17}/>Tạo nhóm</button>{notice}</>:
    mode==='join'?<><button className="cg-back" onClick={back}><ChevronLeft size={17}/>Nhóm của bạn</button><label>Mã nhóm<input maxLength={12} autoCapitalize="characters" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Nhập mã 12 ký tự"/></label><p className="ex-caption">Nhận mã từ một thành viên trong nhóm bạn muốn tham gia.</p><button className="ex-primary ex-full" disabled={drafts.busy||code.trim().length!==12} onClick={()=>void action(async()=>{const data=await mutate('/groups/join',{code});setCode('');changed();open(data.id);})}><Check size={17}/>Tham gia nhóm</button>{notice}</>:
    <><div className="cg-entry-actions"><button className="ex-primary" onClick={()=>setMode('create')}><Plus size={17}/>Tạo nhóm</button><button className="ex-secondary" onClick={()=>setMode('join')}>Vào bằng mã</button></div>{notice}<div className="cg-group-list">{activity.data.groups.map(g=><button key={g.id} onClick={()=>open(g.id)}><span className="cg-group-glyph"><Layers3 size={23}/></span><span><strong>{g.name}</strong><small>{g.members} thành viên · {activity.fresh?g.active+' đang hoạt động':'Chưa cập nhật hoạt động'}</small></span>{g.new_posts>0&&<b>{g.new_posts} bài mới</b>}</button>)}</div>{!activity.data.groups.length&&<div className="cg-empty"><Layers3 size={34}/><h4>Chưa tham gia nhóm nào</h4><p>Tạo nhóm cho bạn bè, bạn cùng phòng hoặc tham gia bằng mã mời.</p></div>}</>}
  </div></LifeDialog>{safety&&<SafetySheet target={safety} owner={owner} onClose={()=>setSafety(null)} onBlocked={id=>{setPosts(c=>c.filter(p=>p.author_id!==id));setComments(c=>c.filter(x=>x.author_id!==id));if(commentPost?.author_id===id)setCommentPost(null);}}/>}{terms.gate}</>;
}

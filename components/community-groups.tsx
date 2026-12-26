'use client';
import {useCallback,useEffect,useRef,useState,type ReactNode} from 'react';
import {ArrowLeft,ArrowUpRight,Check,KeyRound,Plus,RefreshCw,Send,Users} from 'lucide-react';
import {useAccount} from './account-provider';
import {avatarHue} from './user-avatar';
import {ExplorePanel} from './explore-panel';
import {CodeCard,NameField,TopicPick} from './explore-panels';
import {ExploreEmpty,ExplorePost,ExploreReply,ExploreThread} from './explore-rooms';
import {SafetyMenuButton,SafetySheet,useTermsGate,type SafetyTarget} from './community-safety-ui';
import {useExploreDrafts} from './explore-drafts';
import {useCommunityActivity} from './community-activity';
import {communityRequest} from '../lib/community-request.mjs';
import {communityActivityChanged} from '../lib/community-activity.mjs';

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
  const reply=commentPost?drafts.comments[commentPost.id]||'':'',backTo=(label:string)=><button type="button" className="cg-back" onClick={back}><ArrowLeft size={17} strokeWidth={2.4} aria-hidden="true"/>{label}</button>;
  const copyCode=()=>group&&void navigator.clipboard.writeText(group.join_code).then(()=>setMessage('Đã sao chép mã mời nhóm.')).catch(()=>setError('Bạn có thể chọn và sao chép mã nhóm.'));
  // Mỗi bước của bảng có tên riêng, nội dung riêng và một nút chính ở chân bảng.
  const step:{title:string;note?:string;body:ReactNode;footer?:ReactNode}=
    !account.isMember?{title:'Nhóm của bạn',body:<ExploreEmpty title="Một nhóm nhỏ, cùng tự lập" text="Đăng nhập để tham gia nhóm, xem bài mới và các thành viên đang hoạt động."/>,footer:<button type="button" className="ex-primary" onClick={()=>{onClose();void account.navigate('login');}}>Đăng nhập<ArrowUpRight size={20} aria-hidden="true"/></button>}:
    !activity.data?{title:'Nhóm của bạn',body:<><p role="status">{activity.error?'Chưa tải được nhóm của bạn.':'Đang mở các nhóm…'}</p>{notice}</>}:
    !activity.data.profile?{title:'Tên của bạn trong nhóm',body:<><NameField name={profileName} onChange={setProfileName}/>{notice}</>,footer:<button type="button" className="ex-primary" disabled={drafts.busy||profileName.trim().length<2} onClick={()=>void terms.withTerms(()=>void action(async()=>{await mutate('/profile',{name:profileName.trim()});changed();}))}>Tạo tên cộng đồng<ArrowUpRight size={20} aria-hidden="true"/></button>}:
    commentPost?{title:'Trò chuyện trong nhóm',body:<>{backTo('Về bài trong nhóm')}<ExploreThread post={commentPost} comments={comments} loading={commentsLoading} owner={owner} empty="Chưa có bình luận. Bạn có thể gửi lời đầu tiên." menu={c=>c.author_id!==owner&&<SafetyMenuButton label={`Báo cáo hoặc chặn · bình luận của ${c.author_name}`} onOpen={()=>setSafety({kind:'comment',id:c.id,authorId:c.author_id,authorName:c.author_name})}/>}/>{notice}</>,
      footer:<ExploreReply value={reply} busy={drafts.busy} onChange={value=>drafts.editComment(commentPost.id,value)} onSend={()=>void terms.withTerms(()=>void action(async()=>{const body=drafts.comments[commentPost.id]||'';await mutate('/posts/'+commentPost.id+'/comments',{body});drafts.clearCommentIf(commentPost.id,body);setRevision(n=>n+1);setMessage('Đã gửi bình luận.');}))}/>}:
    selected?{title:group?.name||'Nhóm của bạn',note:group?.description,body:<>{backTo('Tất cả nhóm')}
      {group&&<><p className="cg-count"><Users size={17} aria-hidden="true"/>{group.members} thành viên{activity.fresh&&<b>{group.active} đang hoạt động</b>}</p><CodeCard label="Mã mời" code={group.join_code} copyLabel="Sao chép mã mời nhóm" onCopy={copyCode}/></>}
      <div className="ex-draft"><label className="ex-sr-only" htmlFor="cg-draft">Chuyện muốn chia sẻ</label><textarea id="cg-draft" rows={3} maxLength={1200} value={draft} onChange={e=>drafts.editComment(draftKey,e.target.value)} placeholder="Một mẹo hay, một câu hỏi hoặc chuyện của nhóm…"/><fieldset className="ex-choice"><legend className="ex-sr-only">Chủ đề bài trong nhóm</legend><TopicPick name="cg-topic" value={topic} onChange={setTopic}/></fieldset>
        <button type="button" className="ex-primary" disabled={drafts.busy||draft.trim().length<2||!group} onClick={()=>void terms.withTerms(()=>void action(async()=>{const body=draft;await mutate('/posts',{audience:'group',groupId:selected,topic,body});drafts.clearCommentIf(draftKey,body);setRevision(n=>n+1);changed();setMessage('Đã đăng trong nhóm.');}))}>Đăng bài<Send size={19} aria-hidden="true"/></button></div>
      <p className="ex-caption">Chỉ thành viên trong nhóm được xem.</p>{notice}
      <div className="ex-section-head"><h3>Bài trong nhóm</h3><button type="button" className="ex-icon" disabled={loading} aria-label="Cập nhật bài trong nhóm" onClick={()=>setRevision(n=>n+1)}><RefreshCw size={18} className={loading?'ex-loading':''} aria-hidden="true"/></button></div>
      <div className="cg-feed">{posts.map(post=><ExplorePost key={post.id} post={{...post,audience:undefined}} busy={drafts.busy} onComments={()=>{setCommentPost(post);setError('');}} onLike={()=>void action(async()=>{await mutate('/posts/'+post.id+'/reaction',{liked:!post.liked},'PUT');setPosts(current=>current.map(p=>p.id===post.id?{...p,liked:post.liked?0:1,likes:p.likes+(post.liked?-1:1)}:p));})}
        menu={post.author_id!==owner&&<SafetyMenuButton label={`Báo cáo hoặc chặn · bài của ${post.author_name}`} onOpen={()=>setSafety({kind:'post',id:post.id,authorId:post.author_id,authorName:post.author_name})}/>}/>)}</div>
      {loading&&<p role="status">Đang tải bài trong nhóm…</p>}{!loading&&!posts.length&&!error&&<ExploreEmpty title="Nhóm chưa có bài đăng" text="Chia sẻ điều đầu tiên với các thành viên."/>}{next&&<button type="button" className="ex-secondary ex-full" disabled={loading} onClick={()=>void more()}>Xem thêm bài</button>}</>}:
    mode==='create'?{title:'Tạo nhóm mới',note:'Mời thành viên bằng mã nhóm. Bài đăng được giữ trong nhóm.',body:<>{backTo('Nhóm của bạn')}<label className="ex-field"><span>Tên nhóm</span><input maxLength={60} value={name} onChange={e=>setName(e.target.value)} placeholder="Ví dụ: Góc bếp của tụi mình"/></label><label className="ex-field"><span>Mô tả ngắn</span><textarea rows={3} maxLength={180} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Nhóm cùng chia sẻ điều gì?"/></label>{notice}</>,
      footer:<button type="button" className="ex-primary" disabled={drafts.busy||name.trim().length<2} onClick={()=>void action(async()=>{const data=await mutate('/groups',{name,description});setName('');setDescription('');changed();open(data.id);})}>Tạo nhóm<Plus size={20} aria-hidden="true"/></button>}:
    mode==='join'?{title:'Vào nhóm bằng mã',note:'Nhận mã từ một thành viên trong nhóm bạn muốn tham gia.',body:<>{backTo('Nhóm của bạn')}<label className="ex-field"><span>Mã nhóm</span><input maxLength={12} autoCapitalize="characters" value={code} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="Nhập mã 12 ký tự"/></label>{notice}</>,
      footer:<button type="button" className="ex-primary" disabled={drafts.busy||code.trim().length!==12} onClick={()=>void action(async()=>{const data=await mutate('/groups/join',{code});setCode('');changed();open(data.id);})}>Tham gia nhóm<Check size={20} aria-hidden="true"/></button>}:
    {title:'Nhóm của bạn',note:'Góc riêng cho bạn bè hoặc bạn cùng phòng.',body:<><div className="cg-entry-actions"><button type="button" onClick={()=>setMode('create')}><i className="ex-go" aria-hidden="true"><Plus size={20}/></i>Tạo nhóm</button><button type="button" onClick={()=>setMode('join')}><i className="ex-go" aria-hidden="true"><KeyRound size={19}/></i>Vào bằng mã</button></div>{notice}<div className="cg-group-list">{activity.data.groups.map(g=><button type="button" key={g.id} onClick={()=>open(g.id)}><span className="cg-group-glyph" data-hue={avatarHue(g.id)} aria-hidden="true">{g.name.trim().charAt(0).toLocaleUpperCase('vi-VN')}</span><span><strong>{g.name}</strong><small>{g.members} thành viên{activity.fresh&&`, ${g.active} đang hoạt động`}</small></span>{g.new_posts>0&&<b aria-label={g.new_posts+' bài mới'}>{g.new_posts} mới</b>}</button>)}</div>{!activity.data.groups.length&&<ExploreEmpty title="Chưa tham gia nhóm nào" text="Tạo nhóm cho bạn bè, bạn cùng phòng hoặc tham gia bằng mã mời."/>}</>};
  return <><ExplorePanel className="community-group-hub" art="/roommate-art/shared-corner-v1.webp" title={step.title} note={step.note} onClose={onClose} footer={step.footer}>{step.body}</ExplorePanel>{safety&&<SafetySheet target={safety} owner={owner} onClose={()=>setSafety(null)} onBlocked={id=>{setPosts(c=>c.filter(p=>p.author_id!==id));setComments(c=>c.filter(x=>x.author_id!==id));if(commentPost?.author_id===id)setCommentPost(null);}}/>}{terms.gate}</>;
}

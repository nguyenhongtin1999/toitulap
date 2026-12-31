'use client';
import {useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type MouseEvent,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {ArrowUpRight,Bookmark,Layers3,RefreshCw,Trash2,Users} from 'lucide-react';
import {useAccount} from './account-provider';
import {UserAvatar} from './user-avatar';
import {useMusic} from './music-provider';
import {ExplorePanel} from './explore-panel';
import {ArticlePanel,ComposePanel,DeletePostPanel,FriendsPanel,NamePanel,PodcastPanel,VideoPanel,type ExploreFriend} from './explore-panels';
import {ExploreComposer,ExploreEmpty,ExplorePost,ExploreReply,ExploreRoom,ExploreThread} from './explore-rooms';
import {EXPLORE_EDITORIAL,EXPLORE_PODCASTS,EXPLORE_VIDEOS} from '../content/explore-catalog';
import {ExploreEditorialCard,ExploreVideoCard,ExplorePodcastCard} from './explore-content-card';
import {ExploreEditorialRow} from './explore-topics';
import {ExploreDoors,ExploreTopicChips,type ExploreDoor} from './explore-doors';
import {ExploreWidget,SavedWidget,TopicWidget,widgetSpot,type WidgetSaves} from './explore-widget';
import {makeFlight,reach} from '../lib/explore-flight';
import {BagHome,BagRoom,BagShelf,BagTopics,loadBag,type BagOnShelf} from './explore-bags';
import {BagReads,BagTopic,FindCard,type StepGuide} from './explore-topic';
import {BagMedia,MediaCard} from './explore-media';
import {ShelfBoard,ShelfHead,ShelfStrip} from './explore-shelf';
import {BAG_ITEMS,BAG_LOOKS,bagDay,bagPick,bagsOf,bagsOn,nextBagLook,type BagItem,type BagLook} from '../lib/explore-bags';
import {isWide} from '../lib/explore-media';
import {topicOf,topicRoom,type HomeRoom,type WidgetRoom} from '../lib/explore-widget';
import {useExploreDesign} from '../lib/explore-design-live';
import {exploreTopicContent,findExploreTopic,hasPosts,topicChips} from '../lib/explore-topics';
import {TET,tetCount,tetSeason,tetTag} from '../lib/explore-season';
import {tagText,type TagParts} from '../lib/explore-tag';
import {dayKey} from '../lib/habits';
import {findExploreContent} from '../lib/explore-content';
import {communityRequest} from '../lib/community-request.mjs';
import {useExploreDrafts} from './explore-drafts';
import {SafetyMenuButton,SafetySheet,useTermsGate,type SafetyTarget} from './community-safety-ui';
import {CommunityGroups} from './community-groups';
import {MomentDetail} from './profile-space-dialogs';
import {parseProfilePosts} from '../lib/profile-community';
import {postPhotos,mediaURL} from '../lib/profile-space';
import {communityActivityChanged} from '../lib/community-activity.mjs';
import {COMMUNITY_OPEN,LOCKED_LABEL,PLAY_LABEL,lockedText} from '../lib/launch-locks';

type FeedFilter='all'|'read'|'community'|'friends'|'videos'|'play'|'podcasts'|'saved'|'shelf';
type Post={id:string;author_id:string;author_name:string;author_avatar_version?:number;audience:string;topic:string;body:string;created_at:number;likes:number;comments:number;liked:number;saved:number;group_name?:string;photos_json?:string;kind?:string;mood?:string;occurred_on?:string;pinned?:number};
export type ExploreLaunch={nonce:number;filter?:'all'|'read'|'videos'|'podcasts'|'community'|'friends'|'saved';/** Mở đúng một chủ đề. */topic?:string;connect?:boolean;compose?:boolean;postId?:string;entryId?:string;/** Một bài trong Thư viện. */articleId?:string;/** Mở ô tìm với chữ này. */search?:string;groups?:boolean;groupId?:string};
type Profile={account_id:string;display_name:string;friend_code:string;avatar_id?:string|null;avatar_updated_at?:number;updated_at?:number};
type Comment={id:string;author_id:string;author_name:string;author_avatar_version?:number;body:string;created_at:number};
/** Mỗi ô ở Bảng tin mở ra một trang cùng tên, cùng màu, cùng nhân vật với ô đó. */
const ROOMS:Record<Exclude<FeedFilter,'all'>,{tone:string;title:string;note:string;art:string}>={
 read:{tone:'read',title:'Đọc',note:'Bài viết ngắn, đọc vài phút là xong',art:'/assets/read-book.webp'},
 videos:{tone:'watch',title:'Xem',note:'Mẹo hay, xem trong vài phút',art:'/assets/watch-tv.webp'},
 podcasts:{tone:'listen',title:'Nghe',note:'Chậm lại một nhịp để lắng nghe',art:'/assets/mood-cloud.webp'},
 play:{tone:'play',title:'Chơi',note:'Nghỉ tay một chút cho nhẹ đầu',art:'/assets/play-kite.webp'},
 community:{tone:'story',title:'Kể và đọc',note:'Chuyện đời thường trong Góc cộng đồng',art:'/assets/mood-friends.webp'},
 friends:{tone:'story',title:'Bạn bè',note:'Chia sẻ từ những người bạn đã kết nối',art:'/assets/mood-friends.webp'},
 saved:{tone:'saved',title:'Đã lưu',note:'Những gì bạn giữ lại để xem sau',art:'/assets/saved-ribbon.webp'},
 shelf:{tone:'shelf',title:'Kệ của bạn',note:'Nhân vật của những bài bạn đã đọc',art:'/explore-finds/heo.webp'},
};
/** Bản “Túi mù”: dòng mô tả dưới tên túi. Số món đã nằm ở nhãn mép trái nên dòng này nói túi giúp được gì. Túi không có ở đây thì dùng `note` của ROOMS. */
const BAG_NOTES:Partial<Record<FeedFilter,string>>={read:'Đọc vài phút, dùng liền',videos:'Xem rồi làm theo cho dễ',podcasts:'Nghe lúc làm việc nhà',play:'Nghỉ tay cho nhẹ đầu',community:'Kể và nghe chuyện ở riêng'};
/** Phần đang khoá (lib/launch-locks.ts) đưa về đầu Bảng tin, kể cả khi mở từ lối tắt hay câu trả lời cũ. */
const openFilter=(value:FeedFilter):FeedFilter=>!COMMUNITY_OPEN&&(value==='community'||value==='friends')?'all':value;
/** Bảng tin cần hỏi máy chủ cho một ô. Ô đang khoá thì không hỏi gì thêm. */
const scopeOf=(value:FeedFilter)=>{const open=openFilter(value);return open==='community'||open==='friends'||open==='saved'?open:'all';};

/** Bốn ô mở ra tại chỗ ở trang 2 của Màn hình chính, và phần cùng tên trong Khám phá. */
const WIDGETS={read:'read',videos:'watch',podcasts:'listen',play:'play'} as const,WIDGET_FILTERS={read:'read',watch:'videos',listen:'podcasts'} as const,WIDGET_DOORS:Record<string,true>={read:true,watch:true,listen:true,play:true};
/** Chỗ đang xem trên Bảng tin ở trang 2 của Màn hình chính, giữ trong phiên này. */
const homeSpot={top:0};
/** Trang Khám phá, dùng ở hai chỗ: ứng dụng Khám phá (kèm Cẩm nang, Thư viện) và trang 2 của Màn hình chính (chỉ phần này, luôn là bản “Năm cánh cửa”). Có hai bản thiết kế dùng chung mọi phần xử lý ở đây (lib/explore-design.ts): “Túi mù” và “Năm cánh cửa”. */
export type RoomBack={/** Về chỗ đã mở túi này. */back:()=>void;/** Tên nút, đọc bằng giọng nói. */label:string};
export function HomeExplore({active,covered,ready,onOpen,onArticle,guides,onGuide,pick,onShow,onRoom,onAll,onWidget,children,embedded=false,launch}:{active:boolean;/** Ô tìm đang nằm trên trang này: màu của túi đang mở nhường cho màu của ô tìm. */covered?:boolean;ready:boolean;onOpen:(id:string)=>void;/** Mở một bài trong Thư viện. Trang xem thử không có Thư viện nên không truyền. */onArticle?:(id:string)=>void;/** Các bài Cẩm nang đang phát hành, và cách mở một bài. */guides?:readonly StepGuide[];onGuide?:(id:string)=>void;/** Món vừa chọn ở ô tìm: bảng của món đó mở ngay trên trang tìm. */pick?:{id:string;nonce:number}|null;/** Đưa Bảng tin lên trước khi đang ở ô tìm. */onShow?:()=>void;/** Đang ở trong một túi thì gửi cách quay lại để thanh tiêu đề đặt nút; ra khỏi túi thì gửi null. */onRoom?:(room:RoomBack|null)=>void;/** Có thì ô Đọc, Xem, Nghe, Chơi, các nút chủ đề và nút Đã lưu mở ra tại chỗ như một tiện ích thay vì sang trang riêng; nút “Xem tất cả”, “Mở trong Khám phá” gọi hàm này. Chỉ trang 2 của Màn hình chính truyền. */onAll?:(filter:'all'|'read'|'videos'|'podcasts'|'saved',topic?:string)=>void;/** Thẻ đang mở thì gửi cách đóng, để nút quay lại và phím Esc đóng thẻ trước; đóng rồi thì gửi null. */onWidget?:(close:(()=>void)|null)=>void;/** Phần đặt thêm ở cuối Bảng tin: trang 2 của Màn hình chính để Công cụ đời sống ở đây. */children?:ReactNode;embedded?:boolean;launch?:ExploreLaunch|null}) {
 const account=useAccount(),music=useMusic(),drafts=useExploreDrafts(),userId=account.session.account?.id||'';
 const [photoPost,setPhotoPost]=useState<Post|null>(null);
 // Chỉ bản “Túi mù” mở được túi Góc cộng đồng khi còn khoá (bên trong trống như túi Chơi); bản “Năm cánh cửa” thì về đầu Bảng tin.
 const bags=useExploreDesign()==='tui-mu',[picked,setFilter]=useState<FeedFilter>('all'),filter=bags?picked:openFilter(picked==='shelf'?'all':picked);
 const [posts,setPosts]=useState<Post[]>([]),[profile,setProfile]=useState<Profile|null>(null),[saved,setSaved]=useState<string[]>([]),[next,setNext]=useState<string|null>(null);
 const [loading,setLoading]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[revision,setRevision]=useState(0);
 const [dialog,setDialog]=useState<'compose'|'friends'|'profile'|null>(null),[afterProfile,setAfterProfile]=useState<'compose'|'friends'>('compose'),[name,setName]=useState(account.session.account?.name||''),[code,setCode]=useState(''),[friends,setFriends]=useState<ExploreFriend[]>([]),[friendsLoading,setFriendsLoading]=useState(false);
 const [entry,setEntry]=useState<string|null>(null),[commentPost,setCommentPost]=useState<Post|null>(null),[comments,setComments]=useState<Comment[]>([]),[commentsLoading,setCommentsLoading]=useState(false),[commentsError,setCommentsError]=useState('');
 const {body:draft,audience,topic}=drafts.compose,busy=drafts.busy,comment=commentPost?drafts.comments[commentPost.id]||'':'';
 const setDraft=(body:string)=>drafts.editCompose({body}),setAudience=(value:'community'|'friends')=>drafts.editCompose({audience:value}),setTopic=(value:string)=>drafts.editCompose({topic:value});
 const setComment=(body:string)=>{if(commentPost)drafts.editComment(commentPost.id,body);};
 const [confirmDelete,setConfirmDelete]=useState<Post|null>(null);
 const [groupsOpen,setGroupsOpen]=useState(false),[connectRequested,setConnectRequested]=useState(false),[composeRequested,setComposeRequested]=useState(false);
 const [focusTopic,setFocusTopic]=useState<string|null>(null),rootRef=useRef<HTMLDivElement>(null),doorRect=useRef<DOMRect|null>(null);
 const consumedLaunch=useRef<number|null>(null);
 const [safety,setSafety]=useState<SafetyTarget|null>(null),terms=useTermsGate(userId);
 // Bản “Túi mù”: túi Hôm nay đang ở lần xé thứ mấy, đã xé chưa, ba màu túi gần nhất (cuối cùng là màu đang hiện), màu của túi kế tiếp; và chỗ đang xem trên trang chính để quay lại đúng chỗ đó.
 const [bag,setBag]=useState<{turn:number;open:boolean;looks:BagLook[];next:BagLook}>({turn:0,open:false,looks:[BAG_LOOKS[0]],next:BAG_LOOKS[0]}),[today]=useState(()=>bagDay()),homeTop=useRef(0),shownPlace=useRef('');
 // Món đang bày hôm nay; trong mùa Tết thì có thêm túi Tết trên kệ.
 const [day]=useState(()=>dayKey(new Date())),stock=useMemo(()=>bagsOn(day),[day]),season=tetSeason(day),picks=useRef(0);
 const requestNo=useRef(0),commentNo=useRef(0),currentCommentId=useRef<string|null>(null),profileReady=useRef(false),scope=scopeOf(filter);
 currentCommentId.current=commentPost?.id||null;
 const api=useCallback((path:string,options:RequestInit={})=>communityRequest(path,userId,options),[userId]);
 const mutate=(path:string,body:unknown,method='POST')=>api(path,{method,headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const reveal=()=>bags?0:requestAnimationFrame(()=>{const el=rootRef.current,home=el?.closest('.home-page'),scroller=el?.closest('.mini-app-scroll');if(home){home.scrollTop=0;return;}if(!el||!scroller)return;const top=el.getBoundingClientRect().top-scroller.getBoundingClientRect().top;if(top<0)scroller.scrollTop+=top-8;});
 const leaveHome=()=>{if(filter==='all'&&!focusTopic)homeTop.current=rootRef.current?.closest('.mini-app-scroll')?.scrollTop||0;};
 const choose=(wanted:FeedFilter)=>{const value=bags&&wanted==='community'?wanted:openFilter(wanted);leaveHome();setFilter(value);setFocusTopic(null);setMessage('');if(scopeOf(value)!==scope)setError('');reveal();};
 const fromReads=useRef(false),pickTopic=(name:string)=>{if(!focusTopic)fromReads.current=filter==='read';leaveHome();if(filter!=='all')setFilter('all');setFocusTopic(name);setMessage('');reveal();};
 useEffect(()=>{
  if(!active||!ready)return;
  const controller=new AbortController(),number=++requestNo.current;setLoading(true);setError('');setPosts([]);setNext(null);
  if((scope==='friends'||scope==='saved'||!COMMUNITY_OPEN)&&!account.isMember){setLoading(false);return ()=>controller.abort();}
  void api(`/feed?scope=${scope}`,{signal:controller.signal}).then(data=>{if(number!==requestNo.current||controller.signal.aborted)return;setPosts(data.posts);setProfile(data.profile);if(data.profile)account.applyProfileAvatar(data.profile);profileReady.current=true;setSaved(data.saved);setNext(data.next);if(scope==='friends'&&account.isMember)void api('/activity/seen',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify({channel:'friends',at:data.checkedAt}),signal:controller.signal}).then(()=>communityActivityChanged()).catch(()=>{});}).catch(e=>{if(!controller.signal.aborted&&number===requestNo.current)setError(e.message);}).finally(()=>{if(!controller.signal.aborted&&number===requestNo.current)setLoading(false);});
  return ()=>{controller.abort();if(requestNo.current===number)requestNo.current++;};
 },[active,ready,scope,api,revision,account.isMember]);
 useEffect(()=>{if(!active){setEntry(null);setCommentPost(null);setDialog(null);setConfirmDelete(null);setGroupsOpen(false);}},[active]);
 const login=()=>{void account.navigate('login');};
 const begin=(kind:'compose'|'friends')=>{setMessage('');setError('');if(!account.isMember){login();return;}if(!profileReady.current){setError('Đang chờ thông tin cộng đồng của bạn. Hãy thử lại sau khi bảng tin tải xong.');setRevision(n=>n+1);return;}setAfterProfile(kind);setDialog(profile?kind:'profile');if(profile&&kind==='friends')void readFriends();};
 async function action(work:()=>Promise<void>){const token=drafts.lock();if(!token)return;setError('');setMessage('');try{await work();}catch(e){if(!terms.needTerms(e))setError(e instanceof Error?e.message:'Hãy thử lại.');}finally{drafts.release(token);}}
 const openSafety=(target:SafetyTarget)=>{if(!account.isMember){login();return;}setSafety(target);};
 const afterBlock=(authorId:string)=>{setPosts(current=>current.filter(p=>p.author_id!==authorId));setComments(current=>current.filter(c=>c.author_id!==authorId));if(commentPost?.author_id===authorId)setCommentPost(null);};
 async function readFriends(){setFriendsLoading(true);try{const data=await api('/friends');setFriends(data.friends);}catch(e){setError((e as Error).message);}finally{setFriendsLoading(false);}}
 async function loadMore(){if(!next||loading)return;setLoading(true);const number=requestNo.current;try{const data=await api(`/feed?scope=${scope}&before=${encodeURIComponent(next)}`);if(number!==requestNo.current)return;setPosts(current=>[...current,...data.posts.filter((p:Post)=>!current.some(c=>c.id===p.id))]);setNext(data.next);}catch(e){if(number===requestNo.current)setError((e as Error).message);}finally{if(number===requestNo.current)setLoading(false);}}
 const toggleSave=(id:string)=>{if(!account.isMember){login();return;}void action(async()=>{const save=!saved.includes(id);await mutate('/saves',{id,saved:save},'PUT');setSaved(current=>save?[...current,id]:current.filter(s=>s!==id));setMessage(save?'Đã lưu vào bộ sưu tập của bạn.':'Đã bỏ lưu.');if(filter==='saved')setRevision(n=>n+1);});};
 // Lưu ngay trong thẻ ở trang 2: dấu lưu đổi liền khi chạm; máy chủ báo chưa được thì trả lại như cũ và nói ngay trong thẻ.
 const [saveFailed,setSaveFailed]=useState(false),keep=(id:string)=>{if(!account.isMember){login();return;}void action(async()=>{const save=!saved.includes(id),put=(on:boolean)=>setSaved(current=>on?[id,...current.filter(s=>s!==id)]:current.filter(s=>s!==id));setSaveFailed(false);put(save);try{await mutate('/saves',{id,saved:save},'PUT');}catch(e){put(!save);setSaveFailed(true);throw e;}});};
 const react=(post:Post)=>{if(!account.isMember){login();return;}void action(async()=>{const liked=!post.liked;await mutate(`/posts/${post.id}/reaction`,{liked},'PUT');setPosts(current=>current.map(p=>p.id===post.id?{...p,liked:liked?1:0,likes:p.likes+(liked?1:-1)}:p));});};
 const openComments=async(post:Post)=>{const number=++commentNo.current;currentCommentId.current=post.id;setCommentPost(post);setComments([]);setCommentsError('');setCommentsLoading(true);try{const data=await api(`/posts/${post.id}/comments`);if(number===commentNo.current&&currentCommentId.current===post.id)setComments(data.comments);}catch(e){if(number===commentNo.current&&currentCommentId.current===post.id)setCommentsError((e as Error).message);}finally{if(number===commentNo.current&&currentCommentId.current===post.id)setCommentsLoading(false);}};
 useEffect(()=>{
  if(!active||!ready||!launch||consumedLaunch.current===launch.nonce)return;
  consumedLaunch.current=launch.nonce;homeTop.current=0;
  const controller=new AbortController();
  setFilter(openFilter(launch.filter||'all'));setFocusTopic(findExploreTopic(launch.topic)?.name||null);fromReads.current=false;
  if(COMMUNITY_OPEN&&launch.connect)setConnectRequested(true);
  if(COMMUNITY_OPEN&&launch.compose)setComposeRequested(true);
  if(COMMUNITY_OPEN&&launch.groups)setGroupsOpen(true);
  const content=launch.entryId?findExploreContent(launch.entryId):null;
  if(content){if(content.kind!=='editorial'&&music.playing)music.togglePlay();setEntry(content.item.id);}
  if(COMMUNITY_OPEN&&launch.postId)void api('/posts/'+encodeURIComponent(launch.postId),{signal:controller.signal}).then(data=>{if(!controller.signal.aborted)void openComments(data.post);}).catch(e=>{if(!controller.signal.aborted)setError(e.message);});
  return()=>controller.abort();
 },[launch?.nonce,active,ready,api]);
 useEffect(()=>{if(!active||!connectRequested)return;if(!account.isMember){setConnectRequested(false);login();}else if(profileReady.current&&!loading){setConnectRequested(false);begin('friends');}},[active,connectRequested,account.isMember,profile,loading]);
 useEffect(()=>{if(!active||!composeRequested)return;if(!account.isMember){setComposeRequested(false);login();}else if(profileReady.current&&!loading){setComposeRequested(false);begin('compose');}},[active,composeRequested,account.isMember,profile,loading]);
 const publishPost=()=>void terms.withTerms(()=>void action(async()=>{const submitted={...drafts.compose};await mutate('/posts',submitted);const cleared=drafts.clearComposeIf(submitted);if(cleared)setDialog(null);setFilter(submitted.audience==='friends'?'friends':'community');setRevision(n=>n+1);setMessage(cleared?'Đã chia sẻ câu chuyện của bạn.':'Đã đăng phần đã gửi. Phần bạn vừa sửa vẫn được giữ trong bản nháp.');}));
 const publishComment=()=>void terms.withTerms(()=>void action(async()=>{if(!commentPost)return;const post=commentPost,body=comment;await mutate(`/posts/${post.id}/comments`,{body});drafts.clearCommentIf(post.id,body);setPosts(current=>current.map(p=>p.id===post.id?{...p,comments:p.comments+1}:p));if(currentCommentId.current!==post.id)return;setMessage('Đã đăng bình luận.');const number=++commentNo.current;try{const data=await api(`/posts/${post.id}/comments`);if(number===commentNo.current&&currentCommentId.current===post.id)setComments(data.comments);}catch(e){if(number===commentNo.current&&currentCommentId.current===post.id)setCommentsError('Bình luận đã được đăng; danh sách chưa tải lại được. Hãy mở lại cuộc trò chuyện.');}}));
 const showMedia=(id:string)=>{if(music.playing)music.togglePlay();setEntry(id);};
 useEffect(()=>{if(!pick||!active||picks.current===pick.nonce)return;picks.current=pick.nonce;if(pick.id.startsWith('editorial:'))setEntry(pick.id);else showMedia(pick.id);},[pick,active]);
 const inPlace=!bags&&!!onAll,openSaved=()=>{if(inPlace)showWidget(widget==='saved'?null:'saved');else choose('saved');};
 const [widget,setWidget]=useState<HomeRoom|null>(()=>{const open=inPlace?widgetSpot(userId).open:null,name=topicOf(open);return name&&!topicChips(day).some(topic=>topic.name===name)?null:open;}),[flight]=useState(makeFlight),touched=useRef(false),beforeWidget=useRef(0);
 const saveButton=(id:string,label:string)=><button className="ex-icon" disabled={busy} aria-label={`${saved.includes(id)?'Bỏ lưu':'Lưu'} ${label}`} aria-pressed={saved.includes(id)} onClick={()=>toggleSave(id)}><Bookmark size={18} fill={saved.includes(id)?'currentColor':'none'}/></button>;
 const video=EXPLORE_VIDEOS.find(v=>v.id===entry),podcast=EXPLORE_PODCASTS.find(v=>v.id===entry),editorial=EXPLORE_EDITORIAL.find(v=>v.id===entry);
 const topicInfo=filter==='all'?findExploreTopic(focusTopic):null,topicItems=topicInfo?exploreTopicContent(topicInfo.name):null;
 const social=!!topicInfo&&hasPosts(topicInfo.name),socialVisible=COMMUNITY_OPEN&&social||scope!=='all',editorialItems=filter==='saved'?EXPLORE_EDITORIAL.filter(e=>saved.includes(e.id)):[];
 const videos=filter==='saved'?EXPLORE_VIDEOS.filter(v=>saved.includes(v.id)):filter==='videos'?EXPLORE_VIDEOS:topicItems?topicItems.videos:[];
 const podcasts=filter==='saved'?EXPLORE_PODCASTS.filter(p=>saved.includes(p.id)):filter==='podcasts'?EXPLORE_PODCASTS:topicItems?topicItems.podcasts:[];
 const shownPosts=topicInfo?posts.filter(p=>p.topic===topicInfo.name):posts,composeAbout=(name=topicInfo?.name)=>{if(name&&!draft)setTopic(name);begin('compose');};
 const faces=[...new Map(posts.map(p=>[p.author_id,p])).values()].slice(0,3).map(p=><UserAvatar key={p.author_id} accountId={p.author_id} name={p.author_name} version={p.author_avatar_version}/>);
 const feedTitle=topicInfo?`Chuyện về ${topicInfo.name}`:filter==='friends'?'Bài mới từ bạn bè':filter==='saved'?'Bài viết đã lưu':'Bài mới nhất';
 const notice=<>{error&&<div className="ex-notice ex-error" role="alert"><p>{error}</p><button disabled={busy} onClick={()=>setRevision(n=>n+1)}>Thử lại</button></div>}{message&&<p className="ex-notice" role="status">{message}</p>}</>;
 const actions=<div className="ex-heading-actions">{COMMUNITY_OPEN&&<><button className="ex-icon" onClick={()=>begin('friends')} aria-label="Kết nối bạn bè"><Users size={20}/></button><button className="ex-icon" onClick={()=>setGroupsOpen(true)} aria-label="Nhóm của bạn"><Layers3 size={20}/></button></>}{filter!=='saved'&&<button className="ex-icon" data-saves onClick={openSaved} aria-label="Bộ sưu tập đã lưu" aria-expanded={inPlace&&widget==='saved'||undefined}><Bookmark size={20} fill={inPlace&&widget==='saved'?'currentColor':'none'}/></button>}</div>;
 const room=topicInfo?{tone:topicInfo.tone,title:topicInfo.name,note:topicInfo.note,art:topicInfo.art}:filter==='all'?null:ROOMS[filter],mixed=!!topicInfo||filter==='saved';
 const composing=COMMUNITY_OPEN&&(social||filter==='community'||filter==='friends'),myName=profile?.display_name||account.session.account?.name||'',composeTitle=draft?'Tiếp tục bài viết của bạn':topicInfo?`Kể chuyện về ${topicInfo.name}`:'Hôm nay bạn muốn kể gì?';
 const saveState=(id:string)=>({saved:saved.includes(id),busy,onSave:()=>toggleSave(id)}),closeEntry=()=>setEntry(null);
 const photosOf=(post:Post)=>postPhotos(post).length>0&&<button className="ps-moment-photos" data-count={postPhotos(post).length} aria-label="Mở ảnh khoảnh khắc" onClick={()=>setPhotoPost(post)}>{postPhotos(post).map((id,i)=><img key={id} src={mediaURL(id)} alt={'Ảnh khoảnh khắc '+(i+1)} loading="lazy"/>)}</button>;
 const mediaSections=<>
  {!!videos.length&&<section aria-label="Video mẹo sống tự lập">{mixed&&<div className="ex-section-head"><h3>Video</h3></div>}{videos.map(v=><ExploreVideoCard key={v.id} item={v} onOpen={()=>showMedia(v.id)} action={saveButton(v.id,v.title)}/>)}</section>}
  {!!podcasts.length&&<section aria-label="Kênh podcast thư giãn">{mixed&&<div className="ex-section-head"><h3>Podcast</h3></div>}{podcasts.map(p=><ExplorePodcastCard key={p.id} item={p} onOpen={()=>showMedia(p.id)} action={saveButton(p.id,p.name)}/>)}</section>}
 </>;
 // Nhớ chỗ của ô (hay chiếc túi) vừa bấm: đầu trang mở ra từ đúng chỗ đó, dùng một lần rồi quên.
 const noteDoor=(event:MouseEvent)=>{const door=(event.target as HTMLElement).closest('.ex-door,.ex-mini-door,.ex-topic-chips button,button.eb-item,button.eb-season,.eb-topics button,.ef-lane>header button');if(door)doorRect.current=((bags&&door.querySelector('img'))||door).getBoundingClientRect();};
 const takeDoor=useCallback(()=>{const rect=doorRect.current;doorRect.current=null;return rect;},[]);
 // Trang 2 của Màn hình chính: Đọc, Xem, Nghe, Chơi, nút chủ đề và nút Đã lưu mở ra ngay trong thẻ. Mở, đổi và thu đều là một chuyển động: chụp trang lúc trước, bày lại, đặt chỗ cuộn, rồi mọi thứ trượt từ chỗ cũ sang chỗ mới.
 const originOf=(kind:HomeRoom)=>{const root=rootRef.current,name=topicOf(kind);return kind==='saved'?root?.querySelector<HTMLElement>('[data-saves]'):name?[...root?.querySelectorAll<HTMLElement>('.ex-topic-chips>div>button')||[]].find(chip=>chip.dataset.topic===name):root?.querySelector<HTMLElement>(`.ex-doors>.ex-door-${kind}`);};
 const showWidget=(kind:HomeRoom|null)=>{
  const root=rootRef.current,page=root?.closest<HTMLElement>('.home-page'),was=widget;widgetSpot(userId).open=kind;doorRect.current=null;
  if(kind&&!was)beforeWidget.current=page?.scrollTop||0;
  const land=flight.lift(root,kind);touched.current=!!kind;flushSync(()=>{setMessage('');setSaveFailed(false);setWidget(kind);});touched.current=false;
  land(()=>{const card=root?.querySelector<HTMLElement>(':is(.ex-doors,.ex-topic-chips)>.xw');if(card){reach(card);return;}if(page)page.scrollTop=beforeWidget.current;const origin=was&&originOf(was);if(origin&&was&&!(was in WIDGET_DOORS))reach(origin);});
  if(!kind&&was)originOf(was)?.focus({preventScroll:true});
 };
 useEffect(()=>()=>flight.stop(),[flight]);
 const closeWidget=useRef(()=>{});closeWidget.current=()=>showWidget(null);
 const canClose=active&&!!widget&&filter==='all'&&!focusTopic;
 useEffect(()=>{onWidget?.(canClose?()=>closeWidget.current():null);return()=>onWidget?.(null);},[canClose,onWidget]);
 const openDoor=(door:ExploreDoor)=>{if(inPlace&&door in WIDGETS)showWidget(WIDGETS[door as keyof typeof WIDGETS]);else choose(door);};
 const openTopic=(name:string)=>{if(inPlace)showWidget(topicRoom(name));else pickTopic(name);};
 const saves:WidgetSaves={has:id=>saved.includes(id),toggle:keep,oops:saveFailed&&!busy&&error?`Chưa lưu được. ${error}`:undefined};
 const cardProps={owner:userId,active,flying:touched.current,flight,onClose:()=>showWidget(null),onTool:onOpen,onQuiet:()=>{if(music.playing)music.togglePlay();}};
 const openedTopic=inPlace?findExploreTopic(topicOf(widget)):null;
 const card=inPlace&&widget&&(widget==='saved'?<SavedWidget key="saved" ids={saved} saves={saves} state={!account.isMember?'guest':loading?'loading':error&&!saveFailed?'failed':'ready'} onLogin={login} onRetry={()=>setRevision(n=>n+1)} onMore={empty=>onAll!(empty?'all':'saved')} {...cardProps}/>
  :widget in WIDGET_DOORS&&<ExploreWidget key={widget} kind={widget as WidgetRoom} today={day} saves={saves} onKind={showWidget} onAll={kind=>onAll!(WIDGET_FILTERS[kind])} {...cardProps}/>);
 const topicCard=openedTopic&&<TopicWidget key={openedTopic.name} topic={openedTopic} saves={saves} onMore={()=>onAll!('all',openedTopic.name)} {...cardProps}/>;
 // Bản “Túi mù”: món trong túi đang mở, sáu túi trên kệ và tên túi ở đầu trang.
 const openItem=(item:BagItem)=>item.kind==='read'?setEntry(item.id):showMedia(item.id),readTag=(count:number):TagParts=>({count,lines:['bài viết','ngắn']});
 const tags={read:readTag(bagsOf('read',stock).length),videos:{count:EXPLORE_VIDEOS.length,lines:['video','mẹo hay']},podcasts:{count:EXPLORE_PODCASTS.length,lines:['tập','podcast']},play:{icon:'lock',lines:[PLAY_LABEL]}} satisfies Record<string,TagParts>;
 const kept=BAG_ITEMS.filter(item=>saved.includes(item.id)),keptCount=kept.length+(COMMUNITY_OPEN?saved.filter(id=>id.startsWith('post:')).length:0);
 const cardOf={onOpen:openItem,action:(item:BagItem)=>saveButton(item.id,item.title)};
 const shelf:BagOnShelf[]=[{art:'read',name:'Đọc',note:tagText(tags.read),onPick:()=>choose('read')},{art:'watch',name:'Xem',note:tagText(tags.videos),onPick:()=>choose('videos')},{art:'listen',name:'Nghe',note:tagText(tags.podcasts),onPick:()=>choose('podcasts')},
  {art:'play',name:'Chơi',note:tagText(tags.play),locked:true,onPick:()=>choose('play')},{art:'story',name:'Góc cộng đồng',note:COMMUNITY_OPEN?'Kể và đọc':LOCKED_LABEL,locked:!COMMUNITY_OPEN,onPick:()=>choose('community')},{art:'saved',name:'Đã lưu',note:keptCount?`${keptCount} món`:'Để xem sau',onPick:()=>choose('saved')}];
 const tetBag:BagOnShelf|null=season&&{art:'tet',name:'Túi Tết',note:tetCount(season),onPick:()=>pickTopic(TET)};
 const savedTag:TagParts=keptCount?{count:keptCount,lines:['món','đã lưu']}:{icon:'saved',lines:loading?['Để xem sau']:['Chưa lưu','món nào']};
 const socialTag:TagParts=filter==='friends'?{icon:'friends',lines:['Bài từ','bạn bè']}:COMMUNITY_OPEN?{icon:'friends',lines:['Kể và đọc']}:{icon:'soon',lines:[LOCKED_LABEL]};
 const bagTag:TagParts=topicInfo?topicInfo.name===TET&&season?tetTag(season):readTag(topicItems!.editorial.length):filter in tags?tags[filter as keyof typeof tags]:filter==='saved'?savedTag:socialTag;
 const bagName=room&&{title:filter==='community'?'Góc cộng đồng':filter in tags?'Túi '+room.title:room.title,tag:bagTag,note:BAG_NOTES[filter]||room.note};
 // Túi mở ra còn trống: tên phần đó và chữ báo của nó, lấy từ lib/launch-locks.ts.
 const empty=filter==='play'?{name:'Chơi',text:'Phần Chơi '+PLAY_LABEL.toLocaleLowerCase('vi-VN')}:filter==='community'&&!COMMUNITY_OPEN?{name:'Góc cộng đồng',text:'Góc cộng đồng '+lockedText}:null;
 // Túi vừa rách thì chọn luôn màu cho túi sau và tải ảnh trước, để bấm “Xé túi khác” là túi mới hiện ngay.
 const tearBag=()=>{const next=nextBagLook(bag.looks);void loadBag(next);setBag(now=>({...now,open:true,next}));};
 const anotherBag=()=>void loadBag(bag.next).then(look=>setBag(now=>now.open?{...now,turn:now.turn+1,open:false,looks:[...now.looks,look].slice(-3)}:now));
 // Vào một túi thì xem từ đầu trang; quay lại thì về đúng chỗ đang chọn dở trên kệ.
 const place=room?room.tone+room.title:'';
 useLayoutEffect(()=>{if(shownPlace.current===place)return;shownPlace.current=place;const scroller=bags&&rootRef.current?.closest('.mini-app-scroll');if(scroller)scroller.scrollTop=place?0:homeTop.current;},[bags,place]);
 // Trang 2 của Màn hình chính: mở một ứng dụng rồi quay lại thì đứng đúng chỗ vừa rời Bảng tin.
 const atFront=useRef(true);atFront.current=!room;
 useLayoutEffect(()=>{const page=rootRef.current?.closest('.home-page');if(!page)return;page.scrollTop=homeSpot.top;return()=>{homeSpot.top=atFront.current?page.scrollTop:0;};},[]);
 // Nút quay lại của túi nằm ở thanh tiêu đề. Chủ đề mở từ túi Đọc thì về túi Đọc, còn lại về Bảng tin. Bản “Năm cánh cửa” vẫn có nút riêng trong trang.
 const backTo=bags&&room?topicInfo&&fromReads.current?'Quay lại túi Đọc':'Quay lại Bảng tin':'',goBack=useRef(()=>{});goBack.current=()=>choose(topicInfo&&fromReads.current?'read':'all');
 useEffect(()=>{onRoom?.(backTo?{back:()=>goBack.current(),label:backTo}:null);},[backTo,onRoom]);
 // Hai bản thiết kế chỉ khác cách bày: báo tin, bảng tin cộng đồng, chân trang và mọi bảng bên dưới là một.
 const notices=!dialog&&!commentPost&&!entry&&!confirmDelete&&(socialVisible||!error)&&notice;
 const feedVisible=socialVisible&&!(bags&&filter==='saved'&&!!kept.length&&!posts.length);
 const feed=feedVisible&&<section className="ex-feed" aria-label={filter==='friends'?'Bài đăng từ bạn bè':filter==='saved'?'Bài viết đã lưu':'Bài đăng từ cộng đồng'}>
  {(bags&&filter==='saved'?posts.length>0:!(filter==='saved'&&!loading&&!posts.length&&!editorialItems.length&&(videos.length||podcasts.length)))&&<div className="ex-section-head"><h3>{feedTitle}</h3><button className="ex-icon" disabled={loading} onClick={()=>setRevision(n=>n+1)} aria-label="Làm mới bảng tin"><RefreshCw size={18} className={loading?'ex-loading':''}/></button></div>}
  {!bags&&editorialItems.map(item=><ExploreEditorialCard key={item.id} item={item} onOpen={()=>setEntry(item.id)} action={saveButton(item.id,item.title)}/>)}
  {shownPosts.map(post=><ExplorePost key={post.id} post={post} href={'/u/'+post.author_id} busy={busy} photos={photosOf(post)} save={saveButton(`post:${post.id}`,'bài viết')} onLike={()=>react(post)} onComments={()=>void openComments(post)}
   menu={post.author_id===userId?<button className="ex-icon" aria-label="Xóa bài viết của tôi" onClick={()=>setConfirmDelete(post)}><Trash2 size={18}/></button>:<SafetyMenuButton label={`Báo cáo hoặc chặn · bài của ${post.author_name}`} onOpen={()=>openSafety({kind:'post',id:post.id,authorId:post.author_id,authorName:post.author_name})}/>}/>)}
  {loading&&!posts.length&&<p className="ex-caption" role="status">Đang cập nhật bảng tin…</p>}
  {filter==='community'&&!loading&&!error&&!posts.length&&<ExploreEmpty title="Chưa có bài nào" text="Góc cộng đồng đang chờ câu chuyện đầu tiên của bạn."><button className="ex-secondary" onClick={()=>begin('compose')}>Viết một bài</button></ExploreEmpty>}
  {topicInfo&&!loading&&!error&&!shownPosts.length&&<ExploreEmpty title={'Chưa có chuyện về '+topicInfo.name} text="Bảng tin gần đây chưa ai kể. Bạn mở lời trước nhé?"><button className="ex-secondary" onClick={()=>composeAbout()}>Kể chuyện đầu tiên</button></ExploreEmpty>}
  {filter==='friends'&&!loading&&!error&&!posts.length&&<ExploreEmpty title={account.isMember?'Bạn bè chưa đăng bài nào':'Đăng nhập để xem bài từ bạn bè'} text={account.isMember?'Kết nối bằng mã bạn bè để xem các chia sẻ của nhau.':'Bài dành cho bạn bè chỉ hiện với người đã kết nối.'}><button className="ex-primary" onClick={()=>begin('friends')}>{account.isMember?'Kết nối bạn bè':'Đăng nhập'}<ArrowUpRight size={20}/></button></ExploreEmpty>}
  {filter==='saved'&&!loading&&!error&&!posts.length&&!editorialItems.length&&!videos.length&&!podcasts.length&&<ExploreEmpty title={account.isMember?'Chưa lưu nội dung nào':'Giữ lại điều bạn thích'} text={account.isMember?'Chạm biểu tượng lưu trên một bài viết, video hoặc podcast.':'Đăng nhập để lưu các nội dung vào tài khoản.'}><button className="ex-primary" onClick={()=>account.isMember?choose('all'):login()}>{account.isMember?'Khám phá nội dung':'Đăng nhập'}<ArrowUpRight size={20}/></button></ExploreEmpty>}
  {next&&<button className="ex-secondary ex-full" disabled={loading} onClick={()=>void loadMore()}>{loading?'Đang tải…':'Xem thêm bài viết'}</button>}
 </section>;
 const tail=<>{!room&&children}<p className="ex-page-footer">{COMMUNITY_OPEN?'Một nơi nhỏ để học, chia sẻ và nghỉ ngơi.':'Một nơi nhỏ để học và nghỉ ngơi.'}</p></>;
 return <div className={bags?'home-explore eb':'home-explore'} data-room={covered?undefined:room?.tone} ref={rootRef} onClickCapture={noteDoor}>
  {bags?<>
   {filter==='shelf'&&!topicInfo?<ShelfHead today={day}/>:room&&bagName?<BagRoom tone={room.tone} {...bagName} from={takeDoor}/>
   :<BagHome pick={bagPick(today,bag.turn,stock)} look={bag.looks[bag.looks.length-1]} open={bag.open} onTorn={tearBag} onOpen={openItem} onNext={anotherBag}/>}
   <div className="eb-sheet">{notices}
    {!room&&<><section aria-label="Sáu túi chọn sẵn"><h3>Hoặc chọn sẵn một{'\u00a0'}túi</h3><BagShelf bags={shelf} season={tetBag}/></section><BagTopics onPick={pickTopic}/><ShelfStrip today={day} onPick={()=>choose('shelf')}/></>}
    {filter==='shelf'&&!topicInfo&&<ShelfBoard today={day} onOpen={setEntry}/>}
    {COMMUNITY_OPEN&&(filter==='community'||filter==='friends')&&<div className="eb-social"><button type="button" onClick={()=>begin('friends')}><Users size={19} aria-hidden="true"/>Kết nối bạn bè</button><button type="button" onClick={()=>setGroupsOpen(true)}><Layers3 size={19} aria-hidden="true"/>Nhóm của bạn</button></div>}
    {composing&&<ExploreComposer avatar={<UserAvatar accountId={userId} name={myName}/>} title={composeTitle} onOpen={()=>composeAbout()}/>}
    {empty&&<section className="eb-sealed" aria-label={empty.name}><h3>Túi này còn niêm{'\u00a0'}phong</h3><p>{empty.text}. Trong lúc này, xé thử túi khác{'\u00a0'}nhé.</p><BagShelf bags={shelf.slice(0,3)}/></section>}
    {topicInfo&&<BagTopic key={topicInfo.name} topic={topicInfo.name} guides={guides} onTopic={pickTopic} onArticle={onArticle} onGuide={onGuide} {...cardOf}/>}
    {filter==='read'&&!topicInfo&&<BagReads onTopic={pickTopic} {...cardOf}/>}
    {(filter==='videos'||filter==='podcasts')&&<BagMedia key={filter} kind={filter==='videos'?'watch':'listen'} {...cardOf}/>}
    {filter==='saved'&&!!kept.length&&<section aria-label="Món đã lưu"><h3>Bên trong có gì</h3><div className="ef-grid">{kept.map((item,index)=>{const Card=item.kind==='read'?FindCard:MediaCard;return <Card key={item.id} item={item} wide={isWide(index,kept.length)} {...cardOf}/>;})}</div></section>}
    {feed}{tail}
   </div>
  </>:<>
   {room?<ExploreRoom title={room.title} note={room.note} art={room.art} onBack={()=>choose('all')} actions={actions} from={takeDoor}>{composing&&<ExploreComposer avatar={<UserAvatar accountId={userId} name={myName}/>} title={composeTitle} onOpen={()=>composeAbout()}/>}</ExploreRoom>
   :<><header className="utilities-heading ex-heading ex-home-heading"><div><h2>Bạn muốn làm gì lúc này?</h2></div>{actions}</header>
    <ExploreDoors reads={EXPLORE_EDITORIAL.length} videos={EXPLORE_VIDEOS.length} podcasts={EXPLORE_PODCASTS.length} avatars={faces} onPick={openDoor} opened={card||undefined} apart={widget==='saved'} home={inPlace}/>
    <ExploreTopicChips onPick={openTopic} opened={topicCard||undefined} open={openedTopic?.name}/></>}
   {notices}
   {!!topicItems?.editorial.length&&<section aria-label="Bài viết"><div className="ex-section-head"><h3>Đọc nhanh</h3></div>{topicItems.editorial.map(item=><ExploreEditorialRow key={item.id} item={item} onOpen={()=>setEntry(item.id)} action={saveButton(item.id,item.title)}/>)}</section>}
   {topicInfo&&mediaSections}
   {filter==='read'&&<section aria-label="Bài viết ngắn">{EXPLORE_EDITORIAL.map(item=><ExploreEditorialCard key={item.id} item={item} onOpen={()=>setEntry(item.id)} action={saveButton(item.id,item.title)}/>)}</section>}
   {filter==='play'&&<section className="ex-closed" aria-label="Chơi"><h3>Phần này {PLAY_LABEL.toLocaleLowerCase('vi-VN')}</h3><p>Trong lúc này, ghé một ô khác nhé.</p><div className="ex-mini-doors">{([['read','Đọc','ex-door-read'],['videos','Xem','ex-door-watch'],['podcasts','Nghe','ex-door-listen']] as const).map(([door,label,tone])=><button key={door} type="button" className={'ex-mini-door '+tone} onClick={()=>choose(door)}><strong>{label}</strong><i className="ex-go" aria-hidden="true"><ArrowUpRight size={18}/></i></button>)}</div></section>}
   {feed}
   {!topicInfo&&mediaSections}
   {tail}
  </>}
  {COMMUNITY_OPEN&&groupsOpen&&<CommunityGroups initialGroupId={launch?.groupId} onClose={()=>setGroupsOpen(false)} onChange={()=>setRevision(n=>n+1)}/>}
  {dialog==='profile'&&<NamePanel name={name} busy={busy} notice={notice} onName={setName} onClose={()=>setDialog(null)} onSave={()=>void terms.withTerms(()=>void action(async()=>{const data=await mutate('/profile',{name:name.trim()});setProfile(data.profile);setDialog(afterProfile);if(afterProfile==='friends')await readFriends();setMessage('Đã tạo tên cộng đồng. Bạn có thể bắt đầu chia sẻ.');}))}/>}
  {dialog==='compose'&&<ComposePanel name={profile?.display_name||name} userId={userId} draft={draft} audience={audience} topic={topic} busy={busy} notice={notice} onDraft={setDraft} onAudience={setAudience} onTopic={setTopic} onPublish={publishPost} onClose={()=>setDialog(null)}/>}
  {dialog==='friends'&&<FriendsPanel code={code} mine={profile?.friend_code||''} friends={friends} loading={friendsLoading} userId={userId} busy={busy} notice={notice} onCode={setCode} onClose={()=>setDialog(null)}
   onCopy={()=>void navigator.clipboard.writeText(profile?.friend_code||'').then(()=>setMessage('Đã sao chép mã kết nối.')).catch(()=>setError('Hãy chọn và sao chép mã phía trên.'))}
   onInvite={()=>void action(async()=>{await mutate('/friends',{action:'request',code});setCode('');await readFriends();setMessage('Đã cập nhật lời mời kết nối.');})}
   onAccept={id=>void action(async()=>{await mutate('/friends',{id,action:'accept'});await readFriends();setRevision(n=>n+1);})}
   onRemove={id=>void action(async()=>{await mutate('/friends',{id,action:'remove'});await readFriends();setRevision(n=>n+1);})}/>}
  {editorial&&<ArticlePanel item={editorial} save={saveState(editorial.id)} notice={notice} onOpen={onOpen} onClose={closeEntry} onNext={setEntry} onArticle={onArticle} onShelf={bags?()=>{closeEntry();onShow?.();choose('shelf');}:undefined}/>}
  {video&&<VideoPanel item={video} save={saveState(video.id)} notice={notice} onOpen={onOpen} onClose={closeEntry} onNext={setEntry}/>}
  {podcast&&<PodcastPanel item={podcast} save={saveState(podcast.id)} notice={notice} onClose={closeEntry} onNext={setEntry}/>}
  {commentPost&&<ExplorePanel art="/incident-detail/conversation-v2.webp" title="Cùng trò chuyện" onClose={()=>setCommentPost(null)} footer={profile?<ExploreReply value={comment} busy={busy} onChange={setComment} onSend={publishComment}/>:<button className="ex-primary" onClick={()=>{setCommentPost(null);begin('compose');}}>{account.isMember?'Tạo tên để bình luận':'Đăng nhập để bình luận'}<ArrowUpRight size={20}/></button>}>
   <ExploreThread post={commentPost} photos={photosOf(commentPost)} comments={comments} loading={commentsLoading} owner={userId} empty="Chưa có bình luận. Gửi một lời động viên nhé." menu={c=>c.author_id!==userId&&<SafetyMenuButton label={`Báo cáo hoặc chặn · bình luận của ${c.author_name}`} onOpen={()=>openSafety({kind:'comment',id:c.id,authorId:c.author_id,authorName:c.author_name})}/>}/>
   {commentsError&&<p className="ex-notice ex-error" role="alert">{commentsError}</p>}{notice}
  </ExplorePanel>}
  {confirmDelete&&<DeletePostPanel busy={busy} notice={notice} onClose={()=>setConfirmDelete(null)} onDelete={()=>void action(async()=>{await api(`/posts/${confirmDelete.id}`,{method:'DELETE'});setPosts(current=>current.filter(p=>p.id!==confirmDelete.id));setConfirmDelete(null);setMessage('Đã xóa bài viết.');})}/>}
  {photoPost&&parseProfilePosts([photoPost],photoPost.author_id)[0]&&<MomentDetail post={parseProfilePosts([photoPost],photoPost.author_id)[0]} onClose={()=>setPhotoPost(null)}/>}
  {safety&&<SafetySheet target={safety} owner={userId} onClose={()=>setSafety(null)} onBlocked={afterBlock}/>}
  {terms.gate}
 </div>;
}

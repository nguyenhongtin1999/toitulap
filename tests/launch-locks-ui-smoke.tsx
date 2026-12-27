import assert from 'node:assert/strict';
import React from 'react';
import {parseHTML} from 'linkedom';
import {AccountProvider,useAccount} from '../components/account-provider';
import {ExploreDraftProvider} from '../components/explore-drafts';
import {HomeExplore,type ExploreLaunch} from '../components/home-explore';
import {ProfileHome} from '../components/profile-home';
import {PublicProfileSoon} from '../components/public-profile';
import {AudiencePicker} from '../components/profile-space-dialogs';
import {CommunityActivityTracker,useCommunityActivity} from '../components/community-activity';
import {LOCKED_LABEL,PLAY_LABEL,lockedText} from '../lib/launch-locks';
import type {ProfileTab} from '../lib/profile-community';
import {ExploreDesignPin} from '../lib/explore-design-live';
import type {ExploreDesign} from '../lib/explore-design';
import {bagsOf,bagsAbout} from '../lib/explore-bags';
import {WithTitleBar} from './explore-title-bar';

// Mở thật các màn có lối vào cộng đồng khi đang khoá, với khách và với người đã đăng nhập, rồi xem màn hình và các lệnh gọi máy chủ.
// Khám phá có hai bản thiết kế (lib/explore-design.ts): bản nào cũng phải khoá như nhau.
const {window,document}=parseHTML('<html><body><div id="root"></div></body></html>');
class MemoryStorage{values=new Map<string,string>();get length(){return this.values.size;}key(i:number){return [...this.values.keys()][i]||null;}getItem(k:string){return this.values.get(k)||null;}setItem(k:string,v:string){this.values.set(k,String(v));}removeItem(k:string){this.values.delete(k);}}
Object.assign(globalThis,{window,document,localStorage:new MemoryStorage(),sessionStorage:new MemoryStorage(),HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,requestAnimationFrame:(run:()=>void)=>setTimeout(run,0),cancelAnimationFrame:clearTimeout,ResizeObserver:class{observe(){}disconnect(){}}});
window.HTMLElement.prototype.scrollTo=()=>{};
Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});
const me=crypto.randomUUID(),other=crypto.randomUUID(),mine=crypto.randomUUID();let member=false,calls:string[]=[];
const profile={account_id:me,display_name:'Người A',friend_code:'ABCDEF123456',bio:'',interests_json:'[]',status_text:'',mood:'',theme:'sunny',profile_audience:'community',avatar_id:null,cover_id:null,updated_at:1,avatar_updated_at:0};
const post={id:mine,author_id:me,author_name:'Người A',audience:'community',topic:'Nhà cửa',body:'Góc nhà hôm nay',created_at:1790000000000,likes:3,comments:2,kind:'post',mood:'',occurred_on:'',photos_json:'[]',pinned:0};
globalThis.fetch=(async(path:string,options:RequestInit={})=>{
 if(path==='/api/account/auth-session')return Response.json({ok:true});
 if(path==='/api/account/session')return Response.json(member?{kind:'member',account:{id:me,name:'Người A',role:'member'},data:{},revision:0,updatedAt:1,appearance:{avatar:'',canonical:false,version:0,profileVersion:0}}:{kind:'guest'});
 if(!path.startsWith('/api/community/'))throw Error('Lệnh gọi lạ '+path);
 calls.push((options.method||'GET')+' '+path.slice('/api/community'.length));
 if(path.includes('scope=mine'))return Response.json({posts:[post],profile,saved:[],next:null,stats:{posts:1,friends:4,groups:2},spaceStats:{memories:0,photos:0,private:0},highlights:[]});
 if(path.includes('/feed'))return Response.json({posts:[],profile,saved:['editorial:first-meal'],checkedAt:1,next:null});
 if(path.endsWith('/avatar'))return Response.json({profile});
 return Response.json({error:'Góc cộng đồng đang khoá.',code:'community-locked'},{status:403});
}) as typeof fetch;
const {createRoot}=await import('react-dom/client'),noop=()=>{};
const settle=(work:()=>void=noop)=>React.act(async()=>{work();for(let i=0;i<4;i++)await new Promise(resolve=>setTimeout(resolve,2));});
const screen=()=>(document.body.textContent||'').replaceAll('\u00a0',' ');
const button=(name:string)=>[...document.querySelectorAll('button')].find(el=>(el.getAttribute('aria-label')||el.textContent||'').includes(name));
const press=(name:string)=>{const el=button(name);assert.ok(el,'Có nút '+name);return settle(()=>{el!.dispatchEvent(new window.Event('click',{bubbles:true}));});};
const social=/Kết nối bạn bè|Nhóm của (?:bạn|tôi)|Quản lý bạn bè|Mã kết nối|Chia sẻ trang cá nhân|Xem & chia sẻ|Kể chuyện (?:về|đầu tiên)|Viết một bài|bạn muốn kể|Bình luận|bình luận|cảm xúc/;
/** Bản “Túi mù” có đúng một nút nhắc tới cộng đồng: túi Góc cộng đồng trên kệ, mở ra trang trống. */
const storyBag=(el:Element)=>el.classList.contains('eb-item')&&el.getAttribute('aria-label')===`Góc cộng đồng, ${LOCKED_LABEL}`;
const clean=(where:string)=>{
 const buttons=[...document.querySelectorAll('button,a')],names=buttons.filter(el=>!storyBag(el)).map(el=>(el.getAttribute('aria-label')||'')+' '+(el.textContent||''));assert.ok(buttons.length-names.length<=1,where);
 for(const name of names){assert.doesNotMatch(name,social,where+': còn nút '+name);assert.doesNotMatch(name,/Góc cộng đồng/,where+': ô đang khoá không được là nút');assert.ok(!name.includes(LOCKED_LABEL),where+': ô đang khoá không được là nút');}
 assert.equal(document.querySelectorAll('[role="dialog"]').length,0,where+': không tự mở hộp thoại nào');
 assert.doesNotMatch(screen(),/[Mm]ini ?game|[Tt]rò chơi|Bóp bong bóng|Ghép đôi/,where+': còn chữ về trò chơi');
};

for(const design of ['tui-mu','canh-cua'] as ExploreDesign[])for(member of [false,true]){
 const bags=design==='tui-mu',home=bags?/Hôm nay mở được gì\?/:/Bạn muốn làm gì lúc này/,who=design+', '+(member?'đã đăng nhập':'khách');document.body.innerHTML='<div id="root"></div>';calls=[];
 const root=createRoot(document.querySelector('#root')!);const opened:unknown[]=[];let launch:ExploreLaunch|null=null,tab:ProfileTab|null=null,watching=false;
 function Presence(){useCommunityActivity(true);return <CommunityActivityTracker enabled/>;}
 function Stage(){useAccount();return <><div hidden={!!tab}><WithTitleBar>{onRoom=><HomeExplore active={!tab} ready onOpen={noop} onRoom={onRoom} embedded launch={launch}/>}</WithTitleBar></div>{tab&&<ProfileHome identity={{name:'Người A',bio:'',location:'',avatar:'',avatarFrame:'none',cover:'aura'}} captures={[]} completedTasks={[]} focusArea="Nhà cửa" timeBudget="15 phút" supportStyle="Nhẹ" tab={tab} onTab={noop} onEdit={noop} onFrames={noop} frameEntry={{current:null}} onCollections={noop} onSaved={noop} onCapture={noop} onOpenTasks={noop} onPreferences={noop} onOpenCommunity={value=>{opened.push(value);}} onOpenModelTool={noop}/>}{watching&&<Presence/>}</>;}
 const draw=()=>settle(()=>root.render(<ExploreDesignPin.Provider value={design}><AccountProvider><ExploreDraftProvider><Stage/></ExploreDraftProvider></AccountProvider></ExploreDesignPin.Provider>));
 await draw();
 assert.match(screen(),home);
 if(bags){
  const shelf=[...document.querySelectorAll('.eb-item')],names=shelf.map(el=>el.getAttribute('aria-label')||el.querySelector('img')!.getAttribute('alt'));
  assert.deepEqual(names.map(name=>name!.split(',')[0]),['Đọc','Xem','Nghe','Chơi','Góc cộng đồng','Đã lưu']);assert.ok(shelf.every(el=>el.tagName==='BUTTON'),'túi nào cũng bấm được');
  for(const [index,label] of [[3,PLAY_LABEL],[4,LOCKED_LABEL]] as const){const caption=shelf[index].querySelector('small')!;assert.equal(caption.textContent,label);assert.equal(caption.firstElementChild!.tagName.toLowerCase(),'svg','ổ khoá nằm bên trái nhãn');}
  // Xé túi Hôm nay: nhận một món có thật, mở đúng món đó; xé túi khác thì ra món khác.
  const look=()=>document.querySelector('.eb-bag')!.getAttribute('data-look')!,looks=[look()];assert.equal(looks[0],'today','túi đầu tiên giữ màu cam');
  document.documentElement.dataset.reduceMotion='true';await press('Xé túi Hôm nay');await settle();assert.equal(look(),looks[0],'túi đã xé cùng màu với túi còn kín');assert.match(screen(),/Mở được rồi nè!Bạn mở trúng (?:một|năm) /);const first=document.querySelector('.eb-found strong')!.textContent!;
  assert.ok(document.querySelector('.eb-top [role="status"]')!.textContent!.endsWith(first));assert.ok(button(' ngay: '+first));clean(who+', đã xé túi');
  await press('Xé túi khác');assert.match(screen(),home);looks.push(look());await press('Xé túi Hôm nay');await settle();assert.notEqual(document.querySelector('.eb-found strong')!.textContent,first);await press('Xé túi khác');looks.push(look());delete document.documentElement.dataset.reduceMotion;
  assert.equal(new Set(looks).size,3,'mỗi lần xé túi khác là một màu khác: '+looks);assert.ok([...document.querySelectorAll('.eb-bag img')].every(img=>img.getAttribute('src')===`/explore-bags/${look()}.webp`));
  // Túi Góc cộng đồng mở được, bên trong trống như túi Chơi: không bảng tin, không ô viết bài, không hỏi máy chủ gì thêm.
  const asked=calls.length;await settle(()=>{shelf[4].dispatchEvent(new window.Event('click',{bubbles:true}));});assert.equal(document.querySelector('.eb')!.getAttribute('data-room'),'story');
  assert.ok(screen().includes(LOCKED_LABEL+'Góc cộng đồngKể và nghe chuyện ở riêng'),'nhãn mép trái ghi chữ đang khoá');assert.equal(document.querySelectorAll('.eb-room button').length,0,'nút quay lại nằm ở thanh tiêu đề');
  assert.ok(screen().includes('Túi này còn niêm phongGóc cộng đồng '+LOCKED_LABEL.toLocaleLowerCase('vi-VN')));assert.deepEqual([...document.querySelectorAll('.eb-item')].map(el=>el.getAttribute('aria-label')!.split(',')[0]),['Đọc','Xem','Nghe']);
  assert.equal(document.querySelectorAll('.ex-feed,.ex-composer,.eb-social,[role="alert"]').length,0);assert.equal(calls.length,asked);clean(who+', túi Góc cộng đồng');await press('Quay lại');assert.match(screen(),home);
 }else{
  assert.match(screen(),/Góc cộng đồng/);assert.ok(screen().includes(LOCKED_LABEL));for(const door of ['Đọc','Xem','Nghe','Chơi'])assert.ok(button(door)?.querySelector('.ex-door-arrow'),door+' bấm được và có nút chuyển');
  const play=button('Chơi')!,story=document.querySelector('.ex-door-story')!,status=[...story.querySelector('.ex-door-status')!.children];
 assert.equal(play.textContent,'Chơi'+PLAY_LABEL,'ô Chơi chỉ có tên ô và chữ chưa mở');assert.equal(play.querySelector('img')!.getAttribute('src'),'/assets/play-kite.webp');
  assert.notEqual(story.tagName,'BUTTON');assert.ok(status[0].classList.contains('ex-door-face-empty')&&status[0].querySelector('svg'),'biểu tượng nằm bên trái nhãn');assert.equal(status[1].textContent,LOCKED_LABEL);
 }
 clean(who+', Bảng tin');
 // Lối tắt, câu trả lời cũ của Cò Vàng hay liên kết cũ đều chỉ về đầu Bảng tin.
 for(const [nonce,wanted] of ([{filter:'community'},{filter:'friends',connect:true},{groups:true,groupId:other},{filter:'community',compose:true},{postId:other}] as Omit<ExploreLaunch,'nonce'>[]).entries()){
  launch={nonce:nonce+1,...wanted};await draw();assert.match(screen(),home,JSON.stringify(wanted));clean(who+', mở '+JSON.stringify(wanted));
 }
 // Các phần đọc, xem, nghe, chủ đề và Đã lưu vẫn mở được.
 // Nhãn mép trái có hai phần: một câu trọn cho trình đọc màn hình, rồi con số và chữ hai dòng nhìn thấy trên màn hình.
 for(const [index,[filter,title]] of ((bags?[['read',`${bagsOf('read').length} bài viết ngắn${bagsOf('read').length}bài viếtngắnTúi ĐọcĐọc vài phút, dùng liền`],['videos',`${bagsOf('watch').length} video mẹo hay${bagsOf('watch').length}videomẹo hayTúi XemXem rồi làm theo cho dễ`],['podcasts',`${bagsOf('listen').length} tập podcast${bagsOf('listen').length}tậppodcastTúi NgheNghe lúc làm việc nhà`]]:[['read','Bài viết ngắn, đọc vài phút là xong'],['videos','Mẹo hay, xem trong vài phút'],['podcasts','Chậm lại một nhịp để lắng nghe']]) as ['read'|'videos'|'podcasts',string][]).entries()){launch={nonce:20+index,filter};await draw();assert.match(screen(),new RegExp(title));clean(who+', '+filter);await press('Quay lại');}
 await press('Chơi');assert.ok(screen().includes((bags?'Túi này còn niêm phongPhần Chơi ':'Phần này ')+PLAY_LABEL.toLocaleLowerCase('vi-VN')));assert.equal(button('Chơi'),undefined);clean(who+', Chơi');
 assert.deepEqual([...document.querySelectorAll(bags?'.eb-item':'.ex-mini-door')].map(el=>(el.getAttribute('aria-label')||el.textContent)!.split(',')[0]),['Đọc','Xem','Nghe'],'trang Chơi dẫn sang ba ô đang có nội dung');
 await press('Xem');assert.match(screen(),bags?/(\d+) video mẹo hay\1videomẹo hayTúi Xem/:/Mẹo hay, xem trong vài phút/);clean(who+', từ Chơi sang Xem');await press('Quay lại');assert.match(screen(),home);
 // Chủ đề nào cũng mở được khi đang khoá, kể cả Ở ghép, và chỉ có nội dung biên tập, không có bài của ai.
 for(const topic of ['Bữa ăn','Ở ghép']){const reads=bagsAbout(topic).filter(item=>item.kind==='read').length;await press(topic);assert.match(screen(),bags?new RegExp(`Trong túi còn ${reads-1} món`):/Đọc nhanh/);assert.doesNotMatch(screen(),new RegExp('Chuyện về '+topic));clean(who+', '+topic);await press('Quay lại');}
 await press(bags?'Đã lưu, ':'Bộ sưu tập đã lưu');assert.match(screen(),member?bags?/Bên trong có gì/:/Bài viết đã lưu/:/Giữ lại điều bạn thích/);clean(who+', Đã lưu');
 assert.deepEqual([...new Set(calls)].sort(),member?['GET /feed?scope=all','GET /feed?scope=saved']:[],who+': Khám phá chỉ hỏi dấu lưu của chính mình');
 // Trang Tôi: còn khoảnh khắc và hồ sơ riêng, không còn bạn bè, nhóm, mã kết nối, chia sẻ và bình luận.
 for(tab of ['posts','about'] as const){
  await draw();assert.ok(screen().includes('Bạn bè và nhóm'+LOCKED_LABEL));assert.match(screen(),/Chỉ mình bạn xem được/);assert.doesNotMatch(screen(),/ABCDEF123456/);
  if(member&&tab==='posts')assert.match(screen(),/Góc nhà hôm nay/);
  for(const el of document.querySelectorAll('.ps-space button'))assert.doesNotMatch((el.getAttribute('aria-label')||'')+' '+(el.textContent||''),social);
 }
 assert.deepEqual(opened,[]);
 // Không gửi, không hỏi trạng thái hoạt động.
 watching=true;const before=calls.length;await draw();await settle(()=>{document.dispatchEvent(new window.Event('visibilitychange'));});
 assert.deepEqual(calls.slice(before).filter(call=>!call.includes('scope=')&&call!=='GET /avatar'),[],who+': không gọi /activity');
 for(const call of calls)assert.match(call,/^GET \/(?:feed\?scope=(?:all|saved|mine)|avatar$)/,call);
 await settle(()=>root.unmount());
}
// Chọn người xem: chỉ “Chỉ mình tôi”; bài đã chia sẻ từ trước giữ được lựa chọn cũ. Trang /u/… không hiện dữ liệu của ai.
document.body.innerHTML='<div id="root"></div>';
for(const [value,open] of [['private',['Chỉ mình tôi']],['community',['Chỉ mình tôi','Công khai']]] as const){
 const root=createRoot(document.querySelector('#root')!);await settle(()=>root.render(<AudiencePicker value={value} onChange={noop}/>));
 assert.deepEqual([...document.querySelectorAll('button')].filter(el=>!el.hasAttribute('disabled')).map(el=>el.textContent),open);await settle(()=>root.unmount());
}
const shared=createRoot(document.querySelector('#root')!);await settle(()=>shared.render(<PublicProfileSoon/>));
assert.ok(screen().includes('Trang cá nhân chia sẻ '+lockedText));assert.equal(document.querySelector('.ps-public-link')!.getAttribute('href'),'/');await settle(()=>shared.unmount());
console.log('PASS: Khám phá, Tôi, trang chia sẻ và chọn người xem khi cộng đồng đang khoá, với khách và người đã đăng nhập.');

'use client';
import {useCallback,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {BookOpen,Compass,Library} from 'lucide-react';
import {HomeExplore,type ExploreLaunch,type RoomBack} from './home-explore';
import {ExploreSearch,SEARCH_START,type ExploreSearchState} from './explore-search';
import {LibraryShelf} from './library-shelf';
import {useAppTool} from './use-app-tool';
import type {StepGuide} from './explore-topic';
import type {SearchEntry} from '../lib/explore-search';
import {bagsOn} from '../lib/explore-bags';
import {checkExploreDesign,ExploreDesignPin,useExploreDesign} from '../lib/explore-design-live';
import {dayKey} from '../lib/habits';
import {LIBRARY,libraryArticle} from '../content/library-articles';

type Tab='feed'|'guides'|'library';
export function ExploreWorkspace({ready,active,onOpen,selected,onSelect,guides,guideLibrary,library,launch,onLibraryBack}:{ready:boolean;active:boolean;onOpen:(id:string)=>void;selected:string|null;onSelect:(id:string|null)=>void;/** Các bài Cẩm nang đang phát hành. Trang xem thử không có. */guides?:readonly StepGuide[];guideLibrary:ReactNode;/** Thay cho Thư viện thật ở trang xem thử. */library?:ReactNode;launch?:ExploreLaunch|null;onLibraryBack?:(back:(()=>void)|null,label?:string)=>void}) {
  const [view,setView]=useState<Tab>(selected?'guides':'feed'),root=useRef<HTMLDivElement>(null);
  // Bài Thư viện hay Cẩm nang mở từ một túi hoặc từ ô tìm nằm đè lên chỗ đang xem: nút quay lại đưa về đúng chỗ đó, không về danh sách của Thư viện hay Cẩm nang.
  const [article,setArticle]=useState<string|null>(null),[borrowed,setBorrowed]=useState(false),[from,setFrom]=useState<'bag'|'link'|'list'>('bag'),keptTop=useRef<number|null>(null);
  // Bài đang đọc lúc bấm nút tìm ở thanh tiêu đề: đóng ô tìm thì mở lại đúng bài đó, đúng dòng đang đọc.
  const reader=useRef<string|null>(null),under=useRef<{article:string|null;from:'bag'|'link'|'list';guide:string|null;borrowed:boolean;kept:number|null}|null>(null),noteReader=useCallback((id:string|null)=>{reader.current=id;},[]);
  const [search,setSearch]=useState<ExploreSearchState|null>(null),[pick,setPick]=useState<{id:string;nonce:number}|null>(null),field=useRef<HTMLInputElement>(null),searchTop=useRef(0),[today]=useState(()=>dayKey(new Date()));
  // Bản thiết kế người quản trị đang chọn (Quản trị nội dung, mục Trang Khám phá); hỏi lại máy chủ mỗi lần mở trang. Trang xem thử đã ghim một bản thì không hỏi.
  const design=useExploreDesign(),pinned=!!useContext(ExploreDesignPin);
  useEffect(()=>{if(active&&!pinned)void checkExploreDesign();},[active,pinned]);
  useEffect(()=>{if(selected&&!borrowed){setView('guides');setArticle(null);setSearch(null);}if(!selected&&borrowed)setBorrowed(false);},[selected]);
  // While a library article is open the top bar's back button closes it, so the workspace switch steps aside.
  const [reading,setReading]=useState(false);
  // Cách quay lại của túi đang mở: nút nằm ở thanh tiêu đề, bên phải nút Màn hình chính, cùng chỗ với nút quay lại lúc đọc bài Thư viện hay Cẩm nang.
  const [room,setRoom]=useState<RoomBack|null>(null);
  const screen=article?'library':selected&&(borrowed||view==='guides')?'guides':search?'search':view;
  const scroller=()=>root.current?.closest<HTMLElement>('.mini-app-scroll')||null;
  const leave=()=>{keptTop.current=scroller()?.scrollTop||0;},label=search?'Trở về kết quả tìm':from==='link'?'Về Khám phá':from==='list'?undefined:'Trở về túi đang xem';
  const openArticle=(id:string)=>{leave();setFrom('bag');setArticle(id);},openGuide=(id:string)=>{leave();setFrom('bag');setBorrowed(true);onSelect(id);};
  useEffect(()=>{if(!launch)return;const wanted=launch.articleId&&libraryArticle(launch.articleId)?.id||null;under.current=null;setView('feed');setArticle(wanted);setFrom(wanted?'link':'bag');setSearch(launch.search?{...SEARCH_START,query:launch.search}:null);},[launch?.nonce]);
  const registerReader=useCallback((back:(()=>void)|null)=>{setReading(!!back);if(back&&article)onLibraryBack?.(()=>setArticle(null),label);else onLibraryBack?.(back);},[onLibraryBack,article,label]);
  useEffect(()=>{if(!selected||!borrowed)return;onLibraryBack?.(()=>onSelect(null),label);return()=>onLibraryBack?.(null);},[selected,borrowed,label,onLibraryBack]);
  useEffect(()=>{if(screen!=='feed'||!room)return;onLibraryBack?.(room.back,room.label);return()=>onLibraryBack?.(null);},[screen,room,onLibraryBack]);
  useLayoutEffect(()=>{if(screen!=='feed'&&screen!=='search'||keptTop.current===null)return;const box=scroller();if(box)box.scrollTop=keptTop.current;keptTop.current=null;},[screen]);
  // iPhone chỉ mở bàn phím khi ô nhận chữ ngay trong cú chạm, nên vẽ ô tìm xong là chọn ô liền.
  // Đang ở ô tìm, hay đang đọc một bài mở từ kết quả tìm, thì chỉ đưa ô chữ lên lại, chữ đã gõ còn nguyên.
  const openSearch=()=>{
    const box=scroller(),fresh=!search;
    if(fresh){searchTop.current=box?.scrollTop||0;under.current={article:screen==='library'?reader.current||article:null,from:screen==='library'&&!article?'list':from,guide:screen==='guides'?selected:null,borrowed,kept:keptTop.current};}
    keptTop.current=null;flushSync(()=>{setArticle(null);if(selected)onSelect(null);if(fresh)setSearch(SEARCH_START);});
    if(box)box.scrollTop=0;field.current?.focus({preventScroll:true});
  };
  useAppTool('explore',tool=>{if(tool==='search')openSearch();});
  const closeSearch=(tab?:Tab)=>{
    const back=tab?null:under.current;under.current=null;keptTop.current=null;
    flushSync(()=>{setSearch(null);if(tab)setView(tab);if(back?.article){setFrom(back.from);setReading(true);setArticle(back.article);}else if(back?.guide){setBorrowed(back.borrowed);onSelect(back.guide);}});
    if(back?.article||back?.guide)keptTop.current=back.kept;
    const box=scroller();if(box)box.scrollTop=searchTop.current;
  };
  const openFound=(entry:SearchEntry)=>{field.current?.blur();if(entry.kind==='steps')openGuide(entry.id);else if(entry.kind==='read')openArticle(entry.id);else setPick(old=>({id:entry.id,nonce:(old?.nonce||0)+1}));};
  // Đổi chữ hay đổi loại thì xem lại từ món đầu; bày thêm thì đứng yên.
  const changeSearch=(next:ExploreSearchState)=>{if(!next.shown){const box=scroller();if(box)box.scrollTop=0;}setSearch(next);};
  const go=(tab:Tab)=>{if(tab!=='guides')onSelect(null);setArticle(null);setView(tab);};
  // Bản “Túi mù” ghi số món đang bày cạnh tên từng mục; bản “Năm cánh cửa” giữ biểu tượng.
  const tabs=[{tab:'feed',name:'Bảng tin',Icon:Compass,count:bagsOn(today).length,unit:'món'},{tab:'guides',name:'Cẩm nang',Icon:BookOpen,count:guides?.length||0,unit:'hướng dẫn'},{tab:'library',name:'Thư viện',Icon:Library,count:LIBRARY.length,unit:'bài'}] as const;
  return <div className="mini-app-content explore-workspace" data-design={design} data-view={screen==='search'?'feed':screen} ref={root}>
    <nav className="explore-workspace-switch" aria-label="Không gian Khám phá" hidden={screen==='search'||(screen==='library'&&reading)||(screen==='guides'&&!!selected)}>
      {tabs.map(({tab,name,Icon,count,unit})=>design==='tui-mu'?<button key={tab} aria-pressed={screen===tab} aria-label={count?`${name}, ${count} ${unit}`:undefined} onClick={()=>go(tab)}><span>{name}</span>{!!count&&<sup aria-hidden="true">{count}</sup>}</button>:<button key={tab} aria-pressed={screen===tab} onClick={()=>go(tab)}><Icon size={18}/>{name}</button>)}
    </nav>
    {search&&<div hidden={screen!=='search'}><ExploreSearch today={today} guides={library?undefined:guides} state={search} field={field} onState={changeSearch} onClose={()=>closeSearch()} onOpen={openFound}/></div>}
    <div hidden={screen!=='feed'}><HomeExplore active={active&&(screen==='feed'||screen==='search')} covered={screen==='search'} ready={ready} onOpen={onOpen} onArticle={library?undefined:openArticle} guides={guides} onGuide={library?undefined:openGuide} pick={pick} onShow={()=>{if(search)closeSearch('feed');}} onRoom={setRoom} embedded launch={launch}/></div>
    {screen==='guides'&&guideLibrary}
    {screen==='library'&&(library??<LibraryShelf key={article||'all'} onOpen={onOpen} focusId={article} onBackChange={registerReader} onReading={noteReader}/>)}
  </div>;
}

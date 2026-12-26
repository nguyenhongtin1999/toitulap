'use client';
import {useCallback,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {BookOpen,Compass,Library,Search} from 'lucide-react';
import {HomeExplore,type ExploreLaunch} from './home-explore';
import {ExploreSearch,SEARCH_START,type ExploreSearchState} from './explore-search';
import {LibraryShelf} from './library-shelf';
import type {StepGuide} from './explore-topic';
import type {SearchEntry} from '../lib/explore-search';
import {checkExploreDesign,ExploreDesignPin,useExploreDesign} from '../lib/explore-design-live';
import {dayKey} from '../lib/habits';
import {libraryArticle} from '../content/library-articles';

type Tab='feed'|'guides'|'library';
export function ExploreWorkspace({ready,active,onOpen,selected,onSelect,guides,guideLibrary,library,launch,onLibraryBack}:{ready:boolean;active:boolean;onOpen:(id:string)=>void;selected:string|null;onSelect:(id:string|null)=>void;/** Các bài Cẩm nang đang phát hành. Trang xem thử không có. */guides?:readonly StepGuide[];guideLibrary:ReactNode;/** Thay cho Thư viện thật ở trang xem thử. */library?:ReactNode;launch?:ExploreLaunch|null;onLibraryBack?:(back:(()=>void)|null,label?:string)=>void}) {
  const [view,setView]=useState<Tab>(selected?'guides':'feed'),root=useRef<HTMLDivElement>(null);
  // Bài Thư viện hay Cẩm nang mở từ một túi hoặc từ ô tìm nằm đè lên chỗ đang xem: nút quay lại đưa về đúng chỗ đó, không về danh sách của Thư viện hay Cẩm nang.
  const [article,setArticle]=useState<string|null>(null),[borrowed,setBorrowed]=useState(false),[direct,setDirect]=useState(false),keptTop=useRef<number|null>(null);
  const [search,setSearch]=useState<ExploreSearchState|null>(null),[pick,setPick]=useState<{id:string;nonce:number}|null>(null),field=useRef<HTMLInputElement>(null),searchTop=useRef(0),[today]=useState(()=>dayKey(new Date()));
  // Bản thiết kế người quản trị đang chọn (Quản trị nội dung, mục Trang Khám phá); hỏi lại máy chủ mỗi lần mở trang. Trang xem thử đã ghim một bản thì không hỏi.
  const design=useExploreDesign(),pinned=!!useContext(ExploreDesignPin);
  useEffect(()=>{if(active&&!pinned)void checkExploreDesign();},[active,pinned]);
  useEffect(()=>{if(selected&&!borrowed){setView('guides');setArticle(null);setSearch(null);}if(!selected&&borrowed)setBorrowed(false);},[selected]);
  // While a library article is open the top bar's back button closes it, so the workspace switch steps aside.
  const [reading,setReading]=useState(false);
  const screen=article?'library':selected&&(borrowed||view==='guides')?'guides':search?'search':view;
  const scroller=()=>root.current?.closest<HTMLElement>('.mini-app-scroll')||null;
  const leave=()=>{keptTop.current=scroller()?.scrollTop||0;},label=search?'Trở về kết quả tìm':direct?'Về Khám phá':'Trở về túi đang xem';
  const openArticle=(id:string)=>{leave();setDirect(false);setArticle(id);},openGuide=(id:string)=>{leave();setBorrowed(true);onSelect(id);};
  useEffect(()=>{if(!launch)return;const wanted=launch.articleId&&libraryArticle(launch.articleId)?.id||null;setView('feed');setArticle(wanted);setDirect(!!wanted);setSearch(launch.search?{...SEARCH_START,query:launch.search}:null);},[launch?.nonce]);
  const registerReader=useCallback((back:(()=>void)|null)=>{setReading(!!back);if(back&&article)onLibraryBack?.(()=>setArticle(null),label);else onLibraryBack?.(back);},[onLibraryBack,article,label]);
  useEffect(()=>{if(!selected||!borrowed)return;onLibraryBack?.(()=>onSelect(null),label);return()=>onLibraryBack?.(null);},[selected,borrowed,label,onLibraryBack]);
  useLayoutEffect(()=>{if(screen!=='feed'&&screen!=='search'||keptTop.current===null)return;const box=scroller();if(box)box.scrollTop=keptTop.current;keptTop.current=null;},[screen]);
  // iPhone chỉ mở bàn phím khi ô nhận chữ ngay trong cú chạm, nên vẽ ô tìm xong là chọn ô liền.
  const openSearch=()=>{const box=scroller();searchTop.current=box?.scrollTop||0;flushSync(()=>setSearch(SEARCH_START));if(box)box.scrollTop=0;field.current?.focus({preventScroll:true});};
  const closeSearch=(tab?:Tab)=>{flushSync(()=>{setSearch(null);if(tab)setView(tab);});const box=scroller();if(box)box.scrollTop=searchTop.current;};
  const openFound=(entry:SearchEntry)=>{field.current?.blur();if(entry.kind==='steps')openGuide(entry.id);else if(entry.kind==='read')openArticle(entry.id);else setPick(old=>({id:entry.id,nonce:(old?.nonce||0)+1}));};
  // Đổi chữ hay đổi loại thì xem lại từ món đầu; bày thêm thì đứng yên.
  const changeSearch=(next:ExploreSearchState)=>{if(!next.shown){const box=scroller();if(box)box.scrollTop=0;}setSearch(next);};
  const go=(tab:Tab)=>{if(tab!=='guides')onSelect(null);setArticle(null);setView(tab);};
  return <div className="mini-app-content explore-workspace" data-design={design} data-view={screen==='search'?'feed':screen} ref={root}>
    <nav className="explore-workspace-switch" aria-label="Không gian Khám phá" hidden={screen==='search'||(screen==='library'&&reading)||(screen==='guides'&&!!selected)}>
      <button aria-pressed={screen==='feed'} onClick={()=>go('feed')}><Compass size={18}/>Bảng tin</button>
      <button aria-pressed={screen==='guides'} onClick={()=>go('guides')}><BookOpen size={18}/>Cẩm nang</button>
      <button aria-pressed={screen==='library'} onClick={()=>go('library')}><Library size={18}/>Thư viện</button>
      {design==='tui-mu'&&<button className="ks-open" aria-label="Tìm trong Khám phá" onClick={openSearch}><Search size={20} strokeWidth={2.5} aria-hidden="true"/></button>}
    </nav>
    {search&&<div hidden={screen!=='search'}><ExploreSearch today={today} guides={library?undefined:guides} state={search} field={field} onState={changeSearch} onClose={()=>closeSearch()} onOpen={openFound}/></div>}
    <div hidden={screen!=='feed'}><HomeExplore active={active&&(screen==='feed'||screen==='search')} ready={ready} onOpen={onOpen} onArticle={library?undefined:openArticle} guides={guides} onGuide={library?undefined:openGuide} pick={pick} onShow={()=>{if(search)closeSearch('feed');}} embedded launch={launch}/></div>
    {screen==='guides'&&guideLibrary}
    {screen==='library'&&(library??<LibraryShelf key={article||'all'} onOpen={onOpen} focusId={article} onBackChange={registerReader}/>)}
  </div>;
}

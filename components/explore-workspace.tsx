'use client';
import {useCallback,useContext,useEffect,useLayoutEffect,useRef,useState,type ReactNode} from 'react';
import {BookOpen,Compass,Library} from 'lucide-react';
import {HomeExplore,type ExploreLaunch} from './home-explore';
import {LibraryShelf} from './library-shelf';
import {checkExploreDesign,ExploreDesignPin,useExploreDesign} from '../lib/explore-design-live';

export function ExploreWorkspace({ready,active,onOpen,selected,onSelect,guideLibrary,library,launch,onLibraryBack}:{ready:boolean;active:boolean;onOpen:(id:string)=>void;selected:string|null;onSelect:(id:string|null)=>void;guideLibrary:ReactNode;/** Thay cho Thư viện thật ở trang xem thử. */library?:ReactNode;launch?:ExploreLaunch|null;onLibraryBack?:(back:(()=>void)|null,label?:string)=>void}) {
  const [view,setView]=useState<'feed'|'guides'|'library'>(selected?'guides':'feed');
  // Bài mở từ một túi trên Bảng tin: nút quay lại đưa về đúng chỗ đang xem trong túi đó, không về danh sách của Thư viện.
  const [article,setArticle]=useState<string|null>(null),root=useRef<HTMLDivElement>(null),feedTop=useRef<number|null>(null);
  // Bản thiết kế người quản trị đang chọn (Quản trị nội dung, mục Trang Khám phá); hỏi lại máy chủ mỗi lần mở trang. Trang xem thử đã ghim một bản thì không hỏi.
  const design=useExploreDesign(),pinned=!!useContext(ExploreDesignPin);
  useEffect(()=>{if(active&&!pinned)void checkExploreDesign();},[active,pinned]);
  useEffect(()=>{if(selected)setView('guides');},[selected]);
  useEffect(()=>{if(launch){setView('feed');setArticle(null);}},[launch?.nonce]);
  // While a library article is open the top bar's back button closes it, so the workspace switch steps aside.
  const [reading,setReading]=useState(false);
  const scroller=()=>root.current?.closest<HTMLElement>('.mini-app-scroll')||null;
  const openArticle=(id:string)=>{feedTop.current=scroller()?.scrollTop||0;setArticle(id);setView('library');};
  const registerReader=useCallback((back:(()=>void)|null)=>{setReading(!!back);if(back&&article)onLibraryBack?.(()=>{setArticle(null);setView('feed');},'Trở về túi đang xem');else onLibraryBack?.(back);},[onLibraryBack,article]);
  useLayoutEffect(()=>{if(view!=='feed'||article||feedTop.current===null)return;const box=scroller();if(box)box.scrollTop=feedTop.current;feedTop.current=null;},[view,article]);
  return <div className="mini-app-content explore-workspace" data-design={design} data-view={view} ref={root}>
    <nav className="explore-workspace-switch" aria-label="Không gian Khám phá" hidden={(view==='library'&&reading)||(view==='guides'&&!!selected)}>
      <button aria-pressed={view==='feed'} onClick={()=>{onSelect(null);setView('feed');}}><Compass size={18}/>Bảng tin</button>
      <button aria-pressed={view==='guides'} onClick={()=>setView('guides')}><BookOpen size={18}/>Cẩm nang</button>
      <button aria-pressed={view==='library'} onClick={()=>{onSelect(null);setArticle(null);setView('library');}}><Library size={18}/>Thư viện</button>
    </nav>
    <div hidden={view!=='feed'}><HomeExplore active={active&&view==='feed'} ready={ready} onOpen={onOpen} onArticle={library?undefined:openArticle} embedded launch={launch}/></div>
    {view==='guides'&&guideLibrary}
    {view==='library'&&(library??<LibraryShelf key={article||'all'} onOpen={onOpen} focusId={article} onBackChange={registerReader}/>)}
  </div>;
}

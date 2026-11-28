'use client';
import {useEffect,useState,type ReactNode} from 'react';
import {BookOpen,Compass} from 'lucide-react';
import {HomeExplore,type ExploreLaunch} from './home-explore';

export function ExploreWorkspace({ready,active,onOpen,selected,onSelect,guideLibrary,launch}:{ready:boolean;active:boolean;onOpen:(id:string)=>void;selected:string|null;onSelect:(id:string|null)=>void;guideLibrary:ReactNode;launch?:ExploreLaunch|null}) {
  const [view,setView]=useState<'feed'|'guides'>(selected?'guides':'feed');
  useEffect(()=>{if(selected)setView('guides');},[selected]);
  useEffect(()=>{if(launch)setView('feed');},[launch?.nonce]);
  return <div className="mini-app-content explore-workspace">
    <nav className="explore-workspace-switch" aria-label="Không gian Khám phá">
      <button aria-pressed={view==='feed'} onClick={()=>{onSelect(null);setView('feed');}}><Compass size={18}/>Bảng tin</button>
      <button aria-pressed={view==='guides'} onClick={()=>setView('guides')}><BookOpen size={18}/>Cẩm nang</button>
    </nav>
    <div hidden={view!=='feed'}><HomeExplore active={active&&view==='feed'} ready={ready} onOpen={onOpen} embedded launch={launch}/></div>
    {view==='guides'&&guideLibrary}
  </div>;
}

import {ArrowUpRight,ArrowRight,BookOpen} from 'lucide-react';
import {WALLET_APPS,type WalletTool,type WalletGuide} from '../content/wallet-guides';
import {WalletIllustration,WalletSticker} from './wallet-genz-art';

export function WalletGenZHeading({id}:{id:WalletTool}){
 const app=WALLET_APPS.find(item=>item.id===id)!;
 return <section className={'wallet-app-heading wallet-genz-heading heading-'+id}><div><span className="wallet-genz-tag">{app.eyebrow}</span><h2>{app.title}</h2><p>{app.note}</p></div><div className="wallet-genz-heading-art"><WalletIllustration id={id}/></div></section>;
}

export function WalletGenZTools({onNavigate}:{onNavigate:(id:WalletTool)=>void}){
 const main=WALLET_APPS.filter(app=>['budget','cash','bill','fund'].includes(app.id)),more=WALLET_APPS.filter(app=>!main.includes(app));
 return <section className="wallet-genz-tools"><div className="wallet-os-section"><h3>Công cụ của bạn</h3><span>Mở đúng việc đang cần</span></div><nav className="wallet-genz-tool-grid" aria-label="Công cụ chính trong Ví">{main.map(app=><button type="button" key={app.id} data-wallet-tool={app.id} aria-label={'Mở '+app.title+' · '+app.note} onClick={()=>onNavigate(app.id)}><span className="wallet-genz-tool-art"><WalletIllustration id={app.id}/><ArrowUpRight size={17}/></span><span className="wallet-genz-tool-copy"><strong>{app.title}</strong><small>{app.note}</small></span></button>)}</nav><nav className="wallet-genz-mini-apps" aria-label="Thêm công cụ trong Ví">{more.map(app=><button type="button" key={app.id} aria-label={'Mở '+app.title+' · '+app.note} onClick={()=>onNavigate(app.id)}><WalletIllustration id={app.id}/><span>{app.title}</span></button>)}</nav></section>;
}

export function WalletGenZGuides({guides,onOpen,compact=false}:{guides:WalletGuide[];onOpen:(guide:WalletGuide)=>void;compact?:boolean}){
 return <div className={'wallet-genz-guides'+(compact?' is-compact':'')}>{guides.map((guide,index)=><button type="button" key={guide.id} className="wallet-genz-guide-card" data-wallet-topic={guide.app} aria-label={'Xem hướng dẫn '+guide.title} onClick={()=>onOpen(guide)}><div className="wallet-genz-guide-top"><span>{WALLET_APPS.find(app=>app.id===guide.app)!.title}</span><span>{guide.steps.length} bước<ArrowUpRight size={14}/></span></div><div className="wallet-genz-guide-focus"><WalletIllustration id={guide.app}/><span><strong>{guide.title}</strong><small>{guide.note}</small></span></div>{compact&&index===0&&<span className="wallet-genz-guide-link">Bắt đầu từ ghi chép của bạn<ArrowRight size={15}/></span>}</button>)}</div>;
}

export function WalletGenZGuideCover({guide}:{guide:WalletGuide}){
 return <div className="wallet-genz-guide-cover" data-wallet-topic={guide.app}><div><span className="wallet-genz-tag"><BookOpen size={13}/>SỔ TAY · {guide.steps.length} BƯỚC</span><p>{guide.note}</p></div><WalletSticker id={guide.app}/></div>;
}

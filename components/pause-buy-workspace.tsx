'use client';
import {WalletPurchaseImpact} from './wallet-purchase-impact';
import {WishQuickAdd} from './wish-list';
import {useEffect,useState} from 'react';
import {BookmarkPlus,Check,RotateCcw} from 'lucide-react';
import {useLife,LifeSaveStatus} from './life-workspace';
import {AmountInput,WorkspaceAlert,WorkspaceFooter} from './everyday-shared';
import {PauseBuyCover,PauseBuyResults,PauseBuyQuestions} from './pause-buy-genz';
import {WalletIllustration} from './wallet-genz-art';
import {appStorage} from '../lib/app-storage';
import {readAmount} from '../lib/everyday-math.mjs';
import {money,uid,type Finance} from '../lib/everyday';

type Compare=Finance['compare'];
const sameCompare=(a:Compare,b:Compare)=>a.title===b.title&&a.price===b.price&&a.dayCost===b.dayCost&&a.mealCost===b.mealCost;

export function PauseBuyWorkspace({notify,onOpenBudget,onOpenWish}:{notify:(message:string)=>void;onOpenBudget?:()=>void;onOpenWish?:()=>void}){
 const life=useLife(),finance=life.values.finance;
 const [pending,setPending]=useState<{before:Compare;value:Compare}|null>(null),[error,setError]=useState(''),[receipt,setReceipt]=useState(''),[legacy,setLegacy]=useState<{title:string;price:string}|null>(null);
 useEffect(()=>{try{const old=JSON.parse(appStorage.getItem('ttl-os-tool-state')||'{}');if(typeof old?.buyName==='string'&&old.buyName.trim())setLegacy({title:old.buyName.slice(0,120),price:typeof old.buyPrice==='string'&&readAmount(old.buyPrice)!==null?old.buyPrice:''});}catch{}},[]);
 const compare=pending?.value??finance.compare;
 const changed=!!pending&&!sameCompare(finance.compare,pending.before);
 const commit=(next:Compare,reviewed=false)=>{
  setReceipt('');
  if(pending&&!sameCompare(finance.compare,pending.before)&&!reviewed){setPending({...pending,value:next});setError('Bản so sánh đã đổi. Phần đang nhập vẫn được giữ; xem lại bản lưu trước khi tiếp tục.');return false;}
  if(!life.set('finance',{...finance,compare:next,updatedAt:Date.now()})){setPending({before:pending?.before??finance.compare,value:next});setError('Chưa lưu được. Phần đang nhập vẫn ở đây; thử lưu lại trước khi rời trang.');return false;}
  setPending(null);setError('');return true;
 };
 const patch=(next:Partial<Compare>)=>commit({...compare,...next});
 const defer=()=>{
  const title=compare.title.trim();if(!title||pending||life.conflicts.shopping)return;
  if(life.values.shopping.items.some(item=>!item.deletedAt&&item.title.toLocaleLowerCase('vi-VN')===title.toLocaleLowerCase('vi-VN'))){notify('Món này đã có trong danh sách mua.');return;}
  if(life.set('shopping',{...life.values.shopping,updatedAt:Date.now(),items:[{id:uid(),title,quantity:1,unit:'món',price:compare.price,need:'later',bought:false,source:'Món định mua'},...life.values.shopping.items]})){setReceipt(title);notify('Đã lưu món vào Để sau, chưa tạo Việc.');}
  else notify('Chưa thêm được món. Thông tin đang cân nhắc vẫn được giữ.');
 };
 if(!life.ready)return <div className="mini-app-content life-app pausebuy-genz"><p role="status">Đang mở món đang cân nhắc…</p></div>;
 if(life.conflicts.finance)return <div className="mini-app-content life-app pausebuy-genz"><h2>Đừng mua vội</h2><LifeSaveStatus group="finance"/><p className="life-caption">Chọn bản ghi trong Ví bạn muốn tiếp tục trước khi chỉnh.</p></div>;
 return <div className="mini-app-content life-app pausebuy-genz"><WorkspaceAlert/><PauseBuyCover/>
  {error&&<p className="pausebuy-genz-error" role="alert">{error}</p>}
  <section className="pausebuy-genz-form" aria-labelledby="pausebuy-form-title"><header className="pausebuy-genz-section-heading"><span>01 / MÓN ĐANG CÂN NHẮC</span><h3 id="pausebuy-form-title">Món này là…</h3></header><label>Tên món<input maxLength={120} value={compare.title} placeholder="Món bạn đang muốn mua" onChange={event=>patch({title:event.target.value})}/></label><div className="pausebuy-genz-price"><AmountInput label="Giá món bạn muốn so sánh" value={compare.price} onChange={price=>patch({price})}/></div><div className="pausebuy-genz-bases"><span>MỨC CHI CỦA RIÊNG BẠN</span><p>Nhập mức thường dùng, hoặc để trống nếu chưa biết.</p><AmountInput label="Một ngày" value={compare.dayCost} onChange={dayCost=>patch({dayCost})}/><AmountInput label="Một bữa" value={compare.mealCost} onChange={mealCost=>patch({mealCost})}/></div><p className="life-caption">{pending?'Phần đang nhập chưa lưu.':'Thông tin dùng chung với mục Món định mua trong Ví.'}</p>{pending&&!changed&&<button type="button" className="life-secondary full" onClick={()=>commit(pending.value)}><RotateCcw size={16}/>Thử lưu phần đang nhập</button>}{changed&&pending&&<div className="pausebuy-genz-review" role="group" aria-label="Chọn bản so sánh muốn giữ"><strong>Trong Ví đã có bản mới.</strong><p>Xem bản đang lưu bên dưới, rồi chọn phần bạn muốn giữ.</p><dl>{([['title','Món'],['price','Giá món'],['dayCost','Một ngày'],['mealCost','Một bữa']] as const).map(([key,label])=><div key={key}><dt>{label}</dt><dd>{key==='title'?(finance.compare.title||'Chưa đặt tên'):readAmount(finance.compare[key])===null?'Chưa nhập':money(Number(finance.compare[key]))}</dd></div>)}</dl><div className="life-actions"><button type="button" className="life-secondary" onClick={()=>{setPending(null);setError('');}}>Giữ bản đang lưu</button><button type="button" className="life-primary" onClick={()=>commit(pending.value,true)}>Dùng phần đang nhập</button></div></div>}</section>
  <PauseBuyResults compare={compare} pending={!!pending}/><WalletPurchaseImpact price={compare.price} onOpenBudget={onOpenBudget}/>
  <WishQuickAdd title={compare.title} price={readAmount(compare.price)} notify={notify} onOpenWish={onOpenWish}/>
  <section className="pausebuy-genz-defer"><div><WalletIllustration id="compare"/><span><h3>Chưa cần chốt ngay?</h3><p>Cất vào “Để sau” trong danh sách Cần mua để xem lại khi muốn.</p></span></div><button type="button" className="life-primary full" disabled={!compare.title.trim()||!!pending||!!life.conflicts.shopping} onClick={defer}><BookmarkPlus size={18}/>Lưu vào danh sách Để sau</button>{pending&&<p className="life-caption">Lưu phần đang nhập trước khi thêm món.</p>}{life.conflicts.shopping&&<p className="life-caption">Danh sách Cần mua đang có hai bản khác nhau. Mở và chọn bản muốn tiếp tục trước khi thêm món.</p>}{receipt&&<p className="pausebuy-genz-receipt" role="status"><Check size={17}/><span>Đã thêm “{receipt}” vào Để sau.</span></p>}</section>
  <PauseBuyQuestions/>
  {legacy&&<details className="pausebuy-genz-legacy"><summary>Món định mua ở bản trước</summary><p><strong>{legacy.title}</strong></p><p>{legacy.price?`${Number(legacy.price).toLocaleString('vi-VN')} ₫`:'Chưa nhập giá'}</p><button type="button" className="life-secondary" disabled={!!compare.title||!!pending} onClick={()=>commit({...compare,title:legacy.title,price:legacy.price})}>Lấy vào ô đang trống</button></details>}
  <WorkspaceFooter group="finance"/>
 </div>;
}

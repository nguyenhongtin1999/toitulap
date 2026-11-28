'use client';
import {useState} from 'react';
import {ArrowUpRight,Bookmark,Check,ChefHat,ShoppingBasket,Trash2} from 'lucide-react';
import {LifeDialog} from './life-dialog';
import {useKitchenLife as useLife} from './use-kitchen-life';
import {RecipePhoto} from './recipe-card';
import {CollectionSaveButton} from './collection-save';
import {uid,money,type Pantry} from '../lib/everyday';
import type {LotInfo,FoodUnit} from '../lib/kitchen-types';
import {KITCHEN_INGREDIENTS,KITCHEN_UNITS,lotInfo,identifyIngredient,parseKitchenNumber,quantityLabel,kitchenInventory,scaleKitchenNeeds,kitchenState,equipmentForKitchen} from '../lib/kitchen-domain.mjs';
import {findKitchenVariant,KITCHEN_REVIEWED,KITCHEN_SOURCES} from '../content/kitchen-upgrade';
import {mealOS} from '../lib/meal-os.mjs';
import {localDay} from '../lib/task-board';
import type {Recipe} from '../content/meal-catalog';

export function KitchenLotEditor({item,onClose,onDone,purchaseRef}:{item:Pantry['items'][number];onClose:()=>void;onDone?:()=>void;purchaseRef?:string}){
 const life=useLife(),p=life.values.pantry,[draft,setDraft]=useState(item),[food,setFood]=useState<LotInfo>(()=>lotInfo(item) as LotInfo),[amount,setAmount]=useState(()=>item.food?.amount?.toString()||''),[error,setError]=useState(''),[matched,setMatched]=useState(!!item.food),[reviewed,setReviewed]=useState(!item.food?.incident);
 const original=p.items.find(i=>i.id===item.id),current=original?JSON.stringify(original):null,[baseline]=useState(current);
 const save=()=>{
  if(current!==baseline){setError('Lô gốc đã đổi. Bản đang nhập được giữ; mở lại lô để đối chiếu.');return;}
  const number=amount.trim()===''?null:parseKitchenNumber(amount);if(amount.trim()!==''&&number===null){setError('Nhập số không âm, có thể dùng dấu phẩy thập phân (ví dụ 0,5).');return;}
  if(purchaseRef&&p.items.some(i=>i.food?.purchaseRef===purchaseRef)){setError('Món mua này đã có lô được ghi nhận. Mở lô gốc để sửa, không tạo thêm.');return;}
  const value={...draft,title:draft.title.trim(),quantity:number===null?draft.quantity:quantityLabel(number,food.unit),food:{...food,ingredientId:matched?food.ingredientId:identifyIngredient(draft.title),amount:number,revision:(item.food?.revision||0)+1,updatedAt:Date.now(),...(item.quantity&&!item.food?.legacyQuantity?{legacyQuantity:item.quantity}:{}),...(purchaseRef?{purchaseRef}:{})}};
  if(!value.title){setError('Ghi tên nguyên liệu.');return;}
  if(life.set('pantry',{...p,updatedAt:Date.now(),items:original?p.items.map(i=>i.id===value.id?value:i):[value,...p.items]})){onDone?.();onClose();}else setError('Chưa lưu được. Bản đang nhập vẫn giữ ở đây.');
 };
 return <LifeDialog title={original?'Lô thực phẩm của bạn':'Thêm vào tủ lạnh'} className="ku-panel" scrollBody onClose={onClose}>
  <p className="ku-muted">Mỗi lần mua có thể là một lô khác. Không cần biết chính xác lượng để lưu.</p>
  {error&&<p className="ku-alert" role="alert">{error}</p>}
  <label>Tên bạn ghi<input autoFocus maxLength={120} value={draft.title} onChange={e=>{setDraft({...draft,title:e.target.value});if(!matched)setFood({...food,ingredientId:identifyIngredient(e.target.value)});}} placeholder="Ví dụ: đậu hũ ở chợ sáng"/></label>
  <label>Nhận diện để ghép bữa<select value={food.ingredientId||''} onChange={e=>{setMatched(true);setFood({...food,ingredientId:e.target.value||null});}}><option value="">Chưa xác định · giữ nguyên tên</option>{KITCHEN_INGREDIENTS.map(i=><option key={i.id} value={i.id}>{i.name}{i.state==='cooked'?' · đã chín':''}</option>)}</select></label>
  <div className="ku-grid"><label>Lượng biết được<input inputMode="decimal" value={amount} aria-invalid={!!error&&amount!==''&&parseKitchenNumber(amount)===null} onChange={e=>{setAmount(e.target.value);setError('');}} placeholder="Chưa rõ" maxLength={15}/></label><label>Đơn vị<select value={food.unit} onChange={e=>setFood({...food,unit:e.target.value as FoodUnit})}>{KITCHEN_UNITS.map(u=><option key={u}>{u}</option>)}</select></label></div>
  <label>Lượng ghi bằng chữ · vẫn giữ lại<input maxLength={80} value={draft.quantity} onChange={e=>setDraft({...draft,quantity:e.target.value})} placeholder="Một nắm, 1 bó…"/></label>
  {item.quantity&&<p className="ku-muted">Bản cũ: {item.quantity}. Lượng chữ không bị đổi thành 0 hoặc suy ra gam.</p>}
  <label>Nơi cất theo nhãn<input maxLength={60} value={draft.place} onChange={e=>setDraft({...draft,place:e.target.value})} placeholder="Ngăn mát, kệ khô…"/></label>
  <div className="ku-grid"><label>Ngày mua · tùy chọn<input type="date" value={food.purchaseDay} onChange={e=>setFood({...food,purchaseDay:e.target.value})}/></label><label>Ngày trên nhãn / cần kiểm tra<input type="date" value={draft.expiry} onChange={e=>setDraft({...draft,expiry:e.target.value})}/></label></div>
  <label>Ý nghĩa ngày<select value={food.dateKind} onChange={e=>setFood({...food,dateKind:e.target.value as LotInfo['dateKind']})}><option value="unknown">Chưa rõ loại ngày</option><option value="review">Ngày tôi muốn kiểm tra</option><option value="use-by">Nhãn ghi use by · về an toàn</option><option value="best-before">Nhãn ghi best before · về chất lượng</option></select></label>
  <label>Chữ đúng trên bao bì<input maxLength={100} value={food.dateLabel} onChange={e=>setFood({...food,dateLabel:e.target.value})} placeholder="HSD, dùng trước, best before…"/></label>
  <label>Điều kiện bảo quản / thông tin cần hỏi<textarea rows={2} maxLength={300} value={food.storageNote} onChange={e=>setFood({...food,storageNote:e.target.value})}/></label>
  <label className="ku-check"><input type="checkbox" checked={food.incident} onChange={e=>setFood({...food,incident:e.target.checked})}/>Có sự cố hoặc chưa rõ lịch sử bảo quản</label>
  <label className="ku-check"><input type="checkbox" checked={draft.used} onChange={e=>setDraft({...draft,used:e.target.checked})}/>Đã dùng hết lô này</label>
  <p className="ku-note">Không tự đổi “HSD” thành best before. Ngày đã ghi không chứng minh nhiệt độ tủ hoặc độ an toàn; không có mùi lạ cũng không đủ kết luận.</p>
  <div className="ku-actions"><button className="ku-primary" onClick={save}>Lưu lô thực phẩm</button>{original&&<><CollectionSaveButton source={{kind:'record',refId:'pantry',runId:item.id,title:draft.title}}/><button className="ku-text" onClick={()=>{if(current!==baseline){setError('Lô đã đổi, cần mở lại trước khi xóa.');return;}if(life.set('pantry',{...p,updatedAt:Date.now(),items:p.items.filter(i=>i.id!==item.id)}))onClose();}}><Trash2 size={17}/>Xóa lô</button></>}</div>
 </LifeDialog>;
}

export function KitchenRecipeDialog({recipe,onClose,onBuild,onPractice,onEquipment,previewOnly=false}:{previewOnly?:boolean;recipe:Recipe;onClose:()=>void;onBuild:()=>void;onPractice:(id:string,servings:number)=>void;onEquipment:()=>void}){
 const life=useLife(),p=life.values.pantry,v=findKitchenVariant(recipe.id)!,os=mealOS(p),[servings,setServings]=useState(os.preferences.servings),[error,setError]=useState('');
 const needs=scaleKitchenNeeds([v],servings),inventory=kitchenInventory(needs,p.items,localDay()),equipment=equipmentForKitchen([v],kitchenState(p));
 return <LifeDialog title={recipe.title} className="ku-panel" scrollBody initialFocus="panel" onClose={onClose}>
  <div className="meal-recipe-cover"><RecipePhoto recipe={recipe}/><span>{v.simulationId?'Có bài thực hành tương ứng':'Công thức trong thư viện'}</span></div>
  <p>{recipe.subtitle}</p><div className="ku-recipe-facts"><span>{recipe.minutes} phút dự kiến</span><span>~{money(recipe.cost)} / người · ước tính</span></div>
  <label>Số người xem lượng<select value={servings} onChange={e=>setServings(Number(e.target.value))}>{[1,2,3,4,5,6,...(servings>6?[servings]:[])].map(n=><option key={n} value={n}>{n} người</option>)}</select></label>
  {servings>6&&<p className="ku-alert">Giữ lựa chọn cũ {servings} người; Bếp nhỏ hỗ trợ 1–6 người. Chọn lại sau khi xem lượng nếu muốn thực hành.</p>}<h4>Chuẩn bị cho {servings} người</h4><div className="ku-needs">{inventory.map((n:any)=><article key={n.name+':'+n.unit}><div><strong>{n.name}</strong><span>{quantityLabel(n.amount,n.unit)}</span></div><p>{n.status==='enough'?'Theo lượng đã ghi: có đủ':n.status==='missing'?'Còn thiếu '+quantityLabel(n.missing,n.unit):'Chưa rõ lượng · kiểm tra trước khi dùng'}</p>{n.amount===null&&<small>Lượng gốc: {n.originals.join(' + ')}</small>}{n.blocked.length>0&&<small className="ku-warning">Có lô cần kiểm tra ngày / bảo quản, chưa tính vào lượng dùng.</small>}</article>)}</div>
  <details className="ku-note"><summary>Dụng cụ cho món này</summary>{equipment.map((e:any)=><p key={e.id}><b>{e.name}</b> · {e.status}</p>)}{!previewOnly&&<button className="ku-secondary" onClick={onEquipment}>Mở Bếp của bạn</button>}</details>
  <p className="ku-note">{v.note}</p><h4>Xem trước toàn bộ hướng dẫn</h4><ol className="ku-instructions">{v.steps.map(s=><li key={s.id}><strong>{s.title}</strong><p>{s.text}</p></li>)}</ol>
  <p className="ku-muted">Lượng từ gốc {v.baseServings} người. Thời gian và mức nhiệt không nhân theo khẩu phần. Mô hình chỉ dùng nguyên liệu mẫu; món thật cần kiểm tra theo đúng hướng dẫn và dụng cụ.</p>
  {previewOnly?<button className="ku-primary" onClick={onClose}>Trở lại bữa đang ghép</button>:<div className="ku-actions"><button className="ku-primary" onClick={onBuild}><PlusIcon/>Ghép vào một bữa</button>{!v.noHeat&&<button className="ku-secondary" disabled={servings>6} onClick={()=>onPractice(v.simulationId||v.methodId,servings)}><ChefHat size={18}/>{v.simulationId?'Thử đúng món trong Bếp nhỏ':'Xem cách nấu với nguyên liệu mẫu'}</button>}</div>}
  {!previewOnly&&!v.noHeat&&!v.simulationId&&<p className="ku-muted">Món này chưa có mô hình riêng. Khi mở sẽ chuyển sang mẫu của cách nấu và giải thích nguyên liệu mẫu.</p>}
  <div className="ku-actions"><button className="ku-secondary" aria-pressed={os.favorites.includes(recipe.id)} onClick={()=>{const favorites=os.favorites.includes(recipe.id)?os.favorites.filter((id:string)=>id!==recipe.id):[...os.favorites,recipe.id];if(!life.set('pantry',{...p,updatedAt:Date.now(),os:{...os,favorites}}))setError('Chưa lưu được.');}}><Bookmark size={17}/>{os.favorites.includes(recipe.id)?'Đã lưu công thức':'Lưu công thức'}</button><CollectionSaveButton source={{kind:'record',refId:'recipe',runId:recipe.id,title:recipe.title}}/></div>
  {error&&<p role="alert" className="ku-alert">{error}</p>}
  <details className="ku-note"><summary>Nguồn và giới hạn</summary><p>Nội dung bếp được đối chiếu ngày {KITCHEN_REVIEWED}. Không tự chứng nhận độ chín hoặc đáp ứng nhu cầu dinh dưỡng.</p>{KITCHEN_SOURCES.map(s=><a className="ku-source" key={s.id} href={s.url} target="_blank" rel="noreferrer">{s.title}<ArrowUpRight size={15}/></a>)}</details>
 </LifeDialog>;
}
function PlusIcon(){return <span aria-hidden="true">＋</span>;}

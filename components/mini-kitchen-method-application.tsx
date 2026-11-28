'use client';
import {ArrowUpRight,ChevronDown,Clock3,HelpCircle,Minus,Plus,RotateCcw,Utensils} from 'lucide-react';
import {kitchenTechnique,kitchenTechniqueStep,TECHNIQUE_TOOLS,techniqueHeatName} from '../lib/mini-kitchen-techniques';
import {KITCHEN_RECIPES} from '../lib/mini-kitchen-recipes';
import {kitchenMethodPlan,methodIngredientAmount,methodSoloActions,methodStepTiming,methodTimerRemaining} from '../lib/mini-kitchen-method-plan';
import {kitchenQuantityNumber} from '../lib/mini-kitchen-portions';
import type {KitchenState} from '../lib/mini-kitchen-state';
import {useKitchenClock} from './use-kitchen-clock';

export function KitchenMethodPreparation({state,disabled,onAction,onApply,onRecipe}:{state:KitchenState;disabled:boolean;onAction:(event:string)=>void;onApply:()=>void;onRecipe:(id:string)=>void}){
 const tech=kitchenTechnique(state);if(!tech)return null;const run=state.technique!,plan=kitchenMethodPlan(tech,run.context),initial=run.step===0&&!state.motion&&!run.used.length&&(run.batch||1)===1,locked=disabled||!initial,mode=run.mode||'guided';
 return <div className="mk-method-application">
  {mode!=='cook'&&<div className="mk-practice-modes" role="group" aria-label="Mức hướng dẫn thực hành"><button type="button" disabled={locked} aria-pressed={mode==='guided'} onClick={()=>onAction('method:mode:guided')}>Làm cùng hướng dẫn</button><button type="button" disabled={locked} aria-pressed={mode==='solo'} onClick={()=>onAction('method:mode:solo')}>Tự làm thử</button></div>}
<div className="mk-method-serving"><span>Số người ăn<small>Lượng mẫu để tập cách nấu</small></span><div><button type="button" aria-label="Giảm số người bài cách nấu" disabled={locked||plan.context.servings<=1} onClick={()=>onAction('method:servings:'+(plan.context.servings-1))}><Minus size={16}/></button><output aria-label="Số người bài cách nấu">{plan.context.servings}</output><button type="button" aria-label="Tăng số người bài cách nấu" disabled={locked||plan.context.servings>=6} onClick={()=>onAction('method:servings:'+(plan.context.servings+1))}><Plus size={16}/></button></div></div>
  <details key={tech.id+':'+initial+':'+mode} className="mk-method-preparation">
   <summary><span><Utensils size={15}/><b>{initial?'Chuẩn bị cho mẻ này':'Xem lại phần chuẩn bị'}</b><small>{plan.context.servings} người · {plan.batches} mẻ gợi ý</small></span><ChevronDown size={16}/></summary>
   <div className="mk-method-prep-content">

    <div className="mk-method-setting"><b>Dụng cụ của bạn</b><div role="group" aria-label="Cỡ dụng cụ cách nấu">{(['compact','standard'] as const).map(v=><button key={v} type="button" disabled={locked} aria-pressed={plan.context.vessel===v} onClick={()=>onAction('method:vessel:'+v)}>{v==='compact'?'Cỡ nhỏ':'Cỡ vừa'}</button>)}</div><small>{plan.equipment} · Kiểm tra sức chứa của dụng cụ thật.</small></div>
    <div className="mk-method-setting"><b>Cách sơ chế</b><div role="group" aria-label="Độ dày nguyên liệu">{(['regular','thicker'] as const).map(c=><button key={c} type="button" disabled={locked} aria-pressed={plan.context.cut===c} onClick={()=>onAction('method:cut:'+c)}>{c==='regular'?'Theo phần mẫu':'Dày / to hơn'}</button>)}</div><small>{plan.context.cut==='thicker'?plan.sample.thick:plan.sample.cut}</small></div>
    <div className="mk-method-ingredient-heading"><strong>{plan.title}</strong><span>Tổng lượng cho {plan.context.servings} người</span></div>
    <ul className="mk-method-ingredients">{plan.ingredients.map(i=><li key={i.id}><div><strong>{i.name}</strong><b>{methodIngredientAmount(i)}</b></div>{plan.batches>1&&!i.refill&&<small>Mỗi mẻ: {methodIngredientAmount(i,true)}</small>}<small>{i.note}</small></li>)}</ul>
    <p className="mk-method-batch-note">{plan.batchNote} {plan.ingredients.some(i=>i.refill)?'Nước hấp/luộc là lượng ban đầu, bổ sung theo mức nước; không nhân theo số mẻ.':''}</p>
    <p><b>Sơ chế trước khi bật bếp</b>{plan.prep}</p><p>{plan.cutNote}</p>
    <p className="mk-method-timing-note"><Clock3 size={15}/><span>Mốc cho một mẻ: {tech.steps.map((s,i)=>s.kind==='cook'?{i,t:methodStepTiming(tech,run.context,i)!}:null).filter(Boolean).map((x,i)=><span key={x!.i}>{i>0?' · ':''}{x!.t.ordinal>0?'Lượt tiếp: ':''}{x!.t.text}</span>)}. Đếm từ khi món đạt mức nhiệt/hơi của bước hướng dẫn; kiểm tra trước khi quyết định nấu tiếp.</span></p>
    {!initial&&<small className="mk-method-locked">Phần chuẩn bị đã chốt cho mẻ này. Dùng nút đặt lại để thay đổi.</small>}
   </div>
  </details>
  <div className="mk-method-batch"><span>Minh hoạ mẻ {run.batch||1}/{plan.batches}</span><b>{kitchenQuantityNumber(plan.perBatch)} g {plan.sample.foodName.toLocaleLowerCase('vi')}</b></div>
  {mode!=='cook'&&<button type="button" className="mk-method-apply" disabled={disabled||!!state.motion} onClick={onApply}><span><strong>Áp dụng cách này</strong><small>Làm {plan.title.toLocaleLowerCase('vi')} tại bếp của bạn</small></span><ArrowUpRight size={18}/></button>}
  {mode==='cook'&&<p className="mk-cook-along-note">Làm ở bếp thật rồi xác nhận từng bước bên dưới. Mô hình chỉ minh hoạ một mẻ; nút tắt nhiệt mẫu không tắt bếp của bạn.</p>}
  {!!plan.sample.related?.length&&<details className="mk-method-related"><summary>Áp dụng thêm với món Việt<ChevronDown size={15}/></summary>{plan.sample.related.map(link=><button type="button" key={link.id} aria-label={"Áp dụng món: "+KITCHEN_RECIPES.find(r=>r.id===link.id)?.title} disabled={disabled} onClick={()=>onRecipe(link.id)}><span><strong>{KITCHEN_RECIPES.find(r=>r.id===link.id)?.title}</strong><small>{link.reason} Giữ lựa chọn {plan.context.servings} người ăn.</small></span><ArrowUpRight size={16}/></button>)}</details>}
 </div>;
}
export function KitchenMethodSoloControls({state,disabled,onAction}:{state:KitchenState;disabled:boolean;onAction:(event:string)=>void}){
 const tech=kitchenTechnique(state),run=state.technique;if(!tech||run?.mode!=='solo'||state.done)return null;
 return <div className="mk-method-solo"><button type="button" className="mk-method-hint" disabled={disabled||!!run.paused} aria-expanded={!!run.hint} onClick={()=>onAction('method:hint')}><HelpCircle size={15}/>{run.hint?'Ẩn gợi ý bước này':'Gợi ý bước này'}</button>{!run.hint&&<><p>Chọn theo điều bạn quan sát được. Thao tác chưa phù hợp sẽ được giải thích.</p><div role="group" aria-label="Tự chọn dụng cụ">{TECHNIQUE_TOOLS.map(t=><button type="button" key={t.id} disabled={disabled||!!state.motion||!!run.paused} onClick={()=>onAction('method:tool:'+t.id)}>{t.label}</button>)}</div><div role="group" aria-label="Tự chọn thao tác cách nấu">{methodSoloActions(tech).map(a=><button type="button" key={a.event} disabled={disabled||!!state.motion||!!run.paused} onClick={()=>onAction(a.event)}>{a.event.startsWith('method:heat:')?techniqueHeatName(Number(a.event.split(':').at(-1)),tech.tool==='oven'):a.label}</button>)}</div></>}</div>;
}
export function KitchenMethodTimer({state,disabled,onAction}:{state:KitchenState;disabled:boolean;onAction:(event:string)=>void}){
 const tech=kitchenTechnique(state),run=state.technique,step=kitchenTechniqueStep(state),timing=tech&&run?methodStepTiming(tech,run.context,run.step):null,timer=run?.timer,now=useKitchenClock(timer?.deadline);
 if(!tech||!run||!timing||step?.kind!=='cook'||run.mode==='solo'&&!run.hint)return null;
 const remaining=timer?methodTimerRemaining(timer,now):timing.seconds,running=timer?.deadline!=null&&remaining>0,text=`${Math.floor(remaining/60)}:${String(remaining%60).padStart(2,'0')}`;
 return <div className="mk-method-timer" data-timer-running={running}><div><span><Clock3 size={14}/>Nhắc kiểm tra món thật</span><output aria-label="Thời gian kiểm tra cách nấu" aria-live={remaining===0?'polite':'off'}>{text}</output></div><p>{remaining===0?'Đến mốc kiểm tra. Quan sát món thật; nếu chưa đạt, tiếp tục theo dõi.':'Đồng hồ chạy theo thời gian thật, kể cả khi tạm dừng hoạt ảnh hoặc đổi tab. Hết giờ không tự chuyển bước.'}</p><div><button type="button" disabled={disabled||remaining===0} onClick={()=>onAction('method:timer:'+(running?'pause':'start'))}>{running?'Dừng đồng hồ':timer?'Tiếp tục đồng hồ':'Bắt đầu nhắc kiểm tra'}</button><button type="button" disabled={disabled} aria-label="Đặt lại đồng hồ cách nấu" onClick={()=>onAction('method:timer:reset')}><RotateCcw size={15}/></button><button type="button" disabled={disabled} onClick={()=>onAction('method:timer:extend')}>+1 phút</button></div></div>;
}

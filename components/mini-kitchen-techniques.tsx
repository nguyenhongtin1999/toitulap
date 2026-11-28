'use client';
import {useId,useState} from 'react';
import {ArrowUpRight,Check,ChevronDown,Clock3,Columns2,CookingPot,Droplets,Eye,Flame,Pause,Play,RotateCcw,Utensils,Volume2} from 'lucide-react';
import {KITCHEN_TECHNIQUES,KITCHEN_TECHNIQUE_SOURCES,kitchenTechnique,kitchenTechniqueStep,techniqueHeatName,TECHNIQUE_TOOLS,type KitchenTechnique} from '../lib/mini-kitchen-techniques';
import {KITCHEN_METHOD_OUTCOMES,KITCHEN_METHOD_COMPARISONS,kitchenMethodsForOutcome} from '../lib/mini-kitchen-method-discovery';
import type {KitchenState} from '../lib/mini-kitchen-state';
import {kitchenMethodPlan,methodIngredientAmount,methodStepTiming} from '../lib/mini-kitchen-method-plan';

/** Small code-native diagrams describe equipment, instead of unrelated decorative pictures. */
function MethodArt({method}:{method:KitchenTechnique}){
 const pot=method.tool==='pot'||method.tool==='steamer';
 return <svg viewBox="0 0 112 68" aria-hidden="true" focusable="false">
  <ellipse cx="54" cy="59" rx="35" ry="4" fill="currentColor" opacity=".08"/>
  {method.tool==='oven'?<g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"><rect x="22" y="16" width="67" height="40" rx="6" fill="var(--mk-paper)"/><rect x="28" y="25" width="44" height="25" rx="3" fill="var(--mk-soft)"/><path d="M34 29h30M34 44h31"/><circle cx="81" cy="30" r="3"/><circle cx="81" cy="43" r="3"/><path d="M29 57v3m50-3v3"/></g>:<g fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
   <ellipse cx="52" cy={pot?28:40} rx="27" ry="8" fill="var(--mk-paper)"/>
   <path d={pot?'M25 28v19c0 12 54 12 54 0V28':'M25 40l4 10c5 8 42 8 47 0l3-10'} fill="var(--mk-soft)"/>
   <ellipse cx="52" cy={pot?28:40} rx="26" ry="7" fill="var(--mk-paper)"/>
   {pot?<path d="M24 33h-8v9h9m55-9h8v9h-8"/>:<path d="M78 44l22-5 1 6-24 5" fill="var(--mk-gold)"/>}
   {method.tool==='steamer'&&<><path d="M25 28v-9c0-11 54-11 54 0v9"/><path d="M29 22h46m-37-4v6m9-6v6m9-6v6m9-6v6" strokeDasharray="2 3"/></>}
   {['steam','stew','braise'].includes(method.id)&&<path d="M25 16q27-17 54 0M48 8h8"/>}
   {['fry','sear','reduce'].includes(method.id)&&<g fill="var(--mk-gold)"><rect x="38" y="36" width="9" height="5" rx="1"/><rect x="53" y="39" width="10" height="5" rx="1"/><rect x="56" y="33" width="8" height="4" rx="1"/></g>}
   {method.id==='toast'&&[37,44,52,61,67].map((x,i)=><ellipse key={x} cx={x} cy={38+i%2*4} rx="3" ry="2" fill="var(--mk-gold)"/>)}
   {['stir-fry','boil'].includes(method.id)&&<path d="M37 40l13-7m-8 12 14-10m-3 9 12-7" strokeWidth="3"/>}
  </g>}
  {method.family==='wet'?<path d="M43 7q-3-3 0-6m10 6q-3-3 0-6m10 6q-3-3 0-6" fill="none" stroke="currentColor" opacity=".4"/>:<path d="M48 61h12" stroke="var(--mk-gold)" strokeWidth="3" strokeLinecap="round"/>}
 </svg>;
}
function KitchenMethodComparison({disabled,onChoose}:{disabled:boolean;onChoose:(id:string)=>void}){
 const [selected,setSelected]=useState(KITCHEN_METHOD_COMPARISONS[0].id),id='kitchen-method-compare-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),comparison=KITCHEN_METHOD_COMPARISONS.find(c=>c.id===selected)!;
 return <details className="mk-method-compare"><summary><span><Columns2 size={15}/>Phân biệt hai cách nấu</span><ChevronDown size={15}/></summary>
  <div className="mk-method-pairs" role="group" aria-label="Cặp cách nấu muốn so sánh">{KITCHEN_METHOD_COMPARISONS.map(c=><button type="button" key={c.id} disabled={disabled} aria-pressed={selected===c.id} aria-controls={id} onClick={()=>setSelected(c.id)}>{c.label}</button>)}</div>
  <div id={id} className="mk-method-comparison" aria-live="polite"><p>{comparison.tip}</p><div>{comparison.sides.map(side=>{const method=KITCHEN_TECHNIQUES.find(t=>t.id===side.method)!;return <section key={side.method}><h5>{method.name}</h5><dl><dt>Dầu / nước</dt><dd>{side.liquid}</dd><dt>Thao tác chính</dt><dd>{side.motion}</dd><dt>Kết quả mẫu</dt><dd>{side.result}</dd></dl><button type="button" disabled={disabled} aria-label={'Chọn thực hành '+method.name} onClick={()=>onChoose(method.id)}>Thử {method.name.toLowerCase()}<ArrowUpRight size={14}/></button></section>;})}</div></div>
 </details>;
}
export function KitchenTechniqueChooser({open,active,disabled,onToggle,onChoose}:{open:boolean;active:KitchenTechnique|null;disabled:boolean;onToggle:()=>void;onChoose:(id:string)=>void}){
 const [outcome,setOutcome]=useState('all'),id='kitchen-methods-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),methods=kitchenMethodsForOutcome(outcome),goal=KITCHEN_METHOD_OUTCOMES.find(g=>g.id===outcome)!;
 return <div className="mk-method-library">
  <button type="button" className="mk-method-entry" aria-expanded={open} aria-controls={id} disabled={disabled} onClick={onToggle}><span><CookingPot size={22}/></span><span><small>THỰC HÀNH CÁCH NẤU</small><strong>{active?active.name+' · '+active.goal:'Hiểu cách nấu, dễ đổi món'}</strong><em>10 kiểu · Dụng cụ, mức nhiệt và dấu hiệu món đạt</em></span><ChevronDown size={18}/></button>
  {open&&<div id={id} className="mk-method-browser"><p className="mk-method-intent">Bạn muốn món đạt điều gì?</p><div className="mk-method-filters" role="group" aria-label="Chọn cách nấu theo kết quả">{KITCHEN_METHOD_OUTCOMES.map(f=><button type="button" key={f.id} disabled={disabled} aria-label={f.label} aria-pressed={outcome===f.id} onClick={()=>setOutcome(f.id)}>{f.label}<small>{f.methods.length}</small></button>)}</div><p className="mk-method-filter-note" role="status">{goal.description}</p>
   <KitchenMethodComparison disabled={disabled} onChoose={onChoose}/>
   <div className="mk-method-grid">{methods.map(t=><button type="button" key={t.id} disabled={disabled} aria-pressed={active?.id===t.id} aria-label={'Thực hành kiểu chế biến: '+t.name} onClick={()=>onChoose(t.id)}><MethodArt method={t}/><span><strong>{t.name}{active?.id===t.id&&<Check size={13}/>}</strong><small>{t.goal}</small><em>{t.steps.length} bước<ArrowUpRight size={13}/></em></span></button>)}</div>
  </div>}
 </div>;
}
export function KitchenTechniqueStepInfo({state}:{state:KitchenState}){
 const tech=kitchenTechnique(state),step=kitchenTechniqueStep(state);if(!tech||!step)return null;
 if(state.technique?.mode==='solo'&&!state.technique.hint)return null;
 const level=state.technique!.level,levelName=techniqueHeatName(level,tech.tool==='oven'),trial=!!state.technique?.heatTrial;
 return <div className="mk-method-step" data-heat-trial={trial||undefined}><div className="mk-method-facts"><span><Flame size={14}/>{trial?'Đang thử: ':''}{levelName} · mẫu</span><span><Clock3 size={14}/>{methodStepTiming(tech,state.technique?.context,state.technique!.step)?.text||step.time}</span></div><p><Eye size={15}/><span><b>{trial?'Thử chỉnh lại mức nhiệt':'Quan sát điều này'}</b>{step.cue}</span></p></div>;
}
export function KitchenTechniqueControls({state,disabled,narrationAvailable,onAction,onReplay}:{state:KitchenState;disabled:boolean;narrationAvailable:boolean;onAction:(event:string)=>void;onReplay:()=>void}){
 const paused=!!state.technique?.paused;
 return <div className="mk-method-controls" role="group" aria-label="Điều khiển bài thực hành">
  {!state.done&&<button type="button" disabled={disabled} aria-pressed={paused} onClick={()=>onAction(paused?'method:continue':'method:pause')}>{paused?<Play size={15}/>:<Pause size={15}/>}<span>{paused?'Tiếp tục bài':'Dừng để quan sát'}</span></button>}
  {narrationAvailable&&<button type="button" disabled={disabled||paused} aria-label={state.done?'Nghe lại kết quả':'Nghe lại bước này'} onClick={onReplay}><Volume2 size={15}/><span>Nghe lại</span></button>}
 </div>;
}
export function KitchenTechniqueGuidebook({state,disabled,onRetry}:{state:KitchenState;disabled:boolean;onRetry:()=>void}){
 const tech=kitchenTechnique(state);if(!tech)return null;const plan=kitchenMethodPlan(tech,state.technique?.context);
 return <details key={tech.id} className="mk-method-guidebook"><summary><span><Utensils size={15}/>Cẩm nang {tech.name.toLowerCase()}</span><ChevronDown size={15}/></summary>
  <div className="mk-method-real"><b>Mẫu đang thực hành · {plan.context.servings} người</b><p>{plan.sampleText}</p><p>{plan.prep}</p></div>
  <dl><div><dt><CookingPot size={14}/>Dụng cụ</dt><dd>{plan.equipment}. Nồi hoặc chảo trên bếp từ cần đáy phù hợp bếp. {plan.batchNote}</dd></div><div><dt><Droplets size={14}/>Dầu &amp; nước</dt><dd>{plan.ingredients.filter(i=>i.id!=='food').map(i=><span key={i.id}>{i.name}: {methodIngredientAmount(i,true)} / mẻ. {i.note}<br/></span>)}{plan.ingredients.length===1?'Không cần dầu hoặc nước cho phần mẫu này.':null}</dd></div><div><dt><Clock3 size={14}/>Mốc kiểm tra ngoài đời</dt><dd>{tech.steps.map((s,i)=>s.kind==='cook'?<span key={i}>{methodStepTiming(tech,state.technique?.context,i)?.text}. {s.cue}<br/></span>:null)}{plan.cutNote}</dd></div></dl>
  <p className="mk-method-principle"><b>Điều cần nhớ</b>{tech.rule}</p><p><b>Phân biệt nhanh</b>{tech.difference}</p>
  <div className="mk-method-fixes"><b>Nếu món chưa như ý</b>{tech.mistakes.map(m=><p key={m.problem}><strong>{m.problem}</strong>{m.fix}</p>)}</div>
  <details className="mk-method-safety"><summary>Khi áp dụng cho thịt, cá hoặc đồ hâm lại<ChevronDown size={14}/></summary><p>Đừng dùng màu vỏ, hơi nóng hoặc thời gian mô phỏng để xác nhận món đã an toàn. Dùng nhiệt kế thực phẩm ở phần dày nhất: gia cầm 74°C; thịt xay 71°C; cá 63°C; thức ăn thừa hâm lại 74°C. Thịt heo nguyên miếng: 63°C và nghỉ ít nhất 3 phút.</p><a href={KITCHEN_TECHNIQUE_SOURCES[3].url} target="_blank" rel="noopener noreferrer">FoodSafety.gov · Bảng nhiệt độ<ArrowUpRight size={13}/></a></details>
  <p className="mk-method-footnote">Đồ mẫu và thời gian đã rút ngắn để học thao tác. Mô hình không đo nhiệt hoặc xác nhận độ chín của món thật.</p>
  <details className="mk-method-sources"><summary>Nguồn tham khảo<ChevronDown size={14}/></summary>{KITCHEN_TECHNIQUE_SOURCES.map(s=><a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer">{s.name}<ArrowUpRight size={13}/></a>)}</details>
  <button className="mk-retry" type="button" disabled={disabled} onClick={onRetry}><RotateCcw size={14}/>Thực hành lại {tech.name.toLowerCase()}</button>
 </details>;
}

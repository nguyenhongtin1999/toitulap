'use client';
import {memo,useEffect,useId,useMemo,useRef,useState} from 'react';
import {ArrowDownToLine,ArrowUpFromLine,Check,ChevronDown,ChevronRight,Luggage,Plus,RotateCcw} from 'lucide-react';
import type {Packing} from '../lib/life-tools';
import {PACK_STATES,emptyPacking} from '../lib/life-tools';
import {createPackingFigure} from '../lib/packing-figure.mjs';
import {advancePackingFigure,createPackingFigurePose,isPackingFigureItem,nextPackingFigureItem,packingFigureMoving,packingFigurePhase,packingFigureView,settlePackingFigure} from '../lib/packing-figure-state.mjs';
import type {PackingFigureFlight} from '../lib/packing-figure-state.mjs';
import {PACKING_CASE_PREVIEW_IMAGE,packingItemImage} from '../lib/packing-visuals.mjs';
import {PackingAppearance,usePackingCaseAppearance} from './packing-appearance';
import {Packing3DViewport} from './packing-3d-viewport';
import {ModelPracticeCoach,ModelPracticeReference,useModelPractice,type ModelPracticeController} from './model-practice';
import {practicePacking} from '../lib/model-practice-fixtures';

type Props={packing:Packing;onSetPacked:(id:string,packed:boolean)=>boolean;onAdd:()=>void;onEdit:(id:string)=>void;suspended?:boolean;focus?:{id:string;nonce:number}|null;practiceOnly?:boolean};
const PRACTICE_TRANSFERS:Record<string,{id:string;packed:boolean}>={'packed-charger':{id:'charger',packed:true},'unpacked-charger':{id:'charger',packed:false},'packed-shirt':{id:'tops',packed:true},'packed-kit':{id:'move_first_night',packed:true},'unpacked-kit':{id:'move_first_night',packed:false}};
const FigureLayer=memo(function FigureLayer({className,markup}:{className:string;markup:string}){return <g className={className} dangerouslySetInnerHTML={{__html:markup}}/>;});
function ItemPicture({item}:{item:{id:string;kind:string;title:string;quantity:number}}){
  return <img src={packingItemImage(item)} width={512} height={416} alt="" aria-hidden="true" draggable={false} loading="lazy" decoding="async"/>;
}
export function PackingFigurePreview(){
  const {look}=usePackingCaseAppearance(),figure=useMemo(()=>createPackingFigure(),[]),id='pack-preview-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  if(look.colour!=='ivory'||look.decoration!=='plain')return <svg viewBox={figure.viewBox} aria-hidden="true" focusable="false" dangerouslySetInnerHTML={{__html:figure.render({open:0,laid:0,appearance:look},id)}}/>;
  return <img src={PACKING_CASE_PREVIEW_IMAGE} width={560} height={420} alt="" aria-hidden="true" draggable={false} decoding="async"/>;
}

/** The packing record is authoritative; the organisers and counts are derived, never separately saved. */
export function PackingColorfigure(props:Props){
 const practice=useModelPractice('packing'),[sample,setSample]=useState<Packing>(emptyPacking),[session,setSession]=useState(0);
 const start=(topic:string)=>{setSample(practicePacking(topic));setSession(n=>n+1);practice.start(topic);};
 const setPacked=(id:string,packed:boolean)=>{if(!practice.active)return props.practiceOnly?false:props.onSetPacked(id,packed);setSample(p=>({...p,items:p.items.map(item=>item.id===id?{...item,state:packed?'PACKED':'UNDECIDED'}:item)}));return true;};
 const choice=(event:string)=>{if(practice.send(event)&&event==='roll-body')setSample(p=>({...p,items:p.items.map(item=>item.id==='tops'?{...item,demo:true,practiceRoll:true}:item)}));};
 return <PackingColorfigureScene key={practice.active?'practice-'+session:'source'} {...props} packing={practice.active?sample:props.practiceOnly?emptyPacking():props.packing} onSetPacked={setPacked} practice={practice} onStart={start} onExit={practice.exit} onPracticeChoice={choice}/>;
}
function PackingColorfigureScene({packing,onSetPacked,onAdd,onEdit,suspended=false,focus,practiceOnly=false,practice,onStart,onExit,onPracticeChoice}:Props&{practice:ModelPracticeController;onStart:(topic:string)=>void;onExit:()=>void;onPracticeChoice:(event:string)=>void}){
  const {look,choose}=usePackingCaseAppearance();
  const id='pack-figure-'+useId().replace(/[^a-zA-Z0-9_-]/g,''),figure=useMemo(()=>createPackingFigure(),[]);
  const pose=useRef(createPackingFigurePose()),completed=useRef<PackingFigureFlight|null>(null),reduced=useRef(false),active=useRef(false),wake=useRef<()=>void>(()=>{});
  const container=useRef<HTMLElement>(null),rail=useRef<HTMLDivElement>(null),visible=useRef(true),tap=useRef<{x:number;y:number;id:number;item:string|null;zone:string|null;lid:boolean}|null>(null);
  const [selectedId,setSelectedId]=useState(()=>packingFigureView(packing).selected?.id||'');
  const [filter,setFilter]=useState<'pending'|'packed'>('pending'),[group,setGroup]=useState('all'),[expanded,setExpanded]=useState(true),[notice,setNotice]=useState(''),[revision,setRevision]=useState(0);
  const [spatialReady,setSpatialReady]=useState(false),fallbackDrawing=useRef('');
  const [guideOpen,setGuideOpen]=useState(false),[canTeach,setCanTeach]=useState(true);
  const [lastChange,setLastChange]=useState<{id:string;packed:boolean;scene:string}|null>(null);
  const view=packingFigureView(packing,selectedId),scope=group==='all'?view.items:view.items.filter(item=>item.zone===group);
  const items=scope.filter(item=>filter==='packed'?item.state==='PACKED':item.state!=='PACKED');
  const selected=pose.current.flight?view.items.find(item=>item.id===pose.current.flight?.id)||null:items.find(item=>item.id===selectedId)||items[0]||null;
  const busy=packingFigureMoving(pose.current),flight=pose.current.flight,sceneKey=JSON.stringify([packing.title,packing.context]);
  const lidPosition=pose.current.open,laidPosition=pose.current.laid,phase=packingFigurePhase(pose.current);
  // Freeze the hidden SVG while WebGL is active; rebuild it from the current source if 3D becomes unavailable.
  const drawing=useMemo(()=>{if(!spatialReady||!fallbackDrawing.current)fallbackDrawing.current=figure.render({packing,selectedId:selected?.id,zone:group,open:lidPosition,laid:laidPosition,flight:pose.current.flight,appearance:look,layer:'base'},id);return fallbackDrawing.current;},[spatialReady,packing.items,selected?.id,group,lidPosition,laidPosition,flight?.id,look.colour,look.decoration,figure,id]);
  const movingDrawing=flight&&!spatialReady?figure.render({packing,selectedId:flight.id,open:lidPosition,laid:laidPosition,flight,appearance:look,layer:'moving'},id+'-moving'):'';
  const destination=view.groups.find(value=>value.id===selected?.zone);
  const practiceTransfer=practice.step?PRACTICE_TRANSFERS[practice.step.expect]:undefined;
  const transferItem=practiceTransfer?view.items.find(item=>item.id===practiceTransfer.id):null;
  const foldingItem=practice.target==='fold'?view.items.find(item=>item.id==='tops'):null,requiredItem=foldingItem||transferItem;
  const undoItem=lastChange?.scene===sceneKey?view.items.find(item=>item.id===lastChange.id&&item.state===(lastChange.packed?'PACKED':'UNDECIDED')):null;
  const consumedFocus=useRef<number|null>(null);
  useEffect(()=>{if(focus&&consumedFocus.current!==focus.nonce&&packing.items.some(item=>item.id===focus.id&&isPackingFigureItem(item))){consumedFocus.current=focus.nonce;setSelectedId(focus.id);setGroup('all');setFilter('pending');setExpanded(true);setNotice('Đã thêm vào danh sách, chưa đánh dấu xếp.');}},[focus?.nonce,focus?.id,packing.items]);
  useEffect(()=>{
    const current=pose.current.flight;
    if(current){const item=packing.items.find(value=>value.id===current.id);if(current.sceneKey!==sceneKey||!isPackingFigureItem(item)||item?.state!==(current.fromPacked?'UNDECIDED':'PACKED')){pose.current.flight=null;completed.current=null;setNotice('Danh sách đã thay đổi. Các ngăn đã được cập nhật.');setRevision(value=>value+1);}}
  },[packing.items,sceneKey]);
  // Run after React has received the successful source save, including reduced-motion and background settling.
  useEffect(()=>{
    const done=completed.current;if(!done||pose.current.flight)return;completed.current=null;
    const current=view.items.find(item=>item.id===done.id);if(done.sceneKey!==sceneKey||!current||current.state!==(done.fromPacked?'UNDECIDED':'PACKED'))return;
    setNotice(done.fromPacked?'Đã lấy ra. Món vẫn nằm trong Chưa xếp.':`Đã xếp ${current.title}${current.quantity>1?' ×'+current.quantity:''}.`);
    if(practice.active){setSelectedId(done.id);setFilter(done.fromPacked?'pending':'packed');return;}
    if(done.fromPacked){const next=items.find(item=>item.id!==done.id);setSelectedId(next?.id||'');}
    else{
      const next=nextPackingFigureItem(view.items,current.id,group);
      setSelectedId(next?.id||'');
    }
  },[revision,packing.items,sceneKey]);
  useEffect(()=>{
    if(suspended||guideOpen||busy||!canTeach||document.hidden)return;const expected=practice.step?.expect;if(!expected)return;
    if(expected==='case-open'&&phase==='open')practice.observe(expected);
    const check=PRACTICE_TRANSFERS[expected];if(check){const item=packing.items.find(p=>p.id===check.id);if(item&&(item.state==='PACKED')===check.packed)practice.observe(expected);}
  },[practice.state.id,practice.state.at,packing.items,busy,phase,suspended,guideOpen,canTeach]);
  useEffect(()=>{
    let frame=0,last=0,lastPaint=0,mounted=true;
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');reduced.current=preference.matches;
    const canPlay=()=>mounted&&!suspended&&!guideOpen&&visible.current&&!document.hidden;
    const stop=()=>{cancelAnimationFrame(frame);frame=0;last=0;lastPaint=0;};
    const settle=()=>{settlePackingFigure(pose.current);setRevision(value=>value+1);};
    const loop=(now:number)=>{
      frame=0;if(!canPlay()){last=0;if(!practice.active)settle();return;}if(!last)last=now;
      if(!lastPaint||now-lastPaint>=32){advancePackingFigure(pose.current,(now-last)/1000);last=now;lastPaint=now;setRevision(value=>value+1);}
      if(packingFigureMoving(pose.current))frame=requestAnimationFrame(loop);else{last=0;lastPaint=0;}
    };
    const start=()=>{if(!canPlay()){stop();if(!practice.active)settle();return;}if(reduced.current){stop();settle();return;}if(!frame&&packingFigureMoving(pose.current))frame=requestAnimationFrame(loop);};
    wake.current=start;
    const update=()=>{active.current=canPlay();setCanTeach(active.current);tap.current=null;if(!active.current){stop();if(!practice.active)settle();}else start();};
    const changeMotion=()=>{reduced.current=preference.matches;update();};
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{visible.current=!!entries[0]?.isIntersecting;update();},{threshold:.05});
    if(container.current)observer?.observe(container.current);
    document.addEventListener('visibilitychange',update);preference.addEventListener('change',changeMotion);update();
    return()=>{mounted=false;active.current=false;tap.current=null;stop();observer?.disconnect();document.removeEventListener('visibilitychange',update);preference.removeEventListener('change',changeMotion);wake.current=()=>{};};
  },[suspended,guideOpen,practice.active]);
  useEffect(()=>{
    const button=[...rail.current?.querySelectorAll<HTMLButtonElement>('button[data-item]')||[]].find(value=>value.dataset.item===selected?.id);
    if(button&&rail.current)rail.current.scrollTo?.({left:Math.max(0,button.offsetLeft-rail.current.offsetLeft-rail.current.clientWidth/2+button.offsetWidth/2),behavior:reduced.current?'instant':'smooth'});
  },[selected?.id,filter,group]);
  const blocked=()=>{if(busy){if(flight)setNotice('Đang hoàn tất món vừa chọn. Bạn có thể xếp món tiếp ngay sau đó.');else setNotice('');return true;}return false;};
  const changeFilter=(value:'pending'|'packed')=>{if(blocked())return;setFilter(value);setSelectedId(scope.find(item=>value==='packed'?item.state==='PACKED':item.state!=='PACKED')?.id||'');setNotice('');};
  const chooseGroup=(value:string)=>{
    if(blocked())return;const zone=view.groups.find(zone=>zone.id===value),target=zone?.packed.length?'packed':'pending';
    setGroup(zone?zone.id:'all');setFilter(target);setSelectedId((zone?(target==='packed'?zone.packed:zone.pending):view.pending)[0]?.id||'');setExpanded(true);setNotice(zone?`Trong ngăn ${zone.title.toLowerCase()}: ${zone.packed.length}/${zone.items.length} mục đã xếp.`:'');
  };
  const pick=(itemId:string)=>{if(blocked())return;const item=view.items.find(value=>value.id===itemId);if(!item)return;setSelectedId(item.id);if(group!=='all'&&group!==item.zone)setGroup(item.zone);setFilter(item.state==='PACKED'?'packed':'pending');setExpanded(true);setNotice('');if(practice.active){if(requiredItem?.id===item.id)practice.respond('Đã chọn '+item.title+'.');else practice.send(({'charger':'pick-charger','tops':'pick-shirt','move_first_night':'pick-kit'} as Record<string,string>)[itemId]||'pick-other');}else practice.note('Chọn nơi cất theo lúc cần lấy món, rồi thử xếp và lấy ra trên mô hình.');};
  const practiceChoice=(event:string)=>{if(suspended||guideOpen||!active.current)return;if(busy){practice.respond('Đợi thao tác trên mô hình hoàn tất rồi thử tiếp nhé.');return;}if(foldingItem&&selected?.id!==foldingItem.id){practice.respond('Chọn '+foldingItem.title+' trên mô hình trước khi thử gấp hoặc cuộn.');return;}onPracticeChoice(event);};
  const toggleLid=()=>{if(suspended||!active.current)return;if(pose.current.flight){setNotice('Đợi món vừa chọn vào ngăn rồi đóng vali.');return;}pose.current.target=pose.current.target===1?0:1;practice.note(pose.current.target?'Vali đặt nằm xuống trước, rồi nắp mới mở.':'Nắp đóng hoàn toàn trước khi vali được dựng đứng.');setNotice('');setRevision(value=>value+1);wake.current();};
  const moveItem=()=>{
    if(!selected||suspended||!active.current)return;
    if(blocked())return;
    if(pose.current.laid<1||pose.current.open<1||pose.current.target!==1){pose.current.target=1;setNotice('');setRevision(value=>value+1);wake.current();return;}
    if(practice.active&&!practice.state.done&&(!practiceTransfer||selected.id!==practiceTransfer.id||(selected.state==='PACKED')===practiceTransfer.packed)){practice.respond(practiceTransfer&&selected.id!==practiceTransfer.id?'Lượt này hãy chọn '+transferItem?.title+' rồi '+(practiceTransfer.packed?'xếp vào ngăn.':'lấy ra.'):'Thử thao tác đang được hướng dẫn trước khi chuyển món nhé.');return;}
    const fromPacked=selected.state==='PACKED',next=packingFigureView({...packing,items:packing.items.map(item=>item.id===selected.id?{...item,state:fromPacked?'UNDECIDED' as const:'PACKED' as const}:item)},selected.id);
    const placement=(fromPacked?view:next).placements.find(item=>item.id===selected.id);
    if(!onSetPacked(selected.id,!fromPacked)){setNotice('Chưa lưu được. Món đồ và số lượng trong các ngăn vẫn giữ nguyên.');return;}
    practice.note(fromPacked?'Thử đường lấy món giúp bạn biết có phải mở nhiều lớp hay không.':'Các món được gom theo ngăn. Món cần giữa đường có thể ở túi mang theo.');
    const animation={id:selected.id,fromPacked,slot:0,progress:0,sceneKey,placement};pose.current.flight=animation;completed.current=animation;
    setLastChange({id:selected.id,packed:!fromPacked,scene:sceneKey});setNotice(fromPacked?'Đang lấy món đã chọn ra…':`Đang xếp vào ${destination?.title.toLowerCase()}…`);setRevision(value=>value+1);wake.current();
  };
  const undo=()=>{
    if(!lastChange||!undoItem||suspended||!active.current)return;
    if(practice.active&&!practice.state.done){practice.respond('Hãy dùng thao tác lấy món để quan sát đường lấy trong bài thực hành.');return;}
    if(!onSetPacked(lastChange.id,!lastChange.packed)){setNotice('Chưa lưu được hoàn tác. Bạn có thể thử lại.');return;}
    pose.current.flight=null;completed.current=null;setLastChange(null);setGroup('all');setFilter(lastChange.packed?'pending':'packed');setSelectedId(lastChange.id);setNotice('Đã hoàn tác dấu xếp của món vừa chọn.');setRevision(value=>value+1);
  };
  const poseLabels={standing:'đang đứng, nắp đóng',lowering:'đang đặt nằm xuống',opening:'đang mở nắp',open:'đang nằm, nắp mở',closing:'đang đóng nắp',raising:'đang dựng đứng'};
  const phaseNotice={standing:'Mở vali để đặt nằm xuống và bắt đầu xếp đồ.',lowering:'Đang đặt vali nằm xuống; chưa đánh dấu xếp đồ.',opening:'Đang mở nắp. Chờ mở xong để xếp đồ.',open:'Chọn món rồi xếp vào ngăn phù hợp.',closing:'Đang đóng nắp trước khi dựng vali.',raising:'Đang dựng vali đứng trên bánh xe.'};
  const transferLabel=flight?(flight.fromPacked?'Đang lấy…':'Đang xếp…'):phase==='lowering'?'Đang đặt…':phase==='opening'?'Đang mở…':phase==='closing'?'Đang đóng…':phase==='raising'?'Đang dựng…':phase==='standing'?'Mở vali':selected?.state==='PACKED'?'Lấy ra':'Xếp vào';
  return <section className="packing-colorfigure" ref={container} aria-labelledby={id+'-title'} data-packing-phase={phase}>
    <div className="pcf-heading"><span><Luggage size={16} aria-hidden="true"/><b id={id+'-title'}>{practice.active||practiceOnly?'Vali mẫu để thực hành':'Vali của bạn'}</b></span><div className="pcf-tools">{!practice.active&&!practiceOnly&&<button type="button" className="pcf-add" onClick={onAdd} aria-label="Thêm món vào danh sách soạn đồ"><Plus size={18} aria-hidden="true"/></button>}<button type="button" className={'pcf-lid'+(practice.target==='lid'?' mp-is-target':'')} onClick={toggleLid} aria-pressed={pose.current.target===0}>{pose.current.target===1?'Đóng vali':'Mở vali'}<ChevronDown size={14} aria-hidden="true"/></button></div></div>
    <Packing3DViewport frame={{packing,selectedId:selected?.id,zone:group,open:lidPosition,laid:laidPosition,flight,appearance:look}} suspended={suspended||guideOpen} onReadyChange={setSpatialReady} label={`Vali ${poseLabels[phase]}, ${view.packed.length}/${view.items.length} mục đã xếp.`} onAction={action=>{if(action.item)pick(action.item);else if(action.zone)chooseGroup(action.zone);else if(action.lid)toggleLid();}}>
      <svg viewBox={figure.viewBox} role="img" aria-label={`Vali ${poseLabels[phase]}, ${view.packed.length}/${view.items.length} mục đã xếp. Đồ được gom theo ngăn; chọn ngăn để xem đầy đủ.`} onPointerDown={event=>{if(event.button!==0||!active.current)return;const target=event.target as Element;tap.current={x:event.clientX,y:event.clientY,id:event.pointerId,item:target.closest('[data-pack-item]')?.getAttribute('data-pack-item')||null,zone:target.closest('[data-pack-zone]')?.getAttribute('data-pack-zone')||null,lid:!!target.closest('[data-pack-action=lid]')};try{event.currentTarget.setPointerCapture?.(event.pointerId);}catch{}}} onPointerMove={event=>{if(tap.current&&Math.hypot(event.clientX-tap.current.x,event.clientY-tap.current.y)>10)tap.current=null;}} onPointerUp={event=>{const start=tap.current;tap.current=null;if(!start||start.id!==event.pointerId||Math.hypot(event.clientX-start.x,event.clientY-start.y)>10)return;if(start.item)pick(start.item);else if(start.zone)chooseGroup(start.zone);else if(start.lid)toggleLid();}} onPointerCancel={()=>{tap.current=null;}} onLostPointerCapture={()=>{tap.current=null;}}><FigureLayer className="pcf-base-layer" markup={drawing}/><FigureLayer className="pcf-moving-layer" markup={movingDrawing}/></svg>
    </Packing3DViewport>
    <ModelPracticeCoach kind="packing" practice={practice} onStart={onStart} onExit={onExit} suspended={suspended||guideOpen||!canTeach} onChoice={practiceChoice} action={!busy?practice.step?.expect==='case-open'?{label:'Mở vali mẫu',run:toggleLid}:practice.target.startsWith('item:')?{label:'Chọn '+(view.items.find(p=>p.id===practice.target.slice(5))?.title||'món mẫu'),run:()=>pick(practice.target.slice(5))}:requiredItem&&selected?.id!==requiredItem.id?{label:'Chọn '+requiredItem.title,run:()=>pick(requiredItem.id)}:practice.target==='move'?{label:phase!=='open'?'Mở lại vali mẫu':practiceTransfer?.packed?'Xếp món mẫu vào ngăn':'Lấy món mẫu ra',run:moveItem}:undefined:undefined}/>
    <ModelPracticeReference kind="packing" suspended={suspended} onOpenChange={setGuideOpen} onTool={practice.active?undefined:target=>{if(target==='add')onAdd();}}/>
    {(!practiceOnly||practice.active)&&<>
    <PackingAppearance look={look} onChange={choose}/>
    <div className="pcf-summary"><strong>{view.packed.length}<span>/{view.items.length}</span> mục đã xếp</strong><span>{practice.active?'Đồ mẫu · Thực hành':'Chạm ngăn để xem đồ'}</span></div>
    <div className="pcf-zone-rail" role="group" aria-label="Các ngăn trong vali"><button type="button" aria-pressed={group==='all'} onClick={()=>chooseGroup('all')}>Tất cả <b>{view.items.length}</b></button>{view.groups.filter(zone=>zone.items.length).map(zone=><button type="button" data-zone={zone.id} key={zone.id} aria-pressed={group===zone.id} aria-label={`Xem ngăn ${zone.title}, ${zone.packed.length}/${zone.items.length} mục đã xếp`} onClick={()=>chooseGroup(zone.id)}>{zone.title}<b>{zone.packed.length}/{zone.items.length}</b></button>)}</div>
    <button className="pcf-picker-toggle" type="button" aria-expanded={expanded} aria-controls={id+'-picker'} onClick={()=>setExpanded(value=>!value)}><span>{group==='all'?'Chọn vật dụng':view.groups.find(zone=>zone.id===group)?.title}</span><small>{items.length} mục {filter==='packed'?'đã xếp':'chưa xếp'}</small><ChevronDown size={15} data-open={expanded||undefined} aria-hidden="true"/></button>
    {expanded&&<div className="pcf-picker" id={id+'-picker'}>
      <div className="pcf-filters" role="group" aria-label="Lọc đồ trong mô hình"><button type="button" aria-pressed={filter==='pending'} onClick={()=>changeFilter('pending')}>Chưa xếp <span>{scope.filter(item=>item.state!=='PACKED').length}</span></button><button type="button" aria-pressed={filter==='packed'} onClick={()=>changeFilter('packed')}>Đã xếp <span>{scope.filter(item=>item.state==='PACKED').length}</span></button></div>
      <div className="pcf-item-rail" ref={rail} role="group" aria-label={filter==='packed'?'Các món đã xếp':'Các món chưa xếp'}>{items.map(item=><button type="button" className={practice.target==='item:'+item.id?'mp-is-target':''} data-item={item.id} key={item.id} aria-pressed={selected?.id===item.id} aria-label={`Chọn ${item.title}${item.quantity>1?' ×'+item.quantity:''}`} onClick={()=>pick(item.id)}><span className="pcf-item-art"><ItemPicture item={item}/>{item.state==='PACKED'&&<Check size={10} aria-hidden="true"/>}</span><strong>{item.title}</strong><small>{item.quantity>1?'×'+item.quantity:item.core?'Thiết yếu':item.state==='UNDECIDED'?'Chưa xếp':PACK_STATES[item.state]}</small></button>)}</div>
      {!items.length&&<p className="pcf-empty">{filter==='packed'?'Ngăn này chưa có món được đánh dấu xếp.':'Không còn mục chưa xếp trong nhóm này. Lượt kiểm tra trước khi đi vẫn ở danh sách bên dưới.'}</p>}
    </div>}
    {selected?<div className="pcf-selected"><button type="button" className="pcf-details" disabled={practice.active} aria-label={'Chi tiết '+selected.title} onClick={()=>onEdit(selected.id)}><span><strong>{selected.title}{selected.quantity>1?' ×'+selected.quantity:''}</strong><small>{selected.state==='UNDECIDED'?'Chưa xếp':PACK_STATES[selected.state]} · {destination?.title}</small></span><ChevronRight size={16} aria-hidden="true"/></button><button type="button" className={'pcf-move'+(practice.target==='move'?' mp-is-target':'')} aria-disabled={busy} onClick={moveItem}>{selected.state==='PACKED'?<ArrowUpFromLine size={15} aria-hidden="true"/>:<ArrowDownToLine size={15} aria-hidden="true"/>}{transferLabel}</button></div>:<button type="button" className="pcf-first-item" onClick={()=>{if(view.items.length){setGroup('all');setFilter(view.pending.length?'pending':'packed');setSelectedId((view.pending.length?view.pending:view.packed)[0]?.id||'');}else onAdd();}}>{view.items.length?(view.pending.length?'Xem món chưa xếp':'Kiểm tra đồ đã xếp'):<><Plus size={16} aria-hidden="true"/>Thêm món cần mang</>}</button>}
    <div className="pcf-feedback"><p className="pcf-notice" role="status" aria-live="polite">{notice||phaseNotice[phase]}</p>{undoItem&&(!practice.active||practice.state.done)&&<button type="button" onClick={undo} aria-label={'Hoàn tác dấu xếp '+undoItem.title}><RotateCcw size={13} aria-hidden="true"/>Hoàn tác</button>}</div>
    <p className="pcf-caption">Số × là số lượng đã xếp theo danh sách; minh hoạ không đo sức chứa.</p>
    </>}
  </section>;
}

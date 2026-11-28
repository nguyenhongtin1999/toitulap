'use client';

import {LaundryBagArt,LaundryDrySupportArt,LaundrySampleGroup} from './laundry-bag-art';
import {useEffect,useId,useRef,useState} from 'react';
import {ArrowUpRight,Check,ChevronDown,ChevronLeft,ChevronRight,ChevronUp,Droplets,Lock,Palette,Pause,Play,RotateCcw,Shirt,WashingMachine,ZoomIn,ZoomOut} from 'lucide-react';
import {createLaundryMachineFigure} from '../lib/laundry-machine-figure.mjs';
import {createLaundryMachineInput} from '../lib/laundry-machine-3d-input.mjs';
import {LAUNDRY_CAMERA_HOME,LAUNDRY_CAMERA_PREVIEW,LAUNDRY_CAMERA_ZOOM,normalizeLaundryCamera} from '../lib/laundry-machine-camera.mjs';
import {LAUNDRY_MACHINE_APPEARANCE_DEFAULT,LAUNDRY_MACHINE_APPEARANCE_KEY,LAUNDRY_MACHINE_COLOURS,LAUNDRY_MACHINE_DECORATIONS,laundryMachineColour,laundryMachineDecorationSvg,normalizeLaundryMachineAppearance} from '../lib/laundry-machine-appearance.mjs';
import {advanceLaundryMachine,createLaundryMachineState,laundryMachineAction,laundryMachineSummary,LAUNDRY_SIM_PROGRAMS} from '../lib/laundry-machine-simulation.mjs';
import {ModelPracticeCoach,ModelPracticeDose,ModelPracticeReference,useModelPractice} from './model-practice';

type Props={onFollow:(target:'plan'|'dose'|'dry')=>void;suspended?:boolean};
type Camera={yaw:number;pitch:number;zoom:number};
type Appearance={colour:string;decoration:string};

/** The figure stays in the app DOM, so theme, Back gestures and recent-screen captures still work. */
export function LaundryMachineModel({onFollow,suspended=false}:Props){
  const id='la-washer-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const container=useRef<HTMLElement>(null),art=useRef<SVGGElement>(null);
  const surface=useRef<SVGSVGElement>(null),camera=useRef<Camera>({...LAUNDRY_CAMERA_HOME}),active=useRef(false);
  const onPart=useRef<(part:string)=>void>(()=>{});
  const model=useRef(createLaundryMachineState());
  const renderer=useRef<ReturnType<typeof createLaundryMachineFigure>|null>(null);
  if(!renderer.current)renderer.current=createLaundryMachineFigure();
  // Keep this prop object stable. A fresh object lets a React control update
  // replace the live animation frame with the initial empty-machine markup.
  const [initialArt]=useState(()=>({__html:renderer.current!.render(model.current,id)}));
  const [expanded,setExpanded]=useState(false);
  const [guideOpen,setGuideOpen]=useState(false);
  const practice=useModelPractice('laundry'),[dose,setDose]=useState(0);
  const appearance=useRef<Appearance>({...LAUNDRY_MACHINE_APPEARANCE_DEFAULT});
  const [look,setLook]=useState<Appearance>({...LAUNDRY_MACHINE_APPEARANCE_DEFAULT}),[lookOpen,setLookOpen]=useState(false);
  const [zoomBound,setZoomBound]=useState(0),zoomBoundRef=useRef(0);
  const snapshot=()=>({...model.current,...laundryMachineSummary(model.current)});
  const [view,setView]=useState(snapshot);
  const redraw=useRef<()=>void>(()=>{}),wake=useRef<()=>void>(()=>{});
  const paintOnly=useRef<(immediate?:boolean)=>void>(()=>{}),cameraFrame=useRef(0);
  const tap=useRef<{x:number;y:number;pointerId:number;part:string}|null>(null);
  const input=useRef<ReturnType<typeof createLaundryMachineInput>|null>(null);
  if(!input.current)input.current=createLaundryMachineInput({
    getView:()=>camera.current,
    setView:(value:Camera)=>{camera.current=normalizeLaundryCamera(value);paintOnly.current();},
    onTap:(part:string)=>onPart.current(part),
    getSize:()=>{const rect=surface.current?.getBoundingClientRect();return {width:rect?.width||320,height:rect?.height||230};},
  });

  useEffect(()=>{
    let frame=0,last=0,lastPaint=0,lastUi=0,visible=true;
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
    model.current.reducedMotion=preference.matches;
    const updateUi=()=>setView({...model.current,...laundryMachineSummary(model.current)});
    const paint=()=>{
      cancelAnimationFrame(cameraFrame.current);cameraFrame.current=0;
      if(art.current)art.current.innerHTML=renderer.current!.render(model.current,id,expanded?camera.current:LAUNDRY_CAMERA_PREVIEW,appearance.current);
      const bound=camera.current.zoom<=LAUNDRY_CAMERA_ZOOM.min+1e-6?1:camera.current.zoom>=LAUNDRY_CAMERA_ZOOM.max-1e-6?2:0;
      if(bound!==zoomBoundRef.current){zoomBoundRef.current=bound;setZoomBound(bound);}
    };
    const canRun=()=>expanded&&!suspended&&!guideOpen&&visible&&!document.hidden;
    const hasMotion=()=>!!model.current.motion||model.current.run&&!model.current.paused;
    const stop=()=>{cancelAnimationFrame(frame);cancelAnimationFrame(cameraFrame.current);cameraFrame.current=0;frame=0;last=0;lastPaint=0;};
    const loop=(now:number)=>{
      frame=0;
      if(!canRun()){last=0;return;}
      if(!last)last=now;
      if(!lastPaint||now-lastPaint>=50){
        advanceLaundryMachine(model.current,(now-last)/1000);
        last=now;lastPaint=now;
        paint();
        if(now-lastUi>=200||!hasMotion()){updateUi();lastUi=now;}
      }
      if(hasMotion())frame=requestAnimationFrame(loop);else{last=0;lastPaint=0;}
    };
    const start=()=>{if(!frame&&canRun()&&hasMotion())frame=requestAnimationFrame(loop);};
    redraw.current=()=>{paint();updateUi();};wake.current=start;
    // Coalesce touch events into one drawing per display frame. Button actions
    // and pointer release flush immediately, including the final drag position.
    paintOnly.current=(immediate=false)=>{
      if(immediate){paint();return;}
      if(!cameraFrame.current&&canRun())cameraFrame.current=requestAnimationFrame(()=>{cameraFrame.current=0;if(canRun())paint();});
    };
    const enableSpatial=()=>{active.current=canRun();if(!active.current)input.current?.cancel();};
    const onVisibility=()=>{tap.current=null;input.current?.cancel();stop();enableSpatial();if(canRun())paint();start();};
    const onPreference=()=>{model.current.reducedMotion=preference.matches;paint();};
    const observer=typeof IntersectionObserver==='undefined'?null:new IntersectionObserver(entries=>{
      visible=!!entries[0]?.isIntersecting;
      enableSpatial();
      if(!visible){tap.current=null;stop();}else{paint();start();}
    },{threshold:.05});
    if(container.current)observer?.observe(container.current);
    document.addEventListener('visibilitychange',onVisibility);
    preference.addEventListener('change',onPreference);
    enableSpatial();paint();updateUi();start();
    return()=>{
      tap.current=null;input.current?.cancel();stop();observer?.disconnect();active.current=false;
      document.removeEventListener('visibilitychange',onVisibility);
      preference.removeEventListener('change',onPreference);
      redraw.current=()=>{};paintOnly.current=()=>{};wake.current=()=>{};
    };
  },[expanded,id,suspended,guideOpen]);

  useEffect(()=>{
    try{
      const saved=window.localStorage.getItem(LAUNDRY_MACHINE_APPEARANCE_KEY);
      if(saved){const value=normalizeLaundryMachineAppearance(JSON.parse(saved));appearance.current=value;setLook(value);paintOnly.current(true);}
    }catch{}
  },[]);
  const chooseLook=(patch:Partial<Appearance>)=>{
    const value=normalizeLaundryMachineAppearance({...appearance.current,...patch});
    appearance.current=value;setLook(value);paintOnly.current(true);
    try{window.localStorage.setItem(LAUNDRY_MACHINE_APPEARANCE_KEY,JSON.stringify(value));}catch{}
  };
  const colour=laundryMachineColour(look.colour),decoration=LAUNDRY_MACHINE_DECORATIONS.find(item=>item.id===look.decoration)||LAUNDRY_MACHINE_DECORATIONS[0];

  const act=(action:string)=>{
    if(suspended||guideOpen)return;
    if(action==='reset'&&practice.lesson){startPractice(practice.lesson.id);return;}
    if(action.startsWith('program:')&&practice.active&&action!=='program:0'){practice.respond('Bài này dùng chương trình Thường của máy mẫu. Bạn có thể thử chế độ khác khi tự khám phá.');return;}
    if(action==='soap'&&practice.state.id==='washer-dose'&&practice.step?.expect!=='soap-added'){
      practice.respond('Đong đủ lượng mẫu, rồi chạm khoang II đang được chỉ dẫn.');return;
    }
    laundryMachineAction(model.current,action);
    if(practice.active&&!practice.state.done)practice.respond(model.current.notice);else practice.note(model.current.notice);
    redraw.current();wake.current();
  };
  const startPractice=(topic:string)=>{model.current={...createLaundryMachineState(),reducedMotion:model.current.reducedMotion};if(topic==='washer-drying')Object.assign(model.current,{done:true,clean:true,laundry:'drum',notice:'Mẻ mẫu đã kết thúc. Mở cửa để lấy đồ mẫu ra.'});camera.current={...LAUNDRY_CAMERA_HOME};setDose(0);practice.start(topic);setExpanded(true);redraw.current();};
  const exitPractice=()=>{practice.exit();};
  useEffect(()=>{
    if(!practice.active){if(view.run&&view.phase)practice.note(({fill:'Nước đang vào lồng. Cửa khóa khi máy chạy.',wash:'Lồng đảo đồ cùng nước và chất giặt.',rinse:'Nước mới giũ phần chất giặt còn lại.',drain:'Máy xả nước trước giai đoạn tiếp.',spin:'Vắt tách bớt nước; đồ vẫn có thể còn ẩm.'} as Record<string,string>)[view.phase]||'');return;}
    const expected=practice.step?.expect;if(!expected||suspended||guideOpen)return;
    const program=LAUNDRY_SIM_PROGRAMS[view.prog],seenPhase=(phase:string,from:number)=>view.run&&!view.paused&&view.phase===phase&&view.tau>=from+.8;
    const checks:Record<string,boolean>={'drawer-open':view.drawer>=.999&&!view.motion,'drawer-closed':view.drawer===0&&!view.motion,'loaded':view.laundry==='drum'&&!view.motion,'soap-added':view.soapLvl>0&&!view.motion,'running':view.run&&!view.paused,'phase-wash':seenPhase('wash',program.fill),'phase-rinse':seenPhase('rinse',program.rinseStart),'phase-spin':seenPhase('spin',program.drain),'unloaded':view.clean&&view.laundry==='basket'&&!view.motion};
    if(checks[expected]){
      const progressed=practice.observe(expected);
      // Hold a representative native frame while the learner hears or reads its explanation.
      if(progressed&&practice.state.id==='washer-cycle'&&['running','phase-wash','phase-rinse','phase-spin'].includes(expected)&&model.current.run&&!model.current.paused){laundryMachineAction(model.current,'start');redraw.current();}
    }
  },[practice.state.id,practice.state.at,view.drawer,view.motion,view.laundry,view.soapLvl,view.run,view.paused,view.phase,view.tau,view.prog,view.clean,suspended,guideOpen]);
  const toggle=()=>{
    if(practice.active)practice.exit();
    if(expanded&&model.current.run&&!model.current.paused)act('start');
    setExpanded(value=>!value);
  };
  const busy=!!view.motion,unloaded=view.clean&&view.laundry==='basket'&&!busy;
  const needsDrawer=practice.target.startsWith('compartment-')&&view.drawer<.999;
  const practiceAction=busy?undefined:practice.active&&view.run&&view.paused?{label:'Tiếp tục máy mẫu',run:()=>act('start')}:needsDrawer?{label:'Mở lại ngăn chất giặt',run:()=>act('drawer')}:practice.step?.expect==='running'&&view.door>0?{label:'Đóng cửa máy trước khi chạy',run:()=>act('door')}:practice.step?.expect==='running'&&view.drawer>0?{label:'Đóng ngăn chất giặt trước khi chạy',run:()=>act('drawer')}:practice.step?.expect==='loaded'?{label:'Cho đồ mẫu vào lồng',run:()=>act('load')}:practice.step?.expect==='drawer-open'?{label:'Kéo ngăn chất giặt',run:()=>act('drawer')}:practice.step?.expect==='drawer-closed'?{label:'Đóng ngăn chất giặt',run:()=>act('drawer')}:practice.step?.expect==='soap-added'&&view.soapLvl===0?{label:'Thêm chất giặt mẫu',run:()=>act('soap')}:practice.step?.expect==='running'?{label:'Chạy máy mẫu',run:()=>act('start')}:practice.step?.expect==='unloaded'&&view.done?{label:'Mở cửa lấy đồ mẫu',run:()=>act('door')}:undefined;
  const detergentReady=view.prog!==2&&(view.run||view.done||view.clean||view.soapLvl>0&&!busy);
  const primaryAction=view.done?'door':unloaded?'reset':'start';
  const nextLabel=busy?'Đang thao tác…':view.done?'Lấy đồ ra':unloaded?'Thử mẻ mới':view.run?(view.paused?'Tiếp tục':'Tạm dừng'):'Chạy thử';
  const doorLabel=view.run?'Cửa đang khóa':view.doorT?'Đóng cửa':'Mở cửa';
  const partAction=(part:string)=>{
    if(suspended||guideOpen)return;
    if(!expanded)setExpanded(true);
    if(part.startsWith('compartment-')){
      if(practice.active){if(practice.send(part)&&practice.state.id==='washer-dose'){laundryMachineAction(model.current,'soap');redraw.current();wake.current();}}
      else practice.note(part==='compartment-main'?'II là giặt chính trên máy mẫu. Vị trí khoang có thể khác ở máy thật.':part==='compartment-softener'?'Hình hoa là khoang nước xả. Không vượt MAX của khoang.':'I là khoang giặt sơ; chỉ dùng khi chương trình có yêu cầu.');
    }else if(part==='dial')act('program:'+((model.current.prog+1)%LAUNDRY_SIM_PROGRAMS.length));
    else if(['door','drawer','start'].includes(part))act(part);
  };
  onPart.current=partAction;
  const cameraKey=(key:string)=>{if(active.current&&input.current?.key(key))paintOnly.current(true);};

  return <section ref={container} className="la-machine-model" data-practice-target={needsDrawer?'drawer':practice.target||undefined} data-expanded={expanded||undefined} aria-labelledby={id+'-heading'}>
    <header className="la-machine-heading">
      <div><span className="la-eyebrow"><WashingMachine size={13} aria-hidden="true"/>MÁY GIẶT TƯƠNG TÁC</span><h3 id={id+'-heading'}>Thử một mẻ giặt</h3><p>Cho đồ vào, chọn chế độ.<br/>Kéo ngang để xem từng góc máy.</p></div>
      <span className="la-machine-sticker" aria-hidden="true">XOAY<br/>360°</span>
    </header>
    <div className="la-machine-stage" data-spatial={expanded?'ready':'idle'}>
      <span className="la-machine-stage-label">CỬA TRƯỚC · MÔ PHỎNG</span>
      <svg ref={surface} viewBox={expanded?renderer.current.rotationViewBox:renderer.current.viewBox} role={expanded?'group':'img'} tabIndex={expanded?0:undefined} aria-describedby={expanded?id+'-spatial-hint':undefined} aria-label="Mô hình máy giặt cửa trước màu xanh mint, có cửa mở, ngăn chất giặt, lồng quay và giỏ quần áo" onPointerDown={event=>{
        if(event.button!==0)return;
        const part=(event.target as Element).closest('[data-act]')?.getAttribute('data-act');
        if(expanded){
          if(!active.current)return;
          input.current?.down(event,part||null);
          try{event.currentTarget.setPointerCapture?.(event.pointerId);}catch{}
          return;
        }
        if(!part)return;
        tap.current={x:event.clientX,y:event.clientY,pointerId:event.pointerId,part};
        try{event.currentTarget.setPointerCapture?.(event.pointerId);}catch{}
      }} onPointerMove={event=>{
        if(expanded){if(active.current&&input.current?.move(event))event.preventDefault();return;}
        const start=tap.current;
        if(start&&Math.hypot(event.clientX-start.x,event.clientY-start.y)>10)tap.current=null;
      }} onPointerUp={event=>{
        if(expanded){if(active.current){if(input.current?.up(event))event.preventDefault();paintOnly.current(true);}return;}
        const start=tap.current;tap.current=null;
        if(!start||start.pointerId!==event.pointerId||Math.hypot(event.clientX-start.x,event.clientY-start.y)>10)return;
        event.preventDefault();partAction(start.part);
      }} onPointerCancel={()=>{tap.current=null;input.current?.cancel();}} onLostPointerCapture={()=>input.current?.cancel()} onKeyDown={event=>{if(expanded&&active.current&&input.current?.key(event.key)){paintOnly.current(true);event.preventDefault();}}}><g ref={art} dangerouslySetInnerHTML={initialArt}/></svg>
      <span className="la-machine-model-badge"><span/>{expanded?view.label:'Một mô hình, từng thao tác thật'}</span>
    </div>

    <ModelPracticeCoach kind="laundry" practice={practice} onStart={startPractice} onExit={exitPractice} suspended={suspended||guideOpen} action={practiceAction} onChoice={value=>{if(!suspended&&!guideOpen)practice.send(value);}}>
      {practice.state.id==='washer-sort'&&<LaundrySampleGroup/>}{practice.state.id==='washer-drying'&&practice.step?.expect!=='unloaded'&&<LaundryDrySupportArt/>}{practice.state.id==='washer-bags'&&<div className="lf-model-bag"><LaundryBagArt kind={practice.step?.expect==='bag-small'?'soft':practice.step?.expect==='bag-shape'?'shape':'space'}/></div>}{practice.state.done&&['washer-sort','washer-bags','washer-drying'].includes(practice.state.id||'')&&<button type="button" className="life-secondary" onClick={()=>onFollow(practice.state.id==='washer-drying'?'dry':'plan')}>Xem trước cách áp dụng cho đồ thật</button>}
      {practice.step?.expect==='measured'&&<ModelPracticeDose amount={dose} onChange={setDose} disabled={suspended} onConfirm={()=>{if(dose===30)practice.send('measured');else practice.respond(`Đang có ${dose} ml. Nhãn bài tập yêu cầu 30 ml; hãy đong lại.`);}}/>}
      {view.drawer>.99&&!view.motion&&<div className="mp-choices" role="group" aria-label="Các khoang trên máy mẫu">{[['compartment-prewash','I · Giặt sơ'],['compartment-main','II · Giặt chính'],['compartment-softener','✿ · Nước xả']].map(([part,label])=><button key={part} type="button" disabled={suspended} className={practice.target===part?'mp-is-target':''} onClick={()=>partAction(part)}>{label}</button>)}</div>}
    </ModelPracticeCoach>
    <ModelPracticeReference kind="laundry" suspended={suspended} onOpenChange={setGuideOpen} onTool={target=>onFollow(target as 'plan'|'dose'|'dry')}/>

    {expanded&&<div className="la-machine-spatial-controls">
        <p id={id+'-spatial-hint'}>Kéo ngang để xoay · Chụm để thu phóng<span className="la-machine-sr-only">. Dùng chuột kéo lên xuống để đổi góc nhìn. Hoặc dùng các phím mũi tên, cộng, trừ và Home.</span></p>
        <div className="la-machine-camera-tools" role="group" aria-label="Điều chỉnh góc nhìn 3D">
          <button type="button" aria-label="Xoay máy sang trái" onClick={()=>cameraKey('ArrowLeft')}><ChevronLeft size={18} aria-hidden="true"/></button>
          <button type="button" className="la-machine-camera-home" onClick={()=>cameraKey('Home')}><RotateCcw size={14} aria-hidden="true"/>Góc ban đầu</button>
          <button type="button" aria-label="Xoay máy sang phải" onClick={()=>cameraKey('ArrowRight')}><ChevronRight size={18} aria-hidden="true"/></button>
          <span aria-hidden="true"/>
          <button type="button" aria-label="Thu nhỏ mô hình" disabled={zoomBound===1} onClick={()=>cameraKey('-')}><ZoomOut size={17} aria-hidden="true"/></button>
          <button type="button" aria-label="Phóng to mô hình" disabled={zoomBound===2} onClick={()=>cameraKey('+')}><ZoomIn size={17} aria-hidden="true"/></button>
        </div>
    </div>}

    <div className="la-machine-appearance">
      <button type="button" className="la-machine-look-toggle" aria-label="Màu và trang trí máy giặt" aria-expanded={lookOpen} aria-controls={id+'-look'} onClick={()=>setLookOpen(value=>!value)}>
        <span className="la-machine-look-colour" data-metallic={colour.finish==='metallic'||undefined} style={{backgroundColor:colour.l}} aria-hidden="true"><Palette size={17}/></span>
        <span><b>Màu &amp; trang trí</b><small>{colour.label} · {decoration.label}</small></span>
        <ChevronDown size={16} data-open={lookOpen||undefined} aria-hidden="true"/>
      </button>
      {lookOpen&&<div className="la-machine-look-picker" id={id+'-look'}>
        <div className="la-machine-look-label"><b>Màu máy</b><button type="button" aria-label="Đặt lại màu và trang trí" onClick={()=>chooseLook(LAUNDRY_MACHINE_APPEARANCE_DEFAULT)}><RotateCcw size={12} aria-hidden="true"/>Đặt lại</button></div>
        <div className="la-machine-colours" role="group" aria-label="Màu máy giặt">{LAUNDRY_MACHINE_COLOURS.map(item=><button key={item.id} type="button" aria-label={'Màu máy: '+item.label} aria-pressed={look.colour===item.id} onClick={()=>chooseLook({colour:item.id})}><span data-metallic={item.finish==='metallic'||undefined} style={{backgroundColor:item.l}} aria-hidden="true">{look.colour===item.id&&<Check size={16} strokeWidth={2.5}/>}</span><small>{item.label}</small></button>)}</div>
        <div className="la-machine-look-label"><b>Trang trí</b><span>Phối theo ý bạn</span></div>
        <div className="la-machine-decorations" role="group" aria-label="Kiểu trang trí máy giặt">{LAUNDRY_MACHINE_DECORATIONS.map(item=><button key={item.id} type="button" aria-label={'Trang trí: '+item.label} aria-pressed={look.decoration===item.id} onClick={()=>chooseLook({decoration:item.id})}><span className="la-machine-decoration-preview" data-metallic={colour.finish==='metallic'||undefined} style={{backgroundColor:colour.l}} aria-hidden="true">{item.id==='plain'?<WashingMachine size={25} strokeWidth={1.5}/>:<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" dangerouslySetInnerHTML={{__html:laundryMachineDecorationSvg(item.id,colour.finish==='metallic')}}/>}</span><span>{item.label}</span>{look.decoration===item.id&&<Check className="la-machine-look-selected" size={13} strokeWidth={2.5} aria-hidden="true"/>}</button>)}</div>
      </div>}
    </div>

    {!expanded&&<button type="button" className="la-machine-launch" aria-expanded={false} aria-controls={id+'-controls'} onClick={toggle}><Play size={16} fill="currentColor" aria-hidden="true"/>Thử máy giặt<ChevronDown size={17} aria-hidden="true"/></button>}
    <div id={id+'-controls'} hidden={!expanded}>{expanded&&<>
      <div className="la-machine-controls">
        <div className="la-machine-steps" aria-label="Các bước mô phỏng">{['Cho đồ',view.prog===2?'Bỏ qua':'Chất giặt','Chạy máy','Lấy đồ'].map((label,index)=><span key={index} aria-label={index===1&&view.prog===2?'Bỏ qua chất giặt khi chỉ vắt':undefined} data-active={index===view.step||undefined} data-complete={index<view.step||undefined}>{index<view.step?<Check size={11} aria-hidden="true"/>:<b>{index+1}</b>}{label}</span>)}</div>
        <div className="la-machine-prep">
          <button type="button" className={practice.target==='load'?'mp-is-target':''} data-complete={view.laundry==='drum'||undefined} aria-disabled={view.run||busy} onClick={()=>act('load')}><Shirt size={17} aria-hidden="true"/>{view.laundry==='drum'?'Đã cho đồ':'Cho đồ vào'}{view.laundry==='drum'&&<Check size={13} aria-hidden="true"/>}</button>
          <button type="button" className={practice.target==='soap'?'mp-is-target':''} data-complete={detergentReady||undefined} aria-disabled={view.run||busy||view.prog===2} onClick={()=>act('soap')}><Droplets size={17} aria-hidden="true"/>{view.prog===2?'Bỏ qua chất giặt':detergentReady?'Đã thêm chất giặt':'Thêm chất giặt'}{detergentReady&&<Check size={13} aria-hidden="true"/>}</button>
        </div>
        <div className="la-machine-programs" role="group" aria-label="Chọn chương trình mô phỏng">{LAUNDRY_SIM_PROGRAMS.map((program,index)=><button key={program.id} type="button" aria-pressed={view.prog===index} aria-disabled={view.run||busy||view.done} onClick={()=>act('program:'+index)}>{program.label}<small>{program.T} giây</small></button>)}</div>
        <div className="la-machine-cycle"><div><span>{view.label}</span><strong aria-live="off">00:{String(view.seconds).padStart(2,'0')}<small>MÔ PHỎNG</small></strong></div><div className="la-machine-track" role="progressbar" aria-label="Tiến trình chu trình mô phỏng" aria-valuenow={Math.round(view.progress*100)} aria-valuemin={0} aria-valuemax={100}><span style={{width:(view.progress*100)+'%'}}/></div></div>
        <div className="la-machine-run"><button type="button" className="la-machine-primary" aria-disabled={busy} onClick={()=>act(primaryAction)}>{view.done?<Shirt size={16} aria-hidden="true"/>:unloaded?<RotateCcw size={16} aria-hidden="true"/>:view.run&&!view.paused?<Pause size={16} aria-hidden="true"/>:<Play size={16} aria-hidden="true"/>}{nextLabel}</button>{view.done?<button type="button" className="la-machine-door" onClick={()=>onFollow('dry')}>Cách phơi<ArrowUpRight size={15} aria-hidden="true"/></button>:<button type="button" className="la-machine-door" aria-disabled={view.run||busy} onClick={()=>act('door')}>{view.run&&<Lock size={14} aria-hidden="true"/>}{doorLabel}</button>}</div>
        <p className="la-machine-notice" role="status" aria-live="polite">{view.notice}</p>
        <div className="la-machine-bottom"><button type="button" onClick={()=>act('reset')}><RotateCcw size={13} aria-hidden="true"/>Làm lại</button><button type="button" aria-expanded={true} aria-controls={id+'-controls'} onClick={toggle}>Thu gọn<ChevronUp size={15} aria-hidden="true"/></button></div>
      </div>
      <footer className="la-machine-footer"><p>Mô phỏng rút gọn, không điều khiển máy thật. Khi giặt, ưu tiên nhãn đồ và hướng dẫn của máy.</p><button type="button" onClick={()=>onFollow(view.clean?'dry':view.soapLvl>0?'plan':'dose')}>{view.clean?'Chọn cách phơi':view.soapLvl>0?'Chọn cách giặt phù hợp':'Đong chất giặt cho mẻ thật'}<ArrowUpRight size={14} aria-hidden="true"/></button></footer>
    </>}</div>
  </section>;
}

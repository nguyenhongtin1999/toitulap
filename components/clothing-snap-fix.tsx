'use client';
import {useCallback,useEffect,useRef,useState,type PointerEvent as ReactPointerEvent} from 'react';
import {Brush,Eraser,RotateCw,Undo2} from 'lucide-react';
import type {CutShot} from '../lib/garment-cutter';

/** Một nét tô: 1 là giữ lại, 2 là xoá bớt. Toạ độ tính theo phần của ảnh nên xoay ảnh nét vẫn đúng chỗ. */
export type SnapStroke={mode:1|2;size:number;points:[number,number][]};
const SIZES=[.022,.045,.085];
const cutter=()=>import('../lib/garment-cutter');

/** Ghi các nét lên lưới mà bộ tách nền hiểu; nét sau đè nét trước. */
function paint(strokes:SnapStroke[],columns:number,rows:number){
 const grid=new Uint8Array(columns*rows),long=Math.max(columns,rows);
 for(const {mode,size,points} of strokes){const radius=Math.max(1,size*long/2);let last=points[0];
  for(const point of points){const steps=Math.max(1,Math.ceil(Math.hypot((point[0]-last[0])*columns,(point[1]-last[1])*rows)/(radius*.5)));
   for(let step=0;step<=steps;step++){const x=(last[0]+(point[0]-last[0])*step/steps)*columns,y=(last[1]+(point[1]-last[1])*step/steps)*rows;
    for(let v=Math.max(0,Math.floor(y-radius));v<=Math.min(rows-1,Math.ceil(y+radius));v++)for(let u=Math.max(0,Math.floor(x-radius));u<=Math.min(columns-1,Math.ceil(x+radius));u++)if((u+.5-x)**2+(v+.5-y)**2<=radius*radius)grid[v*columns+u]=mode;}
   last=point;}}
 return grid;
}

/** Sửa nét cắt bằng ngón tay: phần nào thiếu thì tô giữ lại, phần nào thừa thì tô xoá. Bộ tách nền tự bám theo mép vải. */
export function ClothingSnapFix({shot,strokes:before,onDone,onCancel}:{shot:CutShot;strokes:SnapStroke[];onDone:(shot:CutShot,strokes:SnapStroke[])=>void;onCancel:()=>void}){
 const canvas=useRef<HTMLCanvasElement>(null),drawing=useRef<SnapStroke|null>(null),turn=useRef(0);
 const [now,setNow]=useState(shot),[strokes,setStrokes]=useState(before),[mode,setMode]=useState<1|2>(2),[size,setSize]=useState(1),[busy,setBusy]=useState(false);
 const ratio=now.photo.height/now.photo.width;
 const draw=useCallback(()=>{
  const surface=canvas.current,pen=surface?.getContext('2d');if(!surface||!pen)return;const w=surface.width=Math.round(surface.clientWidth*Math.min(2.5,window.devicePixelRatio||1))||600,h=surface.height=Math.round(w*ratio);
  pen.fillStyle='#ffffff';pen.fillRect(0,0,w,h);pen.globalAlpha=.24;pen.drawImage(now.photo.canvas,0,0,w,h);pen.globalAlpha=1;pen.drawImage(now.cut,0,0,w,h);
 },[now,ratio]);
 useEffect(()=>{draw();window.addEventListener('resize',draw);return()=>window.removeEventListener('resize',draw);},[draw]);
 const redo=async(next:SnapStroke[],base=now)=>{
  const run=++turn.current;setStrokes(next);setBusy(true);
  try{const {recut,shotGrid}=await cutter(),{columns,rows}=await shotGrid(base.photo),result=await recut(base,paint(next,columns,rows));if(run!==turn.current)return;if(result)setNow({...result,tilt:base.tilt});}
  catch{/* giữ bản đang có, nét vừa tô vẫn thử lại được ở nét sau */}
  if(run===turn.current)setBusy(false);
 };
 const spot=(event:ReactPointerEvent<HTMLCanvasElement>):[number,number]=>{const box=event.currentTarget.getBoundingClientRect();return [(event.clientX-box.left)/box.width,(event.clientY-box.top)/box.height];};
 const line=(from:[number,number],to:[number,number],stroke:SnapStroke)=>{const surface=canvas.current,pen=surface?.getContext('2d');if(!surface||!pen)return;const {width:w,height:h}=surface;pen.strokeStyle=stroke.mode===1?'#1f9d5b99':'#e0355099';pen.lineWidth=stroke.size*Math.max(w,h);pen.lineCap='round';pen.beginPath();pen.moveTo(from[0]*w,from[1]*h);pen.lineTo(to[0]*w+.01,to[1]*h);pen.stroke();};
 const start=(event:ReactPointerEvent<HTMLCanvasElement>)=>{if(!event.isPrimary)return;event.currentTarget.setPointerCapture?.(event.pointerId);const point=spot(event);drawing.current={mode,size:SIZES[size],points:[point]};line(point,point,drawing.current);};
 const move=(event:ReactPointerEvent<HTMLCanvasElement>)=>{const stroke=drawing.current;if(!stroke||!event.isPrimary)return;const point=spot(event),last=stroke.points.at(-1)!;if(Math.hypot(point[0]-last[0],point[1]-last[1])<.004)return;line(last,point,stroke);stroke.points.push(point);};
 const end=()=>{const stroke=drawing.current;drawing.current=null;if(stroke)void redo([...strokes,stroke]);};
 const rotate=async()=>{turn.current++;const {turnShot}=await cutter();setStrokes(strokes.map(stroke=>({...stroke,points:stroke.points.map(([x,y])=>[1-y,x] as [number,number])})));setNow(turnShot(now));setBusy(false);};
 return <section className="cl-snap-fix">
  <header><h2 tabIndex={-1} data-page-title>Sửa nét cắt</h2><p>{mode===2?'Tô lên phần thừa để xoá.':'Tô lên phần bị mất để lấy lại.'}</p></header>
  <div className="cl-snap-canvas" data-busy={busy||undefined} style={{'--shape':String(ratio)} as React.CSSProperties}><canvas ref={canvas} role="img" aria-label="Ảnh món đồ đang sửa nét cắt" style={{aspectRatio:String(1/ratio)}} onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end}/></div>
  <div className="cl-snap-tools">
   <div role="group" aria-label="Cách tô">{([[2,'Xoá bớt',Eraser],[1,'Giữ lại',Brush]] as const).map(([value,title,Icon])=><button type="button" key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}><Icon size={19} strokeWidth={2.2}/>{title}</button>)}</div>
   <div role="group" aria-label="Cỡ nét">{SIZES.map((value,index)=><button type="button" key={value} aria-pressed={size===index} aria-label={['Nét nhỏ','Nét vừa','Nét to'][index]} onClick={()=>setSize(index)}><i style={{width:8+index*7,height:8+index*7}}/></button>)}</div>
  </div>
  <div className="cl-snap-tools is-low"><button type="button" disabled={!strokes.length} onClick={()=>void redo(strokes.slice(0,-1))}><Undo2 size={19} strokeWidth={2.2}/>Hoàn tác</button><button type="button" onClick={()=>void rotate()}><RotateCw size={19} strokeWidth={2.2}/>Xoay ảnh</button></div>
  <div className="cl-snap-go"><button type="button" className="cl-button is-sun" disabled={busy} onClick={()=>onDone(now,strokes)}>Xong</button><button type="button" className="cl-button is-card" onClick={onCancel}>Bỏ sửa</button></div>
 </section>;
}

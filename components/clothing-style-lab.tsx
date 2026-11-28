'use client';
import {useState,type CSSProperties,type ComponentProps} from 'react';
import {ArrowRight,Check,ChevronLeft,ChevronRight,Disc3,Layers,Lightbulb,LockKeyhole,WashingMachine} from 'lucide-react';
import {CLOTHING_LOOKS,type ClothingLook,type ClothingPiece} from '../content/clothing-catalog';
import type {ClothingBoard} from '../lib/clothing-types';
import {compareClothingLooks} from '../lib/clothing-discovery.mjs';
import {clothingRewearChoice,clothingCompareCriterion,clothingRewearIdeas,clothingTurntableMesh,CLOTHING_TURNTABLE_GEOMETRY} from '../lib/clothing-style-lab.mjs';
import {clothingVolumeCursor} from '../lib/clothing-volumes.mjs';
import {clothingMaterialFinish} from '../lib/clothing-color-desk.mjs';
import {ClothingCompareDetail,ClothingRewearDetail} from './clothing-discovery';
import {ClothingFinishPicker} from './clothing-color-desk';
import {ClothingPhysicalSurface} from './clothing-materials';
import {ClothingSolidCard} from './clothing-volumes';
import {ClothingPhoto} from './clothing-ui';
import {GarmentSketch,OutfitCanvas} from './clothing-art';

type Wardrobe=Record<string,'ready'|'laundry'>;
type Focus='both'|'a'|'b';
type Comparison=NonNullable<ReturnType<typeof compareClothingLooks>>;
const finishStyle=(id:string)=>{const finish=clothingMaterialFinish(id);return {'--desk-shell':finish.shell,'--desk-edge':finish.edge,'--desk-liner':finish.liner} as CSSProperties;};

type BenchProps={comparison:Comparison;still:boolean;focus:Focus;finish:string;message:string;onFocus:(focus:Focus)=>void;onFinish:(id:string)=>void;onCriterion:(criterion:'ready'|'pieces')=>void;onUse:(look:ClothingLook)=>void};
export function ClothingCompareBenchView({comparison,still,focus,finish,message,onFocus,onFinish,onCriterion,onUse}:BenchProps){
 const {entries}=comparison;
 return <section className={'clothing-compare-bench focus-'+focus} style={finishStyle(finish)} aria-label="Bàn đèn so sánh outfit">
  <div className="clothing-material-heading"><div><span className="clothing-kicker">LIGHT TABLE / HAI GU CẠNH NHAU</span><h3>Nhìn kỹ. Chọn dễ hơn.</h3></div><Lightbulb size={23}/></div>
  <ClothingPhysicalSurface material="metal" still={still} className="clothing-compare-bench-surface"><div className="clothing-compare-bench-scene">
   <span className="clothing-lab-ground" aria-hidden="true"/>
   <div className="clothing-lightbox-base" aria-hidden="true"><ClothingSolidCard kind="cover" front={<><span className="clothing-lightbox-inscription">MẶC GÌ / STYLE LAB</span><i className="clothing-lightbox-led"/></>} back={<span/>}/></div>
   {entries.map(({look},index)=><div className={'clothing-lightbox-frame frame-'+(index?'b':'a')} key={look.id}>
    <ClothingSolidCard kind="cover" front={<><span className="clothing-lightbox-plaque" aria-hidden="true">{index?'B':'A'}</span><button type="button" className="clothing-lightbox-photo" aria-label={'Xem kỹ bộ '+(index?'B':'A')+': '+look.title} aria-pressed={focus===(index?'b':'a')} onClick={()=>onFocus(index?'b':'a')}><ClothingPhoto look={look}/></button><span className="clothing-lightbox-film" aria-hidden="true">OUTFIT / {index?'02':'01'}</span></>} back={<span className="clothing-lightbox-back"><i/><small>MẶC GÌ</small></span>}/>
    <span className="clothing-lightbox-hinge" aria-hidden="true"/>
   </div>)}
  </div></ClothingPhysicalSurface>
  <div className="clothing-lab-rocker" aria-label="Chọn outfit trên bàn đèn">{([['both','Cả hai'],['a','Bộ A'],['b','Bộ B']] as [Focus,string][]).map(([id,label])=><button type="button" key={id} aria-pressed={focus===id} onClick={()=>onFocus(id)}>{label}</button>)}</div>
  <ClothingFinishPicker selected={clothingMaterialFinish(finish).id} onPick={onFinish} label="Màu bàn đèn"/>
  <div className="clothing-compare-criteria"><button type="button" onClick={()=>onCriterion('ready')}><Check size={15}/>Tỉ lệ sẵn sàng cao hơn</button><button type="button" onClick={()=>onCriterion('pieces')}><Layers size={15}/>Bộ có ít món hơn</button></div>
  {message&&<p className="clothing-lab-feedback" role="status">{message}</p>}
  <div className="clothing-bench-details">{entries.map(({look,pieces,ready,laundry,unrecorded},index)=>{const id=index?'b':'a';return <article className={'clothing-bench-outfit outfit-'+id} key={look.id} hidden={focus!=='both'&&focus!==id}>
   <span className="clothing-bench-letter">{index?'B':'A'}<small>{look.style}</small></span><h3>{look.title}</h3>
   <div className="clothing-bench-colors" aria-label={'Màu của '+look.title}>{[...new Set(pieces.map(piece=>piece.hex))].map(hex=><i key={hex} style={{backgroundColor:hex}} role="img" aria-label={pieces.filter(piece=>piece.hex===hex).map(piece=>piece.color).join(', ')}/>)}</div>
   <span className="clothing-bench-count">{pieces.length} món · {look.occasions.join(' / ')}</span>
   <dl className="clothing-bench-inventory"><div><dt>Sẵn sàng</dt><dd>{ready.length}/{pieces.length}</dd></div><div><dt>Đang giặt</dt><dd>{laundry.length}</dd></div><div><dt>Chưa ghi</dt><dd>{unrecorded.length}</dd></div></dl>
   <button type="button" className="clothing-primary clothing-full" aria-label={'Phối outfit '+look.title} onClick={()=>onUse(look)}>Phối bộ {index?'B':'A'}<ArrowRight size={16}/></button>
  </article>;})}</div>
 </section>;
}
export function ClothingCompareLab(props:ComponentProps<typeof ClothingCompareDetail>&{still:boolean}){
 const [focus,setFocus]=useState<Focus>('both'),[finish,setFinish]=useState('sky'),[message,setMessage]=useState('');
 const comparison=compareClothingLooks(props.looks,props.catalog,props.wardrobe);
 const choose=(value:Focus)=>{setFocus(value);setMessage('');};
 const criterion=(value:'ready'|'pieces')=>{if(!comparison)return;const next=clothingCompareCriterion(comparison.entries,value);setFocus(next);setMessage(next==='both'?(value==='ready'?'Hai bộ có cùng tỉ lệ món sẵn sàng.':'Hai bộ có cùng số món.'):('Đang xem bộ '+(next==='a'?'A':'B')+(value==='ready'?' có tỉ lệ món được ghi sẵn sàng cao hơn.':' có ít món hơn.')));};
 return <ClothingCompareDetail {...props} stage={comparison?<ClothingCompareBenchView comparison={comparison} still={props.still} focus={focus} finish={finish} message={message} onFocus={choose} onFinish={setFinish} onCriterion={criterion} onUse={props.onUse}/>:undefined}/>;
}

type TurntableProps={piece:ClothingPiece;catalog:ClothingPiece[];wardrobe:Wardrobe;boards:ClothingBoard[];tab:'looks'|'boards';onlyOwned:boolean;still:boolean;onUsePiece:(piece:ClothingPiece)=>void;onUseLook:(look:ClothingLook)=>void;onOpenBoard:(board:ClothingBoard)=>void;onCare:(piece:ClothingPiece)=>void};
type TurntableViewProps=TurntableProps&{activeId:string;finish:string;onPick:(id:string)=>void;onStep:(step:number)=>void;onFinish:(id:string)=>void};
export function ClothingRewearTurntableView({piece,catalog,wardrobe,boards,tab,onlyOwned,still,activeId,finish,onPick,onStep,onFinish,onUsePiece,onUseLook,onOpenBoard,onCare}:TurntableViewProps){
 const ideas=clothingRewearIdeas(piece.id,CLOTHING_LOOKS,boards,catalog,tab),cursor=clothingVolumeCursor(ideas,activeId),idea=ideas[cursor.index],state=wardrobe[piece.id],unavailable=onlyOwned&&state!=='ready',mesh=clothingTurntableMesh();
 const geometry=CLOTHING_TURNTABLE_GEOMETRY,style={...finishStyle(finish),'--disc-radius':mesh.radius+'px','--disc-depth':mesh.depth+'px','--disc-half':mesh.half+'px','--disc-apothem':mesh.apothem+'px','--disc-edge-width':mesh.edgeWidth+'px','--disc-tilt':geometry.tilt+'deg','--disc-center-y':mesh.centerY+'px','--disc-center-z':mesh.centerZ+'px','--disc-deck-width':geometry.deckWidth+'px','--disc-deck-length':geometry.deckLength+'px','--disc-deck-top':geometry.deckTop+'px','--disc-deck-depth':geometry.deckDepth+'px','--disc-print-z':geometry.printZ+'px','--kept-color':piece.hex} as CSSProperties;
 return <section className="clothing-rewear-turntable" style={style} aria-label="Đĩa xoay ý tưởng mặc lại">
  <div className="clothing-material-heading"><div><span className="clothing-kicker">REMIX DECK / ĐỒ QUEN, CÁCH MỚI</span><h3>Xoay một ý tưởng.</h3></div><Disc3 size={24}/></div>
  <ClothingPhysicalSurface material="metal" still={still} resetKey={idea?.id||piece.id} className="clothing-turntable-surface"><div className="clothing-turntable-scene" aria-hidden="true">
   <span className="clothing-lab-ground"/>
   <div className="clothing-turntable-deck"><ClothingSolidCard kind="cover" front={<><span className="clothing-turntable-deck-label">REWEAR / MẶC GÌ</span><i className="clothing-turntable-knob"/><i className="clothing-turntable-led"/></>} back={<span/>}/></div>
   <div className="clothing-turntable-disc" key={'disc-'+(idea?.id||piece.id)}><div className="clothing-turntable-disc-spin"><span className="clothing-turntable-cap disc-top"><i/><small>GU CỦA MÌNH</small></span><span className="clothing-turntable-cap disc-bottom"/>{mesh.edges.map(({angle})=><i key={angle} className="clothing-turntable-cylinder-edge" style={{'--disc-edge-angle':angle+'deg'} as CSSProperties}/>)}</div></div>
   <div className="clothing-turntable-print" key={'print-'+(idea?.id||piece.id)}><ClothingSolidCard front={<><span className="clothing-turntable-print-index">{idea?String(cursor.index+1).padStart(2,'0'):'01'} / {tab==='boards'?'MY OUTFITS':'REMIX'}</span><div className="clothing-turntable-art">{idea?<OutfitCanvas selection={idea.selection} catalog={catalog} small/>:<GarmentSketch piece={piece}/>}</div><span className="clothing-turntable-print-label">{idea?'CÙNG MỘT MÓN':'MÓN GIỮ LẠI'}</span></>} back={<span className="clothing-turntable-print-back">ĐỒ QUEN.<br/>CÁCH MỚI.</span>}/><i className="clothing-turntable-mount"/></div>
  </div></ClothingPhysicalSurface>
  <ClothingFinishPicker selected={clothingMaterialFinish(finish).id} onPick={onFinish} label="Màu đĩa xoay"/>
  <div className="clothing-turntable-kept"><span className="clothing-turntable-kept-art"><GarmentSketch piece={piece}/></span><span><small>MÓN GIỮ LẠI · {piece.color}</small><strong>{piece.name}</strong><small>{state==='ready'?'Đã ghi: Sẵn sàng':state==='laundry'?'Đã ghi: Đang giặt':'Chưa ghi trạng thái trong tủ'}{piece.id.startsWith('own-')?' · Đồ của bạn':' · Món mẫu'}</small></span></div>
  <button type="button" className="clothing-primary clothing-full" disabled={unavailable} onClick={()=>onUsePiece(piece)}><LockKeyhole size={16}/>Giữ món &amp; mở Phòng phối<ArrowRight size={16}/></button>
  {unavailable&&<p className="clothing-caption">Đang bật chỉ dùng đồ sẵn sàng. Chọn món sẵn sàng hoặc đổi cài đặt ở Phòng phối.</p>}
  {state==='laundry'&&<button type="button" className="clothing-inline" aria-label={'Chăm món đang chọn: '+piece.name} onClick={()=>onCare(piece)}><WashingMachine size={16}/>Chăm món đang giặt<ArrowRight size={15}/></button>}
  <div className="clothing-turntable-navigation"><button type="button" className="clothing-round" disabled={ideas.length<2} aria-label="Xoay đến cách mặc lại trước" onClick={()=>onStep(-1)}><ChevronLeft size={19}/></button><span aria-live="polite">{idea?cursor.index+1:0} / {ideas.length} {tab==='boards'?'bộ đã lưu':'bộ tham khảo'}</span><button type="button" className="clothing-round" disabled={ideas.length<2} aria-label="Xoay đến cách mặc lại tiếp theo" onClick={()=>onStep(1)}><ChevronRight size={19}/></button></div>
  {idea?<><label className="clothing-volume-select">Ý tưởng trên đĩa<select aria-label="Chọn cách mặc lại trên đĩa xoay" value={idea.id} onChange={event=>onPick(event.target.value)}>{ideas.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><div className="clothing-turntable-current"><span className="clothing-kicker">{tab==='boards'?'BỘ BẠN ĐÃ LƯU':'BỘ MẪU ĐỂ THAM KHẢO'}</span><h3>{idea.title}</h3><p>{idea.note||'Mở bản phối để xem các món và ghi chú của bạn.'}</p><button type="button" className="clothing-secondary clothing-full" aria-label={'Mở ý tưởng trên đĩa: '+idea.title} onClick={()=>{if(idea.look)onUseLook(idea.look);else if(idea.board)onOpenBoard(idea.board);}}>{idea.look?'Thử bản phối này':'Mở bộ đã lưu'}<ArrowRight size={16}/></button></div></>:<p className="clothing-caption">Chưa có {tab==='boards'?'bộ đã lưu':'bộ tham khảo'} dùng món này. Giữ món để tự ghép một cách mới.</p>}
  <p className="clothing-caption">Ảnh và hình trên đĩa minh họa bản phối. Các ý tưởng dùng đúng món đang chọn; xoay đĩa chưa đổi bản phối của bạn.</p>
 </section>;
}
function ClothingRewearTurntable(props:TurntableProps){
 const [picked,setPicked]=useState({tab:props.tab,id:''}),[finish,setFinish]=useState('coral');
 const activeId=picked.tab===props.tab?picked.id:'',ideas=clothingRewearIdeas(props.piece.id,CLOTHING_LOOKS,props.boards,props.catalog,props.tab);
 const choose=(id:string)=>{if(ideas.some(idea=>idea.id===id))setPicked({tab:props.tab,id});};
 return <ClothingRewearTurntableView {...props} activeId={activeId} finish={finish} onPick={choose} onStep={step=>choose(clothingVolumeCursor(ideas,activeId,step).id)} onFinish={setFinish}/>;
}
export function ClothingRewearLab(props:ComponentProps<typeof ClothingRewearDetail>&{still:boolean}){
 const {selected}=clothingRewearChoice(props.catalog,props.slot,props.selectedId);
 return <ClothingRewearDetail {...props} anchor={selected?<ClothingRewearTurntable key={selected.id} {...props} piece={selected}/>:undefined}/>;
}

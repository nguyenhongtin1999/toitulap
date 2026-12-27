import {EXTRA_PIECES} from '../content/clothing-extras.ts';
import {clothingStorageText} from './clothing-storage.mjs';
export function foldClothing(value){return String(value??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/gi,'d').toLowerCase().trim();}
export function clothingView(value,apps){return value==='home'||apps.some(a=>a.id===value)?value:'home';}
/** Đồ của mình đứng đầu, rồi bộ mẫu (tìm được cả theo tên món trong bộ), bài đọc, các trang, cuối cùng là món mẫu.
 * @param {string} query @param {any[]} looks @param {any[]} guides @param {any[]} apps @param {any[]} pieces món đang bày cho người dùng, món đã ghi đứng trước @param {any[]} catalog */
export function searchClothing(query,looks=[],guides=[],apps=[],pieces=[],catalog=pieces){
 const terms=foldClothing(query).split(/\s+/).filter(Boolean),wear=l=>catalog.length&&l.selection?effectiveClothing(l.selection,catalog).map(p=>p.name).join(' '):'';
 const garment=p=>({kind:'piece',id:p.id,title:p.name,note:p.color,search:`${p.name} ${p.color} ${p.note||''}`}),own=pieces.filter(p=>p.kind!=='none'&&(p.id.startsWith('own-')||p.recorded)),samples=pieces.filter(p=>p.kind!=='none'&&!own.includes(p));
 return [...own.map(garment),...looks.map(l=>({...l,kind:'look',search:`${l.title} ${l.style} ${l.note} ${l.occasions.join(' ')} ${l.tips.join(' ')} ${wear(l)}`})),...guides.map(g=>({...g,kind:'guide',search:[g.title,g.category,g.note,g.editorialHint,...(g.editorialTerms??[]),...g.steps].join(' ')})),...apps.map(a=>({...a,kind:'app',search:`${a.title} ${a.note} ${a.words||''}`})),...samples.map(garment)].filter(x=>terms.every(t=>foldClothing(x.search).includes(t)));
}
export function effectiveClothing(selection,pieces){const top=pieces.find(p=>p.id===selection.top&&p.slot==='top');return Object.entries(selection).flatMap(([slot,id])=>{const p=pieces.find(item=>item.id===id&&item.slot===slot);return p&&p.kind!=='none'&&!(top?.kind==='dress'&&slot==='bottom')?[p]:[];});}
export function clothingReady(selection,pieces){const top=pieces.find(p=>p.id===selection.top&&p.slot==='top');return !!top&&['shoes','bag','layer'].every(slot=>pieces.some(p=>p.slot===slot&&p.id===selection[slot]))&&(top.kind==='dress'||pieces.some(p=>p.slot==='bottom'&&p.id===selection.bottom&&p.kind!=='none'));}
export function shuffleClothing(selection,locked,pieces,random=Math.random){const next={...selection};const choose=(slot,filter=()=>true)=>{if(locked.includes(slot))return;const choices=pieces.filter(p=>p.slot===slot&&filter(p)&&p.id!==next[slot]);if(choices.length)next[slot]=choices[Math.floor(Math.max(0,Math.min(.999999,Number(random())||0))*choices.length)].id;};const fixedBottom=locked.includes('bottom')?pieces.find(p=>p.id===next.bottom&&p.slot==='bottom'):null;choose('top',p=>!fixedBottom||(fixedBottom.kind==='none'?p.kind==='dress':p.kind!=='dress'));const top=pieces.find(p=>p.id===next.top&&p.slot==='top');if(top?.kind==='dress'){if(!locked.includes('bottom'))next.bottom=pieces.find(p=>p.slot==='bottom'&&p.kind==='none')?.id||next.bottom;}else choose('bottom',p=>p.kind!=='none');for(const slot of ['layer','shoes','bag'])choose(slot);return next;}
export function capsuleCombinations(ids,pieces){const selected=pieces.filter(p=>ids.includes(p.id)&&p.kind!=='none');const tops=selected.filter(p=>p.slot==='top'&&p.kind!=='dress').length,dresses=selected.filter(p=>p.kind==='dress').length,bottoms=selected.filter(p=>p.slot==='bottom').length,shoes=selected.filter(p=>p.slot==='shoes').length;return {tops,dresses,bottoms,shoes,total:(tops*bottoms+dresses)*shoes};}
const EXTRA_NAMES=new Map(EXTRA_PIECES.map(({id,name})=>[id,name]));
export function clothingMixText(selection,pieces,name='',note='',occasion='',extras=[]){return ['BẢN PHỐI · MẶC GÌ',name.trim()?'Tên mình đặt: '+name.trim():'',occasion?'Dịp mình chọn: '+occasion:'',...effectiveClothing(selection,pieces).map(p=>'- '+p.name+' · '+p.color),...extras.flatMap(id=>EXTRA_NAMES.get(id)?['- '+EXTRA_NAMES.get(id)+' · Phụ kiện']:[]),clothingReady(selection,pieces)?'Các phần chính đã chọn; tự thử độ vừa và sự phù hợp.':'Chưa chọn đủ các phần chính.',note.trim()?'Ghi chú: '+note.trim():'','Danh sách phối do mình chọn; ảnh thư viện là minh hoạ cảm hứng, không phải thử đồ trên cơ thể.'].filter(Boolean).join('\n');}

/** Transparent catalog rules, not a weather feed or a virtual try-on. */
export function recommendClothing(looks,pieces,{occasion='Đi chơi',weather='Chưa chọn',style='Tất cả',wardrobe={}}={}){
 return looks.filter(l=>l.occasions.includes(occasion)).map((look,index)=>{
  const used=effectiveClothing(look.selection,pieces),available=used.filter(p=>wardrobe[p.id]==='ready').length;
  const laundry=used.filter(p=>wardrobe[p.id]==='laundry').map(p=>p.id);
  const unrecorded=used.filter(p=>!wardrobe[p.id]).map(p=>p.id);
  const layered=used.some(p=>p.slot==='layer'),heels=used.some(p=>/^heel-/.test(p.id));
  let score=(style===look.style?6:0)+available*3-laundry.length*5;
  // Tên nói đúng dịp đang hỏi thì nhích lên; tên nói một dịp khác hẳn thì lùi xuống. Buổi hẹn vẫn hợp với đi chơi.
  if(look.says===occasion)score+=2;else if(look.says&&look.says!=='Hẹn gặp')score-=4;
  let reason='Hợp dịp '+occasion.toLowerCase()+'; tự đối chiếu yêu cầu nơi đến.';
  if(weather==='Nóng'){score+=layered?-3:4;reason=layered?'Có thể bỏ lớp ngoài khi nóng.':'Ít lớp; thử chất liệu thoáng theo cảm nhận.';}
  if(['Phòng máy lạnh','Se lạnh'].includes(weather)){score+=layered?4:0;reason=layered?'Có lớp ngoài để thêm hoặc bỏ.':'Có thể mang thêm lớp mỏng khi cần.';}
  if(weather==='Có thể mưa'){score+=heels?-2:1;reason='Chuẩn bị đồ mưa riêng; xem độ bám của giày thực tế.';}
  return {look,available,total:used.length,laundry,unrecorded,reason,score,index};
 }).sort((a,b)=>b.score-a.score||a.index-b.index);
}

/** Never inserts an undeclared garment when the user explicitly chooses their wardrobe. */
export function shuffleOwnedClothing(selection,locked,pieces,wardrobe,random=Math.random){
 const available=pieces.filter(p=>p.kind==='none'||wardrobe[p.id]==='ready');
 const blocked=locked.filter(slot=>pieces.find(p=>p.id===selection[slot])?.kind!=='none'&&wardrobe[selection[slot]]!=='ready');
 if(blocked.length)return {ok:false,selection:{...selection},missing:blocked};
 const topFixed=locked.includes('top')?pieces.find(p=>p.id===selection.top):null;
 const bottomFixed=locked.includes('bottom')?pieces.find(p=>p.id===selection.bottom):null;
 const tops=available.filter(p=>p.slot==='top'&&(!bottomFixed||(bottomFixed.kind==='none'?p.kind==='dress':p.kind!=='dress')));
 const bottoms=available.filter(p=>p.slot==='bottom'&&p.kind!=='none'),shoes=available.filter(p=>p.slot==='shoes');
 const canDress=topFixed?topFixed.kind==='dress':tops.some(p=>p.kind==='dress');
 const canSeparates=topFixed?topFixed.kind!=='dress'&&bottoms.length>0:tops.some(p=>p.kind!=='dress')&&bottoms.length>0;
 const missing=[];if(!tops.length)missing.push('top');if(!canDress&&!canSeparates)missing.push('bottom');if(!shoes.length)missing.push('shoes');
 if(missing.length)return {ok:false,selection:{...selection},missing:[...new Set(missing)]};
 const pool=available.filter(p=>p.slot!=='top'||p.kind==='dress'||bottoms.length>0);
 const next=shuffleClothing(selection,locked,pool,random);
 // A single available choice may have been the current choice; all slots must
 // still resolve to the restricted pool, including optional empty accessories.
 for(const slot of ['top','bottom','layer','shoes','bag']){
  if(!pool.some(p=>p.slot===slot&&p.id===next[slot])){
   const p=pool.find(p=>p.slot===slot&&(slot!=='bottom'||p.kind!=='none'));
   if(p)next[slot]=p.id;
  }
 }
 if(pieces.find(p=>p.id===next.top)?.kind==='dress')next.bottom=pieces.find(p=>p.slot==='bottom'&&p.kind==='none')?.id||next.bottom;
 return {ok:clothingReady(next,pool),selection:next,missing:[]};
}

export function clothingExport(state,looks,pieces){
 return ['TÔI TỰ LẬP · MẶC GÌ','Bản phối và trạng thái do bạn chọn. Không phải thử đồ trên cơ thể.',
  state.mixEntered?clothingMixText(state.selection,pieces,state.name,state.note,state.occasion)+(state.planDay?'\nDự định mặc: '+state.planDay:''):'',
  state.pins.length?'OUTFIT ĐÃ GHIM\n'+looks.filter(l=>state.pins.includes(l.id)).map(l=>'- '+l.title).join('\n'):'',
  ...state.boards.map(b=>clothingMixText(b.selection,pieces,b.name,b.note,b.occasion,b.extras)+(b.day?'\nDự định mặc: '+b.day:'')+(b.wornOn?'\nĐã mặc: '+b.wornOn:'')),
  Object.keys(state.wardrobe).length?'TỦ ĐỒ · MÓN BẠN ĐÃ GHI\n'+pieces.filter(p=>state.wardrobe[p.id]).map(p=>'- '+p.name+' · '+(state.wardrobe[p.id]==='ready'?'Sẵn sàng':'Đang giặt')).join('\n'):'',
  EXTRA_PIECES.some(p=>state.wardrobe[p.id])?'PHỤ KIỆN BẠN ĐÃ GHI\n'+EXTRA_PIECES.filter(p=>state.wardrobe[p.id]).map(p=>'- '+p.name).join('\n'):'',
  clothingStorageText(state,pieces),
  ...Object.entries(state.checks).filter(([,items])=>items.length).map(([key,items])=>'ĐÃ TỰ KIỂM TRA · '+key+'\n'+items.map(s=>'- '+s).join('\n')),
  state.weather!=='Chưa chọn'?'ĐIỀU KIỆN BẠN CHỌN · '+state.weather:''].filter(Boolean).join('\n\n');
}

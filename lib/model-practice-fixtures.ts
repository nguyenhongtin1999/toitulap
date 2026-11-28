import {CLOTHING_PIECES,type ClothingPiece} from '../content/clothing-catalog';
import {emptyPacking,type Packing} from './life-tools';
import {wardrobeModelKind} from './wardrobe-model-state.mjs';
export type PracticeWardrobeItem=Omit<ClothingPiece,'kind'>&{state:'ready';demo:true;practiceZone?:'rail'|'drawer'|'shelf';practiceLift?:boolean;practiceGroup?:number;kind:string};
export function practiceWardrobeItems(topic:string,outfit='base'):PracticeWardrobeItem[]{
 const piece=(id:string)=>CLOTHING_PIECES.find(p=>p.id===id)!;
 let source:ClothingPiece[]=['closet-season','closet-putaway'].includes(topic)?[
  {...piece('tee-white'),id:'practice-damp',name:'Áo xanh mẫu · còn ẩm',hex:'#aac7d4',note:'Chờ khô phù hợp nhãn; chưa sẵn sàng.'},
  {...piece('shirt-blue'),id:'practice-iron',name:'Áo kem mẫu · cần ủi',hex:'#e6d9ba',note:'Giữ việc ủi; chưa xác nhận đã chăm xong.'},
  {...piece('tee-cream'),id:'practice-dry',name:'Áo hồng mẫu · đã tự kiểm tra',hex:'#dfb5b5',note:'Mẫu sẵn sàng; chưa xác nhận đã cất.'},
 ]:topic==='closet-hang'?[
  {...piece('tee-cream'),id:'practice-knit',name:'Áo len dệt kim màu kem',note:'Mẫu dệt kim; ưu tiên gấp nhẹ.'},
  {...piece('overshirt-olive'),id:'practice-coat',name:'Áo khoác len dệt thoi màu xanh',hex:'#a8bac9',note:'Mẫu dệt thoi dùng móc phù hợp.'},
 ]:topic==='closet-store'?[
  {...piece('tee-cream'),id:'practice-bottom',name:'Áo mẫu dưới cùng'},
  {...piece('tee-white'),id:'practice-middle',name:'Áo xanh ở giữa',hex:'#a8bac9'},
  {...piece('tee-cream'),id:'practice-top',name:'Áo kem trên cùng'},
 ]:[piece('trouser-navy'),...((outfit==='weekend')?['tee-cream','sneaker-white','canvas-cream']:(outfit==='move')?['tee-white','overshirt-olive','sneaker-grey','backpack-black']:['shirt-blue','loafer-black','tote-black']).map(piece)];
 return source.map(p=>({...p,kind:p.id==='practice-knit'?'knit':wardrobeModelKind(p),state:'ready',demo:true,...(topic==='closet-store'||p.id==='practice-coat'?{practiceZone:'drawer' as const}:{})}));
}
export function practicePacking(topic:string):Packing{
 const records=topic==='case-arrival'?[
  {id:'move_first_night',title:'Bộ dùng đêm đầu',note:'Túi mẫu đã gom đồ ngủ, vệ sinh cá nhân và sạc.'},
  {id:'tops',title:'Quần áo khác',note:'Đồ mẫu trong chuyến chuyển trọ.'},
 ]:[{id:'tops',title:'Áo thun mẫu',note:'Áo khô để thực hành gấp hoặc cuộn.'},{id:'charger',title:'Sạc và dây mẫu',note:'Thử đường lấy giữa đường.'}];
 return {...emptyPacking(),ready:true,title:'Đồ mẫu · Thực hành',items:records.map(p=>({...p,quantity:1,round:0,state:'UNDECIDED',active:true,core:false,custom:true,edited:false}))};
}

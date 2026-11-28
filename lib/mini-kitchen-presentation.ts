import type {KitchenState} from './mini-kitchen-state';
import type {KitchenRecipe} from './mini-kitchen-recipes';

export type KitchenPresentation={kind:'ingredients'|'review';index:number;progress:number;playing:boolean;complete:boolean};
export const createKitchenPresentation=(kind:KitchenPresentation['kind']):KitchenPresentation=>({kind,index:0,progress:0,playing:kind==='review',complete:false});
export const presentationLast=(p:KitchenPresentation,_recipe:KitchenRecipe)=>p.kind==='ingredients'?0:2;
export function kitchenPresentationSlide(p:KitchenPresentation,recipe:KitchenRecipe,batch=1){
 if(p.kind==='ingredients'){
  return {title:`Nguyên liệu cho ${recipe.servings} người ăn`,eyebrow:'CHUẨN BỊ TRƯỚC KHI NẤU',text:'Tất cả nguyên liệu nằm trên khay. Chọn số người ăn để cập nhật định lượng, rồi chọn “Bắt đầu nấu”.'+(recipe.batches>1?` Chia thành ${recipe.batches} phần bằng nhau; mỗi lượt thực hành dùng một phần.`:''),item:null,duration:0};
 }
 const slides=[
  {title:recipe.title,eyebrow:'MÓN CỦA BẠN · GÓC 3D',text:(recipe.batches>1?`Bạn vừa thực hành mẻ ${batch}/${recipe.batches}. `:'')+recipe.result,duration:6},
  {title:'Nhìn gần món vừa làm',eyebrow:'THÀNH PHẨM · GÓC TỪ TRÊN',text:`Các nguyên liệu đã đi từ khay chuẩn bị vào món, rồi được dọn ra ${recipe.tool==='pot'?'tô':'đĩa'} sạch.`,duration:5},
  {title:recipe.batches>batch?'Còn phần nguyên liệu đã chia sẵn':'Mang điều vừa học vào bếp thật',eyebrow:'XEM LẠI LƯỢT NẤU',text:`${recipe.servings} người ăn · sơ chế ${recipe.prep} · nấu ${recipe.cook}${recipe.batches>1?' mỗi mẻ':''}. ${recipe.batches>batch?`Còn ${recipe.batches-batch} mẻ; chọn “Làm mẻ tiếp theo” khi đã sẵn sàng. `:''}${recipe.portionNote} Thời gian chỉ tham khảo; vẫn cần kiểm tra món thật.`,duration:6},
 ];return {...slides[Math.min(2,p.index)],item:null};
}
export function advanceKitchenPresentation(s:KitchenState,recipe:KitchenRecipe,seconds:number,settle=false):KitchenState{
 const p=s.recipe?.presentation;if(!p||p.kind==='ingredients'||!p.playing||p.complete)return s;
 if(settle)return {...s,recipe:{...s.recipe!,presentation:{...p,playing:false}}};
 const progress=p.progress+Math.max(0,Math.min(.1,Number.isFinite(seconds)?seconds:0))/kitchenPresentationSlide(p,recipe,s.recipe?.batch).duration;
 if(progress<1)return {...s,recipe:{...s.recipe!,presentation:{...p,progress}}};
 const last=presentationLast(p,recipe),index=Math.min(last,p.index+1),complete=p.index===last;
 return {...s,recipe:{...s.recipe!,presentation:{...p,index,progress:p.index===last?1:0,playing:!complete,complete}}};
}
export function kitchenPresentationAction(s:KitchenState,recipe:KitchenRecipe,event:string):KitchenState{
 const p=s.recipe?.presentation;
 if(event==='presentation:review'&&s.done&&s.recipe?.served&&!s.power)return {...s,feedback:'',recipe:{...s.recipe,presentation:createKitchenPresentation('review')}};
 if(!p)return s;
 if(event==='presentation:start'&&p.kind==='ingredients')return {...s,feedback:'',recipe:{...s.recipe!,step:1,presentation:null}};
 if(event==='presentation:close'&&p.kind==='review')return {...s,feedback:'',recipe:{...s.recipe!,presentation:null}};
 // The ingredient overview has one stable scene, with every portion visible together.
 if(p.kind==='ingredients')return s;
 let next=p;
 if(event==='presentation:restart')next=createKitchenPresentation(p.kind);
 if(event==='presentation:pause')next={...p,playing:false};
 if(event==='presentation:play')next=p.complete?createKitchenPresentation(p.kind):{...p,playing:true};
 if(event==='presentation:next'||event==='presentation:prev'){
  const index=Math.max(0,Math.min(presentationLast(p,recipe),p.index+(event==='presentation:next'?1:-1)));
  next={...p,index,progress:index>0?.5:0,playing:false,complete:false};
 }
 return next===p?s:{...s,feedback:'',recipe:{...s.recipe!,presentation:next}};
}

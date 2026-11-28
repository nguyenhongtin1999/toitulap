import {KITCHEN_RECIPES,advanceKitchenRecipe,miniKitchenRecipeAction,miniKitchenRecipeGuide,kitchenRecipeStep,recipeNeedsResume,type KitchenRecipeState} from './mini-kitchen-recipes.ts';
import {createKitchenPresentation} from './mini-kitchen-presentation.ts';
import {normalizeKitchenServings} from './mini-kitchen-portions.ts';
import type {MethodContext,MethodMode} from './mini-kitchen-method-plan';
import {createTechniqueRun,kitchenTechniqueAction,advanceKitchenTechnique,kitchenTechniqueGuide,techniqueObjectEvent,type KitchenTechniqueState} from './mini-kitchen-techniques.ts';
export type KitchenMotionKind='pot-on'|'handle'|'water'|'greens'|'boil'|'stir'|'serve'|'cool'|'pot-off'|'wipe'|'recipe'|'technique';
export type KitchenState={pot:'trivet'|'hob';handle:boolean;water:boolean;veg:'bowl'|'pot'|'plate';power:0|1|2|3;hot:boolean;cooked:boolean;stirred:boolean;clean:boolean;readHeat:boolean;doors:{left:number;right:number;leftOpen:boolean;rightOpen:boolean};lesson:string|null;recipe:KitchenRecipeState|null;technique?:KitchenTechniqueState|null;step:number;done:boolean;feedback:string;motion:null|{kind:KitchenMotionKind;progress:number}};
type KitchenStep={event:string;prompt:string;why:string};
export const KITCHEN_SOURCES={
 cooking:{name:'USFA · Khi dùng bếp',url:'https://www.usfa.fema.gov/prevention/home-fires/prevent-fires/cooking/'},
 handle:{name:'USFA · Hướng tay cầm',url:'https://www.usfa.fema.gov/gallery/pictographs/pictograph34.html'},
 heat:{name:'Bosch · Bếp từ & nhiệt dư',url:'https://www.bosch-home.com/us/products/cooking-baking/cooktops/what-is-induction-cooking/'},
 produce:{name:'FDA · Sơ chế rau củ',url:'https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely'},
 cookware:{name:'Bosch · Chọn nồi cho bếp từ',url:'https://www.bosch-home.com/us/owner-support/get-support/what-is-induction-cookware'},
 simmer:{name:'Bosch · Điều chỉnh mức đun',url:'https://media3.bosch-home.com/Documents/9001160767_D.pdf'},
 reheat:{name:'USDA · Hâm lại phần ăn',url:'https://www.fsis.usda.gov/food-safety/safe-food-handling-and-preparation/food-safety-basics/leftovers-and-food-safety'},
};
export const KITCHEN_LESSONS:{id:string;phase:'before'|'during'|'after';title:string;summary:string;result:string;takeaway:string;steps:KitchenStep[]}[]=[
 {id:'cook',phase:'during',title:'Chủ động một lượt nấu',summary:'Sắp thứ tự thao tác, không làm vội.',result:'Bạn đã thử đủ trình tự với rau và nước mẫu.',takeaway:'Chuẩn bị sẵn nguyên liệu, theo dõi lúc nấu và tắt bếp trước khi rời chỗ nấu.',steps:[
  {event:'pot-on',prompt:'Đặt nồi từ đế lót vào giữa vùng nấu.',why:'Nồi mẫu có đáy phù hợp với bếp từ và nằm giữa vùng nấu.'},
  {event:'handle',prompt:'Xoay tay cầm vào trong, tránh mép bàn.',why:'Tay cầm gọn vào trong giúp tránh va quệt hoặc kéo đổ nồi.'},
  {event:'water',prompt:'Rót nước từ bình vào nồi trước khi bật bếp.',why:'Không bật nóng nồi rỗng. Nước mẫu đi từ bình vào nồi.'},
  {event:'greens',prompt:'Cho phần rau đã sơ chế từ bát vào nồi.',why:'Rau mẫu đã được chuẩn bị; đây không phải hướng dẫn thời gian hay công thức luộc rau thật.'},
  {event:'heat',prompt:'Bật bếp để xem một lượt đun mô phỏng.',why:'Thời gian đã rút ngắn. Bọt và màu trên mô hình không xác nhận thực phẩm thật đã chín.'},
  {event:'stir',prompt:'Dùng muôi đảo nhẹ trong nồi mẫu.',why:'Muôi đi từ chỗ để dụng cụ vào nồi; không dùng tay chạm nồi nóng.'},
  {event:'off',prompt:'Tắt nguồn bếp trước khi kết thúc lượt nấu.',why:'Đã tắt nguồn; mặt bếp và nồi vẫn có thể còn nóng.'},
  {event:'serve',prompt:'Dùng muôi đưa phần rau mẫu ra đĩa.',why:'Rau đi từ nồi sang đĩa. Nồi vẫn nằm trên bếp và còn nhiệt dư.'},
 ]},
 {id:'away',phase:'during',title:'Rời chỗ nấu, nhớ tắt bếp',summary:'Có việc chen ngang khi đang nấu.',result:'Bạn đã chọn cách xử lý, tắt bếp và đọc dấu nhiệt dư.',takeaway:'Cần rời bếp thì tắt vùng nấu. Đừng coi việc giảm mức nhiệt là thay cho tắt bếp.',steps:[
  {event:'answer:away',prompt:'Đang nấu mà cần ra ngoài, bạn chọn cách nào?',why:'Hãy tắt bếp trước khi rời chỗ nấu, thay vì để bếp chạy một mình.'},
  {event:'off',prompt:'Chạm nút nguồn để tắt vùng nấu mẫu.',why:'Vùng nấu đã tắt nhưng dấu H vẫn còn: mặt bếp chưa nguội.'},
  {event:'check',prompt:'Chạm màn hình bếp để xem dấu H còn lại.',why:'H là dấu nhiệt dư trong ví dụ này; ký hiệu thực tế tuỳ loại bếp.'},
 ]},
 {id:'clean',phase:'after',title:'Đợi nguội rồi mới lau',summary:'Đọc nhiệt dư, dọn gọn cho lượt sau.',result:'Bạn đã thử đọc nhiệt dư, đợi nguội và lau vùng nấu mẫu.',takeaway:'Làm theo hướng dẫn bếp về thời điểm vệ sinh, ngắt nguồn và chất lau phù hợp; không thử nóng bằng tay.',steps:[
  {event:'check',prompt:'Đọc màn hình: nguồn đã tắt nhưng dấu H còn sáng.',why:'Nồi truyền nhiệt trở lại mặt bếp từ; tắt nguồn không làm mặt bếp nguội ngay.'},
  {event:'answer:clean',prompt:'Bạn sẽ lau mặt bếp vào lúc nào?',why:'Đợi mặt bếp nguội và làm theo hướng dẫn của máy trước khi vệ sinh.'},
  {event:'cool',prompt:'Xem bước đợi nguội trong mô phỏng.',why:'Mô hình đã rút ngắn thời gian. Ngoài đời không dùng số giây ở đây để quyết định bếp đã nguội.'},
  {event:'pot-off',prompt:'Chuyển nồi mẫu đã nguội sang đế lót.',why:'Vùng nấu được để trống trước khi lau.'},
  {event:'wipe',prompt:'Đưa khăn từ chỗ để khăn lên lau mặt bếp mẫu.',why:'Đã lau xong trong mô hình; cách vệ sinh bếp thật phụ thuộc hướng dẫn của nhà sản xuất.'},
 ]},
 {id:'cookware',phase:'before',title:'Chọn nồi hợp bếp từ',summary:'Đừng mặc định nồi inox nào cũng dùng được.',result:'Bạn đã biết cần kiểm tra gì ở nồi và thử đặt nồi đúng chỗ.',takeaway:'Với nồi nguội, xem ký hiệu dùng cho bếp từ; nam châm hút đáy là một gợi ý kiểm tra. Đối chiếu kích thước, đáy nồi và hướng dẫn của bếp trước khi dùng.',steps:[
  {event:'check-pan',prompt:'Chạm vào nồi để xem điều cần kiểm tra trước khi dùng.',why:'Bếp từ cần đáy nồi có vật liệu từ tính. Tên gọi “inox” tự nó chưa đủ để kết luận.'},
  {event:'answer:pan',prompt:'Ở bếp thật, bạn dựa vào đâu để chọn nồi?',why:'Xem ký hiệu, vật liệu đáy và hướng dẫn bếp; kiểm tra khi nồi đã nguội.'},
  {event:'pot-on',prompt:'Đặt nồi mẫu phù hợp vào giữa vùng nấu.',why:'Đáy nồi cần phù hợp kích thước vùng nấu và đặt đúng vị trí.'},
  {event:'handle',prompt:'Chỉnh tay cầm gọn trước khi bật nóng nồi.',why:'Chuẩn bị vị trí nồi và tay cầm trước, thay vì sửa lúc nồi đã nóng.'},
  {event:'water',prompt:'Rót nước mẫu; hoàn tất chuẩn bị trước khi bật.',why:'Bài này dừng ở khâu chuẩn bị, không bật nóng nồi rỗng.'},
 ]},
 {id:'simmer',phase:'during',title:'Hạ mức đun khi cần sôi nhẹ',summary:'Thử nút − và quan sát mức đun thay đổi.',result:'Bạn đã hạ từ mức 2 xuống 1, đảo món mẫu và tắt bếp.',takeaway:'Khi món cần sôi nhẹ, điều chỉnh mức đun theo lượng thức ăn và hướng dẫn món. Hai mức trong bài chỉ minh hoạ; không quy đổi sang W, °C hoặc thời gian nấu thật.',steps:[
  {event:'check',prompt:'Chạm màn hình bếp để đọc mức đun đang bật.',why:'Đọc mức đang bật trước khi chỉnh; mức đun không phải số đo độ chín.'},
  {event:'answer:simmer',prompt:'Món chỉ cần sôi nhẹ. Bạn chọn cách nào?',why:'Hạ mức đun và quan sát món thay vì giữ mức lớn đến cuối.'},
  {event:'lower',prompt:'Chạm nút − trên bếp để hạ từ mức 2 xuống 1.',why:'Màn hình chuyển sang 1 và bọt mẫu thưa hơn. Tiếp tục theo dõi, không để bếp chạy một mình.'},
  {event:'stir',prompt:'Dùng muôi đảo nhẹ trong nồi mẫu.',why:'Quan sát sau khi điều chỉnh; cách đảo và mức đun thực tế tuỳ món.'},
  {event:'off',prompt:'Tắt nguồn để kết thúc lượt thử.',why:'Giảm mức đun khác với tắt nguồn; mặt bếp vẫn có thể còn nhiệt dư.'},
 ]},
 {id:'reheat',phase:'during',title:'Hâm lại cho nóng đều',summary:'Hơi nóng ở mặt ngoài chưa nói lên phần giữa.',result:'Bạn đã thử đun lại, đảo đều, chọn cách kiểm tra rồi đưa món mẫu ra đĩa.',takeaway:'Chỉ áp dụng với đồ đã bảo quản đúng. USDA khuyên thức ăn thừa hâm lại đạt ít nhất 74°C bên trong, kiểm tra bằng nhiệt kế thực phẩm. Mô hình không đo nhiệt hay xác nhận phần ăn thật an toàn.',steps:[
  {event:'pot-on',prompt:'Đặt nồi chứa phần ăn mẫu đã bảo quản đúng lên bếp.',why:'Đồ bảo quản sai hoặc để ngoài quá lâu cần loại bỏ; hâm lại không phải cách sửa mọi lỗi bảo quản.'},
  {event:'heat',prompt:'Bật lượt hâm mô phỏng cho nồi mẫu.',why:'Thời gian đã rút ngắn. Đừng lấy số giây hoặc hơi bốc trên mô hình làm dấu món thật đã đủ nóng.'},
  {event:'stir',prompt:'Dùng muôi đảo để minh hoạ việc phân bố nhiệt.',why:'Đảo giúp phần ăn nhận nhiệt đều hơn; vẫn cần kiểm tra bên trong món thật.'},
  {event:'answer:reheat',prompt:'Ngoài đời, bạn xác nhận phần ăn đã hâm kỹ thế nào?',why:'Kiểm tra nhiệt độ bên trong, không chỉ nhìn hơi nóng ở mặt ngoài.'},
  {event:'off',prompt:'Tắt nguồn sau khi hoàn tất bước kiểm tra mẫu.',why:'Lựa chọn trong bài không thay cho việc đo món thật bằng nhiệt kế thực phẩm.'},
  {event:'serve',prompt:'Dùng muôi đưa phần ăn mẫu ra đĩa.',why:'Lấy phần dùng ngay bằng dụng cụ phù hợp; nồi vẫn có thể còn nóng.'},
 ]},
];
export const KITCHEN_QUESTIONS:Record<string,{event:string;label:string}[]>={
 'answer:away':[{event:'answer:low',label:'Giảm nhiệt rồi để bếp chạy'},{event:'answer:away',label:'Tắt bếp trước khi rời đi'}],
 'answer:clean':[{event:'answer:now',label:'Tắt nguồn là có thể lau ngay'},{event:'answer:clean',label:'Đợi nguội, làm theo hướng dẫn bếp'}],
 'answer:pan':[{event:'answer:inox',label:'Nồi inox nào cũng dùng được'},{event:'answer:pan',label:'Xem ký hiệu, kiểm tra đáy từ tính'}],
 'answer:simmer':[{event:'answer:maximum',label:'Giữ mức lớn nhất đến cuối'},{event:'answer:simmer',label:'Hạ mức đun, theo dõi độ sôi'}],
 'answer:reheat':[{event:'answer:steam',label:'Thấy hơi bốc lên là đủ'},{event:'answer:reheat',label:'Đo ít nhất 74°C bên trong món'}],
};
const wrongAnswers:Record<string,string>={
 'answer:away':'Giảm mức nhiệt vẫn để bếp chạy. Hãy chọn tắt bếp trước khi rời chỗ nấu.',
 'answer:clean':'Tắt nguồn chưa có nghĩa mặt bếp đã nguội. Hãy đợi và làm theo hướng dẫn bếp.',
 'answer:pan':'Không phải mọi nồi inox đều hợp bếp từ. Cần xem ký hiệu, vật liệu đáy và hướng dẫn bếp.',
 'answer:simmer':'Mức lớn không luôn phù hợp để duy trì sôi nhẹ. Hạ mức rồi quan sát món.',
 'answer:reheat':'Hơi nóng ở ngoài chưa cho biết phần giữa. Dùng nhiệt kế thực phẩm để kiểm tra bên trong; mốc USDA cho thức ăn thừa hâm lại là 74°C.',
};
export const kitchenLesson=(s:KitchenState)=>KITCHEN_LESSONS.find(l=>l.id===s.lesson)||null;
export const kitchenStep=(s:KitchenState)=>s.done?null:kitchenLesson(s)?.steps[s.step]||null;
export function createMiniKitchen(lesson:string|null=null):KitchenState{
 const id=KITCHEN_LESSONS.some(l=>l.id===lesson)?lesson:null;
 const s:KitchenState={pot:'trivet',handle:false,water:false,veg:'bowl',power:0,hot:false,cooked:false,stirred:false,clean:false,readHeat:false,doors:{left:0,right:0,leftOpen:false,rightOpen:false},lesson:id,recipe:null,step:0,done:false,feedback:'',motion:null};
 if(id==='away'||id==='clean')Object.assign(s,{pot:'hob',handle:true,water:true,veg:id==='clean'?'plate':'pot',power:id==='clean'?0:2,hot:true,cooked:true});
 if(id==='simmer')Object.assign(s,{pot:'hob',handle:true,water:true,veg:'pot',power:2,hot:true,cooked:true});
 if(id==='reheat')Object.assign(s,{handle:true,water:true,veg:'pot'});
 return s;
}
export function createKitchenRecipe(id:string,introduce=false,servings=2):KitchenState{
 const recipe=KITCHEN_RECIPES.find(r=>r.id===id);return recipe?{...createMiniKitchen(),handle:true,clean:true,recipe:{id:recipe.id,servings:normalizeKitchenServings(servings),batch:1,step:0,used:[],cooked:0,served:false,...(introduce?{presentation:createKitchenPresentation('ingredients')}:{})}}:createMiniKitchen();
}
export function createKitchenTechnique(id:string,options?:{context?:Partial<MethodContext>;mode?:MethodMode;batch?:number}):KitchenState{
 const technique=createTechniqueRun(id,options);return technique?{...createMiniKitchen(),handle:true,clean:true,technique}:createMiniKitchen();
}
function explain(s:KitchenState,feedback:string){return {...s,feedback};}
function observed(s:KitchenState,event:string):KitchenState{
 const lesson=kitchenLesson(s),step=kitchenStep(s);if(!lesson||step?.event!==event)return s;
 const done=s.step===lesson.steps.length-1,next={...s,step:s.step+(done?0:1),done,feedback:step.why};
 // A real early stop counts when the lesson reaches its switch-off step.
 // Interrupted heating still has to finish before the lesson can reach this point.
 if(!done&&lesson.steps[next.step]?.event==='off'&&next.power===0)return observed(next,'off');
 return !done&&lesson.steps[next.step]?.event==='lower'&&next.power===1?observed(next,'lower'):next;
}
export function miniKitchenAction(s:KitchenState,event:string):KitchenState{
 if(s.recipe?.presentation)return miniKitchenRecipeAction(s,event);
 if(event==='cabinet-left'||event==='cabinet-right'){
  if(s.motion?.kind==='wipe')return explain(s,'Đợi khăn trở về thanh treo rồi mở hoặc đóng cánh tủ.');
  const target=event==='cabinet-left'?'leftOpen':'rightOpen';return {...s,doors:{...s.doors,[target]:!s.doors[target]}};
 }
 if(s.technique)return kitchenTechniqueAction(s,event);
 if(s.recipe)return miniKitchenRecipeAction(s,event);
 // Stopping heat remains available during the compressed boiling animation.
 if(event==='off'){
  const next={...s,power:0 as const,motion:s.motion?.kind==='boil'?null:s.motion,feedback:s.power?'Nguồn đã tắt. Nồi và mặt bếp mẫu vẫn còn nóng.':'Nguồn bếp mẫu đang tắt.'};
  return observed(next,event);
 }
 if(event==='lower'||event==='raise'){
  if(!s.power)return explain(s,'Bếp đang tắt. Chỉ điều chỉnh mức khi vùng nấu mẫu đang bật.');
  const power=event==='lower'?1:2;
  return observed({...s,power,feedback:power===1?'Đã hạ về mức 1; bọt mẫu thưa hơn. Mức đun này không phải nhiệt độ.':'Đã tăng về mức 2. Tiếp tục quan sát và điều chỉnh theo món.'},event);
 }
 if(s.motion)return explain(s,'Đợi thao tác đang diễn ra xong rồi thử tiếp. Nút tắt bếp vẫn dùng được.');
 const step=kitchenStep(s);
 if(event==='check')return observed({...s,readHeat:true,feedback:s.power?`Màn hình đang ở mức ${s.power}, không phải nhiệt độ món ăn.`:s.hot?'Dấu H báo nhiệt dư trong mô hình. Đừng chạm tay để thử nóng.':'Màn hình mẫu đã hết dấu nhiệt dư; với bếp thật, xem hướng dẫn của máy.'},event);
 if(step?.event.startsWith('answer:')&&event.startsWith('answer:')){
  if(event!==step.event)return explain(s,wrongAnswers[step.event]||'Hãy chọn cách phù hợp với tình huống này.');
  return observed(s,event);
 }
 const resumeHeat=event==='heat'&&step?.event==='lower'&&s.power===0;
 if(step&&event!==step.event&&!resumeHeat)return explain(s,'Hãy làm bước đang được hướng dẫn trước; bạn luôn có thể tắt nguồn bếp.');
 if(event==='check-pan')return observed(s,event);
 let kind:KitchenMotionKind;
 if(event==='pot-on'){
  if(s.pot==='hob')return explain(s,'Nồi mẫu đã ở giữa vùng nấu.');
  if(s.hot||s.power)return explain(s,'Đợi mặt bếp và nồi nguội trước khi di chuyển trong bài này.');kind='pot-on';
 }else if(event==='handle'){
  if(s.pot!=='hob')return explain(s,'Đặt nồi vào vùng nấu trước khi chỉnh tay cầm.');
  if(s.hot||s.power)return explain(s,'Trong bài này hãy chỉnh tay cầm trước khi bật nóng nồi.');
  if(s.handle)return explain(s,'Tay cầm đã hướng vào trong.');kind='handle';
 }else if(event==='water'||event==='greens'){
  if(s.pot!=='hob')return explain(s,'Đặt nồi vào vùng nấu trước.');
  if(s.power||s.hot)return explain(s,'Bài này chuẩn bị nước và rau trước khi bật bếp.');
  if(event==='water'&&s.water)return explain(s,'Nước mẫu đã ở trong nồi.');
  if(event==='greens'&&!s.water)return explain(s,'Rót nước mẫu vào nồi trước.');
  if(event==='greens'&&s.veg!=='bowl')return explain(s,'Bát mẫu không còn phần rau để thêm.');kind=event;
 }else if(event==='heat'){
  if(s.pot!=='hob')return explain(s,'Đặt nồi phù hợp vào giữa vùng nấu trước khi bật bếp.');
  if(!s.water)return explain(s,'Đừng bật nóng nồi rỗng. Rót nước mẫu vào nồi trước.');
  if(!s.handle)return explain(s,'Xoay tay cầm vào trong trước khi bật bếp trong bài này.');
  return {...s,power:2,hot:true,motion:{kind:'boil',progress:0},feedback:'Đang đun mô phỏng; thời gian đã được rút ngắn, không phải thời gian nấu thật.'};
 }else if(event==='stir'){
  if(!s.cooked||s.veg!=='pot')return explain(s,'Thử lượt đun với rau mẫu trong nồi trước khi đảo.');kind='stir';
 }else if(event==='serve'){
  if(s.power)return explain(s,'Tắt nguồn bếp trước khi kết thúc lượt nấu và đưa rau ra đĩa.');
  if(!s.cooked||s.veg!=='pot')return explain(s,'Chưa có phần rau mẫu qua lượt đun để đưa ra đĩa.');kind='serve';
 }else if(event==='cool'){
  if(s.power)return explain(s,'Tắt nguồn trước khi thử bước đợi nguội.');
  if(!s.hot)return explain(s,'Mô hình đang ở trạng thái nguội.');kind='cool';
 }else if(event==='pot-off'){
  if(s.power||s.hot)return explain(s,'Nồi hoặc mặt bếp mẫu còn nóng. Tắt nguồn và thử bước đợi nguội trước.');
  if(s.pot!=='hob')return explain(s,'Nồi mẫu đã ở đế lót.');kind='pot-off';
 }else if(event==='wipe'){
  if(kitchenCabinetMoving(s))return explain(s,'Đợi cánh tủ dừng rồi lấy khăn từ thanh treo.');
  if(s.power||s.hot)return explain(s,'Không lau khi bếp còn bật hoặc còn nhiệt dư.');
  if(s.pot==='hob')return explain(s,'Chuyển nồi đã nguội sang đế lót trước khi lau.');kind='wipe';
 }else return s;
 return {...s,motion:{kind,progress:0},feedback:'Đang thực hiện thao tác trên đồ mẫu…'};
}
export const KITCHEN_MOTION_SECONDS:Record<KitchenMotionKind,number>={'pot-on':1.15,handle:.8,water:1.8,greens:1.7,boil:2.5,stir:1.4,serve:1.8,cool:2.2,'pot-off':1.15,wipe:1.6,recipe:3,technique:2.1};
export function kitchenCabinetMoving(s:KitchenState){return s.doors.left!==Number(s.doors.leftOpen)||s.doors.right!==Number(s.doors.rightOpen);}
export function advanceMiniKitchen(s:KitchenState,seconds:number,settle=false):KitchenState{
 if(kitchenCabinetMoving(s)){
  const delta=Math.max(0,Math.min(.1,Number.isFinite(seconds)?seconds:0))/.75,doors={...s.doors};
  for(const side of ['left','right'] as const){const target=Number(doors[side==='left'?'leftOpen':'rightOpen']),value=doors[side];doors[side]=settle?target:Math.abs(target-value)<=delta?target:value+Math.sign(target-value)*delta;}
  s={...s,doors};
 }
 if(s.recipe)return advanceKitchenRecipe(s,seconds,settle);
 if(s.technique)return advanceKitchenTechnique(s,seconds,settle);
 if(!s.motion)return s;const motion={...s.motion,progress:settle?1:Math.min(1,s.motion.progress+Math.max(0,Math.min(.1,Number.isFinite(seconds)?seconds:0))/KITCHEN_MOTION_SECONDS[s.motion.kind])};
 if(motion.progress<1)return {...s,motion};
 let next:KitchenState={...s,motion:null,feedback:'Đã xong thao tác trên mô hình.'};const kind=motion.kind;
 if(kind==='pot-on')next.pot='hob';else if(kind==='handle')next.handle=true;else if(kind==='water')next.water=true;else if(kind==='greens'){next.veg='pot';next.cooked=false;next.stirred=false;}else if(kind==='boil')next.cooked=true;else if(kind==='stir')next.stirred=true;else if(kind==='serve')next.veg='plate';else if(kind==='cool')next.hot=false;else if(kind==='pot-off')next.pot='trivet';else if(kind==='wipe')next.clean=true;
 return observed(next,kind==='boil'?'heat':kind);
}
const actions:Record<string,{label:string;target:string}>= {
 'check-pan':{label:'Xem điều cần kiểm tra ở nồi',target:'pot'},lower:{label:'Hạ mức đun về 1',target:'lower'},raise:{label:'Tăng mức đun về 2',target:'raise'},
 'pot-on':{label:'Đặt nồi lên bếp',target:'pot'},handle:{label:'Xoay tay cầm vào trong',target:'handle'},water:{label:'Rót nước từ bình',target:'jug'},greens:{label:'Cho rau từ bát vào nồi',target:'bowl'},heat:{label:'Bật lượt đun mô phỏng',target:'power'},stir:{label:'Dùng muôi đảo nhẹ',target:'ladle'},off:{label:'Tắt nguồn bếp',target:'power'},serve:{label:'Đưa rau mẫu ra đĩa',target:'ladle'},check:{label:'Đọc màn hình bếp',target:'display'},cool:{label:'Xem bước đợi nguội',target:'display'},'pot-off':{label:'Chuyển nồi sang đế lót',target:'pot'},wipe:{label:'Lau vùng nấu mẫu',target:'cloth'},
};
function freeNext(s:KitchenState){
 if(s.veg==='plate')return s.power?'off':s.hot?'cool':s.pot==='hob'?'pot-off':!s.clean?'wipe':null;
 if(s.pot!=='hob')return 'pot-on';if(!s.handle)return 'handle';if(!s.water)return 'water';if(s.veg==='bowl')return s.power?'off':s.hot?'cool':'greens';if(!s.cooked)return 'heat';if(!s.stirred)return 'stir';if(s.power)return 'off';return 'serve';
}
/** Direct object taps follow the current task in both renderers; power always stops an active hob. */
export function miniKitchenObjectAction(s:KitchenState,target:string):string{
 if(target==='cabinet-left'||target==='cabinet-right')return target;
 if(s.technique)return techniqueObjectEvent(s,target);
 if(s.recipe?.presentation)return '';
 if(s.recipe){
  const step=kitchenRecipeStep(s);
  if(target==='power')return s.power?'off':recipeNeedsResume(s)?'recipe:resume':step?.kind==='heat'?step.event:'heat';
  if(step?.target===target)return step.event;
  if(target.startsWith('ingredient-'))return 'ingredient:'+target.slice(11);
  return '';
 }
 if(target==='power')return s.power?'off':'heat';
 if(target==='lower'||target==='raise')return target;
 const event=kitchenStep(s)?.event||(!s.done?freeNext(s):null);
 if(event&&actions[event]?.target===target)return event;
 if(target==='vegetables')return s.veg==='bowl'?'greens':s.veg==='pot'?miniKitchenObjectAction(s,'ladle'):'serve';
 if(target==='pot')return s.pot==='hob'?'pot-off':'pot-on';
 if(target==='display')return !s.power&&s.hot&&s.readHeat?'cool':'check';
 if(target==='ladle')return s.veg==='pot'&&!s.power&&s.cooked?'serve':'stir';
 return ({handle:'handle',jug:'water',bowl:'greens',plate:'serve',cloth:'wipe'} as Record<string,string>)[target]||'';
}
export function miniKitchenGuide(s:KitchenState){
 if(s.technique)return kitchenTechniqueGuide(s);
 if(s.recipe)return miniKitchenRecipeGuide(s);
 const lesson=kitchenLesson(s),step=kitchenStep(s),resume=step?.event==='lower'&&!s.power,event=resume?'heat':step?.event||(!s.done?freeNext(s):null),action=event?actions[event]:null;
 const source=s.lesson==='reheat'?KITCHEN_SOURCES.reheat:(s.done&&s.lesson==='cookware')||['check-pan','answer:pan'].includes(event||'')?KITCHEN_SOURCES.cookware:s.lesson==='simmer'?KITCHEN_SOURCES.simmer:event==='handle'?KITCHEN_SOURCES.handle:event==='greens'?KITCHEN_SOURCES.produce:(s.done&&s.lesson==='clean')||['cool','check','wipe','pot-off'].includes(event||'')?KITCHEN_SOURCES.heat:KITCHEN_SOURCES.cooking;
 const detail=source===KITCHEN_SOURCES.cookware?'Kiểm tra ký hiệu dùng cho bếp từ ở nồi thật. Nam châm hút đáy nồi nguội là một gợi ý; vẫn cần đáy phù hợp kích thước và hướng dẫn của bếp.':source===KITCHEN_SOURCES.simmer?'Chọn mức theo giai đoạn và món: mức đưa nước tới sôi không nhất thiết là mức duy trì sôi nhẹ. Dùng nút − / + và quan sát; mức 1 và 2 ở đây không tương ứng một số W hay °C cụ thể.':source===KITCHEN_SOURCES.reheat?'Chỉ hâm lại đồ đã bảo quản đúng. USDA khuyên thức ăn thừa hâm lại đạt ít nhất 74°C bên trong, đo bằng nhiệt kế thực phẩm; hơi bốc ở mặt ngoài không thay cho phép đo.':source===KITCHEN_SOURCES.handle?'Hướng tay cầm vào trong, tránh mép bàn và vùng nấu khác. Chỉnh trước khi bật nóng nồi.':source===KITCHEN_SOURCES.heat?'Bếp từ vẫn có thể còn nhiệt do nồi truyền lại. Dấu H ở đây chỉ là ví dụ; hãy xem chỉ báo và cách vệ sinh của đúng loại bếp bạn dùng.':source===KITCHEN_SOURCES.produce?'Rau trong bát mẫu đã sơ chế. Ngoài đời, rửa rau dưới nước chảy hoặc làm theo nhãn “đã rửa/sẵn dùng”; không dùng nước rửa chén để rửa rau.':'Chuẩn bị nguyên liệu và dụng cụ trước, dùng nồi phù hợp bếp từ và ở lại theo dõi lúc nấu. Cần rời chỗ nấu thì tắt vùng nấu.';
 const outcome=lesson?.title||'Chủ động một lượt nấu trong bếp nhỏ';
 let instruction=s.done?lesson?.result||'Bạn đã hoàn tất lượt thử với đồ mẫu.':step?.prompt||(event?KITCHEN_LESSONS.flatMap(l=>l.steps).find(t=>t.event===event)?.prompt:'Bếp mẫu đã được thu dọn. Bạn có thể đặt lại để thử lần nữa.')||'';
 if(resume&&!s.done)instruction='Bạn đã tắt bếp. Bật lại lượt đun mẫu để thử hạ mức, hoặc kết thúc tình huống.';
 if(s.motion)instruction=s.motion.kind==='cool'?'Đang minh hoạ việc đợi nguội. Thời gian đã được rút ngắn.':s.motion.kind==='boil'?'Đang đun mô phỏng. Đây không phải thời gian nấu ngoài đời.':'Đợi đồ mẫu di chuyển đến nơi rồi tiếp tục.';
 return {outcome,instruction,source,detail,event,next:!s.motion&&!s.done&&action?{event:event!,...action}:null,marker:!s.done&&action?{target:action.target,label:action.label,action:s.motion?null:event}:null,question:!s.done&&!s.motion&&event?KITCHEN_QUESTIONS[event]||null:null,takeaway:s.done?lesson?.takeaway||null:null};
}

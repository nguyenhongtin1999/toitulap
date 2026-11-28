import {RECIPES,type Recipe} from './meal-catalog.ts';
import {KITCHEN_RECIPES,kitchenRecipeForServings} from '../lib/mini-kitchen-recipes.ts';
import {identifyIngredient,scaleKitchenNeeds,KITCHEN_UNITS} from '../lib/kitchen-domain.mjs';
import type {FoodUnit,IngredientNeed,KitchenVariant} from '../lib/kitchen-types';

export const KITCHEN_REVIEWED='29/10/2026';
export const KITCHEN_SOURCES=[
 {id:'cookware',title:'Health Canada · Dùng dụng cụ đúng hướng dẫn',url:'https://www.canada.ca/en/health-canada/services/household-products/safe-use-cookware.html'},
 {id:'ptfe',title:'BfR · Chảo phủ PTFE',url:'https://www.bfr.bund.de/en/service/frequently-asked-questions/topic/selected-questions-and-answers-on-cookware-ovenware-and-frying-pans-with-a-non-stick-coating-made-of-ptfe/'},
 {id:'clean',title:'WHO · Năm chìa khóa an toàn thực phẩm',url:'https://www.who.int/activities/promoting-safe-food-handling/five-key-to-safer-food'},
 {id:'leftovers',title:'Health Canada · Cất và dùng lại phần ăn',url:'https://www.canada.ca/en/health-canada/services/general-food-safety-tips/food-safety-tips-leftovers.html'},
 {id:'temperature',title:'FoodSafety.gov · Nhiệt độ bên trong món',url:'https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures'},
 {id:'rice',title:'FSA · Hướng dẫn riêng cho cơm',url:'https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker#rice'},
 {id:'date',title:'FSA · Hiểu ngày use by và best before',url:'https://www.food.gov.uk/safety-hygiene/best-before-and-use-by-dates'},
];
export const KITCHEN_QUICK_GUIDES=[
 {title:'Kiểm tra đồ bếp trước khi mua',text:'Ghi đồ đã có, đồ dùng chung và phần thực sự cần. Thố trộn hoặc cối xay có thể để sau.',action:'equipment'},
 {title:'Nồi này có hợp bếp đang dùng?',text:'Đọc nhãn của đúng sản phẩm. Inox, màu sắc và hình mô phỏng không xác nhận khả năng dùng bếp từ.',action:'equipment'},
 {title:'Tách đồ sống và đồ ăn sẵn',text:'Dùng dụng cụ riêng cho thịt, cá, trứng sống; giữ thớt cho trái cây và món chín sạch.',action:'equipment'},
 {title:'Ghép một bữa từ đồ có',text:'Xem ba lựa chọn đầu tiên, rồi chọn một hoặc hai món đã có hướng dẫn. Thiếu lượng vẫn được lưu nháp.',action:'builder'},
 {title:'Một món hay hai món riêng?',text:'Chọn công thức tương ứng. Khi chưa có biến thể, nấu riêng; không chỉ thay tên nguyên liệu trong bước cũ.',action:'builder'},
 {title:'Đọc giá theo cùng đơn vị',text:'So giá cùng dạng thực phẩm, lượng và quy cách. Tiền lượng dùng khác tiền gói phải mua.',action:'shopping'},
 {title:'Mua gần ngày dùng có hợp kế hoạch?',text:'Ghi ngày trên nhãn, giờ định dùng và chỗ cất. Không dựa vào mùi để kết luận an toàn hoặc cấp đông đồ đã hỏng.',action:'pantry'},
 {title:'Nấu thêm và cất phần để dành',text:'Ghi số phần, giờ nấu, giờ cất và nơi cất thực tế. Đồng hồ mẫu không xác nhận món ngoài đời đã chín.',action:'portions'},
] as const;

// Only literal, editorial quantities become arithmetic. The original text stays visible.
function catalogNeed(name:string,original:string):IngredientNeed{
 const fraction=original.replace(/^½/,'0.5'),m=fraction.match(/^(\d+(?:\.\d+)?)\s*(g|ml|quả|lá|ổ|hũ|phần|củ|chén)(?:\s|$)/),unit=(m?.[2]||'g') as FoodUnit;
 let ingredientId=identifyIngredient(name);
 if(name==='đậu'&&/chín|đóng hộp/.test(original))ingredientId='beans-cooked';
 return {ingredientId,name,original,amount:m?Number(m[1]):null,unit,whole:['quả','lá','ổ','hũ','củ','gói'].includes(unit)};
}
const noHeatIds=new Set(['suachua','salad-dau','banhmi-ca','yenmach-sua-chua']);
export function variantOfRecipe(recipe:Recipe):KitchenVariant{
 const model=KITCHEN_RECIPES.find(r=>'bep-'+r.id===recipe.id);
 if(model){
  const needs:IngredientNeed[]=model.ingredients.flatMap(item=>item.quantities.map(q=>{
   const name=q.label||(q.unit==='trứng'||item.kind==='egg'?'Trứng':item.name),unit=(q.unit==='trứng'?'quả':q.unit) as FoodUnit;
   return {ingredientId:identifyIngredient(name),name,amount:q.value,unit,original:`${q.value} ${unit}${q.label?' '+q.label:''}`,whole:unit==='quả',cookWhole:unit==='quả'};
  }));
  return {id:recipe.id,revision:1,recipeId:recipe.id,title:recipe.title,baseServings:model.servings,minutes:recipe.minutes,needs,equipment:[model.tool,'knife','raw-board','ready-board','spatula','dishes',...(['omelette','soup','pork'].includes(model.id)?['thermometer']:[])],simulationId:model.id,methodId:model.id==='soup'?'boil':model.id==='tofu'?'simmer':model.id==='pork'?'roast':'stir-fry',noHeat:false,equipmentByServings:[1,2,3,4,5,6].map(s=>kitchenRecipeForServings(model.id,s)!.equipment),note:model.id==='greens'?'Dùng rau đã nhặt, chia khúc 4–5 cm; chảo đủ rộng, không nhồi rau vượt miệng chảo.':model.note,steps:[{id:'prep',title:'Sơ chế và đong riêng',text:'Đong theo lượng của bản chuẩn bị hiện tại; mô tả sơ chế dưới đây không thay đổi kích thước cắt theo số người. '+model.ingredients.map(i=>i.name+': '+i.prep).join(' '),phase:'prepare',seconds:null,equipment:'Dụng cụ riêng cho sống và chín'},...model.steps.filter(s=>s.kind!=='ready').map((s,i)=>({id:'step-'+i,title:s.title,text:s.text+' '+s.cue,phase:(['off','serve'].includes(s.kind)?'finish':'cook') as 'finish'|'cook',seconds:s.seconds||null,equipment:model.equipment}))]};
 }
 const noHeat=noHeatIds.has(recipe.id),equipment=noHeat?['knife','ready-board','dishes']:['pot',...(recipe.equipment.includes('Chảo')?['pan']:[]),'knife','ready-board','dishes',...(!recipe.vegetarian||recipe.ingredients.some(i=>i.name==='trứng')?['raw-board','thermometer']:[])];
 return {id:recipe.id,revision:1,recipeId:recipe.id,title:recipe.title,baseServings:1,minutes:recipe.minutes,needs:recipe.ingredients.map(i=>catalogNeed(i.name,i.quantity)),equipment,simulationId:null,methodId:recipe.id==='goicuon'||recipe.id==='cuon-dau'?'boil':recipe.equipment.includes('Chảo')?'stir-fry':'boil',noHeat,note:recipe.tip,steps:recipe.steps.map((text,i)=>({id:'step-'+i,title:i===0?'Chuẩn bị':i===recipe.steps.length-1?'Kết thúc':'Nấu và kiểm tra',text,phase:i===0?'prepare':i===recipe.steps.length-1?'finish':'cook',seconds:null,equipment:recipe.equipment}))};
}
export const KITCHEN_VARIANTS:KitchenVariant[]=RECIPES.map(variantOfRecipe);
export const findKitchenVariant=(id:string)=>KITCHEN_VARIANTS.find(v=>v.id===id);
export const needsText=(variants:KitchenVariant[],servings:number)=>scaleKitchenNeeds(variants,servings).map((n:any)=>`${n.name} · ${n.amount==null?n.originals.join(' + '):n.amount.toLocaleString('vi-VN',{maximumFractionDigits:3})+' '+n.unit}`).join('\n').slice(0,1000);

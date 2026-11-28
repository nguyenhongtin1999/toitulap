import {foldText} from './everyday-math.mjs';

export const KITCHEN_UNITS=['g','kg','ml','l','quả','lá','ổ','hũ','phần','củ','gói','chén'];
export const KITCHEN_STATUS={unknown:'Chưa chọn',have:'Đã có',shared:'Dùng chung',need:'Cần bổ sung',later:'Để sau'};
export const KITCHEN_EQUIPMENT=[
 {id:'rice-cooker',name:'Nồi cơm điện',icon:'rice',use:'Cơm, cháo hoặc món được hãng cho phép',check:'Số phần, cốc đong, vạch nước, chỗ đặt và hướng dẫn thiết bị.'},
 {id:'pot',name:'Nồi có nắp',icon:'pot',use:'Canh, luộc và món nước',check:'Loại bếp, dung tích, nắp và vạch đầy tối đa.'},
 {id:'steamer',name:'Tầng hấp',icon:'steam',use:'Món hấp',check:'Đường kính vừa nồi, nắp phù hợp, nước dưới xửng.'},
 {id:'pan',name:'Chảo',icon:'pan',use:'Chiên, xào, áp chảo theo công năng',check:'Nhãn dùng bếp, bề mặt, giới hạn nhiệt và dụng cụ đảo phù hợp. Không gia nhiệt chảo chống dính rỗng.'},
 {id:'knife',name:'Dao sơ chế',icon:'knife',use:'Cắt thực phẩm theo công năng',check:'Cán chắc, thuận tay. Dao lớn không mặc định dùng để chặt.'},
 {id:'small-knife',name:'Dao nhỏ và kéo',icon:'knife',use:'Gọt, cắt việc nhỏ',check:'Chức năng thực tế, vệ sinh và nơi cất an toàn.'},
 {id:'raw-board',name:'Thớt cho đồ sống',icon:'board',use:'Sơ chế thực phẩm sống',check:'Gắn nhãn riêng, đặt ổn định, kiểm tra tình trạng bề mặt.'},
 {id:'ready-board',name:'Thớt cho đồ ăn sẵn',icon:'board',use:'Trái cây và món đã chín',check:'Giữ riêng với dụng cụ tiếp xúc thịt, cá và trứng sống.'},
 {id:'strainer',name:'Rổ và chậu',icon:'strainer',use:'Rửa và để ráo',check:'Kích cỡ phù hợp, nơi phơi khô.'},
 {id:'spatula',name:'Đũa nấu và xẻng',icon:'spatula',use:'Khuấy, đảo, lật',check:'Dụng cụ phù hợp bề mặt nồi chảo và hướng dẫn sản phẩm.'},
 {id:'dishes',name:'Bát đĩa và đồ ăn',icon:'bowl',use:'Ăn, đựng thành phẩm',check:'Nhãn tiếp xúc thực phẩm; khả năng hâm nóng không suy từ màu hay vật liệu.'},
 {id:'container',name:'Hộp thực phẩm',icon:'box',use:'Chia phần và mang đi',check:'Dung tích; nhãn dùng lại; hộp, nắp và màng che phù hợp thiết bị.'},
 {id:'mixing',name:'Thố trộn và cối xay',icon:'bowl',use:'Dụng cụ bổ sung tùy nhu cầu',check:'Có thể để sau; không tự chuyển vào danh sách mua.'},
 {id:'thermometer',name:'Nhiệt kế thực phẩm',icon:'thermometer',use:'Kiểm tra nhiệt độ bên trong món cần đo',check:'Đọc hướng dẫn đo, vị trí đầu dò và làm sạch giữa các lần dùng.'},
];
const ingredient=(id,name,aliases=[],state='raw')=>({id,name,aliases:[name,...aliases],state});
export const KITCHEN_INGREDIENTS=[
 ingredient('rice-dry','Gạo',['gạo khô']),ingredient('rice-cooked','Cơm',['cơm chín'],'cooked'),
 ingredient('noodles','Mì',['mì sợi']),ingredient('bread','Bánh mì'),ingredient('rice-noodles','Bún'),ingredient('pasta','Nui'),ingredient('rice-paper','Bánh tráng'),
 ingredient('tofu','Đậu hũ',['đậu phụ','tàu hũ']),ingredient('egg','Trứng',['trứng gà']),ingredient('chicken','Gà',['thịt gà']),ingredient('pork-minced','Thịt bằm',['thịt heo bằm','thịt heo băm','thịt lợn băm']),ingredient('fish','Cá'),ingredient('canned-fish','Cá hộp',[],'cooked'),ingredient('shrimp','Tôm'),
 ingredient('greens','Rau'),ingredient('water-spinach','Rau muống'),ingredient('tomato','Cà chua'),ingredient('carrot','Cà rốt'),ingredient('mushroom','Nấm'),ingredient('cucumber','Dưa leo',['dưa chuột']),ingredient('squash','Bí'),ingredient('potato','Khoai tây'),ingredient('sweet-potato','Khoai'),
 ingredient('beans-cooked','Đậu đã chín',['đậu đóng hộp dùng ngay'],'cooked'),ingredient('beans-dry','Đậu khô'),ingredient('beans-unknown','Đậu'),ingredient('corn','Bắp'),
 ingredient('milk','Sữa'),ingredient('yogurt','Sữa chua'),ingredient('oats','Yến mạch'),ingredient('banana','Chuối'),ingredient('fruit','Trái cây'),
 ingredient('tofu-fried','Đậu hũ chiên sẵn',['đậu phụ chiên sẵn'],'cooked'),ingredient('shallot','Hành tím'),ingredient('lemongrass','Sả'),
 ingredient('oil','Dầu ăn',['dầu']),ingredient('water','Nước',['nước sạch']),ingredient('garlic','Tỏi'),ingredient('scallion','Hành lá'),ingredient('fish-sauce','Nước mắm'),ingredient('soy-sauce','Nước tương'),ingredient('sugar','Đường'),ingredient('salt','Muối'),ingredient('seasoning','Gia vị'),
];
export function identifyIngredient(name){const q=foldText(String(name).trim());return KITCHEN_INGREDIENTS.find(i=>i.aliases.some(a=>foldText(a)===q))?.id||null;}
export const parseKitchenNumber=value=>{if(typeof value==='number')return Number.isFinite(value)&&value>=0?value:null;const s=String(value??'').trim();if(!/^\d+(?:[.,]\d{1,3})?$/.test(s))return null;const n=Number(s.replace(',','.'));return Number.isFinite(n)&&n<=1000000?n:null;};
export const kitchenNumber=n=>Number(n.toFixed(3)).toLocaleString('vi-VN',{maximumFractionDigits:3});
export const quantityLabel=(amount,unit)=>amount==null?'Chưa rõ lượng':kitchenNumber(amount)+' '+unit;
export function scaleKitchenQuantity(value,servings,baseServings,whole=false){const n=value*servings/baseServings;return whole?Math.ceil(n):Number(n.toFixed(6));}
export function convertKitchenAmount(amount,from,to){if(amount==null||!Number.isFinite(amount))return null;if(from===to)return amount;const f={g:['mass',1],kg:['mass',1000],ml:['volume',1],l:['volume',1000]};return f[from]&&f[to]&&f[from][0]===f[to][0]?amount*f[from][1]/f[to][1]:null;}
export function defaultKitchen(){return {version:1,revision:0,updatedAt:0,context:{stove:'unknown',allowed:'unknown',cold:'unknown',burners:1},equipment:[],runs:[],batches:[],portions:[],usage:[],operations:[]};}
export function kitchenState(pantry){return pantry.kitchen||defaultKitchen();}
/** A read-only view of v1. Never guesses a number or rewrites the original quantity/date. */
export function lotInfo(item){return item.food||{revision:0,updatedAt:0,ingredientId:identifyIngredient(item.title),amount:null,unit:'g',dateKind:item.expiry?'review':'unknown',dateLabel:'',storageNote:'',incident:false,purchaseDay:''};}
export function lotNeedsReview(item,day){const f=lotInfo(item);return f.incident||!!item.expiry&&item.expiry<=day;}
export function scaleKitchenNeeds(variants,servings){
 const rows=new Map();
 for(const variant of variants)for(const base of variant.needs){const unit=base.unit==='kg'?'g':base.unit==='l'?'ml':base.unit,key=(base.ingredientId||'unknown:'+base.name)+':'+unit,scaled=base.amount==null?null:scaleKitchenQuantity(convertKitchenAmount(base.amount,base.unit,unit),servings,variant.baseServings,base.cookWhole),old=rows.get(key);if(old){old.amount=old.amount==null||scaled==null?null:old.amount+scaled;old.originals.push(base.original);old.whole||=base.whole;}else rows.set(key,{...base,unit,amount:scaled,originals:[base.original]});}
 return [...rows.values()].map(row=>({...row,amount:row.amount==null?null:Number(row.amount.toFixed(6)),purchaseAmount:row.amount==null?null:row.whole?Math.ceil(row.amount):row.amount}));
}
/** Aggregate the whole meal before allocating lots. One lot cannot fund two dishes twice. */
export const kitchenNeedKey=need=>need.ingredientId?need.ingredientId+':'+KITCHEN_UNITS.indexOf(need.unit):null;
/** @param {string[] | null} lotIds @param {string[]} confirmedEnough */
export function kitchenInventory(needs,items,day,lotIds=null,confirmedEnough=[]){
 return needs.map(need=>{
  const matching=need.ingredientId?items.filter(i=>!i.used&&(!lotIds||lotIds.includes(i.id))&&lotInfo(i).ingredientId===need.ingredientId):[];
  const blocked=matching.filter(i=>lotNeedsReview(i,day)),usable=matching.filter(i=>!lotNeedsReview(i,day));
  let available=0,unknown=false;const lots=[];
  for(const item of usable){const f=lotInfo(item),n=convertKitchenAmount(f.amount,f.unit,need.unit);if(n==null){unknown=true;lots.push({id:item.id,available:null,take:null});}else{available+=n;lots.push({id:item.id,available:n,take:0});}}
  let remaining=need.amount;
  for(const lot of lots){if(remaining==null||lot.available==null)continue;lot.take=Math.min(lot.available,remaining);remaining=Math.max(0,remaining-lot.take);}
  const manual=need.amount!==null&&blocked.length===0&&!!kitchenNeedKey(need)&&confirmedEnough.includes(kitchenNeedKey(need));
  const status=manual?'enough':need.amount==null?'unknown':available>=need.amount?'enough':unknown?'unknown':'missing';
  return {...need,available,manual,missing:status==='missing'?Math.max(0,need.amount-available):null,status,lots,blocked:blocked.map(i=>i.id)};
 });
}
export function equipmentForKitchen(variants,state){return [...new Set(variants.flatMap(v=>v.equipment))].map(id=>{const row=state.equipment.find(i=>i.id===id),catalog=KITCHEN_EQUIPMENT.find(i=>i.id===id);let stateLabel='Chưa ghi · kiểm tra trước khi nấu';if(row){stateLabel=KITCHEN_STATUS[row.status];if(row.status==='shared')stateLabel+=row.available===true?' · đã hỏi và dùng được':row.available===false?' · chưa dùng được lúc nấu':' · cần hỏi lúc dùng';if(['pot','pan','steamer'].includes(id)&&state.context.stove!=='none')stateLabel+=row.compatibility==='checked'&&row.stove===state.context.stove&&state.context.stove!=='unknown'?' · đã đối chiếu nhãn':row.compatibility==='no'?' · không phù hợp bếp này':' · chưa rõ tương thích';}return {id,name:catalog?.name||id,status:stateLabel};});}
export function kitchenPlanRefs(variants,servings,lotIds=[]){return {version:1,revision:1,servings,variantRefs:variants.map(v=>({id:v.id,revision:v.revision})),lotIds};}
export function resolveKitchenVariants(plan,catalog){const variants=plan.variantRefs.map(ref=>catalog.find(v=>v.id===ref.id&&v.revision===ref.revision));return {variants:variants.filter(Boolean),missing:variants.some(v=>!v)};}
export function kitchenPlanSteps(variants,context,servings=1){
 // Each dish completes (including switching off) before the next uses one shared hob.
 const preparation=variants.flatMap(v=>v.steps.filter(s=>s.phase==='prepare').map(s=>({...s,id:v.id+':'+s.id,equipment:v.equipmentByServings?.[servings-1]||s.equipment,title:v.title+' · '+s.title})));
 const cooking=variants.flatMap(v=>{const batches=v.equipment.includes('pan')?Math.ceil(servings/2):1;return Array.from({length:batches},(_,batch)=>v.steps.filter(s=>s.phase!=='prepare').map(s=>({...s,id:v.id+':batch-'+batch+':'+s.id,equipment:v.equipmentByServings?.[servings-1]||s.equipment,title:v.title+' · '+s.title+(batches>1?` · mẻ ${batch+1}/${batches}`:''),text:(batches>1?`Dùng 1/${batches} lượng đã đong cho món này. `:'')+s.text+(context.burners===1?' Làm xong công đoạn này trước khi dùng bếp cho món khác.':'')}))).flat();});
 return [...preparation,...cooking];
}
const stamp=(state,now)=>({...state,revision:state.revision+1,updatedAt:now});
export function kitchenChange(pantry,command,now=Date.now()){
 const state=kitchenState(pantry),fail=error=>({ok:false,error,pantry});let next=state,items=pantry.items;
 if(command.expectedRevision!==undefined&&command.expectedRevision!==state.revision)return fail('Dữ liệu bếp đã đổi. Tải lại bản mới trước khi lưu; bản nháp vẫn được giữ.');
 if(command.operationId&&state.operations.includes(command.operationId))return {ok:true,error:'',duplicate:true,pantry};
 if(command.type==='context')next={...state,context:{...state.context,...command.value}};
 else if(command.type==='equipment'){const value={...command.value,revision:(state.equipment.find(i=>i.id===command.value.id)?.revision||0)+1,updatedAt:now};next={...state,equipment:[...state.equipment.filter(i=>i.id!==value.id),value]};}
 else if(command.type==='draft')next={...state,draft:command.value};
 else if(command.type==='run'){if(!command.value?.steps?.length)return fail('Chưa có hướng dẫn của phiên bản công thức này.');next={...state,runs:[...state.runs.filter(r=>r.id!==command.value.id),command.value]};}
 else if(command.type==='run-step'){
  const run=state.runs.find(r=>r.id===command.id);if(!run)return fail('Bản nấu không còn.');
  const step=Math.max(0,Math.min(run.steps.length-1,command.step));next={...state,runs:state.runs.map(r=>r.id===run.id?{...r,revision:r.revision+1,updatedAt:now,step,status:command.viewed?'viewed':'active',timer:null}:r)};
 }
 else if(command.type==='timer'){
  const run=state.runs.find(r=>r.id===command.id);if(!run)return fail('Bản nấu không còn.');const duration=command.seconds===undefined?300:parseKitchenNumber(command.seconds);if(duration===null||duration<1||duration>14400)return fail('Chọn thời gian từ 1 giây đến 240 phút.');const timer=run.timer||{remaining:duration,deadline:null},remaining=kitchenTimerRemaining(timer,now);let value=timer;
  if(command.action==='start')value={remaining,deadline:remaining?now+remaining*1000:null};
  else if(command.action==='pause')value={remaining,deadline:null};
  else if(command.action==='extend')value={remaining:Math.min(14400,remaining+60),deadline:timer.deadline==null?null:now+Math.min(14400,remaining+60)*1000};
  else if(command.action==='set'){const n=parseKitchenNumber(command.seconds);if(n==null||n<1||n>14400)return fail('Chọn thời gian từ 1 giây đến 240 phút.');value={remaining:n,deadline:null};}
  next={...state,runs:state.runs.map(r=>r.id===run.id?{...r,revision:r.revision+1,updatedAt:now,timer:value}:r)};
 }
 else if(command.type==='usage'){
  const lot=items.find(i=>i.id===command.lotId);if(!lot)return fail('Lô gốc đã mất. Chưa trừ lượng.');const f=lotInfo(lot),amount=parseKitchenNumber(command.amount),converted=convertKitchenAmount(amount,command.unit,f.unit);
  if(lot.used||f.amount==null||converted==null||converted<=0||converted>f.amount)return fail('Lượng dùng phải lớn hơn 0 và không vượt lượng rõ đơn vị của lô.');
  if(lotNeedsReview(lot,command.day))return fail('Lô này cần kiểm tra ngày hoặc bảo quản trước khi ghi dùng.');
  const left=Number((f.amount-converted).toFixed(6));items=items.map(i=>i.id===lot.id?{...i,quantity:quantityLabel(left,f.unit),used:left===0,food:{...f,amount:left,revision:f.revision+1,updatedAt:now}}:i);
  next={...state,usage:[...state.usage,{id:command.operationId,revision:1,updatedAt:now,lotId:lot.id,runId:command.runId||'',amount:converted,unit:f.unit,undone:false}]};
 }
 else if(command.type==='undo-usage'){
  const use=state.usage.find(i=>i.id===command.id);if(!use)return fail('Không tìm thấy lần dùng.');if(use.undone)return {ok:true,error:'',duplicate:true,pantry};const lot=items.find(i=>i.id===use.lotId);if(!lot)return fail('Lô gốc đã bị xóa. Giữ lịch sử và khôi phục lô trước khi hoàn tác.');const f=lotInfo(lot),n=convertKitchenAmount(use.amount,use.unit,f.unit);if(f.amount==null||n==null)return fail('Lô đã đổi đơn vị. Kiểm tra trước khi hoàn tác.');const amount=Number((f.amount+n).toFixed(6));items=items.map(i=>i.id===lot.id?{...i,used:false,quantity:quantityLabel(amount,f.unit),food:{...f,amount,revision:f.revision+1,updatedAt:now}}:i);next={...state,usage:state.usage.map(i=>i.id===use.id?{...i,undone:true,revision:i.revision+1,updatedAt:now}:i)};
 }
 else if(command.type==='batch'){
  const b=command.batch;if(!b||b.total<=0||[b.total,b.immediate,b.stored,b.discarded].some(n=>!Number.isFinite(n)||n<0)||Math.abs(b.total-b.immediate-b.stored-b.discarded)>.00001)return fail('Tổng phần dùng ngay, cất và bỏ phải bằng số phần đã nấu.');
  if(b.stored>0&&(!command.portion||command.portion.initial!==b.stored||command.portion.remaining!==b.stored||command.portion.batchId!==b.id))return fail('Số phần để dành phải khớp với mẻ đã ghi.');
  if(b.cookedAt&&Date.parse(b.cookedAt)>now+60000)return fail('Giờ nấu không thể ở tương lai.');
  if(command.portion?.events.some(e=>e.kind==='chill'&&b.cookedAt&&Date.parse(e.at)<Date.parse(b.cookedAt)))return fail('Giờ cất lạnh không thể trước giờ nấu.');
  next={...state,batches:[...state.batches,b],portions:command.portion?[...state.portions,command.portion]:state.portions};
 }
 else if(command.type==='portion'){
  const portion=state.portions.find(i=>i.id===command.id);if(!portion)return fail('Phần gốc không còn.');const amount=parseKitchenNumber(command.amount);if(amount==null||amount<=0||amount>portion.remaining)return fail('Chọn số phần thực sự lấy ra, không vượt số còn.');
  if(!validInstant(command.event.at)||Date.parse(command.event.at)>now+60000)return fail('Kiểm tra giờ sự kiện, không ghi thời điểm tương lai.');
  const batch=state.batches.find(b=>b.id===portion.batchId);if(batch?.cookedAt&&Date.parse(command.event.at)<Date.parse(batch.cookedAt))return fail('Sự kiện không thể trước giờ nấu.');
  const last=portion.events.at(-1);if(last&&Date.parse(command.event.at)<Date.parse(last.at))return fail('Mốc mới phải sau mốc đã ghi. Dùng điều chỉnh mốc nếu ghi nhầm.');
  if(command.event.kind==='reheat'&&portion.rule==='rice-fsa-v1'&&portion.events.some(e=>e.kind==='reheat'))return fail('Cơm đã có một lần hâm. Không ghi thêm lần hâm hoặc làm mới mốc dùng.');
  const close=['eat','discard'].includes(command.event.kind),changed={...portion,revision:portion.revision+1,updatedAt:now,events:[...portion.events,{...command.event,amount}],remaining:close?portion.remaining-amount:amount,initial:close?portion.initial:amount};
  let portions=state.portions.map(i=>i.id===portion.id?changed:i);
  if(!close&&amount<portion.remaining){if(!command.splitId)return fail('Cần mã cho phần còn lại.');portions=[...portions,{...portion,id:command.splitId,parentId:portion.id,initial:portion.remaining-amount,remaining:portion.remaining-amount,revision:1,updatedAt:now}];}
  next={...state,portions};
 }
 else if(command.type==='portion-follow'){next={...state,portions:state.portions.map(i=>i.id===command.id?{...i,followUp:!i.followUp,revision:i.revision+1,updatedAt:now}:i)};}
 else if(command.type==='correct-time'){
  const batch=state.batches.find(b=>b.id===command.id);if(!batch||!command.reason?.trim())return fail('Ghi lý do điều chỉnh mốc nấu.');if(command.cookedAt!==null&&(!validInstant(command.cookedAt)||Date.parse(command.cookedAt)>now+60000))return fail('Kiểm tra lại giờ nấu.');
  next={...state,batches:state.batches.map(b=>b.id===batch.id?{...b,cookedAt:command.cookedAt,revision:b.revision+1,updatedAt:now}:b),portions:state.portions.map(p=>p.batchId===batch.id?{...p,revision:p.revision+1,updatedAt:now,events:[...p.events,{id:command.eventId,kind:'correction',at:new Date(now).toISOString(),place:'',note:command.reason.trim().slice(0,300)}]}:p)};
 }
 else return fail('Chưa nhận ra thao tác.');
 next=stamp({...next,operations:command.operationId?[...next.operations,command.operationId]:next.operations},now);
 const value={...pantry,items,kitchen:next,updatedAt:now};return validKitchenState(next)?{ok:true,error:'',pantry:value}:fail('Dữ liệu bếp đã đầy hoặc chưa đúng định dạng. Giữ bản nháp và tải bản sao trước khi dọn.');
}
export const kitchenTimerRemaining=(timer,now)=>!timer?0:timer.deadline==null?timer.remaining:Math.max(0,Math.min(timer.remaining,Math.ceil((timer.deadline-now)/1000)));
export function portionReview(portion,batch,now=Date.now()){
 if(!portion.remaining)return {state:'ended',label:'Đã hết hoặc bỏ',deadline:null,suggest:false};
 const chill=portion.events.find(e=>e.kind==='chill'),issue=portion.events.some(e=>e.kind==='incident'),reheats=portion.events.filter(e=>e.kind==='reheat').length,freezer=portion.events.some(e=>e.kind==='freeze');
 if(!batch?.cookedAt||!chill||issue)return {state:'review',label:'Cần kiểm tra · thiếu mốc hoặc có sự cố',deadline:null,suggest:false};
 const cooked=Date.parse(batch.cookedAt),cooled=Date.parse(chill.at),elapsed=cooled-cooked;
 if(!Number.isFinite(cooked)||!Number.isFinite(cooled)||cooked>now||cooled>now||elapsed<0||elapsed>7200000)return {state:'review',label:'Cần kiểm tra mốc làm lạnh',deadline:null,suggest:false};
 if(portion.rule==='rice-fsa-v1'){
  const deadline=cooked+86400000;
  if(elapsed>3600000||reheats>0||freezer||now>=deadline)return {state:'review',label:freezer?'Đã chuyển đông · giữ lịch sử, cần xem hướng dẫn':reheats?'Đã ghi hâm · dùng ngay, không gợi ý cất lại':'Cơm cần kiểm tra · không đưa vào gợi ý',deadline,suggest:false};
  return {state:'recorded',label:'Đã ghi cất lạnh · đối chiếu thực tế',deadline,suggest:true};
 }
 return {state:'recorded',label:'Đã ghi cất · chưa đặt mốc dùng tự động',deadline:null,suggest:false};
}
/** One-group shopping write: operation receipts and source revisions travel with items. */
export function kitchenShoppingPreview(shopping,rows,mealId,revision,operationId){
 const lines=rows.filter(r=>r.selected).map(r=>{const key=r.ingredientId||'unidentified:'+foldText(r.name),existing=shopping.items.find(i=>!i.deletedAt&&(i.kitchen?i.kitchen.ingredientId===key&&i.kitchen.unit===r.unit:identifyIngredient(i.title)===key&&convertKitchenAmount(i.quantity,i.unit,r.unit)!==null)),prior=existing?.kitchen?.demands.find(d=>d.mealId===mealId);return {...r,key,existingId:existing?.id||null,bought:!!existing?.bought,previous:prior?.amount??null,changed:!!prior&&prior.revision!==revision};});
 return {mealId,revision,operationId,lines,source:JSON.stringify(shopping)};
}
export function applyKitchenShopping(shopping,preview,idFactory,now=Date.now()){
 if(JSON.stringify(shopping)!==preview.source)return {ok:false,error:'Danh sách mua đã đổi. Xem lại bản mới trước khi thêm.'};let items=[...shopping.items],added=0,updated=0,skipped=0;
 for(const line of preview.lines){
  const old=items.find(i=>i.id===line.existingId);if(old?.kitchen?.operations.includes(preview.operationId)){skipped++;continue;}if(old?.bought){skipped++;continue;}
  const demand={mealId:preview.mealId,revision:preview.revision,amount:line.amount},original=old&&!old.kitchen?[{mealId:'manual:'+old.id,revision:1,amount:convertKitchenAmount(old.quantity,old.unit,line.unit)}]:[],demands=[...(old?.kitchen?.demands||original).filter(d=>d.mealId!==preview.mealId),demand];
  const manual=demands.filter(d=>d.mealId.startsWith('manual:')),meals=demands.filter(d=>!d.mealId.startsWith('manual:')),amount=demands.some(d=>d.amount==null)?null:Math.max(manual.reduce((n,d)=>n+d.amount,0),meals.reduce((n,d)=>n+d.amount,0)),targetUnit=old?.unit||line.unit,converted=old?convertKitchenAmount(amount,line.unit,targetUnit):amount,buy=old&&converted===null?{quantity:old.quantity,unit:old.unit}:purchaseQuantity(converted,targetUnit);
  const buyPlan=line.buyPlan||old?.kitchen?.buyPlan,metadata={ingredientId:line.key,unit:line.unit,demands,operations:[...(old?.kitchen?.operations||[]),preview.operationId],...(buyPlan?{buyPlan}:{})};
  if(old){items=items.map(i=>i.id===old.id?{...i,quantity:buy.quantity,unit:buy.unit,kitchen:metadata}:i);updated++;}
  else{items.unshift({id:idFactory(),title:line.name,quantity:buy.quantity,unit:buy.unit,price:'',need:buyPlan&&(!buyPlan.useAt||buyPlan.canStore!=='yes')?'later':'soon',bought:false,source:buyPlan&&(!buyPlan.useAt||buyPlan.canStore!=='yes')?'Ăn uống · dự định mua, cần kiểm tra kế hoạch cất dùng':'Ăn uống · phần thiếu đã chọn',kitchen:metadata});added++;}
 }
 return {ok:true,value:{...shopping,items,updatedAt:now},added,updated,skipped};
}
function purchaseQuantity(amount,unit){if(amount==null||amount===0)return {quantity:1,unit:'phần cần kiểm tra'};if(amount>999&&['g','ml'].includes(unit))return {quantity:Math.ceil(amount/1000),unit:unit==='g'?'kg':'l'};return {quantity:Math.max(1,Math.ceil(amount)),unit};}
export function kitchenCost(needs,prices){let total=0,unknown=0;for(const need of needs){const price=prices.find(p=>p.ingredientId===need.ingredientId),n=price?convertKitchenAmount(need.amount,need.unit,price.unit):null;if(!price||n==null||price.amount==null||price.price==null||price.amount<=0){unknown++;continue;}total+=n/price.amount*price.price;}return {total:Math.round(total),unknown};}
export function kitchenPurchaseCost(lines){let total=0,unknown=0;for(const line of lines){if(line.price==null||line.packs==null){unknown++;continue;}total+=line.price*line.packs;}return {total:Math.round(total),unknown};}

const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v),text=(v,n)=>typeof v==='string'&&v.length<=n,id=v=>text(v,120)&&/^[a-zA-Z0-9:_-]+$/.test(v),num=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b,int=(v,a,b)=>Number.isInteger(v)&&num(v,a,b),enumOf=(v,values)=>values.includes(v),arr=(v,n,check)=>Array.isArray(v)&&v.length<=n&&v.every(check),unique=v=>new Set(v).size===v.length,rows=(v,n,check)=>arr(v,n,r=>object(r)&&id(r.id)&&check(r))&&unique(v.map(r=>r.id));
const meta=v=>int(v.revision,0,1000000)&&num(v.updatedAt,0,Number.MAX_SAFE_INTEGER);
export function validInstant(v){return typeof v==='string'&&/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(v)&&date(v.slice(0,10))&&Number.isFinite(Date.parse(v));}
const date=v=>v===''||typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T12:00:00Z'))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v;
export function validLotInfo(v){return object(v)&&meta(v)&&(v.ingredientId===null||KITCHEN_INGREDIENTS.some(i=>i.id===v.ingredientId))&&(v.amount===null||num(v.amount,0,1000000))&&enumOf(v.unit,KITCHEN_UNITS)&&enumOf(v.dateKind,['unknown','review','use-by','best-before'])&&text(v.dateLabel,100)&&text(v.storageNote,300)&&typeof v.incident==='boolean'&&date(v.purchaseDay)&&(v.legacyQuantity===undefined||text(v.legacyQuantity,80))&&(v.purchaseRef===undefined||id(v.purchaseRef));}
export function validKitchenPlan(v){return object(v)&&v.version===1&&int(v.revision,1,1000000)&&int(v.servings,1,8)&&rows(v.variantRefs,2,r=>int(r.revision,1,10000))&&v.variantRefs.length>0&&arr(v.lotIds,200,id)&&unique(v.lotIds)&&(v.enoughIds===undefined||arr(v.enoughIds,100,id)&&unique(v.enoughIds))&&(v.stockCheckedAt===undefined||num(v.stockCheckedAt,0,Number.MAX_SAFE_INTEGER));}
export function validKitchenShopping(v){return object(v)&&text(v.ingredientId,160)&&enumOf(v.unit,KITCHEN_UNITS)&&arr(v.demands,100,d=>object(d)&&id(d.mealId)&&int(d.revision,1,1000000)&&(d.amount===null||num(d.amount,0,1000000)))&&unique(v.demands.map(d=>d.mealId))&&arr(v.operations,500,id)&&unique(v.operations)&&(v.buyPlan===undefined||object(v.buyPlan)&&(v.buyPlan.useAt===null||validInstant(v.buyPlan.useAt))&&enumOf(v.buyPlan.canStore,['unknown','yes','no'])&&date(v.buyPlan.labelDate)&&text(v.buyPlan.labelText,100));}
export function validKitchenState(v){
 try{return object(v)&&v.version===1&&meta(v)&&JSON.stringify(v).length<=100000&&object(v.context)&&enumOf(v.context.stove,['unknown','induction','gas','radiant','none'])&&enumOf(v.context.allowed,['unknown','yes','no'])&&enumOf(v.context.cold,['unknown','yes','no'])&&enumOf(v.context.burners,[1,2])
 &&rows(v.equipment,20,e=>meta(e)&&KITCHEN_EQUIPMENT.some(i=>i.id===e.id)&&enumOf(e.status,Object.keys(KITCHEN_STATUS))&&enumOf(e.compatibility,['unknown','checked','no'])&&text(e.stove,40)&&[null,true,false].includes(e.available)&&text(e.note,300)&&text(e.holder,100))
 &&rows(v.runs,60,r=>meta(r)&&id(r.mealId)&&validKitchenPlan(r.plan)&&rows(r.steps,220,s=>text(s.title,160)&&text(s.text,2000)&&enumOf(s.phase,['prepare','cook','finish'])&&(s.seconds===null||num(s.seconds,1,14400))&&text(s.equipment,160))&&r.steps.length>0&&int(r.step,0,r.steps.length-1)&&enumOf(r.status,['active','viewed'])&&(r.timer===null||object(r.timer)&&num(r.timer.remaining,0,14400)&&(r.timer.deadline===null||num(r.timer.deadline,0,Number.MAX_SAFE_INTEGER))))
 &&rows(v.batches,120,b=>meta(b)&&id(b.mealId)&&(b.runId===null||id(b.runId))&&text(b.title,120)&&(b.cookedAt===null||validInstant(b.cookedAt))&&[b.total,b.immediate,b.stored,b.discarded].every(n=>num(n,0,100))&&b.total>0&&Math.abs(b.total-b.immediate-b.stored-b.discarded)<.00001)
 &&rows(v.portions,250,p=>meta(p)&&id(p.batchId)&&v.batches.some(b=>b.id===p.batchId)&&text(p.title,120)&&num(p.initial,0,100)&&num(p.remaining,0,p.initial)&&enumOf(p.rule,['none','rice-fsa-v1'])&&typeof p.followUp==='boolean'&&(p.parentId===undefined||id(p.parentId))&&rows(p.events,100,e=>enumOf(e.kind,['chill','reheat','freeze','move','eat','discard','incident','correction'])&&validInstant(e.at)&&text(e.place,100)&&text(e.note,300)&&(e.amount===undefined||num(e.amount,0,100))))
 &&v.batches.every(b=>v.portions.filter(p=>p.batchId===b.id).reduce((n,p)=>n+p.remaining,0)<=b.stored+.00001)
 &&rows(v.usage,500,u=>meta(u)&&id(u.lotId)&&text(u.runId,120)&&num(u.amount,.000001,1000000)&&enumOf(u.unit,KITCHEN_UNITS)&&typeof u.undone==='boolean')&&arr(v.operations,1000,id)&&unique(v.operations)
 &&(v.draft===undefined||object(v.draft)&&id(v.draft.id)&&text(v.draft.title,120)&&date(v.draft.day)&&v.draft.day!==''&&enumOf(v.draft.slot,['sang','trua','toi','phu'])&&validKitchenPlan(v.draft.plan)&&text(v.draft.ingredients,1000)&&text(v.draft.note,1000)&&enumOf(v.draft.status,['planned','eaten'])&&(v.draft.sourceSnapshot===null||text(v.draft.sourceSnapshot,6000)));}catch{return false;}
}

import type {KitchenTechnique,TechniqueStep} from './mini-kitchen-techniques';
import {normalizeKitchenServings,kitchenQuantityNumber} from './mini-kitchen-portions.ts';

export type MethodContext={servings:number;vessel:'compact'|'standard';cut:'regular'|'thicker'};
export type MethodMode='guided'|'solo'|'cook';
export type MethodTimer={step:number;remaining:number;deadline:number|null;duration:number};
export const DEFAULT_METHOD_CONTEXT:MethodContext={servings:2,vessel:'standard',cut:'regular'};
export function normalizeMethodContext(value:Partial<MethodContext>|null|undefined):MethodContext{return {servings:normalizeKitchenServings(value?.servings),vessel:value?.vessel==='compact'?'compact':'standard',cut:value?.cut==='thicker'?'thicker':'regular'};}
export type MethodIngredient={id:string;name:string;amount:number;unit:'g'|'ml';perBatch:number;note:string;refill?:boolean};
type Sample={title:string;foodName:string;grams:number;cut:string;thick:string;prep:string;oil?:number;water?:number;sauce?:{water:number;soy:number;sugar:number};cookRanges:[number,number][];related?:{id:string;reason:string}[]};
/** Amounts are starting points for these vegetable/tofu/nut samples, not appliance capacities. */
export const METHOD_SAMPLES:Record<string,Sample>={
 fry:{title:'Đậu hũ chiên vàng',foodName:'Đậu hũ trắng',grams:200,cut:'lát 1,5 cm',thick:'lát khoảng 2 cm',prep:'Thấm khô mặt đậu, cắt đều. Để sẵn đĩa sạch và xẻng; không thả miếng đậu còn ướt vào dầu.',oil:30,cookRanges:[[180,300],[180,300]],related:[{id:'omelette',reason:'Tập giữ nhiệt vừa và trở khi mặt dưới đã ổn định.'}]},
 steam:{title:'Cà rốt hấp',foodName:'Cà rốt',grams:200,cut:'lát khoảng 0,5 cm',thick:'lát khoảng 1 cm',prep:'Rửa, gọt, cắt đều và xếp thoáng trên xửng. Mực nước phải thấp hơn đáy xửng.',water:400,cookRanges:[[420,600]]},
 'stir-fry':{title:'Rau muống xào đơn giản',foodName:'Rau muống đã nhặt',grams:200,cut:'khúc 4–5 cm, bỏ cọng già',thick:'cọng to hơn, tách riêng cọng và lá',prep:'Rửa rồi để ráo; cho cọng cứng nhận nhiệt trước lá. Phần mẫu chỉ dùng rau và dầu để tập đảo; chọn món xào tỏi bên dưới để thêm gia vị theo công thức.',oil:15,cookRanges:[[180,300]],related:[{id:'greens',reason:'Áp dụng thứ tự vào chảo với rau muống và tỏi được đong sẵn.'}]},
 roast:{title:'Khoai lang nướng',foodName:'Khoai lang',grams:200,cut:'miếng khoảng 1,5 cm',thick:'miếng khoảng 2 cm',prep:'Rửa, cắt đều và thấm khô. Trộn phần dầu đã đong với khoai; dùng khay chịu nhiệt, xếp một lớp.',oil:5,cookRanges:[[600,600],[600,600]]},
 stew:{title:'Cà rốt hầm nhạt',foodName:'Cà rốt',grams:200,cut:'miếng khoảng 2 cm',thick:'miếng khoảng 3 cm',prep:'Rửa, gọt và cắt đều. Chuẩn bị nước dùng nhạt; nêm lại sau khi kiểm tra độ cô.',water:500,cookRanges:[[1200,1800]]},
 braise:{title:'Đậu hũ kho nước tương',foodName:'Đậu hũ đã chiên',grams:200,cut:'miếng khoảng 2 cm',thick:'miếng khoảng 3 cm',prep:'Dùng đậu đã chiên, cắt đều và để ráo. Pha phần nước, nước tương và đường; nêm nhạt trước vì nước kho sẽ giảm.',sauce:{water:140,soy:10,sugar:2},cookRanges:[[600,900]]},
 boil:{title:'Rau muống luộc',foodName:'Rau muống đã nhặt',grams:200,cut:'khúc vừa ăn, bỏ cọng già',thick:'cọng to hơn, tách riêng cọng và lá',prep:'Rửa rau, để sẵn đĩa sạch và muôi thủng. Điều chỉnh nước cho ngập phần rau nhưng dưới vạch tối đa của nồi.',water:1000,cookRanges:[[120,240]]},
 sear:{title:'Đậu hũ áp chảo',foodName:'Đậu hũ chắc',grams:200,cut:'lát khoảng 1,5 cm',thick:'lát khoảng 2 cm',prep:'Thấm khô và cắt đều. Chỉ tráng dầu mỏng, xếp đậu một lớp và chừa chỗ để trở.',oil:5,cookRanges:[[180,300],[180,300]]},
 reduce:{title:'Đậu hũ rim nước tương',foodName:'Đậu hũ đã chiên',grams:200,cut:'miếng khoảng 2 cm',thick:'miếng khoảng 3 cm',prep:'Dùng đậu đã chiên và xẻng mềm. Pha nước sốt trước; mở nắp khi rim, theo dõi đáy lúc gần cạn.',sauce:{water:75,soy:5,sugar:2},cookRanges:[[180,300]],related:[{id:'tofu',reason:'Áp dụng rim nhỏ lửa vào món đậu hũ sốt cà chua.'}]},
 toast:{title:'Lạc rang khô',foodName:'Lạc sống',grams:100,cut:'một lớp hạt đã nhặt sạch',thick:'hạt to hơn hoặc không đều cỡ',prep:'Bỏ hạt mốc, hỏng. Chuẩn bị chảo khô và đĩa chịu nhiệt; trút ra sau rang để tránh chín tiếp trong chảo.',cookRanges:[[600,900]]},
};
const n=kitchenQuantityNumber;
export function methodIngredientAmount(row:MethodIngredient,perBatch=false){const amount=perBatch?row.perBatch:row.amount;return `${n(amount)} ${row.unit}`+(row.unit==='ml'&&amount<=30?` · ${n(amount/5)} thìa cà phê`:'');}
export function methodEquipment(tech:KitchenTechnique,context:MethodContext){const small=context.vessel==='compact';return tech.tool==='pan'?(small?'Chảo nhỏ khoảng 18–20 cm':'Chảo khoảng 24–26 cm'):tech.tool==='oven'?(small?'Khay nhỏ, xếp một lớp':'Khay vừa, xếp một lớp'):tech.tool==='steamer'?(small?'Xửng nhỏ, để thoáng lỗ hơi':'Xửng vừa, để thoáng lỗ hơi'):(small?'Nồi nhỏ khoảng 1,5–2 lít':'Nồi khoảng 3 lít');}
export function kitchenMethodPlan(tech:KitchenTechnique,input?:Partial<MethodContext>|null){
 const context=normalizeMethodContext(input),sample=METHOD_SAMPLES[tech.id],factor=context.servings/2,grams=sample.grams*factor,small=context.vessel==='compact';
 const capacity=tech.tool==='pot'?(small?300:600):sample.grams*(small?.5:1),batches=Math.max(1,Math.ceil(grams/capacity)),perBatch=grams/batches;
 const ingredients:MethodIngredient[]=[{id:'food',name:sample.foodName,amount:grams,perBatch,unit:'g',note:context.cut==='thicker'?sample.thick:sample.cut}];
 if(sample.oil){const perBatchOil=tech.id==='roast'?sample.oil*perBatch/sample.grams:sample.oil*(small?.5:1);ingredients.push({id:'oil',name:'Dầu ăn',amount:perBatchOil*batches,perBatch:perBatchOil,unit:'ml',note:tech.id==='roast'?'Trộn mỏng với khoai trước khi cho lên khay.':'Mức khởi đầu để phủ đáy; điều chỉnh theo chảo thật.'});}
 if(sample.water){const refill=tech.id==='steam'||tech.id==='boil',water=refill?sample.water*(small?.8:1):sample.water*factor;ingredients.push({id:'water',name:tech.id==='stew'?'Nước dùng nhạt':'Nước sạch',amount:water,perBatch:refill?water:water/batches,unit:'ml',refill,note:tech.id==='steam'?'Lượng ban đầu; dưới đáy xửng, bổ sung khi cần.':tech.id==='boil'?'Lượng ban đầu; đủ ngập rau và dưới vạch tối đa.':'Điều chỉnh để gần hoặc vừa ngập phần cà rốt, dưới vạch tối đa.'});}
 if(sample.sauce){for(const [id,name,amount,unit]of [['water','Nước sạch',sample.sauce.water,'ml'],['soy','Nước tương',sample.sauce.soy,'ml'],['sugar','Đường (có thể bỏ)',sample.sauce.sugar,'g']] as const)ingredients.push({id,name,amount:amount*factor,perBatch:amount*factor/batches,unit,note:'Pha chung thành phần nước sốt; nêm từ ít rồi điều chỉnh.'});}
 const batchNote=batches>1?`Chia khoảng ${batches} mẻ; số liệu mỗi mẻ ở bên dưới. Thời gian tính cho từng mẻ, không nhân mức nhiệt theo số người.`:'Một mẻ gợi ý; vẫn chừa chỗ cho nước, hơi và thao tác.';
 const cutNote=context.cut==='thicker'?'Phần cắt dày/cọng hoặc hạt to hơn có thể cần lâu hơn. Đồng hồ vẫn nhắc ở mốc kiểm tra ban đầu; kiểm tra phần dày nhất và tiếp tục nếu chưa đạt.':'Cắt tương đối đều để cùng một mẻ nhận nhiệt gần nhau.';
 const sampleText=`${n(grams)} g ${sample.foodName.toLocaleLowerCase('vi')} · ${context.cut==='thicker'?sample.thick:sample.cut}`;
 return {context,sample,title:sample.title,grams,batches,perBatch,ingredients,equipment:methodEquipment(tech,context),sampleText,prep:sample.prep,batchNote,cutNote};
}
export function methodStepTiming(tech:KitchenTechnique,input:Partial<MethodContext>|undefined,index:number){
 const step=tech.steps[index];if(!step||step.kind!=='cook')return null;const sample=METHOD_SAMPLES[tech.id],ordinal=tech.steps.slice(0,index).filter(s=>s.kind==='cook').length,range=sample.cookRanges[Math.min(ordinal,sample.cookRanges.length-1)],context=normalizeMethodContext(input),first=range[0],last=range[1];
 const text=first===last?`Kiểm tra từ ${n(first/60)} phút`:`${n(first/60)}–${n(last/60)} phút · kiểm tra từ ${n(first/60)} phút`;
 return {seconds:first,maxSeconds:last,text:context.cut==='thicker'?`Kiểm tra từ ${n(first/60)} phút; phần dày/to có thể cần lâu hơn`:text,ordinal};
}
export function methodStepInstruction(tech:KitchenTechnique,input:Partial<MethodContext>|undefined,index:number){
 const step=tech.steps[index];if(!step)return '';const plan=kitchenMethodPlan(tech,input),row=(id:string)=>plan.ingredients.find(i=>i.id===id),batch=plan.batches>1?` của một mẻ (${n(plan.perBatch)} g)`:'',amount=(id:string)=>{const r=row(id);return r?methodIngredientAmount(r,true):'';};
 if(step.kind==='oil')return `Dùng ${amount('oil')} dầu${tech.id==='roast'?' để trộn mỏng với khoai':' để phủ đáy chảo'}. ${step.prompt}`;
 if(step.kind==='water')return plan.sample.sauce?`Pha phần nước sốt${batch}: ${plan.ingredients.filter(i=>['water','soy','sugar'].includes(i.id)).map(i=>`${methodIngredientAmount(i,true)} ${i.name.toLocaleLowerCase('vi')}`).join(', ')}. Rót vào dụng cụ.`:`Rót ${amount('water')} ${row('water')?.name.toLocaleLowerCase('vi')||'nước'} vào nồi. ${row('water')?.note||''}`;
 if(step.kind==='food')return `Dùng ${n(plan.perBatch)} g ${plan.sample.foodName.toLocaleLowerCase('vi')}${plan.batches>1?' cho mẻ này':''}. ${step.prompt}`;
 if(step.kind==='cook'){const timing=methodStepTiming(tech,input,index);return `${step.prompt} Ngoài đời: ${timing!.text}. ${plan.context.cut==='thicker'?plan.cutNote:''}`;}
 if(step.kind==='tool')return `Chuẩn bị ${plan.equipment.toLocaleLowerCase('vi')}. ${step.prompt}`;
 if(step.kind==='check')return `Đối chiếu kết quả với dấu hiệu: ${step.cue} ${step.why}`;
 return step.prompt;
}
export function methodConfirmLabel(step:TechniqueStep){return ({tool:'Đã chuẩn bị dụng cụ',oil:'Đã dùng phần dầu đã đong',water:'Đã thêm nước/sốt',food:'Đã cho nguyên liệu vào',lid:'Đã đậy nắp',heat:'Đã chỉnh nhiệt trên bếp/lò của tôi',cook:'Đã kiểm tra món, tiếp tục',stir:'Đã đảo theo hướng dẫn',turn:'Đã trở mặt',uncover:'Đã mở nắp an toàn',off:'Tôi đã tắt bếp/lò thật',serve:'Đã lấy phần dùng ra',check:'Đã kiểm tra kết quả'})[step.kind];}
export function methodSoloActions(tech:KitchenTechnique){const events: {event:string;label:string}[]=[];for(const step of tech.steps){if(step.kind==='tool')continue;if(step.kind==='heat'){for(const level of [1,2,3])if(!events.some(e=>e.event==='method:heat:'+level))events.push({event:'method:heat:'+level,label:['Nhiệt nhỏ','Nhiệt vừa','Nhiệt cao'][level-1]});}else if(step.kind!=='check'&&!events.some(e=>e.event===step.event))events.push({event:step.event,label:step.label});}return events;}
export function methodTimerRemaining(timer:MethodTimer,now:number){return timer.deadline==null?Math.max(0,timer.remaining):Math.max(0,Math.ceil((timer.deadline-now)/1000));}

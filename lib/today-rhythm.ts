import {RHYTHM_FEATURES} from '../content/today-rhythm.ts';
import {todayFeatures} from './today-content.ts';
import {RECIPES} from '../content/meal-catalog.ts';
import type {RhythmContext,DayRhythm} from './day-rhythm-types';
import type {TodayFeature} from '../content/today-content';
import type {LifeValues} from './life-tools';
import type {PersonalTask} from './task-board';

/** Read-only suggestions. The clock never adds tasks, meals or survey responses. */
export function todayRhythmFeatures(items:PersonalTask[],values:LifeValues,checklists:unknown,at:number,context:RhythmContext,rhythm:DayRhythm,conflicts:Partial<Record<keyof LifeValues,unknown>>={},useHistory=true,preview=false):TodayFeature[]{
 let general=RHYTHM_FEATURES[context.phase].map(row=>({...row}));
 const personal:TodayFeature[]=[];
 if(!preview&&useHistory){
  const slot=['morning','early'].includes(context.phase)?'sang':context.phase==='noon'?'trua':['homeward','evening'].includes(context.phase)?'toi':null;
  if(slot&&!conflicts.pantry){
   const meal=values.pantry.meals.find(row=>row.day===context.day&&row.slot===slot);
   if(meal){const recipe=RECIPES.find(row=>row.id===meal.recipeId);personal.push({...general[0],key:'rhythm-meal:'+meal.id,topic:'BỮA BẠN ĐÃ CHỌN',title:meal.title,tag:meal.status==='eaten'?'Bạn đã ghi ăn rồi':'Bữa này đã có lựa chọn',value:meal.status==='eaten'?'Bữa đã ghi ăn rồi trong Thực đơn. Mở lại khi muốn xem hoặc chỉnh bản ghi.':'Bữa đã lưu cho hôm nay. Xem công thức, nguyên liệu hoặc đổi khi kế hoạch thay đổi.',reason:'Từ Thực đơn · '+(slot==='sang'?'Bữa sáng':slot==='trua'?'Bữa trưa':'Bữa tối'),label:'Xem bữa đã lưu',...(recipe?.image?{photo:recipe.image,alt:'Ảnh minh hoạ '+recipe.title}:{}),action:{id:'rhythm:meal:'+meal.id,kind:'meal',appId:'meal',recordId:meal.id,title:meal.title,label:'Xem bữa đã lưu',reason:'',source:'Thực đơn'}});}
  }
  if(['homeward','noon','nightshift'].includes(context.phase)){
   const pantry=todayFeatures([],values,null,at,conflicts,true).find(row=>row.key.startsWith('pantry:'));if(pantry)personal.push(pantry);
  }
  if(context.phase==='homeward'&&!conflicts.shopping){
   const need=values.shopping.items.filter(row=>!row.deletedAt&&!row.bought).sort((a,b)=>(a.need==='now'?0:a.need==='soon'?1:2)-(b.need==='now'?0:b.need==='soon'?1:2));
   if(need.length){const base=general.find(row=>row.action.id==='rhythm:shopping')!;personal.unshift({...base,key:'rhythm-shopping',title:'Trên đường về, nhớ '+need[0].title,value:need.length+' món chưa đánh dấu đã mua. Xem danh sách của mình trước khi quyết định ghé mua.',tag:'Danh sách của bạn',reason:'Từ Mua sắm · '+need.length+' món đã ghi'});general=general.filter(row=>row.action.id!=='rhythm:shopping');}
  }
  const choice=(question:string)=>rhythm.answers.find(row=>row.day===context.day&&row.question===question)?.answer;
  if(context.phase==='evening'){
   const preferred=choice('evening'),id=preferred==='music'?'rhythm:music':preferred==='connect'?'relief:tool:words':preferred==='quiet'?'rhythm:atmosphere':null;
   if(id)general=[...general.filter(row=>row.action.id===id),...general.filter(row=>row.action.id!==id)];
  }
  if(context.phase==='afternoon'){
   const preferred=choice('afternoon');
   if(preferred==='food')general=[...general.filter(row=>row.key==='rhythm:afternoon-food'),...general.filter(row=>row.key!=='rhythm:afternoon-food')];

  }
 }
 if(rhythm.settings.mode==='student'&&['morning','early'].includes(context.phase))general=general.map(row=>row.action.id==='rhythm:pack'?{...row,title:'Đồ đến lớp, soạn gọn',value:'Mở danh sách của mình, rà thẻ sinh viên, đồ học và những món hôm nay cần.'}:row);
 if(rhythm.settings.mode==='worker'&&context.phase==='morning')general=general.map(row=>row.action.id==='rhythm:pack'?{...row,title:'Đồ đi làm, soạn gọn',value:'Mở danh sách của mình, rà thẻ, chìa khoá và những món cần cho ca hôm nay.'}:row);
 return [...personal,...general.filter(row=>!personal.some(saved=>saved.action.id===row.action.id))];
}

import {RECIPES,type Recipe} from '../content/meal-catalog.ts';
import {BUYING_DISHES} from '../content/today-buying.ts';
import {emptyPantry} from './everyday.ts';
import {filterRecipes,recipeInventory,mealOS} from './meal-os.mjs';
import {foldText} from './everyday-math.mjs';
import type {TodayChoice,TodayFeature} from '../content/today-content';
import type {DayAction} from '../components/day-action-view';
import type {LifeValues} from './life-tools';
import type {DayRhythm,RhythmContext} from './day-rhythm-types';

const route=(id:string,title:string,kind='relief'):DayAction=>({id,title,label:title,kind,appId:'today',reason:'',source:'Hôm nay'});
const option=(id:string,title:string,detail:string,glyph:TodayChoice['glyph'],kind='relief'):TodayChoice=>({id,title,detail,glyph,action:route(id,title,kind)});
const guide=(id:string,title:string,detail:string,glyph:TodayChoice['glyph']='rest')=>option('rhythm-guide:'+id,title,detail,glyph,'rhythm-guide');
const atmosphere=()=>option('rhythm:atmosphere','Nghe âm thanh dịu','Chọn âm thanh · tự bật khi muốn','rest');
const music=()=>option('rhythm:music','Mở một bài nhạc','Thư viện nhạc của bạn','music','rhythm-music');
const mealRoute=(row:TodayFeature)=>['rhythm:breakfast','rhythm:recipes','rhythm:noheat'].includes(row.action.id);
const buyingGroup=(row:TodayFeature)=>['rhythm:breakfast','rhythm:early-food'].includes(row.key)?'carry':row.action.id==='rhythm-guide:outside'?'sit':row.action.id==='rhythm-guide:breakfast-change'?'change':row.action.id==='rhythm-guide:lunch-buy'?'lunch':row.action.id==='rhythm-guide:dinner-buy'?'dinner':row.action.id==='rhythm-guide:snack-buy'?'snack':null;
const foodIdea=(row:TodayFeature)=>mealRoute(row)||!!buyingGroup(row)||['rhythm-guide:takeaway','rhythm-guide:carry-food'].includes(row.action.id);
const needsHeat=(recipe:Recipe)=>['bếp','nồi','vi sóng'].some(word=>recipe.equipment.toLowerCase().includes(word));
const slotOf=(phase:string)=>['morning','early'].includes(phase)?'sang':phase==='noon'?'trua':['homeward','evening'].includes(phase)?'toi':null;
const recipeOption=(recipe:Recipe,phase:string):TodayChoice=>({
 id:'recipe:'+recipe.id,title:recipe.title,glyph:'meal',
 detail:`~${recipe.minutes} phút · ~${new Intl.NumberFormat('vi-VN').format(recipe.cost)}đ · ${needsHeat(recipe)?'Cần nấu':'Không cần nấu'}`,
 action:{id:'recipe:'+recipe.id,kind:'recipe',appId:'meal',recipeId:recipe.id,mealSlot:slotOf(phase)||'phu',title:recipe.title,label:'Xem công thức',reason:'',source:'Ăn uống'}
});

/** A read-only display model. Choices never create plans or imply an activity was done. */
export function todayChoiceDeck(features:TodayFeature[],values:LifeValues,context:RhythmContext,rhythm:DayRhythm,conflicts:Partial<Record<keyof LifeValues,unknown>>={},useHistory=true,preview=false):TodayFeature[]{
 const pantry=useHistory&&!conflicts.pantry?values.pantry:emptyPantry();
 const permitted=filterRecipes(RECIPES,pantry,{today:context.day}) as Recipe[];
 const yesterday=new Date(Date.parse(context.day+'T12:00:00Z')-86400000).toISOString().slice(0,10);
 const mealContext=pantry.items.some(item=>!item.used)||!pantry.repeat&&pantry.meals.some(meal=>meal.day===yesterday&&meal.status==='eaten');
 const slot=slotOf(context.phase),question=slot==='sang'?'breakfast':slot==='trua'?'lunch':slot==='toi'?'dinner':null;
 const observed=useHistory&&!preview&&!conflicts.diary?rhythm.answers.find(row=>row.day===context.day&&row.question===question):undefined;
 const eaten=useHistory&&!preview&&(observed?.answer==='eaten'||!conflicts.pantry&&!!slot&&values.pantry.meals.some(row=>row.day===context.day&&row.slot===slot&&row.status==='eaten'));
 const weekday=new Date(context.day+'T12:00:00Z').getUTCDay();
 const dayoff=useHistory&&!preview&&!conflicts.diary&&(rhythm.answers.some(row=>row.day===context.day&&row.question==='workday'&&row.answer==='dayoff')||rhythm.settings.days.length>0&&!rhythm.settings.days.includes(weekday));
 const decorate=(row:TodayFeature):TodayFeature=>{
  let choices:TodayChoice[]=[];
  const group=buyingGroup(row);
  if(group){
   const avoid=pantry.avoid.split(/[,;\n]/).map(value=>foldText(value.trim())).filter(Boolean);
   const vegetarian=mealOS(pantry).preferences.vegetarian;
   const candidates=BUYING_DISHES.filter(dish=>!avoid.some(term=>foldText(dish.title+' '+dish.ingredients).includes(term))&&(!vegetarian||dish.vegetarian));
   const ids=group==='change'?['banh-cuon','chao','xoi-dau']:group==='snack'?['banh-bao','sua-chua','trai-cay']:null;
   const selected=ids?ids.map(id=>candidates.find(dish=>dish.id===id)).filter((dish):dish is typeof BUYING_DISHES[number]=>!!dish):candidates.filter(dish=>dish.group===group);
   choices=selected.slice(0,3).map(dish=>({...guide('buy-'+dish.id,dish.title,dish.detail,'meal'),tag:dish.tag}));
   if(!choices.length)choices=[guide('outside','Chọn món theo nguyên liệu cần tránh','Hỏi quán về thành phần và phần ăn trước khi mua','meal')];
   const filtered=!!avoid.length||vegetarian;
   return {...row,...(filtered?{title:group==='carry'?'Bữa sáng theo lựa chọn ăn uống':group==='sit'?'Một món ngồi ăn theo ý mình':group==='change'?'Đổi món, theo lựa chọn đã lưu':group==='snack'?'Một món nhỏ theo ý mình':'Bữa mua sẵn theo lựa chọn của bạn',value:'Tên món được lọc theo lựa chọn đã lưu. Hỏi lại quán về thành phần và cách chế biến.'}:{}),choices:choices.map((choice,index)=>({...choice,recommended:index===0})),choiceNote:filtered?'Không xác nhận thành phần tại quán; hỏi lại trước khi mua.':'Giá và thời gian chờ tuỳ quán; ưu tiên chỗ thuận đường.'};
  }
  if(row.key.startsWith('pantry:')){
   const recipe=permitted.find(recipe=>row.key==='pantry:'+recipe.id);
   if(recipe){const inventory=recipeInventory(recipe,pantry,context.day);return {...row,title:recipe.title,value:`${recipe.ingredients.length-inventory.missing.length}/${recipe.ingredients.length} loại nguyên liệu khớp tên đã ghi. Xem phần còn thiếu trước khi nấu.`,choices:[{...recipeOption(recipe,context.phase),recommended:true},option('relief:story:food','Xem nguyên liệu trong bếp','Nơi cất và ngày kiểm tra bạn đã ghi','meal')],choiceNote:'Tên khớp bản ghi; kiểm tra bảo quản và thực tế trước khi dùng.'};}
  }
  if(mealRoute(row)){
   const morning=['morning','early'].includes(context.phase),snack=context.phase==='afternoon';
   const noheat=row.action.id==='rhythm:noheat';
   const ids=noheat?['banhmi-ca','yenmach-sua-chua','suachua','salad-dau']:morning?['banhmi','yenmach-sua-chua','yenmach','banhmi-ca','bun-trung']:snack?['suachua','banhmi-ca','salad-dau','banhmi']:['com-trung','micai','com-nam','dauhu','com-ca-chua','bun-trung'];
   const candidates=permitted.filter(recipe=>ids.includes(recipe.id)&&(!noheat||!needsHeat(recipe)));
   const fallback=permitted.filter(recipe=>recipe.mealTimes.includes(morning?'breakfast':snack?'afternoon':'dinner')&&(!noheat||!needsHeat(recipe)));
   const ordered=[...ids.map(id=>candidates.find(recipe=>recipe.id===id)).filter((recipe):recipe is Recipe=>!!recipe),...fallback.filter(recipe=>!candidates.some(value=>value.id===recipe.id))];
   // Stay stable while reading; a different date can offer a different first recipe.
   const offset=ordered.length?Number(context.day.replaceAll('-',''))%Math.min(3,ordered.length):0;
   const rotated=mealContext?permitted.filter(recipe=>ordered.some(row=>row.id===recipe.id)):[...ordered.slice(offset),...ordered.slice(0,offset)];
   const first=rotated[0],different=rotated.find(recipe=>first&&recipe.id!==first.id&&needsHeat(recipe)!==needsHeat(first))||rotated[1];
   choices=[first,different].filter((recipe):recipe is Recipe=>!!recipe).map(recipe=>recipeOption(recipe,context.phase));
   choices.push(guide(morning?'outside':'takeaway',morning?'Bánh mì hoặc xôi mua sẵn':'Một phần cơm mua sẵn','Tiện đường · xem gợi ý chọn bữa','meal'));
   return {...row,title:morning?'Hôm muốn ăn ở nhà, có vài món gọn':snack?'Một món gọn cho giữa buổi':noheat?'Một bữa gọn không cần nấu':'Bữa này, chọn món rồi thôi',value:morning?'Công thức để chọn khi có thời gian và muốn tự chuẩn bị.':snack?'Món quen, ít chuẩn bị. Khi đang đói, chọn món hợp với mình.':noheat?'Món dùng ngay hoặc mua sẵn, theo khoảng nghỉ của bạn.':'Vài món quen với thời gian và dụng cụ rõ ràng.',choices:choices.map((choice,index)=>({...choice,recommended:index===0})),choiceNote:'Ước tính cho 1 người; kiểm tra nguyên liệu thực tế.'};
  }
  switch(row.action.id){
   case 'rhythm:relax': choices=[atmosphere(),guide('walk','Đổi sang một góc gần mình','Ra ngoài ngắn hoặc ngồi gần cửa sổ')];break;
   case 'rhythm:atmosphere': choices=[atmosphere(),music()];break;
   case 'rhythm:music': choices=[music(),atmosphere()];break;
   case 'rhythm:pack': choices=[option('rhythm:pack','Xem đồ cần mang','Chìa khoá, thẻ, sạc · danh sách của bạn','pack'),guide('commute','Xem trước giờ đi','Đồ cần mang và cách báo khi tới chậm','pack')];break;
   case 'rhythm:shopping': {
    const need=useHistory&&!conflicts.shopping?values.shopping.items.filter(item=>!item.deletedAt&&!item.bought):[];
    choices=[option('rhythm:shopping','Xem danh sách mua',need.length?need.length+' món bạn đã ghi, chưa đánh dấu đã mua':'Ghi món cần ghé mua trên đường về','home'),option('relief:story:food','Xem đồ còn trong bếp','Đối chiếu trước khi mua thêm','meal')];break;
   }
   case 'rhythm-guide:nap': choices=[guide('nap','Chợp mắt một khoảng ngắn','Xem cách nghỉ giữa ngày'),atmosphere()];break;
   case 'rhythm-guide:awake': choices=[atmosphere(),guide('awake','Vẫn tỉnh, thử một khoảng yên','Vài cách khi muốn ngủ lại')];break;
   case 'rhythm-guide:sleep': choices=[atmosphere(),guide('sleep','Đọc vài trang, hạ ánh sáng','Gợi ý trước giờ ngủ')];break;
   case 'rhythm-guide:shift-rest': choices=[guide('shift-rest','Nghỉ sau ca ở góc tối, yên','Theo điều kiện phòng của bạn'),atmosphere()];break;
   case 'rhythm-guide:outside': choices=[guide('outside','Bánh mì hoặc xôi mua sẵn','Ít thời gian · ưu tiên chỗ quen','meal'),option('rhythm:shopping','Ghi món định ghé mua','Giữ tên món và chỗ mua','home')];break;
   case 'rhythm-guide:takeaway': choices=[guide('takeaway','Một phần cơm mua sẵn','Xem món, phần ăn và tổng tiền','meal'),option('relief:story:food','Xem đồ đang có','Có sẵn thì cân nhắc nấu','meal')];break;
   case 'rhythm-guide:entertainment': choices=[guide('film','Một tập phim đang muốn xem','Mở lại phim đã lưu hoặc đang xem dở'),guide('game','Một ván cùng bạn','Chọn trò quen và hỏi ai đang rảnh'),music()];break;
   case 'rhythm-guide:solo': choices=[atmosphere(),option('relief:tool:words','Rủ một người nói chuyện','Có mẫu hỏi thăm để sửa','words')];break;
   case 'rhythm-guide:together': choices=[guide('together','Rủ một bữa ăn cùng','Chốt món, giờ và phần mỗi người','words'),option('relief:tool:bill','Chia tiền bữa ăn chung','Phần riêng, phần chung và tiền đã ứng','meal')];break;
   case 'rhythm-guide:quiet-read': choices=[atmosphere(),guide('quiet-read','Đọc vài trang đang dở','Một khoảng yên, không cần đọc hết')];break;
   case 'relief:story:roommate': choices=[{...option(row.action.id,'Sửa lời nhắn dùng bếp','Nói rõ giờ nấu để đỡ chờ nhau','words'),action:row.action}];break;
   case 'relief:story:support': choices=[{...option(row.action.id,'Sửa một lời nhờ cụ thể','Có sẵn câu mở đầu','words'),action:row.action}];break;
   case 'relief:tool:words': choices=[option('relief:tool:words','Soạn một lời hỏi thăm','Chọn mẫu rồi sửa theo người nhận','words')];break;
   case 'rhythm:water': choices=[option('rhythm:water','Xem phần nước uống','Chỉ ghi lượng uống khi bạn chọn xác nhận','rest')];break;
   case 'rhythm:clothing': choices=[option('rhythm:clothing','Chọn một bộ dễ mặc','Mở Mặc gì · theo đồ và chỗ đến của bạn','pack')];break;
   case 'rhythm:laundry': choices=[option('rhythm:laundry','Xem đồ cần giặt','Mở Giặt đồ · chọn món thực sự cần','home')];break;
   case 'rhythm:quiet-room': choices=[{...option('rhythm:quiet-room','Sửa lời nhắn giờ nghỉ','Có sẵn phần giờ và điều muốn nhờ','words'),action:row.action}];break;
   case 'rhythm-guide:drink': choices=[guide('drink','Cà phê hoặc trà quen','Chốt cỡ ly, lượng đá và độ ngọt','meal'),option('rhythm:water','Nước lọc, nếu muốn','Mở phần nước uống của bạn','rest')];break;
   case 'rhythm-guide:invite': choices=[guide('invite','Rủ một vòng gần nhà','Một lời rủ có nơi và giờ cụ thể','words'),option('relief:tool:words','Soạn lời theo ý mình','Chọn người nhận và tự gửi','words')];break;
   case 'rhythm-guide:screen-break': choices=[guide('screen-break','Đổi chỗ hoặc nghỉ ngoài màn hình','Vài lựa chọn ngay gần mình'),music()];break;
   case 'relief:tool:bill': choices=[option('relief:tool:bill','Chia tiền một lượt','Phần riêng, phần chung và ai đã ứng','meal')];break;
   case 'rhythm-guide:carry-food': choices=[guide('carry-food','Xem cách mang một bữa','Theo chỗ cất hoặc hâm ở nơi đến','meal'),option('rhythm:recipes','Chọn món muốn mang','Công thức và dụng cụ rõ ràng','meal')];break;
   case 'rhythm-guide:commute': choices=[guide('commute','Xem trước giờ đi','Theo lịch và thời gian bạn đã chọn','pack')];break;
  }
  const presentation=row.presentation||(['words','money'].includes(row.sticker)?'note':row.action.id==='rhythm:water'?'compact':'photo');
  return choices.length?{...row,presentation,choices:choices.map((choice,index)=>({...choice,recommended:index===0}))}:{...row,presentation};
 };
 const deck=features.filter(row=>{
  if(eaten&&row.key.startsWith('rhythm-meal:'))return false;
  if(row.action.id==='rhythm:shopping')return useHistory&&!preview&&!conflicts.shopping&&values.shopping.items.some(item=>!item.deletedAt&&!item.bought);
  if(row.action.id==='relief:story:food')return useHistory&&!preview&&!conflicts.pantry&&pantry.items.some(item=>!item.used);
  return true;
 }).map(decorate);
 // An observed meal moves meal ideas down; opening a recipe or choosing a future meal does not.
 const deprioritize=(row:TodayFeature)=>(eaten&&foodIdea(row)?2:0)+(dayoff&&['rhythm:pack','rhythm-guide:commute'].includes(row.action.id)?1:0);
 return deck.map((row,index)=>({row,index})).sort((a,b)=>deprioritize(a.row)-deprioritize(b.row)||a.index-b.index).map(({row})=>row);
}

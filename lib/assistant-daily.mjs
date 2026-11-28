import {assistantApp} from './assistant-catalog.mjs';
import {dayRhythm,emptyDayRhythm,rhythmContext,rhythmCountdown} from './day-rhythm.mjs';

const slotOf=phase=>['early','morning'].includes(phase)?'sang':phase==='noon'?'trua':['homeward','evening'].includes(phase)?'toi':null;
const route=(id,label,variant)=>({...assistantApp(id).action,...(label?{label}:{}),...(variant?{variant}:{})});
const short=(value,max=140)=>String(value??'').replace(/\s+/g,' ').trim().slice(0,max);

/** Uses the same clock/routine as Hôm nay, with each source already permission-checked.
 * Only a small display model is returned. No raw survey, routine or diary is copied.
 * @returns {import('./assistant-types').AssistantDaily} */
export function buildAssistantDay(at,values,sources,remembered=true){
 const ready=id=>sources.some(source=>source.id===id&&source.state==='ready');
 const stored=dayRhythm(values.diary?.rhythm),empty=emptyDayRhythm();
 const schedule=ready('today'),history=remembered&&ready('journal');
 const rhythm={...empty,settings:schedule?stored.settings:empty.settings,answers:history?stored.answers.filter(row=>row.at<=at):[]};
 const now=rhythmContext(at,rhythm),slot=slotOf(now.phase);
 const sourceIds=now.personal?[...(schedule?['today']:[]),...(history&&now.intent?['journal']:[])]:[];
 const eveningPreference=history&&now.phase==='evening'?rhythm.answers.find(row=>row.day===now.day&&row.question==='evening')?.answer:undefined;
 const question=slot==='sang'?'breakfast':slot==='trua'?'lunch':slot==='toi'?'dinner':null;
 const mealEaten=!!question&&history&&rhythm.answers.some(row=>row.day===now.day&&row.question===question&&row.answer==='eaten');
 const countdown=rhythmCountdown(at,{...rhythm,answers:[]},ready('calendar')?values.diary.reminders:[]);
 return {phase:now.phase,label:now.label,quiet:now.quiet,slot,personal:now.personal,basis:now.personal?(now.intent&&history?'Theo lựa chọn bạn đã xác nhận hôm nay':'Theo lịch sinh hoạt bạn đã lưu'):'Theo giờ hiện tại ở Việt Nam',sourceIds,mealEaten,
  ...(eveningPreference&&['music','connect','quiet'].includes(eveningPreference)?{eveningPreference}:{}),
  ...(countdown?{countdown:{title:short(countdown.title,80),time:countdown.time,minutes:Math.ceil(countdown.remaining/60),...(countdown.departure?{departure:countdown.departure,prepareMinutes:Math.ceil(countdown.prepareRemaining/60)}:{}),sourceIds:countdown.key.startsWith('reminder:')?['calendar']:['today'],action:countdown.key.startsWith('reminder:')?{label:'Xem mốc hẹn',appId:'calendar',recordKind:'reminder',recordId:countdown.action.recordId}:route('pack','Rà đồ trước khi đi')}}:{})};
}

/** Small, read-only choices. Opening one never adds a meal/task or starts audio.
 * @param {import('./assistant-types').AssistantContext} context
 * @returns {import('./assistant-types').AssistantChoice[]} */
export function assistantDailyChoices(context,leaving=false){
 if(!context.ready)return [];
 const facts=context.facts,day=context.daily,choices=[];
 const get=id=>facts.find(fact=>fact.id===id);
 const add=(title,note,action,sourceIds=[])=>choices.push({title:short(title,80),note:short(note,240),action,sourceIds});
 const known=fact=>{if(fact?.action)add(fact.meal?.title||fact.text,fact.meal?'Bữa dự kiến bạn đã lưu cho hôm nay. Có thể xem lại hoặc đổi.':'Từ bản ghi trong app · mở để đối chiếu.',fact.action,[fact.sourceId]);};
 const pack=()=>{const next=get('pack-next');if(next?.action)add('Đồ đang soạn còn '+context.counts.packPending+' món',next.text,next.action,['pack']);else add('Ra cửa, rà đồ mang theo','Mở danh sách của mình; tự chọn những món hôm nay cần.',route('pack','Mở Soạn đồ'));};
 const rest=()=>add('Một khoảng yên ngay lúc này','Chọn âm thanh hoặc cách thư giãn mình thấy dễ chịu.',route('mood','Chọn khoảng thư giãn'));
 const music=()=>add('Một bài nhạc theo ý mình','Mở thư viện nhạc; bạn chọn bài và nhấn phát khi muốn.',route('music','Chọn nhạc'));
 const connect=()=>add('Hỏi thăm một người mình quý','Có mẫu lời nhắn để sửa theo giọng của mình và tự gửi.',route('message','Sửa lời hỏi thăm','support'));
 const count=day?.countdown;
 if(leaving){
  if(count)add(count.title,'Mốc '+count.time+' bạn đã chọn · còn khoảng '+count.minutes+' phút tại lúc trả lời.'+(count.departure?' Dự kiến đi lúc '+count.departure+'.':''),count.action,count.sourceIds);
  else known(facts.find(fact=>fact.sourceId==='calendar'&&fact.action));
  if(get('pack-next'))pack();
  known(facts.find(fact=>fact.sourceId==='documents'&&fact.action));
  if(!choices.length)pack();
  if(choices.length<2)add('Mốc hẹn và đường đi của mình','Rà ngày, giờ đã đặt trong Lịch; chưa có dữ liệu giao thông trực tiếp.',route('calendar','Xem Lịch'));
  return choices.slice(0,3);
 }
 const phase=day?.phase||'evening',eaten=day?.mealEaten||facts.some(fact=>fact.meal?.slot===day?.slot&&fact.meal.status==='eaten');
 const planned=facts.find(fact=>fact.meal?.slot===day?.slot&&fact.meal.status==='planned');
 if(['early','morning'].includes(phase)){
  if(!eaten){if(planned)known(planned);else add('Chốt món sáng mua ngoài','Bánh mì, xôi hoặc món quen ở chỗ thuận đường. Xem lại thành phần nếu có món cần tránh.',route('meal','Chọn bữa sáng','plan'));}
  pack();
  add('Chọn một bộ dễ mặc','Theo chỗ đến và đồ mình đang có; không cần nghĩ lại từ đầu.',route('clothing','Mở Mặc gì'));
 }else if(phase==='noon'||phase==='nightshift'){
  if(!eaten){if(planned)known(planned);else add(phase==='nightshift'?'Một bữa gọn giữa ca':'Chốt bữa trưa cho tiện','Mua một phần quen hoặc mở bữa đã chọn. Theo khoảng nghỉ thực tế của mình.',route('meal','Xem Thực đơn','plan'));}
  rest();music();
 }else if(phase==='homeward'){
  const shopping=get('shopping');if(shopping)add('Tiện đường, xem đồ cần mua',shopping.text,route('shopping','Xem danh sách mua'),['shopping']);
  if(!eaten){if(planned)known(planned);else add('Tối bận, mua một bữa cũng tiện','Chọn quán quen trên đường về; xem phần ăn và tổng tiền trước khi chốt.',route('meal','Chọn bữa tối','plan'));}
  rest();if(choices.length<3)music();
 }else if(phase==='evening'){
  const preferred=day?.eveningPreference;
  if(preferred==='connect'){connect();music();rest();}
  else if(preferred==='quiet'){rest();music();connect();}
  else {music();rest();connect();}
  if(preferred)choices[0].sourceIds=['journal'];
 }else if(phase==='afternoon'){
  rest();add('Nếu đang đói, xem đồ sẵn có','Một món nhỏ ở chỗ tiện; không cần thêm một chuyến mua.',route('meal','Xem đồ đang có','pantry'));connect();
 }else {rest();music();connect();}
 return choices.slice(0,3);
}

const TZ='Asia/Ho_Chi_Minh';
export function widgetDay(at=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(at);}
export function widgetWeek(day){
 const base=new Date(day+'T12:00:00Z'),offset=(base.getUTCDay()+6)%7;
 return Array.from({length:7},(_,i)=>{const d=new Date(base);d.setUTCDate(base.getUTCDate()-offset+i);return {day:d.toISOString().slice(0,10),number:d.getUTCDate(),label:['T2','T3','T4','T5','T6','T7','CN'][i]};});
}
export function widgetForecastDays(day){
 return widgetWeek(day).map(({day,label})=>({day,label}));
}
const WEATHER_CODES=[0,1,2,3,45,48,51,53,55,56,57,61,63,65,66,67,71,73,75,77,80,81,82,85,86,95,96,99];
const weatherValue=(n,a,b)=>typeof n==='number'&&Number.isFinite(n)&&n>=a&&n<=b;
const dailyIndex=(daily,day)=>daily.time.findIndex(time=>weatherValue(time,946684800,4102444800)&&widgetDay(new Date(time*1000))===day);
export function parseWidgetForecast(daily,day){
 if(!Array.isArray(daily?.time))return [];
 return widgetForecastDays(day).flatMap(({day,label})=>{
  const index=dailyIndex(daily,day);
  const code=daily.weather_code?.[index],max=daily.temperature_2m_max?.[index],min=daily.temperature_2m_min?.[index];
  if(index<0||!WEATHER_CODES.includes(code)||!weatherValue(max,-90,65)||!weatherValue(min,-90,65)||max<min)return [];
  return [{day,label,code,max,min}];
 });
}
/** Bảy ngày kể từ hôm nay. Dải tuần của Trang chủ dừng ở Chủ nhật nên tối Chủ nhật không biết trời ngày mai; danh sách này thì biết. */
export function widgetAheadDays(day){return Array.from({length:7},(_,index)=>{const at=new Date(day+'T12:00:00Z');at.setUTCDate(at.getUTCDate()+index);return at.toISOString().slice(0,10);});}
/** Dự báo từng ngày sắp tới, kèm khả năng mưa (phần trăm) khi nguồn có. */
export function parseWidgetAhead(daily,day){
 if(!Array.isArray(daily?.time))return [];
 return widgetAheadDays(day).flatMap(day=>{
  const index=dailyIndex(daily,day),code=daily.weather_code?.[index],max=daily.temperature_2m_max?.[index],min=daily.temperature_2m_min?.[index],rain=daily.precipitation_probability_max?.[index];
  if(index<0||!WEATHER_CODES.includes(code)||!weatherValue(max,-90,65)||!weatherValue(min,-90,65)||max<min)return [];
  return [{day,code,max,min,...(weatherValue(rain,0,100)?{rain}:{})}];
 });
}
export function healthWidgetSummary(pantry,diary,day){
 const days=Array.from({length:7},(_,i)=>{const d=new Date(day+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-6+i);const key=d.toISOString().slice(0,10);return {day:key,water:(pantry.os?.water||[]).filter(w=>w.day===key).reduce((a,w)=>a+w.ml,0),meals:pantry.meals.filter(m=>m.day===key&&m.status==='eaten').length,journal:diary.entries.filter(e=>e.day===key).length};});
  return {today:days[6],days,recordedDays:days.filter(d=>d.water||d.meals||d.journal).length,totalWater:days.reduce((a,d)=>a+d.water,0),totalMeals:days.reduce((a,d)=>a+d.meals,0),journalDays:days.filter(d=>d.journal).length};
}
export function nextWidgetRecipe(rows,currentId,random=Math.random){
 const candidates=rows.length>1?rows.filter(r=>r.id!==currentId):rows;
 if(!candidates.length)return null;
 return candidates[Math.min(candidates.length-1,Math.max(0,Math.floor(random()*candidates.length)))];
}
// Editorial time slots in Vietnam; these are suggestions, not nutrition rules.
const MEAL_PERIODS=[
 {id:'breakfast',label:'Sáng',title:'Ăn gì sáng nay?'},
 {id:'lunch',label:'Trưa',title:'Ăn gì trưa nay?'},
 {id:'afternoon',label:'Chiều',title:'Ăn gì chiều nay?'},
 {id:'dinner',label:'Tối',title:'Ăn gì tối nay?'}
];
export function widgetMealPeriod(at=new Date()){
 const hour=Number(new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',hourCycle:'h23'}).format(at));
 return MEAL_PERIODS[hour>=5&&hour<11?0:hour>=11&&hour<14?1:hour>=14&&hour<17?2:3];
}
export function widgetMealRecipes(rows,period){return rows.filter(r=>r.mealTimes?.includes(period));}
export function prioritizeWidgetFuel(prices){
 const rank=id=>id==='e10'?0:id==='e5'?1:2;
 return [...prices].sort((a,b)=>rank(a.id)-rank(b.id));
}
export const weatherName=code=>code===0?'Trời quang':code<=3?'Có mây':code<=48?'Sương mù':code<=67?'Có mưa':code<=77?'Có tuyết':code<=86?'Mưa rào':'Dông';
export function parseWidgetWeather(raw,checkedAt=Date.now()){
 const c=raw?.current,d=raw?.daily,finite=weatherValue,codes=WEATHER_CODES;
 const forecastDay=widgetDay(new Date(checkedAt));
 const index=Array.isArray(d?.time)?d.time.findIndex(time=>finite(time,946684800,4102444800)&&widgetDay(new Date(time*1000))===forecastDay):-1;
 if(!c||index<0||!finite(c.temperature_2m,-90,65)||!codes.includes(c.weather_code)||!finite(c.time,946684800,4102444800)||c.time*1000>checkedAt+900000||checkedAt-c.time*1000>4*3600000||![0,1].includes(c.is_day)||!finite(d.temperature_2m_max?.[index],-90,65)||!finite(d.temperature_2m_min?.[index],-90,65)||d.temperature_2m_max[index]<d.temperature_2m_min[index]||!finite(c.relative_humidity_2m,0,100))return null;
 return {temperature:c.temperature_2m,code:c.weather_code,isDay:!!c.is_day,humidity:c.relative_humidity_2m,max:d.temperature_2m_max[index],min:d.temperature_2m_min[index],observedAt:c.time*1000,checkedAt,forecastDay,forecast:parseWidgetForecast(d,forecastDay),ahead:parseWidgetAhead(d,forecastDay),source:'Open-Meteo',sourceUrl:'https://open-meteo.com/'};
}
export function plainWidgetText(html){return String(html).normalize('NFC').replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,' ').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi,' ').replace(/<[^>]+>/g,' ').replace(/&nbsp;|&#160;|&#xA0;/gi,' ').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/\s+/g,' ').trim();}
const releaseDay=text=>{const m=text.match(/(?:^|\D)(\d{1,2})[/-](\d{1,2})[/-](20\d{2})(?!\d)/);return m?m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0'):'';};
// Bộ Công Thương đăng thông báo giá xăng ở nhiều chuyên mục, có kỳ chỉ nằm ở một chỗ. Gom liên kết từ các trang danh sách rồi xếp mới trước.
// Mỗi thẻ tin in ngày đăng ngay sau tiêu đề; thiếu ngày đăng thì lấy ngày trong tiêu đề, không có cả hai thì xếp cuối.
/** @param {string[]} pages @returns {{url:string,day:string}[]} */
export function widgetFuelReleases(pages){
 const found=new Map();
 for(const page of pages){
  const html=String(page);
  for(const m of html.matchAll(/<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi)){
   const title=plainWidgetText(m[2]).toLowerCase();
   if(!/điều hành giá (?:bán )?xăng dầu/.test(title))continue;
   let url;try{url=new URL(m[1],'https://moit.gov.vn');}catch{continue;}
   if(url.hostname!=='moit.gov.vn'||url.protocol!=='https:'||!url.pathname.startsWith('/tin-tuc/')||url.search)continue;
   const end=m.index+m[0].length,after=html.slice(end,end+800),day=releaseDay(plainWidgetText(after.split(/<a\b/i)[0]))||releaseDay(title);
   if(!found.has(url.href)||day>found.get(url.href))found.set(url.href,day);
  }
 }
 return [...found].map(([url,day])=>({url,day})).sort((a,b)=>b.day.localeCompare(a.day));
}
// Giá bán lẻ được điều hành 7 ngày một lần, từ 15 giờ thứ Năm. Quá hạn đó vài giờ mà vẫn đọc ra kỳ cũ thì không coi là giá mới nhất.
export const widgetFuelOverdue=(effectiveAt,now=Date.now())=>now-Date.parse(effectiveAt)>=(7*24+3)*3600000;
/** @param {string} html @param {string} url @param {number} [checkedAt] */
export function parseWidgetFuel(html,url,checkedAt=Date.now()){
 // Cuối thông báo là bảng giá thế giới dài mấy trăm dòng, giá trong nước nằm trước bảng đó.
 const source=String(html),table=source.search(/<table\b/i);
 return (table>0?readWidgetFuel(source.slice(0,table),url,checkedAt):null)||readWidgetFuel(source,url,checkedAt);
}
function readWidgetFuel(html,url,checkedAt){
 const text=plainWidgetText(html),effective=[...text.matchAll(/(?:kể từ|từ) 15\s*(?:giờ|h)[\s\S]{0,35}?ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(20\d{2})/gi)].at(-1);
 if(!effective)return null;
 const day=effective[3]+'-'+effective[2].padStart(2,'0')+'-'+effective[1].padStart(2,'0'),effectiveAt=day+'T15:00:00+07:00';
 if(!Number.isFinite(Date.parse(effectiveAt))||Date.parse(effectiveAt)>checkedAt||new Date(day+'T12:00:00Z').toISOString().slice(0,10)!==day)return null;
 const patterns=[{id:'e5',name:'E5 RON 92',re:/Xăng\s*E5\s*RON\s*92[^:;]{0,16}:\s*không cao hơn\s*([\d.,]+)\s*đồng\s*\/\s*lít/i},{id:'e10',name:'E10 RON 95-III',re:/Xăng\s*E10\s*RON\s*95[^:;]{0,16}:\s*không cao hơn\s*([\d.,]+)\s*đồng\s*\/\s*lít/i},{id:'diesel',name:'Diesel 0,05S',re:/Dầu\s*đi[eê]zen[^:;]{0,16}:\s*không cao hơn\s*([\d.,]+)\s*đồng\s*\/\s*lít/i}];
 const prices=patterns.map(p=>{const m=text.match(p.re);return {id:p.id,name:p.name,price:m?Number(m[1].replace(/[.,]/g,'')):NaN};});
 if(prices.some(p=>!Number.isSafeInteger(p.price)||p.price<1000||p.price>200000))return null;
 return {effectiveAt,prices,url,checkedAt,source:'Bộ Công Thương',kind:'ceiling'};
}

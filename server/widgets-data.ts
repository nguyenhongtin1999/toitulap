import {latestWidgetFuelUrl,parseWidgetFuel,widgetDay} from '../lib/home-widgets.mjs';
import {WEATHER_CITIES,fetchWeatherSource} from '../lib/widget-weather.mjs';
import {FUEL_SNAPSHOT} from '../lib/transport-os.mjs';
export {WEATHER_CITIES};
const cache=new Map<string,{at:number;data:unknown}>();
const TTL=10*60*1000;
async function sourceText(url:string){
 const response=await fetch(url,{headers:{Accept:'text/html','User-Agent':'ToiTuLap-Widgets/1.0'},signal:AbortSignal.timeout(12000)});
 if(!response.ok||new URL(response.url).hostname!=='moit.gov.vn')throw new Error('Source unavailable');
 const body=await response.text();if(body.length>1000000)throw new Error('Source too large');return body;
}
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
export async function handleWidgetsRequest(request:Request):Promise<Response>{
 const url=new URL(request.url);if(request.method!=='GET')return json({error:'Chỉ hỗ trợ đọc dữ liệu.'},405);
 if(url.pathname==='/api/widgets/weather'){
       const id=url.searchParams.get('city')||'can-tho';if(!Object.hasOwn(WEATHER_CITIES,id))return json({error:'Hãy chọn thành phố trong danh sách.'},400);
  const city=WEATHER_CITIES[id as keyof typeof WEATHER_CITIES],key='weather:'+id,cached=cache.get(key);
  const previous=cached?.data as Awaited<ReturnType<typeof fetchWeatherSource>>|undefined;
  const today=widgetDay();
  if(cached&&Date.now()-cached.at<TTL&&previous?.forecastDay===today)return json(cached.data);
  try{
   const result=await fetchWeatherSource(id);cache.set(key,{at:Date.now(),data:result});return json(result);
  }catch(error){
   console.warn('Weather widget source unavailable:',error instanceof Error?error.message:'Unknown error');
   // Preserve a recent reading for the same day without calling it newly checked.
   if(previous?.forecastDay===today&&Date.now()-previous.observedAt<4*3600000)return json({...previous,status:'cached'});
   return json({error:'Chưa lấy được thời tiết. Hãy thử lại.',city:city.name,cityId:id,status:'unavailable'},503);
  }
 }
 if(url.pathname==='/api/widgets/fuel'){
  const cached=cache.get('fuel');if(cached&&Date.now()-cached.at<TTL)return json(cached.data);
  try{
   const listing=await sourceText('https://moit.gov.vn/tin-tuc/thong-bao'),articleUrl=latestWidgetFuelUrl(listing);if(!articleUrl)throw new Error('No release');
   const data=parseWidgetFuel(await sourceText(articleUrl),articleUrl);if(!data)throw new Error('No price');
   const result={...data,status:'live'};cache.set('fuel',{at:Date.now(),data:result});return json(result);
  }catch{
   const data=cached?.data as Record<string,unknown>|undefined;
   return json(data?{...data,status:'cached',error:'Chưa kiểm tra được kỳ mới. Đây là bản gần nhất đã đọc.'}:{effectiveAt:FUEL_SNAPSHOT.effectiveAt,prices:FUEL_SNAPSHOT.prices.map(p=>({id:p.id,name:p.name,price:p.price})),url:FUEL_SNAPSHOT.url,source:'Bộ Công Thương',kind:'ceiling',checkedAt:null,status:'reference',error:'Chưa kiểm tra được kỳ mới. Đây là bản tham khảo 01/10/2026.'});
  }
 }
 return json({error:'Không có tiện ích này.'},404);
}

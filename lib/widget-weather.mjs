import {parseWidgetAhead,parseWidgetForecast,parseWidgetWeather,widgetAheadDays,widgetDay,widgetForecastDays} from './home-widgets.mjs';

export const WEATHER_CITIES={
 'can-tho':{name:'Cần Thơ',lat:10.03,lon:105.78},'ho-chi-minh':{name:'TP.HCM',lat:10.78,lon:106.70},
 'ha-noi':{name:'Hà Nội',lat:21.03,lon:105.85},'da-nang':{name:'Đà Nẵng',lat:16.05,lon:108.20},
 'hue':{name:'Huế',lat:16.46,lon:107.59},'da-lat':{name:'Đà Lạt',lat:11.94,lon:108.44}
};

export function weatherSourceUrl(cityId){
 if(!Object.hasOwn(WEATHER_CITIES,cityId))throw new Error('Unknown weather city');
 const city=WEATHER_CITIES[cityId];
 // Include the elapsed weekdays so the strip can keep Monday–Sunday order.
 const query=new URLSearchParams({latitude:String(city.lat),longitude:String(city.lon),current:'temperature_2m,weather_code,is_day,relative_humidity_2m',daily:'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',timezone:'Asia/Ho_Chi_Minh',timeformat:'unixtime',past_days:'6',forecast_days:'7'});
 return 'https://api.open-meteo.com/v1/forecast?'+query;
}

/** @typedef {{signal?: AbortSignal, fetcher?: typeof fetch, now?: ()=>number, timeoutMs?: number, serverTimeoutMs?: number}} WeatherOptions */
/** @param {string} url @param {WeatherOptions & {credentials?: RequestCredentials}} options */
async function requestJSON(url,{signal,fetcher=fetch,timeoutMs=10000,credentials='omit'}){
 if(signal?.aborted)throw signal.reason||new DOMException('Aborted','AbortError');
 const controller=new AbortController();
 const abort=()=>controller.abort(signal?.reason);
 signal?.addEventListener('abort',abort,{once:true});
 const timeout=setTimeout(()=>controller.abort(new DOMException('Timed out','TimeoutError')),timeoutMs);
 try{
  const response=await fetcher(url,{signal:controller.signal,credentials,headers:{Accept:'application/json'},cache:'no-store'});
  if(!response.ok)throw new Error('Weather HTTP '+response.status);
  return await response.json();
 }finally{clearTimeout(timeout);signal?.removeEventListener('abort',abort);}
}

/** @param {string} cityId @param {WeatherOptions} options */
export async function fetchWeatherSource(cityId,options={}){
 const raw=await requestJSON(weatherSourceUrl(cityId),options);
 const data=parseWidgetWeather(raw,(options.now||Date.now)());
 if(!data)throw new Error('Weather date or values are invalid');
 return {...data,city:WEATHER_CITIES[cityId].name,cityId,status:'live'};
}

// The same public source can be read by the device when the server connection
// fails. No account data or cookies are sent to the weather provider.
/** @param {string} cityId @param {WeatherOptions} options */
export async function loadWidgetWeather(cityId,options={}){
 weatherSourceUrl(cityId); // Reject unsupported locations before any request.
 const now=options.now||Date.now;
 let recentReading;
 try{
  const payload=await requestJSON('/api/widgets/weather?'+new URLSearchParams({city:cityId,day:widgetDay(new Date(now()))}),{...options,credentials:'same-origin',timeoutMs:options.serverTimeoutMs??6000});
  const checkedAt=now();
  const data=payload?.cityId===cityId&&typeof payload.isDay==='boolean'&&['live','cached'].includes(payload.status)&&payload.forecastDay===widgetDay(new Date(checkedAt))&&typeof payload.checkedAt==='number'&&payload.checkedAt<=checkedAt+900000&&checkedAt-payload.checkedAt<4*3600000
   ?parseWidgetWeather({current:{time:payload.observedAt/1000,temperature_2m:payload.temperature,weather_code:payload.code,is_day:payload.isDay?1:0,relative_humidity_2m:payload.humidity},daily:{time:[Date.parse(payload.forecastDay+'T00:00:00+07:00')/1000],temperature_2m_max:[payload.max],temperature_2m_min:[payload.min]}},checkedAt):null;
  if(!data||!Array.isArray(payload.forecast))throw new Error('Invalid weather response');
  // Revalidate each day rather than trusting a server array's order or values.
  const days=widgetForecastDays(data.forecastDay);
  const rows=days.map(d=>payload.forecast.find(row=>row?.day===d.day));
  const forecast=parseWidgetForecast({time:days.map(d=>Date.parse(d.day+'T00:00:00+07:00')/1000),weather_code:rows.map(r=>r?.code),temperature_2m_max:rows.map(r=>r?.max),temperature_2m_min:rows.map(r=>r?.min)},data.forecastDay);
  // Máy chủ bản cũ chưa gửi danh sách ngày tới thì dùng tạm những ngày còn lại của tuần.
  const next=widgetAheadDays(data.forecastDay).map(day=>({day,row:(Array.isArray(payload.ahead)?payload.ahead:payload.forecast).find(row=>row?.day===day)}));
  const ahead=parseWidgetAhead({time:next.map(d=>Date.parse(d.day+'T00:00:00+07:00')/1000),weather_code:next.map(d=>d.row?.code),temperature_2m_max:next.map(d=>d.row?.max),temperature_2m_min:next.map(d=>d.row?.min),precipitation_probability_max:next.map(d=>d.row?.rain)},data.forecastDay);
  const reading={...data,forecast,ahead,checkedAt:payload.checkedAt,city:WEATHER_CITIES[cityId].name,cityId,status:payload.status};
  if(payload.status==='live')return reading;
  recentReading=reading;
 }catch(error){if(options.signal?.aborted)throw error;}
 try{return await fetchWeatherSource(cityId,options);}catch(error){
  if(options.signal?.aborted||!recentReading)throw error;
  return recentReading;
 }
}

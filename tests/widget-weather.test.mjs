import assert from 'node:assert/strict';
import test from 'node:test';
import {parseWidgetForecast,parseWidgetWeather,widgetDay,widgetForecastDays} from '../lib/home-widgets.mjs';
import {fetchWeatherSource,loadWidgetWeather,weatherSourceUrl} from '../lib/widget-weather.mjs';

const at=Date.parse('2026-10-03T07:30:00Z');
const midnight=Date.parse('2026-10-03T00:00:00+07:00')/1000;
const raw={current:{time:at/1000,temperature_2m:30.7,weather_code:51,is_day:1,relative_humidity_2m:73},daily:{time:Array.from({length:13},(_,i)=>midnight+(i-6)*86400),weather_code:[3,0,61,3,80,2,51,95,3,0,61,80,2],temperature_2m_max:[28,29,30,31,32,30,30.8,32,29,33,30,31,32],temperature_2m_min:[24,25,24,25,24,25,25.4,25,24,25,24,25,26]}};
const reading={...parseWidgetWeather(raw,at),cityId:'can-tho',city:'Cần Thơ',status:'live'};
const now=()=>at;

test('forecast stays Monday to Sunday and rolls into the next week at Vietnam midnight, including new year',()=>{
 const days=widgetForecastDays('2026-12-31');
 assert.deepEqual(days.map(d=>d.day),['2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02','2027-01-03']);
 assert.deepEqual(days.map(d=>d.label),['T2','T3','T4','T5','T6','T7','CN']);
 const sunday=widgetDay(new Date('2026-10-04T16:59:59Z')),monday=widgetDay(new Date('2026-10-04T17:00:00Z'));
 assert.equal(widgetForecastDays(sunday)[0].day,'2026-09-28');assert.equal(widgetForecastDays(sunday)[6].day,'2026-10-04');
 assert.equal(widgetForecastDays(monday)[0].day,'2026-10-05');assert.equal(widgetForecastDays(monday)[6].day,'2026-10-11');
 const forecast=parseWidgetForecast(raw.daily,'2026-10-03');
 assert.equal(forecast.length,7);assert.deepEqual(forecast[0],{day:'2026-09-28',label:'T2',code:0,max:29,min:25});assert.deepEqual(forecast[6],{day:'2026-10-04',label:'CN',code:95,max:32,min:25});
});

test('invalid daily values leave gaps rather than borrowing another day condition or temperature',()=>{
 const daily={...raw.daily,weather_code:raw.daily.weather_code.map((v,i)=>i===2?4:v),temperature_2m_max:raw.daily.temperature_2m_max.map((v,i)=>i===3?null:v),temperature_2m_min:raw.daily.temperature_2m_min.map((v,i)=>i===4?40:v)};
 const forecast=parseWidgetForecast(daily,'2026-10-03');
 assert.deepEqual(forecast.map(d=>d.day),['2026-09-28','2026-10-02','2026-10-03','2026-10-04']);
 assert.deepEqual(parseWidgetForecast({...raw.daily,weather_code:undefined},'2026-10-03'),[]);
});

test('daily high and low select today in Vietnam rather than the first forecast day',()=>{
 const data=parseWidgetWeather({...raw,daily:{time:[midnight-86400,midnight,midnight+86400],temperature_2m_max:[20,30.8,35],temperature_2m_min:[10,25.4,28]}},at);
 assert.equal(data.forecastDay,'2026-10-03');assert.equal(data.max,30.8);assert.equal(data.min,25.4);
 assert.equal(parseWidgetWeather({...raw,daily:{...raw.daily,time:[midnight-86400]}},at),null);
 assert.equal(parseWidgetWeather({...raw,current:{...raw.current,time:(at-5*3600000)/1000}},at),null);
 const boundary=Date.parse('2026-10-03T17:00:00Z');
 const next=parseWidgetWeather({...raw,current:{...raw.current,time:boundary/1000},daily:{...raw.daily,time:[midnight+86400]}},boundary);
 assert.equal(next.forecastDay,'2026-10-04');
});

test('valid server reading keeps its checked time and does not call the provider again',async()=>{
 const calls=[];
 const data=await loadWidgetWeather('can-tho',{now,fetcher:async(url,init)=>{calls.push({url:String(url),init});return Response.json({...reading,checkedAt:at-60000});}});
 assert.equal(calls.length,1);assert.match(calls[0].url,/day=2026-10-03/);assert.equal(calls[0].init.credentials,'same-origin');
 assert.equal(data.checkedAt,at-60000);assert.equal(data.temperature,30.7);
 assert.deepEqual(data.forecast,reading.forecast);
});

test('server forecasts are revalidated by day despite reordering and invalid entries',async()=>{
 const forecast=reading.forecast.map((d,i)=>i===1?{...d,code:4}:d).reverse();
 forecast.push({day:'2026-10-10',code:0,max:90,min:20});
 const data=await loadWidgetWeather('can-tho',{now,fetcher:async()=>Response.json({...reading,forecast})});
 assert.deepEqual(data.forecast.map(d=>d.day),['2026-09-28','2026-09-30','2026-10-01','2026-10-02','2026-10-03','2026-10-04']);
 assert.equal(data.forecast[1].code,3);assert.equal(data.forecast[1].max,31);
});

test('server outage falls back to validated live Open-Meteo data without account cookies',async()=>{
 const calls=[];
 const data=await loadWidgetWeather('can-tho',{now,fetcher:async(url,init)=>{calls.push({url:String(url),init});return String(url).startsWith('/')?new Response('',{status:503}):Response.json(raw);}});
 assert.equal(calls.length,2);assert.equal(new URL(calls[1].url).hostname,'api.open-meteo.com');
 assert.equal(calls[1].init.credentials,'omit');assert.equal(calls[1].init.headers.Accept,'application/json');
 assert.equal(data.forecastDay,'2026-10-03');assert.equal(data.city,'Cần Thơ');assert.equal(data.status,'live');
});

test('a hanging server request times out and the direct source still completes',async()=>{
 let aborted=false;
 const data=await loadWidgetWeather('can-tho',{now,serverTimeoutMs:5,fetcher:async(url,init)=>{
  if(!String(url).startsWith('/'))return Response.json(raw);
  return new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>{aborted=true;reject(init.signal.reason);},{once:true}));
 }});
 assert.equal(aborted,true);assert.equal(data.temperature,30.7);
});

test('old-day and wrong-city payloads cannot replace the selected city current weather',async()=>{
 for(const invalid of [{...reading,forecastDay:'2026-10-02'},{...reading,cityId:'ha-noi'},{...reading,temperature:'30'}]){
  let calls=0;
  const data=await loadWidgetWeather('can-tho',{now,fetcher:async url=>{calls++;return Response.json(String(url).startsWith('/')?invalid:raw);}});
  assert.equal(calls,2);assert.equal(data.cityId,'can-tho');assert.equal(data.temperature,30.7);
 }
});

test('provider missing data and both failed connections stay errors, without made-up temperatures',async()=>{
 await assert.rejects(fetchWeatherSource('can-tho',{now,fetcher:async()=>Response.json({...raw,daily:{...raw.daily,time:[midnight-86400]}})}),/invalid/);
 await assert.rejects(loadWidgetWeather('can-tho',{now,fetcher:async()=>new Response('',{status:503})}),/HTTP 503/);
});

test('cached server reading tries the direct source and stays marked old if that also fails',async()=>{
 let calls=0;
 const data=await loadWidgetWeather('can-tho',{now,fetcher:async url=>{calls++;return String(url).startsWith('/')?Response.json({...reading,status:'cached',checkedAt:at-60000}):new Response('',{status:503});}});
 assert.equal(calls,2);assert.equal(data.status,'cached');assert.equal(data.checkedAt,at-60000);
});

test('cancelled page request stops before starting the fallback',async()=>{
 const controller=new AbortController();let calls=0;
 const pending=loadWidgetWeather('can-tho',{now,signal:controller.signal,fetcher:async(url,init)=>{
  calls++;return new Promise((resolve,reject)=>init.signal.addEventListener('abort',()=>reject(init.signal.reason),{once:true}));
 }});
 controller.abort();await assert.rejects(pending,{name:'AbortError'});assert.equal(calls,1);
});

test('source uses six fixed city coordinates and explicit Vietnam time, rejects unsupported IDs',async()=>{
 const url=new URL(weatherSourceUrl('can-tho'));
 assert.equal(url.searchParams.get('latitude'),'10.03');assert.equal(url.searchParams.get('timezone'),'Asia/Ho_Chi_Minh');assert.equal(url.searchParams.get('timeformat'),'unixtime');
 assert.equal(url.searchParams.get('forecast_days'),'7');assert.equal(url.searchParams.get('daily'),'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max');
 assert.equal(url.searchParams.get('past_days'),'6');
 let calls=0;
 for(const id of ['__proto__','constructor','unknown'])await assert.rejects(loadWidgetWeather(id,{fetcher:async()=>{calls++;return Response.json(raw);}}),/Unknown/);
 assert.equal(calls,0);
});

'use client';
import {useEffect,useState} from 'react';
import {MapPin,CloudRain,Sun,RefreshCw} from 'lucide-react';
import {WEATHER_CITIES,loadWidgetWeather,weatherSourceUrl} from '../lib/widget-weather.mjs';
import {weatherName,widgetDay} from '../lib/home-widgets.mjs';
import {clothingWeatherContext} from '../lib/clothing-personal.mjs';
import type {ClothingWeather} from '../lib/clothing-types';
type Reading=Awaited<ReturnType<typeof loadWidgetWeather>>;
export function ClothingWeatherBar({cityId,onCity,onApply}:{cityId:string;onCity:(cityId:string)=>void;onApply:(weather:ClothingWeather)=>void}){
 const [reading,setReading]=useState<Reading|null>(null),[loading,setLoading]=useState(false),[error,setError]=useState(''),[refresh,setRefresh]=useState(0);
 const day=widgetDay(new Date());
 useEffect(()=>{
  setReading(null);setError('');if(!cityId){setLoading(false);return;}
  const controller=new AbortController();setLoading(true);
  loadWidgetWeather(cityId,{signal:controller.signal}).then(value=>{if(!controller.signal.aborted)setReading(value);}).catch(()=>{if(!controller.signal.aborted)setError('Chưa lấy được thời tiết. Bạn vẫn chọn điều kiện ở mục Đi đâu.');}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});
  return()=>controller.abort();
 },[cityId,refresh,day]);
 const current=reading?.cityId===cityId?reading:null,condition=clothingWeatherContext(current,cityId),Icon=condition==='Có thể mưa'?CloudRain:Sun;
 return <section className="clothing-live-weather" aria-label="Thời tiết tại nơi bạn đến"><div className="clothing-city-row"><MapPin size={17}/><select aria-label="Thành phố bạn đến" value={cityId} onChange={e=>onCity(e.target.value)}><option value="">Thời tiết nơi bạn đến</option>{Object.entries(WEATHER_CITIES).map(([id,city])=><option key={id} value={id}>{city.name}</option>)}</select>{cityId&&<button aria-label="Cập nhật thời tiết" disabled={loading} onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={17} className={loading?'is-spinning':''}/></button>}</div>
  {loading&&<p role="status">Đang lấy thời tiết…</p>}{error&&<p role="status">{error}</p>}
  {current&&<div className="clothing-weather-reading"><Icon size={25}/><span><strong>{Math.round(current.temperature)}°C</strong><small>{weatherName(current.code)} · {condition===null?'Bản cũ':new Intl.DateTimeFormat('vi-VN',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Ho_Chi_Minh'}).format(current.observedAt)}</small></span><button disabled={condition===null} onClick={()=>{const latest=clothingWeatherContext(current,cityId);if(latest!==null)onApply(latest as ClothingWeather);else{setError('Thông tin đã cũ. Đang lấy bản mới trước khi áp dụng.');setRefresh(n=>n+1);}}}>Dùng gợi ý</button><a href={weatherSourceUrl(cityId)} target="_blank" rel="noopener noreferrer">Open-Meteo</a></div>}
 </section>;
}

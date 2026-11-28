import {clothingReady,effectiveClothing,foldClothing} from './clothing-os.mjs';
import {widgetDay} from './home-widgets.mjs';

export function personalOutfits(pieces,wardrobe,{weather='Chưa chọn',shape='all',occasion='Đi chơi'}={}){
 const ready=pieces.filter(p=>wardrobe[p.id]==='ready'&&p.kind!=='none');
 const weight=p=>(occasion==='Đi làm'&&/so mi|blouse|loafer|qu[aâ]n t[aâ]y/.test(foldClothing(p.name))?3:0);
 const tops=ready.filter(p=>p.slot==='top'&&(shape!=='separates'||p.kind!=='dress')).sort((a,b)=>weight(b)-weight(a));
 const skirt=p=>p.kind==='skirt'||p.id.startsWith('skirt')||/chan vay/.test(foldClothing(p.name));
 const bottoms=ready.filter(p=>p.slot==='bottom'&&(shape==='all'||(shape==='dress'?skirt(p):!skirt(p)))),shoes=ready.filter(p=>p.slot==='shoes');
 const bag=ready.find(p=>p.slot==='bag')?.id||'bag-none',layer=['Phòng máy lạnh','Se lạnh'].includes(weather)?ready.find(p=>p.slot==='layer')?.id||'layer-none':'layer-none';
 const results=[];
 for(const top of tops){
  for(const bottom of top.kind==='dress'?[{id:'bottom-none'}]:bottoms)for(const shoe of shoes){
   const selection={top:top.id,bottom:bottom.id,shoes:shoe.id,bag,layer};
   if(clothingReady(selection,pieces))results.push({selection,title:top.name+' + '+shoe.name,reason:weather==='Phòng máy lạnh'&&layer!=='layer-none'?'Có lớp ngoài để thêm hoặc bỏ.':'Các món bạn đã đánh dấu sẵn sàng.',count:effectiveClothing(selection,pieces).length});
   if(results.length>=3)return results;
  }
 }
 return results;
}

/** A weather reading can be offered as context only when it is current and live. */
export function clothingWeatherContext(reading,cityId,now=Date.now()){
 if(!reading||reading.cityId!==cityId||reading.status!=='live'||reading.forecastDay!==widgetDay(new Date(now))||!Number.isFinite(reading.temperature)||!Number.isFinite(reading.observedAt)||now-reading.observedAt>4*3600000||reading.observedAt>now+900000)return null;
 if([51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(reading.code))return 'Có thể mưa';
 return reading.temperature>=29?'Nóng':reading.temperature<=22?'Se lạnh':'Chưa chọn';
}

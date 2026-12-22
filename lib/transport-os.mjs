// Pure, bounded calculations. Blank is unknown, never a zero-price quote.
export const FUEL_SNAPSHOT = Object.freeze({
  effectiveAt: '2026-12-17T15:00:00+07:00', checkedAt: '23/12/2026',
  period: '17/12/2026', periodTime: '15:00',
  label: 'Bộ Công Thương · kỳ 17/12/2026',
  url: 'https://moit.gov.vn/tin-tuc/cong-thuong-cong-luan/mot-so-thong-tin-ve-viec-dieu-hanh-gia-xang-dau.html',
  latestUrl: 'https://www.petrolimex.com.vn/ndi/thong-cao-bao-chi.html',
  prices: [
    {id:'e5',name:'E5 RON92',price:17342,change:-586},
    {id:'e10',name:'E10 RON95-III',price:18044,change:-689},
    {id:'diesel',name:'Điêzen 0,05S',price:22188,change:-1617},
  ],
});
const vnParts=ms=>{const d=new Date(ms+7*3600000),p=n=>String(n).padStart(2,'0');return {date:`${p(d.getUTCDate())}/${p(d.getUTCMonth()+1)}/${d.getUTCFullYear()}`,time:`${p(d.getUTCHours())}:${p(d.getUTCMinutes())}`};};
// Accept the Worker's latest Bộ Công Thương reading only when it is complete and not older than the bundled copy.
/** @param {any} data @param {any} [base] @returns {null|{effectiveAt:string,checkedAt:string,period:string,periodTime:string,label:string,url:string,latestUrl:string,live:boolean,prices:{id:string,name:string,price:number,change:number|null}[]}} */
export function liveFuelView(data, base=FUEL_SNAPSHOT) {
  if(!data||typeof data!=='object'||!['live','cached'].includes(data.status))return null;
  const effective=new Date(data.effectiveAt).getTime();
  if(!Number.isFinite(effective)||effective<new Date(base.effectiveAt).getTime())return null;
  const list=Array.isArray(data.prices)?data.prices:[];
  const prices=base.prices.map(p=>{const hit=list.find(x=>x&&x.id===p.id),price=hit&&Number(hit.price);return Number.isInteger(price)&&price>1000&&price<200000?{...p,price,change:data.effectiveAt===base.effectiveAt?p.change:null}:null;});
  if(prices.some(p=>!p))return null;
  let url=base.url;try{const u=new URL(String(data.url));if(u.protocol==='https:'&&u.hostname==='moit.gov.vn')url=u.href;}catch{}
  const period=vnParts(effective),checked=Number.isFinite(Number(data.checkedAt))&&Number(data.checkedAt)>0?vnParts(Number(data.checkedAt)).date:base.checkedAt;
  return {...base,effectiveAt:new Date(effective).toISOString(),period:period.date,periodTime:period.time,checkedAt:checked,label:`Bộ Công Thương · kỳ ${period.date}`,url,prices,live:data.status==='live'};
}
/** @param {string|number|Date} now @param {string} [effectiveAt] */
export function snapshotAge(now, effectiveAt=FUEL_SNAPSHOT.effectiveAt) {
  const time = new Date(now).getTime(), effective = new Date(effectiveAt).getTime();
  return !Number.isFinite(time)||time<effective ? 'unknown' : time-effective>=7*86400000 ? 'stale' : 'dated';
}
export function numberValue(raw, max=2_000_000_000, integer=false) {
  const s=String(raw??'').trim().replace(',', '.');
  if(!s||!/^\d+(?:\.\d{1,3})?$/.test(s))return null;
  const value=Number(s);
  return Number.isFinite(value)&&value<=max&&(!integer||Number.isInteger(value))?value:null;
}
const optional=(raw,max=2_000_000_000,integer=false)=>String(raw??'').trim()===''?0:numberValue(raw,max,integer);
// VND amounts are whole digits: never silently turn a negative or pasted label into a positive quote.
export function moneyValue(raw) {
  const s=String(raw??'').trim();
  return /^\d+$/.test(s)?numberValue(s,2_000_000_000,true):null;
}
const optionalMoney=raw=>String(raw??'').trim()===''?0:moneyValue(raw);
export function tripCost(d) {
  if(!['fuel','electric','fare'].includes(d.mode))return {ready:false,error:'Chọn cách tính hợp lệ.'};
  const distance=numberValue(d.distance,100000),rate=numberValue(d.rate,100),price=moneyValue(d.price),fare=moneyValue(d.fare);
  const extras=optionalMoney(d.extras),reserve=optional(d.reserve,100),days=String(d.days??'').trim()===''?null:numberValue(d.days,31,true),budget=String(d.budget??'').trim()===''?null:moneyValue(d.budget);
  const invalid=extras===null||reserve===null||(String(d.days??'').trim()!==''&&(days===null||days<1))||(String(d.budget??'').trim()!==''&&budget===null);
  if(invalid)return {error:'Kiểm tra khoản phát sinh, dự phòng (0–100%), số ngày (1–31) và ngân sách.',ready:false};
  if(d.mode==='fare'?(fare===null):(distance===null||distance<=0||rate===null||rate<=0||price===null||price<=0))return {error:'Nhập đủ số hợp lệ. Quãng đường, mức tiêu hao và đơn giá phải lớn hơn 0; giá vé có thể bằng 0.',ready:false};
  const factor=d.roundTrip?2:1,km=(distance??0)*factor,units=d.mode==='fare'?null:km*rate/100;
  const travel=Math.round(d.mode==='fare'?fare*factor:units*price),base=travel+extras,buffer=Math.ceil(base*reserve/100),total=base+buffer;
  if(!Number.isSafeInteger(total)||total>2_000_000_000||(days&&total*days>2_000_000_000))return {error:'Tổng vượt giới hạn 2 tỷ đồng. Giảm dữ liệu và tính từng chuyến.',ready:false};
  return {ready:true,error:'',km,units,travel,extras,base,buffer,total,monthly:days?total*days:null,shortfall:budget===null?null:Math.max(0,total-budget)};
}
export function repairCost(rows,extraRaw='',reserveRaw='',taxRaw='') {
  if(!rows.length)return {ready:false,error:'Thêm ít nhất một hạng mục báo giá.'};
  let subtotal=0;
  for(const row of rows){const qty=numberValue(row.qty,100,true),unit=moneyValue(row.price);if(!String(row.name??'').trim()||qty===null||qty<1||unit===null)return {ready:false,error:'Mỗi hạng mục cần tên, số lượng 1–100 và đơn giá. Nhập 0 chỉ khi đã xác nhận miễn phí.'};subtotal+=qty*unit;}
  const extra=optionalMoney(extraRaw),percent=optional(reserveRaw,100),taxPercent=optional(taxRaw,100);
  if(extra===null||percent===null||taxPercent===null)return {ready:false,error:'Khoản phát sinh phải hợp lệ; tỷ lệ thuế và dự phòng trong khoảng 0–100%.'};
  const tax=Math.round(subtotal*taxPercent/100),base=subtotal+tax+extra,buffer=Math.ceil(base*percent/100),total=base+buffer;
  if(!Number.isSafeInteger(total)||total>2_000_000_000)return {ready:false,error:'Tổng vượt giới hạn 2 tỷ đồng. Kiểm tra báo giá.'};
  return {ready:true,error:'',subtotal,tax,extra,base,buffer,total};
}
export function maintenanceStatus(currentRaw,nextRaw,date,today) {
  const current=numberValue(currentRaw,10000000),next=numberValue(nextRaw,10000000);
  const km=current!==null&&next!==null?next-current:null;
  const validDate=/^\d{4}-\d{2}-\d{2}$/.test(date??'')&&!Number.isNaN(Date.parse(date))&&new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date;
  return {km,dueDate:validDate&&/^\d{4}-\d{2}-\d{2}$/.test(today??'')?date<=today:null,validDate};
}
export function localDateVN(now) {
  const d=new Date(now);
  if(Number.isNaN(d.getTime()))return '';
  const p=Object.fromEntries(new Intl.DateTimeFormat('en',{timeZone:'Asia/Ho_Chi_Minh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(d).map(x=>[x.type,x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
export function transportFold(s){return String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[đĐ]/g,'d').toLowerCase().trim();}
export function searchTransport(apps,guides,query,category='Tất cả') {
  const q=transportFold(query);
  return {apps:apps.filter(a=>transportFold(`${a.title} ${a.note}`).includes(q)),guides:guides.filter(g=>(category==='Tất cả'||g.category===category)&&transportFold(`${g.title} ${g.note} ${g.paragraphs.join(' ')}`).includes(q))};
}
export function transportView(raw,apps){return apps.some(a=>a.id===raw)?raw:'home';}
export function formatDong(value){return value===null||value===undefined?'Chưa tính':new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0}).format(value)+' đ';}

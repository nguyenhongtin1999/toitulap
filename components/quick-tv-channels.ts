'use client';
import {useMemo} from 'react';
import {useLatestFuel} from '../lib/fuel-feed';
import {cashForecast} from '../lib/cash-plan';
import {TET_PREP,checklistOf,tetInfo,tetPrepId} from '../lib/money-long';
import {aqiLevel,bedtime,dryingPlan,nextOccasion,uvLevel,yearLeft} from '../lib/quick-wall';
import {useLifeSpace} from './use-life-space';
import type {TvInfo} from './quick-wall';

type Weather={code:number;isDay:boolean;forecastDay:string;forecast:readonly {day:string;code:number}[]};
type Props={today:string;hour:number;minute:number;weather:Weather|null;rhythm:{wakeAt?:string;sleepAt?:string}|null;open:(id:string,view?:string)=>void;utilities:()=>void};

const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(Math.round(n));
const dayMonth=(day:string)=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}`;
const daysBetween=(from:string,to:string)=>Math.round((Date.UTC(+to.slice(0,4),+to.slice(5,7)-1,+to.slice(8,10))-Date.UTC(+from.slice(0,4),+from.slice(5,7)-1,+from.slice(8,10)))/86400000);
const span=(minutes:number)=>minutes>=60?`${Math.floor(minutes/60)} giờ${minutes%60?` ${minutes%60} phút`:''}`:`${minutes} phút`;
const hoursText=(hours:number)=>String(hours).replace('.',',');
/** Câu gợi ý viết nhìn lại năm, đổi theo ngày. Không chấm điểm, không đếm chuỗi ngày. */
const LOOK_BACK=['Điều gì làm bạn vui?','Bạn đã học được gì?','Bạn muốn cảm ơn ai?','Năm nay đã đi đâu?','Muốn giữ lại điều gì?'] as const;
/** Tên ngắn của việc chuẩn bị Tết cho vừa màn hình tivi. */
const PREP_SHORT:Record<string,string>={'ngan-sach':'Đặt ngân sách Tết','ve-que':'Mua vé về quê','qua':'Lên danh sách quà','li-xi':'Đổi tiền lì xì','hoa-don':'Trả các hoá đơn','don-nha':'Dọn nhà cuối năm','nho-trong':'Nhờ người trông nhà','do-tet':'Mua đồ Tết'};

// Số liệu mẫu của bản thử, cho các kênh chưa có nguồn chính thức nối vào app. Giá vàng và tỷ giá lấy theo tin ngày 19/12/2026;
// trận đấu theo lịch Asian Cup 2027 các báo đưa tin, giờ thi đấu chưa thống nhất nên chưa ghi giờ.
const SAMPLE={
  air:{aqi:132,pm25:48,uv:8},
  pay:{day:'2026-12-31',perDay:185000},
  match:{home:'UAE',away:'Việt Nam',day:'2027-01-10',event:'Asian Cup 2027'},
  gold:{day:'19/12',buy:'154,4',sell:'156,4',usdBuy:'26.095',usdSell:'26.405'},
};

/** Các kênh thông tin của tivi trên Xem nhanh (bản thử 10 kênh), theo thứ tự chuyển kênh. */
export function useTvChannels({today,hour,minute,weather,rhythm,open,utilities}:Props):TvInfo[] {
  const fuel=useLatestFuel(),wallet=useLifeSpace('money');
  const cash=useMemo(()=>wallet.ready?cashForecast(wallet.items,today):null,[wallet.ready,wallet.items,today]);
  const list:TvInfo[]=[];

  // 1. Không khí và tia UV (số liệu mẫu; cần nguồn VN_AQI và chỉ số UV).
  const air=aqiLevel(SAMPLE.air.aqi),day=hour>=6&&hour<18;
  list.push({id:'air',name:'Không khí và tia UV',scene:'air',tag:'Không khí',badge:'Mẫu',big:{pre:'AQI',value:String(SAMPLE.air.aqi),post:air.name,dot:air.color},
    line:air.advice,small:day?`Tia UV ${SAMPLE.air.uv}, ${uvLevel(SAMPLE.air.uv)}`:`PM2.5: ${SAMPLE.air.pm25} µg/m³`,
    label:`Không khí: chỉ số AQI ${SAMPLE.air.aqi}, mức ${air.name.toLocaleLowerCase('vi')}. ${air.advice}. Tia UV ${SAMPLE.air.uv}, ${uvLevel(SAMPLE.air.uv)}. Số liệu mẫu. Mở Tiện ích`,onOpen:utilities});

  // 2. Phơi đồ hôm nay: từ lời nhắc phơi đồ sẵn có của bản tin thời tiết.
  if(weather){
    const plan=dryingPlan(weather,hour);
    list.push({id:'laundry',name:'Phơi đồ hôm nay',scene:'laundry',tone:plan.tone==='warn'?'warn':undefined,tag:'Phơi đồ hôm nay',big:{text:plan.headline},line:plan.line,small:plan.small,
      label:`Phơi đồ hôm nay: ${plan.headline}. ${plan.line}.${plan.small?` ${plan.small}.`:''} Mở Giặt đồ`,onOpen:()=>open('laundry')});
  }

  // 3. Giá xăng: kỳ điều hành mới nhất của Bộ Công Thương, cùng nguồn với thẻ Giá xăng ở Tiện ích.
  const grade=fuel.prices.find(row=>row.id==='e10')??fuel.prices[0],live=(fuel as {live?:boolean}).live===true;
  if(grade){
    const change=grade.change===null?'':grade.change<0?`giảm ${money(-grade.change)} đ`:grade.change>0?`tăng ${money(grade.change)} đ`:'giữ giá';
    list.push({id:'fuel',name:'Giá xăng',scene:'fuel',tag:'Giá xăng',badge:live?undefined:'Tham khảo',big:{value:money(grade.price),post:'đ/lít'},line:grade.name,
      small:`Từ ${fuel.periodTime} ngày ${fuel.period.slice(0,5).replace(/^0/,'').replace('/0','/')}`,
      label:`Giá xăng ${grade.name}: ${money(grade.price)} đồng một lít${change?`, ${change.replace(' đ',' đồng')}`:''}. Áp dụng từ ${fuel.periodTime} ngày ${fuel.period}.${live?'':' Bản tham khảo.'} Mở Tiện ích`,onOpen:utilities});
  }

  // 4. Giờ nên đi ngủ: theo Giờ sinh hoạt; chưa đặt thì lùi 8 tiếng từ giờ dậy 6:30.
  const bed=bedtime(rhythm,hour,minute),night=Number(bed.sleep.slice(0,2))<12?'đêm nay':'tối nay';
  const bedNote=bed.late!==null?'Đã đến giờ nghỉ':bed.left!==null&&bed.left<=240?`Còn ${span(bed.left)}`:bed.custom?'Theo giờ sinh hoạt':'Theo giờ dậy mặc định';
  list.push({id:'sleep',name:'Giờ nên đi ngủ',scene:'sleep',tag:'Giờ nên đi ngủ',big:{value:bed.sleep,post:night},line:`Dậy ${bed.wake}, đủ ${hoursText(bed.hours)} tiếng`,small:bedNote,
    label:`Giờ nên đi ngủ: ${bed.sleep} ${night} để dậy lúc ${bed.wake}, ngủ đủ ${hoursText(bed.hours)} tiếng. ${bedNote}. Mở Sức khỏe`,onOpen:()=>open('health')});

  // 5. Năm cũ sắp qua: tháng 12, gợi ý viết vài dòng nhìn lại năm, không chấm điểm.
  const year=yearLeft(today),prompt=LOOK_BACK[Number(today.slice(8,10))%LOOK_BACK.length];
  if(year.days<=30) list.push({id:'year',name:'Năm cũ sắp qua',scene:'year',tag:`Năm ${year.year} sắp qua`,big:year.days>0?{pre:'Còn',value:String(year.days),post:'ngày'}:{text:'Hôm nay'},
    line:year.days>0?'Viết vài dòng nhìn lại':'là ngày cuối năm',small:prompt,
    label:`${year.days>0?`Năm ${year.year} còn ${year.days} ngày`:`Hôm nay là ngày cuối năm ${year.year}`}. Viết vài dòng nhìn lại năm. Gợi ý: ${prompt} Mở Nhật ký`,onOpen:()=>open('journal')});

  // 6. Ngày nhận lương: khoản thu định kỳ kế tiếp và số an toàn chi mỗi ngày của Ví; chưa có số dư và khoản thu thì dùng số liệu mẫu.
  const real=!!cash&&cash.hasBalance&&cash.daysToIncome!==null&&!!cash.nextIncome;
  const payDays=real?cash.daysToIncome!:daysBetween(today,SAMPLE.pay.day),payDay=real?cash.nextIncome!:SAMPLE.pay.day,perDay=real?cash.safePerDay:SAMPLE.pay.perDay;
  if(payDays>=0) list.push({id:'payday',name:'Ngày nhận lương',scene:'payday',tag:'Ngày lương',badge:real?undefined:'Mẫu',big:payDays>0?{pre:'Còn',value:String(payDays),post:'ngày'}:{text:'Hôm nay'},
    line:payDays>0?`đến kỳ lương ${dayMonth(payDay)}`:'là ngày nhận lương',small:`Tiêu ${money(perDay)} đ/ngày`,
    label:`${payDays>0?`Còn ${payDays} ngày đến kỳ lương ${dayMonth(payDay)}`:'Hôm nay là ngày nhận lương'}. Mỗi ngày còn tiêu được khoảng ${money(perDay)} đồng.${real?'':' Số liệu mẫu.'} Mở Ví`,onOpen:()=>open('money')});

  // 7. Việc trước Tết: danh sách Việc chuẩn bị của Trung tâm Tết trong Ví, trong 90 ngày trước Tết.
  const tet=tetInfo(today);
  if(tet&&!tet.during&&tet.days<=90){
    const done=checklistOf(wallet.items,tetPrepId(tet.lunarYear)),left=TET_PREP.filter(([key])=>!done.includes(key));
    list.push({id:'pretet',name:'Việc trước Tết',scene:'pretet',tag:'Việc trước Tết',big:left.length?{pre:'Còn',value:String(left.length),post:'việc'}:{text:'Xong cả rồi'},
      line:left.length?PREP_SHORT[left[0][0]]??left[0][1]:'Sẵn sàng đón Tết',small:`Đã xong ${TET_PREP.length-left.length}/${TET_PREP.length} việc`,
      label:`Việc trước Tết: còn ${left.length} trên ${TET_PREP.length} việc${left.length?`, việc kế tiếp: ${left[0][1]}`:''}. Mở Trung tâm Tết trong Ví`,onOpen:()=>open('money','tet')});
  }

  // 8. Ngày đặc biệt trong năm: dịp kế tiếp và gợi ý quà.
  const occasion=nextOccasion(today);
  if(occasion) list.push({id:'occasion',name:'Ngày đặc biệt',scene:'occasion',motif:occasion.motif,tag:'Ngày đặc biệt',big:occasion.days>0?{pre:'Còn',value:String(occasion.days),post:'ngày'}:{text:'Hôm nay'},
    line:`${occasion.short}, ${dayMonth(occasion.day)}`,small:`Quà: ${occasion.gift}`,
    label:`${occasion.days>0?`Còn ${occasion.days} ngày đến ${occasion.name}, ngày ${dayMonth(occasion.day)}`:`Hôm nay là ${occasion.name}`}. Quà gợi ý: ${occasion.gift}. Mở Quan hệ`,onOpen:()=>open('people')});

  // 9. Lịch thi đấu đội tuyển (số liệu mẫu; cần nguồn chính thức của VFF hoặc AFC).
  const matchDays=daysBetween(today,SAMPLE.match.day);
  if(matchDays>=0) list.push({id:'football',name:'Lịch đội tuyển',scene:'football',tag:'Đội tuyển',badge:'Mẫu',big:matchDays>0?{pre:'Còn',value:String(matchDays),post:'ngày'}:{text:'Hôm nay'},
    line:`${SAMPLE.match.home} – ${SAMPLE.match.away}`,small:`${SAMPLE.match.event}, ${dayMonth(SAMPLE.match.day)}`,
    label:`Trận kế tiếp của đội tuyển Việt Nam: ${SAMPLE.match.home} gặp ${SAMPLE.match.away}, ${SAMPLE.match.event}, ngày ${dayMonth(SAMPLE.match.day)}. Số liệu mẫu. Mở Lịch`,onOpen:()=>open('calendar')});

  // 10. Giá vàng và tỷ giá (số liệu mẫu; cần nguồn chính thức của SJC và ngân hàng).
  list.push({id:'gold',name:'Giá vàng và tỷ giá',scene:'gold',tag:'Vàng, tỷ giá',badge:'Mẫu',big:{value:SAMPLE.gold.sell,post:'triệu'},line:'Vàng SJC bán ra',
    small:`USD ${SAMPLE.gold.usdSell} đ, ${SAMPLE.gold.day}`,
    label:`Vàng miếng SJC ngày ${SAMPLE.gold.day}: mua vào ${SAMPLE.gold.buy} triệu, bán ra ${SAMPLE.gold.sell} triệu đồng một lượng. Đô la Mỹ: mua ${SAMPLE.gold.usdBuy}, bán ${SAMPLE.gold.usdSell} đồng. Số liệu mẫu. Mở Ví`,onOpen:()=>open('money','wealth')});
  return list;
}

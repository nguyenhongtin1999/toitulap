'use client';
import {useMemo} from 'react';
import {useLatestFuel} from '../lib/fuel-feed';
import {cashForecast} from '../lib/cash-plan';
import {TET_PREP,checklistOf,tetInfo,tetPrepId} from '../lib/money-long';
import {aqiLevel,aqiScale,bedtime,dryingPlan,laundrySky,nextOccasion,uvLevel,yearLeft} from '../lib/quick-wall';
import {useLifeSpace} from './use-life-space';
import type {TvInfo} from './quick-tv-shows';

type Weather={code:number;isDay:boolean;forecastDay:string;forecast:readonly {day:string;code:number}[]};
type Props={today:string;hour:number;minute:number;weather:Weather|null;rhythm:{wakeAt?:string;sleepAt?:string}|null;open:(id:string,view?:string)=>void;utilities:()=>void};

const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(Math.round(n));
const dayMonth=(day:string)=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}`;
/** "26/11/2026" thành "26/11", "05/01/2027" thành "5/1". */
const dayShort=(period:string)=>`${Number(period.slice(0,2))}/${Number(period.slice(3,5))}`;
const daysBetween=(from:string,to:string)=>Math.round((Date.UTC(+to.slice(0,4),+to.slice(5,7)-1,+to.slice(8,10))-Date.UTC(+from.slice(0,4),+from.slice(5,7)-1,+from.slice(8,10)))/86400000);
const span=(minutes:number)=>minutes>=60?`${Math.floor(minutes/60)} giờ${minutes%60?` ${minutes%60} phút`:''}`:`${minutes} phút`;
const hoursText=(hours:number)=>String(hours).replace('.',',');
const WEEKDAYS=['Chủ nhật','Thứ Hai','Thứ Ba','Thứ Tư','Thứ Năm','Thứ Sáu','Thứ Bảy'] as const;
/** Câu hỏi gợi ý viết nhìn lại năm, đổi theo ngày. Không chấm điểm, không đếm chuỗi ngày. */
const LOOK_BACK=['Điều gì làm bạn vui?','Bạn đã học được gì?','Bạn muốn cảm ơn ai?','Năm nay đã đi đâu?','Muốn giữ lại điều gì?'] as const;
/** Tên ngắn của việc chuẩn bị Tết cho vừa màn hình tivi. */
const PREP_SHORT:Record<string,string>={'ngan-sach':'Đặt ngân sách Tết','ve-que':'Mua vé về quê','qua':'Lên danh sách quà','li-xi':'Đổi tiền lì xì','hoa-don':'Trả các hoá đơn','don-nha':'Dọn nhà cuối năm','nho-trong':'Nhờ trông nhà','do-tet':'Mua đồ Tết'};
/** Thứ tự loại xăng dầu trên bảng giá và tên ngắn cho màn hình hẹp. */
const FUEL_ORDER=['e10','e5','diesel'],FUEL_SHORT:Record<string,string>={e10:'E10 RON95',e5:'E5 RON92',diesel:'Điêzen'};

// Số liệu mẫu của bản thử, cho các kênh chưa có nguồn chính thức nối vào app. Giá vàng và tỷ giá theo tin ngày 19/12/2026;
// trận đấu theo lịch Asian Cup 2027 các báo đưa tin, giờ thi đấu chưa thống nhất nên chưa ghi giờ.
const SAMPLE={
  air:{aqi:132,pm25:48,uv:8},
  pay:{day:'2026-12-31',perDay:185000},
  match:{home:{name:'UAE',flag:'uae'},away:{name:{long:'Việt Nam',short:'VN'},flag:'vn'},day:'2027-01-10',event:'Asian Cup 2027'},
  gold:{day:'19/12',rows:[{name:'SJC',buy:'154,4',sell:'156,4'},{name:'USD',buy:'26.095',sell:'26.405'}]},
} as const;

/** Các kênh thông tin của tivi trên Xem nhanh (bản thử 10 kênh), theo thứ tự chuyển kênh. */
export function useTvChannels({today,hour,minute,weather,rhythm,open,utilities}:Props):TvInfo[] {
  const fuel=useLatestFuel(),wallet=useLifeSpace('money');
  const cash=useMemo(()=>wallet.ready?cashForecast(wallet.items,today):null,[wallet.ready,wallet.items,today]);
  const list:TvInfo[]=[];

  // 1. Không khí và tia UV (số liệu mẫu; cần nguồn VN_AQI và chỉ số UV): cột màu thang VN_AQI có vạch chỉ mức hiện tại.
  const air=aqiLevel(SAMPLE.air.aqi),day=hour>=6&&hour<18,uv=`Tia UV ${SAMPLE.air.uv}, ${uvLevel(SAMPLE.air.uv)}`;
  list.push({id:'air',name:'Không khí và tia UV',tag:'Không khí',badge:'Mẫu',
    show:{kind:'air',aqi:SAMPLE.air.aqi,level:air.name,advice:{long:air.advice,short:air.short},sub:day?uv:`PM2.5: ${SAMPLE.air.pm25} µg/m³`,scale:aqiScale(SAMPLE.air.aqi)},
    label:`Không khí: chỉ số AQI ${SAMPLE.air.aqi}, mức ${air.name.toLocaleLowerCase('vi')}. ${air.advice}. ${uv}. Số liệu mẫu. Mở Tiện ích`,onOpen:utilities});

  // 2. Phơi đồ hôm nay: từ lời nhắc phơi đồ sẵn có của bản tin thời tiết; cảnh nắng, mây, mưa hay trời tối theo thời tiết lúc này.
  if(weather){
    const plan=dryingPlan(weather,hour);
    list.push({id:'laundry',name:'Phơi đồ hôm nay',tag:'Phơi đồ hôm nay',show:{kind:'laundry',headline:plan.headline,line:plan.line,small:plan.small,sky:laundrySky(weather.code,weather.isDay)},
      label:`Phơi đồ hôm nay: ${plan.headline}. ${plan.line}.${plan.small?` ${plan.small}.`:''} Mở Giặt đồ`,onOpen:()=>open('laundry')});
  }

  // 3. Giá xăng: bảng giá như ở cây xăng, kỳ điều hành mới nhất của Bộ Công Thương (cùng nguồn với thẻ Giá xăng ở Tiện ích).
  const live=(fuel as {live?:boolean}).live===true,rows=[...fuel.prices].sort((a,b)=>FUEL_ORDER.indexOf(a.id)-FUEL_ORDER.indexOf(b.id));
  if(rows.length){
    list.push({id:'fuel',name:'Giá xăng',tag:{long:'Giá xăng',short:'Xăng'},badge:live?undefined:'Tham khảo',
      show:{kind:'fuel',rows:rows.map(row=>({name:{long:row.name,short:FUEL_SHORT[row.id]??row.name},price:money(row.price)})),foot:{long:`Đồng/lít, từ ${fuel.periodTime} ${dayShort(fuel.period)}`,short:`Từ ${fuel.periodTime} ${dayShort(fuel.period)}, đ/lít`}},
      label:`Giá xăng dầu, đồng một lít: ${rows.map(row=>`${row.name} ${money(row.price)}`).join(', ')}. Áp dụng từ ${fuel.periodTime} ngày ${fuel.period}.${live?'':' Bản tham khảo.'} Mở Tiện ích`,onOpen:utilities});
  }

  // 4. Giờ nên đi ngủ: theo Giờ sinh hoạt; chưa đặt thì lùi 8 tiếng từ giờ dậy 6:30. Dải đêm từ trăng tới mặt trời kèm giờ dậy.
  const bed=bedtime(rhythm,hour,minute),night=Number(bed.sleep.slice(0,2))<12?'đêm nay':'tối nay';
  const bedNote=bed.late!==null?'Đã đến giờ nghỉ':bed.left!==null&&bed.left<=240?`Còn ${span(bed.left)}`:`Ngủ đủ ${hoursText(bed.hours)} tiếng`;
  list.push({id:'sleep',name:'Giờ nên đi ngủ',tag:'Giờ nên đi ngủ',show:{kind:'sleep',sleep:bed.sleep,when:night,note:bedNote,wake:bed.wake},
    label:`Giờ nên đi ngủ: ${bed.sleep} ${night} để dậy lúc ${bed.wake}, ngủ đủ ${hoursText(bed.hours)} tiếng. ${bedNote}.${bed.custom?'':' Theo giờ dậy mặc định.'} Mở Sức khỏe`,onOpen:()=>open('health')});

  // 5. Năm cũ sắp qua: tháng 12, tờ lịch bóc hôm nay và câu hỏi gợi ý viết vài dòng nhìn lại năm, không chấm điểm.
  const year=yearLeft(today),prompt=LOOK_BACK[Number(today.slice(8,10))%LOOK_BACK.length];
  const weekday=WEEKDAYS[new Date(Date.UTC(+today.slice(0,4),+today.slice(5,7)-1,+today.slice(8,10))).getUTCDay()];
  if(year.days<=30) list.push({id:'year',name:'Năm cũ sắp qua',tag:'Năm cũ sắp qua',
    show:{kind:'year',days:year.days,line:year.days>0?{long:'Viết vài dòng nhìn lại',short:'Viết vài dòng'}:'là ngày cuối năm',prompt,day:Number(today.slice(8,10)),month:Number(today.slice(5,7)),weekday},
    label:`${year.days>0?`Năm ${year.year} còn ${year.days} ngày`:`Hôm nay là ngày cuối năm ${year.year}`}. Viết vài dòng nhìn lại năm. Gợi ý: ${prompt} Mở Nhật ký`,onOpen:()=>open('journal')});

  // 6. Ngày nhận lương: khoản thu định kỳ kế tiếp và số an toàn chi mỗi ngày của Ví; chưa có số dư và khoản thu thì dùng số liệu mẫu.
  const real=!!cash&&cash.hasBalance&&cash.daysToIncome!==null&&!!cash.nextIncome;
  const payDays=real?cash.daysToIncome!:daysBetween(today,SAMPLE.pay.day),payDay=real?cash.nextIncome!:SAMPLE.pay.day,perDay=real?cash.safePerDay:SAMPLE.pay.perDay;
  if(payDays>=0) list.push({id:'payday',name:'Ngày nhận lương',tag:{long:'Ngày lương',short:'Kỳ lương'},badge:real?undefined:'Mẫu',
    show:{kind:'payday',days:payDays,line:payDays>0?{long:`đến kỳ lương ${dayMonth(payDay)}`,short:`kỳ lương ${dayMonth(payDay)}`}:'là ngày nhận lương',small:`Tiêu ${money(perDay)} đ/ngày`},
    label:`${payDays>0?`Còn ${payDays} ngày đến kỳ lương ${dayMonth(payDay)}`:'Hôm nay là ngày nhận lương'}. Mỗi ngày còn tiêu được khoảng ${money(perDay)} đồng.${real?'':' Số liệu mẫu.'} Mở Ví`,onOpen:()=>open('money')});

  // 7. Việc trước Tết: ba việc kế tiếp trong danh sách Việc chuẩn bị của Trung tâm Tết (Ví), trong 90 ngày trước Tết.
  const tet=tetInfo(today);
  if(tet&&!tet.during&&tet.days<=90){
    const done=checklistOf(wallet.items,tetPrepId(tet.lunarYear)),left=TET_PREP.filter(([key])=>!done.includes(key)),doneCount=TET_PREP.length-left.length;
    const items=left.length?left.slice(0,3).map(([key,label])=>({text:PREP_SHORT[key]??label})):[{text:`Xong cả ${TET_PREP.length} việc`,done:true}];
    list.push({id:'pretet',name:'Việc trước Tết',tag:'Việc trước Tết',show:{kind:'pretet',items,foot:!left.length?`Tết còn ${tet.days} ngày`:doneCount?`Còn ${left.length} việc, đã xong ${doneCount}`:`Còn ${left.length} việc chưa xong`},
      label:`Việc trước Tết: còn ${left.length} trên ${TET_PREP.length} việc${left.length?`, các việc kế tiếp: ${items.map(item=>item.text).join(', ')}`:''}. Mở Trung tâm Tết trong Ví`,onOpen:()=>open('money','tet')});
  }

  // 8. Ngày đặc biệt trong năm: dịp kế tiếp, ngày và gợi ý quà; hình vẽ theo dịp (cây thông, trái tim, bó hoa, bóng bay, trăng và đèn ông sao, chồng sách).
  const occasion=nextOccasion(today);
  if(occasion) list.push({id:'occasion',name:'Ngày đặc biệt',tag:'Ngày đặc biệt',
    show:{kind:'occasion',days:occasion.days,line:`${occasion.short}, ${dayMonth(occasion.day)}`,small:`Quà: ${occasion.gift}`,motif:occasion.motif},
    label:`${occasion.days>0?`Còn ${occasion.days} ngày đến ${occasion.name}, ngày ${dayMonth(occasion.day)}`:`Hôm nay là ${occasion.name}`}. Quà gợi ý: ${occasion.gift}. Mở Quan hệ`,onOpen:()=>open('people')});

  // 9. Lịch thi đấu đội tuyển (số liệu mẫu; cần nguồn chính thức của VFF hoặc AFC): thẻ trận đấu có cờ hai đội.
  const matchDays=daysBetween(today,SAMPLE.match.day);
  if(matchDays>=0) list.push({id:'football',name:'Lịch đội tuyển',tag:'Đội tuyển',badge:'Mẫu',
    show:{kind:'football',home:SAMPLE.match.home,away:SAMPLE.match.away,days:matchDays,small:`${SAMPLE.match.event}, ${dayMonth(SAMPLE.match.day)}`},
    label:`Trận kế tiếp của đội tuyển Việt Nam: ${SAMPLE.match.home.name} gặp ${SAMPLE.match.away.name.long}, ${SAMPLE.match.event}, ngày ${dayMonth(SAMPLE.match.day)}, còn ${matchDays} ngày. Số liệu mẫu. Mở Lịch`,onOpen:()=>open('calendar')});

  // 10. Giá vàng và tỷ giá (số liệu mẫu; cần nguồn chính thức của SJC và ngân hàng): bảng giá Mua, Bán như ở tiệm vàng.
  list.push({id:'gold',name:'Giá vàng và tỷ giá',tag:'Giá vàng',badge:'Mẫu',show:{kind:'gold',rows:SAMPLE.gold.rows,foot:{long:`Vàng: triệu/lượng, ${SAMPLE.gold.day}`,short:`Triệu/lượng, ${SAMPLE.gold.day}`}},
    label:`Ngày ${SAMPLE.gold.day}. Vàng miếng SJC: mua vào ${SAMPLE.gold.rows[0].buy} triệu, bán ra ${SAMPLE.gold.rows[0].sell} triệu đồng một lượng. Đô la Mỹ: mua ${SAMPLE.gold.rows[1].buy}, bán ${SAMPLE.gold.rows[1].sell} đồng. Số liệu mẫu. Mở Ví`,onOpen:()=>open('money','wealth')});
  return list;
}

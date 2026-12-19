'use client';
import {useLatestFuel} from '../lib/fuel-feed';
import {TET_PREP,checklistOf,tetInfo,tetPrepId} from '../lib/money-long';
import {bedtime,nextOccasion} from '../lib/quick-wall';
import {useLifeSpace} from './use-life-space';
import type {TvInfo} from '../lib/tv-shows';

type Props={today:string;hour:number;minute:number;rhythm:{wakeAt?:string;sleepAt?:string}|null;open:(id:string,view?:string)=>void;utilities:()=>void};

const money=(n:number)=>new Intl.NumberFormat('vi-VN').format(Math.round(n));
const dayMonth=(day:string)=>`${Number(day.slice(8,10))}/${Number(day.slice(5,7))}`;
/** "26/11/2026" thành "26/11", "05/01/2027" thành "5/1". */
const dayShort=(period:string)=>`${Number(period.slice(0,2))}/${Number(period.slice(3,5))}`;
const span=(minutes:number)=>minutes>=60?`${Math.floor(minutes/60)} giờ${minutes%60?` ${minutes%60} phút`:''}`:`${minutes} phút`;
const hoursText=(hours:number)=>String(hours).replace('.',',');
/** Tên ngắn của việc chuẩn bị Tết cho vừa màn hình tivi. */
const PREP_SHORT:Record<string,string>={'ngan-sach':'Đặt ngân sách Tết','ve-que':'Mua vé về quê','qua':'Lên danh sách quà','li-xi':'Đổi tiền lì xì','hoa-don':'Trả các hoá đơn','don-nha':'Dọn nhà cuối năm','nho-trong':'Nhờ trông nhà','do-tet':'Mua đồ Tết'};
/** Thứ tự loại xăng dầu trên bảng giá và tên ngắn cho màn hình hẹp. */
const FUEL_ORDER=['e10','e5','diesel'],FUEL_SHORT:Record<string,string>={e10:'E10 RON95',e5:'E5 RON92',diesel:'Điêzen'};

/** Các kênh thông tin có dữ liệu thật của tivi trên Xem nhanh, theo thứ tự chuyển kênh sau Bản tin thời tiết và Đếm ngày Tết.
 * Các kênh còn lại (Không khí, Đội tuyển, Vàng và tỷ giá, Phơi đồ, Năm cũ, Ngày lương) nằm ở mục Kênh tivi của trang Quản trị nội dung. */
export function useTvChannels({today,hour,minute,rhythm,open,utilities}:Props):TvInfo[] {
  const fuel=useLatestFuel(),wallet=useLifeSpace('money');
  const list:TvInfo[]=[];
  // Giá xăng: bảng giá như ở cây xăng, kỳ điều hành mới nhất của Bộ Công Thương (cùng nguồn với thẻ Giá xăng ở Tiện ích).
  const live=(fuel as {live?:boolean}).live===true,rows=[...fuel.prices].sort((a,b)=>FUEL_ORDER.indexOf(a.id)-FUEL_ORDER.indexOf(b.id));
  if(rows.length) list.push({id:'fuel',name:'Giá xăng',tag:{long:'Giá xăng',short:'Xăng'},badge:live?undefined:'Tham khảo',
    show:{kind:'fuel',rows:rows.map(row=>({name:{long:row.name,short:FUEL_SHORT[row.id]??row.name},price:money(row.price)})),
      foot:{long:`Đồng/lít, từ ${fuel.periodTime} ${dayShort(fuel.period)}`,short:`Từ ${fuel.periodTime} ${dayShort(fuel.period)}, đ/lít`}},
    label:`Giá xăng dầu, đồng một lít: ${rows.map(row=>`${row.name} ${money(row.price)}`).join(', ')}. Áp dụng từ ${fuel.periodTime} ngày ${fuel.period}.${live?'':' Bản tham khảo.'} Mở Tiện ích`,onOpen:utilities});

  // Giờ nên đi ngủ: theo Giờ sinh hoạt; chưa đặt thì lùi 8 tiếng từ giờ dậy 6:30. Dải đêm từ trăng tới mặt trời kèm giờ dậy.
  const bed=bedtime(rhythm,hour,minute),night=Number(bed.sleep.slice(0,2))<12?'đêm nay':'tối nay';
  const bedNote=bed.late!==null?'Đã đến giờ nghỉ':bed.left!==null&&bed.left<=240?`Còn ${span(bed.left)}`:`Ngủ đủ ${hoursText(bed.hours)} tiếng`;
  list.push({id:'sleep',name:'Giờ nên đi ngủ',tag:'Giờ nên đi ngủ',show:{kind:'sleep',sleep:bed.sleep,when:night,note:bedNote,wake:bed.wake},
    label:`Giờ nên đi ngủ: ${bed.sleep} ${night} để dậy lúc ${bed.wake}, ngủ đủ ${hoursText(bed.hours)} tiếng. ${bedNote}.${bed.custom?'':' Theo giờ dậy mặc định.'} Mở Sức khỏe`,onOpen:()=>open('health')});

  // Việc trước Tết: ba việc kế tiếp trong danh sách Việc chuẩn bị của Trung tâm Tết (Ví), trong 90 ngày trước Tết.
  const tet=tetInfo(today);
  if(tet&&!tet.during&&tet.days<=90){
    const done=checklistOf(wallet.items,tetPrepId(tet.lunarYear)),left=TET_PREP.filter(([key])=>!done.includes(key)),doneCount=TET_PREP.length-left.length;
    const items=left.length?left.slice(0,3).map(([key,label])=>({text:PREP_SHORT[key]??label})):[{text:`Xong cả ${TET_PREP.length} việc`,done:true}];
    list.push({id:'pretet',name:'Việc trước Tết',tag:'Việc trước Tết',show:{kind:'pretet',items,foot:!left.length?`Tết còn ${tet.days} ngày`:doneCount?`Còn ${left.length} việc, đã xong ${doneCount}`:`Còn ${left.length} việc chưa xong`},
      label:`Việc trước Tết: còn ${left.length} trên ${TET_PREP.length} việc${left.length?`, các việc kế tiếp: ${items.map(item=>item.text).join(', ')}`:''}. Mở Trung tâm Tết trong Ví`,onOpen:()=>open('money','tet')});
  }

  // Ngày đặc biệt trong năm: dịp kế tiếp, ngày và gợi ý quà; hình vẽ theo dịp (cây thông, trái tim, bó hoa, bóng bay, trăng và đèn ông sao, chồng sách).
  const occasion=nextOccasion(today);
  if(occasion) list.push({id:'occasion',name:'Ngày đặc biệt',tag:'Ngày đặc biệt',
    show:{kind:'occasion',days:occasion.days,line:`${occasion.short}, ${dayMonth(occasion.day)}`,small:`Quà: ${occasion.gift}`,motif:occasion.motif},
    label:`${occasion.days>0?`Còn ${occasion.days} ngày đến ${occasion.name}, ngày ${dayMonth(occasion.day)}`:`Hôm nay là ${occasion.name}`}. Quà gợi ý: ${occasion.gift}. Mở Quan hệ`,onOpen:()=>open('people')});
  return list;
}

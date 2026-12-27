import {validTaskDate} from './task-records.mjs';

export const CLOTHING_DAY_STATION_FINISHES=[
 {id:'cobalt',label:'Cobalt',shell:'#b9c8ff',edge:'#667ba7',liner:'#e8ecff'},
 {id:'peach',label:'Cam đào',shell:'#ffc2a3',edge:'#a67867',liner:'#fff0e8'},
 {id:'mint',label:'Mint',shell:'#b7e2d2',edge:'#71998d',liner:'#ecf8f2'},
 {id:'violet',label:'Tím',shell:'#cbbcf2',edge:'#897da8',liner:'#f1eafa'}
];
export const clothingDayStationFinish=id=>CLOTHING_DAY_STATION_FINISHES.find(finish=>finish.id===id)||CLOTHING_DAY_STATION_FINISHES[0];
export const CLOTHING_OCCASION_MINUTES=[
 {id:'Đi học',title:'Gọn cho một ngày nhiều hoạt động.',guide:'xan-tay',tips:['Đối chiếu yêu cầu của trường hoặc buổi học trước.','Thử cả bộ khi ngồi, mang túi và đi cầu thang.','Có nhiều nơi đến thì chọn lớp dễ thêm hoặc cởi.']},
 {id:'Đi làm',title:'Đúng nơi đến, vẫn thoải mái.',guide:'la-so-mi',tips:['Hỏi rõ yêu cầu trang phục thay vì đoán.','Nhìn lại bộ bên trong khi cởi lớp ngoài.','Thử giày theo quãng đi và thời gian đứng của buổi đó.']},
 {id:'Đi chơi',title:'Một bộ hợp với lịch thật.',guide:'so-vin',tips:['Đi bộ, ngồi lâu hay hoạt động nhiều? Chọn theo buổi thực tế.','Giữ một món quen, thử một chi tiết màu mình thích.','Mang túi vừa đủ các món mình thực sự cần.']},
 {id:'Hẹn gặp',title:'Để ý buổi gặp, không ép theo ảnh.',guide:'giay-trang',tips:['Chọn bộ mình có thể ngồi và di chuyển thoải mái.','Thử một chi tiết mới với phần còn lại đã quen.','Kiểm tra bộ đồ dưới ánh sáng thật trước khi đi.']},
 {id:'Dự tiệc',title:'Đọc thiệp mời trước khi lên đồ.',guide:'dress-code',tips:['Xác nhận dress code và địa điểm nếu chưa rõ.','Chọn giày theo quãng đi, không chỉ theo ảnh.','Thử trước để còn thời gian chăm hoặc chỉnh món cần thiết.']},
 {id:'Di chuyển',title:'Gọn tay, dễ đổi tư thế.',guide:'gap-ao',tips:['Thử ngồi lâu và mang túi với cả bộ.','Giữ món có thể phối lại theo các hoạt động của chuyến đi.','Chuẩn bị lớp hoặc đồ mưa riêng theo điều kiện thực tế.']}
];

/** One read-only context: no clock, weather feed or auto-checking is implied. */
export function clothingOccasionMinute(occasion,index=0){
 const entry=CLOTHING_OCCASION_MINUTES.find(item=>item.id===occasion);
 if(!entry)return null;
 const selected=Number.isFinite(index)?Math.max(0,Math.min(entry.tips.length-1,Math.trunc(index))):0;
 return {...entry,index:selected,tip:entry.tips[selected]};
}
export const clothingStationDay=day=>validTaskDate(day)?day.split('-').reverse().join('/'):'Chưa chọn ngày';

/** The cursor is a real checklist item ID; pending navigation wraps without modifying checks. */
export function clothingDepartureStep(items,checked,selectedId,step=0){
 const valid=[...new Set(items)],count=valid.filter(item=>checked.includes(item)).length;
 if(!valid.length)return {id:'',index:-1,count,total:0,done:false,pending:[]};
 const found=valid.indexOf(selectedId),first=found<0?Math.max(0,valid.findIndex(item=>!checked.includes(item))):found;
 const offset=Number.isFinite(step)?Math.sign(step):0,index=(first+offset+valid.length)%valid.length;
 return {id:valid[index],index,count,total:valid.length,done:checked.includes(valid[index]),pending:valid.filter(item=>!checked.includes(item))};
}
export function clothingDeparturePending(items,checked,selectedId){
 const current=clothingDepartureStep(items,checked,selectedId),valid=[...new Set(items)];
 for(let offset=1;offset<=valid.length;offset++){const item=valid[(current.index+offset+valid.length)%valid.length];if(!checked.includes(item))return item;}
 return '';
}

export const CLOTHING_PREPARE_MINUTES={
 'Phù hợp yêu cầu nơi đến':'Đối chiếu hướng dẫn, lịch hẹn hoặc thiệp mời trước khi quyết định.',
 'Thử ngồi, đứng và bước đi':'Thử với cả bộ, kể cả giày và túi. Để ý chỗ phải kéo hoặc chỉnh liên tục.',
 'Quần áo sạch, khô và sẵn sàng':'Kiểm tra món thật; trạng thái Tủ đồ chỉ là điều bạn đã ghi.',
 'Giày vừa và dễ đi với mình':'Đi thử theo hoạt động và quãng đi của buổi này.',
 'Túi có đủ món cần mang':'Chọn món theo lịch thật; mở Soạn đồ nhanh nếu cần chuẩn bị hành lý.',
 'Đã xem thời tiết thực tế':'Dùng nguồn thời tiết bạn tin cậy. Điều kiện trong Mặc gì do bạn chọn.'
};

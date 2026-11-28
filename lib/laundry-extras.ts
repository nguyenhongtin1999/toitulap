import type {LaundryPlan} from './laundry-tools';

export const MIX_FABRICS=[['daily','Áo quần thường'],['denim','Jean / vải dày'],['sport','Đồ tập co giãn'],['delicate','Đồ mỏng / ren'],['wool','Len / đồ đan'],['towels','Khăn bông'],['bedding','Ga / vỏ gối']] as const;
export const MIX_COLORS=[['white','Trắng'],['light','Sáng màu'],['dark','Tối màu đã giặt'],['new','Mới / chưa biết ra màu']] as const;
export const MIX_LABELS=[['machine','Cho giặt máy'],['hand','Chỉ giặt tay'],['no-water','Cấm giặt nước'],['unknown','Chưa rõ nhãn']] as const;
export type MixGarment={fabric:string;color:string;label:string};
export const emptyMixGarment=():MixGarment=>({fabric:'',color:'',label:''});
const member=(list:readonly(readonly[string,string])[],value:string)=>list.some(([id])=>id===value);

/** A compatibility check, never a substitute for the garments' full care labels. */
export function checkLaundryPair(a:MixGarment,b:MixGarment,matchedCare:boolean):LaundryPlan|null{
 for(const item of [a,b])if(!item||!member(MIX_FABRICS,item.fabric)||!member(MIX_COLORS,item.color)||!member(MIX_LABELS,item.label))return null;
 const reasons:string[]=[];
 if([a,b].some(x=>x.label==='unknown'))reasons.push('Có món chưa rõ nhãn. Đọc nhãn trước khi ghép mẻ.');
 if([a,b].some(x=>x.label==='no-water'))reasons.push('Món cấm giặt nước phải để riêng và hỏi tiệm chăm đồ.');
 if(a.label!==b.label&&[a,b].some(x=>x.label==='hand'))reasons.push('Một món yêu cầu giặt tay: đừng ghép cả hai vào máy.');
 if([a,b].some(x=>x.color==='new'))reasons.push('Món mới / chưa rõ có ra màu nên giặt riêng, kể cả khi nhìn cùng màu.');
 else if(a.color!==b.color)reasons.push('Hai nhóm màu khác nhau: tách trắng, sáng và tối để giảm lem màu.');
 if(a.fabric!==b.fabric){
  if([a,b].some(x=>x.fabric==='wool'||x.fabric==='delicate'))reasons.push('Len / đồ mỏng cần chăm riêng, tránh ma sát từ món khác.');
  else if([a,b].some(x=>x.fabric==='towels'))reasons.push('Khăn bông nên tách khỏi món này để tránh xơ vải bám sang.');
  else if([a,b].some(x=>x.fabric==='sport'))reasons.push('Đồ tập co giãn nên ghép cùng loại vải, tách khỏi nhóm đồ khác.');
  else if([a,b].some(x=>x.fabric==='denim'))reasons.push('Jean / vải dày có thể cọ xát món còn lại: nên chia mẻ.');
  else if([a,b].some(x=>x.fabric==='bedding'))reasons.push('Ga / vỏ gối nên có mẻ riêng, không cuốn lẫn quần áo.');
 }
 if(reasons.length)return {title:'Nên để riêng hai món này',blocked:true,steps:reasons,avoid:'Cùng màu hoặc có túi giặt chưa đủ để ghép chung.',sources:['labels','sorting','sports']};
 if(matchedCare!==true)return {title:'Còn một điều cần đối chiếu',blocked:true,steps:['So nhãn hai món: nhiệt độ, độ nhẹ của chu trình và yêu cầu giặt phải cùng đáp ứng được.','Nếu chưa tìm được cách giặt phù hợp cho cả hai, chia mẻ.'],avoid:'Chọn nước mát không tự làm hai nhãn khác nhau trở nên tương thích.',sources:['labels','sorting']};
 return {title:a.label==='hand'?'Có thể cân nhắc giặt tay cùng nhóm':'Có thể cân nhắc ghép cùng nhóm',blocked:false,steps:['Chỉ ghép khi hai nhãn thực sự có cùng cách chăm sóc, theo phần bạn vừa đối chiếu.','Xử lý riêng vết bẩn trước; chia nhỏ nếu vượt tải của chương trình trên máy.','Xem riêng nhãn phơi / sấy của từng món sau khi giặt.'],avoid:'Kết quả dựa vào thông tin bạn chọn; không bảo đảm món đồ không ra màu hoặc không hỏng.',sources:['labels','sorting']};
}

export type LaundryDoseInput={dose:string;cap:string;volume:string;price:string};
const millilitres=(value:string,max:number)=>{
 if(typeof value!=='string'||!/^\d{1,6}(?:[.,]\d)?$/.test(value.trim()))return null;
 const scaled=Math.round(Number(value.trim().replace(',','.'))*10);
 return scaled>0&&scaled<=max*10?scaled:null;
};
/** Convert the exact dose printed for the user's load. Do not invent or scale a dose. */
export function laundryDose(input:LaundryDoseInput){
 const dose=millilitres(input.dose,1000);
 const cap=input.cap.trim()===''?null:millilitres(input.cap,1000);
 const volume=input.volume.trim()===''?null:millilitres(input.volume,100000);
 const price=input.price.trim()===''?null:/^\d{1,9}$/.test(input.price.trim())?Number(input.price.trim()):null;
 const errors:string[]=[];
 if(dose===null)errors.push('dose');
 if(input.cap.trim()!==''&&cap===null)errors.push('cap');
 if(input.volume.trim()!==''&&volume===null)errors.push('volume');
 if(input.price.trim()!==''&&price===null)errors.push('price');
 if(errors.length||dose===null)return {status:'invalid' as const,errors};
 return {status:'ready' as const,doseMl:dose/10,fullCaps:cap===null?null:Math.floor(dose/cap),remainderMl:cap===null?null:(dose%cap)/10,capMl:cap===null?null:cap/10,loads:volume===null?null:Math.floor(volume/dose),cost:volume===null||price===null?null:Math.round(price*dose/volume),volumeMl:volume===null?null:volume/10};
}

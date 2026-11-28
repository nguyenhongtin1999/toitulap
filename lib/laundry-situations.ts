import type {LaundryPanel,LaundrySourceId} from '../content/laundry-catalog';

export type LaundrySituationResult={title:string;steps:string[];avoid:string;sources:LaundrySourceId[];next:LaundryPanel;nextLabel:string;backup:boolean;tone:'hint'|'stop'};
export type UrgentLaundryInput={condition:string;deadline:string;route:string};
export const URGENT_CONDITIONS=[['damp','Đã giặt sạch, còn hơi ẩm'],['soaked','Đã giặt nhưng còn ướt sũng'],['odor','Có mùi ẩm / mồ hôi'],['stain','Còn vết bẩn thấy rõ'],['dry','Đã khô và không có mùi / vết']] as const;
export const URGENT_DEADLINES=[['soon','Dưới 1 giờ nữa'],['today','Vài giờ nữa trong hôm nay'],['tomorrow','Qua đêm / sáng mai']] as const;
export const URGENT_ROUTES=[['dryer','Có máy sấy, nhãn cho phép sấy'],['forbidden','Có máy nhưng nhãn cấm sấy'],['none','Không có máy sấy'],['unknown','Có máy, chưa rõ nhãn sấy']] as const;
const inOptions=(options:readonly(readonly[string,string])[],value:string)=>options.some(([id])=>id===value);
export function urgentLaundryPlan(input:UrgentLaundryInput):LaundrySituationResult|null{
 if(!inOptions(URGENT_CONDITIONS,input.condition))return null;
 const base={backup:input.deadline==='soon',tone:'hint' as const};
 if(input.condition==='dry')return {...base,title:'Kiểm tra lần cuối trước khi mặc',steps:['Sờ lại cạp, túi, cổ và đường may dày.','Nếu các chỗ này khô, đồ không có mùi / vết bẩn thì bạn có thể chọn để mặc.'],avoid:'Ứng dụng không đo được độ ẩm của món đồ.',sources:['drying'],next:'care',nextLabel:'Xem cách chăm món này',backup:false};
 if(input.condition==='stain')return {...base,title:'Xử lý vết trước, chưa dùng nhiệt',steps:['Mở đúng loại vết để xử lý theo nhãn.','Nếu chưa sạch kịp, dùng bộ khác; đừng sấy / ủi để cố làm vết biến mất.'],avoid:'Nhiệt có thể làm vết khó xử lý hơn. Không thử tẩy liên tiếp vì đang gấp.',sources:['stains'],next:'stains',nextLabel:'Chọn đúng loại vết',backup:true,tone:'stop'};
 if(input.condition==='odor')return {...base,title:'Mùi còn rõ: cần làm sạch lại',steps:['Giặt lại theo nhãn và đúng liều, đừng thêm nước xả để che mùi.','Chuẩn bị bộ khác nếu chưa đủ thời gian giặt và làm khô.'],avoid:'Hết ẩm chưa có nghĩa là hết mùi; không dùng hương thơm làm dấu hiệu đồ đã sạch.',sources:['odor','basics'],next:'plan',nextLabel:'Chọn cách giặt lại',backup:true};
 if(!inOptions(URGENT_DEADLINES,input.deadline)||!inOptions(URGENT_ROUTES,input.route))return null;
 const steps:string[]=[];
 if(input.condition==='soaked')steps.push('Chưa cho đồ còn nhỏ nước vào máy sấy. Loại nước thừa theo nhãn: không vắt xoắn đồ len / dễ giãn.');
 if(input.route==='unknown')return {...base,title:'Đọc nhãn sấy trước, chọn đồ dự phòng',steps:[...steps,'Có máy sấy chưa đủ: tra ký hiệu sấy của chính món đồ.','Trong lúc chưa rõ nhãn, dàn đồ ở chỗ thoáng theo nhãn phơi.'],avoid:'Không thử nhiệt cao để rút ngắn thời gian.',sources:['labels','dryerUse'],next:'labels',nextLabel:'Đọc nhãn sấy',backup:true,tone:'stop'};
 if(input.route==='dryer')steps.push('Sấy đúng mức nhiệt / chế độ trên nhãn và đúng tải của chương trình.');
 else steps.push('Dàn đồ theo nhãn phơi, để khoảng hở và chọn chỗ có luồng khí; quạt hỗ trợ lưu thông khí.');
 steps.push('Kiểm tra cạp, túi, cổ và đường may; còn ẩm thì chưa cất hoặc coi là đã sẵn sàng.');
 if(input.deadline==='soon')steps.push('Còn dưới 1 giờ: chọn sẵn bộ khác, không đặt cược toàn bộ vào món đang ẩm.');
 else steps.push('Đặt mốc tự kiểm tra và chuẩn bị bộ dự phòng nếu đồ vẫn ẩm khi cần dùng.');
 return {...base,title:input.route==='dryer'?'Có thể sấy theo nhãn, vẫn cần kiểm tra':'Phơi thoáng và chuẩn bị phương án khác',steps,avoid:'Không hong sát bếp / thiết bị nóng. Công cụ không dự báo giờ khô hoặc bảo đảm kịp mặc.',sources:['drying','dryerUse','labels'],next:'dry',nextLabel:'Chọn cách phơi theo chỗ ở',backup:input.deadline==='soon'||input.route!=='dryer'};
}

export const RESCUE_SYMPTOMS=[['locked','Cửa khoá, chưa lấy đồ được'],['fill','Máy không cấp nước'],['drain','Nước không xả hết'],['spin','Máy không vắt / đồ còn nặng nước'],['power','Mất điện giữa chu trình']] as const;
export const RESCUE_RISKS=[['normal','Không thấy mùi khét, tóe điện hoặc nước gần điện'],['hazard','Có một trong các dấu hiệu trên'],['unsure','Chưa kiểm tra an toàn được']] as const;
export const RESCUE_OWNERS=[['shared','Máy chung ở trọ / KTX / tiệm tự giặt'],['own','Máy riêng, tôi được phép sử dụng']] as const;
export const RESCUE_WATER=[['water','Còn thấy nước / chưa xả hết'],['empty','Đã xả, không còn thấy nước'],['unknown','Không nhìn rõ / chưa biết']] as const;
export type LaundryRescueInput={symptom:string;risk:string;owner:string;water:string;model:string;code:string;notes:string};
export const emptyLaundryRescue=():LaundryRescueInput=>({symptom:'',risk:'',owner:'',water:'',model:'',code:'',notes:''});
export function laundryRescuePlan(input:LaundryRescueInput):LaundrySituationResult|null{
 if(!inOptions(RESCUE_SYMPTOMS,input.symptom)||!inOptions(RESCUE_RISKS,input.risk))return null;
 if(input.risk!=='normal')return {title:input.risk==='hazard'?'Dừng dùng và nhờ người quản lý / kỹ thuật':'Chưa kiểm tra an toàn được: nhờ hỗ trợ trước',steps:['Tránh chạm vào máy, phích cắm hoặc vùng nước gần điện.','Ngăn người khác tiếp tục dùng; báo người quản lý / kỹ thuật để xử lý nguồn điện và máy an toàn.'],avoid:'Không cố mở cửa, tháo bộ phận hoặc thử bật lại.',sources:['door','drainHelp'],next:'machine',nextLabel:'Xem cách chăm máy khi sự cố đã được xử lý',backup:false,tone:'stop'};
 if(!inOptions(RESCUE_OWNERS,input.owner)||!inOptions(RESCUE_WATER,input.water))return null;
 const steps:string[]=[],sources:LaundrySourceId[]=[];
 if(input.symptom==='locked'){
  steps.push(input.water==='empty'?'Chờ máy nguội và đèn khoá tắt. Đối chiếu mục khoá cửa / khoá trẻ em của đúng mã máy.':'Cửa có thể giữ khoá khi còn nước hoặc còn nóng. Chưa ép cửa để lấy đồ.','Nếu cần xả / mở khoá, tra đúng sách máy hoặc nhờ người quản lý làm phần được phép.');sources.push('door');
 }else if(input.symptom==='fill'){
  steps.push('Xem nơi ở có đang mất nước không và van cấp cho máy có đang đóng không.','Chỉ quan sát đoạn ống cấp nhìn thấy có bị gập / đè; không tự tháo đầu nối hoặc bộ lọc.');sources.push('fillHelp');
 }else if(input.symptom==='drain'){
  steps.push('Quan sát đoạn ống xả nhìn thấy: có bị gập, đè hoặc tuột không. Không kéo máy nặng ra để kiểm tra.','Còn nước: không mở cửa, lọc bơm hay đầu ống khi chưa làm đúng quy trình của mã máy.');sources.push('drainHelp');
 }else if(input.symptom==='spin'){
  if(input.water!=='empty')steps.push('Chưa rõ đã xả hết: kiểm tra vấn đề xả nước trước, không thử tăng tốc vắt.');
  else steps.push('Xem chương trình có bỏ / giảm vắt không. Khi máy cho mở cửa an toàn, kiểm tra đồ có dồn một phía hoặc quá chật.');
  steps.push('Chỉ sau khi máy xả hết và cho mở cửa an toàn mới chia / dàn lại mẻ. Chạy bước được sách máy cho phép; tốc độ vắt vẫn phải phù hợp nhãn đồ.');sources.push('spinHelp','drainHelp');
 }else{
  steps.push('Xem khu trọ có mất điện cùng lúc không; chờ người quản lý xác nhận điện đã ổn.','Điện trở lại: làm theo sách máy về tiếp tục / huỷ chu trình; không mặc định máy đã giặt xong.');sources.push('door');
 }
 steps.push(input.owner==='shared'?'Máy chung: ghi lại hiện tượng, mã hiển thị và báo quản lý trước khi thử thao tác ngoài nội quy.':'Không hết sau phần kiểm tra người dùng được phép: ghi hiện tượng, mã máy và nhờ kỹ thuật.');
 return {title:'Kiểm tra bên ngoài, báo rõ hiện tượng',steps,avoid:'Mã lỗi tuỳ hãng và đời máy. Không tự tháo máy, mở lọc đang có nước nóng hoặc phá khoá cửa.',sources,next:'machine',nextLabel:'Xem cách chăm máy theo loại',backup:false,tone:'hint'};
}
export function laundryRescueMessage(input:LaundryRescueInput){
 const symptom=RESCUE_SYMPTOMS.find(([id])=>id===input.symptom)?.[1]||'Chưa xác định hiện tượng';
 const water=RESCUE_WATER.find(([id])=>id===input.water)?.[1]||'Chưa kiểm tra mực nước';
 return [`Mình cần hỗ trợ ${input.owner==='shared'?'máy giặt dùng chung':'máy giặt'}.`,input.model.trim()?'Mã máy / vị trí: '+input.model.trim().slice(0,80)+'.':'',`Hiện tượng: ${symptom.toLowerCase()}.`,input.code.trim()?'Mã hiển thị mình đọc được: '+input.code.trim().slice(0,30)+'.':'',`Trong lồng: ${water.toLowerCase()}.`,input.risk==='hazard'?'Có mùi khét / tóe điện / nước gần điện theo phần mình vừa chọn; nhờ xử lý an toàn trước.':input.risk==='unsure'?'Mình chưa kiểm tra an toàn được.':'',input.notes.trim()?'Mình ghi nhận thêm: '+input.notes.trim().slice(0,300):'','Nhờ hướng dẫn theo đúng mã máy và xác nhận bước nào mình được phép làm.'].filter(Boolean).join('\n');
}

export type LaundryCompareInput={cycles:string;washRate:string;dryTotal:string;detergent:string;sharedOther:string;shopTotal:string;shopOther:string;sharedMinutes:string;shopMinutes:string;matched:boolean};
export const emptyLaundryComparison=():LaundryCompareInput=>({cycles:'',washRate:'',dryTotal:'',detergent:'',sharedOther:'',shopTotal:'',shopOther:'',sharedMinutes:'',shopMinutes:'',matched:false});
const amount=(raw:string)=>/^\d{1,10}$/.test(raw.trim())&&Number(raw.trim())<=1_000_000_000?Number(raw.trim()):null;
const minutes=(raw:string)=>/^\d{1,4}$/.test(raw.trim())&&Number(raw.trim())<=1440?Number(raw.trim()):null;
export function laundryComparison(input:LaundryCompareInput){
 const cycles=/^\d{1,2}$/.test(input.cycles.trim())&&Number(input.cycles)>=1&&Number(input.cycles)<=20?Number(input.cycles):null;
 const rate=amount(input.washRate),dry=amount(input.dryTotal),detergent=amount(input.detergent),sharedOther=amount(input.sharedOther),shop=amount(input.shopTotal),shopOther=amount(input.shopOther);
 const sharedTotal=cycles!==null&&rate!==null&&dry!==null&&detergent!==null&&sharedOther!==null?cycles*rate+dry+detergent+sharedOther:null;
 const shopTotal=shop!==null&&shopOther!==null?shop+shopOther:null;
 const ready=input.matched===true&&sharedTotal!==null&&shopTotal!==null;
 const aMinutes=input.sharedMinutes.trim()===''?null:minutes(input.sharedMinutes),bMinutes=input.shopMinutes.trim()===''?null:minutes(input.shopMinutes);
 return {cycles,rate,dry,detergent,sharedOther,shop,shopOther,sharedTotal,shopTotal,ready,difference:ready?Math.abs(sharedTotal!-shopTotal!):null,cheaper:ready?sharedTotal!<shopTotal!?'shared' as const:sharedTotal!>shopTotal!?'shop' as const:'same' as const:null,sharedMinutes:aMinutes,shopMinutes:bMinutes,timeDifference:aMinutes!==null&&bMinutes!==null?Math.abs(aMinutes-bMinutes):null,timeInvalid:input.sharedMinutes.trim()!==''&&aMinutes===null||input.shopMinutes.trim()!==''&&bMinutes===null};
}

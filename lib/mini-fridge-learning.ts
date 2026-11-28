import {fridgeBusy,fridgeLesson,fridgeStep,type FridgeState} from './mini-fridge-state.ts';
export const FRIDGE_SOURCES={
 cold:{name:'FDA · Nhiệt độ & bảo quản',url:'https://www.fda.gov/consumers/consumer-updates/are-you-storing-food-safely'},
 layout:{name:'Safefood · Xếp đồ trong tủ',url:'https://www.safefood.net/food-safety/storing-food-safely/storing-food-fridge'},
 rice:{name:'FSA · Bảo quản cơm đã nấu',url:'https://www.gov.uk/government/publications/home-food-fact-checker/home-food-fact-checker#rice'},
 produce:{name:'FDA · Rau củ đã cắt',url:'https://www.fda.gov/food/buy-store-serve-safe-food/selecting-and-serving-produce-safely'},
 clean:{name:'FoodSafety.gov · Tách sống/chín',url:'https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety'},
 thaw:{name:'FSA · Làm lạnh & rã đông',url:'https://www.gov.uk/government/publications/how-to-chill-freeze-and-defrost-food-safely/how-to-chill-freeze-and-defrost-food-safely'},
};
export type FridgeTopic='overview'|'raw'|'rice'|'greens'|'temperature'|'freezer'|'air'|'first';
export type FridgeMarker={target:string;label:string;action:string|null};
type FridgeAction={label:string;event:string};
type FridgeFlow={instruction:string;next:FridgeAction|null;marker:FridgeMarker|null};
export const FRIDGE_TOPICS:{id:FridgeTopic;name:string;icon:string}[]=[
 {id:'raw',name:'Cất cá tránh rò nước',icon:'fish'},{id:'rice',name:'Cất cơm sau bữa',icon:'rice'},{id:'greens',name:'Giữ riêng rau cắt',icon:'leaf'},
 {id:'temperature',name:'Kiểm tra tủ đủ lạnh',icon:'thermometer'},{id:'freezer',name:'Rã đông đúng chỗ',icon:'snowflake'},{id:'air',name:'Xếp tủ thoáng hơn',icon:'wind'},
];
type FridgeTip={title:string;instruction:string;body:string;apply:string;checks:[string,string,string];source:keyof typeof FRIDGE_SOURCES;target:string;label:string};
const tips:Record<FridgeTopic,FridgeTip>={
 overview:{title:'Cất riêng đồ sống, dễ tìm đồ chín',instruction:'Mở ngăn mát, thử đậy hộp cá rồi chọn đúng kệ để cất.',body:'Đồ sống được cất trong hộp chống rò ở kệ thấp, dưới rau và đồ đã nấu.',apply:'Đồ mẫu giúp tập cách xếp; thực phẩm và nhiệt độ thật cần kiểm tra riêng.',checks:['Xem nhãn bảo quản của từng món.','Tách đồ sống, rau đã cắt và đồ chín.','Đậy hộp, xếp thoáng rồi đóng cửa tủ.'],source:'layout',target:'door',label:'Mở ngăn mát'},
 raw:{title:'Cất cá tránh rò nước sang món khác',instruction:'Thử đậy kín hộp cá, rồi cất vào khay đồ sống ở dưới.',body:'Hộp chống rò và khay hứng giúp giữ nước cá sống riêng, không chảy xuống rau hoặc đồ đã nấu.',apply:'Nếu có nước rỉ, vệ sinh ngay chỗ bị dây bẩn; không chỉ chuyển hộp sang ngăn khác.',checks:['Dùng hộp sạch, kín và chống rò.','Đặt ở kệ thấp, dưới rau và đồ chín.','Giữ riêng khay và dụng cụ của đồ sống.'],source:'layout',target:'fish',label:'Hộp cá mẫu'},
 rice:{title:'Cất cơm sau bữa, tránh để quên ngoài',instruction:'Chọn cách cất cơm, rồi đặt hộp mẫu vào kệ đồ chín.',body:'Chia phần nhỏ, làm nguội nhanh rồi cất lạnh. FSA khuyên lý tưởng trong 1 giờ; dùng trong 24 giờ nếu bảo quản đúng.',apply:'Cơm để ngoài lâu không trở nên an toàn chỉ nhờ hâm lại. Mô hình không đánh giá cơm thật.',checks:['Chia cơm vào hộp nông, làm nguội nhanh.','Cất lạnh sớm, ghi giờ nấu và giờ cất.','Hâm nóng đều, bốc hơi khắp món; không hâm lại quá một lần.'],source:'rice',target:'rice-a',label:'Hộp cơm A'},
 greens:{title:'Giữ rau đã cắt riêng với cá sống',instruction:'Chạm hộp rau để xem vị trí phía trên khay cá.',body:'Rau đã sơ chế trong ví dụ được cất lạnh trong hộp sạch, có nắp và tách khỏi thịt cá sống.',apply:'Mỗi loại rau củ có cách bảo quản riêng; không cần rửa hoặc cắt tất cả trước khi cất.',checks:['Xem hướng dẫn trên gói rau đã cắt.','Dùng hộp sạch, có nắp.','Cất riêng, phía trên đồ sống chống rò.'],source:'produce',target:'greens',label:'Rau đã sơ chế'},
 temperature:{title:'Kiểm tra tủ có đủ lạnh để cất đồ',instruction:'Mở tủ và đọc nhiệt kế mẫu; đừng suy °C từ số trên núm.',body:'Ngăn mát tham khảo 4°C trở xuống. Dùng nhiệt kế tủ lạnh để kiểm tra; mức số trên núm không phải °C.',apply:'Số đo trên mô hình là số mẫu, không phải nhiệt độ tủ ở nhà bạn.',checks:['Đọc nhiệt kế trong tủ thật.','Đối chiếu mốc tham khảo và hướng dẫn máy.','Nếu chỉnh núm, chờ ổn định rồi đo lại.'],source:'cold',target:'thermometer',label:'Nhiệt kế mẫu'},
 freezer:{title:'Rã đông trong ngăn mát, giữ riêng nước rỉ',instruction:'Xem ngăn đông, rồi thử chọn chỗ đặt hộp cá rã đông.',body:'Ngăn đông tham khảo −18°C trở xuống. Đông lạnh không diệt hết vi khuẩn.',apply:'Không rã đông trên bàn bếp. Thao tác đặt hộp chỉ minh hoạ vị trí, không làm cá tan đá ngay.',checks:['Đọc hướng dẫn rã đông trên nhãn.','Đặt hộp chống rò ở kệ thấp ngăn mát.','Dành đủ thời gian, tuỳ kích thước thực phẩm.'],source:'thaw',target:'freezer',label:'Ngăn đông'},
 air:{title:'Xếp thoáng để khí lạnh lưu thông',instruction:'Mở tủ, quan sát khoảng trống và cửa gió phía sau.',body:'Đừng nhét kín tủ hoặc ép hộp sát cửa gió. Chừa khoảng theo hướng dẫn của máy.',apply:'Vặn lạnh hơn không thay cho việc xếp thoáng; lượng đồ nên phù hợp sức chứa của tủ.',checks:['Chừa đường cho khí lạnh đi qua.','Không ép hộp vào cửa gió.','Xem khoảng cách cần chừa trong hướng dẫn máy.'],source:'cold',target:'air',label:'Cửa gió phía sau'},
 first:{title:'Chọn món cần dùng trước, bớt bỏ quên',instruction:'Xem nhãn hai hộp cơm, rồi lấy hộp A đã cất trước.',body:'Hộp A được cất trước hộp B. Ưu tiên dùng trước chỉ sau khi kiểm tra điều kiện bảo quản.',apply:'Nhãn “cất trước” không chứng minh món còn an toàn. Ghi thêm người sở hữu nếu dùng tủ chung.',checks:['Kiểm tra hạn dùng và cách món đã được bảo quản.','Ghi ngày, giờ cất để dễ theo dõi.','Đặt món cần dùng trước ở chỗ dễ thấy.'],source:'layout',target:'rice-a',label:'Hộp A · Cất trước'},
};
export function topicForFridgeAction(event:string,current:FridgeTopic):FridgeTopic{
 if(event==='freezer')return 'freezer';if(event==='dial'||event==='thermometer')return 'temperature';
 if(event.includes('fish')||event==='cover'||event==='place:raw')return 'raw';if(event.includes('rice'))return 'rice';if(event.includes('greens')||event==='place:produce')return 'greens';return current;
}
const takeaways:Record<string,string>={
 store:'Hộp kín, đồ sống đặt thấp, rau và đồ chín phía trên.',
 first:'Ghi ngày giờ cất; kiểm tra cách bảo quản trước khi chọn món dùng trước.',
 temperature:'Đọc nhiệt kế; nếu chỉnh núm, chờ nhiệt độ ổn định rồi đo lại.',
 rice:'Chia phần nông, làm nguội nhanh và cất lạnh sớm; đừng chờ cả nồi qua đêm.',
 freeze:'Rã đông trong ngăn mát, dùng hộp chống rò ở kệ thấp.',
};
function markerForAction(s:FridgeState,event:string):FridgeMarker|null{
 if(event==='door')return {target:'door',label:s.target?'Đóng ngăn mát':'Mở ngăn mát',action:event};
 if(event==='freezer')return {target:'freezer',label:s.freezerTarget?'Đóng ngăn đông':'Mở ngăn đông',action:event};
 if(event==='thermometer'||event==='dial')return {target:event,label:event==='dial'?'Núm cài đặt':'Nhiệt kế mẫu',action:event};
 if(event.startsWith('place:')){const zone=event.slice(6);return {target:'zone:'+zone,label:zone==='raw'?'Khay đồ sống ở dưới':zone==='upper'?'Kệ đồ chín':'Kệ rau trong hộp',action:event};}
 const id=event.startsWith('select:')?event.slice(7):s.selected,item=s.items.find(i=>i.id===id);
 if(!item)return null;
 if(event==='cover')return {target:'lid:'+id,label:'Nắp hộp '+item.name.toLowerCase(),action:'lid:'+id};
 if(event==='take'||event.startsWith('select:'))return {target:id,label:(event==='take'?'Lấy ':'Chọn ')+item.name,action:event};
 return null;
}
function explorationFlow(s:FridgeState,topic:FridgeTopic):FridgeFlow{
 const action=(instruction:string,label:string,event:string):FridgeFlow=>({instruction,next:{label,event},marker:markerForAction(s,event)});
 if(topic==='rice')return action('Chọn cách cất cơm, rồi thử đặt hộp mẫu ở kệ đồ chín.','Thử cất cơm sau bữa','lesson:rice');
 if(topic==='first')return action('Thử đọc nhãn để chọn món cần dùng trước.','Thử chọn hộp cất trước','lesson:first');
 if(topic==='freezer')return s.freezer===0?action('Mở ngăn đông để phân biệt với chỗ đặt hộp rã đông.','Mở ngăn đông để xem','freezer'):{instruction:'Ngăn đông không diệt hết vi khuẩn. Tiếp theo, thử chỗ rã đông trong ngăn mát.',next:{label:'Thử chỗ rã đông',event:'lesson:freeze'},marker:{target:'ice',label:'Bên trong ngăn đông',action:null}};
 if(s.door!==1)return action('Mở ngăn mát để nhìn rõ vị trí và thực hành với đồ mẫu.','Mở ngăn mát để thử','door');
 if(topic==='temperature')return !s.readTemperature?action('Chạm nhiệt kế để đọc số đo mẫu; số trên núm không phải °C.','Đọc nhiệt kế mẫu','thermometer'):{instruction:`Nhiệt kế mẫu chỉ ${s.temperature}°C. Thử thêm tình huống 6°C để biết cách kiểm tra và điều chỉnh.`,next:{label:'Thử khi tủ chưa đủ lạnh',event:'lesson:temperature'},marker:{target:'thermometer',label:'Nhiệt kế mẫu',action:null}};
 if(topic==='greens'){
  const item=s.items.find(i=>i.id==='greens');
  if(item&&s.selected!==item.id)return action('Chọn hộp rau đã sơ chế để xem chỗ cất riêng với cá sống.','Chọn hộp rau để xem','select:'+item.id);
  if(item?.place==='counter')return action('Cất hộp rau có nắp vào kệ rau, phía trên khay cá sống.','Cất hộp rau vào kệ','place:produce');
  return {instruction:'Hộp rau nằm phía trên khay cá sống, tách khỏi nước rỉ. Bạn có thể thử xếp cả ba món.',next:{label:'Thử xếp rau cùng đồ đi chợ',event:'lesson:store'},marker:{target:'greens',label:'Rau đã sơ chế',action:null}};
 }
 if(topic==='air')return {instruction:'Quan sát khoảng trống và cửa gió phía sau. Tránh ép hộp sát cửa gió khi xếp đồ.',next:{label:'Thử xếp ba món vào tủ',event:'lesson:store'},marker:{target:'air',label:'Chừa đường cho khí lạnh',action:null}};
 const fish=s.items.find(i=>i.id==='fish');
 if(fish&&s.selected!==fish.id)return action('Chọn hộp cá sống trước khi thử đậy hoặc cất hộp.','Chọn hộp cá mẫu','select:fish');
 if(fish&&!fish.covered)return action('Đậy kín hộp cá trước khi cất để giữ riêng nước từ đồ sống.','Thử đậy kín hộp cá','cover');
 if(fish?.place==='counter')return action('Đặt hộp cá đã đậy vào khay thấp, dưới rau và đồ chín.','Cất vào khay dưới','place:raw');
 return {instruction:'Hộp cá mẫu đã ở khay thấp, riêng với rau và đồ chín. Thử thêm cách xếp đủ ba món.',next:{label:'Thử xếp đồ sống và chín',event:'lesson:store'},marker:{target:'zone:raw',label:'Khay riêng cho đồ sống',action:null}};
}
export function fridgeLearningGuide(s:FridgeState,requested:FridgeTopic='overview'){
 const lesson=fridgeLesson(s),step=fridgeStep(s),event=step?.event||'';
 let topic=requested;
 if(lesson){
  if(lesson.id==='first')topic='first';else if(lesson.id==='rice')topic='rice';else if(lesson.id==='temperature')topic='temperature';else if(event.startsWith('freezer:')||event==='answer:freeze')topic='freezer';else if(event.includes('fish')||event==='answer:thaw')topic='raw';else if(event.includes('greens'))topic='greens';else if(event.includes('rice'))topic='rice';else topic=lesson.id==='freeze'?'freezer':'overview';
 }
 const tip=tips[topic];let marker:FridgeMarker|null={target:tip.target,label:tip.label,action:null};
 let instruction=s.done?lesson?.result||tip.instruction:step?.prompt||tip.instruction,next:FridgeAction|null=null;
 if(lesson&&event==='answer:freeze'&&s.freezer>.95)marker={target:'ice',label:'Bên trong ngăn đông',action:null};
 if(!lesson)({instruction,next,marker}=explorationFlow(s,topic));
 else if(!s.done){
  next=fridgeNextAction(s);
  if(next){
   marker=markerForAction(s,next.event)||marker;
   if(next.event==='door'&&!event.startsWith('door:'))instruction='Mở lại ngăn mát để tiếp tục bước đang làm.';
   else if(next.event.startsWith('select:')&&next.event!==event)instruction=next.label+' trước, rồi tiếp tục thao tác đang được hướng dẫn.';
  }
 }
 if(fridgeBusy(s)){
  next=null;
  if(s.lid){instruction='Đợi nắp khép vào hộp rồi tiếp tục.';marker={target:'lid:'+s.lid.id,label:'Nắp đang khép',action:null};}
  else if(s.flight){instruction=s.flight.to==='counter'?'Đợi hộp ra bàn rồi tiếp tục.':'Đợi hộp vào đúng kệ rồi tiếp tục.';marker={target:s.flight.id,label:'Hộp đang di chuyển',action:null};}
  else{const freezer=s.freezer!==s.freezerTarget;instruction=freezer?'Đợi ngăn đông mở hoặc đóng xong rồi tiếp tục.':'Đợi cửa ngăn mát mở hoặc đóng xong rồi tiếp tục.';marker={target:freezer?'freezer':'door',label:'Cửa đang chuyển động',action:null};}
 }
 return {...tip,instruction,next,outcome:lesson?.title||tip.title,takeaway:s.done&&lesson?takeaways[lesson.id]||'':null,topic,source:FRIDGE_SOURCES[tip.source],marker:s.done?null:marker};
}
export function fridgeNextAction(s:FridgeState):FridgeAction|null{
 const expected=fridgeStep(s)?.event;if(!expected||fridgeBusy(s)||expected.startsWith('answer:'))return null;
 if(expected.startsWith('freezer:'))return {label:expected.endsWith('open')?'Mở ngăn đông':'Đóng ngăn đông',event:'freezer'};
 if(expected.startsWith('door:'))return {label:expected.endsWith('open')?'Mở tủ mẫu':'Đóng tủ mẫu',event:'door'};
 if(s.door!==1)return {label:'Mở lại tủ mẫu',event:'door'};
 const id=expected.split(':')[1],item=s.items.find(i=>i.id===id);
 if(item&&(s.selected!==id||expected.startsWith('select:')))return {label:'Chọn '+item.name,event:'select:'+id};
 if(expected.startsWith('cover:'))return {label:'Đậy kín hộp cá',event:'cover'};
 if(expected.startsWith('place:'))return {label:'Cất vào '+({raw:'khay đồ sống',upper:'kệ đồ chín',produce:'ngăn rau'}[expected.split(':')[2]]||'ngăn'),event:'place:'+expected.split(':')[2]};
 if(expected.startsWith('take:'))return {label:'Lấy hộp A ra bàn',event:'take'};
 if(expected==='dial')return {label:'Thử núm chỉnh',event:'dial'};
 if(expected==='thermometer')return {label:'Đọc nhiệt kế mẫu',event:'thermometer'};return null;
}

export type FridgeZone='upper'|'raw'|'produce';
export type FridgeFood={id:string;name:string;kind:'fish'|'rice'|'greens';place:FridgeZone|'counter';covered:boolean;label:string};
type Step={event:string;prompt:string;why:string};
export const FRIDGE_ZONES:{id:FridgeZone;name:string;note:string}[]=[
 {id:'upper',name:'Kệ đồ chín',note:'Hộp đồ ăn đã nấu'},
 {id:'raw',name:'Khay đồ sống',note:'Kệ thấp · hộp chống rò'},
 {id:'produce',name:'Kệ rau',note:'Rau cắt · hộp sạch, có nắp'},
];
export const FRIDGE_LESSONS:{id:string;title:string;summary:string;result:string;done:string;steps:Step[]}[]=[
 {id:'store',title:'Xếp riêng đồ sống và chín',summary:'Cá đặt thấp, rau và cơm ở phía trên.',result:'Bạn đã thử đậy hộp, tách ba món và đóng tủ mẫu.',done:'Bạn đã cất ba món mẫu. Khi dùng tủ thật, xem nhãn và thiết kế ngăn; tách đồ sống, đậy kín và chừa khoảng cho khí lạnh lưu thông.',steps:[
  {event:'door:open',prompt:'Chạm tay nắm ngăn mát bên dưới để mở tủ.',why:'Ngăn mát mở xong mới thao tác với các món bên trong.'},
  {event:'select:fish',prompt:'Chọn hộp cá sống trên bàn nhỏ.',why:'Cá đang ở trong hộp mẫu nhưng chưa có nắp kín.'},
  {event:'cover:fish',prompt:'Đậy kín hộp cá trước khi cất.',why:'Hộp kín giúp giữ nước từ đồ sống không dây sang món khác.'},
  {event:'place:fish:raw',prompt:'Chọn khay riêng cho đồ sống.',why:'Đồ sống ở kệ thấp, trong hộp chống rò và khay hứng; tránh nước rỉ xuống rau hoặc đồ chín.'},
  {event:'select:greens',prompt:'Chọn hộp rau đã sơ chế trên bàn.',why:'Rau đã cắt trong ví dụ được cất lạnh trong hộp có nắp.'},
  {event:'place:greens:produce',prompt:'Đặt hộp rau vào kệ rau của tủ mẫu.',why:'Hộp rau nằm phía trên khay cá sống, tách khỏi nước rỉ.'},
  {event:'select:rice-a',prompt:'Chọn hộp cơm chín còn trên bàn.',why:'Cơm mẫu đã có nắp. Với cơm thật, chia phần nhỏ để làm nguội nhanh rồi cất lạnh sớm.'},
  {event:'place:rice-a:upper',prompt:'Cất hộp cơm ở kệ đồ chín.',why:'Đồ đã nấu nằm riêng với hộp cá sống có nắp.'},
  {event:'door:closed',prompt:'Đóng cửa tủ sau khi cất xong.',why:'Đã hoàn tất lượt cất ba món mẫu.'},
 ]},
 {id:'first',title:'Chọn món cần dùng trước',summary:'Đọc nhãn để bớt bỏ quên đồ đã cất.',result:'Bạn đã thử đọc nhãn và lấy hộp cất trước trong tủ mẫu.',done:'Bạn đã thử lấy hộp cất trước. Thứ tự cất chỉ giúp sắp xếp; ngày ghi và hình minh hoạ không xác nhận món thật còn an toàn.',steps:[
  {event:'door:open',prompt:'Mở tủ để xem hai hộp cơm mẫu.',why:'Bài này giả định cả hai hộp đã được kiểm tra phù hợp để dùng.'},
  {event:'select:rice-a',prompt:'Chọn hộp A có nhãn “Cất trước”.',why:'Trong tình huống mẫu, chọn hộp cất trước để dùng trước.'},
  {event:'take:rice-a',prompt:'Lấy hộp A ra và quan sát đường đi.',why:'Hộp đã ra bàn. Lấy trên mô hình không đánh dấu đã ăn trong ứng dụng.'},
  {event:'door:closed',prompt:'Đóng tủ, giữ hộp B ở lại.',why:'Hộp B vẫn nằm trên kệ; không tự tạo hay xoá món nào.'},
 ]},
 {id:'temperature',title:'Kiểm tra tủ đủ lạnh',summary:'Phân biệt số đo °C với mức trên núm.',result:'Bạn đã thử đọc số đo mẫu; với tủ thật, chỉnh theo hướng dẫn rồi đo lại.',done:'Hãy đọc nhiệt kế tủ lạnh, đối chiếu hướng dẫn máy và đo lại sau khi điều chỉnh. Mốc tham khảo cho ngăn mát: 4°C trở xuống.',steps:[
  {event:'door:open',prompt:'Mở cửa, tìm núm chỉnh và nhiệt kế bên trong.',why:'Hai bộ phận này thể hiện hai thông tin khác nhau.'},
  {event:'dial',prompt:'Chạm núm để thử đổi một mức cài đặt.',why:'Con số trên núm là mức cài đặt của máy mẫu, không phải số °C.'},
  {event:'thermometer',prompt:'Chạm nhiệt kế để đọc số đo mẫu.',why:'Nhiệt kế mẫu đang chỉ 6°C, cao hơn mốc ngăn mát 4°C trở xuống.'},
  {event:'answer:measure',prompt:'Bạn sẽ dựa vào đâu để kiểm tra độ lạnh?',why:'Dùng nhiệt kế và hướng dẫn của tủ; xoay núm không chứng minh tủ đã lạnh ngay.'},
 ]},
 {id:'rice',title:'Cất cơm sau bữa',summary:'Chia phần, cất sớm và ghi giờ.',result:'Bạn đã chọn cách cất cơm sớm và đặt hộp mẫu riêng với đồ sống.',done:'Chia cơm thành phần nhỏ, làm nguội nhanh và cất lạnh sớm. FSA khuyên lý tưởng trong 1 giờ, dùng trong 24 giờ khi bảo quản đúng; hâm nóng đều và không hâm lại nhiều lần.',steps:[
  {event:'door:open',prompt:'Mở ngăn mát để tìm kệ đồ chín.',why:'Cơm đã nấu cần được tách khỏi thịt cá sống.'},
  {event:'select:rice-a',prompt:'Chọn hộp cơm A trên bàn.',why:'Đây là phần cơm mẫu đã chia vào hộp; mô hình không làm nguội cơm thật.'},
  {event:'answer:cool',prompt:'Còn cơm sau bữa, bạn cất thế nào?',why:'Chia phần nhỏ trong hộp nông giúp làm nguội nhanh; không để cả nồi chờ qua đêm.'},
  {event:'place:rice-a:upper',prompt:'Cất hộp cơm mẫu lên kệ đồ chín.',why:'Hộp mẫu đã vào kệ. Với cơm thật, ghi giờ nấu/cất để theo dõi.'},
  {event:'door:closed',prompt:'Đóng ngăn mát sau khi cất.',why:'Không phải cơm để ngoài lâu cứ hâm lại là dùng được.'},
 ]},
 {id:'freeze',title:'Chọn chỗ rã đông',summary:'Giữ cá trong ngăn mát, có hộp chống rò.',result:'Bạn đã chọn ngăn mát và khay thấp để thử đặt hộp cá mẫu.',done:'Ngăn đông tham khảo −18°C trở xuống. Khi rã đông trong ngăn mát, dùng hộp chống rò ở kệ thấp. Hộp cá chỉ minh hoạ vị trí; thao tác này không làm cá tan đá tức thì.',steps:[
  {event:'freezer:open',prompt:'Chạm tay nắm trên để mở ngăn đông.',why:'Đây là ngăn đông riêng, không phải kệ lạnh hơn trong ngăn mát.'},
  {event:'answer:freeze',prompt:'Đông lạnh có diệt hết vi khuẩn không?',why:'Đông lạnh không loại bỏ hết vi khuẩn; vẫn cần bảo quản và nấu đúng cách.'},
  {event:'freezer:closed',prompt:'Đóng ngăn đông trước khi thử chỗ rã đông.',why:'Không để cửa đông mở trong lúc chuẩn bị món khác.'},
  {event:'door:open',prompt:'Mở ngăn mát để thử chỗ đặt hộp rã đông.',why:'Rã đông trong ngăn mát giữ thực phẩm lạnh hơn so với để trên bàn.'},
  {event:'select:fish',prompt:'Chọn hộp cá mẫu trên bàn.',why:'Hộp có nắp và khay hứng giúp giữ riêng nước rỉ.'},
  {event:'answer:thaw',prompt:'Với một phần cá đông lạnh, bạn sẽ chọn đâu?',why:'Chọn ngăn mát, đặt trong hộp chống rò ở kệ thấp; không rã đông trên bàn bếp.'},
  {event:'place:fish:raw',prompt:'Đặt hộp mẫu vào khay đồ sống ở dưới.',why:'Chỉ minh hoạ chỗ đặt. Ngoài đời cần đủ thời gian rã đông, tuỳ kích thước món.'},
  {event:'door:closed',prompt:'Đóng ngăn mát để kết thúc lượt thử.',why:'Bề ngoài mềm hay còn lạnh không thay thế việc bảo quản đúng.'},
 ]},
];
export const FRIDGE_QUESTIONS:Record<string,{options:{event:string;label:string}[];wrong:string}>= {
 'answer:measure':{options:[{event:'answer:dial',label:'Nhìn số trên núm'},{event:'answer:measure',label:'Đọc nhiệt kế, đối chiếu máy'}],wrong:'Số trên núm là mức cài đặt, không phải số đo °C. Hãy chọn cách đọc nhiệt kế.'},
 'answer:cool':{options:[{event:'answer:overnight',label:'Để cả nồi nguội qua đêm'},{event:'answer:cool',label:'Chia hộp nông, cất lạnh sớm'}],wrong:'Để cơm ngoài lâu làm tăng rủi ro. Chia phần nhỏ để làm nguội nhanh, rồi cất lạnh sớm.'},
 'answer:freeze':{options:[{event:'answer:sterile',label:'Có, đông lạnh là diệt sạch'},{event:'answer:freeze',label:'Không, vẫn phải xử lý đúng'}],wrong:'Ngăn đông không tiệt trùng thực phẩm. Lạnh đông không diệt hết vi khuẩn.'},
 'answer:thaw':{options:[{event:'answer:counter',label:'Để trên bàn đến khi mềm'},{event:'answer:thaw',label:'Hộp chống rò trong ngăn mát'}],wrong:'Không rã đông trên bàn bếp. Chọn ngăn mát và giữ nước rỉ trong hộp hoặc khay.'},
};
export type FridgeState={door:number;target:0|1;freezer:number;freezerTarget:0|1;items:FridgeFood[];selected:string;dial:number;temperature:number;readTemperature:boolean;flight:null|{id:string;from:FridgeFood['place'];to:FridgeFood['place'];progress:number};lid:null|{id:string;progress:number};lesson:string|null;step:number;done:boolean;feedback:string};
export const fridgeLesson=(s:FridgeState)=>FRIDGE_LESSONS.find(l=>l.id===s.lesson)||null;
export const fridgeStep=(s:FridgeState)=>s.done?null:fridgeLesson(s)?.steps[s.step]||null;
export const fridgeBusy=(s:FridgeState)=>s.door!==s.target||s.freezer!==s.freezerTarget||!!s.flight||!!s.lid;
export function createMiniFridge(lesson:string|null=null):FridgeState{
 const id=FRIDGE_LESSONS.some(l=>l.id===lesson)?lesson:null;
 const items:FridgeFood[]=[
  {id:'fish',name:'Cá sống',kind:'fish',place:'raw',covered:true,label:'Hộp riêng'},
  {id:'rice-a',name:'Hộp cơm A',kind:'rice',place:'upper',covered:true,label:'Cất trước'},
  {id:'rice-b',name:'Hộp cơm B',kind:'rice',place:'upper',covered:true,label:'Cất sau'},
  {id:'greens',name:'Rau đã sơ chế',kind:'greens',place:'produce',covered:true,label:'Đã có nắp'},
 ];
 if(id==='store'){items.splice(2,1);items.forEach(i=>{i.place='counter';});items[0].covered=false;}
 else if(id==='rice'){items[1].place='counter';}
 else if(id==='freeze'){items[0].place='counter';}
 else if(!id){items[0].place='counter';items[0].covered=false;items[2].place='counter';}
 return {door:0,target:0,freezer:0,freezerTarget:0,items,selected:items[0].id,dial:3,temperature:id==='temperature'?6:3,readTemperature:false,flight:null,lid:null,lesson:id,step:0,done:false,feedback:''};
}
function explain(s:FridgeState,feedback:string):FridgeState{return {...s,feedback};}
function observed(s:FridgeState,event:string):FridgeState{
 const lesson=fridgeLesson(s),step=fridgeStep(s);if(!lesson||!step||step.event!==event)return s;
 const done=s.step===lesson.steps.length-1;
 return {...s,step:done?s.step:s.step+1,done,feedback:step.why};
}
function allowed(s:FridgeState,event:string){return !fridgeStep(s)||fridgeStep(s)!.event===event;}
export function miniFridgeAction(s:FridgeState,event:string):FridgeState{
 if(event==='freezer'){
  if(s.lid||s.flight)return explain(s,'Đợi hộp hoặc nắp tới nơi rồi mở ngăn đông nhé.');
  return {...s,freezerTarget:s.freezerTarget?0:1,feedback:s.freezerTarget?'Ngăn đông đang đóng lại.':'Ngăn đông đang mở. Khay đá là vật mẫu minh hoạ; các hộp cá, cơm và rau vẫn ở ngăn mát.'};
 }
 if(event==='door'){
  if(s.lid)return explain(s,'Đợi nắp hộp khép xong rồi đóng cửa nhé.');
  if(s.flight)return explain(s,'Đợi hộp đang di chuyển tới nơi rồi đóng cửa nhé.');
  return {...s,target:s.target===1?0:1,feedback:s.target?'Cửa đang đóng lại.':'Cửa đang mở. Các món đều là đồ mẫu để thực hành.'};
 }
 if(event.startsWith('select:')){
  if(s.lid)return explain(s,'Đợi nắp hộp khép xong rồi chọn món tiếp theo.');
  if(s.flight)return explain(s,'Đợi hộp đang di chuyển tới nơi rồi chọn món tiếp theo.');
  const id=event.slice(7),item=s.items.find(i=>i.id===id);if(!item)return s;
  if(item.place!=='counter'&&s.door<1)return explain(s,'Mở cửa tủ xong để chọn món bên trong.');
  const next=observed({...s,selected:id},event);if(next.step!==s.step||next.done!==s.done)return next;
  const expected=fridgeStep(s)?.event,required=expected?.split(':')[1];
  return explain(next,required&&s.items.some(i=>i.id===required)&&required!==id?'Lượt này hãy chọn '+s.items.find(i=>i.id===required)!.name+'.':'Đã chọn '+item.name+' · '+item.label.toLowerCase()+'.');
 }
 if(fridgeBusy(s))return explain(s,s.lid?'Đợi nắp hộp khép xong rồi thử tiếp nhé.':'Đợi cửa hoặc hộp di chuyển xong rồi thử tiếp nhé.');
 if(event.startsWith('answer:')){const expected=fridgeStep(s)?.event,question=expected?FRIDGE_QUESTIONS[expected]:null;if(!question)return s;return event===expected?observed(s,event):explain(s,question.wrong);}
 if(s.door!==1)return explain(s,'Mở cửa tủ trước để nhìn rõ thao tác nhé.');
 if(event==='dial'){
  if(!allowed(s,event))return explain(s,'Hãy thử thao tác đang được hướng dẫn trước nhé.');
  return observed({...s,dial:s.dial%5+1,feedback:'Đã đổi mức cài đặt mẫu. Nhiệt độ không đổi ngay theo số trên núm.'},event);
 }
 if(event==='thermometer'){
  if(!allowed(s,event))return explain(s,'Hãy thử thao tác đang được hướng dẫn trước nhé.');
  return observed({...s,readTemperature:true,feedback:`Nhiệt kế mẫu: ${s.temperature}°C. Mốc tham khảo ngăn mát: 4°C trở xuống.`},event);
 }
 const item=s.items.find(i=>i.id===(event.startsWith('lid:')?event.slice(4):s.selected));if(!item)return s;
 if(event==='cover'||event.startsWith('lid:')){
  if(item.covered)return explain(s,'Hộp này đã có nắp kín trong mô hình.');
  if(!allowed(s,'cover:'+item.id))return explain(s,'Lượt này hãy chọn đúng món được nhắc trước khi đậy hộp.');
  if(item.place!=='counter')return explain(s,'Lấy hộp ra bàn để nhìn rõ thao tác đậy nắp.');
  return {...s,selected:item.id,lid:{id:item.id,progress:0},feedback:'Đang đưa nắp từ giá trên bàn vào hộp '+item.name.toLowerCase()+'…'};
 }
 if(event==='take'||event.startsWith('place:')){
  const to=event==='take'?'counter':event.slice(6) as FridgeZone;
  if(to!=='counter'&&!FRIDGE_ZONES.some(z=>z.id===to))return s;
  if(item.place===to)return explain(s,'Món đã ở vị trí này. Bạn có thể chọn “Lấy ra bàn”.');
  if(to!=='counter'&&!item.covered)return explain(s,'Đậy kín hộp '+item.name.toLowerCase()+' trước khi cất để giữ riêng thực phẩm.');
  const proper:Record<FridgeFood['kind'],FridgeZone>={fish:'raw',rice:'upper',greens:'produce'};
  if(to!=='counter'&&to!==proper[item.kind])return explain(s,item.kind==='fish'?'Hộp cá sống cần để riêng ở khay đồ sống trong tủ mẫu.':item.kind==='rice'?'Hộp cơm đã nấu có kệ riêng, tách khỏi đồ sống.':'Đặt hộp rau đã sơ chế ở ngăn rau của tủ mẫu.');
  const result=to==='counter'?'take:'+item.id:'place:'+item.id+':'+to;
  if(!allowed(s,result))return explain(s,'Lượt này hãy làm theo món và thao tác đang được chỉ dẫn.');
  return {...s,flight:{id:item.id,from:item.place,to,progress:0},feedback:to==='counter'?'Đang lấy hộp đã chọn ra bàn…':'Đang đưa hộp đã chọn vào ngăn…'};
 }
 return s;
}
export function advanceMiniFridge(s:FridgeState,seconds:number,settle=false):FridgeState{
 if(!fridgeBusy(s))return s;
 const dt=Math.max(0,Math.min(.1,Number.isFinite(seconds)?seconds:0));
 const door=settle?s.target:s.door<s.target?Math.min(s.target,s.door+dt*1.8):Math.max(s.target,s.door-dt*1.8);
 const freezer=settle?s.freezerTarget:s.freezer<s.freezerTarget?Math.min(s.freezerTarget,s.freezer+dt*1.8):Math.max(s.freezerTarget,s.freezer-dt*1.8);
 let next={...s,door,freezer};
 if(s.flight){
  const flight={...s.flight,progress:settle?1:Math.min(1,s.flight.progress+dt)};next={...next,flight};
  if(flight.progress===1){next={...next,flight:null,items:s.items.map(i=>i.id===flight.id?{...i,place:flight.to}:i),feedback:flight.to==='counter'?'Hộp đã ra bàn. Thử xong, bạn có thể cất lại.':'Hộp đã vào ngăn của tủ mẫu.'};next=observed(next,flight.to==='counter'?'take:'+flight.id:'place:'+flight.id+':'+flight.to);}
 }
 if(s.lid){
  const lid={...s.lid,progress:settle?1:Math.min(1,s.lid.progress+dt/0.8)};next={...next,lid};
  if(lid.progress===1){next={...next,lid:null,items:s.items.map(i=>i.id===lid.id?{...i,covered:true}:i),feedback:'Nắp đã khép kín hộp '+s.items.find(i=>i.id===lid.id)?.name.toLowerCase()+'.'};next=observed(next,'cover:'+lid.id);}
 }
 if(door===s.target)next=observed(next,door===1?'door:open':'door:closed');
 if(freezer===s.freezerTarget)next=observed(next,freezer===1?'freezer:open':'freezer:closed');
 return next;
}

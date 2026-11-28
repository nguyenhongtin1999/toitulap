import {cloneElement,isValidElement,type ReactElement} from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {LaundryStudio} from '../components/laundry-studio';
import {LaundryWorkspace,LaundryTimer,LAUNDRY_OPTIONS} from '../components/laundry-workspace';
import {LAUNDRY_SYMBOLS,LAUNDRY_STAINS,LAUNDRY_SOURCES} from '../content/laundry-catalog';
import {buildLaundryPlan,buildLaundryDryPlan,emptyLaundryInventory} from '../lib/laundry-tools';
let frame:any,renders=0,actions=0;const tasks:string[]=[],opened:string[]=[],durations:number[]=[];let toggles=0;
const text=(n:any):string=>n==null||typeof n==='boolean'?'':Array.isArray(n)?n.map(text).join(''):typeof n==='object'?text(n.props?.children):String(n);
const expand=(n:any):any=>{if(n==null||typeof n!=='object')return n;if(Array.isArray(n))return n.map(expand);if(typeof n.type==='function')return expand(n.type(n.props));if(!isValidElement(n))return n;const e=n as ReactElement<any>,children=expand(e.props.children);return cloneElement(e,{},...(Array.isArray(children)?children:[children]));};
const nodes=(n:any):any[]=>n==null||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)];
const button=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='button'&&(text(n).trim()===label||n.props['aria-label']===label||nodes(n).some(x=>x.type==='strong'&&text(x)===label)));assert.ok(found,label);return found;};
const click=(tree:any,label:string)=>{const b=button(tree,label);assert.notEqual(b.props.disabled,true,label+' disabled');b.props.onClick();actions++;};
const update=(index:number)=>{const found=frame.updates.findLast((u:any)=>u.index===index);assert.ok(found,'State '+index);return found.value;};
const field=(tree:any,label:string)=>{const parent=nodes(tree).find(n=>n.type==='label'&&text(n).startsWith(label));assert.ok(parent,label);const found=nodes(parent).find(n=>['select','input','textarea'].includes(n.type));assert.ok(found);return found;};
const change=(node:any,value:string)=>{node.props.onChange({target:{value}});actions++;};
const prepare=(values:Record<number,any>)=>{frame={state:0,values,current:{},updates:[]};(globalThis as any).__laundryHarness=frame;};
const finish=(element:any,dark=false)=>{const tree=expand(element),html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}>{tree}</div>);renders++;assert.doesNotMatch(html,/NaN|undefined|dangerouslySetInnerHTML/);return {tree,html};};
const render=(values:Record<number,any>={},dark=false)=>{prepare(values);return finish(LaundryStudio({tracking:<aside data-tracking-slot="optional"/>,onTask:t=>tasks.push(t),onOpen:id=>opened.push(id),timer:<div role="timer">00:35</div>}),dark);};
const planInput={fabric:'daily',label:'machine',color:'light',machine:'front'};
const dryInput={place:'room',weather:'wet',fabric:'normal',dryer:'unknown'};
for(const dark of [false,true]){
 let state=render({},dark);
 assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-feature').length,1);
 assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-story').length,2);
 assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-utility').length,3);
 assert.equal(nodes(state.tree).filter(n=>n.type==='img').length,10);
 assert.equal(new Set(nodes(state.tree).filter(n=>n.type==='img').map(n=>n.props.src)).size,10);
 assert.ok(state.html.indexOf('la-feature')<state.html.indexOf('data-tracking-slot'),'Tracking is below the original visual tools');
 assert.equal(nodes(state.tree).filter(n=>n.type==='input'&&n.props.type==='checkbox').length,0,'No mandatory preparation on the landing page');
 const slot=nodes(state.tree).find(n=>n.props?.className==='la-timer-slot');assert.ok(slot);assert.ok(nodes(slot).find(n=>n.props?.role==='timer'));
 assert.equal(nodes(state.tree).filter(n=>n.props?.role==='dialog').length,0);
 assert.ok(!nodes(state.tree).some(n=>n.type==='button'&&text(n).includes('Căn cứ & nguồn hướng dẫn')),'No sources button on the landing page');
 for(const [title,panel] of [['Chuẩn bịmột mẻ giặt','plan'],['Cứu vết bẩn','stains'],['Phơi sao cho khô?','dry'],['Đọc nhãn giặt','labels'],['Máy sạch, đồ đỡ hôi','machine'],['Mang đồ ra tiệm','service'],['Giặt chungđược không?','mix'],['Đong nước giặt','dose'],['Chăm đúngtừng món','care'],['Phiếu gửi & nhận đồ','receipts']]){
  click(nodes(state.tree).find(n=>n.props?.className==='la-home-tools'),title);assert.equal(update(0),panel);
 }
 for(const panel of ['plan','stains','dry','labels','machine','service','mix','dose','care','receipts','urgent','rescue','compare','sources']){
  state=render({0:panel},dark);const dialog=nodes(state.tree).find(n=>n.props?.role==='dialog');assert.ok(dialog);assert.equal(dialog.props.className,'laundry-atelier-dialog');assert.equal(dialog.props['data-scroll-body'],true);assert.equal(dialog.props['data-initial-focus'],panel==='service'?'field':'panel');
  const cover=nodes(dialog).find(n=>n.props?.className==='la-tool-cover');assert.equal(!!cover,panel!=='sources');if(cover)assert.equal(nodes(cover).filter(n=>n.type==='img').length,1);
  for(const link of nodes(dialog).filter(n=>n.type==='a')){assert.equal(link.props.target,'_blank');assert.equal(link.props.rel,'noopener noreferrer');assert.match(link.props.href,/^https:\/\//);}
  click(state.tree,'Đóng');assert.equal(update(0),null);
 }
 state=render({0:'plan'},dark);assert.equal(button(state.tree,'Tiếp tục').props.disabled,true);assert.equal(nodes(state.tree).filter(n=>n.type==='select').length,0);click(state.tree,'Áo quần thường ngày');assert.equal(update(1).fabric,'daily');assert.equal(update(2),null);
 for(let step=0;step<4;step++){
  state=render({0:'plan',1:planInput,13:step},dark);assert.equal(nodes(state.tree).find(n=>n.props?.role==='progressbar').props['aria-valuenow'],step+1);
  const choices=nodes(state.tree).find(n=>n.props?.className==='la-choices');assert.equal(nodes(choices).filter(n=>n.props?.['aria-pressed']===true).length,1);
  click(state.tree,step===3?'Xem cách làm':'Tiếp tục');if(step<3)assert.equal(update(13),step+1);else assert.equal(update(2).blocked,false);
  if(step>0){state=render({0:'plan',1:planInput,13:step},dark);click(state.tree,'Quay lại');assert.equal(update(13),step-1);}
 }
 for(const label of ['unknown','no-water']){
  state=render({0:'plan',1:{...planInput,label},13:1},dark);assert.equal(button(state.tree,'Tiếp tục').props.disabled,true);assert.ok(!nodes(state.tree).some(n=>n.type==='button'&&text(n).includes('Tạo việc giặt')));click(state.tree,'Mở Đọc nhãn giặt');assert.equal(update(0),'labels');
 }
 const planned=buildLaundryPlan(planInput);
 state=render({0:'plan',1:planInput,2:planned},dark);assert.ok(text(nodes(state.tree).find(n=>n.type==='pre')).includes('TÔI TỰ LẬP · MẺ GIẶT'));const before=tasks.length;click(state.tree,'Tạo việc giặt mẻ này');assert.equal(tasks.length,before+1);assert.equal(update(0),null);
 state=render({0:'plan',1:planInput,2:planned},dark);click(state.tree,'Chỉnh lựa chọn');assert.equal(update(2),null);assert.equal(update(13),0);
 state=render({0:'plan',1:{...planInput,label:'unknown'},2:buildLaundryPlan({...planInput,label:'unknown'})},dark);assert.ok(!nodes(state.tree).some(n=>n.type==='button'&&text(n).includes('Tạo việc giặt')));assert.equal(nodes(state.tree).filter(n=>n.type==='pre').length,0);
 for(const condition of ['','special']){state=render({0:'stains',5:condition},dark);assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-guide').length,0);assert.ok(!nodes(state.tree).some(n=>n.props?.['aria-label']==='Tìm vết bẩn'));}
 state=render({0:'stains',5:'washable'},dark);assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-guide').length,13);assert.match(text(state.tree),/Không trộn Javel/);assert.doesNotMatch(text(state.tree),/Áo len co \/ giãn sau giặt/);
 state=render({0:'stains',5:'wool',3:'cà phê',4:'Ăn uống'},dark);assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-guide').length,1);assert.match(text(state.tree),/Áo len co \/ giãn/);
 state=render({0:'stains',5:'washable',3:'CA PHE'},dark);assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-guide').length,1);assert.match(text(state.tree),/Cà phê, trà, trà sữa/);
 state=render({0:'stains',5:'washable',3:'không tồn tại',4:'Đi lại'},dark);click(state.tree,'Xoá tìm kiếm & bộ lọc');assert.equal(update(3),'');assert.equal(update(4),'Tất cả');
 state=render({0:'stains',5:'washable',3:'mực',4:'Đi lại'},dark);click(state.tree,'Len / lụa dính bẩn, cấm giặt hoặc chưa rõ nhãn');assert.equal(update(5),'special');assert.equal(update(3),'');assert.equal(update(4),'Tất cả');
 for(const symbol of LAUNDRY_SYMBOLS){state=render({0:'labels',6:symbol.id},dark);const grid=nodes(state.tree).find(n=>n.props?.className==='la-symbol-grid');assert.equal(nodes(grid).filter(n=>n.type==='button').length,14);assert.equal(nodes(grid).filter(n=>n.props?.['aria-pressed']===true).length,1);assert.equal(nodes(grid).filter(n=>n.type==='svg').length,14);const explanation=nodes(state.tree).find(n=>n.props?.id==='laundry-label-explanation');assert.ok(text(explanation).includes(symbol.meaning));assert.equal(explanation.props['aria-live'],'polite');}
 state=render({0:'labels'},dark);click(state.tree,'Bàn ủi bị gạch chéo');assert.equal(update(6),'no-iron');
 state=render({0:'labels'},dark);click(state.tree,'Xem cách giặt cho món này');assert.equal(update(0),'plan');assert.equal(update(16).at(-1).panel,'labels');
 state=render({0:'dry'},dark);assert.equal(button(state.tree,'Tiếp tục').props.disabled,true);
 for(let step=0;step<4;step++){state=render({0:'dry',7:dryInput,14:step},dark);click(state.tree,step===3?'Xem cách làm':'Tiếp tục');if(step<3)assert.equal(update(14),step+1);else assert.equal(update(8).blocked,false);}
 state=render({0:'dry',7:dryInput,8:buildLaundryDryPlan(dryInput)},dark);click(state.tree,'Tạo việc kiểm tra đồ phơi');assert.match(tasks.at(-1)!,/khô trước khi cất/);assert.equal(update(0),null);
 state=render({0:'dry',7:dryInput,8:buildLaundryDryPlan(dryInput)},dark);click(state.tree,'Chỉnh chỗ phơi / loại đồ');assert.equal(update(8),null);assert.equal(update(14),0);
 for(const machine of ['front','top','shared']){
  state=render({0:'machine',9:machine,10:{front:['0'],shared:['1','2']}},dark);const boxes=nodes(state.tree).filter(n=>n.type==='input'&&n.props.type==='checkbox');assert.equal(boxes.length,5);assert.equal(boxes.filter(n=>n.props.checked).length,machine==='front'?1:machine==='shared'?2:0);boxes[0].props.onChange();const values=update(10);assert.equal(values[machine].includes('0'),machine!=='front');assert.deepEqual(values[machine==='front'?'shared':'front'],machine==='front'?['1','2']:['0']);assert.match(text(state.tree),/không xác nhận máy đã sạch/);
 }
 state=render({0:'machine'},dark);click(state.tree,'Máy chung ở trọ / KTX');assert.equal(update(9),'shared');
 state=render({0:'machine',9:'shared'},dark);click(state.tree,'Tạo việc cần làm');assert.match(tasks.at(-1)!,/Báo quản lý/);
 state=render({0:'service'},dark);const price=nodes(state.tree).find(n=>n.props?.className==='la-price');assert.match(text(price),/— ₫/);assert.doesNotMatch(text(price),/0 ₫/);
 const service={kg:'1,2',minimum:'3',rate:'20000',extra:'10000',rounding:'half'};
 state=render({0:'service',11:service,12:'<script>alert(1)</script> áo trắng'},dark);assert.match(text(state.tree),/70[.\s]000/);assert.ok(!state.html.includes('<script>'));assert.ok(state.html.includes('&lt;script&gt;'));assert.match(text(nodes(state.tree).find(n=>n.props?.['data-export']==='dan-tiem-giat')),/tối thiểu 3 kg/);
 change(field(state.tree,'Tiệm làm tròn kg'),'whole');assert.equal(update(11).rounding,'whole');
 state=render({0:'service',11:{...service,rate:'0',extra:''}},dark);assert.doesNotMatch(text(nodes(state.tree).find(n=>n.props?.className==='la-price')),/— ₫/);
 state=render({0:'service',11:{...service,rate:''}},dark);assert.match(text(nodes(state.tree).find(n=>n.props?.className==='la-price')),/— ₫/);
 state=render({0:'service'},dark);click(state.tree,'Tạo việc nhận lại đồ');assert.match(tasks.at(-1)!,/kiểm tra đủ món/);assert.equal(update(0),null);

 const counted={...emptyLaundryInventory(),shirts:'2',bottoms:'1',bedding:'3'};
 state=render({0:'service',15:counted},dark);const receipt=nodes(state.tree).find(n=>n.props?.['data-export']==='dan-tiem-giat');assert.ok(receipt);assert.match(text(receipt),/Danh sách giao: 6 món/);assert.match(text(receipt),/Áo các loại: 2 chiếc/);assert.match(text(state.tree),/6 món đã đếm/);assert.match(text(state.tree),/Danh sách chưa tự lưu/);
 change(field(state.tree,'Khăn · chiếc'),'4');assert.equal(update(15).towels,'4');assert.equal(update(15).shirts,'2');
 state=render({0:'service',15:counted},dark);click(state.tree,'Xoá số món');assert.deepEqual(update(15),emptyLaundryInventory());
 state=render({0:'service',15:counted},dark);const beforePickup=tasks.length;click(state.tree,'Tạo việc nhận lại đồ');assert.equal(tasks.length,beforePickup+1);assert.match(tasks.at(-1)!,/Nhận lại 6 món/);assert.match(tasks.at(-1)!,/2 áo các loại/);assert.equal(update(0),null);
 state=render({0:'service',15:{...counted,shirts:'-1'}},dark);assert.ok(nodes(state.tree).some(n=>n.props?.role==='alert'));assert.ok(!nodes(state.tree).some(n=>n.props?.['data-export']==='dan-tiem-giat'));assert.equal(button(state.tree,'Tạo việc nhận lại đồ').props.disabled,true);const beforeInvalid=tasks.length;button(state.tree,'Tạo việc nhận lại đồ').props.onClick();assert.equal(tasks.length,beforeInvalid);
 state=render({0:'service',11:{kg:'bad',minimum:'0',rate:'20000',extra:'',rounding:'exact'},15:counted},dark);assert.doesNotMatch(text(nodes(state.tree).find(n=>n.props?.['data-export']==='dan-tiem-giat')),/bad kg/);
 for(const guide of LAUNDRY_STAINS){state=render({0:'stains',5:guide.id==='shrink'?'wool':'washable',3:guide.title},dark);const exported=nodes(state.tree).find(n=>n.props?.['data-export']==='xu-ly-'+guide.id);assert.ok(exported,guide.id);assert.ok(text(exported).includes(guide.avoid));assert.ok(text(exported).includes(guide.stop));}

 state=render({0:'sources'},dark);assert.equal(nodes(state.tree).filter(n=>n.type==='a').length,Object.keys(LAUNDRY_SOURCES).length);
 state=render({},dark);click(state.tree,'Mở Cần mua');assert.equal(opened.at(-1),'shopping');assert.equal(update(0),null);
 for(const [tab,id,title] of [['Cần mặc gấp','urgent','Cần đồ mặc gấp'],['Máy dừng','rescue','Máy dừng giữa chừng'],['So chi phí','compare','Máy chung hay tiệm?']]){
  state=render({},dark);click(nodes(state.tree).find(n=>n.props?.className==='la-situation-tabs'),tab);assert.equal(update(25),id);state=render({25:id},dark);assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-situation-card').length,1);click(state.tree,title);assert.equal(update(0),id);
 }
 state=render({24:'khăn giấy'},dark);assert.equal(nodes(state.tree).find(n=>n.props?.className==='la-home-tools')?.props.hidden,true);click(state.tree,'Mở Khăn giấy vụn bám cả mẻ');assert.equal(update(0),'stains');assert.equal(update(23),'tissue');assert.equal(update(5),'');
 state=render({0:'stains',23:'tissue',3:'Khăn giấy vụn bám cả mẻ',17:'tissue'},dark);assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-guide').length,0);click(state.tree,'Đồ thường, nhãn cho giặt nước');assert.equal(update(3),'Khăn giấy vụn bám cả mẻ');assert.equal(update(17),'tissue');assert.equal(update(23),null);
 state=render({0:'stains',5:'washable',3:'Khăn giấy vụn bám cả mẻ',17:'tissue'},dark);assert.equal(nodes(state.tree).filter(n=>n.props?.className==='la-guide').length,1);assert.equal(nodes(state.tree).find(n=>n.props?.className==='la-guide').props.open,true);
 state=render({0:'stains',23:'tissue',3:'Khăn giấy vụn bám cả mẻ'},dark);click(state.tree,'Len / lụa dính bẩn, cấm giặt hoặc chưa rõ nhãn');assert.equal(update(3),'');assert.equal(update(17),null);
 state=render({24:'đồ tập'},dark);click(state.tree,'Mở Đồ tập / áo thể thao');assert.equal(update(0),'care');assert.deepEqual(update(20),{id:'sport',label:''});
 state=render({24:'không có xyz'},dark);assert.match(text(state.tree),/Chưa tìm thấy nội dung phù hợp/);click(state.tree,'Xoá tìm kiếm');assert.equal(update(24),'');assert.equal(update(32),6);
}
// Follow a tool, then return through its wizard/result/source without discarding drafts.
const sheet=(tree:any)=>{const found=nodes(tree).find(n=>n.props?.className==='la-sheet');assert.ok(found);return found;};
const bind=(tree:any,body:{scrollTop:number})=>sheet(tree).props.ref({closest:()=>body});
const systemBack=()=>{assert.equal(typeof frame.systemBack,'function');frame.systemBack();actions++;};
let flow=render({0:'plan',1:planInput,2:buildLaundryPlan(planInput)}),body={scrollTop:380};bind(flow.tree,body);click(flow.tree,'Chọn cách phơi / sấy');
assert.equal(update(0),'dry');const fromPlan=update(16);assert.equal(fromPlan[0].panel,'plan');assert.equal(fromPlan[0].scrollTop,380);
flow=render({0:'dry',1:planInput,2:buildLaundryPlan(planInput),16:fromPlan});systemBack();assert.equal(update(0),'plan');assert.deepEqual(update(16),[]);assert.ok(!frame.updates.some((u:any)=>u.index===1||u.index===2));bind(flow.tree,body);assert.equal(body.scrollTop,380);
flow=render({0:'plan',1:planInput,2:buildLaundryPlan(planInput)});systemBack();assert.equal(update(2),null);assert.equal(update(13),3);
for(const step of [3,2,1]){flow=render({0:'plan',1:planInput,13:step});systemBack();assert.equal(update(13),step-1);assert.ok(!frame.updates.some((u:any)=>u.index===0));}
flow=render({0:'plan',1:planInput,13:0});systemBack();assert.equal(update(0),null);
flow=render({0:'dry',7:dryInput,8:buildLaundryDryPlan(dryInput),16:fromPlan});systemBack();assert.equal(update(8),null);assert.equal(update(14),3);assert.ok(!frame.updates.some((u:any)=>u.index===0));
for(const step of [3,2,1]){flow=render({0:'dry',7:dryInput,14:step,16:fromPlan});systemBack();assert.equal(update(14),step-1);}
flow=render({0:'plan',13:2,16:fromPlan});click(flow.tree,'Đóng');assert.equal(update(0),null);assert.deepEqual(update(16),[]);
flow=render({0:'stains',5:'washable',3:'MUC',4:'Đi lại'});body={scrollTop:1500};bind(flow.tree,body);click(flow.tree,'Chuẩn bị lời dặn tiệm giặt');click(flow.tree,'Chuẩn bị lời dặn tiệm giặt');assert.equal(update(0),'service');const inkTrail=update(16);assert.equal(inkTrail.length,1);assert.equal(inkTrail[0].guideId,'ink');
const draftCounts={...emptyLaundryInventory(),shirts:'2',towels:'1'};
flow=render({0:'service',15:draftCounts,12:'Áo trắng cần giặt riêng',16:inkTrail});click(flow.tree,'Đọc nhãn món cần giặt riêng');assert.equal(update(0),'labels');const labelTrail=update(16);assert.equal(labelTrail.length,2);
flow=render({0:'labels',15:draftCounts,12:'Áo trắng cần giặt riêng',16:labelTrail});systemBack();assert.equal(update(0),'service');assert.equal(update(16).length,1);assert.ok(!frame.updates.some((u:any)=>[11,12,15].includes(u.index)));
flow=render({0:'service',15:draftCounts,12:'Áo trắng cần giặt riêng',16:inkTrail});systemBack();assert.equal(update(0),'stains');assert.equal(update(17),'ink');bind(flow.tree,body);assert.equal(body.scrollTop,1500);assert.ok(!frame.updates.some((u:any)=>[3,4,5,12,15].includes(u.index)));
flow=render({0:'stains',5:'washable',3:'MUC',4:'Đi lại',17:'ink'});assert.equal(nodes(flow.tree).filter(n=>n.props?.className==='la-guide').length,1);assert.equal(nodes(flow.tree).find(n=>n.props?.className==='la-guide').props.open,true);
flow=render({0:'dry',16:[{panel:'stains',label:'Dầu ăn',guideId:'oil',scrollTop:20}]});assert.match(text(flow.tree),/Vết còn thấy rõ: chưa sấy \/ ủi/);
flow=render({5:'washable',3:'MUC',17:'ink'});click(flow.tree,'Cứu vết bẩn');assert.equal(update(5),'');assert.equal(update(3),'');assert.equal(update(17),null);
flow=render({0:'mix',18:{a:{fabric:'daily',color:'white',label:'machine'},b:{fabric:'daily',color:'white',label:'machine'},matchedCare:false,revealed:true}});systemBack();assert.equal(update(18).revealed,false);assert.ok(!frame.updates.some((u:any)=>u.index===0));
flow=render({0:'receipts',21:'some-receipt-id'});systemBack();assert.equal(update(21),null);assert.ok(!frame.updates.some((u:any)=>u.index===0));
flow=render({0:'care',20:{id:'silk',label:'unknown'}});click(flow.tree,'Mở Đọc nhãn giặt');const careTrail=update(16);assert.equal(careTrail[0].panel,'care');assert.ok(!frame.updates.some((u:any)=>u.index===20));
flow=render({0:'labels',20:{id:'silk',label:'unknown'},16:careTrail});systemBack();assert.equal(update(0),'care');assert.ok(!frame.updates.some((u:any)=>u.index===20));
const urgent={condition:'damp',deadline:'soon',route:'none'};
for(const step of [3,2,1]){flow=render({0:'urgent',26:urgent,27:step});systemBack();assert.equal(update(27),step-1);assert.ok(!frame.updates.some((u:any)=>u.index===26||u.index===0));}
flow=render({0:'urgent',26:{...urgent,condition:'stain'},27:3});systemBack();assert.equal(update(27),0);
flow=render({0:'urgent',26:urgent,27:3});click(flow.tree,'Chọn cách phơi theo chỗ ở');const urgentTrail=update(16);assert.equal(urgentTrail[0].panel,'urgent');
flow=render({0:'dry',26:urgent,27:3,16:urgentTrail});systemBack();assert.equal(update(0),'urgent');assert.ok(!frame.updates.some((u:any)=>[26,27].includes(u.index)));
for(const step of [4,3,2,1]){flow=render({0:'rescue',28:{symptom:'drain',risk:'normal',owner:'shared',water:'water',model:'Máy 2',code:'5C',notes:''},29:step});systemBack();assert.equal(update(29),step-1);assert.ok(!frame.updates.some((u:any)=>u.index===28||u.index===0));}
flow=render({0:'rescue',28:{symptom:'drain',risk:'hazard',owner:'',water:'',model:'',code:'',notes:''},29:4});systemBack();assert.equal(update(29),1);
for(const step of [2,1]){flow=render({0:'compare',31:step});systemBack();assert.equal(update(31),step-1);assert.ok(!frame.updates.some((u:any)=>u.index===30||u.index===0));}

const timer=(values:Record<number,any>={},running=false,seconds=2100,durationMinutes=35)=>{prepare(values);return finish(LaundryTimer({seconds,durationMinutes,clock:seconds===0?'00:00':'35:00',running,onToggle:()=>toggles++,onDurationChange:m=>durations.push(m)}));};
for(const minutes of ['','0','241','1.2','1e2','-2','abc']){const state=timer({0:minutes});assert.equal(button(state.tree,'Áp dụng thời gian').props.disabled,true);button(state.tree,'Áp dụng thời gian').props.onClick();assert.ok(!durations.length);}
let state=timer({0:'90'});click(state.tree,'Áp dụng thời gian');assert.equal(durations.at(-1),90);assert.equal(toggles,0);
state=timer({0:'90'},true);assert.equal(button(state.tree,'Áp dụng thời gian').props.disabled,true);button(state.tree,'Áp dụng thời gian').props.onClick();assert.equal(durations.length,1);assert.equal(field(state.tree,'Số phút').props.disabled,true);click(state.tree,'Tạm dừng hẹn giờ');assert.equal(toggles,1);
state=timer();click(state.tree,'60 phút');assert.equal(update(0),'60');assert.equal(durations.length,1);assert.equal(toggles,1);
state=timer({},false,0);assert.match(text(state.tree),/Bật lại 35 phút/);click(state.tree,'Bật lại hẹn giờ 35 phút');assert.equal(toggles,2);assert.match(text(state.tree),/không bảo đảm báo khi đóng tab/);
state=timer({},false,0,90);assert.match(text(state.tree),/Bật lại 90 phút/);assert.equal(field(state.tree,'Số phút').props.value,'90');click(state.tree,'Bật lại hẹn giờ 90 phút');assert.equal(toggles,3);
state=timer({},false,0,0);assert.match(text(state.tree),/Bật lại 35 phút/);
const chosen:string[]=[];
for(const option of LAUNDRY_OPTIONS){prepare({});state=finish(LaundryWorkspace({type:option.label,onTypeChange:v=>chosen.push(v),seconds:2100,clock:'35:00',running:false,onToggle:()=>toggles++}));assert.equal(nodes(state.tree).find(n=>n.props?.['data-wardrobe-mode'])?.props['data-wardrobe-mode'],'laundry');const quickGuides=nodes(state.tree).find(n=>n.props?.className==='la-quick-guides');assert.equal(quickGuides?.type,'section','Four-group tips stay visible without an accordion');const guide=nodes(quickGuides).find(n=>n.props?.className==='laundry-genz-guide');assert.ok(text(guide).includes(option.label));assert.equal(nodes(guide).find(n=>n.type==='img'&&n.props?.className==='laundry-genz-type-art')?.props.src,'/laundry-art/type-'+option.kind+'-v6.webp','Guide illustration matches the selected garment group');const group=nodes(state.tree).find(n=>n.props?.['aria-label']==='Chọn nhóm đồ để xem gợi ý');assert.equal(nodes(group).filter(n=>n.props?.['aria-pressed']===true).length,1);const b=nodes(group).find(n=>n.type==='button'&&nodes(n).some(x=>x.type==='strong'&&text(x)===option.label));b.props.onClick();assert.equal(chosen.at(-1),option.label);const cover=nodes(state.tree).find(n=>n.props?.className==='laundry-genz-cover');assert.ok(!nodes(cover).some(n=>n.props?.role==='timer'),'Visual cover is not crowded by timer settings');assert.ok(state.html.includes('/laundry-art/wash-day-v1.webp'));}

// Direct time entry starts with the requested minutes; no wardrobe, task or run is needed.
const quickStarts:number[]=[];
const quickTimer=(values:Record<number,any>={},running=false,seconds=2100)=>{prepare(values);return finish(LaundryTimer({seconds,durationMinutes:35,clock:'35:00',running,onToggle:()=>toggles++,onStartTimer:m=>quickStarts.push(m)}));};
state=quickTimer();click(state.tree,'90 phút');const presetMinutes=update(0),presetEdited=update(1);assert.equal(presetMinutes,'90');assert.equal(presetEdited,true);
state=quickTimer({0:presetMinutes,1:presetEdited});assert.ok(!nodes(state.tree).some(n=>n.type==='button'&&text(n)==='Áp dụng thời gian'));click(state.tree,'Bắt đầu đếm 90 phút');assert.deepEqual(quickStarts,[90]);
for(const raw of ['','0','241','1.2','abc']){state=quickTimer({0:raw,1:true});assert.equal(button(state.tree,`Bắt đầu đếm ${raw} phút`).props.disabled,true);button(state.tree,`Bắt đầu đếm ${raw} phút`).props.onClick();assert.deepEqual(quickStarts,[90]);}
state=quickTimer({0:'15',1:true},true);assert.equal(field(state.tree,'Số phút').props.disabled,true);const beforePause=toggles;click(state.tree,'Tạm dừng hẹn giờ');assert.equal(toggles,beforePause+1);assert.deepEqual(quickStarts,[90]);
console.log(`PASS: ${renders} illustrated Laundry renders, ${actions} explicit actions; hierarchy, four-step flows, early label gates, search, estimate, item receipts, warning-preserving guide exports, checklist isolation and timer settings. Browser layout, focus, native gestures and downloads are not exercised.`);

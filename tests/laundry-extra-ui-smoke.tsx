import {cloneElement,isValidElement,type ReactElement} from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {LaundryMixTool,LaundryDoseTool,LaundryCareTool,type LaundryMixState} from '../components/laundry-extra-tools';
import {LaundryReceiptSave,LaundryReceipts} from '../components/laundry-receipts';
import {LaundryUrgentTool,LaundryRescueTool,LaundryCompareTool,LaundryQuickSearch} from '../components/laundry-situations';
import {emptyLaundryRescue,emptyLaundryComparison} from '../lib/laundry-situations';
import {searchLaundry} from '../lib/laundry-search';
import {LAUNDRY_CARE_GUIDES} from '../content/laundry-care';
import {LAUNDRY_RECEIPTS_KEY,restoreLaundryReceipts} from '../lib/laundry-records.mjs';
import {appStorage,configureAppStorage,currentRecords,readGuestRecords} from '../lib/app-storage';
let frame:any,renders=0,actions=0;
const text=(n:any):string=>n==null||typeof n==='boolean'?'':Array.isArray(n)?n.map(text).join(''):typeof n==='object'?text(n.props?.children):String(n);
const nodes=(n:any):any[]=>n==null||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)];
const expand=(n:any):any=>{if(n==null||typeof n!=='object')return n;if(Array.isArray(n))return n.map(expand);if(typeof n.type==='function')return expand(n.type(n.props));if(!isValidElement(n))return n;const e=n as ReactElement<any>,children=expand(e.props.children);return cloneElement(e,{},...(Array.isArray(children)?children:[children]));};
const fresh=()=>{frame={index:0,ref:0,values:{},refs:{}};(globalThis as any).__laundryExtra=frame;};
const draw=(element:any,dark=false)=>{frame.index=0;frame.ref=0;const tree=expand(element),html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}>{tree}</div>);renders++;assert.doesNotMatch(html,/NaN|undefined|dangerouslySetInnerHTML/);return {tree,html};};
const control=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.props?.['aria-label']===label);assert.ok(found,label);return found;};
const button=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='button'&&text(n).trim()===label);assert.ok(found,label);return found;};
const click=(tree:any,label:string)=>{const b=button(tree,label);assert.notEqual(b.props.disabled,true,label+' disabled');b.props.onClick();actions++;};
const change=(tree:any,label:string,value:string)=>{control(tree,label).props.onChange({target:{value}});actions++;};
const followed:string[]=[],tasks:string[]=[];const onFollow=(panel:any)=>followed.push(panel),onTask=(title:string)=>tasks.push(title);
const item={fabric:'daily',color:'white',label:'machine'};
for(const dark of [false,true]){
 let pair:LaundryMixState={a:{fabric:'',color:'',label:''},b:{fabric:'',color:'',label:''},matchedCare:false,revealed:false};
 const mix=()=>{fresh();return draw(<LaundryMixTool value={pair} onChange={next=>pair=next} onFollow={onFollow} onTask={onTask}/>,dark);};
 let view=mix();assert.equal(button(view.tree,'Kiểm tra hai món').props.disabled,true);
 for(const side of [1,2])for(const [label,value] of [['Loại đồ','daily'],['Nhóm màu','white'],['Nhãn giặt','machine']]){view=mix();change(view.tree,`Món ${side} · ${label}`,value);}
 view=mix();click(view.tree,'Kiểm tra hai món');view=mix();assert.match(text(view.tree),/Còn một điều cần đối chiếu/);click(view.tree,'Mở nhãn giặt để đối chiếu');assert.equal(followed.at(-1),'labels');click(view.tree,'Chỉnh hai món');view=mix();nodes(view.tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});view=mix();click(view.tree,'Kiểm tra hai món');view=mix();assert.match(text(view.tree),/Có thể cân nhắc/);click(view.tree,'Chọn cách giặt cho nhóm này');assert.equal(followed.at(-1),'plan');click(view.tree,'Tạo việc theo kết quả');assert.match(tasks.at(-1)!,/nhãn và màu tương thích/);
 let dose={dose:'40',cap:'30',volume:'3000',price:'120000'};fresh();view=draw(<LaundryDoseTool value={dose} onChange={next=>dose=next} onFollow={onFollow}/>,dark);assert.match(text(view.tree),/1 nắp đầy \+ 10 ml/);assert.match(text(view.tree),/1[.\s]600/);change(view.tree,'Liều cho mẻ này · ml','25,5');fresh();view=draw(<LaundryDoseTool value={dose} onChange={next=>dose=next} onFollow={onFollow}/>,dark);assert.match(text(view.tree),/25,5/);click(view.tree,'Đang có bọt nhiều hoặc cặn?');assert.equal(followed.at(-1),'machine');
 for(const guide of LAUNDRY_CARE_GUIDES){
  let care={id:guide.id,label:''};fresh();view=draw(<LaundryCareTool value={care} onChange={next=>care=next} onFollow={onFollow}/>,dark);assert.equal(nodes(view.tree).filter(n=>n.type==='pre').length,0);assert.equal(nodes(view.tree).filter(n=>n.props?.className==='la-steps').length,0);
  change(view.tree,'Nhãn món cần chăm','no-water');fresh();view=draw(<LaundryCareTool value={care} onChange={next=>care=next} onFollow={onFollow}/>,dark);assert.match(text(view.tree),/cấm giặt nước/);assert.equal(nodes(view.tree).filter(n=>n.type==='pre').length,0);
  care={...care,label:'machine'};fresh();view=draw(<LaundryCareTool value={care} onChange={next=>care=next} onFollow={onFollow}/>,dark);assert.match(text(view.tree),new RegExp(guide.avoid.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));assert.ok(nodes(view.tree).some(n=>n.props?.['data-export']==='cham-'+guide.id));click(view.tree,guide.nextLabel);assert.equal(followed.at(-1),guide.next);
 }
}

for(const dark of [false,true]){
 let urgent={condition:'',deadline:'',route:''},step=0,clothing=0;
 const urgentView=()=>{fresh();return draw(<LaundryUrgentTool value={urgent} onChange={v=>urgent=v} step={step} onStep={s=>step=s} onFollow={onFollow} onClothing={()=>clothing++} onTask={onTask}/>,dark);};
 let v=urgentView();assert.equal(button(v.tree,'Tiếp tục').props.disabled,true);button(v.tree,'Tiếp tục').props.onClick();assert.equal(step,0);
 click(v.tree,'Còn vết bẩn thấy rõ');v=urgentView();click(v.tree,'Xem bước nên làm');assert.equal(step,3);v=urgentView();assert.match(text(v.tree),/chưa dùng nhiệt/);click(v.tree,'Chọn đúng loại vết');assert.equal(followed.at(-1),'stains');click(v.tree,'Chọn bộ dự phòng trong Mặc gì');assert.equal(clothing,1);assert.equal(nodes(v.tree).filter(n=>n.type==='pre').length,1);
 urgent={condition:'damp',deadline:'soon',route:'unknown'};step=3;v=urgentView();click(v.tree,'Đọc nhãn sấy');assert.equal(followed.at(-1),'labels');click(v.tree,'Tạo việc kiểm tra đồ trước khi mặc');assert.match(tasks.at(-1)!,/bộ dự phòng/);
 urgent={condition:'soaked',deadline:'tomorrow',route:'none'};
 for(step=0;step<3;){v=urgentView();assert.equal(nodes(v.tree).find(n=>n.props?.role==='progressbar').props['aria-valuenow'],step+1);click(v.tree,step===2?'Xem bước nên làm':'Tiếp tục');}
 v=urgentView();assert.match(text(v.tree),/Chưa cho đồ còn nhỏ nước/);click(v.tree,'Chỉnh tình trạng / thời gian cần');assert.equal(step,0);

 let rescue={...emptyLaundryRescue(),symptom:'locked',risk:'hazard'},rs=1;
 const rescueView=()=>{fresh();return draw(<LaundryRescueTool value={rescue} onChange={x=>rescue=x} step={rs} onStep={s=>rs=s} onFollow={onFollow} onTask={onTask}/>,dark);};
 v=rescueView();click(v.tree,'Xem bước nên làm');assert.equal(rs,4);v=rescueView();assert.match(text(v.tree),/Dừng dùng/);assert.equal(nodes(v.tree).filter(n=>n.props?.role==='progressbar').length,0);change(v.tree,'Mã máy / vị trí','Máy <script>');v=rescueView();change(v.tree,'Mã đang hiển thị','E:18');v=rescueView();change(v.tree,'Điều đã kiểm tra / thử','Chưa thử lại.');v=rescueView();const report=nodes(v.tree).find(n=>n.props?.['data-export']==='bao-may-giat');assert.match(text(report),/Mã hiển thị mình đọc được: E:18/);assert.ok(v.html.includes('&lt;script&gt;'));assert.ok(!v.html.includes('<script>'));assert.match(text(v.tree),/Tin chưa được gửi đi/);click(v.tree,'Tạo việc liên hệ người hỗ trợ');assert.match(tasks.at(-1)!,/Cửa khoá/);
 rescue={...emptyLaundryRescue(),symptom:'fill',risk:'normal',owner:'shared',water:'unknown'};rs=0;
 for(;rs<4;){v=rescueView();click(v.tree,rs===3?'Xem bước nên làm':'Tiếp tục');}
 v=rescueView();assert.match(text(v.tree),/đang mất nước/);assert.match(text(v.tree),/báo quản lý/);click(v.tree,'Chỉnh hiện tượng đã chọn');assert.equal(rs,0);

 let costs=emptyLaundryComparison(),cs=0;
 const compareView=(estimate:number|null=70000)=>{fresh();return draw(<LaundryCompareTool value={costs} onChange={x=>costs=x} step={cs} onStep={s=>cs=s} onFollow={onFollow} shopEstimate={estimate}/>,dark);};
 v=compareView();assert.equal(button(v.tree,'Tiếp tục với báo giá tiệm').props.disabled,true);
 for(const [label,value] of [['Số lượt giặt cho cả mẻ','2'],['Giá một lượt giặt · đồng','20000'],['Tổng tiền sấy cả mẻ · đồng','15000'],['Chất giặt cho cả mẻ · đồng','3000'],['Đi lại / phí khác chưa cộng · đồng','5000']]){v=compareView();change(v.tree,label,value);}
 v=compareView();click(v.tree,'Tiếp tục với báo giá tiệm');assert.equal(cs,1);v=compareView();assert.equal(button(v.tree,'So hai cách').props.disabled,true);
 const importButton=nodes(v.tree).find(n=>n.type==='button'&&text(n).startsWith('Dùng tạm tính đang có:'));assert.ok(importButton);importButton.props.onClick();assert.equal(costs.shopTotal,'70000');assert.equal(costs.matched,false);v=compareView();change(v.tree,'Phí chưa nằm trong báo giá · đồng','10000');v=compareView();nodes(v.tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});v=compareView();change(v.tree,'Tự lo máy chung · phút','45');v=compareView();change(v.tree,'Tự lo gửi / nhận tiệm · phút','15');v=compareView();click(v.tree,'So hai cách');assert.equal(cs,2);v=compareView();assert.match(text(v.tree),/17[.\s]000/);assert.match(text(v.tree),/ít hơn 30 phút/);assert.match(text(nodes(v.tree).find(n=>n.type==='pre')),/sấy 15[.\s]000/);click(v.tree,'Cần đồ gấp: xem phương án theo tình trạng');assert.equal(followed.at(-1),'urgent');click(v.tree,'Chỉnh các khoản đã nhập');assert.equal(cs,0);
 cs=1;v=compareView(1000000001);assert.equal(nodes(v.tree).find(n=>n.type==='button'&&text(n).startsWith('Dùng tạm tính đang có:')).props.disabled,true);v=compareView(null);assert.ok(!nodes(v.tree).some(n=>n.type==='button'&&text(n).startsWith('Dùng tạm tính đang có:')));

 fresh();let query='',limit=6,picked='';const searchView=()=>draw(<LaundryQuickSearch value={query} onChange={q=>query=q} hits={searchLaundry(query)} limit={limit} onMore={()=>limit=100} onPick={h=>picked=h.id}/>,dark);
 v=searchView();assert.ok(!nodes(v.tree).some(n=>n.props?.className==='la-suggestion-rail'),'Suggestions stay hidden before search is focused');
 control(v.tree,'Tìm trong Giặt đồ').props.onFocus();v=searchView();
 assert.ok(!nodes(v.tree).some(n=>n.props?.['aria-label']==='Nhóm gợi ý'));const rail=nodes(v.tree).find(n=>n.props?.className==='la-suggestion-rail');assert.equal(nodes(rail).filter(n=>n.type==='button').length,24);
 click(v.tree,'Dính dầu mỡ');v=searchView();assert.equal(query,'dầu mỡ');assert.ok(control(v.tree,'Mở Dầu ăn, mỡ thức ăn'));assert.ok(!nodes(v.tree).some(n=>n.props?.className==='la-suggestion-rail'));
 query='giặt';v=searchView();
 v=searchView();assert.equal(nodes(v.tree).filter(n=>n.type==='li').length,6);const more=nodes(v.tree).find(n=>n.type==='button'&&text(n).startsWith('Xem tất cả'));assert.ok(more);more.props.onClick();v=searchView();assert.equal(nodes(v.tree).filter(n=>n.type==='li').length,searchLaundry(query).length);query='khong vat';v=searchView();const hit=control(v.tree,'Mở Máy dừng giữa chừng');hit.props.onClick();assert.equal(picked,'rescue');control(v.tree,'Xoá tìm kiếm').props.onClick();v=searchView();assert.equal(query,'');assert.equal(nodes(v.tree).filter(n=>n.type==='li').length,0);
 assert.equal(nodes(v.tree).filter(n=>n.type==='input'&&n.props.type==='search').length,1);
 assert.equal(nodes(v.tree).filter(n=>n.type==='form'&&n.props.role==='search').length,1);
 const quick=nodes(v.tree).find(n=>n.props?.className==='la-suggestion-rail');assert.equal(nodes(quick).filter(n=>n.type==='button').length,24);
 click(v.tree,'Máy không vắt');v=searchView();assert.equal(query,'máy không vắt');assert.ok(control(v.tree,'Mở Máy dừng giữa chừng'));
 const input=nodes(v.tree).find(n=>n.type==='input'&&n.props.type==='search');let prevented=0,stopped=0;input.props.onKeyDown({key:'Escape',preventDefault:()=>prevented++,stopPropagation:()=>stopped++});assert.equal(query,'');assert.equal(prevented,1);assert.equal(stopped,1);
 v=searchView();control(v.tree,'Tìm trong Giặt đồ').props.onFocus();v=searchView();assert.ok(nodes(v.tree).some(n=>n.props?.className==='la-suggestion-rail'));nodes(v.tree).find(n=>n.type==='form').props.onSubmit({preventDefault:()=>{}});v=searchView();assert.ok(!nodes(v.tree).some(n=>n.props?.className==='la-suggestion-rail'),'Submit dismisses the tray');
 query='không tồn tại xyz';v=searchView();assert.ok(text(v.tree).includes('Thử một từ khoá ngắn hơn'));click(v.tree,'Xem lại các công cụ');assert.equal(query,'');
}

configureAppStorage('member',{});const items=[{id:'shirts',count:2},{id:'bottoms',count:1}];let opened:string|null=null;
const saveProps={items,note:'Áo trắng giặt riêng',estimatedTotal:70000,onOpen:(id:string)=>opened=id};
fresh();let view=draw(<LaundryReceiptSave {...saveProps} items={null}/>);assert.equal(button(view.tree,'Đã giao đồ · lưu phiếu').props.disabled,true);assert.equal(appStorage.getItem(LAUNDRY_RECEIPTS_KEY),null);
fresh();const saveView=()=>draw(<LaundryReceiptSave {...saveProps}/>);view=saveView();change(view.tree,'Tên tiệm / mã phiếu','Tiệm trọ · <script>');change(view.tree,'Ngày hẹn nhận','2026-02-30');view=saveView();assert.equal(button(view.tree,'Đã giao đồ · lưu phiếu').props.disabled,true);
change(view.tree,'Ngày hẹn nhận','2026-10-20');view=saveView();click(view.tree,'Đã giao đồ · lưu phiếu');click(view.tree,'Đã giao đồ · lưu phiếu');let book=restoreLaundryReceipts(appStorage.getItem(LAUNDRY_RECEIPTS_KEY));assert.equal(book.receipts.length,1,'Double click does not duplicate a receipt');const id=book.receipts[0].id;assert.equal(book.receipts[0].estimatedTotal,70000);view=saveView();click(view.tree,'Mở phiếu vừa lưu');assert.equal(opened,id);
fresh();view=draw(<LaundryReceiptSave {...saveProps} linkedId={id} note="Bản nháp đã đổi"/>);assert.equal(button(view.tree,'Đã lưu phiếu này').props.disabled,true);assert.equal(control(view.tree,'Tên tiệm / mã phiếu').props.value,'Tiệm trọ · <script>');assert.equal(book.receipts.length,1);click(view.tree,'Mở phiếu vừa lưu');assert.equal(opened,id);

let selected:string|null=id;const receiptProps=()=>({selectedId:selected,onSelect:(id:string|null)=>selected=id,onCreate:()=>followed.push('service'),onTask});
fresh();const receipts=()=>draw(<LaundryReceipts {...receiptProps()}/>);view=receipts();assert.equal(button(view.tree,'Xác nhận đã nhận đủ').props.disabled,true);assert.ok(view.html.includes('&lt;script&gt;'));assert.ok(!view.html.includes('<script>'));
change(view.tree,'Đã nhận · Áo các loại','1');change(view.tree,'Đã nhận · Quần / váy','2');view=receipts();assert.match(text(view.tree),/3\/3 món/);assert.equal(button(view.tree,'Xác nhận đã nhận đủ').props.disabled,true,'Equal totals do not hide a missing category');assert.match(text(nodes(view.tree).find(n=>n.props?.['data-export']==='nhan-tiem-kiem-tra-do')),/gửi 2, nhận 1/);click(view.tree,'Lưu lần đối chiếu');book=restoreLaundryReceipts(appStorage.getItem(LAUNDRY_RECEIPTS_KEY));assert.equal(book.receipts[0].received.shirts,1);assert.equal(book.receipts[0].status,'waiting');
fresh();view=receipts();assert.equal(control(view.tree,'Đã nhận · Áo các loại').props.value,'1','Saved partial counts survive reopening');change(view.tree,'Đã nhận · Áo các loại','2');change(view.tree,'Đã nhận · Quần / váy','1');view=receipts();let quality=nodes(view.tree).find(n=>n.type==='input'&&n.props.type==='checkbox');quality.props.onChange({target:{checked:true}});view=receipts();assert.equal(button(view.tree,'Xác nhận đã nhận đủ').props.disabled,false);
change(view.tree,'Đã nhận · Áo các loại','1');view=receipts();quality=nodes(view.tree).find(n=>n.type==='input'&&n.props.type==='checkbox');assert.equal(quality.props.checked,false,'Changing counts requires checking condition again');change(view.tree,'Đã nhận · Áo các loại','2');view=receipts();nodes(view.tree).find(n=>n.type==='input'&&n.props.type==='checkbox').props.onChange({target:{checked:true}});view=receipts();click(view.tree,'Xác nhận đã nhận đủ');view=receipts();assert.match(text(view.tree),/ĐÃ NHẬN ĐỦ/);assert.equal(nodes(view.tree).filter(n=>n.type==='input').length,0);assert.equal(restoreLaundryReceipts(appStorage.getItem(LAUNDRY_RECEIPTS_KEY)).receipts[0].status,'done');
click(view.tree,'Xoá phiếu này');view=receipts();assert.equal(restoreLaundryReceipts(appStorage.getItem(LAUNDRY_RECEIPTS_KEY)).receipts.length,1);click(view.tree,'Giữ phiếu');view=receipts();click(view.tree,'Xoá phiếu này');view=receipts();click(view.tree,'Xác nhận xoá phiếu');assert.equal(restoreLaundryReceipts(appStorage.getItem(LAUNDRY_RECEIPTS_KEY)).receipts.length,0);

// A failed guest write is reported, then the same pending ID can be retried after recovery.
let fail=true;const map=new Map<string,string>();(globalThis as any).localStorage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,value:string)=>{if(fail)throw new Error('Quota');map.set(key,value);},removeItem:(key:string)=>map.delete(key)};(globalThis as any).window={dispatchEvent(){}};configureAppStorage('guest',{});fresh();view=saveView();click(view.tree,'Đã giao đồ · lưu phiếu');view=saveView();assert.match(text(view.tree),/Chưa lưu bền/);assert.equal(button(view.tree,'Đã giao đồ · lưu phiếu').props.disabled,false);fail=false;click(view.tree,'Đã giao đồ · lưu phiếu');view=saveView();assert.match(text(view.tree),/Đã lưu phiếu/);assert.equal(restoreLaundryReceipts(readGuestRecords()[LAUNDRY_RECEIPTS_KEY]).receipts.length,1);
const savedA=currentRecords();configureAppStorage('member',{});selected=null;fresh();view=receipts();assert.match(text(view.tree),/Chưa có phiếu gửi đồ/);click(view.tree,'Chuẩn bị phiếu đầu tiên');assert.equal(followed.at(-1),'service');configureAppStorage('member',savedA);fresh();view=receipts();assert.match(text(view.tree),/Đang gửi · 1/);
console.log(`PASS: ${renders} new-tool renders and ${actions} actions; pair decisions, care-label gates, dosing, receipt save/reload/partial/complete/delete, failed-write retry and account isolation. Browser layout and native interactions are not exercised.`);

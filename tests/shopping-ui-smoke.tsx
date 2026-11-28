import {cloneElement,isValidElement,type ReactElement} from 'react';
import assert from 'node:assert/strict';
import {renderToStaticMarkup} from 'react-dom/server';
import {ShoppingWorkspace} from '../components/shopping-workspace';
import {EverydayShell} from '../components/everyday-shared';
import {emptyShopping,type ShopItem} from '../lib/everyday';

let frame:any,renders=0,actions=0;
const text=(n:any):string=>n==null||typeof n==='boolean'?'':Array.isArray(n)?n.map(text).join(''):typeof n==='object'?text(n.props?.children):String(n);
const expand=(n:any):any=>{
 if(n==null||typeof n!=='object')return n;
 if(Array.isArray(n))return n.map(expand);
 if(typeof n.type==='function')return expand(n.type(n.props));
 if(!isValidElement(n))return n;
 const e=n as ReactElement<any>,children=expand(e.props.children);
 return cloneElement(e,{},...(Array.isArray(children)?children:[children]));
};
const nodes=(n:any):any[]=>n==null||typeof n!=='object'?[]:Array.isArray(n)?n.flatMap(nodes):[n,...nodes(n.props?.children)];
const button=(tree:any,label:string)=>{const found=nodes(tree).find(n=>n.type==='button'&&(text(n).trim()===label||n.props['aria-label']===label));assert.ok(found,label);return found;};
const click=(tree:any,label:string)=>{button(tree,label).props.onClick();actions++;};
const updated=(i:number)=>{const found=frame.updates.findLast((u:any)=>u.index===i);assert.ok(found,'State '+i);return found.value;};
const item=(patch:Partial<ShopItem>={}):ShopItem=>({id:'a',title:'Nước giặt',quantity:2,unit:'chai',price:'45000',need:'now',bought:false,source:'Ghi chú riêng',shop:'Cửa hàng riêng',priceDay:'2026-10-17',...patch});
const items=[item(),item({id:'b',title:'Khăn bếp',quantity:1,price:'',need:'soon'}),item({id:'c',title:'Hộp đựng',quantity:1,price:'0',need:'later'}),item({id:'d',title:'Trứng',quantity:1,price:'20000',bought:true}),item({id:'e',title:'Món đã xoá',deletedAt:1})];
const events:{saves:any[];tasks:any[];notices:string[]}={saves:[],tasks:[],notices:[]};
function render(values:Record<number,any>={},data=items,dark=false,lifePatch:any={}){
 frame={state:0,values,updates:[],life:{ready:true,conflicts:{},values:{shopping:{...emptyShopping(),items:data}},set:(group:string,value:any)=>{events.saves.push({group,value});return true;},...lifePatch}};
 (globalThis as any).__shoppingHarness=frame;
 const tree=expand(ShoppingWorkspace({notify:s=>events.notices.push(s),onTask:(...args)=>events.tasks.push(args)}));
 const html=renderToStaticMarkup(<div className="iphone-shell" data-theme={dark?'dark':'light'}>{tree}</div>);renders++;
 assert.doesNotMatch(html,/NaN|undefined|dangerouslySetInnerHTML/);
 return {tree,html};
}
for(const dark of [false,true]){
 for(const [filter,expected] of [['all',3],['now',1],['soon',1],['later',1],['bought',1],['prices',3],['trash',1]] as [string,number][]){
  const {tree}=render({0:filter},items,dark);
  assert.equal(nodes(tree).filter(n=>n.type==='article').length,expected,filter);
  const nav=nodes(tree).find(n=>n.type==='nav');assert.ok(nav);
  assert.equal(nodes(nav).filter(n=>n.type==='button').length,7);
  assert.equal(nodes(nav).filter(n=>n.props?.['aria-pressed']===true).length,1);
 }
 const {tree,html}=render({},items,dark);assert.match(html,/1 món chưa có giá/);assert.match(text(tree),/90[.\s]000/);
 assert.ok(nodes(tree).find(n=>n.props?.className==='shopping-cover-art'&&n.props['aria-hidden']==='true'));
 const estimate=render({},[item({price:''})],dark);assert.ok(nodes(estimate.tree).find(n=>n.props?.className?.trim()==='everyday-result'&&text(n).includes('Chưa có giá')));
 const zero=render({},[item({price:'0'})],dark);assert.ok(nodes(zero.tree).find(n=>n.props?.className?.trim()==='everyday-result'&&text(n).includes('0')));
 const found=render({1:'NUOC GIAT'},items,dark);assert.equal(nodes(found.tree).filter(n=>n.type==='article').length,1);
 const absent=render({1:'không tồn tại'},items,dark);click(absent.tree,'Xoá tìm kiếm');assert.equal(updated(1),'');
 const editing=render({2:item()},items,dark),dialog=nodes(editing.tree).find(n=>n.props?.role==='dialog');
 assert.equal(dialog.props.className,'shopping-glass-dialog');assert.equal(dialog.props['data-scroll-body'],true);assert.equal(dialog.props['data-initial-focus'],'field');
 click(editing.tree,'Đóng');assert.equal(updated(2),null);
}
let tree=render().tree;
click(tree,'Đã mua Nước giặt');assert.equal(events.saves.at(-1).value.items[0].bought,true);assert.equal(items[0].bought,false);assert.deepEqual(events.saves.at(-1).value.items[1],items[1]);
tree=render({0:'bought'}).tree;click(tree,'Bỏ đánh dấu Trứng');assert.equal(events.saves.at(-1).value.items[3].bought,false);
tree=render({0:'trash'}).tree;click(tree,'Khôi phục Món đã xoá');assert.equal(events.saves.at(-1).value.items[4].deletedAt,undefined);
tree=render({3:{...emptyShopping(),items:[items[1]]}}).tree;click(tree,'Hoàn tác');assert.deepEqual(events.saves.at(-1).value.items,[items[1]]);
tree=render().tree;const before=events.saves.length;click(tree,'Thêm món');assert.equal(updated(2).title,'');assert.equal(events.saves.length,before);
tree=render({2:item({title:'  Tên đã sửa  '})}).tree;click(tree,'Lưu món');assert.equal(events.saves.at(-1).value.items[0].title,'Tên đã sửa');assert.equal(updated(2),null);
tree=render({2:item({id:'new',title:'Món mới'})}).tree;click(tree,'Lưu món');assert.equal(events.saves.at(-1).value.items.length,items.length+1);
tree=render({2:item({title:' '})}).tree;assert.equal(button(tree,'Lưu món').props.disabled,true);
tree=render({2:item()}).tree;click(tree,'Xóa');assert.ok(events.saves.at(-1).value.items[0].deletedAt);
tree=render({2:items[4]}).tree;click(tree,'Khôi phục');assert.equal(events.saves.at(-1).value.items[4].deletedAt,undefined);
tree=render().tree;click(tree,'Chuẩn bị bản chia sẻ');assert.equal(updated(4),true);
tree=render({4:true}).tree;const details=nodes(tree).find(n=>n.type==='details'&&text(n).includes('Xem bản để sao chép / tải'));assert.ok(details);
details.props.onToggle({currentTarget:{open:true}});assert.equal(updated(5),true);
tree=render({4:true,5:true}).tree;const exported=nodes(tree).find(n=>n.type==='pre');assert.ok(exported);assert.ok(text(exported).includes('Nước giặt'));
assert.doesNotMatch(text(exported),/45000|90[.\s]000|Ghi chú riêng|Cửa hàng riêng|Món đã xoá|Trứng/);
click(tree,'Tạo việc đi mua');assert.deepEqual(events.tasks.at(-1),['Đi mua theo danh sách Cần mua','Cần mua gì']);
for(const patch of [{ready:false},{conflicts:{shopping:true}}]){
 const state=render({},items,false,patch);assert.equal(nodes(state.tree).filter(n=>n.type==='article').length,0);assert.equal(nodes(state.tree).filter(n=>n.type==='button').length,0);
 assert.match(text(state.tree),/— món chưa mua/);
}
tree=render({},items,false,{localError:'Không lưu được bản này'}).tree;assert.ok(nodes(tree).find(n=>n.props?.role==='alert'&&text(n).includes('Không lưu được')));
tree=render({2:item()},items,false,{set:()=>false}).tree;click(tree,'Lưu món');assert.ok(!frame.updates.some((u:any)=>u.index===2&&u.value===null),'Failed saves keep the editor open');
// The new optional cover does not change the default headings of other tools.
render();const shared=expand(<EverydayShell title="Tên công cụ cũ" note="Ghi chú cũ" group="shopping"><p>Nội dung cũ</p></EverydayShell>);
assert.ok(text(shared).includes('Tên công cụ cũ'));assert.ok(text(shared).includes('Ghi chú cũ'));assert.ok(text(shared).includes('Nội dung cũ'));
console.log(`PASS: ${renders} shopping renders, ${actions} explicit actions; filters, price uncertainty, edits, undo, restore, export privacy and storage gates verified. Browser layout, focus and actual downloads are not exercised.`);

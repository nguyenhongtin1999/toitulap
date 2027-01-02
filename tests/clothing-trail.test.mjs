import test from 'node:test';
import assert from 'node:assert/strict';
import {TRAIL_ALIVE,TRAIL_LIMIT,amendTrail,backTrail,dockTrail,openTrail,trailDepth} from '../lib/clothing-trail.ts';

let n=0;
const page=(view,detail=null,more={})=>({n:++n,view,detail,top:0,panel:null,...more}),names=trail=>trail.map(step=>step.detail?step.view+'/'+step.detail:step.view);
const walk=(...steps)=>steps.reduce((trail,[view,detail,top=0])=>trail?openTrail(trail,page(view,detail),{top}):[page(view,detail)],null);

test('trở về gỡ đúng một trang, trang hiện lại đứng đúng chỗ lúc rời',()=>{
 const home=page('home');let trail=openTrail([home],page('looks'),{top:791});trail=openTrail(trail,page('looks','trend'),{top:1180});trail=openTrail(trail,page('looks','look'),{top:402,panel:'search'});
 assert.deepEqual(names(trail),['home','looks','looks/trend','looks/look']);assert.equal(trailDepth(trail),3);
 trail=backTrail(trail,home);assert.deepEqual([trail.at(-1).detail,trail.at(-1).top,trail.at(-1).panel],['trend',402,'search'],'Mở từ ô tìm thì trở về ô tìm');
 trail=backTrail(trail,home);assert.deepEqual([trail.at(-1).view,trail.at(-1).detail,trail.at(-1).top],['looks',null,1180]);
 trail=backTrail(trail,home);assert.deepEqual([trail.at(-1).n,trail.at(-1).top],[home.n,791]);
 assert.equal(backTrail(trail,home).length,1,'Đứng ở trang chính thì không còn gì để gỡ');
});

test('mở cùng một trang hai lần là hai bản riêng, trở về qua từng bản',()=>{
 let trail=walk(['home'],['home','look'],['home','trend'],['home','look']);const ids=trail.map(step=>step.n);assert.equal(new Set(ids).size,4);
 trail=backTrail(backTrail(trail,page('home')),page('home'));assert.equal(trail.at(-1).n,ids[1],'Về đúng bộ đầu tiên, không phải bộ mở sau');
});

test('mở thẳng từ nơi khác: trang con lùi về mục của nó, mục lùi về trang chính',()=>{
 const home=page('home');let trail=[page('capsule','store',{top:300})];
 trail=backTrail(trail,home);assert.deepEqual(names(trail),['capsule']);assert.equal(trail[0].top,0);
 trail=backTrail(trail,home);assert.deepEqual(names(trail),['home']);
});

test('sửa trang đang xem không mở thêm trang; trở về có thể sửa luôn trang vừa hiện',()=>{
 const trail=walk(['home'],['capsule'],['capsule','snap']),amended=amendTrail(trail,{pose:3});assert.equal(amended.length,3);assert.equal(amended.at(-1).pose,3);assert.equal(trail.at(-1).pose,undefined,'không sửa vào bản cũ');
 assert.deepEqual(backTrail(trail,page('home'),{focus:'ao-moi',top:0}).at(-1).focus,'ao-moi');
});

test('thanh dưới: mỗi mục một chỗ, mục đã mở thì về đúng chỗ đang xem dở, trở về là về nơi vừa rời',()=>{
 let trail=walk(['home'],['capsule',null,500]);const closet=trail.at(-1).n;
 trail=dockTrail(trail,'mix',page('mix'),{top:640});assert.deepEqual(names(trail),['home','capsule','mix']);
 trail=dockTrail(trail,'capsule',page('capsule'),{top:120});assert.deepEqual(names(trail),['home','mix','capsule'],'không chồng thêm Tủ đồ thứ hai');assert.deepEqual([trail.at(-1).n,trail.at(-1).top],[closet,640]);
 trail=backTrail(trail,page('home'));assert.deepEqual([trail.at(-1).view,trail.at(-1).top],['mix',120]);
});

test('bấm lại mục đang có trang con thì đóng trang con; trang con của mục khác vẫn còn',()=>{
 const at=(...steps)=>walk(...steps);
 assert.deepEqual(names(dockTrail(at(['home'],['saved'],['saved','tet'],['saved','pack']),'saved',page('saved'))),['home','saved']);
 const trail=dockTrail(at(['home'],['home','look'],['home','trend']),'capsule',page('capsule'));assert.deepEqual(names(trail),['home','home/look','home/trend','capsule']);assert.equal(backTrail(trail,page('home')).at(-1).detail,'trend','Từ Tủ đồ trở về đúng trang gu đang đọc');
 assert.deepEqual(names(dockTrail(at(['home'],['saved'],['saved','tet'],['capsule'],['capsule','buy']),'saved',page('saved'))),['home','capsule','capsule/buy','saved']);
});

test('trang chính là gốc: bấm vào là về đúng chỗ cũ của trang chính và đóng hết những trang đang chồng lên',()=>{
 const trail=walk(['home'],['looks',null,905],['looks','trend'],['capsule']),back=dockTrail(trail,'home',page('home'),{top:77});assert.deepEqual(names(back),['home']);assert.deepEqual([back[0].n,back[0].top],[trail[0].n,905]);
 assert.deepEqual(names(dockTrail([page('saved')],'home',page('home'))),['home'],'Mở thẳng từ nơi khác, chưa từng qua trang chính');
});

test('đi thật lâu vẫn gọn: bỏ bớt trang cũ ở giữa, trang đầu còn nguyên',()=>{
 let trail=[page('home')];const first=trail[0].n;for(let turn=0;turn<80;turn++)trail=openTrail(trail,page('looks',turn%2?'look':'trend'),{top:turn});
 assert.equal(trail.length,TRAIL_LIMIT);assert.equal(trail[0].n,first);assert.ok(TRAIL_ALIVE>=4&&TRAIL_ALIVE<TRAIL_LIMIT);
 for(let turn=0;turn<TRAIL_LIMIT+3;turn++)trail=backTrail(trail,page('home'));assert.deepEqual(names(trail),['home']);
});

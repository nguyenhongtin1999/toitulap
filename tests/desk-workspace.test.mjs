import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyDesk,reduceDesk,validDeskWorkspace,DESK_STEPS,deskRaisedAllowed,deskPaperMatches} from '../lib/desk-workspace.mjs';
import {emptyFocusGoal} from '../lib/focus-session.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
import {emptyHouseOS} from '../lib/house-os.mjs';
import {emptyCleaning} from '../lib/house-cleaning.mjs';
const at=1793180000000;const old={version:1,zone:'desk',light:false,sessions:{desk:{checks:['Bước cũ'],done:false}},updatedAt:at};
const command=(w,type,patch={})=>reduceDesk(w,{type,revision:w.revision,...patch},at);
const created=()=>command(emptyDesk(),'create',{id:'desk-1'});
const profile=w=>w.profiles.find(p=>p.id===w.selected);
test('optional workspace preserves old Home, cleaning, OS and account backup round trips',()=>{
 assert.ok(validLifeRecord('ttl-life-home-v1',old));assert.equal(old.workspace,undefined);assert.equal(emptyDesk().profiles.length,0);
 const next={...old,os:emptyHouseOS(),cleaning:emptyCleaning(),workspace:created()};assert.ok(validLifeRecord('ttl-life-home-v1',next));assert.deepEqual(next.sessions,old.sessions);
 const normal=normalizeRecords({'ttl-life-home-v1':JSON.stringify(next)});assert.deepEqual(JSON.parse(normal['ttl-life-home-v1']).workspace,next.workspace);assert.equal(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:normal})).candidates.length,1);
});
test('steps have stable versioned IDs and navigation does not imply doing a step',()=>{
 let w=created();assert.deepEqual(profile(w).steps.map(s=>s.id),DESK_STEPS.map(s=>s.id));w=command(w,'step',{step:5});w=command(w,'finish');assert.equal(profile(w).finished,true);assert.ok(profile(w).steps.every(s=>s.status==='untried'));
 w=command(w,'status',{status:'na'});assert.equal(profile(w).steps[5].status,'na');w=command(w,'status',{status:'later'});assert.equal(profile(w).steps[5].status,'later');
});
test('changing chair resets only dependent statuses and keeps the notes',()=>{
 let w=command(created(),'step',{step:1});w=command(w,'note',{note:'Chỗ đỡ đang thử'});w=command(w,'status',{status:'tried'});w=command(w,'step',{step:3});w=command(w,'status',{status:'tried'});w=command(w,'data',{patch:{chair:'fixed'}});
 assert.equal(profile(w).steps[1].status,'untried');assert.equal(profile(w).steps[1].note,'Chỗ đỡ đang thử');assert.equal(profile(w).steps[3].status,'tried');
});
test('raised laptop blocks trial acknowledgement until separate inputs and support are confirmed',()=>{
 let w=command(created(),'data',{patch:{device:'laptop',raised:'yes'}});w=command(w,'step',{step:2});assert.equal(deskRaisedAllowed(profile(w).data),false);assert.throws(()=>command(w,'status',{status:'tried'}),/bàn phím/);
 w=command(w,'data',{patch:{keyboard:'yes',pointer:'yes',support:'yes'}});w=command(w,'status',{status:'tried'});assert.equal(profile(w).steps[2].status,'tried');
});
test('electrical hazard stops relevant acknowledgement but allows defer or early finish',()=>{
 let w=command(created(),'data',{patch:{hazard:'yes'}});w=command(w,'step',{step:4});assert.throws(()=>command(w,'status',{status:'tried'}),/Dừng/);w=command(w,'status',{status:'later'});w=command(w,'finish');assert.equal(profile(w).steps[4].status,'later');assert.equal(profile(w).finished,true);
});
test('sixteen group places support accentless title/place search, editing and resumable drafts',()=>{
 let w=created();for(let i=0;i<16;i++){w=command(w,'place-draft',{draft:{id:'',title:'Bút '+i,place:'Ngăn bên trái'}});w=command(w,'place-save',{id:'place-'+i});}const before=profile(w).places;
 w=command(w,'place-draft',{draft:{id:'',title:'Đang nhập',place:''}});assert.throws(()=>command(w,'place-save',{id:'overflow'}),/nơi trả về/);assert.deepEqual(profile(w).places,before);assert.equal(JSON.parse(JSON.stringify(w)).profiles[0].placeDraft.title,'Đang nhập');
 w=command(w,'place-draft',{draft:{id:'',title:'Thêm',place:'Tủ'}});assert.throws(()=>command(w,'place-save',{id:'overflow'}),/16/);
 w=command(w,'place-draft',{draft:{id:'place-0',title:'Bút mực',place:'Khay bên phải'}});w=command(w,'place-save',{id:'unused'});assert.equal(profile(w).places.length,16);assert.equal(profile(w).places[0].place,'Khay bên phải');
});
test('paper groups and accentless search read originals without recategorizing or copying metadata',()=>{
 const rows=['identity','education','work','health','civil','housing','travel','other'].map((category,i)=>({id:'paper-'+i,title:'Giấy '+i,category,place:'Ngăn bên trái',archived:false})),original=structuredClone(rows);
 assert.equal(rows.filter(r=>deskPaperMatches(r,'study-work')).length,2);assert.equal(rows.filter(r=>deskPaperMatches(r,'family-home')).length,2);assert.equal(rows.filter(r=>deskPaperMatches(r,'travel-other')).length,2);assert.ok(deskPaperMatches(rows[0],'all','ngan ben trai'));assert.equal(deskPaperMatches({...rows[0],archived:true}),false);assert.deepEqual(rows,original);
 let w=command(created(),'paper-toggle',{ref:{kind:'paper',id:'paper-0',title:'Private title',place:'Private place'}});assert.deepEqual(profile(w).paperRefs,[{kind:'paper',id:'paper-0'}]);w=command(w,'paper-toggle',{ref:{kind:'paper',id:'paper-0'}});assert.deepEqual(profile(w).paperRefs,[]);
});
test('goals and raw purchase drafts resume, with outside modes never creating a Focus session',()=>{
 let w=command(created(),'goal',{goal:{...emptyFocusGoal(),objective:'Viết trên giấy',mode:'external'}});w=command(w,'purchase-draft',{draft:{item:'keyboard',quantity:'-1',need:'later'}});assert.equal(profile(w).purchaseDraft.quantity,'-1');assert.equal(profile(w).goal.mode,'external');assert.equal(profile(w).focusSession,undefined);assert.ok(validDeskWorkspace(w));
 w=command(w,'view',{scrollTop:500});assert.equal(JSON.parse(JSON.stringify(w)).scrollTop,500);
});
test('profile, revision and UTF-8 byte limits never silently remove existing data',()=>{
 let w=created();w=command(w,'create',{id:'desk-2'});w=command(w,'create',{id:'desk-3'});const before=JSON.stringify(w);assert.throws(()=>command(w,'create',{id:'desk-4'}),/3/);assert.equal(JSON.stringify(w),before);assert.throws(()=>reduceDesk(w,{type:'view',open:false,revision:0},at),/đã đổi/);
 const oversized=structuredClone(w);for(const p of oversized.profiles){for(const s of p.steps)s.note='ộ'.repeat(1000);}assert.ok(JSON.stringify(oversized).length<32768);assert.ok(new TextEncoder().encode(JSON.stringify(oversized)).length>32768);assert.equal(validDeskWorkspace(oversized),false);assert.equal(validDeskWorkspace({...w,profiles:[w.profiles[0],w.profiles[0]]}),false);assert.equal(validDeskWorkspace({...w,image:'data:base64'}),false);
});

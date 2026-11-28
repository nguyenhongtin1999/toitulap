import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyCleaning,validCleaning,validCleaningProfile,applyCleaningCommand,cleaningStatus,calculateLabelDilution} from '../lib/house-cleaning.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup} from '../lib/backup-records.mjs';
const old={version:1,zone:'desk',light:false,sessions:{desk:{checks:['Lau một bước cũ'],done:false}},updatedAt:1};
let seq=0;const at=1793180000000;
const command=(s,type,p={})=>applyCleaningCommand(s,{type,operationId:'op-'+(++seq),at:at+seq,expectedRevision:s.revision,...p});
const run=s=>s.runs[0];
const edit=(s,type,p={})=>command(s,type,{runId:run(s).id,expectedRunRevision:run(s).revision,...p});
function started(){return command(emptyCleaning(),'start',{kind:'table',runId:'run-1'});}
function advance(s){return edit(s,'advance',{step:run(s).step});}
function toWipe(){let s=started();s=advance(s);s=edit(s,'context',{region:'Góc bàn',material:'tile',method:'label',careConfirmed:true});s=advance(s);return advance(s);}

test('old Home data remains valid and a new run round-trips through backup without changing old checks',()=>{
 assert.ok(validLifeRecord('ttl-life-home-v1',old));let cleaning=started();const next={...old,cleaning};assert.ok(validLifeRecord('ttl-life-home-v1',next));assert.deepEqual(next.sessions,old.sessions);
 const backup=normalizeRecords({'ttl-life-home-v1':JSON.stringify(next)});assert.ok(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:backup})).candidates.length);assert.equal(next.cleaning.runs.length,1);
 assert.equal(validLifeRecord('ttl-life-home-v1',{...next,cleaning:{...cleaning,runs:[...cleaning.runs,cleaning.runs[0]]}}),false);
});
test('unknown material permits gathering but blocks wiping until the user checks the material and label',()=>{
 let s=started();s=advance(s);s=advance(s);s=advance(s);assert.equal(run(s).step,3);assert.throws(()=>advance(s),/vật liệu/);
 s=edit(s,'context',{region:'Một góc',material:'tile',method:'label',careConfirmed:true});assert.equal(run(s).step,1);s=advance(s);s=advance(s);s=edit(s,'towel',{value:'none'});assert.throws(()=>advance(s),/khăn/);s=edit(s,'towel',{value:'changed'});s=advance(s);assert.equal(run(s).step,4);
});
test('a deadline asks for review without completing the step or restarting after reopening',()=>{
 let s=advance(toWipe());s=edit(s,'timer-start',{minutes:5,purpose:'label'});const before=JSON.stringify(s),end=run(s).timer.deadline;
 assert.equal(cleaningStatus(run(s),end-1),'waiting');assert.equal(cleaningStatus(run(s),end),'review');assert.equal(JSON.stringify(s),before);assert.throws(()=>advance(s),/tự kiểm tra/);
 assert.throws(()=>applyCleaningCommand(s,{type:'timer-check',operationId:'early',at:end-1,expectedRevision:s.revision,runId:run(s).id,expectedRunRevision:run(s).revision,confirmed:true}),/sau thời điểm/);
 s=applyCleaningCommand(s,{type:'timer-check',operationId:'checked',at:end,expectedRevision:s.revision,runId:run(s).id,expectedRunRevision:run(s).revision,confirmed:true});assert.equal(run(s).step,4);s=advance(s);assert.equal(run(s).step,5);assert.notEqual(run(s).stage,'done');s=advance(s);assert.equal(run(s).stage,'done');
});
test('changing the surface or product invalidates dependent confirmations but keeps the run',()=>{
 let s=advance(toWipe());s=edit(s,'timer-start',{minutes:2,purpose:'dry'});const id=run(s).id;s=edit(s,'context',{region:'Góc sàn khác',material:'other',method:'dry',careConfirmed:false});assert.equal(run(s).id,id);assert.equal(run(s).step,1);assert.deepEqual(run(s).checks,['scope']);assert.equal(run(s).timer,null);
});
test('changing to another bottle clears prior care confirmation and its timer even when the method would be the same',()=>{
 let s=advance(toWipe());s=edit(s,'timer-start',{minutes:2,purpose:'label'});const id=run(s).id;
 s=edit(s,'reset-care');assert.equal(run(s).id,id);assert.equal(run(s).step,1);assert.equal(run(s).method,'unknown');assert.equal(run(s).careConfirmed,false);assert.equal(run(s).timer,null);assert.deepEqual(run(s).checks,['scope']);assert.deepEqual(run(s).history.at(-1).checks,['scope','surface','collect','wipe']);
 s=advance(s);s=advance(s);assert.throws(()=>advance(s),/vật liệu/);
});
test('a checked timer can be replaced and can only be confirmed on its own step',()=>{
 let s=advance(toWipe());s=edit(s,'timer-start',{minutes:1,purpose:'label'});const deadline=run(s).timer.deadline;
 s=edit(s,'back');assert.throws(()=>applyCleaningCommand(s,{type:'timer-check',operationId:'wrong-step',at:deadline,expectedRevision:s.revision,runId:run(s).id,expectedRunRevision:run(s).revision,confirmed:true}),/bước đang chờ/);
 s=advance(s);s=applyCleaningCommand(s,{type:'timer-check',operationId:'checked-again',at:deadline,expectedRevision:s.revision,runId:run(s).id,expectedRunRevision:run(s).revision,confirmed:true});s=edit(s,'timer-start',{minutes:2,purpose:'dry'});assert.equal(run(s).timer.confirmed,false);assert.equal(run(s).timer.minutes,2);
});
test('retry IDs are idempotent, stale revisions fail and capacity never silently deletes old runs',()=>{
 let s=emptyCleaning();const c={type:'start',operationId:'once',at,expectedRevision:0,kind:'floor',runId:'first'};s=applyCleaningCommand(s,c);assert.equal(applyCleaningCommand(s,c),s);assert.throws(()=>applyCleaningCommand(s,{...c,operationId:'stale',runId:'second'}),/đã thay đổi/);
 for(let i=1;i<12;i++)s=command(s,'start',{kind:'table',runId:'run-'+i});const before=JSON.stringify(s);assert.throws(()=>command(s,'start',{kind:'floor',runId:'overflow'}),/đủ 12/);assert.equal(JSON.stringify(s),before);
});
test('label conversion rejects ambiguous input and handles both declared bases without inventing cap size',()=>{
 const known={confirmed:true,kind:'concentrate',basis:'water',unit:'ml',product:'60',base:'5000',target:'500',capMl:''};
 assert.deepEqual(calculateLabelDilution(known),{ok:true,product:6,water:500,total:506});
 assert.deepEqual(calculateLabelDilution({...known,basis:'final',product:'100',base:'1000',target:'500'}),{ok:true,product:50,water:450,total:500});
 const caps=calculateLabelDilution({...known,unit:'cap',product:'3',capMl:'20'});assert.equal(caps.product,6);assert.equal(caps.caps,0.3);
 assert.equal(calculateLabelDilution({...known,base:'5',baseUnit:'l',target:'0,5',targetUnit:'l'}).product,6);
 for(const change of [{confirmed:false},{kind:'ready'},{basis:''},{base:'0'},{target:'-1'},{target:'1e3'},{unit:'cap',capMl:''},{unit:'cap',capMl:'0'},{unit:'oz'}])assert.equal(calculateLabelDilution({...known,...change}).ok,false,JSON.stringify(change));
});
const fakeProfile=(id='label-1')=>({id,kind:'concentrate',name:'Chai thử',bottle:'500 ml',purpose:'Vùng bàn thử',notes:'Theo nhãn giả',unit:'ml',product:'60',capMl:'',basis:'water',base:'5000',baseUnit:'ml',updatedAt:at});
test('label profiles are opt-in, bounded and require a verified, unambiguous bottle',()=>{
 let s=started();assert.equal(s.profiles,undefined);const p=fakeProfile();assert.ok(validCleaningProfile(p));assert.throws(()=>command(s,'profile-save',{profile:p,confirmed:false}),/nhãn/);s=command(s,'profile-save',{profile:{...p,target:'500',confirmed:true},confirmed:true});assert.equal(s.profiles.length,1);assert.equal(s.profiles[0].target,undefined);assert.equal(s.profiles[0].confirmed,undefined);
 for(const change of [{basis:''},{base:'0'},{unit:'cap',capMl:''},{product:'1e3'},{kind:'ready'}])assert.equal(validCleaningProfile({...p,...change}),false);assert.ok(validCleaningProfile({...p,kind:'ready',unit:'ml',product:'',capMl:'',basis:'',base:'',baseUnit:'ml'}));
 for(let i=2;i<=8;i++)s=command(s,'profile-save',{profile:fakeProfile('label-'+i),confirmed:true});const before=JSON.stringify(s);assert.throws(()=>command(s,'profile-save',{profile:fakeProfile('label-9'),confirmed:true}),/8 hồ sơ/);assert.equal(JSON.stringify(s),before);
});
test('changing or deleting a saved label resets dependent active runs',()=>{
 let s=advance(toWipe());s=edit(s,'timer-start',{minutes:2,purpose:'label'});s=command(s,'profile-save',{profile:fakeProfile(),confirmed:true});s=edit(s,'profile-select',{profileId:'label-1'});assert.equal(run(s).step,1);assert.equal(run(s).careConfirmed,false);assert.equal(run(s).timer,null);assert.equal(run(s).labelSnapshot.name,'Chai thử');
 s=edit(s,'context',{region:run(s).region,material:'tile',method:'label',careConfirmed:true});s=advance(s);s=advance(s);s=advance(s);s=edit(s,'timer-start',{minutes:2,purpose:'label'});s=command(s,'profile-save',{profile:{...fakeProfile(),bottle:'Phiên bản khác'},confirmed:true});assert.equal(run(s).step,1);assert.equal(run(s).labelSnapshot,null);assert.equal(run(s).timer,null);s=edit(s,'profile-select',{profileId:'label-1'});s=command(s,'profile-delete',{profileId:'label-1'});assert.equal(run(s).labelSnapshot,null);assert.ok(validCleaning(s));
});
test('editing a profile does not rewrite the historical snapshot of a completed run',()=>{
 let s=started();s=command(s,'profile-save',{profile:fakeProfile(),confirmed:true});s=advance(s);s=edit(s,'profile-select',{profileId:'label-1'});s=edit(s,'context',{region:run(s).region,material:'tile',method:'label',careConfirmed:true});for(let i=0;i<5;i++)s=advance(s);assert.equal(run(s).stage,'done');s=command(s,'profile-save',{profile:{...fakeProfile(),name:'Tên đã sửa'},confirmed:true});s=command(s,'profile-delete',{profileId:'label-1'});assert.equal(run(s).labelSnapshot.name,'Chai thử');assert.equal(run(s).stage,'done');assert.ok(validCleaning(s));
});
test('cloth counts distinguish unknown from zero and do not automatically change',()=>{
 let s=started();s=command(s,'cloth-set',{value:{clean:0,used:null}});s=edit(s,'towel',{value:'changed'});assert.equal(s.cloths.clean,0);assert.equal(s.cloths.used,null);for(const value of [{clean:-1,used:2},{clean:1000,used:null},{clean:null,used:null},{clean:1.5,used:0}])assert.throws(()=>command(s,'cloth-set',{value}),/số khăn/);s=command(s,'cloth-set',{value:null});assert.equal(s.cloths,null);
});
test('cleaning time needs a date and reuses one calendar identity',()=>{
 let s=started();assert.throws(()=>edit(s,'work',{show:true,day:'',clock:'08:30'}),/ngày và giờ/);s=edit(s,'work',{show:true,day:'2026-10-28',clock:'08:30'});const id='11111111-1111-4111-8111-111111111111';s=edit(s,'reminder-id',{reminderId:id});s=edit(s,'reminder-id',{reminderId:id});assert.equal(run(s).reminderId,id);assert.throws(()=>edit(s,'reminder-id',{reminderId:'22222222-2222-4222-8222-222222222222'}),/Chọn ngày/);
});

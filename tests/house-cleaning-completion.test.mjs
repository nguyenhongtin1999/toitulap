import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyCleaning,validCleaning,applyCleaningCommand,cleaningLabelErrors} from '../lib/house-cleaning.mjs';
import {defaultCleaningGuide,defaultPointCare,validCleaningInputDraft,safeCleaningUrl,CLEANING_ISSUES} from '../lib/house-cleaning-guidance.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
let seq=0;const at=1793180000000;
const cmd=(s,type,p={})=>applyCleaningCommand(s,{type,operationId:'completion-'+(++seq),at:at+seq,expectedRevision:s.revision,runId:s.runs[0]?.id,expectedRunRevision:s.runs[0]?.revision,...p});
const start=(kind='table')=>cmd(emptyCleaning(),'start',{kind,runId:'example'});
const advance=s=>cmd(s,'advance',{step:s.runs[0].step});
const draft=(s,extra={})=>({version:1,runId:s.runs[0]?.id||'',runRevision:s.runs[0]?.revision||0,updatedAt:at,context:s.runs[0]?{region:'',material:'unknown',method:'unknown',careConfirmed:false}:null,day:'',clock:'',modal:'none',payload:'',...extra});
const label={profileId:'',values:{kind:'concentrate',name:'Chai giả',bottle:'bản thử',purpose:'thử',notes:'',unit:'cap',product:'-1',capMl:'',basis:'',base:'0',baseUnit:'ml',target:'1e3',targetUnit:'ml',confirmed:false}};
test('a cold-kitchen practice retains the original kitchen plan identity without changing old checklists',()=>{
 const s=cmd(emptyCleaning(),'start',{kind:'table',runId:'cold-kitchen',planId:'clean-kitchen'});assert.equal(s.runs[0].planId,'clean-kitchen');assert.match(s.runs[0].region,/đã nguội/);assert.equal(s.runs[0].checks.length,0);assert.throws(()=>cmd(emptyCleaning(),'start',{kind:'floor',runId:'wrong-source',planId:'clean-kitchen'}),/Kế hoạch nguồn/);
});
test('incomplete inputs survive JSON / Home round trip without confirming any step or bottle',()=>{
 let s=start();const revision=s.runs[0].revision;
 for(const [modal,payload] of [['labels',label],['cloths',{cloths:{clean:'0',used:''}}],['shopping',{tool:'clean-lint',quantity:'-1',need:''}],['timer',{minutes:'0',purpose:'label'}],['guide',defaultCleaningGuide()],['point',{pointId:'phone',care:defaultPointCare()}],['note',{note:'đang viết'}]]){
  const value=draft(s,{modal,payload:JSON.stringify(payload)});assert.ok(validCleaningInputDraft(value));s=cmd(s,'draft-set',{draft:value});const home={version:1,zone:'desk',light:false,sessions:{},updatedAt:at,cleaning:JSON.parse(JSON.stringify(s))};assert.ok(validLifeRecord('ttl-life-home-v1',home));assert.equal(home.cleaning.inputDraft.payload,value.payload);assert.deepEqual(s.runs[0].checks,[]);assert.equal(s.runs[0].revision,revision);
 }
 const old=JSON.stringify(s);assert.throws(()=>cmd(s,'draft-set',{draft:draft(s,{modal:'labels',payload:'bad-json'})}),/Bản đang nhập/);assert.equal(JSON.stringify(s),old);
 s=advance(s);assert.notEqual(s.inputDraft.runRevision,s.runs[0].revision);assert.throws(()=>cmd(s,'draft-set',{draft:s.inputDraft}),/gốc đã thay đổi/);assert.ok(validCleaning(s));
 s=cmd(s,'draft-clear');assert.equal(s.inputDraft,null);
});
test('source or product changes retain prior steps, notes and deadlines, and capacity does not evict history',()=>{
 let s=start();s=advance(s);s=cmd(s,'context',{region:'Bàn thử',material:'tile',method:'dry',careConfirmed:true});s=advance(s);s=advance(s);s=advance(s);s=cmd(s,'timer-start',{minutes:2,purpose:'dry'});s=cmd(s,'note',{note:'Đã gom vụn, còn mép bàn'});const end=s.runs[0].timer.deadline;
 s=cmd(s,'reset-care');const h=s.runs[0].history.at(-1);assert.equal(h.timer.deadline,end);assert.equal(h.note,'Đã gom vụn, còn mép bàn');assert.deepEqual(h.checks,['scope','surface','collect','wipe']);assert.equal(s.runs[0].timer,null);assert.deepEqual(s.runs[0].checks,['scope']);assert.equal(s.runs[0].note,h.note);
 const malformed=structuredClone(s);malformed.runs[0].history[0].steps[0]=null;assert.equal(validCleaning(malformed),false);
 while(s.runs[0].history.length<8)s=cmd(s,'note',{note:'Ghi chú '+seq});const before=JSON.stringify(s);assert.throws(()=>cmd(s,'reset-care'),/8 lần thay đổi/);assert.equal(JSON.stringify(s),before);s=cmd(s,'history-clear',{confirmed:true});assert.deepEqual(s.runs[0].history,[]);assert.equal(s.runs[0].note.startsWith('Ghi chú'),true);
});
test('floor wiping requires the existing tool and a recorded wood / finish source; changing material invalidates it',()=>{
 let s=start('floor');s=advance(s);s=cmd(s,'context',{region:'Góc sàn',material:'wood',method:'dry',careConfirmed:true});s=advance(s);s=advance(s);assert.throws(()=>advance(s),/dụng cụ sàn/);
 s=cmd(s,'guidance',{value:{...defaultCleaningGuide(),tool:'bucket'}});s=cmd(s,'context',{region:'Góc sàn',material:'wood',method:'dry',careConfirmed:true});s=advance(s);s=advance(s);assert.throws(()=>advance(s),/Ghi nguồn/);
 s=cmd(s,'guidance',{value:{...defaultCleaningGuide(),tool:'bucket',sourceName:'Tờ chăm sàn của hãng · lớp phủ nhà mình',reviewed:true}});s=cmd(s,'context',{region:'Góc sàn',material:'wood',method:'dry',careConfirmed:true});s=advance(s);s=advance(s);s=advance(s);assert.equal(s.runs[0].step,4);
 s=cmd(s,'context',{region:'Góc sàn',material:'tile',method:'dry',careConfirmed:true});assert.equal(s.runs[0].guide.reviewed,false);assert.equal(s.runs[0].step,1);
});
test('conditional branches keep actual acknowledgements separate and exceptional hazards stop ordinary progression',()=>{
 assert.equal(CLEANING_ISSUES.length,6);let s=start();s=advance(s);s=cmd(s,'guidance',{value:{...defaultCleaningGuide(),issue:'hazard'}});s=advance(s);assert.throws(()=>advance(s),/Dừng luồng/);const before=s.runs[0].checks.length;s=cmd(s,'branch-check',{checkId:'stop',checked:true});assert.equal(s.runs[0].checks.length,before);
 s=cmd(s,'guidance',{value:{...defaultCleaningGuide(),issue:'soft'}});assert.equal(s.runs[0].steps[3].title,'Gom lông, xơ theo nhãn');assert.deepEqual(s.runs[0].guide.checks,[]);assert.equal(s.runs[0].timer,null);
});
test('device care is per selected point, needs its source and model, and rejects executable URLs',()=>{
 let s=start();s=cmd(s,'points',{values:['phone','switch']});const base={...defaultPointCare(),maker:'apple',model:'iPhone mẫu thử',sourceName:'Hướng dẫn hãng',sourceUrl:'https://support.apple.com/en-vn/108765',reviewed:true};
 assert.throws(()=>cmd(s,'point-care',{pointId:'phone',value:{...base,model:'',checks:[0]}}),/model|thiết bị/);assert.throws(()=>cmd(s,'point-care',{pointId:'remote',value:base}),/đúng điểm/);s=cmd(s,'point-care',{pointId:'phone',value:{...base,checks:[0]}});assert.deepEqual(s.runs[0].pointCare.phone.checks,[0]);assert.equal(s.runs[0].pointCare.switch,undefined);
 s=cmd(s,'point-care',{pointId:'phone',value:{...base,model:'Model khác',checks:[0]}});assert.deepEqual(s.runs[0].pointCare.phone.checks,[]);assert.equal(s.runs[0].history.at(-1).pointCare.phone.model,'iPhone mẫu thử');
 for(const url of ['javascript:alert(1)','data:text/html,hi','http://example.com','https://name:secret@example.com'])assert.equal(safeCleaningUrl(url),false);assert.equal(safeCleaningUrl(''),true);
});
test('each ambiguous or invalid label value has its own field error and input is left intact',()=>{
 const v=structuredClone(label.values),before=JSON.stringify(v),errors=cleaningLabelErrors(v);for(const key of ['product','capMl','basis','base','target'])assert.ok(errors[key],key);assert.equal(JSON.stringify(v),before);assert.deepEqual(cleaningLabelErrors({...v,kind:'ready'}),{});assert.ok(cleaningLabelErrors({...v,unit:'oz'}).unit);
});

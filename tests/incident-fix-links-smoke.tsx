import assert from 'node:assert/strict';
import {INCIDENTS} from '../content/incident-catalog';
import {INCIDENT_LIFE_GUIDES} from '../content/incident-life-cases';
import {INCIDENT_FIXES,FIX_INCIDENT} from '../content/incident-fix-links';
import {QUICK_FIXES} from '../content/quick-fixes';
import {incidentFixes,fixIncident} from '../lib/incident-fix-links';
import {incidentArt} from '../lib/incident-art';
import {existsSync} from 'node:fs';
import {INCIDENT_PLAYBOOKS} from '../content/incident-playbooks';
import {INCIDENT_CASE_PREP} from '../content/incident-case-prep';
import {incidentText,sourcesCheckedAt} from '../lib/tool-exports.mjs';

const refs=new Set(QUICK_FIXES.map(f=>f.ref));
let checked=0;
// Every incident links at least two Gỡ rối articles; every case gets at least one.
for(const incident of INCIDENTS){
 const links=INCIDENT_FIXES[incident.id],cases=INCIDENT_LIFE_GUIDES[incident.id].cases.map(c=>c.id);
 assert.ok(links&&links.length>=2,incident.id+': related articles');
 for(const link of links){assert.ok(refs.has(link.ref),incident.id+': '+link.ref);for(const c of link.cases||[])assert.ok(cases.includes(c),incident.id+': case '+c);}
 assert.equal(new Set(links.map(l=>l.ref)).size,links.length,incident.id+': no duplicate article');
 for(const c of cases){const fixes=incidentFixes(incident.id,c);assert.ok(fixes.length>=1&&fixes.length<=3,incident.id+':'+c);assert.equal(new Set(fixes).size,fixes.length);checked++;}
 assert.ok(existsSync('public'+incidentArt(incident.id)),incident.id+': art');
}
// Case-specific articles come before general ones.
assert.equal(incidentFixes('power','water')[0].ref,'R12-02');
assert.equal(incidentFixes('power','electric')[0].ref,'R11-02');
assert.equal(incidentFixes('rent','before-due')[0].ref,'N014');
assert.deepEqual(incidentFixes('unknown'),[]);
// Reverse links point at a real incident and case; every Gỡ rối article that opened Sự Cố has a link.
for(const [ref,target] of Object.entries(FIX_INCIDENT)){
 assert.ok(refs.has(ref),ref);const guide=INCIDENT_LIFE_GUIDES[target.incident];assert.ok(guide,ref+': incident');
 if(target.caseId)assert.ok(guide.cases.some(c=>c.id===target.caseId),ref+': case');
 assert.ok(INCIDENT_FIXES[target.incident].some(l=>l.ref===ref),ref+': linked both ways');
}
for(const fix of QUICK_FIXES)if(fix.open?.app==='incident'){assert.ok(fixIncident(fix.ref),fix.ref+': reverse link');assert.equal(fixIncident(fix.ref)!.incident,fix.open.view);}
assert.equal(fixIncident('R01-02'),null);
// Every case says how long the first part takes and what to have ready.
let prepared=0;
for(const incident of INCIDENTS){
 const book=INCIDENT_PLAYBOOKS[incident.id];assert.deepEqual(Object.keys(INCIDENT_CASE_PREP[incident.id]).sort(),book.branches.map(b=>b.id).sort(),incident.id+': prep for each case');
 for(const branch of book.branches){
  assert.ok(branch.estimate&&/\d/.test(branch.estimate.now)&&branch.estimate.now.length<=40,incident.id+':'+branch.id+' estimate');
  if(branch.estimate.then)assert.ok(branch.estimate.then.length<=60&&branch.estimate.then===branch.estimate.then.toLowerCase().slice(0,1)+branch.estimate.then.slice(1));
  assert.ok(branch.need&&branch.need.length>=3&&branch.need.length<=4,incident.id+':'+branch.id+' need');
  assert.equal(new Set(branch.need).size,branch.need.length);for(const item of branch.need)assert.ok(item.length<=60&&!item.endsWith('.'),item);
  // Wait times that belong to a bank, office or shop are not promised.
  assert.doesNotMatch(branch.estimate.now+' '+(branch.estimate.then||''),/ngày làm việc|trong vòng \d+ ngày/);
  const text=incidentText(incident,book,{},branch.id);assert.match(text,new RegExp('Thời gian: khoảng '+branch.estimate.now.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));assert.ok(text.includes('Cần chuẩn bị:\n  • '+branch.need[0]));
  prepared++;
 }
 assert.ok(incidentText(incident,book).includes('Đối chiếu '+sourcesCheckedAt(book)));
}
assert.equal(prepared,36);
assert.equal(sourcesCheckedAt(INCIDENT_PLAYBOOKS.money),'12/12/2026');
assert.equal(sourcesCheckedAt(INCIDENT_PLAYBOOKS.scam),'28/11/2026');
console.log('incident ↔ fix links ok', checked, 'cases;', prepared, 'cases prepared');

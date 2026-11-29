import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyPapers,validPapers,validPaperDay,expiryState,dossierProgress,dossierText,paperInsights,searchPapers,papersView,emptyDossierTracking,validDossierTracking,dossierTrackingInsights} from '../lib/papers-os.mjs';
import {PAPERS_APPS,PAPER_TEMPLATES,PAPER_GUIDES} from '../content/papers-catalog.ts';
import {validLifeRecord,assertLifeConsent,LIFE_CONSENT_KEY} from '../lib/life-records.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {readFileSync} from 'node:fs';
const item=(patch={})=>({id:'test-paper',title:'Giấy thử',category:'identity',format:'unknown',state:'prepare',place:'Ngăn hồ sơ',expiry:'',note:'',archived:false,...patch});

test('papers start empty; old consent stays valid without opting papers in',()=>{
 const p=emptyPapers();assert.equal(validPapers(p),true);assert.equal(validLifeRecord('ttl-life-papers-v1',p),true);assert.deepEqual(p.items,[]);
 const old={version:1,updatedAt:0,packing:false,writing:false,home:false,guides:false};
 assert.equal(validLifeRecord(LIFE_CONSENT_KEY,old),true);
 assert.throws(()=>assertLifeConsent({'ttl-life-papers-v1':JSON.stringify(p)},{[LIFE_CONSENT_KEY]:JSON.stringify(old)}),/xác nhận/);
 const changes={[LIFE_CONSENT_KEY]:JSON.stringify({...old,papers:true}),'ttl-life-papers-v1':JSON.stringify(p)};
 assert.doesNotThrow(()=>assertLifeConsent(changes,{}));assert.equal(Object.keys(normalizeRecords(changes)).length,2);
});
test('paper validation bounds names, counts, dates and duplicates',()=>{
 const p={...emptyPapers(),items:[item()]};assert.equal(validPapers(p),true);
 for(const bad of [{items:[item({title:' '})]},{items:[item({expiry:'2026-02-30'})]},{items:[item({format:'certified'})]},{items:[item(),item()]},{items:[item({note:'x'.repeat(301)})]},{dossiers:{identity:{checks:['info','info'],applies:[],saved:false}}},{dossiers:{identity:{checks:[],applies:[],saved:'yes'}}}])assert.equal(validPapers({...p,...bad}),false);
 assert.equal(validPapers({...p,items:Array.from({length:41},(_,i)=>item({id:'p-'+i}))}),false);
});
test('date-only boundaries never infer legal validity',()=>{
 assert.equal(validPaperDay('2024-02-29'),true);assert.equal(validPaperDay('2026-02-29'),false);assert.equal(validPaperDay(''),true);
 assert.equal(expiryState('','2026-10-01').days,null);assert.equal(expiryState('2026-10-01','2026-10-01').days,0);
 assert.equal(expiryState('2026-10-31','2026-10-01').kind,'soon');assert.equal(expiryState('2026-11-01','2026-10-01').kind,'later');
 assert.equal(expiryState('2026-09-30','2026-10-01').label,'Qua ngày đã ghi');
});
test('conditional items count only when the user says they apply',()=>{
 const t=PAPER_TEMPLATES.find(t=>t.id==='passport'),d={checks:['lost','tk01'],applies:[],saved:false};
 let s=dossierProgress(t,d);assert.equal(s.total,3);assert.equal(s.checked,1);
 s=dossierProgress(t,{...d,applies:['lost']});assert.equal(s.total,4);assert.equal(s.checked,2);
 assert.equal(dossierProgress(t,{...d,checks:['unknown']}).checked,0);
 const txt=dossierText(t,d);assert.match(txt,/không xác nhận hồ sơ/);assert.doesNotMatch(txt,/\[x\] Đơn báo mất/);assert.match(txt,/dichvucong.gov.vn/);
});
test('archived items stay recoverable and leave live calendar and review',()=>{
 const p={...emptyPapers(),items:[item({id:'a',expiry:'2026-10-05'}),item({id:'b',archived:true,expiry:'2026-09-01'}),item({id:'c',state:'have'})]};
 const s=paperInsights(p,'2026-10-01');assert.equal(s.active.length,2);assert.equal(s.soon.length,1);assert.equal(s.review.length,1);assert.equal(s.undated.length,1);
});
test('Spotlight finds accent-insensitive contents but not archive',()=>{
 const p={...emptyPapers(),items:[item({title:'Hộ chiếu'}),item({id:'archived',title:'Hộ chiếu cũ',archived:true})]};
 const s=searchPapers(p,PAPERS_APPS,PAPER_TEMPLATES,PAPER_GUIDES,'ho chieu');assert.equal(s.items.length,1);assert.ok(s.templates.some(t=>t.id==='passport'));
 assert.equal(papersView('removed-app'),'home');assert.equal(papersView('housing'),'housing');
});
test('catalog keeps sourced procedures separate from receiving-institution-dependent dossiers',()=>{
 assert.equal(PAPERS_APPS.length,11);assert.equal(PAPER_TEMPLATES.length,12);assert.equal(PAPER_GUIDES.length,16);
 assert.equal(PAPER_TEMPLATES.filter(t=>t.group==='Thủ tục').length,5);
 for(const t of PAPER_TEMPLATES){assert.equal(new Set(t.items.map(i=>i.id)).size,t.items.length);if(t.group==='Thủ tục')assert.ok(t.sources.length);for(const s of t.sources){const u=new URL(s.url);assert.ok(u.protocol==='https:'&&(u.hostname.endsWith('.gov.vn')||u.hostname==='xaydungchinhsach.chinhphu.vn'));}}
});
test('papers share the OS header and keep both leading actions without shifting the title',()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('../app/papers-os.css',import.meta.url),'utf8');
 assert.match(page,/<MiniAppHeader app=.*onClose=\{goHome\}.*onClick=\{handleAppBack\}/);assert.match(page,/documents: 'Về tủ hồ sơ Giấy tờ'/);
 assert.match(css,/\.app-documents \.mini-app-header\.has-leading-action\{grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/);
});

test('optional tracking preserves old records and rejects unbounded or inferred statuses',()=>{
 const old={...emptyPapers(),dossiers:{passport:{checks:['tk01'],applies:['last'],saved:true}}};
 assert.equal(validPapers(old),true);assert.equal(old.dossiers.passport.tracking,undefined);
 const tracking=emptyDossierTracking();assert.equal(validDossierTracking(tracking),true);
 for(const bad of [{stage:'approved'},{stage:'toString'},{stage:['preparing']},{followUp:'2026-02-29'},{recipient:'x'.repeat(101)},{note:'x'.repeat(301)},{followUp:null}]){
  assert.equal(validDossierTracking({...tracking,...bad}),false);
  assert.equal(validLifeRecord('ttl-life-papers-v1',{...old,dossiers:{passport:{...old.dossiers.passport,tracking:{...tracking,...bad}}}}),false);
 }
 const next={...old,dossiers:{passport:{...old.dossiers.passport,tracking:{...tracking,stage:'submitted',followUp:'2026-10-06'}}}};
 assert.equal(validPapers(next),true);assert.deepEqual(next.dossiers.passport.checks,old.dossiers.passport.checks);assert.equal(next.dossiers.passport.saved,true);
 assert.deepEqual(dossierProgress(PAPER_TEMPLATES[2],next.dossiers.passport),dossierProgress(PAPER_TEMPLATES[2],old.dossiers.passport));
});
test('follow-up agenda sorts recorded days and never changes status or includes received dates',()=>{
 const rec=(stage,followUp)=>({checks:[],applies:[],saved:false,tracking:{...emptyDossierTracking(),stage,followUp}});
 const p={...emptyPapers(),dossiers:{identity:rec('submitted','2026-09-30'),residence:rec('supplement','2026-10-07'),passport:rec('received','2026-09-01'),'certified-copy':rec('preparing',''),unknown:rec('submitted','2026-10-01')}};
 const before=JSON.stringify(p),s=dossierTrackingInsights(p,PAPER_TEMPLATES,'2026-10-01');
 assert.equal(s.rows.length,4);assert.equal(s.active.length,3);assert.equal(s.received.length,1);
 assert.deepEqual(s.dated.map(row=>row.tracking.followUp),['2026-09-30','2026-10-07']);assert.equal(s.soon.length,2);
 assert.equal(JSON.stringify(p),before);assert.equal(p.dossiers.identity.tracking.stage,'submitted');
 assert.deepEqual(dossierTrackingInsights(emptyPapers(),PAPER_TEMPLATES,'2026-10-01').rows,[]);
});
test('tracking notes are searchable and text export explicitly labels user-recorded progress',()=>{
 const p={...emptyPapers(),dossiers:{passport:{checks:['tk01'],applies:[],saved:false,tracking:{...emptyDossierTracking(),stage:'supplement',followUp:'2026-10-06',recipient:'Bộ phận thử',note:'Hỏi lại giấy còn thiếu'}}}};
 assert.equal(searchPapers(p,PAPERS_APPS,PAPER_TEMPLATES,PAPER_GUIDES,'bo phan thu').templates[0]?.id,'passport');
 assert.equal(searchPapers(p,PAPERS_APPS,PAPER_TEMPLATES,PAPER_GUIDES,'hoi lai').templates[0]?.id,'passport');
 const text=dossierText(PAPER_TEMPLATES[2],p.dossiers.passport);
 assert.match(text,/THEO DÕI DO BẠN GHI/);assert.match(text,/06\/10\/2026/);assert.match(text,/không phải xác nhận tiếp nhận hoặc phê duyệt/);assert.match(text,/\[x\]/);
 assert.doesNotMatch(dossierText(PAPER_TEMPLATES[2],{checks:[],applies:[],saved:false}),/THEO DÕI DO BẠN GHI/);
});

test('residence guidance uses the reviewed current government procedure while retaining the 2026 CT01 source',()=>{const residence=PAPER_TEMPLATES.find(t=>t.id==='residence');assert.equal(residence.readAt,'29/10/2026');assert.ok(residence.sources.some(s=>s.url==='https://xaydungchinhsach.chinhphu.vn/huong-dan-thu-tuc-dang-ky-tam-tru-tai-cong-an-cap-xa-119261025112628378.htm'));assert.ok(residence.sources.some(s=>s.url.includes('1784261073')));});

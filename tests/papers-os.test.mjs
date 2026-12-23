import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyPapers,validPapers,validPaperDay,expiryState,dossierProgress,dossierText,paperInsights,searchPapers,papersView,emptyDossierTracking,validDossierTracking,dossierTrackingInsights,currentPaperLines,paperBrief,paperDayText,paperFees} from '../lib/papers-os.mjs';
import {PAPERS_APPS,PAPERS_SOURCES,PAPER_TEMPLATES,PAPER_GUIDES,paperTemplate} from '../content/papers-catalog.ts';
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
 let s=dossierProgress(t,d);assert.equal(s.total,5);assert.equal(s.checked,1);
 s=dossierProgress(t,{...d,applies:['lost']});assert.equal(s.total,6);assert.equal(s.checked,2);
 assert.equal(dossierProgress(t,{...d,checks:['unknown']}).checked,0);
 const txt=dossierText(t,d,'2026-12-23');assert.match(txt,/không xác nhận hồ sơ/);assert.doesNotMatch(txt,/\[x\] Đơn báo mất/);assert.ok(txt.includes(PAPERS_SOURCES.passport.url));
 assert.match(dossierText(t,{...d,applies:['lost']},'2026-12-23'),/\[x\] Đơn báo mất hộ chiếu · Trường hợp:/);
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
test('every dossier answers where, how long, how much and keeps its sources readable',()=>{
 assert.equal(PAPERS_APPS.length,11);assert.equal(PAPER_TEMPLATES.length,14);assert.equal(PAPER_GUIDES.length,17);
 assert.equal(new Set(PAPER_TEMPLATES.map(t=>t.id)).size,14);assert.equal(new Set(PAPER_GUIDES.map(g=>g.id)).size,17);
 const procedures=PAPER_TEMPLATES.filter(t=>t.group==='Thủ tục');assert.equal(procedures.length,7);
 // Mỗi thủ tục phải nói rõ nơi làm, mất bao lâu, bao nhiêu tiền: thiếu một trong ba là quay lại kiểu nói chung chung.
 for(const t of procedures){const labels=t.facts.map(f=>f.label);for(const label of ['Nơi làm','Thời gian'])assert.ok(labels.includes(label),t.id+' thiếu '+label);assert.ok(t.fees?.length,t.id+' thiếu lệ phí');assert.ok(t.sources.some(s=>new URL(s.url).hostname.endsWith('.gov.vn')||new URL(s.url).hostname.endsWith('chinhphu.vn')),t.id+' thiếu nguồn nhà nước');}
 const press=new Set(['hanoimoi.vn','baohaiphong.vn','baolamdong.vn','baovanhoa.vn','lsvn.vn','tansinhvien.ctu.edu.vn','tuyensinh.huflis.edu.vn']);
 for(const source of Object.values(PAPERS_SOURCES)){const u=new URL(source.url);assert.equal(u.protocol,'https:');assert.ok(u.hostname.endsWith('.gov.vn')||u.hostname.endsWith('chinhphu.vn')||press.has(u.hostname),u.hostname);assert.match(source.read,/^\d{2}\/\d{2}\/2026$/);}
 for(const t of PAPER_TEMPLATES){assert.equal(new Set(t.items.map(i=>i.id)).size,t.items.length);assert.ok(t.sources.length,t.id);assert.ok(t.stuck.length,t.id);assert.ok(t.caution,t.id);assert.ok(t.items.filter(i=>!i.when).length>=4,t.id);}
 for(const t of PAPER_TEMPLATES)if(t.free)assert.ok(PAPER_GUIDES.some(g=>g.id===t.free.guide&&g.until===t.free.until),t.id);
});
test('rewriting the wording never drops a tick or guide the user already saved',()=>{
 const saved={identity:'info dc02 evidence appointment confirm',residence:'ct01 home guardian receipt',passport:'tk01 portrait old lost appointment','certified-copy':'original copies receiver check',enrolment:'notice records identity priority receipt',interview:'meeting cv samples questions',onboarding:'hr contract records copy',rental:'parties contract deposit handover residence','civil-copy':'event form identity authorization receive','diploma-copy':'issuer template record delivery',leave:'rule days handover reply','file-handover':'list purpose return copy'};
 for(const [id,items] of Object.entries(saved))for(const item of items.split(' '))assert.ok(paperTemplate(id)?.items.some(i=>i.id===item),id+'/'+item);
 for(const id of 'minimal copy-types before after expiry lost school work rent digital fillable ct01-address civil-record signature export diploma-rules'.split(' '))assert.ok(PAPER_GUIDES.some(g=>g.id===id),id);
 assert.equal(paperTemplate('residence').title,'Đăng ký tạm trú');
 assert.equal(validPapers({...emptyPapers(),dossiers:Object.fromEntries(PAPER_TEMPLATES.map(t=>[t.id,{checks:t.items.map(i=>i.id),applies:t.items.filter(i=>i.when).map(i=>i.id),saved:true}]))}),true);
});
test('fees change by themselves on 1/1/2027 and free filing ends after 28/2/2027',()=>{
 const price=(id,what,day)=>paperFees(paperTemplate(id).fees,day).find(f=>f.what===what);
 for(const [id,what,sale,full] of [['identity','Đổi CCCD sang thẻ căn cước','15.000đ','30.000đ'],['identity','Đổi vì lý do khác','25.000đ','50.000đ'],['identity','Làm lại do mất, hỏng','35.000đ','70.000đ'],['passport','Làm mới','100.000đ','200.000đ'],['passport','Làm lại do mất, hỏng','200.000đ','400.000đ'],['residence','Nộp bằng ứng dụng VNeID','0đ','7.000đ']]){
  assert.deepEqual(price(id,what,'2026-12-31'),{what,price:sale,was:full,until:'2026-12-31'});assert.deepEqual(price(id,what,'2027-01-01'),{what,price:full,was:'',until:''});
 }
 for(const [id,what,fee] of [['identity','Làm lần đầu','0đ'],['residence','Nộp trực tiếp','15.000đ'],['licence','Đổi hoặc làm lại, online hay trực tiếp','115.000đ'],['criminal-record','Mỗi lần xin','200.000đ'],['certified-copy','Trang 1 và trang 2','2.000đ/trang'],['civil-copy','Mỗi bản sao','8.000đ']])for(const day of ['2026-12-23','2027-06-01'])assert.equal(price(id,what,day).price,fee);
 assert.equal(paperBrief(paperTemplate('passport'),'2026-12-31'),'100.000đ · tối đa 8 ngày làm việc');assert.equal(paperBrief(paperTemplate('passport'),'2027-01-01'),'200.000đ · tối đa 8 ngày làm việc');
 assert.match(paperBrief(paperTemplate('residence'),'2026-12-31'),/^Miễn phí trên VNeID/);assert.match(paperBrief(paperTemplate('residence'),'2027-01-01'),/^7\.000đ online/);
 // Ngày nào cũng có đúng một dòng tóm tắt, không trống, không chồng nhau.
 for(const day of ['2026-12-23','2026-12-31','2027-01-01','2027-02-28','2027-03-01','2027-07-01','2028-01-01'])for(const t of PAPER_TEMPLATES)assert.equal(currentPaperLines(t.brief,day).length,1,t.id+' '+day);
 const blank={checks:[],applies:[],saved:false},text=(id,day)=>dossierText(paperTemplate(id),blank,day);
 assert.match(text('passport','2026-12-31'),/Làm mới: 100\.000đ \(nộp đến hết 31\/12\/2026, sau đó 200\.000đ\)/);assert.match(text('passport','2027-01-01'),/Làm mới: 200\.000đ\n/);
 assert.match(text('passport','2027-02-28'),/đủ 5 thông tin\. Áp dụng đến hết 28\/2\/2027/);assert.doesNotMatch(text('passport','2027-03-01'),/5 thông tin/);
 assert.ok(currentPaperLines(PAPER_GUIDES,'2027-02-28').some(g=>g.id==='vneid-free'));assert.ok(!currentPaperLines(PAPER_GUIDES,'2027-03-01').some(g=>g.id==='vneid-free'));
 assert.match(text('civil-copy','2027-02-28'),/Từ 1\/3\/2027/);assert.doesNotMatch(text('civil-copy','2027-03-01'),/Sắp đổi/);
 assert.equal(paperDayText('2027-02-28'),'28/2/2027');
});
test('people find a paper by the everyday name they use for it',()=>{
 const ids=q=>searchPapers(emptyPapers(),PAPERS_APPS,PAPER_TEMPLATES,PAPER_GUIDES,q).templates.map(t=>t.id);
 for(const [query,id] of [['cccd','identity'],['cmnd','identity'],['passport','passport'],['gplx','licence'],['mat bang','licence'],['cong chung','certified-copy'],['sao y','certified-copy'],['tien coc','rental'],['tien an','criminal-record'],['giay khai sinh','civil-copy'],['phep nam','leave'],['thu viec','onboarding']])assert.ok(ids(query).includes(id),query+' → '+ids(query).join(','));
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
 const text=dossierText(paperTemplate('passport'),p.dossiers.passport,'2026-12-23');
 assert.match(text,/THEO DÕI DO BẠN GHI/);assert.match(text,/06\/10\/2026/);assert.match(text,/không phải xác nhận tiếp nhận hoặc phê duyệt/);assert.match(text,/\[x\]/);
 assert.doesNotMatch(dossierText(paperTemplate('passport'),{checks:[],applies:[],saved:false},'2026-12-23'),/THEO DÕI DO BẠN GHI/);
});

test('residence guidance uses the reviewed current government procedure while retaining the 2026 CT01 source',()=>{const residence=PAPER_TEMPLATES.find(t=>t.id==='residence');assert.equal(residence.sources.find(s=>s.url==='https://xaydungchinhsach.chinhphu.vn/huong-dan-thu-tuc-dang-ky-tam-tru-tai-cong-an-cap-xa-119261025112628378.htm')?.read,'23/12/2026');assert.equal(residence.sources.find(s=>s.url.includes('1784261073'))?.read,'29/10/2026');});

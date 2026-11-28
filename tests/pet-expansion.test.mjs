import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {emptyPets,newPet,savePetProfile,validPets,petExtras,petDetails,savePetExtra,deletePetExtra,savePetBudget,deletePetBudget,petBudgetSummary,togglePetGuide,togglePetPlan,removePet,petAge,petObservationText,petProfileText,petHandoffText,PET_GUIDE_IDS,PET_PLAN_STEPS,PET_SCENARIO_IDS} from '../lib/pet-care.mjs';
import {PET_GUIDES,PET_SCENARIOS,PET_PLAY,PET_SOURCES} from '../content/pet-catalog.ts';
import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import {parseBackup} from '../lib/backup-records.mjs';
import {validLifeRecord,assertLifeConsent} from '../lib/life-records.mjs';
import {buildAssistantContext} from '../lib/assistant-context.mjs';
const day='2026-10-15',at=Date.parse(day+'T12:00:00+07:00');
function fixture(){const a={...newPet(),name:'Mướp'},b={...newPet('dog'),name:'Bông'};let s=savePetProfile(emptyPets(),a,at);s=savePetProfile(s,b,at);return {s,a,b};}
const observation=(petId,changes={})=>({id:'obs',petId,day,at,weight:'4.2',appetite:'usual',energy:'quiet',note:'QUAN_SAT_RIENG',...changes});
const memory=(petId,changes={})=>({id:'memory',petId,day,title:'Lần về nhà',note:'KY_NIEM_RIENG',kind:'first',sticker:'heart',...changes});

test('v240 records remain valid and opening extension defaults never writes or mutates the legacy payload',()=>{
 const {s,a}=fixture();s.days=[{petId:a.id,day,items:[],note:'Ngày cũ'}];const before=JSON.stringify(s);
 assert.ok(validPets(s));assert.deepEqual(petExtras(s),{observations:[],memories:[],budgets:[],plans:[],savedGuides:[]});assert.equal(JSON.stringify(s),before);assert.equal(Object.hasOwn(s,'extras'),false);
 const next=savePetExtra(s,'observations',observation(a.id),at);assert.deepEqual(next.days,s.days);assert.deepEqual(next.pets,s.pets);assert.equal(JSON.stringify(s),before);
});
test('optional profile details preserve old fields and only accept bounded, recognized data',()=>{
 const {s,a}=fixture(),details={breed:'Mèo nhà',sex:'female',likes:'Ngồi bên cửa sổ',avoid:'Lưu ý đã trao đổi'};
 const next=savePetProfile(s,{...a,details},at);assert.deepEqual(petDetails(next.pets[0]),details);assert.equal(next.pets[0].food,a.food);
 for(const d of [{...details,sex:'invented'},{...details,secret:1},{...details,likes:'x'.repeat(401)}])assert.throws(()=>savePetProfile(s,{...a,details:d},at));
 const copy=petDetails(a);copy.likes='Không sửa bé';assert.equal(a.details,undefined);
});
test('observations allow unknown values, preserve creation time and reject future, malformed or nonpositive weights',()=>{
 const {s,a}=fixture();let next=savePetExtra(s,'observations',observation(a.id,{weight:'',appetite:'unknown',energy:'unknown'}),at);
 assert.equal(next.extras.observations[0].weight,'');next=savePetExtra(next,'observations',observation(a.id,{weight:'4.75',at:at+100}),at+100);assert.equal(next.extras.observations.length,1);assert.equal(next.extras.observations[0].at,at);
 for(const weight of ['0','-1','NaN','1e3','4,2','4.1234','1000','4.2\n'])assert.throws(()=>savePetExtra(s,'observations',observation(a.id,{weight}),at),weight);
 for(const patch of [{weight:'',appetite:'unknown',energy:'unknown',note:'  '},{day:'2026-10-16'},{day:'2026-02-30'},{appetite:'healthy'},{energy:'sick'},{note:'x'.repeat(1501)}])assert.throws(()=>savePetExtra(s,'observations',observation(a.id,patch),at));
});
test('observation edit and deletion cannot reassign or remove another pets data',()=>{
 const {s,a,b}=fixture();let next=savePetExtra(s,'observations',observation(a.id),at);next=savePetExtra(next,'observations',observation(b.id,{id:'obs-b',note:'Riêng Bông'}),at);
 assert.throws(()=>savePetExtra(next,'observations',observation(b.id),at));assert.equal(deletePetExtra(next,'observations',b.id,'obs',at).extras.observations.length,2);
 const text=petObservationText(next,a.id);assert.match(text,/4.2 kg/);assert.doesNotMatch(text,/Riêng Bông/);assert.match(text,/không đánh giá sức khỏe/);
});
test('memories retain explicit kinds and stickers and are isolated by pet ID',()=>{
 const {s,a,b}=fixture();let next=savePetExtra(s,'memories',memory(a.id),at);next=savePetExtra(next,'memories',memory(a.id,{title:'Tên sửa'}),at);assert.equal(next.extras.memories.length,1);assert.equal(next.extras.memories[0].title,'Tên sửa');
 assert.throws(()=>savePetExtra(next,'memories',memory(b.id),at));for(const patch of [{kind:'streak'},{sticker:'script'},{day:'2026-10-16'},{title:' '},{note:'x'.repeat(1201)}])assert.throws(()=>savePetExtra(s,'memories',memory(a.id,patch),at));
 assert.equal(deletePetExtra(next,'memories',a.id,'memory',at).extras.memories.length,0);
});
test('monthly budget distinguishes no plan, explicit zero, unknown costs and different pets or months',()=>{
 const {s,a,b}=fixture();s.costs=[{id:'known',petId:a.id,title:'Thức ăn',day,amount:'125000',category:'food'},{id:'unknown',petId:a.id,title:'Chưa biết giá',day,amount:'',category:'vet'},{id:'other',petId:b.id,title:'Bông',day,amount:'900000',category:'food'}];
 assert.equal(petBudgetSummary(s,a.id,'2026-10').remaining,null);
 let next=savePetBudget(s,{petId:a.id,month:'2026-10',amount:'0'},at);assert.equal(petBudgetSummary(next,a.id,'2026-10').remaining,-125000);
 next=savePetBudget(next,{petId:a.id,month:'2026-10',amount:'400000'},at);next=savePetBudget(next,{petId:b.id,month:'2026-10',amount:'800000'},at);
 const summary=petBudgetSummary(next,a.id,'2026-10');assert.equal(summary.remaining,275000);assert.equal(summary.unknown,1);assert.equal(summary.categories.find(c=>c.id==='food').amount,125000);assert.equal(summary.categories.find(c=>c.id==='vet').amount,0);
 assert.equal(petBudgetSummary(next,a.id,'2026-09').budget,null);const removed=deletePetBudget(next,a.id,'2026-10',at);assert.equal(removed.costs.length,3);assert.equal(removed.extras.budgets[0].petId,b.id);
 for(const row of [{petId:a.id,month:'2026-13',amount:'1'},{petId:a.id,month:'2026-10',amount:''},{petId:a.id,month:'2026-10',amount:'-1'}])assert.throws(()=>savePetBudget(next,row,at));
});
test('all six preparation plans toggle independently and refuse unknown scenarios or steps',()=>{
 const {s,a,b}=fixture();let next=s;for(const scenario of PET_SCENARIO_IDS)next=togglePetPlan(next,a.id,scenario,'place',at);
 next=togglePetPlan(next,b.id,'welcome','helper',at);assert.equal(next.extras.plans.length,7);next=togglePetPlan(next,a.id,'welcome','place',at);assert.deepEqual(next.extras.plans.find(r=>r.petId===a.id&&r.scenario==='welcome').checks,[]);assert.deepEqual(next.extras.plans.find(r=>r.petId===b.id).checks,['helper']);
 for(const args of [['missing','welcome','place'],[a.id,'automatic','place'],[a.id,'welcome','confirmed-by-sitter']])assert.throws(()=>togglePetPlan(next,...args,at));
});
test('guide saving can be used before adding a pet, toggles reversibly and rejects unknown IDs',()=>{
 let s=togglePetGuide(emptyPets(),'cat-carrier',at);assert.ok(validPets(s));assert.equal(s.pets.length,0);assert.deepEqual(s.extras.savedGuides,['cat-carrier']);s=togglePetGuide(s,'cat-carrier',at);assert.deepEqual(s.extras.savedGuides,[]);assert.throws(()=>togglePetGuide(s,'external-script',at));
});
test('deleting a profile cascades its new records and keeps other pets plus saved reading preferences',()=>{
 const {s,a,b}=fixture();let next=s;for(const p of [a,b]){next=savePetExtra(next,'observations',observation(p.id,{id:'obs-'+p.id}),at);next=savePetExtra(next,'memories',memory(p.id,{id:'mem-'+p.id}),at);next=savePetBudget(next,{petId:p.id,month:'2026-10',amount:'100'},at);next=togglePetPlan(next,p.id,'welcome','place',at);}next=togglePetGuide(next,'before',at);
 const removed=removePet(next,a.id,at);for(const k of ['observations','memories','budgets','plans']){assert.equal(removed.extras[k].length,1);assert.equal(removed.extras[k][0].petId,b.id);}assert.deepEqual(removed.extras.savedGuides,['before']);assert.ok(validPets(removed));
});
test('expanded collections fail at capacity without truncating records',()=>{
 const {s,a}=fixture();let next=s;for(let i=0;i<60;i++)next=savePetExtra(next,'observations',observation(a.id,{id:'obs-'+i,note:''}),at);const before=JSON.stringify(next);assert.throws(()=>savePetExtra(next,'observations',observation(a.id,{id:'overflow'}),at),/60/);assert.equal(JSON.stringify(next),before);
 let memories=s;for(let i=0;i<40;i++)memories=savePetExtra(memories,'memories',memory(a.id,{id:'mem-'+i,note:''}),at);assert.throws(()=>savePetExtra(memories,'memories',memory(a.id,{id:'overflow'}),at),/40/);
});
test('extra schema rejects dangling, duplicate, unknown and overlong extension payloads',()=>{
 const {s,a}=fixture();const next=savePetExtra(s,'observations',observation(a.id),at);
 const bad=[{...next.extras,secret:1},{...next.extras,observations:[observation('missing')]},{...next.extras,observations:[observation(a.id),observation(a.id)]},{...next.extras,budgets:[{petId:a.id,month:'2026-10',amount:'1'},{petId:a.id,month:'2026-10',amount:'2'}]},{...next.extras,plans:[{petId:a.id,scenario:'welcome',checks:['place','place']}]},{...next.extras,savedGuides:['before','before']}];
 for(const extras of bad)assert.equal(validPets({...next,extras}),false);
});
test('expanded data is included in selected backups, still requires pets consent and never enters assistant facts',()=>{
 const {s,a}=fixture();let next=savePetExtra(s,'observations',observation(a.id),at);next=savePetExtra(next,'memories',memory(a.id),at);next=savePetBudget(next,{petId:a.id,month:'2026-10',amount:'400000'},at);
 const key='ttl-life-pets-v1';assert.ok(validLifeRecord(key,next));const parsed=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'pets',data:next}));assert.deepEqual(JSON.parse(parsed.candidates[0].value),next);assert.throws(()=>assertLifeConsent({[key]:JSON.stringify(next)},{}));
 const context=buildAssistantContext({at,ready:true,values:{pets:next},tasks:[]});assert.doesNotMatch(JSON.stringify(context),/QUAN_SAT_RIENG|KY_NIEM_RIENG/);assert.deepEqual(context.facts,[]);
});
test('age and quick profile exports use actual birthday and only the selected pets details',()=>{
 assert.equal(petAge('2025-10-16',day),'11 tháng');assert.equal(petAge('2025-10-15',day),'1 tuổi');assert.equal(petAge('2026-10-14',day),'Dưới 1 tháng');assert.equal(petAge('2026-10-16',day),'');assert.equal(petAge('',day),'');
 const {s,a,b}=fixture();const next=savePetProfile(s,{...a,details:{breed:'Mèo nhà',sex:'female',likes:'Ngồi cửa sổ',avoid:'Lưu ý Mướp'}},at);const text=petProfileText(next,a.id);assert.match(text,/Ngồi cửa sổ/);assert.match(petHandoffText(next,a.id),/Lưu ý Mướp/);assert.doesNotMatch(petProfileText(next,b.id),/Ngồi cửa sổ|Lưu ý Mướp/);
});
test('24 guides, 12 play ideas and six scenarios match stable persistence IDs and official sources',()=>{
 assert.equal(PET_GUIDES.length,24);assert.deepEqual([...PET_GUIDE_IDS].sort(),PET_GUIDES.map(r=>r.id).sort());assert.equal(PET_PLAY.cat.length,6);assert.equal(PET_PLAY.dog.length,6);assert.deepEqual(PET_SCENARIOS.map(r=>r.id).sort(),[...PET_SCENARIO_IDS].sort());
 for(const scenario of PET_SCENARIOS){assert.deepEqual(scenario.steps.map(r=>r.id).sort(),[...PET_PLAN_STEPS].sort());assert.equal(scenario.steps.length,5);}
 for(const guide of PET_GUIDES){assert.ok(guide.topic);assert.ok(guide.points.length>=2);if(guide.source)assert.ok(PET_SOURCES[guide.source]);}
 for(const source of Object.values(PET_SOURCES))assert.ok(['www.rspca.org.uk','www.fda.gov','www.aaha.org'].includes(new URL(source.url).hostname));
 assert.doesNotMatch(JSON.stringify(PET_GUIDES),/888-426|855-764|1-866|mg\/kg/);
});
test('rose-red app identity is specific to pets and the default home remains unchanged',()=>{
 const page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('../app/pet-genz.css',import.meta.url),'utf8'),home=readFileSync(new URL('../lib/home-apps.mjs',import.meta.url),'utf8');
 assert.equal(MINI_APP_DIRECTORY.find(app=>app.id==='pets')?.tone,'pink');assert.match(page,/app.id==='pets'\?' glyph-pets'/);assert.match(css,/app-glyph\.glyph-pets\{background:linear-gradient\(145deg,#f34e76,#df315b 53%,#b91e4b\)/);assert.doesNotMatch(home,/'pets'/);
});

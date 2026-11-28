import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyPets,newPet,savePetProfile,savePetIdentity,savePetExtra,savePetRemembrance,restorePetCompanion,validPets} from '../lib/pet-care.mjs';
import {petIdentity,petRemembrance,petQrText,petCardText,petEffectiveTheme,petThemeAllowed,petThemesAuthorized,petCarouselIndex} from '../lib/pet-identity.mjs';
import {membershipFromGrants,membershipPlan} from '../lib/membership.mjs';
const at=Date.parse('2026-10-15T15:00:00Z'),day='2026-10-15';
function fixture(){const a={...newPet(),name:'Mướp',birthday:'2024-01-01'},b={...newPet('dog'),name:'Bông'};return {a,b,s:savePetProfile(savePetProfile(emptyPets(),a,at),b,at)};}
test('a paid pet card needs an active server grant; user role, plan claims and profile frames are not membership',()=>{
 const grant={plan:'plus',status:'active',expiresAt:at+1};assert.deepEqual(membershipFromGrants(JSON.stringify({A:grant}),'A',at),{plan:'plus',expiresAt:at+1});
 for(const value of [{...grant,expiresAt:at},{...grant,expiresAt:'99999999999999'},{...grant,status:'cancelled'},{...grant,plan:'admin'},null])assert.equal(membershipFromGrants(JSON.stringify({A:value}),'A',at).plan,'free');
 assert.equal(membershipFromGrants('broken','A',at).plan,'free');assert.equal(membershipFromGrants(JSON.stringify({A:grant}),'B',at).plan,'free');
 for(const session of [{kind:'member',account:{id:'A',role:'admin'},plan:'pro'},{kind:'guest',account:{id:'A'},membership:grant},{kind:'member',account:{id:'A'},membership:{plan:'pro',expiresAt:at}}])assert.equal(membershipPlan(session,at),'free');
 assert.equal(membershipPlan({kind:'member',account:{id:'A'},membership:{plan:'pro',expiresAt:at+1}},at),'pro');
});
test('six free designs stay available, Plus unlocks platinum and Pro unlocks both premium finishes',()=>{
 for(const free of ['rose','mint','sky','lilac','sun','night'])for(const plan of ['free','plus','pro'])assert.ok(petThemeAllowed(free,plan));
 assert.equal(petThemeAllowed('platinum','free'),false);assert.equal(petThemeAllowed('platinum','plus'),true);assert.equal(petThemeAllowed('noir','plus'),false);assert.equal(petThemeAllowed('noir','pro'),true);assert.equal(petThemeAllowed('__proto__','pro'),false);
 assert.equal(petEffectiveTheme('noir','free'),'rose');assert.equal(petEffectiveTheme('noir','pro'),'noir');
 const {s,a}=fixture(),paid=savePetIdentity(s,a.id,{theme:'noir'},at);assert.equal(petThemesAuthorized(paid,s,'free'),false);assert.equal(petThemesAuthorized(paid,s,'pro'),true);
 const changed=savePetIdentity(paid,a.id,{bio:'Bé vẫn được chăm'},at);assert.equal(petThemesAuthorized(changed,paid,'free'),true);assert.equal(changed.pets[0].identity.theme,'noir');assert.equal(petEffectiveTheme(changed.pets[0].identity.theme,'free'),'rose');
});
test('carousel selection uses actual slide positions including narrow pages, gaps and scroll overshoot',()=>{
 for(const step of [254,292,344]){const positions=[0,step,step*2,step*3,step*4];assert.equal(petCarouselIndex(0,positions),0);assert.equal(petCarouselIndex(step-12,positions),1);assert.equal(petCarouselIndex(step*2+8,positions),2);assert.equal(petCarouselIndex(step*4+80,positions),4);assert.equal(petCarouselIndex(-80,positions),0);}
 assert.equal(petCarouselIndex(22,[]),0);assert.equal(petCarouselIndex(200,[0]),0);
});
test('v242 memorials keep their neutral meaning and read without assuming a pet has died',()=>{
 const {s,a}=fixture();const old=savePetIdentity(s,a.id,{status:'memorial',memorialDay:day,tribute:'Lời đã ghi'},at);delete old.pets[0].identity.memorialReason;delete old.pets[0].identity.lastSeen;const before=JSON.stringify(old);
 assert.ok(validPets(old));assert.equal(petRemembrance(old.pets[0]).passed,false);assert.equal(petRemembrance(old.pets[0]).missing,false);assert.equal(JSON.stringify(old),before);
});
test('missing and passed states have distinct dates and language, and are private to the chosen pet',()=>{
 const {s,a,b}=fixture();const missing=savePetRemembrance(s,a.id,{reason:'missing',memorialDay:day,tribute:'Nhà đợi bé',lastSeen:'PRIVATE_LOCATION'},at);const p=missing.pets[0];assert.ok(validPets(missing));assert.ok(petRemembrance(p).missing);assert.match(petQrText(p),/Đang tìm bé/);assert.doesNotMatch(petQrText(p),/Tưởng nhớ|PRIVATE_LOCATION/);assert.doesNotMatch(petCardText(p),/PRIVATE_LOCATION/);assert.deepEqual(missing.pets[1],b);
 const passed=savePetRemembrance(missing,a.id,{reason:'passed',memorialDay:day,tribute:'Thương bé',lastSeen:'Must not persist'},at);assert.ok(petRemembrance(passed.pets[0]).passed);assert.equal(passed.pets[0].identity.lastSeen,'');assert.match(petQrText(passed.pets[0]),/Tưởng nhớ bé/);assert.doesNotMatch(petQrText(passed.pets[0]),/Đang tìm/);
 for(const row of [{reason:'',memorialDay:day,tribute:'',lastSeen:''},{reason:'missing',memorialDay:'2026-10-16',tribute:'',lastSeen:''},{reason:'passed',memorialDay:'2023-12-31',tribute:'',lastSeen:''}])assert.throws(()=>savePetRemembrance(s,a.id,row,at));
});
test('returning a companion preserves the previous message and location as a memory, without changing other pets or history',()=>{
 const {s,a,b}=fixture();const missing=savePetRemembrance(s,a.id,{reason:'missing',memorialDay:day,tribute:'Nhà đợi bé',lastSeen:'Cổng nhà'},at),restored=restorePetCompanion(missing,a.id,at);
 assert.ok(validPets(restored));assert.equal(petIdentity(restored.pets[0]).status,'active');assert.equal(restored.extras.memories.length,1);assert.match(restored.extras.memories[0].note,/Nhà đợi bé/);assert.match(restored.extras.memories[0].note,/Cổng nhà/);assert.deepEqual(restored.days,s.days);assert.deepEqual(restored.pets[1],b);assert.equal(restorePetCompanion(restored,a.id,at).extras.memories.length,1);
 let full=missing;for(let n=0;n<40;n++)full=savePetExtra(full,'memories',{id:'m'+n,petId:b.id,day,title:'Kỷ niệm '+n,note:'',kind:'joy',sticker:'heart'},at);const before=JSON.stringify(full);assert.throws(()=>restorePetCompanion(full,a.id,at),/40/);assert.equal(JSON.stringify(full),before);
});

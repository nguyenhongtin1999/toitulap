import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {CLOTHING_PIECES,CLOTHING_LOOKS} from '../content/clothing-catalog.ts';
import {emptyClothing,validClothing,validPersonalClothing} from '../lib/clothing-records.mjs';
import {personalOutfits,clothingWeatherContext} from '../lib/clothing-personal.mjs';
import {effectiveClothing,shuffleOwnedClothing,clothingExport} from '../lib/clothing-os.mjs';
import {parseBackup,selectBackup} from '../lib/backup-records.mjs';
import {validLifeRecord} from '../lib/life-records.mjs';
const item=(id,slot,kind)=>({id:'own-'+id,slot,...(kind?{kind}:{}),name:id,color:'Màu của mình',hex:'#345bdd',note:'Ghi chú của mình'});
const personal=[item('shirt','top'),item('trousers','bottom'),item('skirt','bottom','skirt'),item('dress','top','dress'),item('shoes','shoes'),item('jacket','layer')];

test('v188 records load unchanged; user garments and photos can be added without invalidating saved outfits',()=>{
 const old=emptyClothing();assert.ok(validClothing(old));const before=structuredClone(old);
 const next={...old,personal:personal.map((p,i)=>({...p,...(i===0?{image:'data:image/jpeg;base64,/9j/AA=='}:{})})),cityId:'can-tho',shape:'separates'};
 next.selection={...next.selection,top:'own-shirt',bottom:'own-trousers',shoes:'own-shoes'};next.wardrobe={'own-shirt':'ready','own-trousers':'ready','own-shoes':'ready'};
 next.boards=[{id:'my-board',name:'Bộ của mình',note:'',occasion:'Đi làm',selection:{...next.selection},day:'2026-10-14'}];assert.ok(validClothing(next));assert.ok(validLifeRecord('ttl-life-clothing-v1',next));assert.deepEqual(old,before);
 const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',group:'clothing',data:next}));const c=backup.candidates[0];assert.deepEqual(selectBackup(backup.candidates,{[c.key]:c.id},{}).tools.clothing,next);
 assert.equal(validClothing({...next,personal:next.personal.filter(p=>p.id!=='own-shirt')}),false,'A referenced garment cannot disappear from saved outfits');
 assert.equal(validClothing({...next,personal:next.personal.map(p=>p.id==='own-shirt'?{...p,slot:'bag'}:p)}),false,'Changing a referenced slot cannot corrupt an outfit');
 const text=clothingExport(next,CLOTHING_LOOKS,[...CLOTHING_PIECES,...next.personal]);assert.ok(text.includes('shirt'));assert.ok(text.includes('trousers'));
});

test('garment input rejects unsafe image formats, oversized photos, duplicate IDs and unsupported metadata',()=>{
 assert.ok(validPersonalClothing(personal));
 for(const value of [[{...personal[0],image:'javascript:alert(1)'}],[{...personal[0],image:'data:image/svg+xml;base64,AAAA'}],[{...personal[0],image:'data:image/jpeg;base64,'+'A'.repeat(9000)}],[personal[0],personal[0]],[{...personal[0],kind:'skirt'}],[{...personal[0],id:'constructor'}],[{...personal[0],hex:'red'}]])assert.equal(validPersonalClothing(value),false);
 const s=emptyClothing();assert.equal(validClothing({...s,cityId:'fake-live-city'}),false);assert.equal(validClothing({...s,shape:'gender-inferred'}),false);
});

test('outfits from a personal wardrobe use ready declared items, honor garment shape and optionally add a warm layer',()=>{
 const pieces=[...CLOTHING_PIECES,...personal],wardrobe=Object.fromEntries(personal.map(p=>[p.id,'ready']));wardrobe['own-trousers']='laundry';
 const before=structuredClone(personal),all=personalOutfits(pieces,wardrobe);assert.ok(all.length);for(const r of all)for(const p of effectiveClothing(r.selection,pieces))assert.equal(wardrobe[p.id],'ready');assert.deepEqual(personal,before);
 assert.equal(personalOutfits(pieces,{}).length,0);assert.equal(personalOutfits(pieces,wardrobe,{shape:'separates'}).length,0);
 const dress=personalOutfits(pieces,wardrobe,{shape:'dress'});assert.ok(dress.some(r=>r.selection.bottom==='own-skirt'));assert.ok(dress.some(r=>r.selection.top==='own-dress'));
 const cool=personalOutfits(pieces,wardrobe,{weather:'Se lạnh'});assert.ok(cool.every(r=>r.selection.layer==='own-jacket'));
 const hot=personalOutfits(pieces,wardrobe,{weather:'Nóng'});assert.ok(hot.every(r=>r.selection.layer==='layer-none'));
 const mixed=shuffleOwnedClothing(CLOTHING_LOOKS[0].selection,[],pieces,wardrobe,()=>.1);assert.ok(mixed.ok);for(const p of effectiveClothing(mixed.selection,pieces))assert.equal(wardrobe[p.id],'ready');
});

test('weather context never treats cached, old-day, wrong-city or failed readings as current',()=>{
 const at=Date.parse('2026-10-13T10:00:00+07:00'),reading={cityId:'can-tho',status:'live',temperature:31,observedAt:at-60000,forecastDay:'2026-10-13',code:0};
 assert.equal(clothingWeatherContext(reading,'can-tho',at),'Nóng');assert.equal(clothingWeatherContext({...reading,code:61},'can-tho',at),'Có thể mưa');assert.equal(clothingWeatherContext({...reading,temperature:19},'can-tho',at),'Se lạnh');
 for(const r of [null,{...reading,status:'cached'},{...reading,forecastDay:'2026-10-12'},{...reading,temperature:NaN},{...reading,observedAt:at-5*3600000},{...reading,observedAt:at+3600000},{...reading,cityId:'ha-noi'}])assert.equal(clothingWeatherContext(r,'can-tho',at),null);
});

test('new worn reference assets exist and still use the original look identifiers',()=>{
 for(const id of ['clean','office','denim','soft']){const l=CLOTHING_LOOKS.find(l=>l.id===id);assert.ok(l.wearImage);assert.ok(existsSync(new URL('../public'+l.wearImage,import.meta.url)));assert.ok(existsSync(new URL('../public'+l.image,import.meta.url)));}
});

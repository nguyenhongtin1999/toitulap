import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {DAY_RELIEF_STORIES,DAY_RELIEF_TOOLS} from '../content/day-relief.ts';
import {DAY_CARD_ART,DAY_STICKER_ATLAS} from '../content/day-card-art.ts';
import {GUIDES} from '../content/guides.ts';
import {reliefDestination} from '../lib/day-relief-destinations.ts';
import {prepareWritingPreview} from '../lib/writing-handoff.ts';
import {emptyWriting,HOME_PLANS} from '../lib/life-tools.ts';
import {emptyPaperNote,validPaperNote} from '../lib/paper-note.mjs';

test('every discovery story is tied to an actual published internal guide and a bundled image',()=>{
 assert.equal(new Set(DAY_RELIEF_STORIES.map(story=>story.id)).size,DAY_RELIEF_STORIES.length);
 for(const story of DAY_RELIEF_STORIES){
  assert.ok(story.guideContent,story.guide);assert.strictEqual(story.guideContent,GUIDES.find(guide=>guide.id===story.guide));assert.equal(story.guideContent.status,'published');assert.ok(story.guideContent.summary.length);
  assert.ok(story.peek.trim());assert.ok(story.value.trim());assert.ok(story.label.trim());
  if(story.image){assert.ok(story.alt.trim());assert.ok(existsSync(new URL('../public'+story.image,import.meta.url)),story.image);}
 }
});

test('the discovery set is finite and tool routes are explicit rather than inferred from private text',()=>{
 assert.equal(DAY_RELIEF_STORIES.length,6);assert.equal(DAY_RELIEF_STORIES.length%2,0);
 assert.deepEqual(DAY_RELIEF_TOOLS.map(tool=>[tool.app,tool.view]),[['meal','recipes'],['message',''],['money','bill'],['pack','']]);
 for(const value of [...DAY_RELIEF_STORIES,...DAY_RELIEF_TOOLS]){assert.equal('task' in value,false);assert.equal('dueOn' in value,false);assert.equal('duration' in value,false);assert.equal('completedAt' in value,false);}
});

test('every Today cover and tool has bundled artwork, including actual transparent WebP stickers',()=>{
 assert.ok(existsSync(new URL('../public'+DAY_STICKER_ATLAS,import.meta.url)));
 for(const item of [...DAY_RELIEF_STORIES,...DAY_RELIEF_TOOLS]){
  assert.ok(item.tag.trim());const art=DAY_CARD_ART[item.sticker];assert.ok(art,item.id);
  if('src' in art){const bytes=readFileSync(new URL('../public'+art.src,import.meta.url));assert.equal(bytes.subarray(0,4).toString('latin1'),'RIFF');assert.equal(bytes.subarray(8,16).toString('latin1'),'WEBPVP8X');assert.ok(bytes[20]&0x10,'artwork must retain its alpha channel');const w=bytes.readUIntLE(24,3)+1,h=bytes.readUIntLE(27,3)+1;assert.equal(w,h);assert.ok(w>=1024,'sharp enough on 3x screens');}
 }
});

test('each cover and tool has an explicit curated destination, including distinct food intents',()=>{
 for(const [origin,items] of [['story',DAY_RELIEF_STORIES],['tool',DAY_RELIEF_TOOLS]])for(const item of items){const route=reliefDestination('relief:'+origin+':'+item.id);assert.ok(route,item.id);assert.equal(route.app,item.app);}
 assert.equal(reliefDestination('relief:story:food').view,'pantry');assert.equal(reliefDestination('relief:tool:food').view,'recipes');
 assert.equal(reliefDestination('relief:rest').view,'atmosphere');
 const entry=reliefDestination('relief:story:keys');assert.ok(HOME_PLANS.some(plan=>plan.id===entry.zone));
 for(const id of ['relief:food','unknown','__proto__','constructor','relief:story:../../private'])assert.equal(reliefDestination(id),null);
});

test('message covers provide valid previews and renewal opens an unsaved note template without a deadline',()=>{
 for(const id of ['roommate','late','support']){const route=reliefDestination('relief:story:'+id),saved=emptyWriting();const before=JSON.stringify(saved),preview=prepareWritingPreview(saved,route.writing);assert.ok(preview);assert.equal(preview.draft,route.writing.draft);assert.equal(JSON.stringify(saved),before);}
 const renewal=reliefDestination('relief:story:renew');assert.ok(renewal.note.title);assert.ok(renewal.note.body);assert.ok(renewal.note.body.length<=1000);
 assert.equal(validPaperNote({...emptyPaperNote(),title:renewal.note.title,runs:[{text:renewal.note.body}]}),true);
 for(const key of ['promoted','dueOn','completedAt','amount'])assert.equal(key in renewal.note,false);
});

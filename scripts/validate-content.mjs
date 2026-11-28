import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GUIDES} from '../content/guides.ts';
const catalog=JSON.parse(await readFile(new URL('../content/editorial-catalog.json',import.meta.url),'utf8'));
assert.equal(catalog.length,24,'Keep the complete 24-item authoring source');
assert.equal(new Set(catalog.map(g=>g.canonical_id)).size,24,'Canonical IDs must be unique');
const development=JSON.parse(await readFile(new URL('../content/development-catalog.json',import.meta.url),'utf8'));
assert.equal(development.length,93);
const sources=new Map([...catalog,...development.filter(g=>g.canonical_id)].map(g=>[g.canonical_id,g]));
assert.equal(new Set(GUIDES.map(g=>g.id)).size,GUIDES.length,'Published IDs must be unique');
const routes={moving:['rooms','plan','handover'],homecare:['desk','kitchen','bed','entry','guest','clothes','clutter'],message:['roommate','landlord','work','decline','support','move','leave','cook','wish'],tasks:['work','learning','project','chores'],list:['shopping','recurring'],pack:['solo'],notes:['notes'],shopping:['all'],money:['budget','outing','bill'],today:['light']};
for(const g of GUIDES){
 const source=sources.get(g.id);
 assert.ok(source,`${g.id}: missing source`);
 assert.equal(g.sourceId,source.item_id);
 assert.ok(['reviewed_for_stage_2','reviewed_for_stage_3','implementation_reviewed'].includes(source.editorial_status),`${g.id}: an unreviewed draft cannot ship`);
 assert.equal(g.status,'published');
 assert.ok(Number.isInteger(g.version)&&g.version>0);
 assert.equal(g.source.line,source.line_start);
 assert.ok(routes[g.target]?.includes(g.variant),`${g.id}: unknown tool route/variant`);
 assert.equal(g.summary.length,3);
 assert.ok(g.steps.length>=1&&g.steps.length<=4);
 for(const field of ['title','category','duration','cta','light','done','caution','reviewedAt'])assert.ok(typeof g[field]==='string'&&g[field].trim(),`${g.id}: missing ${field}`);
 assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(g.reviewedAt));
 for(const text of [...g.summary,...g.steps])assert.ok(typeof text==='string'&&text.trim());
}
assert.equal(GUIDES.length,25,'This release publishes twenty-five curated guides');
console.log(`Content valid: ${GUIDES.length} published guides; 10 original source drafts remain held; 93 plan entries indexed.`);

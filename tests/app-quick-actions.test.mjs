import {MINI_APP_DIRECTORY} from '../content/mini-app-directory.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,mkdir,mkdtemp,rm} from 'node:fs/promises';
import {build} from 'esbuild';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {APP_QUICK_ACTIONS,appQuickActions,findAppQuickAction} from '../lib/app-quick-actions.ts';
import {HEALTH_APPS} from '../content/health-catalog.ts';
import {TRANSPORT_APPS} from '../content/transport-catalog.ts';
import {CLOTHING_APPS} from '../content/clothing-catalog.ts';
import {MOOD_TOOLS} from '../content/mood-catalog.ts';
test('every launcher app has specific shortcuts and no obsolete favorite or generic-open row',async()=>{
 const apps=MINI_APP_DIRECTORY.map(app=>app.id);assert.deepEqual(Object.keys(APP_QUICK_ACTIONS).sort(),apps.sort());
 for(const [app,actions]of Object.entries(APP_QUICK_ACTIONS)){assert.ok(actions.length>=2&&actions.length<=3);assert.equal(new Set(actions.map(a=>a.id)).size,actions.length);for(const action of actions){assert.ok(action.title&&action.note);assert.notEqual(action.id,'related-search');assert.doesNotMatch(action.title+' '+action.note,/Thêm vào Bộ nhanh|Mở mini app|Bật hẹn giờ|Đi thẳng đến hành động/);assert.equal(findAppQuickAction(app,action.id),action);if('app'in action.target)assert.ok(apps.includes(action.target.app));}}
 assert.deepEqual(appQuickActions('__proto__'),[]);assert.equal(findAppQuickAction('laundry','missing'),null);
});
test('shortcut destinations use the current native view IDs',()=>{
 const views={health:HEALTH_APPS.map(a=>a.id),transport:TRANSPORT_APPS.map(a=>a.id),clothing:CLOTHING_APPS.map(a=>a.id),mood:MOOD_TOOLS.map(a=>a.id),laundry:['plan','dose','dry'],meal:['recipes','pantry','plan'],money:['budget','cash','bill','ledger'],documents:['vault','dossiers','forms'],homecare:['clean','essentials','decor','chores'],moving:['rooms','plan','handover'],shopping:['new','now','later'],pets:['day','book','away'],mentalMath:['easy','medium']};
 for(const actions of Object.values(APP_QUICK_ACTIONS))for(const {target}of actions)if('app'in target&&target.view&&views[target.app])assert.ok(views[target.app].includes(target.view),target.app+':'+target.view);
});
test('real React hold/release, context menu, keyboard, focus and Back remain separate',async()=>{
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('launcher-test-',runtime));try{const file=dir+'/smoke.mjs';await build({entryPoints:[new URL('./app-quick-actions-ui-smoke.tsx',import.meta.url).pathname],outfile:file,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',logLevel:'warning'});const r=await promisify(execFile)(process.execPath,[file],{maxBuffer:2e6});console.log(r.stdout.trim());}finally{await rm(dir,{recursive:true,force:true});}
});

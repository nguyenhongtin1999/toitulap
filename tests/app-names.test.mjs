import test, {after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {HOME_APP_NAME, homeAppSourceLabel, homeAppActionLabel} from '../lib/app-names.mjs';
import {COLLECTION_APP_NAMES} from '../lib/collection-sources.mjs';
import {WALLET_SOURCE_NAMES} from '../lib/wallet-sources.mjs';
import {DAY_FEEDBACK_LABELS} from '../lib/day-preferences.mjs';
import {assistantApp} from '../lib/assistant-catalog.mjs';
import {coachToolGroups} from '../lib/coach-tools.mjs';
import {recordLabels} from '../lib/backup-records.mjs';

const runtime = new URL('../.sites-runtime/', import.meta.url);
await mkdir(runtime, {recursive:true});
const dir = await mkdtemp(new URL('app-names-', runtime));
after(() => rm(dir, {recursive:true, force:true}));
await build({stdin:{contents:"export * from './lib/task-hub.ts'; export * from './lib/task-comfort.mjs'; export * from './lib/collections.ts'; export * from './lib/collections-content.ts'; export * from './lib/saved-library.ts'; export {GUIDES} from './content/guides.ts';", resolveDir:new URL('../',import.meta.url).pathname, loader:'ts'}, outfile:dir+'/names.mjs', bundle:true, platform:'node', format:'esm', packages:'external', logLevel:'warning'});
const {HUB_APP_NAMES, COLLECTION_TOOL_NAMES, COLLECTION_PRESETS, GUIDES, collectTaskHub, selectHubEntries, taskBoardView, filterSavedLibrary, groupSavedLibrary, resolveCollectionContent} = await import(pathToFileURL(dir+'/names.mjs').href);

test('all destination catalogs use Nhà ở with stable IDs', () => {
  for (const name of [HUB_APP_NAMES.homecare, COLLECTION_APP_NAMES.homecare, COLLECTION_TOOL_NAMES.homecare, WALLET_SOURCE_NAMES.homecare, DAY_FEEDBACK_LABELS.home, recordLabels['ttl-life-home-v1'], assistantApp('homecare').title]) assert.equal(name, HOME_APP_NAME);
  assert.deepEqual(assistantApp('homecare').action, {label:'Mở Nhà ở', appId:'homecare'});
  assert.equal(GUIDES.filter(g=>g.category===HOME_APP_NAME).length,8);
  assert.equal(GUIDES.some(g=>g.category==='Nhà'),false);
  for (const preset of COLLECTION_PRESETS) for (const item of preset.items.filter(i=>i.kind==='tool'&&i.refId==='homecare')) assert.equal(item.title, HOME_APP_NAME);
  const legacy = {kind:'tool', refId:'homecare', title:'Nhà dễ thở'}, before = JSON.stringify(legacy);
  assert.equal(resolveCollectionContent(legacy,{}).title, HOME_APP_NAME);
  assert.equal(JSON.stringify(legacy), before);
});

test('current and legacy search phrases find the canonical mini app', () => {
  for (const query of ['Nhà ở','nha o','Nhà','Nhà dễ thở','dọn phòng']) {
    const app = coachToolGroups(query).flatMap(g=>g.apps).find(a=>a.id==='homecare');
    assert.equal(app?.title, HOME_APP_NAME, query);
    assert.equal(app?.action.appId, 'homecare');
  }
});

test('Việc and Đã lưu find home sources by the new name without changing saved content', () => {
  const items = [{id:'old-source',text:'Nhà có bé',createdAt:'10:00',promoted:true,done:false,source:'Nhà · Vệ sinh',notes:''}];
  const before = JSON.stringify(items), at = Date.parse('2026-11-02T10:00:00Z');
  const entries = collectTaskHub({items,values:{},at});
  assert.equal(entries[0].title, 'Nhà có bé');
  assert.equal(entries[0].detail, 'Nhà ở · Vệ sinh');
  assert.equal(selectHubEntries(entries,{app:'all',query:'nha o',filter:'all',sort:'smart',today:'2026-11-02'}).length,1);
  assert.equal(taskBoardView({items,filter:'active',query:'Nhà ở',today:'2026-11-02'}).total,1);
  assert.equal(JSON.stringify(items), before);
  const saved = [{key:'record:house-project:keep',app:'homecare',title:'Nhà của mình',subtitle:'Dự tính góc sống',label:'Bản đã giữ',folders:[],keptAt:at}];
  const savedBefore = JSON.stringify(saved);
  assert.equal(filterSavedLibrary(saved,{query:'Nhà ở'})[0].key, saved[0].key);
  assert.equal(groupSavedLibrary(saved)[0].name, HOME_APP_NAME);
  assert.equal(JSON.stringify(saved), savedBefore);
});

test('old system labels are display aliases; ordinary home text stays intact', () => {
  for (const old of ['Nhà','Nhà dễ thở']) {
    assert.equal(homeAppSourceLabel(old),HOME_APP_NAME);
    assert.equal(homeAppSourceLabel(old+' · Chỗ làm'),HOME_APP_NAME+' · Chỗ làm');
  }
  for (const text of ['Nhà ở','Nhà của mình','Nhà mạng','Nhà thuê','VIỆC NHÀ','Nhà dễ sống, theo cách mình.']) assert.equal(homeAppSourceLabel(text),text);
  const action = {appId:'homecare',label:'Mở Nhà',recordId:'keep'};
  assert.equal(homeAppActionLabel(action),'Mở Nhà ở');
  assert.equal(action.label,'Mở Nhà');
  assert.equal(homeAppActionLabel({...action,label:'Mở Nhà ở'}),'Mở Nhà ở');
  assert.equal(homeAppActionLabel({appId:'pets',label:'Nhà có bé'}),'Nhà có bé');
});

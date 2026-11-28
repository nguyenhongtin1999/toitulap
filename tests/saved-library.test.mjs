import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm,readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {newCollection,newCollectionItem} from '../lib/collections-records.mjs';
import {toggleSavedId} from '../lib/personal-library.mjs';
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('saved-library-test-',runtime));after(()=>rm(dir,{recursive:true,force:true}));
await build({entryPoints:[new URL('../lib/saved-library.ts',import.meta.url).pathname,new URL('../lib/collection-native.ts',import.meta.url).pathname],outdir:dir,bundle:true,format:'esm',platform:'node',packages:'external',logLevel:'warning'});
const {buildSavedLibrary,filterSavedLibrary,parseSavedFeed,SAVED_FILTERS}=await import(pathToFileURL(dir+'/saved-library.js').href);
const {collectCollectionNative,nativeCollectionSource,COLLECTION_NATIVE_LIBRARY}=await import(pathToFileURL(dir+'/collection-native.js').href);
const at=Date.now(),recipe=COLLECTION_NATIVE_LIBRARY.find(r=>r.refId==='recipe'),look=COLLECTION_NATIVE_LIBRARY.find(r=>r.refId==='clothing-look'),petGuide=COLLECTION_NATIVE_LIBRARY.find(r=>r.refId==='pet-guide');
const folder=(id,name,sources=[],extra={})=>({...newCollection({id,name,presentation:'auto',items:sources.map((s,i)=>newCollectionItem({...s,id:id+'-item-'+i},at+i))},at),...extra});
const base=(extra={})=>{const input={entries:[],savedIds:[],folders:[],records:COLLECTION_NATIVE_LIBRARY,values:{},checklists:{saved:[],custom:[],runs:[]},...extra};return {...input,context:{tasks:[],checklists:input.checklists,reading:{checks:{}},at,nativeReady:true,nativeRecords:input.records}};};
test('one original source is shown once with every folder and its independent favorite retained',()=>{
 const input=base({folders:[folder('col-a','Góc bếp',[nativeCollectionSource(recipe)]),folder('col-b','Món nhanh',[nativeCollectionSource(recipe)])],values:{pantry:{os:{favorites:[recipe.runId]}}}}),before=JSON.stringify(input);
 const rows=buildSavedLibrary(input);assert.equal(rows.length,1);assert.equal(rows[0].title,recipe.title);assert.deepEqual(rows[0].folders.map(f=>f.name),['Góc bếp','Món nhanh']);assert.deepEqual(rows[0].marks,[{kind:'meal',id:recipe.runId}]);assert.equal(JSON.stringify(input),before);
 const withoutStar=buildSavedLibrary(base({...input,values:{pantry:{os:{favorites:[]}}}}));assert.equal(withoutStar.length,1);assert.equal(withoutStar[0].folders.length,2);assert.equal(withoutStar[0].marks.length,0);
});
test('saved sources retain native favorites and checklist templates while excluding old mini app bookmarks',()=>{
 const records=collectCollectionNative({values:{},extras:{tasks:[{id:'private-note',text:'Không đánh dấu lưu',promoted:false}]}});
 const input=base({records,entries:[{id:'app:meal',title:'Ăn uống',note:'Bếp nhỏ',kind:'Công cụ'}],savedIds:['app:meal','app:meal'],values:{pantry:{os:{favorites:[recipe.runId]}},clothing:{pins:[look.runId],boards:[]},pets:{extras:{savedGuides:[petGuide.runId]}}},checklists:{saved:['day-start'],custom:[],runs:[]}});
 const rows=buildSavedLibrary(input);assert.deepEqual([...new Set(rows.map(r=>r.category))].sort(),['checklists','clothing','guides','recipes']);assert.equal(rows.length,4);assert.equal(rows.some(r=>r.source.runId==='private-note'),false);assert.equal(rows.some(r=>r.source.kind==='tool'),false);
});
test('mini apps kept in older folders never enter Saved or its counts; source records remain intact',()=>{
 const input=base({folders:[folder('col-mixed','Bếp của tôi',[{kind:'tool',refId:'meal',title:'Ăn uống'},nativeCollectionSource(recipe)]),folder('col-tools','Công cụ',[{kind:'tool',refId:'money',title:'Ví tự lập'}])],entries:[{id:'app:meal',title:'Ăn uống',note:'Bếp nhỏ',kind:'Công cụ'}],savedIds:['app:meal']}),before=JSON.stringify(input);
 const rows=buildSavedLibrary(input);assert.equal(rows.length,1);assert.equal(rows[0].source.runId,recipe.runId);assert.equal(rows[0].folders[0].id,'col-mixed');assert.equal(SAVED_FILTERS.some(([id])=>id==='tools'),false);assert.equal(JSON.stringify(input),before);
});
test('catalogue availability alone never adds hundreds of unsaved articles or app data',()=>{assert.equal(buildSavedLibrary(base()).length,0);});
test('the laundry bookmark and folder resolve the current editorial title without changing the source',()=>{
 const original=COLLECTION_NATIVE_LIBRARY.find(r=>r.refId==='laundry-guide'&&r.runId==='rescue');
 assert.ok(original);
 const records=collectCollectionNative({values:{},extras:{laundryEditorial:{id:'rescue',label:'Máy giặt dừng khi vắt',hint:'',keywords:[],position:1,imageId:null}}});
 const savedId='laundry-guide:rescue';
 const input=base({records,folders:[folder('col-laundry','Giặt đồ',[nativeCollectionSource(original)])],savedIds:[savedId],entries:[{id:savedId,title:original.title,kind:'Hướng dẫn'}]});
 const [entry,...others]=buildSavedLibrary(input);
 assert.equal(others.length,0);
 assert.equal(entry.title,'Máy giặt dừng khi vắt');
 assert.equal(entry.source.refId,'laundry-guide');
 assert.equal(entry.source.runId,'rescue');
 assert.equal(entry.category,'guides');
 assert.deepEqual(entry.marks,[{kind:'laundry',id:savedId}]);
 assert.equal(input.folders[0].items[0].title,original.title);
});
test('current names and missing originals resolve without deleting pointers or exposing blocked favorite groups',()=>{
 const note=collectCollectionNative({values:{},extras:{tasks:[{id:'note-one',text:'Tên mới',notes:'Nội dung hiện tại',promoted:false}]}}).find(r=>r.refId==='note');
 const f=folder('col-note','Ghi chép',[{kind:'record',refId:'note',runId:'note-one',title:'Tên cũ'}]);
 const rows=buildSavedLibrary(base({records:[...COLLECTION_NATIVE_LIBRARY,note],folders:[f],values:{pantry:{os:{favorites:[recipe.runId]}}},conflicts:{pantry:true}}));assert.equal(rows.length,1);assert.equal(rows[0].title,'Tên mới');assert.equal(rows[0].missing,false);
 const missing=buildSavedLibrary(base({folders:[f]}));assert.equal(missing[0].missing,true);assert.equal(missing[0].title,'Tên cũ');assert.equal(f.items.length,1);
});
test('trashed folders are excluded and inline notes remain distinct rather than collapsing by empty IDs',()=>{
 const f=folder('col-a','Mỗi ngày',[{kind:'note',title:'Ý tưởng một',note:'Chi tiết'},{kind:'note',title:'Ý tưởng hai',note:'Chi tiết'}]);const trash=folder('col-trash','Đã xoá',[nativeCollectionSource(recipe)],{deletedAt:at});
 const rows=buildSavedLibrary(base({folders:[f,trash]}));assert.equal(rows.length,2);assert.equal(new Set(rows.map(r=>r.key)).size,2);assert.ok(rows.every(r=>r.folders[0].id==='col-a'));
});
test('Vietnamese search matches all words across current titles, folder names and source; sorting never mutates input',()=>{
 const rows=buildSavedLibrary(base({folders:[folder('col-a','Góc bếp',[nativeCollectionSource(recipe)]),folder('col-b','Gu của tôi',[nativeCollectionSource(look)])]})),before=JSON.stringify(rows);
 assert.equal(filterSavedLibrary(rows,{query:'goc bep',category:'recipes',app:'meal'}).length,1);assert.equal(filterSavedLibrary(rows,{query:'goc bep khongco'}).length,0);assert.equal(filterSavedLibrary(rows,{category:'clothing'}).length,1);assert.equal(filterSavedLibrary(rows,{app:'pets'}).length,0);filterSavedLibrary(rows,{sort:'name'});assert.equal(JSON.stringify(rows),before);
});
test('community pagination data has stable distinct post keys and curated media is deduplicated with its folder',()=>{
 const media=COLLECTION_NATIVE_LIBRARY.find(r=>r.refId==='media'),feed=parseSavedFeed({saved:['post:first','post:second',media.runId],posts:[{id:'first',body:'Bài đầu\nChi tiết',author_name:'A',created_at:at},{id:'second',body:'Bài sau',author_name:'B',created_at:at}],next:'next-cursor'});
 const rows=buildSavedLibrary(base({feed,folders:[folder('col-a','Đọc sau',[nativeCollectionSource(media)])]}));assert.equal(rows.length,3);assert.equal(new Set(rows.map(r=>r.key)).size,3);assert.deepEqual(rows.filter(r=>r.postId).map(r=>r.postId),['first','second']);assert.equal(rows.find(r=>r.source.runId===media.runId).folders.length,1);assert.equal(rows.find(r=>r.source.runId===media.runId).marks[0].kind,'community');
 assert.throws(()=>parseSavedFeed({saved:[],posts:[{id:'bad',body:'x'}],next:null}));assert.throws(()=>parseSavedFeed({saved:[{}],posts:[],next:null}));assert.throws(()=>parseSavedFeed({saved:[],posts:[],next:{}}));
});
test('guide saves preserve historical IDs but all new mini app save attempts are rejected',()=>{
 const allowed=['guide:one','guide:two','app:meal'];assert.deepEqual(toggleSavedId('["older:entry","app:meal","guide:one"]','guide:one',allowed),['older:entry','app:meal']);assert.deepEqual(toggleSavedId('["older:entry","app:meal"]','guide:two',allowed),['older:entry','app:meal','guide:two']);assert.throws(()=>toggleSavedId('[]','app:meal',allowed),/không lưu mini app/);assert.throws(()=>toggleSavedId('broken','guide:one',allowed));assert.throws(()=>toggleSavedId('[null]','guide:one',allowed));assert.throws(()=>toggleSavedId('[]','unknown',allowed));assert.throws(()=>toggleSavedId(JSON.stringify(Array.from({length:1000},(_,i)=>'old:'+i)),'guide:one',allowed));
});
test('utility navigation opens real sources and retains the requested hidden mini app header action',async()=>{
 const page=await readFile(new URL('../app/page.tsx',import.meta.url),'utf8');assert.match(page,/onOpenSavedSource=\{openCollectionSource\}/);assert.match(page,/onOpenCollections=\{id=>openCollection\(id\|\|null\)\}/);assert.match(page,/onOpenSavedExplore=.*filter:"saved"/);assert.doesNotMatch(page,/<MiniAppHeader[^\n]*collectionAction=/);
 assert.doesNotMatch(page,/toggleSaved\(`app:/);
 const component=await readFile(new URL('../components/personal-menu.tsx',import.meta.url),'utf8');assert.match(component,/view === "saved" && <SavedWorkspace/);assert.match(component,/subscribeAppStorage/);assert.match(component,/if\(!appStorage.setItem\(SAVED_KEY/);
});

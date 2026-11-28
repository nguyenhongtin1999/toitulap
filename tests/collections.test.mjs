import test,{after} from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {build} from 'esbuild';
import {COLLECTIONS_KEY,COLLECTION_PRESENTATIONS,COLLECTION_COLORS,COLLECTION_STICKERS,COLLECTION_PICKER_STICKERS,COLLECTION_COVERS,collectionCoverImages,emptyCollections,newCollection,newCollectionItem,reduceCollections,validCollectionsRecord,collectionTaskState,collectionURL} from '../lib/collections-records.mjs';
import {collectionPresentation,collectionGroups,collectionFileLabel,collectionCoverBadge,collectionDestinations,sortCollectionItems} from '../lib/collection-presentation.mjs';
import {normalizeRecords} from '../lib/account-data.mjs';
import {parseBackup,recordLabels} from '../lib/backup-records.mjs';
import {emptyChecklists,checklistPeriod} from '../lib/checklists.mjs';

const at=Date.parse('2026-10-24T03:00:00Z');
const folder=(id='col-first',items=[])=>newCollection({id,name:'Chuyển trọ',presentation:'auto',cover:'/house-assets/bedroom.webp',items},at);
const item=(extra={})=>newCollectionItem({id:'ci-first',kind:'task',title:'Hẹn xem phòng',refId:'task-first',...extra},at);
const create=(f=folder())=>reduceCollections(emptyCollections(),{type:'create',folder:f},at);
const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});
const dir=await mkdtemp(new URL('collections-tests-',runtime)),outfile=dir+'/content.mjs';
await Promise.all([build({entryPoints:[new URL('../lib/collections-content.ts',import.meta.url).pathname],outfile,bundle:true,platform:'node',format:'esm',packages:'external',logLevel:'warning'}),build({entryPoints:[new URL('../lib/collections.ts',import.meta.url).pathname],outfile:dir+'/presets.mjs',bundle:true,platform:'node',format:'esm',logLevel:'warning'})]);
const {resolveCollectionContent}=await import(pathToFileURL(outfile).href);after(()=>rm(dir,{recursive:true,force:true}));
const {COLLECTION_PRESETS}=await import(pathToFileURL(dir+'/presets.mjs').href);

test('every starter creates a valid folder with real, correctly named sources that still open',()=>{
  assert.equal(new Set(COLLECTION_PRESETS.map(preset=>preset.name)).size,COLLECTION_PRESETS.length);
  const context={tasks:[],checklists:emptyChecklists(),reading:{checks:{}},at};
  for(const [index,preset] of COLLECTION_PRESETS.entries()){
    const items=preset.items.map((source,i)=>newCollectionItem({...source,id:'ci-preset-'+i},at));
    const value=create(newCollection({...preset,id:'col-preset-'+index,items},at));
    assert.equal(validCollectionsRecord(value),true,preset.name);
    for(const item of items){const content=resolveCollectionContent(item,context);assert.equal(content.missing,false,preset.name+': '+item.refId);assert.equal(content.title,item.title,preset.name+': '+item.refId);}
  }
});

test('existing account data gains an optional validated record without rewriting old keys',()=>{
  const previous={'ttl-os-completed':JSON.stringify(['a'])},data=create();
  assert.deepEqual(normalizeRecords(previous),previous);
  const clean=normalizeRecords({...previous,[COLLECTIONS_KEY]:JSON.stringify(data)});
  assert.deepEqual(JSON.parse(clean[COLLECTIONS_KEY]),data);
  assert.equal(clean['ttl-os-completed'],previous['ttl-os-completed']);
  assert.equal(normalizeRecords({[COLLECTIONS_KEY]:JSON.stringify({...data,version:99})})[COLLECTIONS_KEY],undefined);
});
test('source saving is idempotent, while different checklist runs remain distinct',()=>{
  let data=create();data=reduceCollections(data,{type:'add',folderId:'col-first',item:item()},at);
  data=reduceCollections(data,{type:'add',folderId:'col-first',item:item({id:'ci-other'})},at+1);
  assert.equal(data.folders[0].items.length,1);
  const checklist=runId=>item({id:'ci-'+runId,kind:'checklist',refId:'view-room',runId});
  for(const id of ['run-one','run-two'])data=reduceCollections(data,{type:'add',folderId:'col-first',item:checklist(id)},at+2);
  assert.equal(data.folders[0].items.length,3);assert.equal(data.lastFolderId,'col-first');
});
test('only one active folder is pinned; trash and restore preserve the original references',()=>{
  let data=create(folder('col-first',[item()]));data=reduceCollections(data,{type:'create',folder:folder('col-second')},at+1);
  data=reduceCollections(data,{type:'pin',folderId:'col-first'},at+2);data=reduceCollections(data,{type:'pin',folderId:'col-second'},at+3);
  assert.deepEqual(data.folders.map(folder=>folder.pinned),[false,true]);
  data=reduceCollections(data,{type:'trash',folderId:'col-first'},at+4);
  assert.throws(()=>reduceCollections(data,{type:'add',folderId:'col-first',item:item({id:'ci-new',refId:'task-new'})}),/Khôi phục/);
  data=reduceCollections(data,{type:'restore',folderId:'col-first'},at+5);
  assert.equal(data.folders[0].items[0].refId,'task-first');assert.equal(data.folders[0].deletedAt,undefined);
});
test('completion is read from the original task, including reopen, park, trash and missing states',()=>{
  const source=item(),task={id:'task-first',text:'Hẹn xem phòng đã sửa',done:false,promoted:true};
  assert.equal(collectionTaskState(source,[task]).title,task.text);
  assert.equal(collectionTaskState(source,[{...task,done:true}]).done,true);
  assert.equal(collectionTaskState(source,[task]).done,false);
  assert.equal(collectionTaskState(source,[{...task,deletedAt:at}]).actionable,false);
  assert.equal(collectionTaskState(source,[{...task,archivedAt:at}]).label,'Đang tạm cất');
  assert.equal(collectionTaskState(source,[]).missing,true);assert.equal(source.title,'Hẹn xem phòng');
});
test('unsafe links, external image fetches, duplicate ids and oversized photos are rejected',()=>{
  assert.equal(collectionURL('javascript:alert(1)'),'');assert.equal(collectionURL('https://user:pass@example.com'),'');
  assert.equal(validCollectionsRecord(create(folder('col-first',[item({kind:'link',url:'https://example.com',refId:''})]))),true);
  for(const image of ['https://example.com/image.jpg','data:image/svg+xml;base64,AAAA','data:image/jpeg;base64,'+'A'.repeat(19000)])assert.equal(validCollectionsRecord({...create(),folders:[{...folder(),cover:image}]}),false);
  assert.equal(validCollectionsRecord({...create(),folders:[folder(),folder()]}),false);
});
test('native export and import preserve folder metadata, notes, images and task references',()=>{
  const photo=item({id:'ci-photo',kind:'photo',refId:'',image:'data:image/jpeg;base64,AAAA',note:'Phòng số 2'}),data=create(folder('col-first',[item(),photo]));
  const raw=JSON.stringify({app:'Tôi Tự Lập',data:{[COLLECTIONS_KEY]:JSON.stringify(data)}}),backup=parseBackup(raw);
  assert.equal(backup.candidates.length,1);assert.deepEqual(JSON.parse(backup.candidates[0].value),data);
  assert.ok(recordLabels[COLLECTIONS_KEY].includes('Bộ sưu tập'));
});
test('checklist source resolution follows a specific run and never changes the checklist',()=>{
  const records=emptyChecklists(),templateId='buy-smart';
  const run={id:'run-current',templateId,title:'Món mua đang cân nhắc',cadence:'once',period:checklistPeriod('once',at),archived:false,updatedAt:at,items:[{id:'one',label:'Đối chiếu nhu cầu',done:false}]};
  records.runs=[run];const before=JSON.stringify(records),source=item({kind:'checklist',refId:templateId,runId:run.id});
  const context={tasks:[],checklists:records,reading:{checks:{}},at};
  assert.equal(resolveCollectionContent(source,context).source.runId,run.id);assert.equal(resolveCollectionContent(source,context).done,false);
  const complete={...context,checklists:{...records,runs:[{...run,items:[{...run.items[0],done:true}]}]}};
  assert.equal(resolveCollectionContent(source,complete).done,true);assert.equal(JSON.stringify(records),before);
  assert.equal(resolveCollectionContent({...source,runId:'run-removed'},context).missing,true);
});
test('the next step respects deferred tasks and waiting or intention stages',()=>{
  const source=item(),task={id:'task-first',text:'Hẹn xem phòng',done:false,promoted:true},base={tasks:[task],checklists:emptyChecklists(),reading:{checks:{}},at};
  assert.equal(resolveCollectionContent(source,base).next,task.text);
  for(const patch of [{dueOn:'2026-11-01'},{hub:{stage:'waiting'}},{hub:{stage:'intention'}},{done:true},{deletedAt:at}])assert.equal(resolveCollectionContent(source,{...base,tasks:[{...task,...patch}]}).next,undefined);
});
test('old folders retain their photo presentation, and new materials survive account and backup normalization',()=>{
  const old=create(newCollection({id:'col-first',name:'Bộ cũ'},at));assert.equal(old.folders[0].presentation,undefined);assert.equal(collectionPresentation(old.folders[0]),'photos');
  for(const presentation of COLLECTION_PRESENTATIONS)for(const color of COLLECTION_COLORS){
    const data=reduceCollections(old,{type:'update',folderId:'col-first',patch:{presentation,color}},at+1);
    assert.equal(validCollectionsRecord(data),true);
    const record=normalizeRecords({[COLLECTIONS_KEY]:JSON.stringify(data)});
    const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:record}));
    assert.deepEqual(JSON.parse(backup.candidates[0].value),data);
  }
  assert.equal(validCollectionsRecord({...old,folders:[{...old.folders[0],presentation:'unknown'}]}),false);
});
test('automatic presentation and content groups follow real item kinds without moving or copying source data',()=>{
  const items=[item(),item({id:'ci-guide',kind:'guide',refId:'a-guide'}),item({id:'ci-note',kind:'note',refId:'',note:'Điều cần hỏi'}),item({id:'ci-file',kind:'file',refId:'',url:'https://example.com/file.pdf'}),item({id:'ci-guide2',kind:'guide',refId:'another-guide'})];
  const before=JSON.stringify(items),value={...folder('col-first',items),presentation:'auto'};
  assert.equal(collectionPresentation(value),'documents');assert.equal(collectionPresentation({...value,items:[]}),'documents');
  const groups=collectionGroups(items,'files');assert.deepEqual(groups.map(group=>group.id),['files','documents','cards','notes']);
  assert.deepEqual(groups.find(group=>group.id==='documents').items.map(item=>item.id),['ci-guide','ci-guide2']);
  assert.equal(groups[0].items[0],items[3]);assert.equal(JSON.stringify(items),before);
});
test('file references validate safe URLs and formats, resolve titles and survive a style change',()=>{
  const file=item({kind:'file',refId:'',url:'https://example.com/ho-so.pdf',fileType:'pdf'}),data=create(folder('col-first',[file]));
  assert.equal(validCollectionsRecord(data),true);assert.equal(collectionFileLabel(file),'PDF');assert.equal(collectionFileLabel({...file,fileType:'other',url:'https://example.com/file.docx'}),'DOCX');
  const view=resolveCollectionContent(file,{tasks:[],checklists:emptyChecklists(),reading:{checks:{}},at});
  assert.equal(view.kindLabel,'Tệp · PDF');assert.equal(view.source.url,file.url);
  const changed=reduceCollections(data,{type:'update',folderId:'col-first',patch:{presentation:'files',color:'pearl'}},at+1);
  assert.deepEqual(changed.folders[0].items,[file]);
  const backup=parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:{[COLLECTIONS_KEY]:JSON.stringify(changed)}}));
  assert.deepEqual(JSON.parse(backup.candidates[0].value),changed);
  for(const patch of [{url:''},{url:'javascript:alert(1)'},{url:'https://user:pass@example.com/a.pdf'},{fileType:'exe'}])assert.equal(validCollectionsRecord({...data,folders:[folder('col-first',[{...file,...patch}])]}),false);
});
test('moving an entry is atomic and preserves photo data, notes, source IDs, and creation time',()=>{
  const photo=item({kind:'photo',refId:'',image:'data:image/jpeg;base64,AAAA',note:'Một góc cần giữ'}),source=folder('col-first',[photo,item({id:'ci-linked'})]);
  let data=reduceCollections(create(source),{type:'create',folder:{...folder('col-second'),presentation:'auto',color:'coral'}},at+1);
  const before=JSON.stringify(data);
  for(const entry of source.items)data=reduceCollections(data,{type:'move-item',folderId:'col-first',toFolderId:'col-second',itemId:entry.id},at+2);
  assert.equal(data.folders[0].items.length,0);assert.deepEqual(data.folders[1].items,source.items);assert.equal(data.lastFolderId,'col-second');
  assert.equal(data.folders[1].items[0],photo);assert.equal(data.folders[1].items[1].refId,'task-first');assert.equal(JSON.parse(before).folders[0].items.length,2);
  const account=normalizeRecords({[COLLECTIONS_KEY]:JSON.stringify(data)});
  assert.deepEqual(JSON.parse(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:account})).candidates[0].value),data);
});
test('a failed move never removes its source, including duplicate refs, deleted or full destinations',()=>{
  const source=item(),base=reduceCollections(create(folder('col-first',[source])),{type:'create',folder:folder('col-second',[item({id:'ci-existing'})])},at+1),before=JSON.stringify(base);
  assert.throws(()=>reduceCollections(base,{type:'move-item',folderId:'col-first',toFolderId:'col-second',itemId:source.id}),/đã có/);
  const full={...base,folders:[base.folders[0],folder('col-second',Array.from({length:100},(_,i)=>item({id:'ci-'+i,refId:'task-'+i})))]};
  assert.throws(()=>reduceCollections(full,{type:'move-item',folderId:'col-first',toFolderId:'col-second',itemId:source.id}),/100 mục/);
  const deleted=reduceCollections(base,{type:'trash',folderId:'col-second'},at+2);
  assert.throws(()=>reduceCollections(deleted,{type:'move-item',folderId:'col-first',toFolderId:'col-second',itemId:source.id}),/không còn/);
  assert.throws(()=>reduceCollections(base,{type:'move-item',folderId:'col-first',toFolderId:'col-first',itemId:source.id}),/bộ khác/);
  assert.equal(JSON.stringify(base),before);assert.equal(full.folders[0].items[0],source);assert.equal(deleted.folders[0].items[0],source);
});
test('creating a destination and moving there uses one valid record, respecting folder limits',()=>{
  const source=item({kind:'file',refId:'',url:'https://example.com/a.pdf',fileType:'pdf'}),base=create(folder('col-first',[source]));
  const result=reduceCollections(base,{type:'move-item',folderId:'col-first',itemId:source.id,folder:{...folder('col-new'),presentation:'files',color:'pearl'}},at+1);
  assert.equal(result.folders.length,2);assert.equal(result.folders[0].items.length,0);assert.deepEqual(result.folders[1].items,[source]);
  const limit={...base,folders:[base.folders[0],...Array.from({length:29},(_,i)=>folder('col-'+i))]};
  assert.throws(()=>reduceCollections(limit,{type:'move-item',folderId:'col-first',itemId:source.id,folder:folder('col-extra')}),/30 bộ/);
  assert.equal(limit.folders.length,30);assert.equal(limit.folders[0].items[0],source);
  const run=id=>item({id:'ci-'+id,kind:'checklist',refId:'view-room',runId:id});
  const runs=reduceCollections(create(folder('col-first',[run('one')])),{type:'create',folder:folder('col-second',[run('two')])},at+2);
  assert.equal(reduceCollections(runs,{type:'move-item',folderId:'col-first',toFolderId:'col-second',itemId:'ci-one'}).folders[1].items.length,2);
});
test('cover badges describe mixed files honestly and matching destinations precede unrelated folders',()=>{
  const pdf=item({id:'ci-pdf',kind:'file',refId:'',url:'https://example.com/a.pdf',fileType:'pdf'}),zip=item({id:'ci-zip',kind:'file',refId:'',url:'https://example.com/b.zip',fileType:'zip'});
  assert.equal(collectionCoverBadge({...folder(),presentation:'files',items:[pdf]}),'PDF · 1 tệp');assert.equal(collectionCoverBadge({...folder(),presentation:'files',items:[pdf,zip]}),'2 tệp');
  const folders=[{...folder('col-photo'),presentation:'photos',updatedAt:at+4},{...folder('col-file'),presentation:'files'},{...folder('col-auto'),pinned:true},{...folder('col-deleted'),presentation:'files',deletedAt:at}];
  assert.deepEqual(collectionDestinations(folders,pdf).map(folder=>folder.id),['col-file','col-auto']);assert.equal(folders[0].id,'col-photo');
  const items=[{...pdf,createdAt:at},{...zip,createdAt:at+1}],first=items[0];assert.deepEqual(sortCollectionItems(items,'newest').map(item=>item.id),['ci-zip','ci-pdf']);
  assert.deepEqual(sortCollectionItems(items,'name',entry=>entry.id==='ci-pdf'?'Z đã đổi tên':'A đã đổi tên').map(item=>item.id),['ci-zip','ci-pdf']);assert.equal(items[0],first);
});


test('fixed folder types reject incompatible additions, while automatic folders accept every supported kind',()=>{
  const samples=[item({id:'ci-checklist',kind:'checklist',refId:'view-room'}),item({id:'ci-guide',kind:'guide',refId:'guide-a'}),item(),item({id:'ci-tool',kind:'tool',refId:'moving'}),item({id:'ci-note',kind:'note',refId:''}),item({id:'ci-link',kind:'link',refId:'',url:'https://example.com/a'}),item({id:'ci-photo',kind:'photo',refId:'',image:'data:image/jpeg;base64,AAAA'}),item({id:'ci-file',kind:'file',refId:'',url:'https://example.com/a.pdf',fileType:'pdf'})];
  const expected={documents:['checklist','guide'],cards:['task','tool','link'],notes:['note'],photos:['photo'],files:['file'],auto:samples.map(value=>value.kind)};
  for(const [presentation,kinds] of Object.entries(expected))for(const source of samples){
    const base=create({...folder(),presentation}),before=JSON.stringify(base);
    if(kinds.includes(source.kind))assert.equal(reduceCollections(base,{type:'add',folderId:'col-first',item:source}).folders[0].items[0],source);
    else{assert.throws(()=>reduceCollections(base,{type:'add',folderId:'col-first',item:source}),/đúng loại/);assert.throws(()=>create({...folder(),presentation,items:[source]}),/đúng loại/);}
    assert.equal(JSON.stringify(base),before);
  }
});
test('type changes preserve historical mixed content, and rejected moves never remove it from the source',()=>{
  const note=item({kind:'note',refId:'',note:'Giữ lại bản cũ'}),base=create(folder('col-first',[note]));
  const changed=reduceCollections(base,{type:'update',folderId:'col-first',patch:{presentation:'photos'}});
  assert.equal(validCollectionsRecord(changed),true);assert.deepEqual(changed.folders[0].items,[note]);
  assert.equal(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:{[COLLECTIONS_KEY]:JSON.stringify(changed)}})).candidates.length,1);
  assert.throws(()=>reduceCollections(changed,{type:'add',folderId:'col-first',item:{...note,id:'ci-another'}}),/đúng loại/);
  const target={...folder('col-files'),presentation:'files'},two=reduceCollections(base,{type:'create',folder:target}),before=JSON.stringify(two);
  assert.throws(()=>reduceCollections(two,{type:'move-item',folderId:'col-first',toFolderId:'col-files',itemId:note.id}),/đúng loại/);
  assert.equal(JSON.stringify(two),before);
  assert.throws(()=>reduceCollections(base,{type:'move-item',folderId:'col-first',folder:target,itemId:note.id}),/đúng loại/);
  assert.equal(base.folders.length,1);assert.equal(base.folders[0].items[0],note);
});
test('all 22 folder icons survive account normalization and backup import, retaining the original six IDs',()=>{
  assert.equal(COLLECTION_STICKERS.length,22);assert.equal(new Set(COLLECTION_STICKERS).size,22);
  assert.equal(COLLECTION_PICKER_STICKERS.length,16);assert.equal(new Set(COLLECTION_PICKER_STICKERS).size,16);
  assert.ok(COLLECTION_PICKER_STICKERS.every(icon=>COLLECTION_STICKERS.includes(icon)));
  assert.deepEqual(COLLECTION_STICKERS.slice(0,6),['house','cooking','bag','trip','heart','sparkles']);
  for(const sticker of COLLECTION_STICKERS){
    const value=create({...folder(),sticker});const clean=normalizeRecords({[COLLECTIONS_KEY]:JSON.stringify(value)});
    assert.equal(JSON.parse(clean[COLLECTIONS_KEY]).folders[0].sticker,sticker);
    assert.equal(JSON.parse(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:clean})).candidates[0].value).folders[0].sticker,sticker);
  }
  assert.equal(validCollectionsRecord({...create(),folders:[{...folder(),sticker:'not-an-icon'}]}),false);
});
test('three ordered covers survive edits, account normalization and backup with legacy single covers intact',()=>{
  const covers=[COLLECTION_COVERS[2],'data:image/jpeg;base64,AAAA',COLLECTION_COVERS[0]];
  const value=create(newCollection({id:'col-three',name:'Ba góc sống',presentation:'photos',covers},at));
  assert.equal(value.folders[0].cover,covers[0]);assert.deepEqual(collectionCoverImages(value.folders[0]),covers);
  const clean=normalizeRecords({[COLLECTIONS_KEY]:JSON.stringify(value)});
  const restored=JSON.parse(parseBackup(JSON.stringify({app:'Tôi Tự Lập',data:clean})).candidates[0].value);
  assert.deepEqual(collectionCoverImages(restored.folders[0]),covers);
  const renamed=reduceCollections(restored,{type:'update',folderId:'col-three',patch:{name:'Đã đổi tên'}},at+1);
  assert.deepEqual(renamed.folders[0].covers,covers);
  const edited=reduceCollections(renamed,{type:'update',folderId:'col-three',patch:{covers:[covers[1],covers[0]]}},at+2);
  assert.equal(edited.folders[0].cover,covers[1]);assert.deepEqual(value.folders[0].covers,covers);
  const cleared=reduceCollections(edited,{type:'update',folderId:'col-three',patch:{covers:[]}},at+3);
  assert.equal(cleared.folders[0].cover,'');assert.deepEqual(collectionCoverImages(cleared.folders[0]),[]);
  const legacy=create();assert.deepEqual(collectionCoverImages(legacy.folders[0]),[legacy.folders[0].cover]);
  assert.equal(validCollectionsRecord(legacy),true);assert.equal('covers' in legacy.folders[0],false);
});
test('cover validation rejects excess, duplicate, malformed and mismatched images without mutating the saved folder',()=>{
  const value=create(),before=JSON.stringify(value);
  for(const covers of [[...COLLECTION_COVERS.slice(0,4)],[COLLECTION_COVERS[0],COLLECTION_COVERS[0]],[''],['https://example.com/photo.jpg'],['data:image/svg+xml;base64,AAAA'],null,'not-an-array']){
    assert.throws(()=>reduceCollections(value,{type:'update',folderId:'col-first',patch:{covers}},at+1));
    assert.equal(JSON.stringify(value),before);
  }
  assert.equal(validCollectionsRecord({...value,folders:[{...value.folders[0],covers:[COLLECTION_COVERS[1]]}]}),false);
});

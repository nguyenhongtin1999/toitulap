import React,{act,Component} from 'react';
import {createRoot} from 'react-dom/client';
import {parseHTML} from 'linkedom';
import {indexedDB} from 'fake-indexeddb';
import assert from 'node:assert/strict';
import {MusicProvider,useMusic} from '../components/music-provider';
import {ControlMusicPlayer} from '../components/control-music-player';
import {saveMusic,saveCollections,listMusic,listCollections} from '../lib/music-library';

const {window,document}=parseHTML('<html><body><div id="root"></div></body></html>');
const preferences=new Map<string,string>();
const mode=process.argv[2]||'missing';
const errors:unknown[]=[];let playCalls=0,loadCalls=0;
const nativeHandlers=new Map<string,(()=>void)|null>();
Object.assign(globalThis,{window,document,indexedDB,HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,localStorage:{getItem:(key:string)=>preferences.get(key)??null,setItem:(key:string,value:string)=>preferences.set(key,value),removeItem:(key:string)=>preferences.delete(key)}});
const session={get metadata(){return null;},set metadata(_value:unknown){if(mode==='native-throws')throw new Error('Native metadata unavailable');},get playbackState(){return 'none';},set playbackState(_value:string){if(mode==='native-throws')throw new Error('Native state unavailable');},setActionHandler(action:string,handler:(()=>void)|null){if(mode==='native-throws')throw new Error('Native action unavailable');nativeHandlers.set(action,handler);}};
const browser=mode==='native-unavailable'?{}:mode==='native-getter-throws'?Object.defineProperty({},'mediaSession',{get(){throw new Error('Native session unavailable');}}):{mediaSession:session};
Object.defineProperty(globalThis,'navigator',{value:browser,configurable:true});
if(mode==='missing')Reflect.deleteProperty(globalThis,'MediaMetadata');
else Object.defineProperty(globalThis,'MediaMetadata',{value:class {constructor(data:unknown){if(mode==='native-throws')throw new Error('Native metadata constructor unavailable');Object.assign(this,data);}},configurable:true});
if(mode==='blob-url-denied')URL.createObjectURL=()=>{throw new Error('Blob URL unavailable');};
Object.assign(window.HTMLElement.prototype,{pause(){},load(){loadCalls++;},play(){playCalls++;return mode==='play-rejects'?Promise.reject(new Error('Audio unavailable')):Promise.resolve();}});
Object.defineProperty(window.HTMLElement.prototype,'paused',{get:()=>true,configurable:true});
const track={id:'saved-song',owner:'guest',title:'Bài hát đã giữ',artist:'Thư viện của tôi',blob:new Blob(['audio-fixture'],{type:'audio/wav'}),addedAt:1};
await saveMusic([track]);
await saveCollections([{id:'saved-playlist',owner:'guest',type:'playlist',name:'Nhạc của tôi',trackIds:[track.id],createdAt:1}]);
preferences.set('ttl-music-preferences:guest',JSON.stringify({currentId:track.id,volume:.6,muted:true,shuffle:true,repeat:'all'}));
let state:ReturnType<typeof useMusic>|null=null;
function snapshot():ReturnType<typeof useMusic>|null{return state;}
function Probe(){state=useMusic();return <main data-app-alive="true"><h1>Ứng dụng vẫn hoạt động</h1><span>{state.current?.title}</span><ControlMusicPlayer initialLibraryOpen/></main>;}
class Boundary extends Component<React.PropsWithChildren,{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(error:unknown){errors.push(error);}
  render(){return this.state.failed?<p data-crashed="true">Crash</p>:this.props.children;}
}
const host=document.querySelector('#root')!;
for(let reload=0;reload<2;reload++){
  state=null;
  const root=createRoot(host,{onCaughtError:()=>{}});
  await act(async()=>root.render(<Boundary><MusicProvider><Probe/></MusicProvider></Boundary>));
  for(let step=0;step<20&&!host.querySelector('[data-crashed]')&&snapshot()?.loading!==false;step++)await act(async()=>{await new Promise(resolve=>setImmediate(resolve));});
  assert.equal(errors.length,0,'Loading a saved song must not crash the app: '+errors.map(String).join('; '));
  assert.ok(host.querySelector('[data-app-alive]'));
  assert.equal(snapshot()?.current?.id,mode==='blob-url-denied'?undefined:track.id);assert.equal(snapshot()?.loading,false);assert.equal(snapshot()?.playing,false);
  if(mode==='blob-url-denied')assert.match(snapshot()?.error||'',/Chưa mở được tệp nhạc/);
  assert.equal(snapshot()?.collections[0]?.name,'Nhạc của tôi');assert.equal(snapshot()?.volume,.6);assert.equal(snapshot()?.muted,true);
  assert.equal(snapshot()?.shuffle,true);assert.equal(snapshot()?.repeat,'all');
  if(mode==='play-rejects'&&reload===1){
    await act(async()=>snapshot()?.togglePlay());
    assert.match(snapshot()?.error||'',/Chưa phát được bài này/);assert.ok(host.querySelector('[data-app-alive]'));
  }
  await act(async()=>root.unmount());
}
assert.equal(playCalls,mode==='play-rejects'?1:0,'Only an explicit Play action may start restored audio');
assert.equal(loadCalls,0,'Hydrating a library must not eagerly decode a restored file');
assert.equal((await listMusic('guest')).length,1,'Recovery must preserve the saved audio');

// Existing incomplete rows must not become invalid React children or break a playlist.
await saveMusic([{...track,id:'old-metadata',title:{unexpected:true},artist:null} as any,{...track,id:'missing-blob',blob:{}} as any,{...track,id:'empty-file',blob:new Blob([])}]);
await saveCollections([{id:'old-playlist',owner:'guest',type:'playlist',name:{unexpected:true},trackIds:null,createdAt:NaN} as any]);
const restored=await listMusic('guest'),restoredCollections=await listCollections('guest');
assert.equal(restored.length,2);assert.equal(restored.find(row=>row.id==='old-metadata')?.title,'Bài hát chưa đặt tên');
assert.equal(restored.find(row=>row.id==='old-metadata')?.artist,'Nhạc trên thiết bị');
assert.deepEqual(restoredCollections.find(row=>row.id==='old-playlist')?.trackIds,[]);
assert.equal(restoredCollections.find(row=>row.id==='old-playlist')?.name,'Bộ sưu tập nhạc');
const db=await new Promise<IDBDatabase>((resolve,reject)=>{const r=indexedDB.open('toi-tu-lap-music',2);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
assert.equal(await new Promise<number>(resolve=>{const r=db.transaction('tracks').objectStore('tracks').count();r.onsuccess=()=>resolve(r.result);}),4,'Validation must not delete original records');db.close();
preferences.set('ttl-music-preferences:guest',JSON.stringify({currentId:'old-metadata'}));state=null;
const recoveredRoot=createRoot(host,{onCaughtError:()=>{}});await act(async()=>recoveredRoot.render(<Boundary><MusicProvider><Probe/></MusicProvider></Boundary>));
for(let step=0;step<20&&!host.querySelector('[data-crashed]')&&snapshot()?.loading!==false;step++)await act(async()=>{await new Promise(resolve=>setImmediate(resolve));});
assert.equal(errors.length,0,'Opening an older library must not crash the real music UI');assert.ok(host.querySelector('[data-app-alive]'));
await act(async()=>recoveredRoot.unmount());
console.log('Music restore passed ['+mode+']: saved library, reload, optional APIs, deferred audio, errors and original records verified.');

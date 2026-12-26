// Các bản thiết kế của trang Khám phá: máy chủ giữ bản đang dùng, chỉ người quản trị đổi được và cần mã xác thực; app nhớ bản lần trước rồi hỏi lại; Quản trị nội dung xem thử và khôi phục được.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {mkdir,mkdtemp,rm} from 'node:fs/promises';
import {createHmac} from 'node:crypto';
import {build} from 'esbuild';
import {parseHTML} from 'linkedom';
import {act,createElement} from 'react';
import {EXPLORE_DESIGNS,EXPLORE_DESIGN_ADMIN,EXPLORE_DESIGN_DEFAULT,EXPLORE_DESIGN_PREVIEW,EXPLORE_DESIGN_READ,exploreDesign,explorePreviewHref,isExploreDesign,parseExploreDesignLive} from '../lib/explore-design.ts';
import {handleExploreDesign} from '../server/explore-design.ts';
import {sealEditorialMfa} from '../server/editorial-mfa.ts';
import {firebaseSubject,firebaseTestEnv,signedIn} from './firebase-identity-fixture.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const origin='https://cms.test',owner='editor@example.test',start=Date.parse('2026-12-26T08:00:00Z'),key='12'.repeat(32),secret=new TextEncoder().encode('12345678901234567890');
const code=now=>{const b=Buffer.alloc(8);b.writeBigUInt64BE(BigInt(Math.floor(now/30000)));const mac=createHmac('sha1',secret).update(b).digest();return String((mac.readUInt32BE(mac[19]&15)&0x7fffffff)%1000000).padStart(6,'0');};
function harness(){
 const sql=new DatabaseSync(':memory:');for(const file of readdirSync(new URL('../drizzle/',import.meta.url)).filter(name=>name.endsWith('.sql')).sort())sql.exec(read('drizzle/'+file));
 const env={...firebaseTestEnv,ADMIN_GOOGLE_EMAIL:owner,TTL_CONTENT_MFA_KEY:key,DB:{prepare(q){let args=[];return {bind(...v){args=v;return this;},async first(){return sql.prepare(q).get(...args)??null;},async all(){return {results:sql.prepare(q).all(...args),meta:{}};},async run(){return {meta:sql.prepare(q).run(...args)};}};}}};
 const call=(path,{body,role='owner',now=start,headers={},method}={})=>handleExploreDesign(new Request(origin+path,{method:method??(body===undefined?'GET':'POST'),headers:{Origin:origin,'X-TTL-Editorial':'1',...(body===undefined?{}:{'Content-Type':'application/json'}),...(role==='guest'?{}:role==='owner'?signedIn(owner,'owner-subject'):signedIn('other@example.test','other')),...headers},body:body===undefined?undefined:JSON.stringify(body)}),env,now);
 return {sql,env,call,async mfa(){sql.prepare('INSERT INTO editorial_authenticators(subject,sealed_secret,setup_until,enabled_at) VALUES(?,?,?,?)').run(firebaseSubject('owner-subject'),await sealEditorialMfa(secret,key,firebaseSubject('owner-subject')),start,start);}};
}

test('kho có bản Túi mù đang dùng và bản Năm cánh cửa cất lại; tên lạ bị từ chối',()=>{
 assert.deepEqual(EXPLORE_DESIGNS.map(({id,name})=>[id,name]),[['tui-mu','Túi mù'],['canh-cua','Năm cánh cửa']]);assert.equal(EXPLORE_DESIGN_DEFAULT,'tui-mu');for(const {note} of EXPLORE_DESIGNS)assert.ok(note.length>40&&note.length<150&&note.endsWith('.'));
 assert.ok(isExploreDesign('canh-cua'));for(const value of ['',null,'x',1,'TUI-MU'])assert.equal(isExploreDesign(value),false);assert.equal(exploreDesign('canh-cua').name,'Năm cánh cửa');
 assert.deepEqual(parseExploreDesignLive({schemaVersion:1,design:'canh-cua',revision:3,actor:'x'}),{schemaVersion:1,design:'canh-cua',revision:3});for(const value of [null,'x',{},{schemaVersion:2,design:'canh-cua',revision:1},{schemaVersion:1,design:'moi',revision:1},{schemaVersion:1,design:'canh-cua',revision:-1}])assert.equal(parseExploreDesignLive(value),null);
 assert.equal(explorePreviewHref('canh-cua'),'/quan-tri/noi-dung/xem-kham-pha?ban=canh-cua');assert.equal(explorePreviewHref('tui-mu',true),'/quan-tri/noi-dung/xem-kham-pha?ban=tui-mu&nen=toi');
});

test('đổi bản và khôi phục: chỉ người quản trị, đúng mã xác thực, đúng lần đang xem; ai cũng đọc được bản đang dùng',async t=>{
 const h=harness();t.after(()=>h.sql.close());const live=async()=>(await h.call(EXPLORE_DESIGN_READ,{role:'guest'})).json(),at=n=>start+30000*n,change=(n,body,more={})=>h.call(EXPLORE_DESIGN_ADMIN,{now:at(n),body:{code:code(at(n)),...body},...more});
 assert.deepEqual(await live(),{schemaVersion:1,design:'tui-mu',revision:0});assert.equal((await h.call(EXPLORE_DESIGN_READ,{method:'POST',body:{}})).status,405);assert.equal((await h.call(EXPLORE_DESIGN_READ+'?x=1')).status,400);
 assert.equal((await h.call(EXPLORE_DESIGN_ADMIN,{role:'guest'})).status,401);assert.equal((await h.call(EXPLORE_DESIGN_ADMIN,{role:'viewer'})).status,403);assert.equal((await change(0,{design:'canh-cua',expectedLiveRevision:0},{role:'viewer'})).status,403);
 const desk=await (await h.call(EXPLORE_DESIGN_ADMIN)).json();assert.deepEqual(desk,{live:{schemaVersion:1,design:'tui-mu',revision:0},history:[],authenticator:'setup',mfaReady:true});
 // Chưa liên kết ứng dụng xác thực, gửi từ trang lạ, tên bản lạ: không đổi gì.
 assert.equal((await change(0,{design:'canh-cua',expectedLiveRevision:0})).status,409);await h.mfa();
 assert.equal((await change(0,{design:'canh-cua',expectedLiveRevision:0},{headers:{Origin:'https://evil.test'}})).status,403);assert.equal((await change(0,{design:'canh-cua',expectedLiveRevision:0},{headers:{'X-TTL-Editorial':''}})).status,403);
 assert.equal((await change(0,{design:'khac',expectedLiveRevision:0})).status,400);assert.equal((await change(0,{design:'tui-mu',expectedLiveRevision:0})).status,409,'đang dùng bản này rồi');assert.equal((await change(0,{design:'canh-cua',expectedLiveRevision:4})).status,409);
 const wrong=await change(1,{design:'canh-cua',expectedLiveRevision:0,code:code(at(1))==='000000'?'111111':'000000'});assert.equal(wrong.status,403);assert.equal((await wrong.json()).reason,'otp-invalid');assert.equal((await live()).revision,0);
 // Đổi sang bản cũ, rồi bật lại bản mới.
 const swapped=await (await change(2,{design:'canh-cua',expectedLiveRevision:0})).json();assert.deepEqual(swapped.live,{schemaVersion:1,design:'canh-cua',revision:1});assert.deepEqual(await live(),swapped.live);
 assert.equal((await change(2,{design:'tui-mu',expectedLiveRevision:1})).status,403,'không dùng lại mã cũ');assert.equal((await change(3,{design:'tui-mu',expectedLiveRevision:0})).status,409);
 const back=await (await change(4,{design:'tui-mu',expectedLiveRevision:1})).json();assert.deepEqual(back.history.map(row=>[row.revision,row.design,row.publishedAt]),[[2,'tui-mu',at(4)],[1,'canh-cua',at(2)]]);assert.equal((await live()).design,'tui-mu');
 assert.ok(!JSON.stringify(await live()).includes(owner));assert.deepEqual(h.sql.prepare('SELECT DISTINCT content_key,actor FROM editorial_releases').all().map(row=>[row.content_key,row.actor]),[['app-design:explore',owner]]);
 // Bản đã gỡ khỏi mã nguồn hoặc dòng hỏng thì app dùng bản mặc định; máy chủ không có kho dữ liệu cũng vậy.
 for(const [revision,json] of [[3,'{"design":"ban-da-go"}'],[4,'hỏng']]){h.sql.prepare("INSERT INTO editorial_releases(content_key,revision,entry_json,action,published_at,actor) VALUES('app-design:explore',?,?,'publish',1,'x')").run(revision,json);assert.deepEqual(await live(),{schemaVersion:1,design:'tui-mu',revision});}
 assert.deepEqual(await (await handleExploreDesign(new Request(origin+EXPLORE_DESIGN_READ),{...h.env,DB:undefined},start)).json(),{schemaVersion:1,design:'tui-mu',revision:0});
 assert.match(read('worker/index.ts'),/if\(url\.pathname===EXPLORE_DESIGN_ADMIN\|\|url\.pathname===EXPLORE_DESIGN_READ\)return handleExploreDesign\(request,env\);/);
});

const {window,document}=parseHTML('<html><body><div id="root"></div></body></html>'),store=new Map();
Object.assign(globalThis,{window,document,HTMLElement:window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true,ResizeObserver:class{observe(){}disconnect(){}},localStorage:{getItem:name=>store.get(name)??null,setItem:(name,value)=>void store.set(name,String(value)),removeItem:name=>void store.delete(name)}});
window.HTMLElement.prototype.showModal=function(){this.open=true;};window.HTMLElement.prototype.focus=function(){};
async function load(entry,plugins=[]){
 const runtime=new URL('../.sites-runtime/',import.meta.url);await mkdir(runtime,{recursive:true});const dir=await mkdtemp(new URL('explore-design-',runtime));
 try{const outfile=dir+'/page.mjs';await build({stdin:{contents:entry,resolveDir:new URL('..',import.meta.url).pathname,loader:'ts'},outfile,bundle:true,platform:'node',format:'esm',packages:'external',jsx:'automatic',loader:{'.css':'empty'},logLevel:'warning',plugins});return await import(outfile);}
 finally{await rm(dir,{recursive:true,force:true});}
}

test('app mở đúng bản lần trước, hỏi máy chủ nhiều nhất mỗi phút một lần, mất mạng thì giữ bản đang có',async()=>{
 store.set('ttl-explore-design','canh-cua');const live=await load("export * from './lib/explore-design-live.ts';"),{createRoot}=await import('react-dom/client');let asked=0,answer=()=>Response.json({schemaVersion:1,design:'canh-cua',revision:1});
 globalThis.fetch=async(url,options)=>{assert.equal(url,EXPLORE_DESIGN_READ);assert.deepEqual(options,{cache:'no-store',credentials:'omit'},'không gửi gì về người dùng');asked++;return answer();};
 const Show=()=>createElement('p',null,live.useExploreDesign()),root=createRoot(document.querySelector('#root')),seen=()=>document.querySelector('p').textContent;await act(async()=>root.render(createElement(Show)));assert.equal(seen(),'canh-cua');
 const t0=Date.now();await act(async()=>live.checkExploreDesign(t0));await act(async()=>live.checkExploreDesign(t0+59_000));assert.equal(asked,1);
 answer=()=>Response.json({schemaVersion:1,design:'tui-mu',revision:2});await act(async()=>live.checkExploreDesign(t0+61_000));assert.equal(seen(),'tui-mu');assert.equal(store.has('ttl-explore-design'),false,'bản mặc định thì không cần nhớ');
 for(const [step,bad] of [()=>Promise.reject(new Error('mất mạng')),()=>new Response('lỗi',{status:503}),()=>Response.json({schemaVersion:1,design:'la',revision:9}),()=>new Response('<html>')].entries()){answer=bad;await act(async()=>live.checkExploreDesign(t0+130_000+step*61_000));assert.equal(seen(),'tui-mu');}
 assert.equal(asked,6);await act(async()=>live.applyExploreDesign('canh-cua'));assert.equal(seen(),'canh-cua');assert.equal(store.get('ttl-explore-design'),'canh-cua');
 await act(async()=>root.render(createElement(live.ExploreDesignPin.Provider,{value:'tui-mu'},createElement(Show))));assert.equal(seen(),'tui-mu','trang xem thử ghim bản riêng');await act(async()=>root.unmount());store.clear();
 assert.match(read('components/explore-workspace.tsx'),/if\(active&&!pinned\)void checkExploreDesign\(\);/);assert.match(read('app/app-screens.tsx'),/whenIdle\(\(\)=>\{void warmExploreDesign\(\);\}\)/);
});

test('Quản trị nội dung, mục Trang Khám phá: thấy bản nào đang dùng, xem thử từng bản, nhập mã rồi khôi phục',async()=>{
 document.body.innerHTML='<div id="root"></div>';const stubs={name:'stubs',setup(b){b.onResolve({filter:/firebase-client$/},args=>({path:args.path,namespace:'stubs'}));b.onLoad({filter:/.*/,namespace:'stubs'},()=>({contents:'export const browserAuth=async()=>null;'}));}};
 const {ExploreLibrary}=await load("export * from './components/explore-library.tsx';",[stubs]),{createRoot}=await import('react-dom/client');let state={live:{schemaVersion:1,design:'tui-mu',revision:2},history:[{design:'tui-mu',revision:2,publishedAt:start}],authenticator:'enabled',mfaReady:true},status=200;const sent=[];
 globalThis.fetch=async(url,options={})=>{assert.equal(url,EXPLORE_DESIGN_ADMIN);if(status!==200)return Response.json({error:'không có quyền'},{status});if(options.method==='POST'){sent.push(JSON.parse(options.body));if(sent.at(-1).code!=='123456')return Response.json({error:'Mã chưa đúng',reason:'otp-invalid'},{status:403});state={...state,live:{schemaVersion:1,design:sent.at(-1).design,revision:3},history:[{design:sent.at(-1).design,revision:3,publishedAt:start},...state.history]};}return Response.json(state);};
 const root=createRoot(document.querySelector('#root')),settle=work=>act(async()=>{work?.();for(let i=0;i<4;i++)await new Promise(resolve=>setTimeout(resolve,2));}),button=name=>[...document.querySelectorAll('button')].find(el=>(el.getAttribute('aria-label')||el.textContent).includes(name)),press=name=>{const el=button(name);assert.ok(el,'có nút '+name);return settle(()=>el.dispatchEvent(new window.Event('click',{bubbles:true})));};
 await settle(()=>root.render(createElement(ExploreLibrary)));const states=()=>[...document.querySelectorAll('.xkl-state')].map(el=>el.textContent);
 assert.deepEqual([...document.querySelectorAll('.xkl-words h2')].map(el=>el.textContent),['Túi mù','Năm cánh cửa']);assert.deepEqual(states(),['Đang dùng','Đang cất']);assert.deepEqual([...document.querySelectorAll('.xkl-thumb iframe')].map(el=>el.getAttribute('src')),[explorePreviewHref('tui-mu'),explorePreviewHref('canh-cua')]);
 await press('Bấm thử bản Năm cánh cửa');assert.equal(document.querySelector('.xkl-room iframe').getAttribute('src'),explorePreviewHref('canh-cua'));await press('Xem giao diện tối');assert.equal(document.querySelector('.xkl-room iframe').getAttribute('src'),explorePreviewHref('canh-cua',true));assert.equal(sent.length,0,'xem thử không đổi gì');
 // Chỉ bản đang cất mới có nút dùng lại; bấm xong còn phải nhập mã.
 assert.equal([...document.querySelectorAll('button')].filter(el=>el.textContent.includes('Dùng bản này')).length,1);await press('Dùng bản này');assert.match(document.querySelector('[role="dialog"] h2').textContent,/Dùng bản Năm cánh cửa\?/);assert.ok(button('Đổi cho mọi người').hasAttribute('disabled'));
 const type=async value=>{const input=document.querySelector('.xkl-change input'),props=Object.entries(input).find(([name])=>name.startsWith('__reactProps'))[1];await settle(()=>props.onChange({target:{value}}));},submit=()=>settle(()=>document.querySelector('.xkl-change').dispatchEvent(new window.Event('submit',{bubbles:true,cancelable:true})));
 await type('12a3');await submit();assert.equal(sent.length,0,'mã chưa đủ sáu số thì không gửi');await type('654321');await submit();assert.match(document.querySelector('[role="alert"]').textContent,/Mã chưa đúng/);assert.deepEqual(states(),['Đang dùng','Đang cất']);
 await type('123456');await submit();assert.deepEqual(sent.at(-1),{design:'canh-cua',expectedLiveRevision:2,code:'123456'});assert.deepEqual(states(),['Đang cất','Đang dùng']);assert.equal(document.querySelector('.xkl-change'),null);assert.match(document.querySelector('.ce-success').textContent,/Năm cánh cửa/);assert.equal(document.querySelectorAll('.xkl-history li').length,2);assert.equal(store.get('ttl-explore-design'),'canh-cua','máy của người quản trị đổi ngay');
 await settle(()=>root.unmount());
 // Không phải người quản trị: vẫn xem thử được, không có nút đổi.
 status=403;document.body.innerHTML='<div id="root"></div>';const other=createRoot(document.querySelector('#root'));await settle(()=>other.render(createElement(ExploreLibrary)));assert.match(document.body.textContent,/Đăng nhập để đổi bản/);assert.equal(button('Dùng bản này'),undefined);assert.ok(button('Bấm thử bản Túi mù'));await settle(()=>other.unmount());store.clear();
 const desk=read('components/editorial-workspace.tsx');assert.match(desk,/const openExplore = \(\) => import\("\.\/explore-library"\)/,'chỉ tải khi mở mục');assert.match(desk,/<Compass size=\{17\}\/> Trang Khám phá<\/button>/);
});

test('trang xem thử là trang Khám phá thật chạy với khách giả: không máy chủ, không dữ liệu trên máy, không cho công cụ tìm kiếm',()=>{
 const page=read('app/quan-tri/noi-dung/xem-kham-pha/page.tsx'),preview=read('components/explore-preview.tsx');assert.ok(existsSync(new URL('../app'+EXPLORE_DESIGN_PREVIEW+'/page.tsx',import.meta.url)));assert.match(page,/robots: \{ index: false, follow: false \}/);
 assert.match(preview,/<ExploreDesignPin\.Provider value=\{shown\.design\}><PreviewAccount onSignIn=[^\n]*?\}><SilentMusic><ExploreDraftProvider>/);assert.match(preview,/<ExploreWorkspace ready active /);assert.doesNotMatch(preview,/fetch\(|localStorage|appStorage|<AccountProvider|<MusicProvider/);
 const account=read('components/account-provider.tsx'),stub=account.slice(account.indexOf('export function PreviewAccount'),account.indexOf('export function AccountProvider'));assert.match(stub,/session:\{kind:'guest'\},isMember:false/);assert.doesNotMatch(stub,/fetch|api\(/);
});

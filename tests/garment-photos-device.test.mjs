import 'fake-indexeddb/auto';
import test,{beforeEach} from 'node:test';import assert from 'node:assert/strict';
import {clearGarmentPhotos,getGarmentPhoto,hasGarmentPhotos,listGarmentPhotos,loadGarmentPhoto,putGarmentPhoto,reconcileGarmentPhotos,validGarmentPhotoId} from '../lib/garment-photos.ts';

const notes=new Map();globalThis.localStorage={getItem:key=>notes.get(key)??null,setItem:(key,value)=>notes.set(key,String(value)),removeItem:key=>notes.delete(key)};
const photo=(text='anh')=>new Blob([text],{type:'image/webp'}),read=async blob=>blob&&await blob.text();
// Tài khoản giả: chỉ nhớ ảnh theo người, đếm số lần gọi, có thể mất mạng.
const server=new Map(),calls=[];let offline=false;
globalThis.fetch=async(url,{method='GET',headers={},body}={})=>{
 const id=new URL(url,'https://app.test').searchParams.get('id'),key=headers['X-TTL-Account']+'/'+id;calls.push(method+' '+id);if(offline)throw new TypeError('offline');
 if(method==='POST'){server.set(key,await body.get('file').arrayBuffer());return new Response('{}',{status:201});}
 if(!server.has(key))return new Response('{}',{status:404});
 if(method==='DELETE'){server.delete(key);return new Response('{}');}
 return new Response(server.get(key),{headers:{'Content-Type':'image/webp'}});
};
beforeEach(async()=>{offline=false;calls.length=0;server.clear();for(const owner of ['guest','an','binh'])await clearGarmentPhotos(owner);notes.clear();});

test('ảnh nằm trong kho riêng của từng người trên máy, mã lạ thì không nhận',async()=>{
 const id=crypto.randomUUID();assert.equal(validGarmentPhotoId(id),true);for(const wrong of ['',null,'own-1','../x',id.toUpperCase()])assert.equal(validGarmentPhotoId(wrong),false);
 assert.equal(hasGarmentPhotos('guest'),false);await putGarmentPhoto('guest',id,photo('áo'));assert.equal(hasGarmentPhotos('guest'),true);
 assert.equal(await read(await loadGarmentPhoto('guest',id,false)),'áo');assert.equal(await loadGarmentPhoto('guest','../x',true),null);
 // Dùng thử rồi đăng nhập trên chính máy này: ảnh đi theo món đồ, bản của khách vẫn còn cho tới khi dọn.
 assert.equal((await getGarmentPhoto('an',id)).owner,'an');assert.equal((await listGarmentPhotos('an')).length,1);
 await clearGarmentPhotos('an');assert.equal((await listGarmentPhotos('an')).length,0);assert.equal((await listGarmentPhotos('guest')).length,1);assert.equal(calls.length,0,'không gọi mạng khi chưa cần');
});

test('bật lưu tài khoản thì đưa ảnh lên, máy khác tải về một lần, tắt đi thì gỡ khỏi tài khoản mà máy vẫn còn ảnh',async()=>{
 const a=crypto.randomUUID(),b=crypto.randomUUID();await putGarmentPhoto('an',a,photo('một'));await putGarmentPhoto('an',b,photo('hai'));
 assert.equal((await reconcileGarmentPhotos('an',[a,b],false)).sent,0);assert.equal(server.size,0);
 assert.equal((await reconcileGarmentPhotos('an',[a,b],true)).sent,2);assert.equal(server.size,2);
 calls.length=0;await reconcileGarmentPhotos('an',[a,b],true);assert.equal(calls.filter(call=>call.startsWith('POST')).length,0,'ảnh đã có thì không gửi lại');
 // Máy thứ hai: kho trống, chỉ có mã trong dữ liệu.
 await clearGarmentPhotos('an');notes.clear();assert.equal(await read(await loadGarmentPhoto('an',a,true)),'một');calls.length=0;assert.equal(await read(await loadGarmentPhoto('an',a,true)),'một');assert.equal(calls.length,0,'lần sau đọc từ máy');
 // Tắt lưu: ảnh còn thiếu được tải về trước rồi mới gỡ bản trên tài khoản.
 await reconcileGarmentPhotos('an',[a,b],true);const off=await reconcileGarmentPhotos('an',[a,b],false);assert.equal(server.size,0);assert.equal(off.removed>=1,true);
 for(const [id,text] of [[a,'một'],[b,'hai']])assert.equal(await read(await loadGarmentPhoto('an',id,false)),text);
});

test('mất mạng giữa chừng không làm mất ảnh, có mạng lại thì làm tiếp',async()=>{
 const a=crypto.randomUUID();await putGarmentPhoto('an',a,photo('một'));offline=true;await assert.rejects(reconcileGarmentPhotos('an',[a],true));assert.equal(await read(await loadGarmentPhoto('an',a,true)),'một');
 offline=false;await reconcileGarmentPhotos('an',[a],true);assert.equal(server.size,1);offline=true;await assert.rejects(reconcileGarmentPhotos('an',[a],false));assert.equal(await read(await loadGarmentPhoto('an',a,false)),'một');
 offline=false;await reconcileGarmentPhotos('an',[a],false);assert.equal(server.size,0);
});

test('món đã bỏ thì ảnh được giữ một ngày để kịp hoàn tác, sau đó mới dọn cả hai nơi',async()=>{
 const a=crypto.randomUUID(),b=crypto.randomUUID();await putGarmentPhoto('an',a,photo('một'));await putGarmentPhoto('an',b,photo('hai'));await reconcileGarmentPhotos('an',[a,b],true);
 await reconcileGarmentPhotos('an',[a],true,Date.now()+3600000);assert.equal((await listGarmentPhotos('an')).length,2);
 await reconcileGarmentPhotos('an',[a],true,Date.now()+2*86400000);assert.deepEqual((await listGarmentPhotos('an')).map(row=>row.id),[a]);assert.deepEqual([...server.keys()],['an/'+a]);
});

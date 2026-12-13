/** @param {string} path @param {string} accountId @param {RequestInit} options */
export async function communityRequest(path,accountId,options={}, {fetcher=globalThis.fetch,timeoutMs=12000}={}) {
 const controller=new AbortController(),outer=options.signal;
 let timedOut=false;
 const abort=()=>controller.abort(outer?.reason);
 if(outer?.aborted)abort();else outer?.addEventListener('abort',abort,{once:true});
 const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeoutMs);
 const headers=new Headers(options.headers);headers.set('X-TTL-Request','1');headers.set('X-TTL-Account',accountId);
 try {
  const response=await fetcher(`/api/community${path}`,{...options,credentials:'same-origin',cache:'no-store',headers,signal:controller.signal});
  const body=await response.json();
  if(!response.ok)throw Object.assign(new Error(typeof body?.error==='string'?body.error:'Chưa kết nối được bảng tin. Hãy thử lại.'),{status:response.status});
  if(!body||typeof body!=='object'||Array.isArray(body))throw new Error('Chưa đọc được nội dung. Hãy thử lại.');
  return body;
 } catch(error) {
  if(outer?.aborted)throw outer.reason||new DOMException('Đã hủy kết nối.','AbortError');
  if(timedOut)throw new Error('Kết nối bảng tin đang chậm. Hãy thử lại; bản nháp của bạn vẫn được giữ.');
  if(error instanceof SyntaxError)throw new Error('Chưa đọc được nội dung bảng tin. Hãy thử lại.');
  if(error instanceof TypeError)throw new Error('Chưa kết nối được bảng tin. Kiểm tra mạng rồi thử lại.');
  throw error;
 } finally {clearTimeout(timer);outer?.removeEventListener('abort',abort);}
}

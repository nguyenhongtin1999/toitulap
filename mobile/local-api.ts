import { isNativeEditorialRead } from "../lib/editorial-client";
import { nativeApiOrigin, nativeApiTarget, nativeIdToken } from "../lib/native-session";
// Chưa cấu hình máy chủ (VITE_TTL_API_ORIGIN) thì app chạy ở chế độ khách như bản thử cũ.
export function localApiResponse(url:string,method='GET'):Response|null{
 const path=new URL(url,'https://localhost').pathname;
 if(!path.startsWith('/api/'))return null;
 if(path==='/api/account/auth-config'&&method==='GET')return Response.json({ready:false,firebase:null});
 if(path==='/api/account/session'&&method==='GET')return Response.json({kind:'guest'});
 if(path==='/api/account/auth-session'&&method==='DELETE')return Response.json({ok:true});
 return Response.json({error:'Bản Android này đang dùng dữ liệu trên thiết bị. Tài khoản, cộng đồng và dịch vụ mạng chưa được nối trong bản này.'},{status:503});
}
async function forward(original:typeof fetch,target:string,input:RequestInfo|URL,init?:RequestInit){
 const base=input instanceof Request?input:null;
 const headers=new Headers(init?.headers??base?.headers);
 const token=await nativeIdToken();
 if(token)headers.set('Authorization','Bearer '+token);else headers.delete('Authorization');
 // Không gửi cookie: máy chủ chỉ tin token trong header cho app native.
 const request=base?new Request(target,base):null;
 return original(request??target,{...init,headers,credentials:'omit',mode:'cors'});
}
export function installLocalApi(editorialOrigin:string|null=null){
 const original=window.fetch.bind(window);
 window.fetch=(input,init)=>{
  const url=typeof input==='string'?input:input instanceof URL?input.href:input.url,method=init?.method||(input instanceof Request?input.method:'GET');
  if(isNativeEditorialRead(new URL(url,window.location.href),method,editorialOrigin))return original(url,{method:'GET',credentials:'omit',redirect:'error',cache:init?.cache,signal:init?.signal});
  const target=nativeApiTarget(url,nativeApiOrigin(),window.location.origin);
  if(target)return forward(original,target,input,init);
  const local=localApiResponse(url,method);
  return local?Promise.resolve(local):original(input,init);
 };
}

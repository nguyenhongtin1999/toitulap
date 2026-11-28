import { isNativeEditorialRead } from "../lib/editorial-client";
// This prototype deliberately runs as a guest. No production cookie/token is copied into it.
export function localApiResponse(url:string,method='GET'):Response|null{
 const path=new URL(url,'https://localhost').pathname;
 if(!path.startsWith('/api/'))return null;
 if(path==='/api/account/auth-config'&&method==='GET')return Response.json({ready:false,firebase:null});
 if(path==='/api/account/session'&&method==='GET')return Response.json({kind:'guest'});
 if(path==='/api/account/auth-session'&&method==='DELETE')return Response.json({ok:true});
 return Response.json({error:'Bản Android thử nghiệm đang dùng dữ liệu trên thiết bị. Tài khoản, cộng đồng và dịch vụ mạng chưa được nối trong bản này.'},{status:503});
}
export function installLocalApi(editorialOrigin:string|null=null){const original=window.fetch.bind(window);window.fetch=(input,init)=>{const url=typeof input==='string'?input:input instanceof URL?input.href:input.url,method=init?.method||(input instanceof Request?input.method:'GET');if(isNativeEditorialRead(new URL(url,window.location.href),method,editorialOrigin))return original(url,{method:'GET',credentials:'omit',redirect:'error',cache:init?.cache,signal:init?.signal});const local=localApiResponse(url,method);return local?Promise.resolve(local):original(input,init);};}

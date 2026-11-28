'use client';
import {useEffect,useRef,useState} from 'react';
import {useAccount} from './account-provider';
import {browserAuth,logoutIdentity} from '../lib/firebase-client';
import {clearOwnedDeviceData} from '../lib/account-device-cleanup';
type Ticket={ticket:string;secret:string;accountId:string};
const key=(owner:string)=>'ttl-delete-ticket-v1:'+encodeURIComponent(owner);
async function request(path:string,token:string,body?:unknown,owner?:string){const response=await fetch('/api/account/deletion'+path,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:{'X-TTL-Request':'1',Authorization:'Bearer '+token,...(owner?{'X-TTL-Account':owner}:{}),...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.error||'Chưa hoàn tất được thao tác xoá.'),{status:response.status});return data;}
export function AccountDeletion(){
 const account=useAccount(),[word,setWord]=useState(''),[expanded,setExpanded]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(''),[status,setStatus]=useState(''),[ticket,setTicket]=useState<Ticket|null>(null),stopped=useRef(false);
 useEffect(()=>{stopped.current=false;return()=>{stopped.current=true;};},[]);
 const run=async()=>{
  if(busy||(!ticket&&word!=='XÓA TÀI KHOẢN'))return;
  setBusy(true);setError('');
  try{
   const auth=await browserAuth(),user=auth?.currentUser;if(!user)throw new Error('Đăng nhập đúng tài khoản trước khi xoá.');
   const expectedOwner=account.session.account?.id,shownContact=account.session.account?.email||account.session.account?.phone||account.session.identity?.email||account.session.identity?.phone||'';
   if(shownContact&&![user.email,user.phoneNumber].filter(Boolean).some(value=>value!.toLowerCase()===shownContact.toLowerCase()))throw new Error('Phiên đăng nhập đã thay đổi. Mở lại trang trước khi xoá.');
   const token=await user.getIdToken(true);let current=ticket;
   if(!current){const info=await request('',token);if(expectedOwner&&info.accountId!==expectedOwner)throw new Error('Tài khoản đã thay đổi. Chưa bắt đầu xoá; mở lại trang để kiểm tra.');if(info.pending&&info.accountId){try{const saved=JSON.parse(sessionStorage.getItem(key(info.accountId))||'null');if(saved?.accountId===info.accountId)current=saved;}catch{}}
    if(!current){if(account.isMember&&!info.pending)await account.flush();setStatus('Đang gỡ dữ liệu tài khoản…');current=await request('',token,{confirmation:word},info.accountId||account.session.account?.id);sessionStorage.setItem(key(current!.accountId),JSON.stringify(current));}setTicket(current);
   }
   if(!current)throw new Error('Chưa tạo được phiếu xoá.');
   for(let i=0;i<250&&!stopped.current;i++){
    setStatus('Đang gỡ ảnh và danh tính đăng nhập. Giữ trang mở đến khi có kết quả.');
    const result=await request('/continue',token,{...current,idToken:token});
    if(result.status==='deleted'){
     let deviceClean=true;try{await clearOwnedDeviceData(current.accountId);}catch{deviceClean=false;}
     sessionStorage.removeItem(key(current.accountId));
     sessionStorage.setItem('ttl-deletion-result-v1',JSON.stringify({at:Date.now(),deviceClean}));
     try{await logoutIdentity();}finally{window.location.assign('/xoa-tai-khoan');}return;
    }
    setStatus(result.pendingUploads?'Đang chờ ảnh đã bắt đầu tải lên trước khi xác nhận xoá. Tài khoản không nhận thêm ảnh mới.':`Còn ${result.remaining} ảnh cần gỡ. Đang tiếp tục…`);
    await new Promise(resolve=>setTimeout(resolve,result.pendingUploads?1000:100));
   }
   if(!stopped.current)throw new Error('Tiến độ đã được giữ. Chọn tiếp tục để hoàn tất phần còn lại.');
  }catch(cause){if(!stopped.current){if((cause as {status?:number})?.status===403){const owner=ticket?.accountId||account.session.account?.id;if(owner)sessionStorage.removeItem(key(owner));setTicket(null);}setError(cause instanceof Error?cause.message:'Kết nối gián đoạn. Mở lại phần này để tiếp tục.');setStatus('Chưa xác nhận hoàn tất xoá. Nếu đã bắt đầu, dữ liệu tài khoản có thể đã được gỡ; tiến độ còn lại được giữ trên máy chủ.');}}
  finally{if(!stopped.current)setBusy(false);}
 };
 return <section className="account-deletion" aria-label="Xoá tài khoản đăng nhập"><h3>Xoá tài khoản đăng nhập</h3>{account.session.kind!=='guest'&&<p><strong>Tài khoản sẽ xoá:</strong> {account.session.account?.name||account.session.identity?.name||'Tài khoản đang đăng nhập'} · {account.session.account?.email||account.session.account?.phone||account.session.identity?.email||account.session.identity?.phone}</p>}<p>Gỡ tài khoản, dữ liệu đồng bộ, hồ sơ, bài viết và ảnh thuộc bạn, cùng danh tính đăng nhập Firebase. Khác với thao tác trong mục Xoá dữ liệu ứng dụng. Không xoá tài khoản Google của bạn.</p><p>Nhóm bạn quản lý được gỡ; bài của người khác trong nhóm được giữ riêng cho tác giả. Bản lưu riêng ở thiết bị khác và bản đã tải cần xoá tại nơi lưu.</p>
 {account.session.kind==='guest'?<button onClick={()=>void account.navigate('login')}>Đăng nhập để xoá đúng tài khoản</button>:!expanded?<button className="deletion-destructive" onClick={()=>setExpanded(true)}>Xem phạm vi & xoá tài khoản…</button>:<><p>Không thể hoàn tác phần dữ liệu đã gỡ. Hãy xuất bản sao trước nếu muốn giữ. Yêu cầu đăng nhập trong vòng 5 phút; nếu bị gián đoạn, bạn có thể tiếp tục mà không tạo tài khoản mới.</p><label>Nhập XÓA TÀI KHOẢN để xác nhận<input value={word} disabled={busy||!!ticket} autoComplete="off" onChange={event=>setWord(event.target.value)}/></label><div className="deletion-actions"><button className="deletion-destructive" disabled={busy||!ticket&&word!=='XÓA TÀI KHOẢN'} onClick={()=>void run()}>{busy?'Đang xoá…':ticket?'Tiếp tục xoá tài khoản':'Xác nhận xoá tài khoản'}</button>{!ticket&&!busy&&<button onClick={()=>{setExpanded(false);setWord('');setError('');}}>Để sau</button>}</div></>}
 {status&&<p role="status">{status}</p>}{error&&<><p role="alert">{error}</p><button disabled={busy} onClick={()=>void logoutIdentity().then(()=>window.location.assign('/tai-khoan?return=delete'))}>Đăng nhập lại để tiếp tục</button></>}
 </section>;
}
export function AccountDeletionResult(){const [result,setResult]=useState<{deviceClean:boolean}|null>(null);useEffect(()=>{try{const value=JSON.parse(sessionStorage.getItem('ttl-deletion-result-v1')||'null');if(value&&Date.now()-value.at<300000)setResult(value);sessionStorage.removeItem('ttl-deletion-result-v1');}catch{}},[]);return result?<aside className="privacy-publication-state" role="status"><strong>Đã xoá tài khoản và dữ liệu máy chủ</strong><p>{result.deviceClean?'Bản riêng thuộc tài khoản trên trình duyệt này cũng đã được dọn.':'Chưa dọn được hết bản lưu trên trình duyệt này. Hãy đóng các cửa sổ cũ và xoá dữ liệu trang tại cài đặt trình duyệt.'} Tệp đã tải và bản lưu ở thiết bị khác vẫn cần xử lý riêng.</p></aside>:null;}

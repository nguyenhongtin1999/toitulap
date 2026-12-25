import {bodyJson} from './account-service.ts';
import {SPACE_PROFILE_COLUMNS} from './community-space.ts';
import {lockedText} from '../lib/launch-locks.ts';

export const COMMUNITY_LOCKED_MESSAGE=`Góc cộng đồng, kết nối bạn bè và nhóm ${lockedText}.`;
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie, Authorization','X-Content-Type-Options':'nosniff'}});
const ID='([a-f0-9-]{36})',at=(path:string,pattern:string)=>new RegExp('^'+pattern+'$').exec(path)?.[1]||'';
// Đọc bản sao để dịch vụ phía sau vẫn đọc được thân yêu cầu.
const peek=(request:Request,limit:number)=>bodyJson(request.clone() as Request,limit);

/**
 * Cổng khoá Góc cộng đồng (COMMUNITY_OPEN=false trong lib/launch-locks.ts).
 * Mặc định là từ chối. Trả null chỉ với những việc chạm tới dữ liệu của chính người đang đăng nhập; các kiểm tra
 * đăng nhập, chủ sở hữu và quản trị viên của dịch vụ vẫn chạy sau đó. Không xoá hay đổi dữ liệu nào.
 */
export async function handleCommunityLock(request:Request,db:D1Database,viewer:string,path:string):Promise<Response|null>{
 const url=new URL(request.url),call=request.method+' '+path,locked=()=>json({error:COMMUNITY_LOCKED_MESSAGE,code:'community-locked'},403);
 // Bảng tin của mọi người: trống. Tên, ảnh và dấu lưu bài biên tập của chính người dùng vẫn trả về cho Khám phá và Đã lưu.
 if(call==='GET /feed'){
  if(url.searchParams.get('scope')==='mine')return null;
  const profile=viewer?await db.prepare('SELECT '+SPACE_PROFILE_COLUMNS+' FROM community_profiles WHERE account_id=?').bind(viewer).first():null;
  const saves=viewer?await db.prepare("SELECT entry_id FROM community_saves WHERE account_id=? AND entry_id NOT LIKE 'post:%' ORDER BY created_at DESC LIMIT 500").bind(viewer).all<{entry_id:string}>():{results:[]};
  return json({posts:[],profile,saved:saves.results.map(s=>s.entry_id),checkedAt:Date.now(),next:null});
 }
 // Ảnh đại diện, ảnh tải lên, xoá bài của mình, danh sách đã chặn, đọc điều khoản, quản trị viên xử lý báo cáo còn tồn.
 if(['GET /avatar','PUT /avatar','POST /media','GET /blocks','GET /terms','GET /reports','PUT /reports'].includes(call))return null;
 if(request.method==='DELETE'&&(at(path,'/posts/'+ID)||at(path,'/media/'+ID)||at(path,'/blocks/'+ID)))return null;
 // Ảnh: chỉ ảnh của chính mình.
 if(request.method==='GET'){
  const avatar=at(path,'/avatars/'+ID),media=at(path,'/media/'+ID);
  if(avatar)return viewer&&avatar===viewer&&url.searchParams.get('preview')!=='public'?null:locked();
  if(media)return viewer&&await db.prepare('SELECT id FROM account_files WHERE id=? AND account_id=?').bind(media,viewer).first()?null:locked();
 }
 // Đánh dấu lưu: bài biên tập như thường; bài của người khác chỉ được bỏ lưu.
 if(call==='PUT /saves'){const input=await peek(request,1000);return input?.saved===false||typeof input?.id==='string'&&!input.id.startsWith('post:')?null:locked();}
 // Khoảnh khắc và hồ sơ: chỉ “Chỉ mình tôi”, hoặc giữ nguyên người xem đã chọn từ trước khi khoá.
 if(call==='POST /posts')return (await peek(request,6500))?.audience==='private'?null:locked();
 const post=request.method==='PATCH'?at(path,'/posts/'+ID):'';
 if(post){
  const {audience,groupId}=await peek(request,6500)||{};if(audience==='private')return null;
  return await db.prepare("SELECT id FROM community_posts WHERE id=? AND author_id=? AND audience=? AND COALESCE(group_id,'')=?").bind(post,viewer,String(audience),String(groupId||'')).first()?null:locked();
 }
 if(call==='PUT /profiles/me'){
  const {audience}=await peek(request,5500)||{};if(audience==='private')return null;
  return await db.prepare('SELECT account_id FROM community_profiles WHERE account_id=? AND profile_audience=?').bind(viewer,String(audience)).first()?null:locked();
 }
 return locked();
}

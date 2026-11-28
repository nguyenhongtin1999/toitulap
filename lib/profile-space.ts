export const PROFILE_MOODS=[{id:'sunny',emoji:'☀️',label:'Vui một chút'},{id:'chill',emoji:'🌿',label:'Đang thảnh thơi'},{id:'excited',emoji:'✨',label:'Hào hứng'},{id:'soft',emoji:'☁️',label:'Muốn chậm lại'},{id:'focused',emoji:'🎧',label:'Đang tập trung'},{id:'tired',emoji:'🌙',label:'Cần nghỉ ngơi'},{id:'tender',emoji:'🥹',label:'Hơi nhiều cảm xúc'},{id:'grateful',emoji:'💛',label:'Thấy biết ơn'}] as const;
export const PROFILE_THEMES=[{id:'sunny',label:'Nắng mật ong',color:'#f1d278'},{id:'lilac',label:'Tím mơ màng',color:'#c4b4ed'},{id:'mint',label:'Xanh dịu dàng',color:'#add0bb'},{id:'rose',label:'Hồng một chút',color:'#e9b4c4'},{id:'sky',label:'Ngày trong veo',color:'#aecfe9'}] as const;
export const PROFILE_INTERESTS=['Cà phê','Nhiếp ảnh','Âm nhạc','Mèo & cún','Nấu ăn','Du lịch','Đọc sách','Phim ảnh','Chạy bộ','Cây xanh','Thời trang','Vẽ vời','Đồ thủ công','Góc nhà xinh','Chơi game','Chăm sóc bản thân'];
export type ProfileAudience='private'|'friends'|'community';
export type ProfileStyle={account_id:string;display_name:string;friend_code:string;bio:string;interests:string[];status_text:string;mood:string;theme:string;profile_audience:ProfileAudience;avatar_id:string|null;cover_id:string|null;updated_at:number;avatar_updated_at?:number};
export const audienceName=(audience:string)=>audience==='private'?'Chỉ mình tôi':audience==='friends'?'Bạn bè':audience==='group'?'Trong nhóm':'Công khai';
export const mediaURL=(id:string)=>'/api/community/media/'+id;
export const validMediaId=(id:unknown):id is string=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
export function postPhotos(post:{photos_json?:string;photos?:unknown}){try{const value=Array.isArray(post.photos)?post.photos:JSON.parse(post.photos_json||'[]');return Array.isArray(value)?value.filter(validMediaId).slice(0,3):[];}catch{return [];}}
export function profileStyle(input:any):ProfileStyle|null{
 if(!input||typeof input.account_id!=='string'||typeof input.display_name!=='string')return null;
 let interests:unknown=input.interests;try{if(!Array.isArray(interests))interests=JSON.parse(input.interests_json||'[]');}catch{interests=[];}
 return {...input,bio:typeof input.bio==='string'?input.bio.slice(0,180):'',interests:Array.isArray(interests)?interests.filter(v=>typeof v==='string').slice(0,6):[],status_text:typeof input.status_text==='string'?input.status_text.slice(0,100):'',mood:PROFILE_MOODS.some(v=>v.id===input.mood)?input.mood:'',theme:PROFILE_THEMES.some(v=>v.id===input.theme)?input.theme:'sunny',profile_audience:['private','friends','community'].includes(input.profile_audience)?input.profile_audience:'private',avatar_id:validMediaId(input.avatar_id)?input.avatar_id:null,cover_id:validMediaId(input.cover_id)?input.cover_id:null,updated_at:Number.isSafeInteger(input.updated_at)?input.updated_at:0};
}
export function validateProfileStyle(input:any){
 if(!input||typeof input.name!=='string'||input.name.trim().length<2||input.name.trim().length>60||typeof input.bio!=='string'||input.bio.length>180||typeof input.status!=='string'||input.status.length>100)throw new Error('Kiểm tra tên, giới thiệu và trạng thái của bạn.');
 if(!Array.isArray(input.interests)||input.interests.length>6||input.interests.some((v:any)=>typeof v!=='string'||v.trim().length<1||v.trim().length>24)||new Set(input.interests.map((v:string)=>v.trim())).size!==input.interests.length)throw new Error('Chọn tối đa 6 sở thích, mỗi nhãn dưới 25 ký tự.');
 if(!PROFILE_THEMES.some(v=>v.id===input.theme)||!['private','friends','community'].includes(input.audience)||(input.mood!==undefined&&typeof input.mood!=='string')||input.mood&&!PROFILE_MOODS.some(v=>v.id===input.mood))throw new Error('Chọn màu, cảm xúc và người được xem.');
 if([input.avatarId,input.coverId].some(v=>v!==null&&v!==undefined&&!validMediaId(v))||!Number.isSafeInteger(input.expected)||input.expected<0)throw new Error('Thông tin trang cá nhân chưa hợp lệ. Hãy mở lại bảng chỉnh sửa.');
 return {name:input.name.trim(),bio:input.bio.trim(),status:input.status.trim(),interests:input.interests.map((v:string)=>v.trim()),theme:input.theme,audience:input.audience as ProfileAudience,mood:input.mood||'',avatarId:input.avatarId||null,coverId:input.coverId||null,expected:input.expected as number};
}
export function momentFields(input:any){
 const kind=input.kind??'post',mood=input.mood??'',on=input.occurredOn??'',photos=input.photos??[],pinned=input.pinned??false;
 if(!['post','memory','status'].includes(kind)||typeof mood!=='string'||mood&&!PROFILE_MOODS.some(v=>v.id===mood)||typeof on!=='string'||on&&(!/^\d{4}-\d{2}-\d{2}$/.test(on)||!Number.isFinite(Date.parse(on+'T12:00:00Z'))||new Date(on+'T12:00:00Z').toISOString().slice(0,10)!==on))throw new Error('Chọn loại khoảnh khắc, cảm xúc và ngày hợp lệ.');
 if(!Array.isArray(photos)||photos.length>3||!photos.every(validMediaId)||new Set(photos).size!==photos.length||typeof pinned!=='boolean')throw new Error('Mỗi khoảnh khắc có tối đa 3 ảnh khác nhau.');
 return {kind,mood,occurredOn:on,photos:photos as string[],pinned};
}

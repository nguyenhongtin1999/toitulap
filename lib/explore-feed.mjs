export const DISCOVERY_ENTRY_IDS = ['editorial:one-corner','editorial:first-meal','editorial:tomorrow','editorial:shopping','editorial:roommate','editorial:pantry','editorial:one-task','editorial:small-break','video:money','video:planner','podcast:present','podcast:tun'];
export const COMMUNITY_TOPICS = ['Chuyện tự lập','Nhà cửa','Bữa ăn','Tiền bạc','Tâm trạng','Nếp sống','Ở ghép'];
export function communityPost(input) {
  if(!input||typeof input.body!=='string'||!['community','friends','group','private'].includes(input.audience)||!COMMUNITY_TOPICS.includes(input.topic))throw new Error('Hãy chọn chủ đề và người được xem.');
  if(input.audience==='group'&&(typeof input.groupId!=='string'||! /^[a-f0-9-]{36}$/.test(input.groupId)))throw new Error('Hãy chọn nhóm được xem bài viết.');
  const body=input.body.trim();if(body.length<2||body.length>1200||/\u0000/.test(body))throw new Error('Bài viết cần từ 2 đến 1.200 ký tự.');
  return {body,audience:input.audience,topic:input.topic,...(input.audience==='group'?{groupId:input.groupId}:{})};
}
export function friendPair(a,b) { if(!a||!b||a===b)throw new Error('Hãy chọn mã của một người bạn khác.');return [a,b].sort(); }
export function feedCursor(value) {
  if(!value)return null;
  const match=/^(\d{10,16}):([a-f0-9-]{36})$/.exec(value);if(!match)throw new Error('Mốc bảng tin không hợp lệ.');
  const at=Number(match[1]);if(!Number.isSafeInteger(at))throw new Error('Mốc bảng tin không hợp lệ.');return {at,id:match[2]};
}
export function shufflePairs(random=Math.random) {
  const cards=['🍋','🍓','🥑','🍊','🍋','🍓','🥑','🍊'].map((symbol,id)=>({id,symbol}));
  for(let i=cards.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}return cards;
}
export function postAge(at,now=Date.now()) {
  const minutes=Math.max(0,Math.floor((now-at)/60000));if(minutes<1)return 'Vừa đăng';if(minutes<60)return `${minutes} phút trước`;
  if(minutes<1440)return `${Math.floor(minutes/60)} giờ trước`;return new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'}).format(new Date(at));
}

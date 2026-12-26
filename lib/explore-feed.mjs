/** Mã được phép lưu. Bài, video, podcast nào có trong content/explore-catalog.ts cũng phải có mặt ở đây. */
export const DISCOVERY_ENTRY_IDS = [
  'editorial:one-corner','editorial:first-meal','editorial:one-pan','editorial:two-hours','editorial:fridge-facts','editorial:cook-or-buy',
  'editorial:pantry-12','editorial:five-fists','editorial:ten-minute-rescue','editorial:never-mix','editorial:room-power','editorial:sixty-percent',
  'editorial:cleaning-myths','editorial:move-in-photos','editorial:price-in-hours','editorial:runway','editorial:card-minimum','editorial:cheap-or-costly',
  'editorial:ask-money-back','editorial:take-home-2026','editorial:roommate-talk','editorial:split-rent','editorial:first-week-rules','editorial:who-pays',
  'editorial:share-or-solo','editorial:seven-questions','editorial:one-minute-breath','editorial:five-senses','editorial:what-to-say','editorial:low-battery',
  'editorial:twenty-outside','editorial:two-weeks','editorial:bedtime','editorial:screen-days','editorial:habit-myths','editorial:why-delay',
  'editorial:two-minutes','editorial:sunday-twenty','editorial:real-or-scam','editorial:move-out-cost','editorial:room-viewing','editorial:before-deposit',
  'editorial:first-messages','editorial:emergency-numbers',
  'editorial:shift-pay','editorial:overtime','editorial:trial-pay','editorial:job-scam','editorial:interview-answers','editorial:contract-lines','editorial:quit-well',
  'editorial:desk-stretch','editorial:caffeine-count','editorial:fever-signs','editorial:first-aid-myths','editorial:tell-doctor','editorial:yearly-checks','editorial:medicine-mix',
  'editorial:lucky-money','editorial:lock-up-home','editorial:tet-tickets','editorial:tet-relatives','editorial:tet-food','editorial:tet-in-city','editorial:tet-bonus','editorial:tet-for-one',
  'video:money','video:planner','video:easy-cooking','video:kitchen-basics','video:clean-right','video:hidden-rent',
  'video:six-jars','video:share-or-solo','video:young-minds','video:rent-tips','video:laundry-care','video:desk-setup',
  'podcast:present','podcast:tun','podcast:lonely-grownup','podcast:grownup-friends','podcast:why-we-delay','podcast:spend-on-self',
  'podcast:grownup-market','podcast:grownup-cleaning','podcast:grownup-solo','podcast:grownup-overload',
  // Bài và video đã gỡ khỏi danh mục: giữ mã để người từng lưu vẫn bỏ lưu được.
  'video:learn-sleep','video:live-with-friend',
  'editorial:tomorrow','editorial:shopping','editorial:roommate','editorial:pantry','editorial:one-task','editorial:small-break',
];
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
export function postAge(at,now=Date.now()) {
  const minutes=Math.max(0,Math.floor((now-at)/60000));if(minutes<1)return 'Vừa đăng';if(minutes<60)return `${minutes} phút trước`;
  if(minutes<1440)return `${Math.floor(minutes/60)} giờ trước`;return new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'}).format(new Date(at));
}

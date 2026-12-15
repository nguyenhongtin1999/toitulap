export const HOME_WALLPAPER_KEY = 'ttl-os-home-wallpaper';
export const DEFAULT_HOME_WALLPAPER = { preset:'default', photo:null };
export const HOME_WALLPAPERS = [
  {id:'default',name:'Mặc định',light:'radial-gradient(circle at 82% 6%,#ffe27699,transparent 38%),radial-gradient(circle at 4% 48%,#b9a6ee88,transparent 45%),linear-gradient(155deg,#d9e8fa,#f2eafa 48%,#f7e7ec)',dark:'radial-gradient(circle at 82% 6%,#6e603044,transparent 38%),radial-gradient(circle at 4% 48%,#54448766,transparent 45%),linear-gradient(155deg,#131b2c,#211a30 48%,#1c1826)'},
  {id:'ocean',name:'Biển xanh',light:'radial-gradient(ellipse at 95% 8%,#e5fffabf,transparent 55%),radial-gradient(ellipse at 0% 75%,#688dd059,transparent 65%),linear-gradient(150deg,#cbe5f8,#c3e2e9 52%,#e5edf8)',dark:'radial-gradient(ellipse at 95% 8%,#287b8044,transparent 55%),radial-gradient(ellipse at 0% 75%,#355ba355,transparent 65%),linear-gradient(150deg,#15273c,#12383d 52%,#182639)'},
  {id:'sunset',name:'Hoàng hôn',light:'radial-gradient(ellipse at 95% 0%,#fff4b7bd,transparent 55%),radial-gradient(ellipse at 0% 80%,#d7b5ee75,transparent 65%),linear-gradient(150deg,#f4d8bf,#f4cdd7 55%,#e5daef)',dark:'radial-gradient(ellipse at 95% 0%,#a55d3844,transparent 55%),radial-gradient(ellipse at 0% 80%,#65488666,transparent 65%),linear-gradient(150deg,#33232d,#352139 55%,#201b32)'},
  {id:'mint',name:'Xanh dịu',light:'radial-gradient(ellipse at 90% 0%,#faffdcbf,transparent 55%),radial-gradient(ellipse at 0% 85%,#9bcfc366,transparent 65%),linear-gradient(150deg,#d7eee1,#e4ecd2 55%,#d5e9e9)',dark:'radial-gradient(ellipse at 90% 0%,#6d7e3840,transparent 55%),radial-gradient(ellipse at 0% 85%,#25695e66,transparent 65%),linear-gradient(150deg,#1b302a,#293329 55%,#192e34)'},
  {id:'aurora',name:'Cực quang',light:'radial-gradient(circle at 12% 18%,#ffd7a6,transparent 38%),radial-gradient(circle at 92% 8%,#d8c6ff,transparent 40%),radial-gradient(circle at 75% 72%,#bfeedd,transparent 42%),radial-gradient(circle at 10% 90%,#ffd0e3,transparent 40%),linear-gradient(160deg,#f7f5fb,#f5f3fb)',dark:'radial-gradient(circle at 12% 18%,#8a5a2e55,transparent 38%),radial-gradient(circle at 92% 8%,#5b4a9a66,transparent 40%),radial-gradient(circle at 75% 72%,#2f6f5c55,transparent 42%),radial-gradient(circle at 10% 90%,#7a3a5a55,transparent 40%),linear-gradient(160deg,#141826,#18172a 55%,#121a24)'},
];
export function isWallpaperPhoto(photo,allowInline=false) {
  return typeof photo==='string' && (/^\/api\/account\/wallpaper\?id=[a-f0-9-]{36}$/.test(photo) || (allowInline && photo.length<=1_400_000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(photo)));
}
export function validHomeWallpaper(value,allowInline=false) {
  return !!value && typeof value==='object' && !Array.isArray(value) &&
    (HOME_WALLPAPERS.some(preset=>preset.id===value.preset)||value.preset==='photo') &&
    (value.photo===null||isWallpaperPhoto(value.photo,allowInline)) && (value.preset!=='photo'||value.photo!==null);
}
export function restoreHomeWallpaper(raw) {
  try { const value=JSON.parse(raw); if(validHomeWallpaper(value,true))return {preset:value.preset,photo:value.photo}; } catch {}
  return {...DEFAULT_HOME_WALLPAPER};
}

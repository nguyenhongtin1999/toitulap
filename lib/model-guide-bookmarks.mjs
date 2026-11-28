/** Public lesson preferences on this device. Never writes inventory, packing or a laundry timer. */
export const MODEL_GUIDE_BOOKMARKS_KEY='ttl-model-guide-bookmarks-v1';
export const MODEL_GUIDE_BOOKMARKS_EVENT='ttl-model-guide-bookmarks-change';
export function readModelGuideBookmarks(raw,known){
 try{const value=JSON.parse(raw||'[]');if(!Array.isArray(value))return [];return [...new Set(value.filter(id=>typeof id==='string'&&known.includes(id)))].slice(0,known.length);}catch{return [];}
}
export function toggleModelGuideBookmark(ids,id,known){
 if(!known.includes(id))return [...ids];return ids.includes(id)?ids.filter(value=>value!==id):[...ids,id];
}

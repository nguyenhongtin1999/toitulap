// Trang đã gỡ khỏi app. Bản lưu cũ (biểu tượng ở màn chính, lịch sử, việc, bộ sưu tập, trò chuyện) có thể
// còn nhắc tới mã cũ: giữ nguyên bản lưu, chỉ dẫn sang trang thay thế khi mở hoặc hiển thị.
/** @type {Record<string,string>} mã cũ → trang thay thế */
export const RETIRED_APPS={focus:'tasks'};
/** @param {string} id */
export const isRetiredApp=id=>Object.hasOwn(RETIRED_APPS,id);
/** Mã trang đang dùng cho một mã có thể đã cũ. @param {string} id */
export const liveAppId=id=>typeof id==='string'&&isRetiredApp(id)?RETIRED_APPS[id]:id;
/** Danh sách mã đã lưu: đổi mã cũ sang trang thay thế và bỏ mục trùng, giữ thứ tự. @param {unknown[]} ids @returns {any[]} */
export const liveAppIds=ids=>[...new Set(ids.map(id=>typeof id==='string'?liveAppId(id):id))];
/** Nút trong câu trả lời cũ của Cò Vàng: dẫn sang trang thay thế, chữ trên nút đúng với nơi sẽ mở.
 * @template {{appId?:string,label?:string}} T @param {T} action @returns {T} */
export const liveAction=action=>action?.appId&&isRetiredApp(action.appId)?{...action,appId:liveAppId(action.appId),label:'Mở Việc'}:action;

// Ví · Một dòng vừa hiện có nằm gọn trong phần trang mắt thấy được không.
// Thanh tiêu đề và thanh trang của Ví nằm đè lên khung cuộn, nên phải tính theo mép của hai thanh ấy chứ không theo mép khung: có mức cuộn mà dòng vẫn ở trong khung nhưng khuất hẳn dưới thanh tiêu đề.
// Trang phóng to theo cỡ chữ đã chọn: Safari bản cũ trả toạ độ chưa phóng, nên nhân lại theo bề ngang của trang.
const edges = (e: Element | null | undefined) => { const r = e?.getBoundingClientRect(); return r?.height ? r : null; };

/** Dòng có lề 7px nên khuất 4px ở mép vẫn đọc và bấm được. Dòng không nằm trong khung cuộn của app thì coi như thấy. */
export function inSight(line: Element | null) {
  const scroll = line?.closest('.mini-app-scroll'); if (!line || !scroll) return true;
  const view = scroll.getBoundingClientRect(), at = line.getBoundingClientRect(), page = edges(line.closest('.mini-app-content')), zoom = page?.width ? scroll.clientWidth / page.width : 1;
  const top = Math.max(view.top, edges(scroll.parentElement?.querySelector(':scope > .mini-app-header'))?.bottom ?? view.top), bottom = Math.min(view.bottom, edges(scroll.querySelector('.bd-wrap'))?.top ?? view.bottom);
  return at.top * zoom >= top - 4 && at.bottom * zoom <= bottom + 4;
}

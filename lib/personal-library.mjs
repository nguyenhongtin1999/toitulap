/** Keep exports scoped to this app; authentication and other sites' values are excluded. */
export function readAppData(storage) {
  const data = {};
  for (let index = 0; index < storage.length; index += 1) {
    const key = storage.key(index);
    if (key?.startsWith('ttl-os-') || /^ttl-life-(packing|writing|home|guides|shopping|finance|diary|pantry|moving|papers|clothing|consent)-v1$/.test(key || '')) data[key] = storage.getItem(key);
  }
  return data;
}

export function clearAppData(storage) {
  for (const key of Object.keys(readAppData(storage))) storage.removeItem(key);
}

export function parseSavedIds(raw, allowedIds) {
  try {
    const ids = JSON.parse(raw || '[]');
    return Array.isArray(ids) ? [...new Set(ids.filter(id => typeof id === 'string' && allowedIds.includes(id)))] : [];
  } catch { return []; }
}

/** Preserve older IDs when changing a current bookmark; damaged data must never be overwritten. */
export function toggleSavedId(raw,id,allowedIds){
 if(id.startsWith('app:'))throw new Error('Đã lưu chỉ giữ nội dung, không lưu mini app.');
 if(!allowedIds.includes(id))throw new Error('Mục này không còn trong danh mục hiện tại.');
 let ids;try{ids=JSON.parse(raw||'[]');}catch{throw new Error('Chưa đọc được mục đã lưu. Hãy xuất bản sao dữ liệu trước khi kiểm tra lại.');}
 if(!Array.isArray(ids)||ids.length>1000||!ids.every(value=>typeof value==='string'&&value.length<=3000))throw new Error('Mục đã lưu chưa đúng định dạng. Hãy xuất bản sao dữ liệu trước khi kiểm tra lại.');
 const unique=[...new Set(ids)],next=unique.includes(id)?unique.filter(value=>value!==id):[...unique,id];
 if(next.length>1000)throw new Error('Danh sách đã lưu đã đầy. Bỏ một dấu lưu trước khi thêm.');
 return next;
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[char]));
}

/** A self-contained reading copy: no scripts, remote fonts, images, or network requests. */
export function offlineBooklet(guides, savedAt) {
  const e = escapeHtml;
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>Cẩm nang ngoại tuyến · Tôi Tự Lập</title><style>
*{box-sizing:border-box}body{margin:0;background:#f5f5f2;color:#202423;font:16px/1.65 system-ui,sans-serif}main{max-width:760px;margin:auto;padding:40px 22px}header{padding-bottom:24px;border-bottom:1px solid #ccd1ca}header small{letter-spacing:.12em}h1{font-size:32px;line-height:1.2}h2{font-size:23px}nav{display:flex;flex-wrap:wrap;gap:10px;margin:24px 0}a{color:inherit}nav a{padding:7px 12px;border:1px solid #bfc7bf;border-radius:30px;text-decoration:none}article{padding:24px;background:#fff;border:1px solid #dde2dc;border-radius:20px;margin:18px 0;break-inside:avoid}article small{color:#5b635f}li{margin:8px 0}.avoid{border-left:3px solid #a97338;padding-left:16px}.example{white-space:pre-line;padding:12px 16px;border-radius:12px;background:#f1f3ef}footer{font-size:13px;margin-top:28px;color:#606960}@media(prefers-color-scheme:dark){body{background:#111615;color:#e5ebe7}article{background:#1b2220;border-color:#36413b}article small,footer{color:#b4c1b8}.example{background:#26302d}}@media print{body{background:#fff;color:#000}article{border:1px solid #ccc}nav{display:none}}
</style></head><body><main><header><small>TÔI TỰ LẬP · BẢN ĐỌC NGOẠI TUYẾN</small><h1>Cất sẵn một chút.<br>An tâm thêm một chút.</h1><p>${guides.length} hướng dẫn · Lưu ngày ${e(new Date(savedAt).toLocaleDateString('vi-VN', {timeZone:'Asia/Ho_Chi_Minh'}))}</p><p>Mở tệp này bằng trình duyệt để đọc khi không có mạng. Đây là bản sao nội dung tại thời điểm lưu, không tự cập nhật.</p></header><nav aria-label="Mục lục">${guides.map((guide, index) => `<a href="#guide-${index}">${e(guide.title)}</a>`).join('')}</nav>${guides.map((guide, index) => `<article id="guide-${index}"><small>${e(guide.category)}</small><h2>${e(guide.title)}</h2><p><strong>Bước đầu tiên</strong><br>${e(guide.first)}</p><ol>${guide.steps.map(step => `<li>${e(step)}</li>`).join('')}</ol>${guide.example ? `<p><strong>Ví dụ: ${e(guide.example.title)}</strong></p><p class="example">${e(guide.example.text)}</p>` : ""}${guide.tips?.length ? `<p><strong>Mẹo hay</strong></p><ul>${guide.tips.map(tip => `<li>${e(tip)}</li>`).join('')}</ul>` : ""}${guide.mistakes?.length ? `<p><strong>Lỗi hay gặp</strong></p><ul>${guide.mistakes.map(item => `<li>${e(item)}</li>`).join('')}</ul>` : ""}${guide.light ? `<p><strong>Cách nhẹ hơn</strong><br>${e(guide.light)}</p>` : ""}${guide.done ? `<p><strong>Đủ xong khi</strong><br>${e(guide.done)}</p>` : ""}<p class="avoid"><strong>Cần tránh</strong><br>${e(guide.avoid)}</p></article>`).join('')}<footer>Nội dung giúp bạn sắp xếp bước đầu, không thay thế hỗ trợ chuyên môn. Khi có nguy hiểm tức thì, ưu tiên nơi an toàn và liên hệ dịch vụ khẩn cấp tại nơi bạn đang ở. Bản đọc không chứa hồ sơ, ghi chú hoặc thông tin tài khoản của bạn.</footer></main></body></html>`;
}

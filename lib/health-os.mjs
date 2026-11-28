export function healthFold(value='') { return String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase().trim(); }
export function searchHealth(apps,guides,query='',category='Tất cả') {
 const q=healthFold(query);
 const rank=g=>!q?0:healthFold(g.title).includes(q)?3:healthFold(g.note+' '+g.category).includes(q)?2:1;
 return {apps:apps.filter(a=>!q||healthFold(a.title+' '+a.note).includes(q)),guides:guides.filter(g=>(category==='Tất cả'||g.category===category)&&(!q||healthFold(g.title+' '+g.note+' '+g.category+' '+g.paragraphs.join(' ')).includes(q))).sort((a,b)=>rank(b)-rank(a))};
}
export function healthView(value,apps) { return value==='home'||apps.some(a=>a.id===value)?value:'home'; }
export function hasHealthPreparation(draft,checklists,medicineChecks) {
 return Object.values(draft).some(value=>String(value??'').trim()) || Object.values(checklists).some(items=>items.length>0) || medicineChecks.length>0;
}
/**
 * @param {Record<string, string | undefined>} draft
 * @param {string} context
 * @param {string[]} checks
 * @param {{otherContexts?: Array<{title: string, checks: string[]}>, medicineChecks?: string[]}} [options]
 */
export function visitNoteText(draft,context,checks,{otherContexts=[],medicineChecks=[]}={}) {
 const labels={reason:'Điều muốn trao đổi',since:'Thời điểm / diễn biến',medicines:'Thuốc và sản phẩm đang dùng',allergies:'Thông tin dị ứng muốn báo',questions:'Câu hỏi cho nhân viên y tế'};
 return ['PHIẾU CHUẨN BỊ ĐI KHÁM · TÔI TỰ LẬP','Ghi chú cá nhân, không phải hồ sơ bệnh án.',context,'',...Object.entries(labels).map(([k,v])=>`${v}:\n${String(draft[k]??'').trim()||'(Chưa ghi)'}`),'',`Các mục bạn đã đánh dấu · ${context}:`,...(checks.length?checks.map(c=>'• '+c):['(Chưa đánh dấu)']),...otherContexts.filter(item=>item.checks.length).flatMap(item=>['',`Các mục bạn đã đánh dấu · ${item.title}:`,...item.checks.map(c=>'• '+c)]),...(medicineChecks.length?['','Các câu hỏi về thuốc bạn đã đánh dấu là đã trao đổi:',...medicineChecks.map(c=>'• '+c)]:[]),'','Không tự gửi đến cơ sở y tế. Tệp có thể chứa thông tin sức khoẻ; hãy giữ riêng.'].join('\n\n');
}

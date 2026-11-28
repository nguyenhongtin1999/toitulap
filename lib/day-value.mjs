const VALUES={
 reminder:'Xem lại đúng ngày, giờ và nội dung bạn đã hẹn.',
 checklist:'Giữ phần đã kiểm tra, mở thẳng mục đang dở.',
 'survey-step':'Có checklist liên quan để xem trước và tự chọn mục phù hợp.',
 packing:'Tiếp tục danh sách đã soạn, đỡ phải nhớ lại từ đầu.',
 home:'Giữ phần đã dọn và chỗ bạn muốn làm tiếp.',
 writing:'Sửa bản nháp đang có, đỡ phải viết lại từ đầu.',
 money:'Xem các khoản đã nhập để chọn phần cần điều chỉnh.',
 payment:'Đối chiếu đúng khoản bạn đã ghi, tránh tìm lại nhiều chỗ.',
 shopping:'Xem những món đã chọn cần trước trong cùng một danh sách.',
 meal:'Bữa đã chọn và nguyên liệu nằm ở cùng một chỗ.',
 pantry:'Tìm đúng nguyên liệu cùng nơi cất và ngày đã ghi.',
 paper:'Mở đúng giấy tờ và mốc bạn muốn xem lại.',
 dossier:'Xem bước đang theo dõi của hồ sơ, giữ phần đã chuẩn bị.',
};
/** A useful preview of the existing tool, never a guessed task outcome or time saved.
 * @param {{kind:string,recordId?:string}} action @param {import('./task-board').PersonalTask[]} tasks */
export function dayActionValue(action,tasks=[]){
 if(action.kind==='task'){
  const notes=tasks.find(task=>task.id===action.recordId)?.notes?.trim();
  return {label:notes?'Bạn đã ghi':'Để dễ quyết định',text:notes||'Xem lại nội dung và ngày bạn đã giữ, rồi chọn có làm lúc này hay không.'};
 }
 return {label:'Bạn nhận được',text:VALUES[action.kind]||'Mở đúng nội dung đã lưu ở một nơi.'};
}

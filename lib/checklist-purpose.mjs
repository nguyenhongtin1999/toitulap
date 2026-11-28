/** Catalogue routing only. Existing lists, answers and runs are never converted. */
export const CHECKLIST_PLAN_LINKS=Object.freeze({
 'weekly-reset':'week-reset-plan',
 'meal-week':'meal-three',
 'weekly-review':'week-choice-plan',
 'weekly-rest':'people-weekend',
 'roommates':'home-roommate',
 'digital-care':'digital-security',
 'moving-room':'home-move',
 'care-day':'people-low-energy',
});

export function checklistPurpose(template){
 if(template.kind==='survey')return 'survey';
 if(template.kind==='reminder'||template.kind==='event')return 'schedule';
 return Object.hasOwn(CHECKLIST_PLAN_LINKS,template.id)?'plan':'check';
}

export function retainedChecklist(state,id){
 return !!state&&(state.saved.includes(id)||state.runs.some(run=>run.templateId===id));
}

export function checklistPlanTarget(id){
 return Object.hasOwn(CHECKLIST_PLAN_LINKS,id)?CHECKLIST_PLAN_LINKS[id]:null;
}

/** Only fresh runs use clarified wording; a saved run keeps its original snapshot. */
export function checklistDisplay(template){
 const value=Object.hasOwn(CHECKLIST_DISPLAY,template.id)?CHECKLIST_DISPLAY[template.id]:null;
 if(!value)return template;
 const {labels,...copy}=value;
 return {...template,...copy,items:template.items.map((item,index)=>({...item,label:labels?.[index]||item.label}))};
}

const CHECKLIST_DISPLAY={
 'day-start':{title:'Trước khi bắt đầu ngày',description:'Kiểm tra lịch và đồ cần dùng, không cần lập thêm việc.',labels:['Đã xem các mốc trong lịch hôm nay','Đồ cần cho lịch hôm nay đã sẵn sàng','Đã xem khoảng nào phù hợp cho bữa ăn và nghỉ']},
 'close-day':{title:'Trước khi nghỉ buổi tối',description:'Một lần kiểm tra để sáng mai bớt phải tìm.',labels:['Đã xem lại mốc cần nhớ ngày mai','Điều dễ quên đã có chỗ ghi lại','Túi và đồ cần dùng ngày mai đã sẵn sàng','Chỗ sạc thiết bị thoáng và không bị che phủ']},
 'work-start':{title:'Trước khi vào việc',description:'Kiểm tra những thứ cần để bắt đầu phần đã chọn.',labels:['Đã đối chiếu cuộc hẹn và hạn đã ghi','Đã biết phần việc sẽ mở trước','Đúng tài liệu và dụng cụ đã sẵn sàng','Thông báo không cần đã được điều chỉnh theo ý mình']},
 'study-session':{title:'Trước một phiên học',description:'Kiểm tra tài liệu và chỗ học cho phần mình muốn học.',labels:['Đã biết phần sẽ học trong phiên này','Tài liệu và chỗ ghi chú đã sẵn sàng','Đã biết điều muốn hiểu hoặc làm được','Đã chọn lúc nghỉ phù hợp với mình']},
 'quick-meal':{title:'Trước khi nấu một bữa',description:'Kiểm tra nguyên liệu và dụng cụ cho món đã chọn.',labels:['Nguyên liệu cần cho món đã chọn đang có đủ','Đã kiểm tra tình trạng thực phẩm trước khi dùng','Món đã chọn phù hợp với thời gian hiện có','Tay và dụng cụ chế biến đã sạch','Đã có cách cất phần còn lại sau bữa ăn']},
 'money-week':{title:'Kiểm tra chi tiêu tuần này',description:'Đối chiếu những khoản đã ghi trước khi tự quyết định.',labels:['Các khoản chi muốn theo dõi đã được ghi','Đã đối chiếu khoản còn lại theo ghi chép của mình','Đã xem hạn trên các hoá đơn đang có','Đã xem khoản cần giữ cho nhu cầu thiết yếu','Đã xem lại những món muốn mua trong tuần']},
};

export const PLAN_CHECKPOINTS=Object.freeze({
 'home-rental':{2:{id:'view-room',label:'Kiểm tra khi xem phòng'}},
 'work-cv':{4:{id:'before-send',label:'Kiểm tra hồ sơ trước khi gửi'}},
 'work-deadline':{4:{id:'before-send',label:'Kiểm tra tệp trước khi nộp'}},
 'digital-security':{1:{id:'account-check',label:'Kiểm tra liên kết và yêu cầu lạ'}},
 'outside-rain':{1:{id:'rainy-trip',label:'Kiểm tra trước khi đi mưa'}},
 'outside-trip':{3:{id:'trip-bag',label:'Kiểm tra đồ cho chuyến đi'}},
});

export function planCheckpoint(templateId,step){
 const links=Object.hasOwn(PLAN_CHECKPOINTS,templateId)?PLAN_CHECKPOINTS[templateId]:null;
 return links&&Object.hasOwn(links,step)?links[step]:null;
}

export function checklistCompletionLabel(run){
 return run?.kind==='survey'?'Đã trả lời':run?.kind==='event'||run?.kind==='reminder'?'Đã kiểm tra phần chuẩn bị':'Đã kiểm tra';
}

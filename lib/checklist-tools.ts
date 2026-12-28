import type {MealView} from '../components/pantry-workspace';
import type {MoodView} from '../content/mood-catalog';
import type {HouseView} from './house-types';

export type ChecklistToolTarget={label:string;description:string}&(
 |{app:'meal';view:MealView;record?:{kind:'meal'|'pantry'|'recipe';id:string}}
 |{app:'money';view:'cash'|'budget';paymentId?:string}
 |{app:'mood';view:MoodView}
 |{app:'homecare';view:HouseView;zone?:string}
 |{app:'documents';view:'vault'|'dossiers';paper?:{kind:'paper'|'dossier';id:string}}
 |{app:'moving';view:'rooms'|'plan'|'handover';roomId?:string}
 |{app:'calendar';reminderId?:string;reminderDraft?:{title:string;day:string;time:string}}
 |{app:'pack';packingItemId?:string;tripId?:string}
 |{app:'message';writing?:{scenario:'work';draft:string;source:string}}
 |{app:'tasks'|'notes';taskId?:string}
 |{app:'today'|'roommate'|'pausebuy'|'transport'|'health'|'incident'|'shopping'}
);

const routes={
 calendar:{app:'calendar',label:'Lịch hẹn',description:'Đối chiếu giờ hẹn và các mốc đã ghi.'},
 tasks:{app:'tasks',label:'Việc của tôi',description:'Xem phần đang dở và chọn việc tiếp theo.'},
 start:{app:'tasks',label:'Bắt đầu một việc',description:'Chạm Bắt đầu ở việc cần làm, chọn 2 hoặc 25 phút.'},
 pack:{app:'pack',label:'Soạn đồ',description:'Xem đồ còn thiếu và phần đang chờ chuẩn bị.'},
 pantry:{app:'meal',view:'pantry',label:'Tủ lạnh',description:'Đối chiếu nguyên liệu đang có trước khi dùng.'},
 recipes:{app:'meal',view:'recipes',label:'Công thức',description:'Chọn món phù hợp với đồ và thời gian đang có.'},
 meals:{app:'meal',view:'plan',label:'Thực đơn',description:'Xem và điều chỉnh những bữa đã chọn.'},
 cash:{app:'money',view:'cash',label:'Thu chi & hóa đơn',description:'Đối chiếu khoản đã ghi và ngày cần trả.'},
 budget:{app:'money',view:'budget',label:'Ngân sách',description:'Xem mức chi và phần cần dành cho thiết yếu.'},
 papers:{app:'documents',view:'vault',label:'Giấy tờ của tôi',description:'Tìm giấy tờ, bản sao và các mốc đã ghi.'},
 dossiers:{app:'documents',view:'dossiers',label:'Hồ sơ',description:'Xem thành phần hồ sơ và phần cần bổ sung.'},
 rooms:{app:'moving',view:'rooms',label:'So sánh phòng',description:'Đối chiếu giá, điều kiện và ghi chú từng phòng.'},
 move:{app:'moving',view:'plan',label:'Chuẩn bị chuyển',description:'Xem lịch chuyển và chi phí dự kiến.'},
 handover:{app:'moving',view:'handover',label:'Bàn giao',description:'Giữ hiện trạng, khoản cọc và phần còn chờ.'},
 chores:{app:'homecare',view:'chores',zone:'clutter',label:'Dọn một góc',description:'Chọn một vùng nhỏ để bắt đầu dọn.'},
 clothes:{app:'homecare',view:'chores',zone:'clothes',label:'Gom đồ giặt',description:'Tách đồ cần giặt khỏi đồ đã sạch.'},
 rest:{app:'mood',view:'relax',label:'Thả lỏng',description:'Chọn một khoảng nghỉ vừa với mình.'},
 roommate:{app:'roommate',label:'Ở chung',description:'Đối chiếu việc và thỏa thuận đang có.'},
 message:{app:'message',label:'Soạn lời',description:'Xem lại nội dung bản nháp trước khi tự gửi.'},
 pausebuy:{app:'pausebuy',label:'Mua hay đợi',description:'Xem nhu cầu, tổng giá và lựa chọn của mình.'},
 transport:{app:'transport',label:'Di chuyển',description:'Xem phần chuẩn bị và phương án đi lại.'},
 health:{app:'health',label:'Sức khỏe',description:'Ghi điều cần theo dõi hoặc cần hỏi thêm.'},
 incident:{app:'incident',label:'Sự Cố',description:'Mở hướng dẫn theo tình huống đang gặp.'},
 shopping:{app:'shopping',label:'Đi chợ',description:'Xem và bổ sung món còn thiếu vào danh sách.'},
 today:{app:'today',label:'Hôm nay',description:'Nhìn lịch và chọn điểm bắt đầu cho ngày.'},
} satisfies Record<string,ChecklistToolTarget>;

const defaults:Record<string,keyof typeof routes>={today:'today',calendar:'calendar',tasks:'tasks',focus:'start',pack:'pack',meal:'pantry',homecare:'chores',money:'cash',mood:'rest',roommate:'roommate',documents:'papers',moving:'rooms',message:'message',pausebuy:'pausebuy',transport:'transport',health:'health',incident:'incident'};
// Hai mẫu này chuẩn bị cho lúc ngồi vào làm: mở đúng chỗ có nút Bắt đầu.
const templateRoutes:Record<string,keyof typeof routes>={'study-session':'start','workspace-ready':'start'};
// Stable item IDs keep saved wording intact. Physical checks have no artificial app action.
const itemRoutes:Record<string,keyof typeof routes|null>={
 'day-start-1':'calendar','day-start-2':'pack','day-start-3':'meals',
 'leave-home-2':'papers','leave-home-3':null,'leave-home-4':null,'leave-home-5':'transport',
 'close-day-1':'tasks','close-day-2':'calendar','close-day-3':'pack','close-day-4':null,
 'work-start-1':'calendar','work-start-2':'tasks','work-start-3':'papers','work-start-4':'start',
 'quick-meal-1':'pantry','quick-meal-2':'pantry','quick-meal-3':'recipes','quick-meal-4':null,'quick-meal-5':'pantry',
 'weekly-reset-1':'calendar','weekly-reset-2':'chores','weekly-reset-3':'clothes','weekly-reset-4':'papers','weekly-reset-5':'rest',
 'money-week-2':'budget','money-week-4':'budget','money-week-5':'pausebuy',
 'meal-week-1':'pantry','meal-week-2':'meals','meal-week-3':'shopping','meal-week-4':'pantry',
 'weekly-review-3':'calendar','weekly-rest-3':'message',
 'monthly-bills-4':'budget','documents-check-3':'dossiers',
 'digital-care-2':'incident','digital-care-3':'incident',
 'moving-room-1':'move','moving-room-2':'papers','moving-room-3':'pack','moving-room-4':'handover','moving-room-5':'handover','moving-room-6':'pack',
 'trip-bag-1':'calendar','trip-bag-2':'papers','trip-bag-6':'chores',
 'interview-2':'dossiers','interview-5':'calendar','before-send-3':'papers',
 'rainy-trip-2':'pack','rainy-trip-4':'message',
 'care-day-1':'calendar','care-day-2':'meals',
 'before-appointment-2':'pack','before-appointment-3':'transport',
};

/** Navigation only. No tasks, reminders, payments or messages are created here. */
export function checklistToolTarget(template:{id:string;tool:string},item?:{id:string}):ChecklistToolTarget|null{
 const key=item&&Object.hasOwn(itemRoutes,item.id)?itemRoutes[item.id]:Object.hasOwn(templateRoutes,template.id)?templateRoutes[template.id]:Object.hasOwn(defaults,template.tool)?defaults[template.tool]:null;
 return key?routes[key]:null;
}

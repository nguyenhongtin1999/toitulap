const destinations={
 'rhythm:breakfast':{app:'meal',view:'recipes',collection:'morning'},
 'rhythm:noheat':{app:'meal',view:'recipes',collection:'noheat'},
 'rhythm:recipes':{app:'meal',view:'recipes'},
 'rhythm:water':{app:'meal',view:'water'},
 'rhythm:shopping':{app:'shopping'},
 'rhythm:pack':{app:'pack'},
 'rhythm:clothing':{app:'clothing'},
 'rhythm:laundry':{app:'laundry'},
 'rhythm:quiet-room':{app:'message',writing:{scenario:'roommate',source:'Mẫu giờ nghỉ · Hôm nay',draft:'Hôm nay mình cần nghỉ vào [khung giờ]. Trong khoảng đó, bạn có thể giúp mình giữ âm lượng nhỏ một chút không? Nếu bạn có lịch khác, mình cùng chốt một khoảng thuận tiện nhé.'}},
 'rhythm:relax':{app:'mood',view:'relax'},
 'rhythm:atmosphere':{app:'mood',view:'atmosphere'},
 'relief:story:keys':{app:'homecare',zone:'entry'},
 'relief:story:roommate':{app:'message',writing:{scenario:'roommate',source:'Mẫu ở ghép · Hôm nay',draft:'Bếp còn chén từ hôm qua, mình khó nấu tối nay. Mình chia nhau dọn trước 7 giờ được không? Nếu chưa tiện, bạn cho mình biết thời điểm khác nhé.'}},
 'relief:story:food':{app:'meal',view:'pantry'},
 'relief:story:late':{app:'message',writing:{scenario:'work',source:'Mẫu báo tiến độ · Hôm nay',draft:'Mình muốn báo trước: [phần việc đã hẹn] đang chậm hơn dự kiến. Việc này ảnh hưởng [phần liên quan]. Mốc mình dự kiến hoàn thành là [mốc thực tế]. Nếu cần, mình cùng chọn phần ưu tiên trước.'}},
 'relief:story:renew':{app:'notes',note:{title:'Xem lại dịch vụ tự gia hạn',body:'Dịch vụ muốn xem lại:\nMức phí trên kênh chính thức:\nNgày gia hạn:\nĐiều cần kiểm tra trước khi giữ, đổi hoặc huỷ:'}},
 'relief:story:support':{app:'message',writing:{scenario:'support',source:'Mẫu lời nhờ · Hôm nay',draft:'Bạn có tiện giúp mình xem lại [chuyện cần hỗ trợ] không? Mình muốn nhờ bạn [một việc cụ thể] vào [lúc phù hợp]. Nếu không tiện, cứ nói để mình tìm cách khác.'}},
 'relief:tool:food':{app:'meal',view:'recipes'},
 'relief:feature:pantry':{app:'meal',view:'recipes',filter:'pantry'},
 'relief:feature:repair':{app:'message',writing:{scenario:'landlord',source:'Mẫu báo sửa đồ · Hôm nay',draft:'Chào anh/chị, [đồ hoặc vị trí] trong phòng đang [mô tả tình trạng]. Em đã ghi lại ảnh/video nếu cần xem. Nhờ anh/chị cho em biết khi nào có thể kiểm tra và cách xử lý giúp em nhé. Em thuận tiện vào [khung giờ thực tế].'}},
 'relief:tool:words':{app:'message'},
 'relief:tool:bill':{app:'money',view:'bill'},
 'relief:tool:pack':{app:'pack'},
 'relief:rest':{app:'mood',view:'atmosphere'},
} as const;
export type ReliefDestination=typeof destinations[keyof typeof destinations];
/** Curated route IDs, never parsed or inferred from private notes. */
export function reliefDestination(id:string):ReliefDestination|null{
 return Object.hasOwn(destinations,id)?destinations[id as keyof typeof destinations]:null;
}

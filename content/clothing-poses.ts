import type {ClothingWearer} from './clothing-catalog';
import {WORN_HEIGHT,type WornFigure} from './clothing-worn.ts';
// Dáng chụp: mỗi dáng hai góc nhìn, ba dòng ngắn (chân, tay, máy) và phần ghi lên thẻ gửi người cầm máy.
// Tệp hình nằm ở public/clothing-assets/dang/<mã dáng>-<góc>.webp, dựng cùng tỉ lệ với người mẫu mặc thử nên dáng ngồi trông thấp hơn dáng đứng.

/** Máy cầm ngang chỗ nào của người đứng trong hình. */
export type PoseLevel='mat'|'co'|'vai'|'nguc'|'bung'|'hong';
/** Dòng thứ ba dặn điều gì: lấy đủ giày, cắt ngang đùi, đợi, hay chừa khoảng trống. */
export type PoseLook='feet'|'crop'|'wait'|'space';
export type PoseShot={/** Máy cách mấy bước. */steps:2|3;level:PoseLevel;/** Ba dòng cho người cầm máy; “mình” là người nhờ chụp. */lines:readonly [string,string,string];/** Lấy cả người hay từ giữa đùi trở lên. */frame:'full'|'half';look?:PoseLook;/** Chừa rộng hơn phía trên đầu. */air?:true;/** Đứng lệch khỏi giữa khung, để trống phía trước mặt. */shift?:number};
export type ClothingPose={
 id:string;who:ClothingWearer;title:string;
 /** Đồ hợp với dáng này, đứng dưới tên dáng khi mở trang. */wears:string;
 legs:string;hands:string;camera:string;
 /** Dáng này viết thành lời trong câu lệnh cho AI. */prompt:string;
 /** Người trong hình đứng, bước, tựa hay ngồi: để vẽ đúng hình bên cạnh trên thẻ. */body:'stand'|'walk'|'lean'|'sit'|'low';
 /** Tên hai góc nhìn, đúng thứ tự số trong tên tệp. */angles:readonly [string,string];
 /** Bề ngang của hình, chỗ cao nhất của người và đế giày thấp nhất, tính theo chiều cao 1060. */width:number;top:number;feet:number;
 /** Không có thẻ nghĩa là dáng tự chụp một mình. */shot?:PoseShot;
};

export const CLOTHING_POSES:readonly ClothingPose[]=[
 {id:'nu-cheo',who:'nu',title:'Chéo chân',wears:'Clean fit, Acubi, jean ống rộng.',legs:'Chân trước vắt ngang chân sau.',hands:'Vòng ra sau lưng, nắm khuỷu tay kia.',camera:'Ngang hông, lùi ba bước, lấy đủ giày.',prompt:'đứng chéo chân, một tay vòng ra sau lưng',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:254,top:83,feet:1019,
  shot:{steps:3,level:'hong',frame:'full',lines:['Cầm máy đứng, lùi ba bước.','Hạ máy ngang hông mình.','Lấy đủ giày, chừa chút trên đầu.']}},
 {id:'nu-hong',who:'nu',title:'Chống hông',wears:'Douyin ngọt, IVE, chân váy ngắn.',legs:'Đứng lên một chân, chân kia đưa ra.',hands:'Tay bên chân trụ chống eo.',camera:'Ngang ngực, người xoay nhẹ.',prompt:'đứng dồn lên một chân, một tay chống hông',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:396,top:89,feet:1016,
  shot:{steps:3,level:'nguc',frame:'full',lines:['Cầm máy đứng, lùi ba bước.','Giữ máy ngang ngực mình.','Lấy đủ giày, chừa chút trên đầu.']}},
 {id:'nu-buoc',who:'nu',title:'Đang bước',wears:'Măng tô, váy dài, đồ dáng dài.',legs:'Bước chậm và dài hơn mọi ngày.',hands:'Thả theo nhịp, mắt nhìn ngang.',camera:'Ngang bụng, bấm liền mười tấm.',prompt:'đang bước ngang qua khung hình, hai tay thả theo nhịp',body:'walk',angles:['Từ bên cạnh','Từ phía trước'],width:402,top:99,feet:1017,
  shot:{steps:3,level:'bung',frame:'full',look:'space',shift:.1,lines:['Đứng bên cạnh, cách ba bước.','Máy ngang bụng, bấm liền mười tấm.','Chừa khoảng trống phía trước mình.']}},
 {id:'nu-ngoai',who:'nu',title:'Ngoái lại',wears:'Áo có lưng đẹp, tóc buộc cao.',legs:'Quay lưng, một chân nhích lên.',hands:'Thả xuôi, vai thả lỏng.',camera:'Ngang vai, cách hai mét.',prompt:'đứng quay lưng, ngoái đầu nhìn lại',body:'stand',angles:['Chếch phía sau','Phía sau'],width:332,top:76,feet:1008,
  shot:{steps:3,level:'vai',frame:'full',look:'wait',lines:['Đứng sau lưng mình, cách ba bước.','Giữ máy ngang vai mình.','Đợi mình ngoái lại rồi hãy bấm.']}},
 {id:'nu-toc',who:'nu',title:'Vén tóc',wears:'Sơ mi, chân váy, khuyên tai.',legs:'Chân gần máy hơi co gối.',hands:'Ngón tay chạm tóc, khuỷu hạ thấp.',camera:'Đứng chếch 45 độ, ngang cổ.',prompt:'đứng hơi co một gối, một tay vén tóc',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:384,top:91,feet:1021,
  shot:{steps:2,level:'co',frame:'half',lines:['Đứng chếch 45 độ, cách hai bước.','Giữ máy ngang cổ mình.','Lấy từ giữa đùi lên, đủ cả khuỷu tay.']}},
 {id:'nu-sau',who:'nu',title:'Tay sau lưng',wears:'Váy xoè, đồ Douyin ngọt.',legs:'Đứng một chân, chân kia nhón mũi.',hands:'Nắm hờ sau lưng, vai thả lỏng.',camera:'Ngang ngực, lùi ba bước.',prompt:'đứng nhón nhẹ một mũi chân, hai tay nắm hờ sau lưng',body:'stand',angles:['Nhìn thẳng','Chếch phía sau'],width:302,top:74,feet:1036,
  shot:{steps:3,level:'nguc',frame:'full',lines:['Cầm máy đứng, lùi ba bước.','Giữ máy ngang ngực mình.','Lấy đủ giày, chừa chút trên đầu.']}},
 {id:'nu-ngoi',who:'nu',title:'Ngồi mép ghế',wears:'Jean rộng, đồ đi chơi.',legs:'Một chân duỗi, một chân co.',hands:'Đặt nhẹ lên gối, đừng đè.',camera:'Hạ máy ngang ngực lúc ngồi.',prompt:'ngồi mép ghế, hai tay đặt nhẹ lên gối',body:'sit',angles:['Nghiêng','Gần thẳng'],width:500,top:265,feet:1033,
  shot:{steps:3,level:'nguc',frame:'full',lines:['Cầm máy đứng, lùi ba bước.','Hạ máy ngang ngực mình lúc ngồi.','Lấy trọn cái ghế và hai bàn chân.']}},
 {id:'nu-chap',who:'nu',title:'Chắp tay trước',wears:'Áo dài, váy dài ngày lễ.',legs:'Khép chân, một mũi giày hướng về máy.',hands:'Đan hờ ngang eo, khuỷu tách khỏi người.',camera:'Ngang hông, lấy trọn tà áo.',prompt:'đứng khép chân, hai tay đan hờ trước eo',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:332,top:94,feet:1023,
  shot:{steps:3,level:'hong',frame:'full',lines:['Cầm máy đứng, lùi ba bước.','Hạ máy ngang hông mình.','Lấy trọn tà áo, chừa chút trên đầu.']}},
 {id:'nu-non',who:'nu',title:'Giữ vành nón',wears:'Áo dài và nón lá.',legs:'Đứng khép, một chân nhích lên.',hands:'Một tay chạm vành nón, một tay xách túi.',camera:'Ngang ngực, chừa khoảng trên nón.',prompt:'đứng khép chân, một tay giữ vành nón lá',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:454,top:72,feet:1023,
  shot:{steps:3,level:'nguc',frame:'full',air:true,lines:['Cầm máy đứng, lùi ba bước.','Giữ máy ngang ngực mình.','Lấy đủ guốc, chừa khoảng trên nón.']}},
 {id:'nu-guong',who:'nu',title:'Soi gương',wears:'Đồ nào cũng hợp, chụp một mình.',legs:'Một chân đưa ra trước.',hands:'Điện thoại ngang mặt.',camera:'Gương thấy từ đầu đến giày.',prompt:'đứng soi gương tự chụp, điện thoại ngang mặt',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:362,top:77,feet:1020},
 {id:'nam-dut',who:'nam',title:'Đút hai tay',wears:'Polo, quần xếp ly, áo khoác mở.',legs:'Rộng bằng vai, một chân nhích lên.',hands:'Đút tới cổ tay, khuỷu chìa ra sau.',camera:'Ngang hông, lùi ba bước, lấy đủ giày.',prompt:'đứng rộng bằng vai, hai tay đút túi quần',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:308,top:28,feet:1021,
  shot:{steps:3,level:'hong',frame:'full',lines:['Cầm máy đứng, lùi ba bước.','Hạ máy ngang hông mình.','Lấy đủ giày, chừa chút trên đầu.']}},
 {id:'nam-coao',who:'nam',title:'Nắm ve áo',wears:'Áo da, blazer, áo khoác có ve.',legs:'Dồn người lên một chân.',hands:'Một tay nắm ve, một tay trong túi.',camera:'Ngang ngực, nghiêng một phần tư.',prompt:'đứng dồn lên một chân, một tay nắm ve áo khoác',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:384,top:18,feet:1023,
  shot:{steps:2,level:'nguc',frame:'half',lines:['Đứng chếch một chút, cách hai bước.','Giữ máy ngang ngực mình.','Lấy từ giữa đùi lên, thấy rõ ve áo.']}},
 {id:'nam-buoc',who:'nam',title:'Đang bước',wears:'Măng tô, nhiều lớp, quần rộng.',legs:'Bước dài, gót chạm đất trước.',hands:'Vung tự nhiên, vai mở.',camera:'Ngang bụng, bấm liền mười tấm.',prompt:'đang bước dài ngang qua khung hình, hai tay vung tự nhiên',body:'walk',angles:['Từ bên cạnh','Từ phía trước'],width:418,top:41,feet:1015,
  shot:{steps:3,level:'bung',frame:'full',look:'space',shift:.1,lines:['Đứng bên cạnh, cách ba bước.','Máy ngang bụng, bấm liền mười tấm.','Chừa khoảng trống phía trước mình.']}},
 {id:'nam-gay',who:'nam',title:'Tay sau gáy',wears:'Áo thun trắng, jean, đồ mùa nóng.',legs:'Đứng lệch hông một chút.',hands:'Khuỷu đưa chếch lên, vai thả lỏng.',camera:'Ngang ngực, chừa khoảng trên đầu.',prompt:'đứng hơi lệch hông, một tay đặt sau gáy',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:406,top:18,feet:1022,
  shot:{steps:3,level:'nguc',frame:'full',air:true,lines:['Cầm máy đứng, lùi ba bước.','Giữ máy ngang ngực mình.','Lấy đủ giày, chừa rộng trên đầu.']}},
 {id:'nam-ngoai',who:'nam',title:'Ngoái lại',wears:'Áo bóng chày, áo có hình ở lưng.',legs:'Quay lưng, một chân nhích lên.',hands:'Thả xuôi, đừng nắm chặt.',camera:'Ngang vai, cách hai mét.',prompt:'đứng quay lưng, ngoái đầu nhìn lại',body:'stand',angles:['Chếch phía sau','Phía sau'],width:358,top:22,feet:1012,
  shot:{steps:3,level:'vai',frame:'full',look:'wait',lines:['Đứng sau lưng mình, cách ba bước.','Giữ máy ngang vai mình.','Đợi mình ngoái lại rồi hãy bấm.']}},
 {id:'nam-tuong',who:'nam',title:'Tựa tường',wears:'Áo thun, quần hộp, đồ đường phố.',legs:'Một chân trụ, chân kia đạp nhẹ vào tường.',hands:'Đút hai túi, lưng tựa hờ.',camera:'Đứng chếch 45 độ, ngang ngực.',prompt:'tựa lưng vào tường, một chân co nhẹ, hai tay đút túi',body:'lean',angles:['Nghiêng','Gần thẳng'],width:466,top:42,feet:1040,
  shot:{steps:3,level:'nguc',frame:'full',lines:['Đứng chếch 45 độ, cách ba bước.','Giữ máy ngang ngực mình.','Lấy đủ giày và một khoảng tường.']}},
 {id:'nam-tayao',who:'nam',title:'Chỉnh tay áo',wears:'Sơ mi, blazer, áo dài tay.',legs:'Rộng bằng vai, một chân nhích lên.',hands:'Tay này nắm cổ tay áo bên kia.',camera:'Ngang ngực, mắt nhìn xuống tay.',prompt:'đứng cúi nhìn xuống, một tay chỉnh cổ tay áo',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:376,top:29,feet:1022,
  shot:{steps:2,level:'nguc',frame:'half',lines:['Cầm máy đứng, lùi hai bước.','Giữ máy ngang ngực mình.','Lấy từ giữa đùi lên, thấy rõ hai tay.']}},
 {id:'nam-bac',who:'nam',title:'Ngồi bậc thềm',wears:'Áo len, quần rộng, giày đẹp.',legs:'Hai chân mở bằng vai.',hands:'Khuỷu tì gối, hai tay đan hờ.',camera:'Hạ máy ngang mặt người ngồi.',prompt:'ngồi trên bậc thềm, khuỷu tay tì gối, hai tay đan hờ',body:'low',angles:['Nghiêng','Gần thẳng'],width:558,top:357,feet:1038,
  shot:{steps:3,level:'mat',frame:'full',lines:['Lùi ba bước rồi ngồi thấp xuống.','Hạ máy ngang mặt mình lúc ngồi.','Lấy đủ giày và cả bậc thềm.']}},
 {id:'nam-tet',who:'nam',title:'Một tay sau lưng',wears:'Áo dài ngày Tết, ngày lễ.',legs:'Đứng thẳng, hai chân mở nhẹ.',hands:'Một tay ngang bụng, một tay sau lưng.',camera:'Ngang hông, lấy trọn tà áo.',prompt:'đứng thẳng, một tay ngang bụng, một tay sau lưng',body:'stand',angles:['Nhìn thẳng','Chếch phía sau'],width:374,top:23,feet:1023,
  shot:{steps:3,level:'hong',frame:'full',lines:['Cầm máy đứng, lùi ba bước.','Hạ máy ngang hông mình.','Lấy trọn tà áo, chừa chút trên đầu.']}},
 {id:'nam-guong',who:'nam',title:'Soi gương',wears:'Đồ nào cũng hợp, chụp một mình.',legs:'Một chân đưa ra trước.',hands:'Máy ngang mặt, tay kia trong túi.',camera:'Gương thấy từ đầu đến giày.',prompt:'đứng soi gương tự chụp, điện thoại ngang mặt, tay kia trong túi',body:'stand',angles:['Nhìn thẳng','Nghiêng'],width:392,top:24,feet:1022},
];
export const clothingPose=(id:string):ClothingPose|null=>CLOTHING_POSES.find(pose=>pose.id===id)||null;
/** Hai hình của một dáng, cùng kiểu với hình người mẫu mặc thử. */
export const poseFigure=(pose:ClothingPose):WornFigure=>({width:pose.width,height:WORN_HEIGHT,src:pose.angles.map((_,angle)=>'/clothing-assets/dang/'+pose.id+'-'+angle+'.webp')});
/** Chữ trên thẻ: “Ba bước”, “máy ngang hông”. */
export const STEP_WORDS={2:'Hai bước',3:'Ba bước'} as const;
export const LEVEL_WORDS:Readonly<Record<PoseLevel,string>>={mat:'máy ngang mặt',co:'máy ngang cổ',vai:'máy ngang vai',nguc:'máy ngang ngực',bung:'máy ngang bụng',hong:'máy ngang hông'};

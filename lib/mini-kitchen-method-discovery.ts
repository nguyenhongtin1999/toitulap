import {KITCHEN_TECHNIQUES,type KitchenTechnique} from './mini-kitchen-techniques.ts';

/** Outcomes describe these sample lessons, rather than rigid rules for every food. */
export const KITCHEN_METHOD_OUTCOMES=[
 {id:'all',label:'Tất cả',description:'10 cách nấu, mỗi cách có một phần mẫu để thử.',methods:KITCHEN_TECHNIQUES.map(t=>t.id)},
 {id:'golden',label:'Vàng & thơm',description:'Thử tạo màu hoặc mùi thơm bằng nhiệt khô.',methods:['fry','sear','roast','toast']},
 {id:'vegetables',label:'Rau chín vừa',description:'So cách dùng hơi, nước và chảo để nấu rau.',methods:['steam','stir-fry','boil']},
 {id:'tender',label:'Mềm & thấm',description:'Thử giữ nước, làm mềm hoặc cho sốt bám vào nguyên liệu.',methods:['stew','braise','reduce']},
] as const;
export function kitchenMethodsForOutcome(id:string):KitchenTechnique[]{const goal=KITCHEN_METHOD_OUTCOMES.find(g=>g.id===id)||KITCHEN_METHOD_OUTCOMES[0];return KITCHEN_TECHNIQUES.filter(t=>(goal.methods as readonly string[]).includes(t.id));}
type ComparisonSide={method:string;liquid:string;motion:string;result:string};
export const KITCHEN_METHOD_COMPARISONS:{id:string;label:string;tip:string;sides:[ComparisonSide,ComparisonSide]}[]=[
 {id:'fry-sear',label:'Chiên / Áp chảo',tip:'Cùng phần đậu mẫu, khác lượng dầu và cách giữ mặt tiếp xúc.',sides:[
  {method:'fry',liquid:'Dầu phủ đáy, nhiều hơn lớp tráng mỏng.',motion:'Đợi mặt dưới ổn định rồi trở.',result:'Vàng các mặt với một lớp dầu trong chảo.'},
  {method:'sear',liquid:'Chỉ tráng dầu mỏng.',motion:'Giữ mặt tiếp xúc đáy, trở ít.',result:'Vàng rõ ở mặt áp xuống chảo.'},
 ]},
 {id:'steam-boil',label:'Hấp / Luộc',tip:'Điểm khác nằm ở chỗ nguyên liệu có chạm nước hay không.',sides:[
  {method:'steam',liquid:'Nước ở dưới, không chạm đáy xửng.',motion:'Đậy nắp để giữ hơi; theo dõi nước.',result:'Hơi nóng nấu phần rau trên xửng.'},
  {method:'boil',liquid:'Nguyên liệu nằm trong nước.',motion:'Vớt ra, để ráo khi đạt.',result:'Nước nóng truyền nhiệt trực tiếp cho rau.'},
 ]},
 {id:'braise-reduce',label:'Kho / Rim',tip:'Cả hai đều cần để ý vị đậm dần khi nước giảm.',sides:[
  {method:'braise',liquid:'Ít nước kho, còn phần nước dùng kèm.',motion:'Sôi nhẹ cho thấm; theo dõi đáy nồi.',result:'Đậu thấm vị và còn nước kho.'},
  {method:'reduce',liquid:'Lượng sốt ít, cô bớt trong chảo mở.',motion:'Hạ nhiệt và đảo nhẹ khi sốt sánh.',result:'Sốt bám thành lớp mỏng quanh đậu.'},
 ]},
 {id:'stew-braise',label:'Hầm / Kho',tip:'So lượng nước và kết quả mong muốn trước khi chọn.',sides:[
  {method:'stew',liquid:'Nhiều nước hơn, gần hoặc vừa ngập phần mẫu.',motion:'Sôi nhẹ, theo dõi nước trong lượt dài hơn.',result:'Cà rốt mềm đều, còn nước dùng.'},
  {method:'braise',liquid:'Ít nước hơn, gia vị cô dần.',motion:'Sôi nhẹ, tránh cạn và quá mặn.',result:'Đậu thấm vị, nước kho đậm vừa.'},
 ]},
];

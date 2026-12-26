// Khám phá · Ghép vài lựa chọn thành một kết quả dùng được: ghép đồ trong tủ thành một chảo, ghép lúc và việc thành một câu hẹn.
export type CombineOption={id:string;label:string};
export type CombineResult={title:string;meta:string;steps?:readonly string[];/** Nội dung để chép. */copy?:string};
export type Combine={groups:readonly {name:string;options:readonly CombineOption[]}[];run:(picks:readonly number[])=>CombineResult};

type Base=CombineOption&{name:string;minutes:number;last:string};
type Main=CombineOption&{name:string;minutes:number;cook:string};
type Green=Main&{/** Ăn sống, xếp vào sau cùng. */raw?:boolean};
const BASES:readonly Base[]=[
 {id:'com',label:'Cơm nguội',name:'Cơm chiên',minutes:5,last:'Cho cơm nguội vào, đảo lửa lớn 3 phút cho hạt cơm săn lại, nêm chút nước mắm.'},
 {id:'mi',label:'Mì gói',name:'Mì xào',minutes:5,last:'Trụng mì 2 phút, vớt ráo, cho vào chảo đảo đều 1 phút với nửa gói gia vị.'},
 {id:'bun',label:'Bún tươi',name:'Bún trộn',minutes:3,last:'Xếp bún ra tô, trút cả chảo lên, chan nước mắm chua ngọt rồi trộn đều.'},
 {id:'banhmi',label:'Bánh mì',name:'Bánh mì kẹp',minutes:3,last:'Áp chảo bánh mì 1 phút cho giòn, kẹp nhân vào, thêm tương ớt nếu thích.'},
];
const MAINS:readonly Main[]=[
 {id:'trung',label:'Trứng',name:'trứng',minutes:3,cook:'Đánh 2 quả trứng với chút muối, đổ vào chảo nóng, khuấy nhẹ tới khi đông hẳn.'},
 {id:'dauhu',label:'Đậu hũ',name:'đậu hũ',minutes:7,cook:'Cắt đậu hũ miếng vừa ăn, thấm khô, áp chảo vàng hai mặt khoảng 6 phút.'},
 {id:'cahop',label:'Cá hộp',name:'cá hộp',minutes:3,cook:'Trút cá hộp cùng nước sốt vào chảo, dằm nhẹ, đun sôi lại 2 phút.'},
 {id:'thitbam',label:'Thịt bằm',name:'thịt bằm',minutes:6,cook:'Phi tỏi, xào thịt bằm lửa lớn 5 phút tới khi tơi ra và không còn chỗ hồng.'},
 {id:'xucxich',label:'Xúc xích',name:'xúc xích',minutes:4,cook:'Cắt khoanh xúc xích, áp chảo 3 phút cho xém cạnh.'},
];
const GREENS:readonly Green[]=[
 {id:'cachua',label:'Cà chua',name:'cà chua',minutes:3,cook:'Cắt múi cà chua, xào 2 đến 3 phút cho mềm và ra màu.'},
 {id:'raucai',label:'Rau cải',name:'rau cải',minutes:3,cook:'Cắt khúc rau cải, cho phần cọng vào trước, xào lửa lớn 2 phút.'},
 {id:'bapcai',label:'Bắp cải',name:'bắp cải',minutes:4,cook:'Thái sợi bắp cải, xào 3 phút cho vừa chín tới.'},
 {id:'carot',label:'Cà rốt',name:'cà rốt',minutes:4,cook:'Bào sợi cà rốt, xào 3 phút cho mềm.'},
 {id:'dualeo',label:'Dưa leo',name:'dưa leo',minutes:1,cook:'Thái lát dưa leo, để sống, xếp vào sau cùng cho giòn.',raw:true},
];
const WHENS=['Vừa đánh răng xong','Pha cà phê xong','Vừa về tới nhà','Ăn tối xong','Trước khi tắt đèn'],ACTS=['đọc một trang sách','mang giày, xuống tới cổng','dọn mỗi mặt bàn','uống một ly nước','ghi khoản chi lớn nhất hôm nay','viết một dòng nhật ký'];
const plain=(items:readonly string[]):CombineOption[]=>items.map((label,index)=>({id:String(index),label:label[0].toLocaleUpperCase('vi-VN')+label.slice(1)}));

export const COMBINES={
 pan:{groups:[{name:'Tinh bột',options:BASES},{name:'Món đạm',options:MAINS},{name:'Rau',options:GREENS}],
  run:([a,b,c])=>{const base=BASES[a],main=MAINS[b],green=GREENS[c],cooked=[main.cook,green.cook,base.last];return {title:`${base.name} ${main.name} ${green.name}`,meta:`${base.minutes+main.minutes+green.minutes} phút, một cái chảo`,steps:green.raw?[main.cook,base.last,green.cook]:cooked};}},
 promise:{groups:[{name:'Ngay sau lúc nào?',options:plain(WHENS)},{name:'Làm gì trong 2 phút?',options:plain(ACTS)}],
  run:([when,act])=>{const line=`${WHENS[when]}, mình sẽ ${ACTS[act]}.`;return {title:line,meta:'Chép lại, dán ở chỗ ngày nào cũng nhìn thấy.',copy:line};}},
} satisfies Record<string,Combine>;
export type CombineId=keyof typeof COMBINES;

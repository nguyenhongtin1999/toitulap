// Khám phá · Các phép tính nhỏ trong túi chủ đề. Tính ngay trên máy, không lưu và không gửi đi đâu.
// Giá điện, thuế và bảo hiểm lấy từ đúng nơi Ví đang dùng (home-more.ts, money-long.ts) để hai chỗ luôn ra cùng một số.
import {EVN_TIERS,vatFor} from './home-more.ts';
import {incomeTax,INSURANCE_CAP} from './money-long.ts';
import {addDays,weekdayOf} from './money-insights.ts';
import {MIN_HOURLY,WAGE_ZONES} from './min-wage.ts';

export type CalcField=
 |{key:string;label:string;kind:'money'|'number';/** Các mốc trên thanh kéo; gõ thẳng thì nhận mọi số từ 0 tới mốc cuối. */stops:readonly number[];start:number;unit?:string}
 |{key:string;label:string;kind:'time';/** Phút tính từ nửa đêm. */stops:readonly number[];start:number}
 |{key:string;label:string;kind:'count';min:number;max:number;step:number;start:number;unit:string;/** Chỉ hiện khi đủ điều kiện. */when?:(values:CalcValues)=>boolean}
 |{key:string;label:string;kind:'pick';options:readonly (readonly [number,string])[];start:number};
export type CalcValues=Record<string,number>;
export type CalcRow={name:string;value:string;/** Phần tô của thanh, từ 0 tới 1. */part?:number;/** Dòng đáng nhìn nhất. */own?:boolean};
export type CalcAnswer={lead:string;big:string;say:string;rows?:readonly CalcRow[];/** Thanh có mốc: đang ở đâu so với các mốc. */scale?:{at:number;marks:readonly (readonly [number,string])[]};care?:boolean};
export type Calc={fields:readonly CalcField[];run:(values:CalcValues,today:string)=>CalcAnswer;note?:(today:string,values:CalcValues)=>string};

const WEEKS=52/12,dot=(value:number)=>Math.round(value).toLocaleString('vi-VN'),near=(value:number,unit:number)=>Math.round(value/unit)*unit;
const one=(value:number)=>(Math.round(value*10)/10).toLocaleString('vi-VN');
export const dong=(value:number)=>dot(value)+'đ';
/** Tiền viết gọn: 45K, 850K, 1,2 triệu. */
export const shortDong=(value:number)=>Math.abs(value)<999_500?dot(value/1000)+'K':(Math.round(value/10_000)/100).toLocaleString('vi-VN')+' triệu';
/** Con số lớn viết gọn cho mặt thẻ: 17.780.000đ thành 17,8 triệu, 433.000đ thành 433K, 7 năm 5 tháng thành Hơn 7 năm. */
export const shortBig=(big:string)=>{const money=/^([\d.]+)đ$/.exec(big),value=money?Number(money[1].replaceAll('.','')):0,years=/^(\d+) năm \d+ tháng$/.exec(big);return years?`Hơn ${years[1]} năm`:!money?big:value<1_000_000?dot(value/1000)+'K':one(value/1_000_000)+' triệu';};
export const clock=(minutes:number)=>{const at=((Math.round(minutes)%1440)+1440)%1440;return String(Math.floor(at/60)).padStart(2,'0')+':'+String(at%60).padStart(2,'0');};
const months=(count:number)=>{const years=Math.floor(count/12),rest=count%12;return years?`${years} năm${rest?` ${rest} tháng`:''}`:`${rest} tháng`;};

/** Tiền điện của người thuê khi chủ nhà đã khai số người: cứ 4 người là một hộ, nên các bậc co lại theo số người. Chưa khai thì tính hết theo giá bậc 3. */
export function renterPower(kwh:number,people:number,declared:boolean){
 if(!declared)return kwh*EVN_TIERS[2].price;
 const quota=people/4;let from=0,total=0;
 for(const tier of EVN_TIERS){const to=tier.upTo*quota,used=Math.max(0,Math.min(kwh,to)-from);total+=used*tier.price;from=to;if(kwh<=to)break;}
 return total;
}
/** Trả nợ thẻ từng tháng tới khi hết. `pay` nhận dư nợ đã cộng lãi. Không giảm được nợ thì trả null. */
export function payOff(debt:number,yearRate:number,pay:(owed:number)=>number){
 let owed=debt,interest=0;
 for(let month=1;month<=1200;month++){const extra=owed*yearRate/1200;interest+=extra;owed+=extra;const paid=Math.min(owed,pay(owed));if(paid<=extra&&owed-paid>=debt)return null;owed-=paid;if(owed<1)return {months:month,interest:Math.round(interest)};}
 return null;
}
/** Mức trả tối thiểu dùng làm ví dụ: 5% dư nợ, không dưới 100.000 đồng. */
export const minimumPay=(owed:number)=>Math.max(owed*.05,100_000);
/** Chia tiền nhà: một nửa chia đều cho chỗ dùng chung, một nửa theo diện tích phòng. Cộng lại luôn đúng bằng tiền nhà. */
export function splitRent(rent:number,areas:readonly number[]){
 const sum=areas.reduce((total,area)=>total+area,0),shares=areas.map(area=>near(rent/2/areas.length+rent/2*area/sum,1000));
 shares[shares.length-1]+=rent-shares.reduce((total,share)=>total+share,0);return shares;
}

/** Mức lương giờ thấp nhất đang áp dụng vào ngày `today` (lib/min-wage.ts). */
const wageNow=(today:string)=>MIN_HOURLY.findLast(table=>table.from<=today)||MIN_HOURLY[0];
const viDay=(day:string)=>`${Number(day.slice(8))}/${Number(day.slice(5,7))}/${day.slice(0,4)}`;
/** Ngày sau `count` ngày làm việc, bỏ thứ Bảy và Chủ nhật. */
const afterWork=(day:string,count:number)=>{let at=day;for(let left=count;left>0;){at=addDays(at,1);if(weekdayOf(at)<5)left--;}return at;};
/** Đồ ăn Tết: để ngoài bếp, ngăn mát, ngăn đá thì nên ăn trong bao lâu. */
const TET_FOOD:readonly (readonly (readonly [big:string,say:string,care:boolean])[])[]=[
 [['3 ngày','Treo chỗ khô, thoáng, khi trời còn mát. Trời nóng hoặc nồm thì cất tủ lạnh từ ngày đầu.',false],['10 ngày','Để nguyên lá, cắt tới đâu ăn tới đó. Ăn thì hấp hoặc rán lại cho nóng tới giữa bánh.',false],['20 ngày','Rã trong ngăn mát một đêm, rồi luộc hoặc hấp lại cho bánh dẻo.',false]],
 [['2 ngày','Chỉ khi trời dưới 25°C. Nóng hơn thì mang về là cho vào ngăn mát.',true],['4 đến 6 ngày','Thái khoanh vừa một bữa, bọc kín từng khoanh.',false],['10 ngày','Ăn được, nhưng bở và kém thơm hơn.',false]],
 [['2 giờ','Dọn mâm xong là cất. Trời trên 32°C thì chỉ còn 1 giờ.',true],['3 đến 4 ngày','Chia hộp nhỏ, mỗi bữa hâm đúng một hộp.',false],['2 tháng','Ghi ngày lên nắp hộp trước khi cất.',false]],
 [['2 giờ','Ra khỏi tủ là chảy, và đã chảy thì mau hỏng.',true],['3 đến 4 ngày','Đổ hộp nhỏ vừa một bữa, đậy kín.',false],['Không hợp','Đông đá rồi rã ra sẽ chảy nước, mất độ sánh.',true]],
];

export const CALCS={
 cook:{
  fields:[{key:'out',label:'Một bữa ăn ngoài',kind:'money',stops:[20_000,25_000,30_000,35_000,40_000,45_000,50_000,60_000,70_000,80_000,100_000,120_000,150_000,200_000],start:45_000},{key:'home',label:'Một bữa tự nấu',kind:'money',stops:[10_000,15_000,20_000,25_000,30_000,35_000,40_000,50_000,60_000,80_000],start:25_000},{key:'meals',label:'Đổi sang tự nấu mỗi tuần',kind:'count',min:1,max:21,step:1,start:5,unit:'bữa'}],
  run:({out,home,meals})=>{const a=out*meals*WEEKS,b=home*meals*WEEKS,left=near(a-b,1000),top=Math.max(a,b,1),rows=[{name:'Ăn ngoài',value:dong(near(a,1000)),part:a/top},{name:'Tự nấu',value:dong(near(b,1000)),part:b/top,own:true}];
   return left>0?{lead:'Mỗi tháng dư khoảng',big:dong(left),say:`Tròn một năm là ${shortDong((a-b)*12)}.`,rows}:left<0?{lead:'Bữa tự nấu đang tốn hơn',big:dong(-left),say:'Chọn món ít nguyên liệu hơn, hoặc nấu một lần ăn hai bữa.',rows,care:true}:{lead:'Hai cách đang bằng tiền',big:'0đ',say:'Tự nấu vẫn được phần thừa cho bữa sau.',rows};},
 },
 leftover:{
  fields:[{key:'time',label:'Đã để ngoài bao lâu?',kind:'pick',options:[[0,'Dưới 1 giờ'],[1,'1 đến 2 giờ'],[2,'Hơn 2 giờ'],[3,'Qua đêm']],start:1},{key:'hot',label:'Chỗ để thế nào?',kind:'pick',options:[[0,'Trong nhà, mát'],[1,'Nóng trên 32°C']],start:0}],
  run:({time,hot})=>time===0||time===1&&!hot?{lead:'Phần đồ ăn này',big:'Cất được',say:'Chia ra hộp nông, đậy kín, cho vào ngăn mát ngay bây giờ. Ăn trong 3 đến 4 ngày.'}
   :{lead:'Phần đồ ăn này',big:'Nên bỏ',say:time===3?'Để ngoài qua đêm thì bỏ, dù không có mùi lạ. Có loại độc tố đun sôi lại vẫn còn.':hot?'Trời trên 32°C thì hạn chỉ còn 1 giờ, vi khuẩn sinh sôi rất nhanh.':'Quá 2 giờ ở nhiệt độ phòng là vượt mốc an toàn.',care:true},
 },
 power:{
  fields:[{key:'kwh',label:'Số điện trong tháng',kind:'number',stops:[30,50,70,90,100,120,150,180,200,250,300,350,400,500,700],start:150,unit:'kWh'},{key:'price',label:'Chủ nhà thu mỗi kWh',kind:'money',stops:[2000,2300,2500,2800,3000,3500,4000,4500,5000,6000],start:4000},{key:'people',label:'Số người ở',kind:'count',min:1,max:8,step:1,start:2,unit:'người'},{key:'declared',label:'Chủ nhà đã khai số người với điện lực?',kind:'pick',options:[[1,'Đã khai'],[0,'Chưa, không rõ']],start:1}],
  run:({kwh,price,people,declared},today)=>{const fair=renterPower(kwh,people,!!declared)*(1+vatFor(today.slice(0,7))),paid=kwh*price,over=paid-fair,top=Math.max(paid,fair,1),rows=[{name:'Đang thu',value:dong(paid),part:paid/top},{name:'Đúng giá',value:dong(fair),part:fair/top,own:true}];
   return over>fair*.01?{lead:'Đang thu cao hơn',big:dong(over),say:`Đúng giá thì ${dot(kwh)} kWh chỉ khoảng ${dong(near(fair,1000))}.`,rows,care:true}:{lead:'Đúng giá khoảng',big:dong(near(fair,100)),say:'Mức đang thu không vượt giá quy định.',rows};},
  note:today=>`Biểu giá 5 bậc từ 1/11/2026, đã cộng thuế GTGT ${Math.round(vatFor(today.slice(0,7))*100)}%.`,
 },
 hours:{
  fields:[{key:'price',label:'Giá món đồ',kind:'money',stops:[50_000,100_000,200_000,300_000,500_000,700_000,1_000_000,1_500_000,2_000_000,3_000_000,5_000_000,7_000_000,10_000_000,15_000_000,20_000_000,30_000_000],start:1_000_000},{key:'income',label:'Tiền về tay mỗi tháng',kind:'money',stops:[2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,9_000_000,10_000_000,12_000_000,15_000_000,18_000_000,20_000_000,25_000_000,30_000_000,40_000_000,50_000_000],start:9_000_000},{key:'week',label:'Làm mỗi tuần',kind:'count',min:4,max:72,step:4,start:44,unit:'giờ'}],
  run:({price,income,week})=>{const hourly=income/(week*WEEKS);if(!hourly)return {lead:'Chưa tính được',big:'…',say:'Nhập số tiền về tay mỗi tháng trước đã.'};
   const minutes=price/hourly*60,hours=minutes/60,days=hours/8,big=minutes<60?`${Math.max(1,Math.round(minutes))} phút`:hours<10?`${Math.floor(near(minutes,5)/60)} giờ${near(minutes,5)%60?` ${near(minutes,5)%60} phút`:''}`:`${dot(hours)} giờ`;
   return {lead:'Để mua, bạn phải làm',big,say:`${days<.4?'Chưa tới nửa ngày làm.':days<.7?'Khoảng nửa ngày làm.':days<1.05?'Gần trọn một ngày làm 8 tiếng.':`Khoảng ${one(days)} ngày làm 8 tiếng.`} Mỗi giờ của bạn được ${dong(near(hourly,100))}.`,care:days>=5};},
 },
 runway:{
  fields:[{key:'save',label:'Tiền đang có sẵn',kind:'money',stops:[0,1_000_000,2_000_000,3_000_000,5_000_000,7_000_000,10_000_000,15_000_000,20_000_000,30_000_000,50_000_000,70_000_000,100_000_000,150_000_000,200_000_000],start:20_000_000},{key:'need',label:'Một tháng sống hết',kind:'money',stops:[2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,10_000_000,12_000_000,15_000_000,20_000_000,30_000_000],start:7_000_000},{key:'cut',label:'Khi cần, cắt bớt được',kind:'pick',options:[[0,'Không'],[10,'10%'],[20,'20%'],[30,'30%']],start:0}],
  run:({save,need,cut})=>{const month=need*(1-cut/100);if(!month)return {lead:'Chưa tính được',big:'…',say:'Nhập số tiền một tháng sống hết trước đã.'};
   const count=save/month,whole=Math.floor(count),days=Math.floor((count-whole)*30),goal=count<1?1:count<3?3:count<6?6:0;
   return {lead:'Không có lương, bạn trụ được',big:count>=36?'Hơn 3 năm':whole?`${whole} tháng${days&&whole<12?` ${days} ngày`:''}`:`${days} ngày`,say:goal?`Thêm ${shortDong(near(month*goal-save,10_000)||10_000)} nữa là đủ ${goal} tháng.`:'Đã qua mốc 6 tháng. Phần dư có thể mang đi làm việc khác.',scale:{at:count,marks:[[1,'1 tháng'],[3,'3 tháng'],[6,'6 tháng']]},care:count<1};},
 },
 card:{
  fields:[{key:'debt',label:'Đang nợ thẻ',kind:'money',stops:[1_000_000,2_000_000,3_000_000,5_000_000,7_000_000,10_000_000,15_000_000,20_000_000,30_000_000,50_000_000],start:10_000_000},{key:'rate',label:'Lãi mỗi năm',kind:'number',stops:[12,15,18,20,22,24,26,28,30,32,34,36,38,40,45],start:30,unit:'%'},{key:'pay',label:'Hoặc trả đều mỗi tháng',kind:'money',stops:[200_000,300_000,500_000,700_000,1_000_000,1_500_000,2_000_000,3_000_000,5_000_000,10_000_000],start:1_000_000}],
  run:({debt,rate,pay})=>{const least=payOff(debt,rate,minimumPay),even=payOff(debt,rate,()=>pay);if(!debt)return {lead:'Không còn nợ',big:'0đ',say:'Giữ thẻ về 0 mỗi kỳ là đẹp nhất.'};
   const rows=[{name:'Lãi khi trả tối thiểu',value:least?dong(near(least.interest,1000)):'không dứt',part:1},{name:'Lãi khi trả đều',value:even?dong(near(even.interest,1000)):'không dứt',part:least&&even?Math.min(1,even.interest/Math.max(1,least.interest)):1,own:true}];
   return {lead:'Chỉ trả tối thiểu thì hết nợ sau',big:least?months(least.months):'Không bao giờ',say:even?`Trả đều ${shortDong(pay)} mỗi tháng thì ${months(even.months)} là xong.`:`Trả ${shortDong(pay)} mỗi tháng còn chưa đủ tiền lãi. Kéo mức trả lên thêm.`,rows,care:true};},
  note:()=>'Ví dụ với mức tối thiểu 5% dư nợ, không dưới 100.000đ. Số thật nằm trên sao kê của bạn.',
 },
 salary:{
  fields:[{key:'gross',label:'Lương gross',kind:'money',stops:[5_000_000,6_000_000,7_000_000,8_000_000,9_000_000,10_000_000,12_000_000,15_000_000,18_000_000,20_000_000,25_000_000,30_000_000,35_000_000,40_000_000,45_000_000,50_000_000,60_000_000,80_000_000,100_000_000],start:20_000_000},{key:'kids',label:'Người phụ thuộc đã đăng ký',kind:'count',min:0,max:6,step:1,start:0,unit:'người'}],
  run:({gross,kids})=>{const insurance=Math.round((Math.min(gross,INSURANCE_CAP)*9.5+gross)/100),tax=incomeTax({gross,dependents:kids,insurance}),top=Math.max(gross,1);
   return {lead:'Về tay mỗi tháng khoảng',big:dong(near(tax.net,1000)),say:tax.tax?`Phần phải tính thuế chỉ là ${shortDong(tax.taxable)}, sau khi trừ bảo hiểm và giảm trừ.`:'Chưa tới mức phải đóng thuế thu nhập cá nhân.',rows:[{name:'Về tay',value:dong(tax.net),part:tax.net/top,own:true},{name:'Bảo hiểm',value:dong(insurance),part:insurance/top},{name:'Thuế thu nhập',value:dong(tax.tax),part:tax.tax/top}]};},
  note:()=>'Tính khi bảo hiểm đóng trên cả lương gross: 10,5%, phần xã hội và y tế chỉ tính tới 50,6 triệu. Thuế và giảm trừ giữ nguyên cho năm 2027.',
 },
 split:{
  fields:[{key:'rent',label:'Tiền nhà mỗi tháng',kind:'money',stops:[2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,9_000_000,10_000_000,12_000_000,15_000_000,20_000_000],start:6_000_000},{key:'rooms',label:'Mấy phòng ngủ?',kind:'pick',options:[[2,'2 phòng'],[3,'3 phòng']],start:2},{key:'a',label:'Phòng thứ nhất',kind:'count',min:4,max:60,step:1,start:16,unit:'m²'},{key:'b',label:'Phòng thứ hai',kind:'count',min:4,max:60,step:1,start:10,unit:'m²'},{key:'c',label:'Phòng thứ ba',kind:'count',min:4,max:60,step:1,start:9,unit:'m²',when:values=>values.rooms===3}],
  run:({rent,rooms,a,b,c})=>{const areas=rooms===3?[a,b,c]:[a,b],shares=splitRent(rent,areas),top=Math.max(...shares,1),large=shares.indexOf(Math.max(...shares)),names=['Phòng thứ nhất','Phòng thứ hai','Phòng thứ ba'];
   return {lead:new Set(areas).size===1?'Mỗi phòng trả':'Phòng rộng nhất trả',big:dong(shares[large]),say:'Một nửa tiền nhà chia đều cho chỗ dùng chung, một nửa chia theo diện tích phòng.',rows:shares.map((share,index)=>({name:names[index],value:dong(share),part:share/top,own:index===large}))};},
 },
 bedtime:{
  fields:[{key:'wake',label:'Mai cần dậy lúc',kind:'time',stops:Array.from({length:37},(_,step)=>240+step*15),start:390},{key:'sleep',label:'Muốn ngủ mấy tiếng?',kind:'pick',options:[[420,'7'],[450,'7,5'],[480,'8'],[540,'9']],start:450}],
  run:({wake,sleep})=>{const bed=wake-sleep-15;return {lead:'Lên giường lúc',big:clock(bed),say:'Đã chừa 15 phút để chìm vào giấc ngủ.',rows:[{name:'Cà phê',value:'chỉ buổi sáng'},{name:'Cất điện thoại',value:clock(bed-30)},{name:'Tắt đèn',value:clock(bed),own:true},{name:'Dậy',value:clock(wake)}]};},
 },
 screen:{
  fields:[{key:'half',label:'Mỗi ngày cầm điện thoại',kind:'count',min:1,max:32,step:1,start:10,unit:'giờ'},{key:'cut',label:'Thử bớt mỗi ngày',kind:'pick',options:[[15,'15 phút'],[30,'30 phút'],[60,'1 giờ']],start:30}],
  run:({half,cut})=>{const hours=half/2,days=hours*365/24;return {lead:'Mỗi năm điện thoại lấy của bạn',big:`${dot(days)} ngày`,say:`Tính trọn ngày lẫn đêm. Chỉ tính lúc thức 16 tiếng thì bằng ${dot(hours*365/16)} ngày.`,rows:[{name:cut===60?'Bớt 1 giờ mỗi ngày':`Bớt ${cut} phút mỗi ngày`,value:`lấy lại ${one(cut/60*365/24)} ngày`,own:true}],care:hours>=7};},
 },
 moveout:{
  fields:[{key:'rent',label:'Tiền thuê một tháng',kind:'money',stops:[1_000_000,1_500_000,2_000_000,2_500_000,3_000_000,3_500_000,4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,10_000_000],start:3_500_000},{key:'deposit',label:'Đặt cọc',kind:'pick',options:[[1,'1 tháng'],[2,'2 tháng'],[3,'3 tháng']],start:1},{key:'stuff',label:'Sắm đồ lúc đầu',kind:'money',stops:[0,1_000_000,2_000_000,3_000_000,4_000_000,5_000_000,7_000_000,10_000_000,15_000_000],start:3_000_000},{key:'move',label:'Thuê xe chuyển đồ',kind:'money',stops:[0,200_000,300_000,500_000,700_000,1_000_000,1_500_000,2_000_000],start:500_000},{key:'live',label:'Ăn uống, đi lại một tháng',kind:'money',stops:[1_500_000,2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,8_000_000,10_000_000],start:4_000_000},{key:'buffer',label:'Để dành phòng hờ',kind:'pick',options:[[1,'1 tháng'],[2,'2 tháng'],[3,'3 tháng']],start:1}],
  run:({rent,deposit,stuff,move,live,buffer})=>{const parts=[['Tháng đầu',rent],['Tiền cọc',rent*deposit],['Sắm đồ',stuff],['Chuyển đồ',move],[`Phòng hờ ${buffer} tháng`,(rent+live)*buffer]] as const,total=parts.reduce((sum,[,value])=>sum+value,0),top=Math.max(...parts.map(([,value])=>value),1);
   return {lead:'Nên có sẵn khoảng',big:dong(total),say:`Riêng ngày ký hợp đồng đã cần ${shortDong(rent*(1+deposit))}.`,rows:parts.map(([name,value])=>({name,value:dong(value),part:value/top,own:value===top}))};},
 },
 // ---------------------------------------------------------------- Tết
 lixi:{
  fields:[{key:'kids',label:'Mấy bé trong nhà',kind:'number',stops:[0,1,2,3,4,5,6,7,8,9,10,12,15,18,20,25,30,40],start:8,unit:'bé'},{key:'each',label:'Mỗi bé',kind:'money',stops:[10_000,20_000,50_000,100_000,200_000,500_000],start:50_000},{key:'elders',label:'Ông bà, ba mẹ',kind:'money',stops:[0,200_000,500_000,1_000_000,1_500_000,2_000_000,3_000_000,5_000_000,10_000_000],start:1_500_000},{key:'income',label:'Tiền về tay mỗi tháng',kind:'money',stops:[2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,9_000_000,10_000_000,12_000_000,15_000_000,18_000_000,20_000_000,25_000_000,30_000_000,40_000_000,50_000_000],start:9_000_000}],
  run:({kids,each,elders,income})=>{const young=kids*each,total=young+elders,part=income?Math.round(total/income*100):0,top=Math.max(young,elders,1);
   return {lead:'Năm nay bạn lì xì',big:dong(total),say:!income?'Nhập số tiền về tay để so với lương.':`Bằng ${part}% một tháng lương. ${part>30?'Hơi nặng, giảm mức mỗi bé trước, lời chúc vẫn đủ.':part>15?'Vừa sức, nhớ chừa phần vé xe và sắm Tết.':'Nhẹ nhàng, cứ vậy mà gói.'}`,rows:[{name:`${dot(kids)} bé`,value:dong(young),part:young/top},{name:'Ông bà, ba mẹ',value:dong(elders),part:elders/top}],care:part>30};},
 },
 tetbonus:{
  fields:[{key:'have',label:'Lương và thưởng đang có',kind:'money',stops:[2_000_000,3_000_000,5_000_000,7_000_000,9_000_000,10_000_000,12_000_000,15_000_000,18_000_000,20_000_000,25_000_000,30_000_000,40_000_000,50_000_000,70_000_000,100_000_000],start:18_000_000},{key:'go',label:'Vé xe, quà, lì xì, sắm Tết',kind:'money',stops:[0,1_000_000,2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,10_000_000,12_000_000,15_000_000,20_000_000,30_000_000],start:7_000_000},{key:'bills',label:'Tiền nhà, hoá đơn tháng tới',kind:'money',stops:[0,1_000_000,2_000_000,3_000_000,4_000_000,5_000_000,6_000_000,8_000_000,10_000_000,15_000_000],start:4_000_000},{key:'days',label:'Mấy ngày nữa có lương lại',kind:'number',stops:[7,10,14,20,25,30,35,40,45,50,60,70],start:40,unit:'ngày'},{key:'keep',label:'Để dành ngay phần này',kind:'pick',options:[[0,'Không'],[10,'10%'],[20,'20%'],[30,'30%']],start:10}],
  run:({have,go,bills,days,keep})=>{const save=have*keep/100,left=have-go-bills-save,daily=near(left/Math.max(1,days),1000),top=Math.max(go,bills,save,Math.abs(left),1),rows=[{name:'Vé xe, quà, sắm Tết',value:dong(go),part:go/top},{name:'Nhà và hoá đơn',value:dong(bills),part:bills/top},{name:'Để dành',value:dong(save),part:save/top},{name:left<0?'Còn thiếu':'Ăn tiêu hằng ngày',value:dong(Math.abs(left)),part:Math.abs(left)/top,own:true}];
   return left<=0?{lead:'Đang thiếu',big:dong(-left),say:'Bớt phần sắm sửa, hoặc phần để dành, trước. Tiền nhà thì giữ nguyên.',rows,care:true}:{lead:'Mỗi ngày được tiêu',big:dong(daily),say:daily<100_000?'Hơi sát. Bớt một món sắm Tết là dễ thở ngay.':`Đủ đi hết ${dot(days)} ngày, tính cả mấy ngày mùng.`,rows,care:daily<100_000};},
 },
 tetfood:{
  fields:[{key:'dish',label:'Món gì?',kind:'pick',options:[[0,'Bánh chưng, bánh tét'],[1,'Giò, chả'],[2,'Thịt kho, canh'],[3,'Thịt đông']],start:0},{key:'place',label:'Để ở đâu?',kind:'pick',options:[[0,'Ngoài bếp'],[1,'Ngăn mát'],[2,'Ngăn đá']],start:0}],
  run:({dish,place})=>{const [big,say,care]=TET_FOOD[dish][place];return {lead:big==='Không hợp'?'Món này với ngăn đá':'Nên ăn trong',big,say,care};},
  note:()=>'Mỗi nơi ghi một khác, app chọn con số dè dặt. Có mùi lạ, nhớt hay lên mốc thì bỏ, chưa hết ngày cũng bỏ.',
 },
 // ---------------------------------------------------------------- Đi làm
 shift:{
  fields:[{key:'rate',label:'Lương một giờ',kind:'money',stops:[15_000,18_000,20_000,22_000,23_000,24_000,25_000,26_000,27_000,28_000,30_000,32_000,35_000,40_000,50_000,60_000,80_000,100_000],start:25_000},{key:'hours',label:'Ca này mấy giờ',kind:'count',min:1,max:12,step:1,start:5,unit:'giờ'},{key:'late',label:'Trong đó sau 22 giờ',kind:'count',min:0,max:8,step:1,start:0,unit:'giờ'},{key:'day',label:'Làm vào',kind:'pick',options:[[0,'Ngày thường'],[1,'Lễ, Tết']],start:0},{key:'zone',label:'Nơi làm thuộc vùng nào?',kind:'pick',options:WAGE_ZONES.map((zone,index)=>[index,'Vùng '+zone] as const),start:0}],
  run:({rate,hours,late,day,zone},today)=>{const least=wageNow(today).hourly[zone],night=Math.min(late,hours),times=hours*(day?3:1)+night*(day?.9:.3),pay=near(rate*times,100),floor=near(least*times,100),top=Math.max(pay,floor,1),place='Vùng '+WAGE_ZONES[zone],
    rows=[{name:'Theo lương của bạn',value:dong(pay),part:pay/top,own:pay>=floor},{name:'Thấp nhất theo luật',value:dong(floor),part:floor/top,own:pay<floor}];
   return pay<floor?{lead:'Ca này trả thiếu ít nhất',big:dong(floor-pay),say:`Một giờ ở ${place} không được dưới ${dong(least)}.`,rows,care:true}:{lead:'Ca này bạn được',big:dong(pay),say:night||day?`Đã nhân ${day?'ba cho ngày lễ':'phần làm đêm'}${night&&day?', cộng phần làm đêm':''}.`:rate===least?`Vừa đúng mức thấp nhất của ${place}.`:`Cao hơn mức thấp nhất của ${place} ${dong(rate-least)} mỗi giờ.`,rows};},
  note:(today,{zone})=>{const at=wageNow(today),next=MIN_HOURLY[MIN_HOURLY.indexOf(at)+1];return `Mức thấp nhất ở Vùng ${WAGE_ZONES[zone]}${next?'':` từ ${viDay(at.from)}`}: ${dong(at.hourly[zone])} một giờ${next?`. Từ ${viDay(next.from)} là ${dong(next.hourly[zone])}`:''}. Dành cho người làm theo hợp đồng lao động.`;},
 },
 trial:{
  fields:[{key:'pay',label:'Lương chính thức mỗi tháng',kind:'money',stops:[4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,9_000_000,10_000_000,12_000_000,15_000_000,18_000_000,20_000_000,25_000_000,30_000_000,40_000_000,50_000_000],start:10_000_000},{key:'job',label:'Việc này cần',kind:'pick',options:[[60,'Cao đẳng, đại học'],[30,'Trung cấp, tay nghề'],[6,'Không cần bằng'],[180,'Quản lý doanh nghiệp']],start:60}],
  run:({pay,job})=>{const least=near(pay*.85,1000);return {lead:'Lương thử việc ít nhất',big:dong(least),say:job===6?'Thử tối đa 6 ngày làm việc, và chỉ một lần.':`Thử tối đa ${job} ngày, và chỉ một lần.`,rows:[{name:'Chính thức',value:dong(pay),part:1},{name:'Thử việc, từ 85%',value:dong(least),part:.85,own:true}]};},
 },
 overtime:{
  fields:[{key:'pay',label:'Lương tháng',kind:'money',stops:[4_000_000,5_000_000,6_000_000,7_000_000,8_000_000,9_000_000,10_000_000,12_000_000,15_000_000,18_000_000,20_000_000,25_000_000,30_000_000,40_000_000],start:10_000_000},{key:'hours',label:'Làm thêm',kind:'count',min:1,max:12,step:1,start:3,unit:'giờ'},{key:'late',label:'Trong đó sau 22 giờ',kind:'count',min:0,max:8,step:1,start:0,unit:'giờ'},{key:'day',label:'Làm vào',kind:'pick',options:[[0,'Ngày thường'],[1,'Ngày nghỉ tuần'],[2,'Lễ, Tết']],start:0}],
  run:({pay,hours,late,day})=>{const hourly=pay/208,night=Math.min(late,hours),early=hours-night,times=[1.5,2,3][day],after=times+.3+.2*(day?times:early?1.5:1),flat=hourly*hours,owed=near(hourly*(early*times+night*after),1000),top=Math.max(owed,1);
   return {lead:'Được trả ít nhất',big:dong(owed),say:`Một giờ thường của bạn là ${dong(near(hourly,100))}${night?`, một giờ sau 22 giờ nhân ${one(after)}`:''}.`,rows:[{name:'Nếu tính như giờ thường',value:dong(near(flat,1000)),part:Math.min(1,flat/top)},{name:'Đúng luật',value:dong(owed),part:1,own:true}]};},
  note:()=>'Chia lương cho 26 ngày, mỗi ngày 8 giờ. Công ty tính 22 ngày thì số được trả còn cao hơn.',
 },
 quit:{
  fields:[{key:'kind',label:'Bạn đang ký loại nào?',kind:'pick',options:[[45,'Không thời hạn'],[30,'Từ 1 tới 3 năm'],[3,'Dưới 1 năm'],[0,'Đang thử việc']],start:30},{key:'wait',label:'Báo nghỉ sau hôm nay',kind:'count',min:0,max:60,step:1,start:0,unit:'ngày'}],
  run:({kind,wait},today)=>{const tell=addDays(today,wait),end=kind===3?afterWork(tell,3):addDays(tell,kind);
   return {lead:'Sớm nhất, bạn nghỉ được từ',big:viDay(end),say:kind===0?'Đang thử việc thì nghỉ được ngay, không cần báo trước.':kind===3?'Đủ 3 ngày làm việc kể từ hôm báo.':`Đủ ${kind} ngày kể từ hôm báo.`,rows:[{name:'Báo nghỉ',value:viDay(tell)},{name:'Nghỉ được từ',value:viDay(end),own:true},{name:'Nhận đủ tiền, giấy tờ',value:'trong 14 ngày làm việc'}]};},
  note:()=>'Vài nghề có luật riêng, như phi công, quản lý doanh nghiệp, phải báo sớm hơn. Hợp đồng ghi dài hơn luật thì hỏi lại trước khi ký.',
 },
 // ---------------------------------------------------------------- Sức khoẻ
 caffeine:{
  fields:[{key:'coffee',label:'Cà phê',kind:'count',min:0,max:8,step:1,start:2,unit:'ly'},{key:'tea',label:'Trà, trà sữa',kind:'count',min:0,max:8,step:1,start:1,unit:'ly'},{key:'energy',label:'Nước tăng lực',kind:'count',min:0,max:6,step:1,start:0,unit:'lon'},{key:'cola',label:'Nước ngọt có cola',kind:'count',min:0,max:6,step:1,start:0,unit:'lon'},{key:'top',label:'Bạn là',kind:'pick',options:[[400,'Người lớn'],[200,'Đang mang thai'],[150,'Dưới 18 tuổi']],start:400}],
  run:({coffee,tea,energy,cola,top})=>{const total=coffee*90+tea*50+energy*80+cola*40,left=top-total;
   return {lead:'Hôm nay khoảng',big:`${dot(total)} mg`,say:left<0?`Vượt mốc ${top} mg. Dừng ở đây, chuyển qua nước lọc.`:left<40?'Vừa chạm mốc. Từ giờ uống nước lọc thôi.':left<90?'Sắp chạm mốc. Thêm một ly trà nữa là hết phần.':total?`Còn cách mốc ${top} mg là ${left} mg.`:`Chưa có gì. Mốc một ngày của bạn là ${top} mg.`,scale:{at:total,marks:[[top/2,`${top/2} mg`],[top,`${top} mg`]]},care:left<0};},
  note:(_,{top})=>top===150?'Mốc dưới 18 tuổi là 3 mg cho mỗi kg, ở đây tính cho 50 kg. Số trong mỗi ly là ước chừng theo EFSA.':'Số trong mỗi ly là ước chừng theo EFSA. Cà phê phin pha robusta thường đậm hơn nhiều.',
 },
} satisfies Record<string,Calc>;
export type CalcId=keyof typeof CALCS;

/** Số giờ điện thoại đi theo từng nửa giờ, nên ô đếm lưu số nửa giờ và hiện ra giờ. */
export const fieldText=(field:CalcField,value:number)=>field.kind==='money'?dong(value):field.kind==='time'?clock(value):field.kind==='pick'?field.options.find(([id])=>id===value)?.[1]||'':field.key==='half'?`${one(value/2)} giờ`:`${dot(value)} ${field.unit||''}`.trim();
export const startValues=(calc:Calc):CalcValues=>Object.fromEntries(calc.fields.map(field=>[field.key,field.start]));
export const runCalc=(id:CalcId,values:CalcValues,today:string):CalcAnswer=>(CALCS[id] as Calc).run(values,today);

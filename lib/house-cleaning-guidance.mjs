// Small, conditional instructions. Product quantities and waiting times always
// come from the user's actual label, never from these examples.
export const CLEANING_SOURCES={
 cdc:{name:'CDC · làm sạch trong gia đình',url:'https://www.cdc.gov/hygiene/about/when-and-how-to-clean-and-disinfect-your-home.html'},
 wood:{name:'Tarkett · chăm sàn gỗ của hãng',url:'https://home.tarkett.com/en_EU/node/how-to-maintain-and-clean-wood-flooring-7813'},
 apple:{name:'Apple · vệ sinh iPhone',url:'https://support.apple.com/en-vn/108765'},
 samsung:{name:'Samsung · vệ sinh Galaxy',url:'https://www.samsung.com/in/support/mobile-devices/how-do-i-clean-my-galaxy-phone/'}
};
export const CLEANING_ISSUES=[
 {id:'crumbs',title:'Vụn khô, bụi nhẹ',steps:[['contain','Gom phần rời vào khay hoặc hốt rác phù hợp, tránh làm bụi bay sang đồ ăn và thiết bị.'],['cloth','Kiểm tra mặt khăn không có hạt cứng trước khi lau vùng trống.'],['remove','Để rác và dụng cụ đã dùng đúng chỗ; không trả phần bẩn lên bề mặt.']]},
 {id:'residue',title:'Vệt còn bám sau lau',steps:[['identify','Xem lại vệt bẩn, vật liệu và hướng dẫn của sản phẩm đang dùng.'],['face','Kiểm tra mặt khăn; đổi mặt sạch hoặc thay khăn phù hợp.'],['label','Nếu có dư sản phẩm, chỉ lau hoặc rửa lại theo nhãn; không tự đổ thêm chất tẩy.']]},
 {id:'crevice',title:'Khe hẹp trong tầm với',steps:[['accessible','Chỉ chọn khe dễ tiếp cận, không có điện, lưỡi máy hoặc chi tiết phải tháo.'],['tool','Chọn bàn chải mềm hoặc dụng cụ mà hướng dẫn vật liệu cho phép; không dùng vật sắc để cạy.'],['collect','Thu gom phần kéo ra vào dụng cụ phù hợp, rồi kiểm tra vùng xung quanh.']]},
 {id:'soft',title:'Lông, xơ trên đồ mềm',steps:[['label','Đọc nhãn món đồ; kiểm tra dụng cụ gom lông có phù hợp lớp vải không.'],['roller','Dùng lăn dính hoặc dụng cụ được cho phép trên vùng nhỏ, không kéo mạnh làm hỏng sợi.'],['care','Gom lông không thay cho giặt hay khử khuẩn; mở Giặt đồ nếu món cần chăm tiếp.']]},
 {id:'stubborn',title:'Vết cứng đầu',steps:[['identify','Xác định vật liệu và loại vết trước khi chọn sản phẩm. Chưa rõ thì giữ lượt để tìm hướng dẫn.'],['test','Thử vùng kín chỉ khi hướng dẫn cho phép; không tự tăng lực chà.'],['after','Thời gian, cách lau hoặc rửa lại theo đúng nhãn. Không có thời gian trên nhãn thì không tự đặt thời gian chờ.']]},
 {id:'hazard',title:'Chất bẩn chưa rõ / cần hỗ trợ',steps:[['stop','Dừng bài lau dọn thông thường khi có chất thải sinh học, thực phẩm sống, vật sắc, mốc lan rộng hoặc hóa chất không rõ.'],['separate','Tránh tiếp xúc và giữ người, vật nuôi khỏi vùng đó nếu có thể làm an toàn. Không thử phối chất tẩy.'],['help','Tìm hướng dẫn riêng phù hợp hoặc người hỗ trợ. Có khói, điện bất thường, mùi gas hay nguy hiểm tức thời: rời vùng nguy hiểm và mở Trung tâm Sự Cố.']]}
];
export const CLEANING_FLOOR_TOOLS=[
 {id:'unknown',title:'Chưa chọn',steps:['Giữ phần có thể gom an toàn. Kiểm tra dụng cụ và loại sàn trước bước lau.']},
 {id:'bucket',title:'Cây lau và xô đang có',steps:['Kiểm tra đầu lau phù hợp loại sàn và không bám hạt cứng.','Thay nước và chăm đầu lau theo tình trạng, hướng dẫn dụng cụ và sản phẩm; không tiếp tục bằng mặt lau bẩn.','Kiểm soát lượng ẩm theo lớp hoàn thiện; xử lý nước dư theo nhãn, chừa lối ra và tự kiểm tra độ trơn.']},
 {id:'spray',title:'Cây lau phun',steps:['Kiểm tra chất lỏng được phép dùng trong dụng cụ và trên sàn.','Theo hướng dẫn về lượng phun; không dùng cảm giác thơm hoặc vệt ướt để kết luận đã sạch.','Đổi tấm lau khi bẩn, giữ đường ra và kiểm tra vùng trước khi bước lên.']},
 {id:'vacuum',title:'Máy hút bụi',steps:['Kiểm tra đầu hút phù hợp lớp sàn và hướng dẫn của đúng máy.','Chỉ hút chất máy được thiết kế xử lý; không tự suy ra máy hút được nước.','Thu gom theo hướng dẫn của máy; bước hút không tự thay cho bước lau khi vùng còn cần xử lý.']},
 {id:'cloth',title:'Khăn / đầu lau phù hợp khác',steps:['Dùng dụng cụ đang có nếu hướng dẫn vật liệu cho phép.','Gom vụn trước; đổi mặt sạch hoặc thay dụng cụ khi bẩn.','Chừa lối ra và tự kiểm tra bề mặt trước khi dùng vùng vừa làm.']}
];
export const CLEANING_POINTS=[
 {id:'door',title:'Tay nắm cửa',steps:['Xem vật liệu và lớp phủ của tay nắm.','Dùng cách chăm phù hợp cho phần tay chạm; tránh để dung dịch chảy vào cơ cấu khóa.','Thực hiện bước sau theo nhãn và tự kiểm tra trước khi dùng.']},
 {id:'fridge',title:'Tay nắm tủ lạnh',steps:['Đọc hướng dẫn phần vỏ và tay nắm của đúng tủ.','Làm phần tay chạm; tránh để chất lỏng vào khe, nút điều khiển hoặc vùng điện.','Lau lại nếu nhãn yêu cầu, để dụng cụ đã dùng riêng.']},
 {id:'tap',title:'Vòi nước',steps:['Kiểm tra lớp mạ và hướng dẫn của vòi.','Chọn dụng cụ được phép; không tự dùng axit hoặc vật cứng để cạy cặn.','Làm bước sau theo nhãn và kiểm tra phần vừa dùng.']},
 {id:'rail',title:'Tay vịn',steps:['Chỉ làm phần trong tầm với an toàn, không nhoài hoặc trèo cao.','Kiểm tra vật liệu, gom bẩn và lau theo cách phù hợp.','Tự kiểm tra vùng tay chạm trước khi dùng lại.']},
 {id:'remote',title:'Remote',steps:['Tra hướng dẫn của đúng thiết bị; xử lý nguồn hoặc pin theo hướng dẫn đó.','Dùng khăn phù hợp, tránh ẩm vào khe và không xịt trực tiếp.','Không chọc vào khe, tháo máy hoặc lắp lại nguồn khi chưa đáp ứng hướng dẫn.']},
 {id:'phone',title:'Điện thoại',steps:['Xác định hãng và model rồi đọc đúng hướng dẫn; ngắt cáp, tắt máy theo hãng.','Chọn khăn mềm phù hợp; tránh ẩm vào khe, không xịt trực tiếp và không dùng công thức gia dụng chung.','Kiểm tra lại bề mặt và phụ kiện theo hãng trước khi dùng.']},
 {id:'switch',title:'Công tắc',steps:['Tra hướng dẫn đúng công tắc; có ẩm, nứt, nóng hoặc điện bất thường thì dừng và nhờ hỗ trợ.','Chỉ vệ sinh mặt ngoài khi hướng dẫn cho phép; không xịt hoặc để chất lỏng lọt vào trong.','Không tháo nắp, chọc vào khe hay tự sửa điện để làm sạch.']}
];
export const CLEANING_TOOL_IDS=['clean-cloth','clean-used-place','clean-sweep','clean-mop','clean-spray','clean-brush','clean-lint','clean-gloves','trash-kit'];
const obj=x=>!!x&&typeof x==='object'&&!Array.isArray(x),txt=(x,n)=>typeof x==='string'&&x.length<=n,id=x=>typeof x==='string'&&/^[a-zA-Z0-9:_-]{1,120}$/.test(x);
export function safeCleaningUrl(value){if(value==='')return true;try{const u=new URL(value);return value.length<=500&&u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}}
export const defaultCleaningGuide=()=>({issue:'crumbs',tool:'unknown',sourceName:'',sourceUrl:'',reviewed:false,checks:[]});
export function validCleaningGuide(g){const issue=CLEANING_ISSUES.find(i=>i.id===g?.issue);return obj(g)&&!!issue&&CLEANING_FLOOR_TOOLS.some(t=>t.id===g.tool)&&txt(g.sourceName,100)&&txt(g.sourceUrl,500)&&safeCleaningUrl(g.sourceUrl)&&typeof g.reviewed==='boolean'&&Array.isArray(g.checks)&&g.checks.length<=3&&new Set(g.checks).size===g.checks.length&&g.checks.every(x=>issue.steps.some(([key])=>key===x));}
export const defaultPointCare=()=>({maker:'unknown',model:'',sourceName:'',sourceUrl:'',reviewed:false,checks:[]});
export function validPointCare(c){return obj(c)&&['unknown','apple','samsung','other'].includes(c.maker)&&txt(c.model,80)&&txt(c.sourceName,100)&&txt(c.sourceUrl,500)&&safeCleaningUrl(c.sourceUrl)&&typeof c.reviewed==='boolean'&&Array.isArray(c.checks)&&c.checks.length<=3&&new Set(c.checks).size===c.checks.length&&c.checks.every(x=>Number.isInteger(x)&&x>=0&&x<3);}
export function validCleaningInputDraft(d){
 if(!obj(d)||d.version!==1||!(d.runId===''||id(d.runId))||!Number.isSafeInteger(d.runRevision)||d.runRevision<0||!Number.isSafeInteger(d.updatedAt)||d.updatedAt<0||!txt(d.day,10)||!txt(d.clock,5)||!['none','labels','cloths','shopping','timer','guide','point','note'].includes(d.modal)||!txt(d.payload,6000))return false;
 if(d.context!==null&&(!obj(d.context)||!txt(d.context.region,80)||!['unknown','tile','wood','other'].includes(d.context.material)||!['unknown','dry','label'].includes(d.context.method)||typeof d.context.careConfirmed!=='boolean'))return false;
 if(d.modal==='none')return d.payload==='';
 let p;try{p=JSON.parse(d.payload);}catch{return false;}if(!obj(p))return false;
 if(d.modal==='timer')return txt(p.minutes,3)&&['label','dry'].includes(p.purpose);
 if(d.modal==='cloths')return obj(p.cloths)&&txt(p.cloths.clean,3)&&txt(p.cloths.used,3);
 if(d.modal==='shopping')return CLEANING_TOOL_IDS.includes(p.tool)&&txt(p.quantity,3)&&['','now','soon','later'].includes(p.need);
 if(d.modal==='guide')return validCleaningGuide(p);
 if(d.modal==='point')return CLEANING_POINTS.some(x=>x.id===p.pointId)&&validPointCare(p.care);
 if(d.modal==='note')return txt(p.note,600);
 if(d.modal==='labels'){const v=p.values;return (p.profileId===''||id(p.profileId))&&obj(v)&&['','ready','concentrate'].includes(v.kind)&&txt(v.name,100)&&txt(v.bottle,60)&&txt(v.purpose,100)&&txt(v.notes,500)&&['ml','cap'].includes(v.unit)&&txt(v.product,20)&&txt(v.capMl,20)&&['','water','final'].includes(v.basis)&&txt(v.base,20)&&['ml','l'].includes(v.baseUnit)&&txt(v.target,20)&&['ml','l'].includes(v.targetUnit)&&typeof v.confirmed==='boolean';}
 return false;
}

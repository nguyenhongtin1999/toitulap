import {CHECKLIST_TEMPLATES} from '../content/checklist-catalog.mjs';
import {checklistItemState} from './checklists.mjs';

const purposes=Object.freeze({
 'life-pulse':'Nhìn lại điều đang vừa sức và một thay đổi nhỏ cho tuần tới.',
 'workspace-ready':'Tìm điều còn thiếu để bắt đầu một phiên tập trung.',
 'home-ready':'Chọn một việc giúp góc sống sẵn sàng hơn.',
 'spending-pulse':'Nhìn lại điều cần đối chiếu trong kế hoạch chi tiêu, không quyết định vay hay đầu tư.',
 'weekly-review':'Cân nhắc ưu tiên và điều có thể giảm trong tuần tới.',
 'weekly-rest':'Tìm một cách nghỉ phù hợp với những điều người dùng đã ghi.',
 'interview':'Nhìn lại phần chuẩn bị và điều cần luyện trước buổi phỏng vấn.',
 'buy-smart':'Cân nhắc nhu cầu và thông tin còn thiếu trước khi quyết định mua.',
});
const object=value=>!!value&&typeof value==='object'&&!Array.isArray(value);
const text=(value,max)=>typeof value==='string'&&value.length<=max;
const id=value=>typeof value==='string'&&/^[a-z0-9-]{1,90}$/.test(value);
const keys=(value,allowed)=>Object.keys(value).every(key=>allowed.includes(key));
export function checklistAnalysisSpec(templateId){
 const template=CHECKLIST_TEMPLATES.find(t=>t.id===templateId);
 return template&&purposes[templateId]?{template,purpose:purposes[templateId]}:null;
}
// Only the selected review is sent. Labels and purpose come from the server's catalog.
export function checklistAnalysisSnapshot(templateId,run){
 if(!run||run.templateId!==templateId||run.archived)return null;
 const survey=checklistAnalysisSpec(templateId)?.template.kind==='survey';
 const snapshot={templateId,runId:run.id,updatedAt:run.updatedAt,items:run.items.map(item=>({id:item.id,state:survey?(item.done?item.answer==='yes'?'checked':item.answer==='no'?'needs_action':item.answer==='skip'?'not_applicable':'unchecked':'unchecked'):checklistItemState(item),answer:survey?item.answer||'':'',note:item.note||'',result:item.outcome?.summary||''}))};
 try{return validateChecklistAnalysisSnapshot(snapshot);}catch{return null;}
}
export function validateChecklistAnalysisSnapshot(value){
 const spec=object(value)&&checklistAnalysisSpec(value.templateId),bad=()=>{throw new Error('Hãy trả lời hoặc kiểm tra đủ các mục của lượt này trước khi phân tích.');};
 if(!spec||!keys(value,['templateId','runId','updatedAt','items'])||!id(value.runId)||!Number.isSafeInteger(value.updatedAt)||value.updatedAt<=0||!Array.isArray(value.items)||value.items.length!==spec.template.items.length)return bad();
 const survey=spec.template.kind==='survey',seen=new Set();
 for(const item of value.items){
  if(!object(item)||!keys(item,['id','state','answer','note','result'])||!spec.template.items.some(row=>row.id===item.id)||seen.has(item.id)||!['checked','needs_action','waiting','not_applicable'].includes(item.state)||!text(item.note,500)||!text(item.result,500)||!text(item.answer,4))return bad();
  if(survey?({yes:'checked',no:'needs_action',skip:'not_applicable'}[item.answer]!==item.state||item.result!==''):item.answer!=='')return bad();
  seen.add(item.id);
 }
 if(value.items.every(item=>item.state==='not_applicable'))throw new Error('Lượt này chỉ có mục không áp dụng, chưa có kết quả để phân tích.');
 return {templateId:spec.template.id,runId:value.runId,updatedAt:value.updatedAt,items:spec.template.items.map(row=>{const item=value.items.find(item=>item.id===row.id);return {id:row.id,state:item.state,answer:item.answer,note:item.note,result:item.result};})};
}
// Server-owned grants, never a profile, avatar frame or client-supplied plan.
export function checklistAiPlan(grants,accountId,at=Date.now()){
 try{const all=JSON.parse(grants||'{}'),grant=object(all)&&Object.hasOwn(all,accountId)?all[accountId]:null;
  return object(grant)&&grant.status==='active'&&['plus','pro'].includes(grant.plan)&&Number.isSafeInteger(grant.expiresAt)&&grant.expiresAt>at?grant.plan:'free';
 }catch{return 'free';}
}
export function checklistAnalysisInput(snapshot){
 const clean=validateChecklistAnalysisSnapshot(snapshot),spec=checklistAnalysisSpec(clean.templateId);
 return {title:spec.template.title,purpose:spec.purpose,kind:spec.template.kind||'checklist',items:clean.items.map(item=>({...item,label:spec.template.items.find(row=>row.id===item.id).label}))};
}
const simulatedSteps={
 'life-pulse':['Chọn một khoảng nghỉ ngắn phù hợp với lịch tuần này.','Dành một khoảng nhỏ cho điều bạn thích, theo thời gian đang có.','Chọn một người bạn thấy thoải mái để nhắn hỏi thăm khi cần.','Chọn một việc có thể dời, giảm hoặc nhờ hỗ trợ.'],
 'workspace-ready':['Đặt tài liệu và dụng cụ của phiên làm việc ở gần.','Điều chỉnh chỗ ngồi và ánh sáng theo nhu cầu của bạn.','Tắt một nhóm thông báo không cần trong phiên này.','Ghi một kết quả cụ thể bạn muốn có khi dừng phiên.'],
 'home-ready':['Kiểm tra lại lối đi và cửa ra vào trước khi sắp xếp đồ.','Ghi món thiết yếu còn thiếu và lượng cần dùng.','Ghi nơi cất một món hoặc giấy tờ quan trọng để dễ tìm lại.','Ghi việc cần xử lý, người có thể hỗ trợ và thông tin cần hỏi.'],
 'spending-pulse':['Đối chiếu hóa đơn để ghi các khoản cần trả và mốc đã biết.','Gom những khoản chi còn thiếu rồi đối chiếu với ghi chép của bạn.','Tính tổng chi phí đã biết và đối chiếu với khả năng trước khi mua.','Ghi khoản phát sinh có thể gặp; chỉ dự tính theo khả năng của bạn.'],
 'weekly-review':['Chọn một việc đang dở và ghi bước tiếp theo thật cụ thể.','Chọn tối đa ba kết quả đáng ưu tiên theo thời gian đang có.','Đối chiếu hạn hoặc lịch hẹn với thông tin bạn đã nhận.','Chọn một việc không còn cần để dời hoặc bỏ qua.','Chừa một khoảng trong lịch cho việc có thể phát sinh.'],
 'weekly-rest':['Chọn một khoảng rảnh thực tế, có thể điều chỉnh khi cần.','Chọn một hoạt động nghỉ phù hợp với năng lượng của bạn.','Nếu thấy phù hợp, nhắn một người bạn muốn hỏi thăm.','Chọn một điều có thể giảm hoặc nhờ hỗ trợ trong tuần này.'],
 interview:['Đối chiếu vị trí và thông tin đơn vị qua nguồn bạn đã nhận.','Chọn hồ sơ hoặc sản phẩm cần giới thiệu và kiểm tra đúng bản.','Ghi một ví dụ cụ thể về việc bạn đã làm và kết quả có thật.','Soạn một câu hỏi về công việc hoặc điều bạn còn chưa rõ.','Đối chiếu giờ, địa điểm hoặc đường dẫn trước buổi phỏng vấn.'],
 'buy-smart':['Ghi nhu cầu cụ thể món đồ sẽ giải quyết.','Kiểm tra món đang có hoặc một cách thay thế phù hợp.','Ghi tổng chi phí cùng phụ phí đã biết trước khi quyết định.','Đối chiếu người bán và điều kiện đổi trả qua nguồn chính thức.','Cân nhắc mua, đợi hoặc bỏ qua theo khả năng của bạn.'],
};
export function checklistSuggestedStep(templateId,itemId){
 const template=checklistAnalysisSpec(templateId)?.template,index=template?.items.findIndex(item=>item.id===itemId);
 return index>=0?simulatedSteps[templateId]?.[index]||'Chọn một bước cụ thể cho mục này.':'Chọn một bước cụ thể cho mục này.';
}
const simulatedReflections={
 'life-pulse':{
  reasons:['Nhu cầu nghỉ chưa được đáp ứng là điểm nên ưu tiên trước khi nhận thêm việc.','Thiếu thời gian cho điều mình thích có thể khiến tuần chỉ còn những việc phải làm.','Chưa có người để trò chuyện khi cần là một khoảng hỗ trợ còn thiếu trong lượt này.','Bạn đang thấy khối lượng việc chưa vừa sức, nên việc giảm tải đáng được ưu tiên.'],
  connection:{items:[0,3],summary:'Khoảng nghỉ chưa đủ và khối lượng việc chưa vừa sức đang xuất hiện cùng nhau, nên cần tạo khoảng trống trong lịch trước. Dời hoặc giảm một việc chưa cấp thiết, rồi dùng khoảng trống đó cho một cách nghỉ phù hợp với bạn.'},
  complete:[
   'Theo câu trả lời của bạn, nhịp tuần này đang vừa sức và có chỗ cho nghỉ ngơi. Giữ khoảng nghỉ đã phù hợp; khi lịch thay đổi, xem lại mức việc trước khi nhận thêm.',
   'Lượt này ghi nhận cả thời gian cho bản thân và nguồn hỗ trợ khi cần. Chọn một điều đang giúp bạn dễ chịu để giữ trong tuần tới, với mức vừa sức.',
   'Các nhu cầu được hỏi trong lượt này đều đã được bạn xác nhận. Khi tuần trở nên bận hơn, thử điều chỉnh một việc trước để vẫn giữ được thời gian nghỉ và kết nối.',
  ],
 },
 'workspace-ready':{
  reasons:['Tài liệu hoặc dụng cụ chưa ở gần có thể làm phiên làm việc bị ngắt ngay khi bắt đầu.','Ánh sáng và chỗ ngồi chưa phù hợp là điều nên chỉnh trước một phiên tập trung.','Thông báo chưa được giảm bớt có thể khiến bạn liên tục phải quay lại việc đang làm.','Kết quả muốn đạt chưa rõ khiến bạn khó biết khi nào nên dừng phiên làm việc.'],
  connection:{items:[2,3],summary:'Bạn chưa chốt kết quả của phiên làm việc và chưa giảm các thông báo không cần, nên phiên này dễ bị chia nhỏ. Viết một đầu ra cụ thể muốn có khi dừng, rồi tắt nhóm thông báo có thể chờ đến sau phiên.'},
  complete:[
   'Theo câu trả lời của bạn, điều kiện bắt đầu phiên làm việc đã sẵn sàng. Khi dừng, đối chiếu đầu ra với kết quả đã chọn để biết phiên này thực sự giúp việc tiến thêm ở đâu.',
   'Góc làm việc và hướng tập trung đã được bạn xác nhận. Bắt đầu với một phần nhỏ của kết quả muốn đạt, rồi xem lại trước khi mở thêm việc khác.',
   'Bạn đã kiểm tra cả không gian lẫn điều có thể gây gián đoạn. Giữ những điều đang phù hợp và chọn một mốc dừng để phiên làm việc có giới hạn rõ ràng.',
  ],
 },
 'home-ready':{
  reasons:['Lối đi hoặc cửa ra vào chưa thông thoáng là điểm nên xử lý trước khi sắp xếp thêm đồ.','Đồ thiết yếu chưa đủ khiến việc sinh hoạt vài ngày tới còn phụ thuộc vào lần bổ sung tiếp theo.','Chưa rõ nơi cất đồ hoặc giấy tờ quan trọng có thể khiến bạn mất thời gian tìm lúc cần.','Việc cần sửa hoặc xử lý chưa được ghi lại thì vẫn thiếu bước tiếp theo rõ ràng.'],
  connection:{items:[0,3],summary:'Lối đi chưa thông thoáng và việc cần xử lý chưa được ghi lại là hai điểm nên ưu tiên để sinh hoạt thuận tiện hơn. Dọn một đoạn lối đi có thể tự xử lý, rồi ghi hạng mục cần hỗ trợ và người phù hợp để hỏi.'},
  complete:[
   'Theo câu trả lời của bạn, các điều cơ bản trong phòng đã được kiểm tra. Giữ đồ thường dùng dễ tìm và đối chiếu các việc cần sửa đã ghi với tình trạng thực tế khi tiếp tục.',
   'Lượt này ghi nhận việc kiểm tra lối đi, đồ thiết yếu và nơi cất đồ quan trọng. Khi có thay đổi trong phòng, xem lại phần liên quan để những sắp xếp đang hữu ích vẫn dễ dùng.',
   'Các điểm được hỏi trong phòng đã được bạn xác nhận. Dùng ghi chép về việc cần xử lý để chốt bước tiếp theo, nhất là hạng mục cần người khác hỗ trợ.',
  ],
 },
 'spending-pulse':{
  reasons:['Chưa rõ các khoản cần trả thì vẫn thiếu căn cứ để biết phần tiền có thể dùng cho việc khác.','Chi tiêu gần đây chưa được đối chiếu khiến kế hoạch còn dựa trên ước lượng.','Kế hoạch mua chưa được xác nhận là vừa sức, nên cần làm rõ tổng chi phí trước khi quyết định.','Khoản phát sinh chưa được tính đến có thể làm thay đổi phần tiền dự kiến còn lại.'],
  connection:{items:[0,1],summary:'Bạn chưa rõ cả khoản sắp phải trả lẫn mức đã chi, nên hiện chưa đủ căn cứ để biết kế hoạch mua có vừa sức. Ghi các khoản cần trả và đối chiếu chi gần đây trước, rồi tính phần tiền có thể dành cho món đang cân nhắc.'},
  complete:[
   'Theo câu trả lời của bạn, các phần cần đối chiếu trong chi tiêu đã có căn cứ. Trước khoản mua tiếp theo, cập nhật tiền còn lại sau khoản cần trả và chi phí đã biết để tự chọn mức phù hợp.',
   'Bạn đã xác nhận việc xem các khoản cần trả và khả năng cho kế hoạch mua. Khi có chi phí mới, tính lại phần còn lại trước khi quyết định tiếp để kế hoạch theo sát tình hình thực tế.',
   'Lượt này chưa ghi nhận điểm còn thiếu trong các câu hỏi chi tiêu. Giữ việc đối chiếu khoản đã chi với kế hoạch; nếu thu nhập hoặc nhu cầu thay đổi, cập nhật lại trước lần mua tiếp theo.',
  ],
 },
 'weekly-review':{
  reasons:['Việc đang dở chưa được xem lại có thể tiếp tục chiếm thời gian trong tuần tới.','Ưu tiên chưa được chốt khiến nhiều việc dễ cùng tranh một khoảng thời gian.','Hạn hoặc buổi hẹn chưa rõ khiến kế hoạch chưa có đủ mốc để sắp xếp.','Chưa chọn việc có thể dời hoặc bỏ thì lịch tuần tới vẫn có thể giữ những việc không còn cần.','Chưa chừa thời gian cho phát sinh khiến lịch khó điều chỉnh khi có thay đổi.'],
  connection:{items:[0,1],summary:'Việc còn dở chưa được xem lại và ưu tiên chưa chốt khiến kế hoạch tuần tới khó bắt đầu. Chọn một việc đang dở đáng tiếp tục, viết bước đầu có thể làm trong 10 phút và đặt nó vào nhóm tối đa ba ưu tiên.'},
  complete:[
   'Bạn đã kiểm tra ưu tiên, các mốc và phần có thể dời trong tuần tới. Bắt đầu bằng bước nhỏ nhất của một kết quả ưu tiên, rồi đối chiếu tiến độ thực tế khi quay lại.',
   'Các phần của kế hoạch tuần đã được kiểm tra, còn giá trị của kế hoạch sẽ rõ khi bạn thực hiện. Chọn một ưu tiên để bắt đầu và giữ khoảng trống đã chừa cho việc phát sinh.',
   'Lượt này đã ghi nhận việc kiểm tra những điều cần giữ và có thể giảm bớt. Khi có việc mới, xem nó ảnh hưởng tới ưu tiên nào trước khi xếp thêm vào tuần.',
  ],
 },
 'weekly-rest':{
  reasons:['Khoảng nghỉ chưa gắn với thời gian rảnh thực tế thì vẫn khó đưa vào tuần.','Chưa chọn điều giúp mình dễ chịu thì khoảng rảnh vẫn thiếu một cách dùng phù hợp.','Việc hỏi thăm còn chưa được chốt; bạn có thể chọn cách liên lạc ít tốn sức nếu muốn.','Điều đang làm bạn quá tải chưa được xem lại thì thêm hoạt động nghỉ có thể vẫn khó sắp xếp.'],
  connection:{items:[0,3],summary:'Bạn chưa chốt khoảng rảnh và chưa xem điều đang gây quá tải, nên cần tạo chỗ cho nghỉ ngơi trong lịch. Dời hoặc giảm một việc có thể thương lượng, rồi giữ khoảng trống đó cho một hoạt động giúp mình dễ chịu.'},
  complete:[
   'Bạn đã kiểm tra thời gian nghỉ và điều có thể giảm bớt trong tuần. Dùng khoảng trống đã chọn cho một hoạt động giúp mình dễ chịu, rồi điều chỉnh theo năng lượng thực tế.',
   'Các phần chuẩn bị cho một khoảng nghỉ đã được kiểm tra. Chọn cách nghỉ vừa sức vào thời điểm đã dành ra, và cho phép thay đổi nếu nhu cầu của bạn khác lúc lập kế hoạch.',
   'Lượt này ghi nhận việc dành chỗ cho bản thân và xem điều có thể giảm bớt. Giữ một khoảng nghỉ đủ dễ thực hiện để bạn còn có thể dùng nó trong tuần bận.',
  ],
 },
 interview:{
  reasons:['Thông tin về vị trí hoặc đơn vị chưa được xem lại thì câu trả lời còn thiếu bối cảnh của công việc.','Hồ sơ hoặc sản phẩm chưa được chuẩn bị có thể làm bạn thiếu ví dụ để giới thiệu.','Ví dụ kinh nghiệm chưa được ghi lại khiến điều bạn đã làm còn khó trình bày cụ thể.','Câu hỏi chưa được soạn thì bạn còn thiếu cách làm rõ điều mình cần biết về công việc.','Giờ, địa điểm hoặc đường dẫn chưa được kiểm tra là một phần chuẩn bị còn cần chốt.'],
  connection:{items:[2,3],summary:'Bạn còn thiếu cả ví dụ kinh nghiệm lẫn câu hỏi cho nhà tuyển dụng, nên phần trao đổi chưa có nhiều căn cứ cụ thể. Ghi một tình huống bạn đã xử lý, kết quả có thật và một câu hỏi muốn làm rõ về công việc; luyện nói trong khoảng một phút.'},
  complete:[
   'Bạn đã kiểm tra các phần chuẩn bị cho buổi phỏng vấn. Luyện một ví dụ gồm tình huống, việc bạn đã làm và kết quả có thật để buổi trao đổi có căn cứ cụ thể hơn.',
   'Các phần hồ sơ, nội dung trao đổi và cách tham gia đã được kiểm tra. Chọn một ví dụ phù hợp nhất với vị trí để nói trước, rồi dùng câu hỏi đã soạn để hiểu rõ công việc.',
   'Lượt này đã ghi nhận việc kiểm tra những phần cần cho buổi phỏng vấn. Trước giờ hẹn, đối chiếu thông tin tham gia và luyện giới thiệu một kinh nghiệm trong khoảng một phút.',
  ],
 },
 'buy-smart':{
  reasons:['Nhu cầu chưa rõ thì bạn vẫn thiếu tiêu chí để biết món đồ có thực sự đáng mua.','Phương án thay thế chưa được xem thì bạn còn thiếu một lựa chọn để so sánh trước khi mua.','Tổng chi phí chưa được tính đủ khiến giá nhìn thấy chưa phản ánh toàn bộ khoản cần trả.','Người bán hoặc điều kiện đổi trả chưa được đối chiếu là phần thông tin còn thiếu trước quyết định.','Quyết định chưa chốt thì thông tin đã kiểm tra vẫn cần được nối với nhu cầu và khả năng của bạn.'],
  connection:{items:[0,1],summary:'Khi nhu cầu chưa rõ và phương án thay thế chưa được xem, bạn chưa có đủ cơ sở để chọn mua. Viết một việc cụ thể món đồ sẽ giúp làm tốt hơn, rồi thử cách đang có; nếu cách đó đủ đáp ứng, bạn có thể đợi.'},
  complete:[
   'Bạn đã kiểm tra nhu cầu, phương án thay thế và chi phí đã biết. Dùng những thông tin đó để chốt mua, đợi hoặc bỏ qua theo mức cần dùng và khả năng của bạn.',
   'Các phần cần cân nhắc trước khi mua đã được kiểm tra. Nếu nhu cầu chưa cấp thiết, bạn có thể đợi đến lúc cần dùng rõ hơn và đối chiếu lại tổng chi phí khi đó.',
   'Lượt này đã ghi nhận việc kiểm tra căn cứ cho quyết định mua. Khi chốt lựa chọn, dùng nhu cầu cụ thể và tổng chi phí đã biết làm tiêu chí, rồi giữ lại thông tin đổi trả nếu mua.',
  ],
 },
};
// Deliberate product preview: fixed rules use only this review, with no model call.
export function checklistSimulatedAnalysis(snapshot,variant=0){
 const clean=validateChecklistAnalysisSnapshot(snapshot),input=checklistAnalysisInput(clean);
 const turn=Number.isSafeInteger(variant)?((variant%3)+3)%3:0,profile=simulatedReflections[clean.templateId];
 const needs=input.items.filter(item=>item.state==='needs_action'),waiting=input.items.filter(item=>item.state==='waiting'),checked=input.items.filter(item=>item.state==='checked');
 let summary,itemIds;
 if(needs.length){
  const connection=profile.connection,connected=connection.items.every(index=>input.items[index].state==='needs_action'&&!input.items[index].result);
  const point=item=>{
   const index=input.items.findIndex(row=>row.id===item.id),recorded=item.result.replace(/\s+/g,' ').trim(),short=recorded.length>70?recorded.slice(0,69).replace(/\s+\S*$/,'')+'…':recorded;
   return {summary:recorded?`Mục này đã ghi kết quả “${short}” và vẫn cần thực hiện tiếp. Chọn bước nhỏ nhất từ kết quả đó, đặt vào thời gian phù hợp rồi xác nhận điều đã thay đổi trong thực tế.`:profile.reasons[index]+' '+simulatedSteps[clean.templateId][index],itemIds:[item.id]};
  };
  const linkedIds=connected?connection.items.map(index=>input.items[index].id):[];
  const candidates=connected?[
   {summary:connection.summary,itemIds:linkedIds},
   ...needs.filter(item=>!linkedIds.includes(item.id)).map(point),
   ...needs.filter(item=>linkedIds.includes(item.id)).map(point),
  ]:needs.map(point);
  ({summary,itemIds}=candidates[turn%candidates.length]);
 }else if(waiting.length){
  summary=[
   'Với mục đang chờ, cần làm rõ điều kiện để tiếp tục. Ghi điều còn thiếu và một thời điểm xem lại; nếu cần hỗ trợ, ghi người hoặc nơi có thể hỏi để việc này không bị bỏ quên.',
   'Mục đang chờ vẫn cần một bước tiếp theo rõ ràng. Chọn phần có thể làm trước, ghi điều còn phụ thuộc và thời điểm kiểm tra lại để bạn biết khi nào nên tiếp tục.',
   'Lượt này còn mục cần theo dõi trước khi xác nhận kết quả thực tế. Đối chiếu điều đang chờ, ghi dấu hiệu cho biết có thể tiếp tục và giữ một mốc xem lại phù hợp.',
  ][turn];itemIds=[waiting[turn%waiting.length].id];
 }else{
  summary=input.items.some(item=>item.state==='not_applicable')?[
   'Theo những mục áp dụng, lượt này chưa ghi nhận điểm cần bổ sung. Giữ điều đang phù hợp và xem lại phần bỏ qua khi tình huống thay đổi.',
   'Các mục áp dụng đã được bạn xác nhận, còn phần bỏ qua chưa được dùng để kết luận. Khi tiếp tục, đối chiếu những điều đã ghi với nhu cầu thực tế của bạn.',
   'Lượt này đã ghi nhận việc kiểm tra các mục phù hợp với bạn. Dùng những điều đã xác nhận để chọn bước tiếp theo, và nhìn lại khi hoàn cảnh thay đổi.',
  ][turn]:profile.complete[turn];
  itemIds=checked.map(item=>item.id);
 }
 // Keep the source reference for response validation; the UI shows only this brief conclusion or suggestion.
 return parseChecklistAnalysis({summary,observations:[{text:summary,itemIds}],nextSteps:[]},clean);
}
export function parseChecklistAnalysis(value,snapshot){
 const ids=new Set(snapshot.items.map(item=>item.id)),bad=()=>{throw new Error('Cò Vàng chưa trả về kết quả phù hợp. Hãy thử lại sau.');};
 if(!object(value)||!keys(value,['summary','observations','nextSteps'])||!text(value.summary,600)||!value.summary.trim())return bad();
 for(const list of [value.observations,value.nextSteps]){
  if(!Array.isArray(list)||list.length>3)return bad();
  for(const point of list)if(!object(point)||!keys(point,['text','itemIds'])||!text(point.text,500)||!point.text.trim()||!Array.isArray(point.itemIds)||point.itemIds.length<1||point.itemIds.length>snapshot.items.length||new Set(point.itemIds).size!==point.itemIds.length||point.itemIds.some(item=>!ids.has(item)))return bad();
 }
 if(!value.observations.length)return bad();
 return {summary:value.summary,observations:value.observations.map(point=>({text:point.text,itemIds:[...point.itemIds]})),nextSteps:value.nextSteps.map(point=>({text:point.text,itemIds:[...point.itemIds]}))};
}

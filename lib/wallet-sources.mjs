import {HOME_APP_NAME} from './app-names.mjs';
import {housingOutstanding} from './housing-domain.mjs';
import {readAmount,calculateBill,outingSummary} from './everyday-math.mjs';
const MAX=99999999999;
const revision=value=>{let h=2166136261;for(const c of JSON.stringify(value))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
export const WALLET_SOURCE_NAMES={shopping:'Cần mua',homecare:HOME_APP_NAME,moving:'Chuyển phòng',meal:'Ăn uống',money:'Ví tự lập',laundry:'Giặt đồ',incident:'Sự cố'};
export function walletSourceCatalog(values,conflicts={},extras={}){
 const out=[];
 const add=(app,type,id,title,amountVnd,envelopeKey,dueDate='',note='',eligible=true,state='')=>{
  if(!title?.trim())return;
  const amount=Number.isSafeInteger(amountVnd)&&amountVnd>=0&&amountVnd<=MAX?amountVnd:null;
  out.push({sourceRef:{app,type,id,revision:revision([title,amount,dueDate,state])},title:title.slice(0,120),amountVnd:amount,dueDate,envelopeKey,note,eligible,state});
 };
 if(!conflicts.shopping)for(const i of values.shopping?.items||[])if(!i.deletedAt){const price=readAmount(i.price);add('shopping','item',i.id,i.title,price===null?null:price*i.quantity,i.need==='later'?'leisure':'essentials','','Giá đã nhập × số lượng; chưa xác nhận mua.',!i.bought,i.bought?'Đã đánh dấu mua':'Chưa mua');}
 if(!conflicts.home)for(const i of values.home?.os?.project.items||[]){const price=readAmount(i.price);add('homecare','project-item',i.id,i.name,price===null?null:price*i.quantity,'essentials','',`Dự tính trong ${HOME_APP_NAME}; chưa ghi chi.`,!i.owned,i.owned?'Đã có':'Chưa có');}
 if(!conflicts.moving)for(const i of values.moving?.costs||[])if(i.kind==='expense'){const o=housingOutstanding(i);add('moving','cost',i.id,i.title,o.remaining,'required',i.day,'Phần còn cần có theo bản ghi Chuyển phòng; không tự tạo chi. Tiền cọc và khoản hoàn giữ riêng.',o.remaining!==0,o.legacySettled?'Đã đánh dấu thanh toán':o.paid?'Đã ghi trả một phần':'Chưa thanh toán');}
 if(!conflicts.pantry)for(const i of values.pantry?.meals||[])add('meal','meal',i.id,'Đi chợ · '+i.title,null,'groceries',i.day,'Nhập dự tính cho nguyên liệu; không tự suy ra giá.',i.status==='planned',i.status==='eaten'?'Đã ăn':'Bữa dự kiến');
 if(!conflicts.finance&&values.finance){
  const f=values.finance;
  if(f.compare.title?.trim())add('money','compare','current',f.compare.title,readAmount(f.compare.price),'leisure','','Giá món đang cân nhắc, chưa ghi mua.');
  if(f.bill.lines.length){const result=calculateBill(f.bill);for(let i=0;i<f.bill.names.length;i++)add('money','bill-share','current:'+i,'Phần chia · '+(f.bill.names[i]||'Người '+(i+1)),result.shares?.[i]??null,'leisure','',result.error||'Chọn đúng phần của bạn. Đây là phần chia cần trả, không phải toàn bộ hóa đơn.');}
  if(f.outing.lines.length){const result=outingSummary(f.outing);add('money','outing-share','current:0','Phần đi chơi của tôi',result.unknown?null:result.shares[0],'leisure','','Suất thứ nhất trong '+f.outing.people+' người, gồm dự phòng. Sửa lại nếu phần thực tế của bạn khác.');}
 }
 if(!conflicts.laundry)for(const r of extras.laundry?.receipts||[])add('laundry','receipt',r.id,r.shop?'Giặt đồ · '+r.shop:'Chi phí gửi giặt',r.estimatedTotal,'essentials',r.pickupDate,'Giá dự kiến trên phiếu gửi giặt; nhận đồ không đồng nghĩa đã trả tiền.',true,r.status==='done'?'Đã đối chiếu nhận đồ':'Chờ nhận đồ');
 if(!conflicts.incident)for(const [id,t] of Object.entries(extras.tickets||{}))add('incident','ticket',id,'Xử lý · '+(extras.incidentNames?.[id]||'sự cố đang theo dõi'),null,'emergency','','Bạn nhập khoản thực sự cần. Không tự dùng quỹ hoặc ghi đã chi.',true,t.followup?.status||'todo');
 return out;
}
export const walletImportCandidates=(values,conflicts={},extras={})=>walletSourceCatalog(values,conflicts,extras).filter(r=>r.eligible);
export function walletSourceState(line,catalog,unavailable=[]){
 if(!line.sourceRef)return {status:'none',source:null};
 if(unavailable.includes(line.sourceRef.app))return {status:'unavailable',source:null};
 const source=catalog.find(r=>r.sourceRef.app===line.sourceRef.app&&r.sourceRef.type===line.sourceRef.type&&r.sourceRef.id===line.sourceRef.id);
 if(!source)return {status:'removed',source:null};
 return {status:source.sourceRef.revision===line.sourceRef.revision?'same':'changed',source};
}

// Shared financial projections. Refunds are reversals of a specific expense,
// never salary, and a display never substitutes the original bill for its debt.
const amount=v=>typeof v==='string'&&/^\d{1,11}$/.test(v)?Number(v):null;
export const refundEntries=(finance,expenseId)=>(finance.lines||[]).filter(l=>l.kind==='refund'&&l.paid&&l.refundFor===expenseId);
export const refundedAmount=(finance,expenseId)=>refundEntries(finance,expenseId).reduce((n,l)=>n+(amount(l.amount)??0),0);
export const expenseNet=(finance,line)=>Math.max(0,(amount(line.amount)??0)-refundedAmount(finance,line.id));
export const signedExpense=line=>line.kind==='refund'?-(amount(line.amount)??0):(amount(line.amount)??0);
export const isRecordedExpense=line=>line.paid&&['expense','refund'].includes(line.kind);
export function validRefundEntries(finance){
 const lines=finance?.lines||[];
 return lines.every(l=>{
  if(l.kind!=='refund')return l.refundFor===undefined;
  const original=lines.find(x=>x.id===l.refundFor);
  return l.paid===true&&amount(l.amount)>0&&!l.paymentFor&&original?.kind==='expense'&&original.paid&&amount(original.amount)!==null&&
   JSON.stringify(l.budget||null)===JSON.stringify(original.budget||null)&&refundedAmount(finance,original.id)<=amount(original.amount);
 });
}
export function walletBillAmounts(finance,line){
 const payments=finance.lines.filter(l=>l.kind==='expense'&&l.paid&&l.paymentFor===line.id);
 const gross=payments.reduce((n,l)=>n+(amount(l.amount)??0),0),refunded=payments.reduce((n,l)=>n+refundedAmount(finance,l.id),0),paid=Math.max(0,gross-refunded),expected=amount(line.amount);
 const settled=payments.length&&!line.carriedTo&&!line.refundReview?expected!==null&&paid>=expected:line.paid;
 return {payments,gross,refunded,paid,remaining:line.refundReview?null:settled?0:expected===null?null:Math.max(0,expected-paid)};
}
// A linked bill's status is derived from its recorded payments, not a stale
// stored flag. This read-only view also repairs records saved by older builds;
// historical carried rows and explicit refund reviews keep their own status.
export function walletFinanceView(finance){
 if(!finance||!Array.isArray(finance.lines))return finance;
 let changed=false;
 const lines=finance.lines.map(line=>{
  if(line.kind!=='reserve'||line.carriedTo||line.refundReview)return line;
  const a=walletBillAmounts(finance,line);if(!a.payments.length)return line;
  const expected=amount(line.amount),paid=expected!==null&&a.paid>=expected;
  if(line.paid===paid)return line;changed=true;return {...line,paid};
 });
 return changed?{...finance,lines}:finance;
}
export function walletLineRemaining(finance,line){return line.kind==='reserve'?walletBillAmounts(finance,line).remaining:amount(line.amount);}
export function walletPaymentLabel(finance,line){
 const a=walletBillAmounts(finance,line),value=a.remaining===null?'Chưa biết số tiền':a.remaining.toLocaleString('vi-VN')+' đ';
 return line.kind==='reserve'?(line.refundReview?'Cần đối chiếu khoản sau hoàn tiền':a.paid>0?'Đã trả '+a.paid.toLocaleString('vi-VN')+' đ · còn phải trả '+value:'Còn phải trả '+value):(amount(line.amount)===null?'chưa nhập số tiền':'Khoản bạn ghi: '+Number(line.amount).toLocaleString('vi-VN')+' đ')+' · chưa xác nhận phát sinh';
}
export function expenseEnvelopeGroups(finance,lines){
 const groups=new Map();
 for(const line of lines){
  const cycle=finance.budget?.cycles.find(c=>c.id===line.budget?.cycleId),envelope=cycle?.envelopes.find(e=>e.id===line.budget?.envelopeId);
  const id=envelope?cycle.id+':'+envelope.id:'unassigned';
  const g=groups.get(id)||{id,name:envelope?.name||'Chưa gán hũ',cycleTitle:cycle?.title||'',tone:envelope?.tone||'blue',total:0,count:0,refunds:0,unknown:0};
  g.total+=signedExpense(line);g.count++;if(line.kind==='refund')g.refunds+=amount(line.amount)??0;if(amount(line.amount)===null)g.unknown++;groups.set(id,g);
 }
 return [...groups.values()];
}

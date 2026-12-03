import {isRecordedExpense,signedExpense,expenseEnvelopeGroups} from './wallet-ledger.mjs';
import {fundBalance,forecastLines} from './wallet-budget.mjs';
import {budgetSummary,cashProjection,readAmount,foldText} from './everyday-math.mjs';

export const WALLET_VIEWS=['home','budget','cash','ledger','recurring','debt','bill','group','fund','saving','wealth','tax','sidejob','event','tet','outing','small','compare','learn'];
export const walletView=value=>WALLET_VIEWS.includes(value)?value:'home';
export function walletInsights(finance,today){
 const budget=budgetSummary(finance),projection=cashProjection(finance);
 const month=today.slice(0,7),spent=finance.lines.filter(l=>isRecordedExpense(l)&&l.day.startsWith(month));
 const total=spent.reduce((n,l)=>n+signedExpense(l),0);
 const saved=fundBalance(finance),target=readAmount(finance.fund.target);
 const pending=forecastLines(finance).filter(l=>l.day&&(!finance.end||l.day<=finance.end)).sort((a,b)=>a.day.localeCompare(b.day)||a.id.localeCompare(b.id));
 return {budget,projection,spent:total,spentCount:spent.length,spentUnknown:spent.filter(l=>readAmount(l.amount)===null).length,saved,target,
  progress:target!==null&&target>0?Math.min(100,Math.floor(saved/target*100)):null,
  reserveProgress:budget.balance!==null&&budget.balance>0?Math.min(100,Math.floor(budget.reserved/budget.balance*100)):null,
  pending,firstShortfall:projection.find(p=>p.balance<0)??null};
}
export function searchWallet(finance,apps,guides,query){
 const q=foldText(query.trim());
 if(!q)return {apps,guides:guides.slice(0,4),lines:[]};
 const matches=(...parts)=>foldText(parts.join(' ')).includes(q);
 return {apps:apps.filter(a=>matches(a.title,a.note)),guides:guides.filter(g=>matches(g.title,g.note,...g.steps)),lines:finance.lines.filter(l=>matches(l.title,l.day,l.kind==='income'?'thu':l.kind==='expense'?'chi':l.kind==='refund'?'hoan tien':'danh rieng')).slice(0,30)};
}

// Read-only summaries: blank amounts remain unknown, and real zero stays zero.
export function recordedExpenses(finance,today,scope='month'){
 const all=finance.lines.filter(l=>isRecordedExpense(l));
 const lines=(scope==='all'?all:all.filter(l=>l.day.startsWith(today.slice(0,7))))
  .slice().sort((a,b)=>(b.day||'').localeCompare(a.day||'')||a.id.localeCompare(b.id));
 return {lines,groups:expenseEnvelopeGroups(finance,lines),refundTotal:lines.filter(l=>l.kind==='refund').reduce((n,l)=>n+(readAmount(l.amount)??0),0),total:lines.reduce((sum,l)=>sum+signedExpense(l),0),
  unknown:lines.filter(l=>readAmount(l.amount)===null).length,
  undated:all.filter(l=>!l.day).length};
}

export function purchaseComparison(compare){
 const price=readAmount(compare.price),day=readAmount(compare.dayCost),meal=readAmount(compare.mealCost);
 return {price,day,meal,days:price!==null&&day!==null&&day>0?price/day:null,
  meals:price!==null&&meal!==null&&meal>0?price/meal:null};
}

export function incompleteCashLines(finance){
 return forecastLines(finance).filter(l=>!l.day||readAmount(l.amount)===null);
}

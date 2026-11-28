import {housingMonthly,housingOutstanding,housingLedger} from './housing-domain.mjs';
import {readAmount} from './everyday-math.mjs';
/** @param {import('./moving.ts').Room} room */
export const roomMonthly=housingMonthly;
/** @param {import('./moving.ts').MoveCost[]} costs */
export function movingTotals(costs){const pending=costs.filter(c=>housingOutstanding(c).remaining!==0),out=pending.filter(c=>c.kind!=='refund'&&housingLedger(c).initial),back=pending.filter(c=>c.kind==='refund');return {needed:out.reduce((n,c)=>n+(housingOutstanding(c).remaining??0),0),unknown:out.filter(c=>housingOutstanding(c).remaining===null).length,deposit:out.filter(c=>c.kind==='deposit').reduce((n,c)=>n+(housingOutstanding(c).remaining??0),0),refund:back.reduce((n,c)=>n+(housingOutstanding(c).remaining??0),0),refundUnknown:back.filter(c=>housingOutstanding(c).remaining===null).length};}
/** @param {import('./moving.ts').Moving} moving
 * @param {import('./everyday.ts').Finance} finance
 * @returns {{next:import('./everyday.ts').MoneyLine,previous:import('./everyday.ts').MoneyLine|undefined,changed:boolean,protected?:boolean}[]} */
export function movingFinancePreview(moving,finance){return moving.costs.filter(c=>housingOutstanding(c).remaining!==0).map(c=>{const id='moving:'+c.id;const previous=finance.lines.find(l=>l.id===id||l.sourceRef?.app==='moving'&&l.sourceRef.id===c.id);const protectedLine=!!previous&&(previous.paid||finance.lines.some(l=>l.paymentFor===previous.id&&l.paid));const next={...(previous||{}),id:previous?.id||id,title:('Chuyển phòng · '+(c.title||'Khoản chưa đặt tên')).slice(0,120),amount:housingOutstanding(c).remaining===null?'':String(housingOutstanding(c).remaining),day:c.day,kind:c.kind==='refund'?'income':'reserve',paid:previous?.paid||false,sourceRef:{app:'moving',type:c.kind==='expense'?'cost':c.kind,id:c.id,revision:moving.updatedAt}};return {next:protectedLine?previous:next,previous,protected:protectedLine,changed:!!previous&&JSON.stringify(previous)!==JSON.stringify(next)};});}
/** @param {import('./everyday.ts').Finance} finance
 * @param {ReturnType<typeof movingFinancePreview>} preview
 * @param {string[]} selected */
export function applyMovingFinance(finance,preview,selected){const lines=[...finance.lines];for(const row of preview){if(!selected.includes(row.next.id)||row.protected)continue;const index=lines.findIndex(l=>l.id===row.next.id);if(index<0)lines.push(row.next);else if(!lines[index].paid&&!lines.some(l=>l.paymentFor===lines[index].id&&l.paid))lines[index]=row.next;}return {...finance,lines,updatedAt:Date.now()};}
/** @param {import('./moving.ts').Room} room
 * @param {string} day
 * @returns {import('./moving.ts').MoveCost[]} */
export function roomCostDraft(room,day){return [{id:'room:'+room.id+':deposit',title:'Cọc cần chuẩn bị · '+room.name,amount:room.deposit,kind:'deposit',day,settled:false,ledger:{revision:0,roomId:room.id,depositRef:'',initial:true,legacySettled:false,payments:[],deductions:[]}},{id:'room:'+room.id+':rent',title:'Tiền thuê kỳ đầu · '+room.name,amount:room.rent,kind:'expense',day,settled:false,ledger:{revision:0,roomId:room.id,depositRef:'',initial:true,legacySettled:false,payments:[],deductions:[]}}];}

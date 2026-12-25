import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {emptyFinance} from '../lib/everyday.ts';
import {validEverydayRecord} from '../lib/everyday-records.mjs';
import {walletView,walletInsights,searchWallet,recordedExpenses,purchaseComparison,incompleteCashLines} from '../lib/wallet-os.mjs';
import {WALLET_APPS,WALLET_GUIDES} from '../content/wallet-guides.ts';
const day='2026-10-01';
const line=(id,patch={})=>({id,title:'Tiền ăn',kind:'expense',amount:'100',day,paid:false,...patch});
test('Wallet OS accepts only real views and keeps old finance schema and values intact',()=>{
 const f=emptyFinance(),before=JSON.stringify(f);walletInsights(f,day);
 assert.equal(JSON.stringify(f),before);assert.ok(validEverydayRecord('ttl-life-finance-v1',f));
 assert.equal(walletView('bank-transfer'),'home');assert.equal(walletView(undefined),'home');
 for(const app of WALLET_APPS)assert.equal(walletView(app.id),app.id);
});
test('month widget counts only recorded confirmed expenses in that month, retaining unknown prices',()=>{
 const f={...emptyFinance(),lines:[line('a',{paid:true}),line('b',{paid:true,amount:''}),line('c',{paid:true,amount:'0'}),line('old',{paid:true,day:'2026-09-30',amount:'999'}),line('income',{paid:true,kind:'income',amount:'999'}),line('plan',{amount:'999'}),line('undated',{paid:true,day:''})]};
 const s=walletInsights(f,day);assert.equal(s.spent,100);assert.equal(s.spentCount,3);assert.equal(s.spentUnknown,1);
});
test('widgets do not invent a balance, target or progress for empty and zero targets',()=>{
 const f=emptyFinance(),s=walletInsights(f,day);assert.equal(s.budget.balance,null);assert.equal(s.progress,null);assert.equal(s.reserveProgress,null);assert.equal(s.spent,0);
 assert.equal(walletInsights({...f,fund:{...f.fund,target:'0'}},day).progress,null);
 assert.equal(walletInsights({...f,balance:'0'},day).reserveProgress,null);
});
test('fund progress uses confirmed entries and caps the progress without capping the saved amount',()=>{
 const f=emptyFinance();f.fund.target='100';f.fund.entries=[{id:'a',amount:'150',day}];
 const s=walletInsights(f,day);assert.equal(s.saved,150);assert.equal(s.progress,100);assert.equal(s.budget.balance,null);
});
test('priority agenda preserves unknown amounts while shortfall uses known, unpaid, in-period lines',()=>{
 const f={...emptyFinance(),balance:'100',end:'2026-10-03',lines:[line('loss',{amount:'120',day:'2026-10-02'}),line('unknown',{amount:'',day:'2026-10-01'}),line('paid',{amount:'999',paid:true}),line('after',{amount:'999',day:'2026-10-04'})]};
 const s=walletInsights(f,day);assert.deepEqual(s.pending.map(l=>l.id),['unknown','loss']);assert.equal(s.firstShortfall.id,'loss');assert.equal(s.firstShortfall.balance,-20);assert.equal(f.balance,'100');
});
test('Spotlight finds Vietnamese without accents, guides and real records without mutating them',()=>{
 const f={...emptyFinance(),lines:[line('rent',{title:'Tiền phòng'})]},before=JSON.stringify(f);
 assert.equal(searchWallet(f,WALLET_APPS,WALLET_GUIDES,'tien phong').lines[0].id,'rent');
 assert.ok(searchWallet(f,WALLET_APPS,WALLET_GUIDES,'chia tien').apps.some(a=>a.id==='bill'));
 assert.ok(searchWallet(f,WALLET_APPS,WALLET_GUIDES,'dong le').guides.some(g=>g.id==='bill-even'));
 assert.equal(searchWallet(f,WALLET_APPS,WALLET_GUIDES,'unfindable xyz').apps.length,0);
 assert.equal(searchWallet(f,WALLET_APPS,WALLET_GUIDES,'').lines.length,0);assert.equal(JSON.stringify(f),before);
});
test('eleven mini apps have actionable guides and use the shared shell and consent boundaries',()=>{
 assert.equal(WALLET_APPS.length,18);assert.equal(WALLET_GUIDES.length,59);assert.equal(new Set(WALLET_GUIDES.map(g=>g.id)).size,59);
 for(const app of WALLET_APPS.filter(a=>a.id!=='learn'))assert.equal(WALLET_GUIDES.filter(g=>g.app===app.id&&!g.series).length,3);
 assert.ok(WALLET_GUIDES.every(g=>g.steps.length===3&&g.check.length===3));
 const component=readFileSync(new URL('../components/wallet-workspace.tsx',import.meta.url),'utf8'),page=readFileSync(new URL('../app/page.tsx',import.meta.url),'utf8'),css=readFileSync(new URL('../app/wallet-os.css',import.meta.url),'utf8');
 assert.match(component,/life\.ready&&!life\.conflicts\.finance/);assert.match(component,/FinanceWorkspace embedded/);assert.match(component,/WorkspaceFooter group="finance"/);
 assert.match(component,/<BentoDock label="Dock Ví"/);assert.doesNotMatch(component,/Trung tâm điều khiển Ví|Các app Ví gần đây/);assert.match(readFileSync(new URL('../components/wallet-browse-panels.tsx',import.meta.url),'utf8'),/title="Chuyển hướng trang"/);assert.match(component,/short:'Các trang'/);
 assert.match(page,/money: 'Về màn hình chính của Ví'/);assert.match(page,/WalletWorkspace view=\{financeView\}/);
 assert.match(css,/--life-surface:var\(--glass-high\)/);assert.match(css,/grid-template-columns:minmax\(0,1fr\) auto minmax\(0,1fr\)/);
});

test('expense scopes preserve missing prices, real zero and undated records without changing the source',()=>{
 const f={...emptyFinance(),lines:[line('old',{paid:true,day:'2026-09-30',amount:'200'}),line('zero',{paid:true,amount:'0'}),line('unknown',{paid:true,amount:''}),line('undated',{paid:true,day:'',amount:'50'}),line('planned'),line('income',{paid:true,kind:'income'})]},before=JSON.stringify(f);
 const month=recordedExpenses(f,day),all=recordedExpenses(f,day,'all');
 assert.equal(month.lines.length,2);assert.equal(month.total,0);assert.equal(month.unknown,1);assert.equal(month.undated,1);
 assert.equal(all.lines.length,4);assert.equal(all.total,250);assert.equal(all.unknown,1);assert.equal(all.lines.at(-1).id,'undated');
 assert.equal(JSON.stringify(f),before);
});

test('purchase comparisons distinguish unknown prices, zero prices and unusable zero denominators',()=>{
 assert.deepEqual(purchaseComparison({price:'',dayCost:'100',mealCost:'50'}),{price:null,day:100,meal:50,days:null,meals:null});
 assert.equal(purchaseComparison({price:'0',dayCost:'100',mealCost:'50'}).days,0);
 assert.equal(purchaseComparison({price:'100',dayCost:'0',mealCost:''}).days,null);
 assert.equal(purchaseComparison({price:'100',dayCost:'20',mealCost:'40'}).meals,2.5);
});

test('incomplete cash queue does not include reserves, confirmed transactions or a real zero',()=>{
 const f={...emptyFinance(),lines:[line('day',{day:''}),line('price',{amount:''}),line('zero',{amount:'0'}),line('paid',{paid:true,day:'',amount:''}),line('reserve',{kind:'reserve',day:'',amount:''})]};
 assert.deepEqual(incompleteCashLines(f).map(l=>l.id),['day','price']);
});

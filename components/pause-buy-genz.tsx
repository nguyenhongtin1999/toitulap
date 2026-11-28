import {WalletIllustration} from './wallet-genz-art';
import {TodayBoldIllustration} from './today-bold';
import {purchaseComparison} from '../lib/wallet-os.mjs';
import type {Finance} from '../lib/everyday';

function PauseBuyStamp(){
 return <span className="pausebuy-genz-stamp" aria-hidden="true"><svg viewBox="0 0 112 100" fill="none" focusable="false"><path d="M27 17C38 7 54 11 61 17C76 5 92 15 93 29C110 34 110 54 98 62C105 79 89 94 74 87C63 100 43 95 37 84C20 91 5 77 12 62C-1 49 10 28 24 29Z" fill="#ffd51e" stroke="#fffdf7" strokeWidth="7" strokeLinejoin="round"/><path d="M36 30H76M36 75H76" stroke="#202227" strokeOpacity=".4" strokeDasharray="3 3"/></svg><span><strong>NGHĨ</strong><strong>CHÚT</strong></span></span>;
}

export function PauseBuyCover(){
 return <section className="pausebuy-genz-cover" aria-label="Đừng mua vội"><span className="pausebuy-genz-tag">ĐỪNG MUA VỘI</span><div className="pausebuy-genz-cover-focus"><div><h2>Thích rồi.<br/><span>Nghĩ chút.</span></h2><p>Đặt giá món cạnh mức chi của bạn. Rồi chọn theo ý mình.</p></div><div className="pausebuy-genz-cover-art" aria-hidden="true"><img src="/pause-buy-art/shopping-pause-v1.webp" alt="" width={1254} height={1254} decoding="async"/><PauseBuyStamp/></div></div><div className="pausebuy-genz-cover-footer"><span>Giá rõ hơn.</span><span>Quyết định là của bạn.</span></div></section>;
}

function ratioText(value:number|null){
 if(value===null)return '—';
 if(value>0&&value<.1)return '<0,1';
 return value.toLocaleString('vi-VN',{maximumFractionDigits:1});
}

/** Numbers only describe the user's own entered costs; no purchase verdict is inferred. */
export function PauseBuyResults({compare,pending}:{compare:Finance['compare'];pending:boolean}){
 const result=purchaseComparison(compare);
 return <section className="pausebuy-genz-results" aria-labelledby="pausebuy-result-title"><header className="pausebuy-genz-section-heading"><span>02 / ĐẶT CẠNH NHAU</span><h3 id="pausebuy-result-title">So với sinh hoạt của bạn.</h3><p>{pending?'Từ phần đang nhập · chưa lưu':'Theo mức chi bạn đã nhập'}</p></header><div className="pausebuy-genz-ratios">{([['days','day','ngày','Mức chi một ngày'],['meals','meal','bữa','Mức chi một bữa']] as const).map(([key,base,unit,label])=><article key={key} data-comparison={key}><div className="pausebuy-genz-ratio-top"><span>{label}</span>{key==='days'?<WalletIllustration id="cash"/>:<TodayBoldIllustration kind="meal"/>}</div><strong>{ratioText(result[key])}{result[key]!==null&&<small> {unit}</small>}</strong><p>{result.price===null?'Chưa nhập giá món':result[base]===null?'Chưa nhập mức so sánh':result[base]===0?'Mức 0 đồng không thể dùng làm số chia':'Theo mức bạn đã nhập'}</p></article>)}</div><p className="pausebuy-genz-result-note">Phép so sánh được làm tròn đến một chữ số thập phân. Bạn quyết định có mua hay không.</p></section>;
}

export function PauseBuyQuestions(){
 const questions=['Mình cần món này cho việc gì?','Có món sẵn dùng thay được không?','Đã xem tổng tiền và các phí kèm theo chưa?'];
 return <details className="pausebuy-genz-questions"><summary><WalletIllustration id="compare"/><span><strong>Trước khi chốt</strong><small>3 câu hỏi ngắn cho mình</small></span></summary><ol>{questions.map((question,index)=><li key={question}><span>{String(index+1).padStart(2,'0')}</span><p>{question}</p></li>)}</ol></details>;
}

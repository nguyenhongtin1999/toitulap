'use client';
// Giai đoạn 10.2 · Tiền dài hạn và Tết: khối mới trong Tài sản (đầu tư, tự do tài chính, lãi kép),
// hai công cụ mới trong Ví (Thuế TNCN, Trung tâm Tết) và thẻ Tết ở trang chủ Ví.
import { useMemo, useState } from 'react';
import { AlertCircle, CalendarClock, Check, ChevronRight, Gift, Landmark, Minus, PartyPopper, Plus, Receipt, Sparkles, Sprout, TrendingDown, TrendingUp } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { BONUS_KEYS, type EventBudget, type LifeChange, type LifeItem, type SavingsJar } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import { debtViews } from '../lib/commitments';
import { EVENT_IDEAS, INVEST_LABELS, eventChange, eventItemChange, eventViews } from '../lib/money-more';
import {
  DEPENDENT_DEDUCTION, INSURANCE_RATE, SELF_DEDUCTION, TAX_PAPERS, TET_PREP, TET_PREP_SHORT, WEEKDAY_NAMES, applyBonusPart, bonusChange, bonusView, checklistOf, compound, currentSettlement,
  financialFreedom, incomeTax, investExtras, isoDate, monthsFromNow, receiveBonus, taxCheckId, tetEvent, tetGifts, tetInfo, tetPrepId, toggleCheck, unreceiveBonus,
} from '../lib/money-long';

const big = (n: number) => Math.abs(n) >= 1e9 ? `${String(Math.round(n / 1e8) / 10).replace('.', ',')} tỷ` : Math.abs(n) >= 1e6 ? `${String(Math.round(n / 1e5) / 10).replace('.', ',')} tr` : vnd(n);
const pct = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',') + '%';
const Stat = ({ label, value, tone }: { label: string; value: string; tone?: 'up' | 'down' }) => <span data-tone={tone}><small>{label}</small><strong>{value}</strong></span>;
function useMoney(notify: (m: string) => void) {
  const space = useLifeSpace('money');
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  // Silent save for small tweaks (stepper, checkbox): only speak up when something goes wrong.
  const quiet = (changes: LifeChange[]) => { const r = space.apply(changes); if (!r.ok) notify(r.reason); return r.ok; };
  return { space, apply, quiet, items: space.items as readonly LifeItem[] };
}

// ===================== Tài sản → Đầu tư =====================
export function InvestExtras({ items, today }: { items: readonly LifeItem[]; today: string }) {
  const x = useMemo(() => investExtras(items, today), [items, today]);
  if (!x.count) return null;
  return <>
    {x.stale.length > 0 && <div className="ml-alert" role="status"><AlertCircle size={18} aria-hidden="true" /><div><strong>{x.stale.length === 1 ? 'Một khoản lâu chưa cập nhật giá trị' : `${x.stale.length} khoản lâu chưa cập nhật giá trị`}</strong>
      <ul>{x.stale.map(s => <li key={s.id}>{s.name}: lần cuối {isoDate(s.updated)} · {s.days} ngày trước</li>)}</ul>
      <small>Bấm “Cập nhật giá trị” ở từng khoản để tài sản ròng và phân bổ còn đúng. Sổ gửi tiết kiệm không cần cập nhật.</small></div></div>}
    <section className="records-card" aria-labelledby="ml-month-title">
      <h3 id="ml-month-title">{x.month.diff >= 0 ? <TrendingUp size={18} aria-hidden="true" /> : <TrendingDown size={18} aria-hidden="true" />}Biến động tháng này</h3>
      <div className="money-stats"><Stat label={`Ngày 1/${Number(today.slice(5, 7))}`} value={big(x.month.startValue)} /><Stat label="Hôm nay" value={big(x.month.currentValue)} /><Stat label="Chênh lệch" tone={x.month.diff < 0 ? 'down' : 'up'} value={`${x.month.diff > 0 ? '+' : x.month.diff < 0 ? '−' : ''}${big(Math.abs(x.month.diff))}`} /></div>
      <p className="life-caption">{x.month.diffPct !== null && x.month.diff ? `${x.month.diff > 0 ? 'Tăng' : 'Giảm'} ${pct(Math.abs(x.month.diffPct))} so với đầu tháng. ` : ''}Tính từ các mốc giá trị bạn đã ghi.{x.month.newThisMonth ? ` Có ${x.month.newThisMonth} khoản mới bắt đầu trong tháng nên chênh lệch gồm cả tiền gốc mới.` : ''}</p>
    </section>
    {x.allocation.length > 0 && <section className="records-card" aria-labelledby="ml-alloc-title">
      <h3 id="ml-alloc-title">Phân bổ theo loại</h3>
      <ul className="mi-bars ml-alloc" aria-label="Tỉ trọng từng loại">{x.allocation.map(a => <li key={a.kind} title={`${INVEST_LABELS[a.kind as keyof typeof INVEST_LABELS]}: ${vnd(a.value)} · ${a.count} khoản`}><span>{INVEST_LABELS[a.kind as keyof typeof INVEST_LABELS]}<em>{a.count} khoản · {big(a.value)}</em></span><i className="ledger-bar"><b style={{ width: a.pct + '%' }} /></i><small>{pct(a.pct)}</small></li>)}</ul>
      {x.concentrated && <p className="ml-note" role="status">{INVEST_LABELS[x.concentrated.kind as keyof typeof INVEST_LABELS]} đang chiếm {pct(x.concentrated.pct)} danh mục. Dồn nhiều vào một loại thì lên xuống cùng lúc; đây chỉ là nhận xét về tỉ trọng, không phải lời khuyên mua bán.</p>}
    </section>}
  </>;
}

// ===================== Tài sản → Tài sản ròng: tự do tài chính =====================
export function FreedomCard({ items, today }: { items: readonly LifeItem[]; today: string }) {
  const fi = useMemo(() => financialFreedom(items, today), [items, today]);
  return <section className="records-card ml-fi" aria-labelledby="ml-fi-title">
    <h3 id="ml-fi-title"><Sprout size={18} aria-hidden="true" />Mục tiêu tự do tài chính</h3>
    {fi ? <>
      <p className="ml-fi-hero">Cần khoảng <strong>{big(fi.target)}</strong></p>
      <p className="life-caption">Bằng 25 lần chi phí một năm ({big(fi.yearly)}), tính từ chi phí một ngày sống {vnd(fi.daily)} ({fi.basis}). Với mức này, rút khoảng 4% mỗi năm là đủ sống.</p>
      <i className="ledger-bar ml-fi-bar" role="progressbar" aria-label="Tiến độ tự do tài chính" aria-valuenow={Math.round(fi.pct)} aria-valuemin={0} aria-valuemax={100}><b style={{ width: Math.max(1, fi.pct) + '%' }} /></i>
      <div className="money-stats"><Stat label="Tài sản ròng" value={big(fi.net)} /><Stat label="Đã đạt" value={pct(fi.pct)} /><Stat label="Còn thiếu" value={big(fi.remaining)} /></div>
      <p className="life-caption">{fi.reached ? 'Tài sản ròng đã vượt mục tiêu.' : fi.years !== null ? `Với mức để dành trung bình ${vnd(fi.monthlySaving!)} mỗi tháng, cần khoảng ${String(fi.years).replace('.', ',')} năm (quanh năm ${fi.targetYear}), chưa tính lãi và lạm phát.` : 'Khi thu nhiều hơn chi đều đặn, app sẽ ước tính số năm cần thêm.'} Chỉ là tham khảo, không phải tư vấn tài chính.</p>
    </> : <p className="life-caption">Ghi chi tiêu trong Sổ chi tiêu ít nhất vài tuần để app tính chi phí sống thật và mục tiêu tự do tài chính của bạn.</p>}
  </section>;
}

// ===================== Tài sản → Lãi kép =====================
export function CompoundPanel() {
  const [f, setF] = useState({ principal: '10tr', monthly: '2tr', rate: '6', years: '10', goal: '' });
  const n = (s: string) => Number(s.replace(',', '.'));
  const principal = amountOf(f.principal) ?? 0, monthly = amountOf(f.monthly) ?? 0, rate = n(f.rate), years = Math.round(n(f.years)), goal = f.goal.trim() ? amountOf(f.goal) : null;
  const valid = Number.isFinite(rate) && rate >= 0 && rate <= 30 && years >= 1 && years <= 40 && (principal > 0 || monthly > 0);
  const c = useMemo(() => valid ? compound({ principal, monthly, ratePct: rate, years, goal }) : null, [valid, principal, monthly, rate, years, goal]);
  const today = dayKey(new Date());
  const top = c ? Math.max(1, ...c.rows.map(r => r.balance)) : 1;
  return <section className="records-card ml-compound" aria-labelledby="ml-compound-title">
    <h3 id="ml-compound-title"><Sparkles size={18} aria-hidden="true" />Mô phỏng lãi kép</h3>
    <div className="records-two"><label>Tiền ban đầu<input inputMode="text" value={f.principal} onChange={e => setF({ ...f, principal: e.target.value })} /></label><label>Góp thêm mỗi tháng<input inputMode="text" value={f.monthly} onChange={e => setF({ ...f, monthly: e.target.value })} /></label></div>
    <div className="records-two"><label>Lãi suất %/năm<input inputMode="decimal" value={f.rate} onChange={e => setF({ ...f, rate: e.target.value })} /></label><label>Số năm (1–40)<input inputMode="numeric" value={f.years} onChange={e => setF({ ...f, years: e.target.value })} /></label></div>
    <label>Mốc muốn chạm (tuỳ chọn)<input inputMode="text" value={f.goal} placeholder="500tr" onChange={e => setF({ ...f, goal: e.target.value })} /></label>
    {!c ? <p className="habits-error" role="alert">Nhập lãi suất 0–30%, số năm 1–40 và ít nhất một khoản tiền.</p> : <>
      <div className="money-stats"><Stat label={`Sau ${years} năm`} value={big(c.final)} /><Stat label="Tiền gốc đã góp" value={big(c.contributed)} /><Stat label="Tiền lãi" tone="up" value={big(c.interest)} /></div>
      {goal ? <p className="ml-note">{c.goalMonth === 0 ? 'Số tiền ban đầu đã đạt mốc.' : c.goalMonth !== null ? `Chạm mốc ${big(goal)} sau ${Math.floor(c.goalMonth / 12) ? `${Math.floor(c.goalMonth / 12)} năm ` : ''}${c.goalMonth % 12 ? `${c.goalMonth % 12} tháng` : ''} (khoảng tháng ${monthsFromNow(today, c.goalMonth)}).` : `Chưa chạm mốc ${big(goal)} trong ${years} năm. Thử góp thêm mỗi tháng, kéo dài thời gian hoặc hạ mốc.`}</p> : null}
      <div className="mi-legend" aria-hidden="true"><span data-series="now">Tiền góp</span><span data-series="prev">Tiền lãi</span></div>
      <div className="ml-years" role="img" aria-label={`Số dư theo năm, cuối kỳ ${vnd(c.final)}`} style={{ gridTemplateColumns: `repeat(${c.rows.length}, 1fr)` }}>{c.rows.map(r => <div key={r.year} title={`Năm ${r.year}: ${vnd(r.balance)} (góp ${vnd(r.contributed)}, lãi ${vnd(r.interest)})`}>
        <span><b data-series="prev" style={{ height: Math.max(0, r.interest) / top * 100 + '%' }} /><b data-series="now" style={{ height: Math.min(r.balance, r.contributed) / top * 100 + '%' }} /></span>{(c.rows.length <= 12 || r.year % 5 === 0 || r.year === 1) && <small>{r.year}</small>}
      </div>)}</div>
      <details className="life-details mi-table"><summary>Xem dạng bảng</summary><table><thead><tr><th>Năm</th><th>Số dư</th><th>Đã góp</th><th>Lãi</th></tr></thead><tbody>{c.rows.map(r => <tr key={r.year}><td>{r.year}</td><td>{vnd(r.balance)}</td><td>{vnd(r.contributed)}</td><td>{vnd(r.interest)}</td></tr>)}</tbody></table></details>
    </>}
    <p className="life-caption">Lãi gộp hằng tháng, khoản góp thêm vào cuối mỗi tháng, giả định lãi suất không đổi. Đây là phép tính minh hoạ, không phải cam kết lợi nhuận. Không lưu lại.</p>
  </section>;
}

// ===================== Ví → Thuế TNCN =====================
export function TaxWorkspace({ notify }: { notify: (m: string) => void }) {
  const { space, quiet, items } = useMoney(notify);
  const today = dayKey(new Date());
  const [f, setF] = useState({ gross: '', dependents: '0', auto: true, insurance: '' });
  const gross = amountOf(f.gross) ?? 0, dependents = Math.max(0, Math.min(9, Math.round(Number(f.dependents) || 0)));
  const insurance = f.auto ? Math.round(gross * INSURANCE_RATE / 100) : amountOf(f.insurance) ?? 0;
  const t = gross ? incomeTax({ gross, dependents, insurance }) : null;
  const s = currentSettlement(today), checkId = taxCheckId(s.taxYear);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const done = checklistOf(items, checkId);
  return <section className="life-records money-more ml-tax" aria-label="Thuế thu nhập cá nhân">
    <section className="records-card" aria-labelledby="ml-tax-title">
      <h3 id="ml-tax-title"><Receipt size={18} aria-hidden="true" />Ước tính thuế từ tiền lương mỗi tháng</h3>
      <label>Thu nhập trước thuế mỗi tháng<input inputMode="text" value={f.gross} placeholder="25tr" onChange={e => setF({ ...f, gross: e.target.value })} /></label>
      {gross > 0 && <p className="life-caption">= {vnd(gross)}</p>}
      <label>Số người phụ thuộc đã đăng ký<input inputMode="numeric" value={f.dependents} onChange={e => setF({ ...f, dependents: e.target.value.replace(/\D/g, '').slice(0, 1) })} /></label>
      <label className="commit-check"><input type="checkbox" checked={f.auto} onChange={e => setF({ ...f, auto: e.target.checked })} />Bảo hiểm bắt buộc tính {String(INSURANCE_RATE).replace('.', ',')}% thu nhập</label>
      {!f.auto && <label>Bảo hiểm bắt buộc trên phiếu lương<input inputMode="text" value={f.insurance} placeholder="2tr6" onChange={e => setF({ ...f, insurance: e.target.value })} /></label>}
      {t ? <>
        <div className="money-stats"><Stat label="Thuế mỗi tháng" value={vnd(t.tax)} /><Stat label="Thực nhận" tone="up" value={vnd(t.net)} /><Stat label="Thuế suất thực" value={pct(t.effective)} /></div>
        <ul className="records-plain money-break">
          <li><span>Thu nhập</span><b>{vnd(t.gross)}</b></li>
          <li data-minus><span>Bảo hiểm bắt buộc</span><b>− {vnd(t.insurance)}</b></li>
          <li data-minus><span>Giảm trừ bản thân</span><b>− {vnd(SELF_DEDUCTION)}</b></li>
          {dependents > 0 && <li data-minus><span>Người phụ thuộc ({dependents} × {vnd(DEPENDENT_DEDUCTION)})</span><b>− {vnd(dependents * DEPENDENT_DEDUCTION)}</b></li>}
          <li><span><strong>Thu nhập tính thuế</strong></span><b>{vnd(t.taxable)}</b></li>
        </ul>
        <ul className="mi-rows ml-brackets">{t.rows.map(r => <li key={r.step} data-zero={!r.part || undefined}><span><strong>Bậc {r.step} · {r.rate}%</strong><small>{r.to === Infinity ? `Trên ${big(r.from)}` : `${r.from ? `Trên ${big(r.from)} đến` : 'Đến'} ${big(r.to)}`}{r.part ? ` · phần chịu ${vnd(r.part)}` : ''}</small></span><em className="mi-delta">{vnd(r.amount)}</em></li>)}</ul>
        <p className="life-caption">Cả năm (12 tháng như nhau, chưa gồm thưởng): thuế khoảng {vnd(t.taxYear)}, thực nhận {vnd(t.netYear)}. Bảo hiểm bắt buộc có mức trần; lương cao thì nhập đúng số trên phiếu lương.</p>
      </> : <p className="life-caption">Nhập thu nhập trước thuế để xem thuế từng bậc. Thu nhập tính thuế bằng thu nhập trừ bảo hiểm bắt buộc, giảm trừ bản thân {big(SELF_DEDUCTION)}/tháng và {big(DEPENDENT_DEDUCTION)}/tháng cho mỗi người phụ thuộc.</p>}
    </section>

    <section className="records-card" aria-labelledby="ml-settle-title">
      <h3 id="ml-settle-title"><CalendarClock size={18} aria-hidden="true" />Quyết toán thuế năm {s.taxYear}</h3>
      <ul className="mi-rows">
        <li><span><strong>Nơi trả lương quyết toán thay (uỷ quyền)</strong><small>Hạn của công ty: {isoDate(s.company.actual)}</small></span><em className="mi-pace" data-pace={s.companyDays < 0 ? 'behind' : s.companyDays <= 30 ? 'ahead' : 'onpace'}>{s.companyDays < 0 ? 'Đã qua' : s.companyDays === 0 ? 'Hôm nay' : `Còn ${s.companyDays} ngày`}</em></li>
        <li><span><strong>Tự quyết toán</strong><small>Hạn {isoDate(s.self.legal)}{s.self.moved ? `, trùng ngày nghỉ nên lùi sang ${WEEKDAY_NAMES[(new Date(s.self.actual + 'T00:00:00Z').getUTCDay() + 6) % 7].toLowerCase()} ${isoDate(s.self.actual)} (dự kiến)` : ''}</small></span><em className="mi-pace" data-pace={s.selfDays <= 30 ? 'ahead' : 'onpace'}>{s.selfDays === 0 ? 'Hôm nay' : `Còn ${s.selfDays} ngày`}</em></li>
      </ul>
      <p className="life-caption">Thường thì chỉ nhận lương ở một nơi có thể uỷ quyền cho nơi đó quyết toán thay. Có thu nhập từ nhiều nơi, hoặc muốn tự đề nghị hoàn thuế nộp thừa, thì tự quyết toán (qua eTax Mobile hoặc Cổng dịch vụ công). Chưa chắc thì hỏi phòng nhân sự hay cơ quan thuế.</p>
      <h4 className="ledger-subhead">Giấy tờ cần chuẩn bị · {TAX_PAPERS.filter(([k]) => done.includes(k)).length}/{TAX_PAPERS.length}</h4>
      <ul className="ml-checks">{TAX_PAPERS.map(([k, label]) => <li key={k}><label className="commit-check"><input type="checkbox" checked={done.includes(k)} onChange={() => quiet([toggleCheck(items, checkId, 'taxcheck', k)])} />{label}</label></li>)}</ul>
    </section>
    <p className="life-caption ml-source">Theo Luật Thuế thu nhập cá nhân số 109/2025/QH15 (biểu thuế 5 bậc), Nghị quyết 110/2025/UBTVQH15 (giảm trừ gia cảnh) áp dụng từ kỳ tính thuế 2026, và Nghị định 252/2026/NĐ-CP (thời hạn nộp hồ sơ). Đây là ước tính tham khảo, không thay tư vấn thuế; hãy đối chiếu với cơ quan thuế trước khi nộp.</p>
    <LifeSyncCard space={space} what="sổ tiền" stored="Danh sách giấy tờ quyết toán đã chuẩn bị cùng sổ tiền trong Ví. Số liệu ước tính thuế không được lưu." notify={notify} />
  </section>;
}

// ===================== Ví → Trung tâm Tết =====================
type BonusDialog = { kind: 'receive'; amount: string; day: string; error: string } | { kind: 'apply'; key: 'savings' | 'debt'; target: string; error: string };
export function TetWorkspace({ notify, onOpen }: { notify: (m: string) => void; onOpen: (tool: string) => void }) {
  const { space, apply, quiet, items } = useMoney(notify);
  const people = useLifeSpace('people');
  const today = dayKey(new Date());
  const tet = tetInfo(today)!;
  const [dialog, setDialog] = useState<BonusDialog | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const b = bonusView(items, today, tet.lunarYear), plan = b.plan;
  const prepId = tetPrepId(tet.lunarYear), prepDone = checklistOf(items, prepId);
  const ev = tetEvent(items, tet.lunarYear), evView = ev ? eventViews(items, today).find(e => e.id === ev.id) ?? null : null;
  const gifts = people.ready ? tetGifts(people.items, tet.lunarYear) : null;
  const jars = items.filter(i => i.kind === 'jar').map(i => ({ id: i.id, jar: i.data as unknown as SavingsJar }));
  const debts = debtViews(items, today).filter(d => d.debt.kind === 'owe' && !d.done);
  const setPlan = (patch: Partial<typeof plan>) => quiet([bonusChange(tet.lunarYear, { ...plan, ...patch })]);
  const step = (key: typeof BONUS_KEYS[number], d: number) => setPlan({ shares: { ...plan.shares, [key]: Math.max(0, Math.min(100, plan.shares[key] + d)) } });
  const createBudget = () => {
    const lines = EVENT_IDEAS.find(([n]) => n === 'Tết')?.[1] ?? [];
    const e = eventChange(null, { name: `Tết ${tet.name}`, eventDate: tet.day, note: '', closed: false } as EventBudget);
    if (apply([e, ...lines.map((name, i) => eventItemChange(e.id, null, { name, planned: 0, sort: i }))], 'Đã tạo ngân sách Tết. Mở Sự kiện để đặt số dự kiến cho từng mục.') && !prepDone.includes('ngan-sach')) quiet([toggleCheck(items, prepId, 'tetprep', 'ngan-sach')]);
  };
  const runApply = (key: typeof BONUS_KEYS[number], target: string | null) => {
    const r = applyBonusPart(items, today, tet.lunarYear, key, target);
    if (!r.ok) { if (dialog) setDialog({ ...(dialog as Extract<BonusDialog, { kind: 'apply' }>), error: r.reason }); else notify(r.reason); return; }
    if (apply(r.changes, key === 'savings' ? `Đã cộng ${vnd(r.amount)} vào hũ.` : key === 'debt' ? `Đã ghi trả nợ ${vnd(r.amount)}.` : 'Đã đánh dấu phần này.')) setDialog(null);
  };
  const saveReceive = () => {
    if (dialog?.kind !== 'receive') return;
    const amount = amountOf(dialog.amount);
    if (!amount || !dialog.day) { setDialog({ ...dialog, error: 'Ghi số thưởng thật đã nhận và ngày nhận.' }); return; }
    const c = receiveBonus(tet.lunarYear, plan, amount, dialog.day);
    if (typeof c === 'string') { setDialog({ ...dialog, error: c }); return; }
    if (apply([c], `Đã chốt thưởng ${vnd(amount)}.`)) setDialog(null);
  };
  const countdown = tet.during ? (tet.days === 0 ? 'Mùng 1 Tết' : `Mùng ${1 - tet.days} Tết`) : tet.days === 1 ? 'Ngày mai là Tết' : `Còn ${tet.days} ngày`;

  return <section className="life-records money-more ml-tet" aria-label="Trung tâm Tết">
    <div className="records-card ml-tet-hero"><PartyPopper size={24} aria-hidden="true" /><div>
      <small>TẾT {tet.name.toUpperCase()} {tet.lunarYear}</small><strong>{countdown}</strong>
      <span>{WEEKDAY_NAMES[tet.weekday]} {isoDate(tet.day)} · giao thừa tối {isoDate(tet.eve)}</span>
    </div></div>
    {tet.official ? <p className="life-caption">Cán bộ, công chức, viên chức nghỉ Tết từ {isoDate(tet.official.from)} đến {isoDate(tet.official.to)} ({tet.official.days} ngày liên tục), theo {tet.official.source}. Doanh nghiệp được chọn phương án riêng, hỏi công ty bạn.</p>
      : <p className="life-caption">Lịch nghỉ Tết chính thức năm này chưa có trong app.</p>}

    <section className="records-card ml-bonus" aria-labelledby="ml-bonus-title">
      <h3 id="ml-bonus-title"><Landmark size={18} aria-hidden="true" />Lương tháng 13 & thưởng Tết</h3>
      {plan.received !== null ? <p className="ml-note">Đã nhận <strong>{vnd(plan.received)}</strong> ngày {isoDate(plan.receivedOn!)}.{!Object.keys(plan.applied).length && <> <button type="button" className="life-text-button" onClick={() => { const c = unreceiveBonus(tet.lunarYear, plan); if (typeof c === 'string') notify(c); else apply([c], 'Đã bỏ chốt.'); }}>Bỏ chốt</button></>}</p> : <>
        <div className="ml-stepper"><span><small>Thưởng dự kiến</small><strong>{String(plan.months).replace('.', ',')} tháng lương</strong></span>
          <button type="button" aria-label="Bớt 0,25 tháng" disabled={plan.months <= 0} onClick={() => setPlan({ months: Math.max(0, plan.months - 0.25) })}><Minus size={16} /></button>
          <button type="button" aria-label="Thêm 0,25 tháng" disabled={plan.months >= 5} onClick={() => setPlan({ months: Math.min(5, plan.months + 0.25) })}><Plus size={16} /></button></div>
        <p className="life-caption">{b.salary ? `Lương trung bình ${b.salary.months} tháng gần nhất có ghi lương: ${vnd(b.salary.average)}. Thưởng dự kiến khoảng ${vnd(b.expected!)}.` : 'Ghi khoản thu nguồn “Lương” trong Sổ chi tiêu để app ước tính thưởng; hoặc chốt ngay số thưởng thật khi nhận.'}</p>
      </>}
      <ul className="ml-parts">{b.parts.map(p => <li key={p.key} data-applied={!!p.applied || undefined}>
        <div><strong>{p.label}</strong><small>{vnd(p.amount)}{p.applied ? ` · ${p.key === 'savings' ? `đã cộng vào ${p.applied.target}` : p.key === 'debt' ? `đã trả ${vnd(p.applied.amount)} cho ${p.applied.target}` : 'đã phân bổ'} ngày ${isoDate(p.applied.day)}` : ''}</small></div>
        {p.applied ? <Check size={18} aria-label="Đã áp dụng" /> : <span className="ml-share">
          <button type="button" aria-label={`Bớt 5% ${p.label}`} disabled={p.share <= 0} onClick={() => step(p.key, -5)}><Minus size={14} /></button><b>{p.share}%</b><button type="button" aria-label={`Thêm 5% ${p.label}`} disabled={p.share >= 100} onClick={() => step(p.key, 5)}><Plus size={14} /></button>
        </span>}
        {!p.applied && plan.received !== null && p.amount > 0 && <button type="button" className="life-text-button" onClick={() => p.key === 'savings' || p.key === 'debt' ? setDialog({ kind: 'apply', key: p.key, target: '', error: '' }) : runApply(p.key, null)}>{p.key === 'savings' ? 'Cộng vào hũ' : p.key === 'debt' ? 'Ghi trả nợ' : 'Đánh dấu đã chia'}</button>}
      </li>)}</ul>
      <p className="ml-share-total" data-over={b.shareTotal > 100 || undefined}>{b.shareTotal === 100 ? 'Đã chia đủ 100%.' : b.shareTotal > 100 ? `Đang chia ${b.shareTotal}%, vượt 100%. Bớt một phần nhé.` : `Còn ${b.unallocated}% chưa chia.`}</p>
      {plan.received === null && <button type="button" className="life-primary" onClick={() => setDialog({ kind: 'receive', amount: b.expected ? String(b.expected) : '', day: today, error: '' })}>Đã nhận thưởng</button>}
    </section>

    <section className="records-card" aria-labelledby="ml-tetbudget-title">
      <h3 id="ml-tetbudget-title"><Receipt size={18} aria-hidden="true" />Ngân sách Tết</h3>
      {evView ? <>
        <div className="money-stats"><Stat label="Dự kiến" value={big(evView.planned)} /><Stat label="Đã chi" value={big(evView.spent)} /><Stat label={evView.left < 0 ? 'Vượt' : 'Còn lại'} tone={evView.left < 0 ? 'down' : undefined} value={big(Math.abs(evView.left))} /></div>
        {evView.planned > 0 && <i className="ledger-bar" data-limit><b data-over={evView.spent > evView.planned || undefined} style={{ width: Math.min(100, Math.round(evView.spent / evView.planned * 100)) + '%' }} /></i>}
        <button type="button" className="life-text-button" onClick={() => onOpen('event')}>Mở “{evView.ev.name}” trong Sự kiện</button>
      </> : <><p className="life-caption">Chia sẵn quà biếu, lì xì, đồ ăn Tết, về quê, sắm sửa; gắn các khoản chi để biết còn bao nhiêu.</p><button type="button" className="life-secondary" onClick={createBudget}><Plus size={16} aria-hidden="true" />Tạo ngân sách Tết</button></>}
    </section>

    <section className="records-card" aria-labelledby="ml-gifts-title">
      <h3 id="ml-gifts-title"><Gift size={18} aria-hidden="true" />Quà Tết</h3>
      {gifts?.total ? <><p className="ml-note">Đã mua hoặc tặng <strong>{gifts.done}/{gifts.total}</strong> món · đã chi {vnd(gifts.actual)}{gifts.budget ? ` / dự kiến ${vnd(gifts.budget)}` : ''}.</p><i className="ledger-bar"><b style={{ width: Math.round(gifts.done / gifts.total * 100) + '%' }} /></i></>
        : <p className="life-caption">Chưa có quà nào cho mùa Tết này. Ghi quà trong Sổ quà ở mục Mọi người (dịp có chữ “Tết” hoặc ngày từ 1/12 tới 28/2) để thấy tiến độ ở đây.</p>}
    </section>

    <section className="records-card" aria-labelledby="ml-prep-title">
      <h3 id="ml-prep-title"><Check size={18} aria-hidden="true" />Việc chuẩn bị · {TET_PREP.filter(([k]) => prepDone.includes(k)).length}/{TET_PREP.length}</h3>
      <ul className="ml-checks">{TET_PREP.map(([k, label]) => <li key={k}><label className="commit-check"><input type="checkbox" checked={prepDone.includes(k)} onChange={() => quiet([toggleCheck(items, prepId, 'tetprep', k)])} />{label}</label></li>)}</ul>
    </section>
    <LifeSyncCard space={space} what="sổ tiền" stored="Kế hoạch thưởng Tết và việc chuẩn bị Tết, cùng sổ tiền trong Ví." notify={notify} />

    {dialog?.kind === 'receive' && <LifeDialog title="Thưởng đã nhận" onClose={() => setDialog(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setDialog(null)}>Huỷ</button><button type="button" className="life-primary" onClick={saveReceive}>Chốt số này</button></div>}>
      <label>Số thưởng thật đã nhận<input inputMode="text" value={dialog.amount} onChange={e => setDialog({ ...dialog, amount: e.target.value, error: '' })} /></label>
      {amountOf(dialog.amount) !== null && <p className="life-caption">= {vnd(amountOf(dialog.amount)!)}</p>}
      <label>Ngày nhận<input type="date" value={dialog.day} max={today} onChange={e => setDialog({ ...dialog, day: e.target.value })} /></label>
      <p className="life-caption">Từ đây các phần được tính trên số thật này. Ghi khoản thu vào Sổ chi tiêu riêng nếu bạn muốn nó vào báo cáo thu nhập.</p>
      {dialog.error && <p className="habits-error" role="alert">{dialog.error}</p>}
    </LifeDialog>}
    {dialog?.kind === 'apply' && <LifeDialog title={dialog.key === 'savings' ? 'Cộng vào hũ tiết kiệm' : 'Ghi trả nợ'} onClose={() => setDialog(null)} className="habits-sheet" footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setDialog(null)}>Huỷ</button><button type="button" className="life-primary" disabled={!dialog.target} onClick={() => runApply(dialog.key, dialog.target)}>Áp dụng</button></div>}>
      {dialog.key === 'savings' ? (jars.length ? <label>Chọn hũ<select value={dialog.target} onChange={e => setDialog({ ...dialog, target: e.target.value, error: '' })}><option value="">Chọn…</option>{jars.map(j => <option key={j.id} value={j.id}>{j.jar.name} · đang có {vnd(j.jar.saved)}</option>)}</select></label> : <p className="life-caption">Chưa có hũ tiết kiệm nào. Tạo hũ trong Quỹ nhỏ trước.</p>)
        : (debts.length ? <label>Chọn khoản nợ<select value={dialog.target} onChange={e => setDialog({ ...dialog, target: e.target.value, error: '' })}><option value="">Chọn…</option>{debts.map(d => <option key={d.id} value={d.id}>{d.debt.title} · còn {vnd(d.remaining)}</option>)}</select></label> : <p className="life-caption">Không có khoản nợ nào đang trả.</p>)}
      <p className="life-caption">Mỗi phần chỉ áp dụng một lần. Trả nợ không ghi quá số còn nợ.</p>
      {dialog.error && <p className="habits-error" role="alert">{dialog.error}</p>}
    </LifeDialog>}
  </section>;
}

// Thẻ nhỏ ở trang chủ Ví khi còn 90 ngày tới Tết hoặc đang Tết.
// Tờ lịch đếm ngày, kèm đúng danh sách việc chuẩn bị người dùng đang tích trong Trung tâm Tết.
export function TetHomeCard({ onOpen }: { onOpen: () => void }) {
  const money = useLifeSpace('money'), today = dayKey(new Date()), tet = tetInfo(today);
  if (!tet || !tet.season) return null;
  const done = money.ready ? checklistOf(money.items, tetPrepId(tet.lunarYear)) : [], left = TET_PREP.filter(([key]) => !done.includes(key)), count = TET_PREP.length - left.length, next = left.length ? TET_PREP_SHORT[left[0]![0]] : '';
  const first = `Mùng 1 là ${WEEKDAY_NAMES[tet.weekday]} ${Number(tet.day.slice(8))}/${Number(tet.day.slice(5, 7))}/${tet.day.slice(0, 4)}`;
  return <button type="button" className="wh-tet" onClick={onOpen}>
    <TetBlossom />
    <span className="wh-tet-sheet">{tet.during ? <><small>Mùng</small><b>{1 - tet.days}</b><small>Tết</small></> : <><small>Còn</small><b>{tet.days}</b><small>ngày</small></>}</span>
    <span className="wh-tet-text"><strong>Tết {tet.name}</strong><span>{first}</span>
      {tet.during ? <span>Thưởng Tết, ngân sách và quà</span> : <>
        <span className="wh-tet-steps" aria-hidden="true">{TET_PREP.map(([key], i) => <i key={key} data-done={i < count || undefined} />)}</span>
        {left.length ? <><span>Đã chuẩn bị {count}/{TET_PREP.length} việc</span><span>Tiếp theo: {next.charAt(0).toLocaleLowerCase('vi-VN') + next.slice(1)}</span></> : <span>Đã xong cả {TET_PREP.length} việc chuẩn bị</span>}</>}</span>
    <ChevronRight className="wh-tet-go" size={20} aria-hidden="true" />
  </button>;
}
// Cành mai vẽ tay ở góc thẻ.
const PETALS = [0, 72, 144, 216, 288];
const Blossom = ({ x, y, r, turn = 0 }: { x: number; y: number; r: number; turn?: number }) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${r / 10})`}>
  {PETALS.map(a => <path key={a} transform={`rotate(${a})`} d="M0 -1.5C-4.6 -4 -4.4 -10 0 -10.4C4.4 -10 4.6 -4 0 -1.5Z" fill="#F9CB45" />)}
  {PETALS.map(a => <circle key={a} transform={`rotate(${a + 36})`} cx="0" cy="-3.6" r=".8" fill="#A8451C" />)}<circle r="1.7" fill="#E08A1E" />
</g>;
const TetBlossom = () => <svg className="wh-tet-art" viewBox="0 0 132 84" fill="none" aria-hidden="true" focusable="false">
  <path d="M134 -2C116 10 104 14 88 14C70 14 60 22 46 34M104 12C98 26 92 34 80 44M70 17C64 10 58 6 48 4" stroke="#7E150F" strokeWidth="3" strokeLinecap="round" />
  <Blossom x={92} y={18} r={13} turn={12} /><Blossom x={64} y={24} r={10} turn={40} /><Blossom x={80} y={46} r={11} turn={-14} /><Blossom x={116} y={8} r={9} turn={30} />
  <circle cx="46" cy="35" r="3.4" fill="#F9CB45" /><circle cx="48" cy="4" r="3" fill="#F9CB45" />
</svg>;

'use client';
// Giai đoạn 10.2 · Ví → Chia tiền nhóm: lưu nhóm ở ghép, đi chơi, liên hoan; ghi khoản chi chung,
// xem ai còn nợ ai và cách trả ít lần nhất; ghi lại mỗi lần trả để cả nhóm về cân bằng.
import { useState } from 'react';
import { ArrowRight, Check, ChevronLeft, Plus, Users } from 'lucide-react';
import { PanelActions, PanelAmount, PanelCategory, PanelChecks, PanelDay, PanelGroup, PanelPick, PanelSwitch, PanelText, WalletPanel } from './wallet-panel';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { SPLIT_KINDS, type Expense, type LifeChange, type LifeItem, type SplitGroup } from '../lib/life-spaces';
import { amountOf, vnd } from '../lib/ledger';
import { dayKey } from '../lib/habits';
import { linePicture, type PictureId } from '../lib/wallet-picture';
import { SETTLE_EPSILON, SPLIT_KIND_LABELS, addGroupExpense, canSaveMembers, deleteGroup, groupChange, groupViews, parseMembers, removeGroupExpense, settleChange, shares, type GroupView } from '../lib/split-groups';

const shortDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
type GroupForm = { id: string | null; name: string; kind: SplitGroup['kind']; me: string; others: string; note: string; error: string };
type ExpForm = { title: string; amount: string; day: string; payer: string; participants: string[]; logMine: boolean; category: Expense['category']; error: string };
const KIND_PICTURES: Record<SplitGroup['kind'], PictureId> = { house: 'home', trip: 'trip', party: 'meal', custom: 'friends' };
const status = (v: GroupView) => v.settled ? { tone: 'done', text: 'Đã cân bằng' } : !v.expenses.length ? { tone: 'later', text: 'Chưa có khoản chi' } : v.myBalance > SETTLE_EPSILON ? { tone: 'later', text: `Bạn được nhận ${vnd(v.myBalance)}` } : v.myBalance < -SETTLE_EPSILON ? { tone: 'soon', text: `Bạn cần trả ${vnd(-v.myBalance)}` } : { tone: 'done', text: 'Phần bạn đã xong' };

export function SplitGroupWorkspace({ notify }: { notify: (m: string) => void }) {
  const space = useLifeSpace('money');
  const items = space.items as readonly LifeItem[];
  const apply = (changes: LifeChange[], done: string) => { const r = space.apply(changes); notify(r.ok ? done : r.reason); return r.ok; };
  const today = dayKey(new Date());
  const [openId, setOpenId] = useState<string | null>(null);
  const [form, setForm] = useState<GroupForm | null>(null);
  const [exp, setExp] = useState<ExpForm | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  if (!space.ready) return <p role="status">Đang mở…</p>;
  const groups = groupViews(items), open = groups.find(g => g.id === openId) ?? null;

  const saveGroup = () => {
    if (!form) return;
    const me = form.me.trim() || 'Mình', members = parseMembers(form.others, me);
    if (!form.name.trim()) { setForm({ ...form, error: 'Đặt tên cho nhóm.' }); return; }
    if (members.length < 2) { setForm({ ...form, error: 'Thêm ít nhất một người nữa.' }); return; }
    if (members.length > 12) { setForm({ ...form, error: 'Một nhóm tối đa 12 người.' }); return; }
    const before = form.id ? groups.find(g => g.id === form.id) ?? null : null, block = canSaveMembers(before, members);
    if (block) { setForm({ ...form, error: block }); return; }
    const change = groupChange(form.id, { name: form.name.trim(), kind: form.kind, members, me: members[0]!, note: form.note.trim() });
    if (apply([change], form.id ? 'Đã lưu nhóm.' : 'Đã tạo nhóm. Ghi khoản chi chung đầu tiên nhé.')) { setForm(null); setOpenId(change.id); }
  };
  const saveExp = () => {
    if (!exp || !open) return;
    const amount = amountOf(exp.amount);
    if (!exp.title.trim() || !amount || !exp.day) { setExp({ ...exp, error: 'Ghi nội dung, số tiền và ngày.' }); return; }
    if (!exp.participants.length) { setExp({ ...exp, error: 'Chọn ít nhất một người chia phần.' }); return; }
    if (apply(addGroupExpense(open, exp.day, { title: exp.title, amount, payer: exp.payer, participants: exp.participants, logMine: exp.logMine, category: exp.category }), `Đã ghi ${vnd(amount)}.`)) setExp(null);
  };
  const newExp = (v: GroupView): ExpForm => ({ title: '', amount: '', day: today, payer: v.group.me, participants: [...v.group.members], logMine: true, category: v.group.kind === 'house' ? 'Nhà ở' : 'Ăn uống', error: '' });
  const myPart = exp && open ? shares(amountOf(exp.amount) ?? 0, exp.participants).find(([p]) => p === open.group.me)?.[1] ?? 0 : 0;

  return <section className="life-records money-more split-groups" aria-label="Chia tiền nhóm">
    {!open ? <>
      <ul className="commit-list">{groups.map(g => { const st = status(g); return <li key={g.id} data-done={g.settled || undefined}><button type="button" className="commit-main" onClick={() => setOpenId(g.id)}>
        <span><strong>{g.group.name}</strong><small>{SPLIT_KIND_LABELS[g.group.kind]} · {g.group.members.length} người · chi chung {vnd(g.total)}</small></span>
        <span className="due-chip" data-tone={st.tone}>{st.text}</span></button></li>; })}</ul>
      {!groups.length && <p className="commit-empty">Ở ghép, đi chơi, liên hoan… Ghi ai trả gì, app tính ai còn nợ ai và gợi ý cách trả ít lần nhất. Khác với Chia tiền (tính một hoá đơn rồi thôi), nhóm được lưu lại tới khi cân bằng.</p>}
      <button type="button" className="life-primary commit-add" onClick={() => setForm({ id: null, name: '', kind: 'house', me: 'Mình', others: '', note: '', error: '' })}><Plus size={17} aria-hidden="true" />Tạo nhóm</button>
    </> : <>
      <button type="button" className="life-text-button event-back" onClick={() => { setOpenId(null); setConfirm(null); }}><ChevronLeft size={16} aria-hidden="true" />Tất cả nhóm</button>
      <div className="records-card mm-hero"><Users size={22} aria-hidden="true" /><div className="money-stats">
        <span><small>Chi chung</small><strong>{vnd(open.total)}</strong></span>
        <span><small>Phần của bạn</small><strong>{vnd(open.myShare)}</strong></span>
        <span data-tone={open.myBalance < -SETTLE_EPSILON ? 'down' : 'up'}><small>{open.myBalance < -SETTLE_EPSILON ? 'Bạn cần trả' : 'Bạn được nhận'}</small><strong>{vnd(Math.abs(Math.abs(open.myBalance) < SETTLE_EPSILON ? 0 : open.myBalance))}</strong></span>
      </div></div>
      <h3 className="records-subhead">{open.group.name}</h3>
      <h4 className="ledger-subhead">Số dư từng người</h4>
      <ul className="mi-rows split-balances">{open.balances.map(b => <li key={b.name}><span><strong>{b.name}{b.name === open.group.me ? ' (bạn)' : ''}</strong><small>{Math.abs(b.balance) < SETTLE_EPSILON ? 'Đã cân bằng' : b.balance > 0 ? 'Được nhận lại' : 'Còn phải trả'}</small></span><em className="mi-delta" data-up={b.balance < -SETTLE_EPSILON || undefined}>{Math.abs(b.balance) < SETTLE_EPSILON ? '0 ₫' : `${b.balance > 0 ? '+' : '−'}${vnd(Math.abs(b.balance))}`}</em></li>)}</ul>
      {open.transfers.length > 0 ? <>
        <h4 className="ledger-subhead">Cách trả ít lần nhất</h4>
        <ul className="split-transfers">{open.transfers.map(t => <li key={t.from + t.to}><span><strong>{t.from}</strong><ArrowRight size={15} aria-label="trả cho" /><strong>{t.to}</strong></span><b>{vnd(t.amount)}</b>
          <button type="button" className="life-secondary" onClick={() => apply([settleChange(open.id, today, t.from, t.to, t.amount)], `Đã ghi ${t.from} trả ${t.to} ${vnd(t.amount)}.`)}><Check size={15} aria-hidden="true" />Đã trả</button></li>)}</ul>
      </> : open.expenses.length > 0 && <p className="ml-note" role="status">Cả nhóm đã cân bằng, không ai nợ ai.</p>}
      <button type="button" className="life-primary commit-add" onClick={() => setExp(newExp(open))}><Plus size={17} aria-hidden="true" />Ghi khoản chi chung</button>
      {open.expenses.length > 0 && <><h4 className="ledger-subhead">Khoản chi chung · {open.expenses.length}</h4>
        <ul className="records-plain event-expenses">{open.expenses.map(e => <li key={e.id}><span><strong>{e.data.title}</strong><small>{shortDate(e.day!)} · {e.data.payer} trả · chia {e.data.participants.length === open.group.members.length ? 'cả nhóm' : e.data.participants.join(', ')}{e.data.expenseId ? ' · đã ghi phần mình vào sổ' : ''}</small></span><b>{vnd(e.data.amount)}</b>
          {confirm === e.id ? <button type="button" className="life-text-button danger" onClick={() => { if (apply(removeGroupExpense(e), e.data.expenseId ? 'Đã xoá khoản này và phần đã ghi vào Sổ chi tiêu.' : 'Đã xoá khoản này.')) setConfirm(null); }}>Chắc chắn xoá</button>
            : <button type="button" className="life-text-button" onClick={() => setConfirm(e.id)}>Xoá</button>}</li>)}</ul></>}
      {open.settles.length > 0 && <details className="life-details mi-table"><summary>Các lần đã trả · {open.settles.length}</summary><ul className="records-plain">{open.settles.map(s => <li key={s.id}><span><strong>{s.data.from} → {s.data.to}</strong><small>{shortDate(s.day!)}</small></span><b>{vnd(s.data.amount)}</b>
        <button type="button" className="life-text-button" onClick={() => apply([{ id: s.id, deleted: true }], 'Đã bỏ lần trả này.')}>Bỏ</button></li>)}</ul></details>}
      <div className="commit-row-actions"><button type="button" className="life-text-button" onClick={() => setForm({ id: open.id, name: open.group.name, kind: open.group.kind, me: open.group.me, others: open.group.members.filter(m => m !== open.group.me).join(', '), note: open.group.note, error: '' })}>Sửa nhóm</button>
        {confirm === 'group' ? <button type="button" className="life-text-button danger" onClick={() => { if (apply(deleteGroup(open), 'Đã xoá nhóm. Khoản đã ghi vào Sổ chi tiêu vẫn giữ.')) { setConfirm(null); setOpenId(null); } }}>Chắc chắn xoá nhóm</button>
          : <button type="button" className="life-text-button" onClick={() => setConfirm('group')}>Xoá nhóm</button>}</div>
    </>}
    <LifeSyncCard space={space} what="sổ tiền" stored="Nhóm chia tiền, khoản chi chung và các lần trả, cùng sổ tiền trong Ví." notify={notify} />

    {form && (() => { const others = parseMembers(form.others, form.me.trim() || 'Mình').slice(1); return <WalletPanel title={form.id ? 'Sửa nhóm' : 'Nhóm chia tiền mới'} note="Tên người khác chỉ nằm trong sổ của bạn." picture={KIND_PICTURES[form.kind]} tone="yellow" onClose={() => setForm(null)} error={form.error} footer={<PanelActions save="Lưu nhóm" onSave={saveGroup} />}>
      <PanelPick look="grid" label="Nhóm này để" value={form.kind} onChange={kind => setForm({ ...form, kind })} options={SPLIT_KINDS.map(id => ({ id, label: SPLIT_KIND_LABELS[id], picture: KIND_PICTURES[id], tone: 'yellow' as const }))} />
      <PanelText label="Tên nhóm hoặc dịp" value={form.name} max={60} placeholder="Phòng 302, Đà Lạt tháng 12…" onChange={name => setForm({ ...form, name, error: '' })} />
      <PanelText label="Những người khác" rows={2} value={form.others} placeholder="Lan, Minh, Tuấn" onChange={text => setForm({ ...form, others: text, error: '' })} hint={others.length ? `${others.length + 1} người: ${[form.me.trim() || 'Mình', ...others].join(', ')}.` : 'Cách nhau bằng dấu phẩy.'} />
      <PanelText label="Tên của bạn trong nhóm" value={form.me} max={30} disabled={!!form.id} onChange={me => setForm({ ...form, me, error: '' })} />
      <PanelText label="Ghi chú" optional value={form.note} max={200} placeholder="Quy ước chia, ngày chốt…" onChange={note => setForm({ ...form, note })} />
    </WalletPanel>; })()}
    {exp && open && (() => { const amount = amountOf(exp.amount) ?? 0, each = exp.participants.length ? Math.ceil(amount / exp.participants.length) : 0; return <WalletPanel title="Khoản chi chung" note={`Nhóm ${open.group.name}.`} picture={linePicture({ title: exp.title, income: false, category: exp.category })} tone="peach" onClose={() => setExp(null)} error={exp.error} footer={<PanelActions save="Lưu khoản chung" onSave={saveExp} />}>
      <PanelText label="Chi cho việc gì" value={exp.title} max={80} placeholder="Tiền điện, ăn tối, xăng xe…" onChange={title => setExp({ ...exp, title, error: '' })} />
      <PanelAmount big label="Số tiền cả nhóm" value={exp.amount} onChange={next => setExp({ ...exp, amount: next, error: '' })} />
      <PanelPick label="Ai trả" value={exp.payer} onChange={payer => setExp({ ...exp, payer })} options={open.group.members.map(m => ({ id: m, label: m === open.group.me ? `${m} (bạn)` : m }))} />
      <PanelGroup label="Chia đều cho" side={amount && each ? `mỗi người ${vnd(each)}` : `${exp.participants.length}/${open.group.members.length} người`}><PanelChecks label="Chia đều cho" options={open.group.members.map(m => ({ id: m, label: m }))} value={exp.participants} onChange={next => setExp({ ...exp, participants: open.group.members.filter(m => next.includes(m)), error: '' })} /></PanelGroup>
      <PanelDay label="Ngày chi" side="past" max={today} value={exp.day} today={today} onChange={day => setExp({ ...exp, day })} />
      {exp.participants.includes(open.group.me) && <>
        <PanelSwitch label="Ghi phần của mình vào Sổ chi tiêu" note={myPart ? `${vnd(myPart)}, không gồm phần bạn trả hộ người khác.` : 'Chỉ ghi phần bạn chịu, không ghi phần trả hộ.'} checked={exp.logMine} onChange={logMine => setExp({ ...exp, logMine })} />
        {exp.logMine && <PanelCategory label="Danh mục trong sổ" value={exp.category} onChange={category => setExp({ ...exp, category })} />}
      </>}
    </WalletPanel>; })()}
  </section>;
}

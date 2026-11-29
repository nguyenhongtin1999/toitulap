'use client';
import { useMemo, useState } from 'react';
import { Check, History, Plus, RotateCcw } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { LifeSyncCard } from './life-sync-card';
import { useLifeSpace } from './use-life-space';
import { CHORE_AREAS, CHORE_REPEATS, LAST_DONE_CATEGORIES } from '../lib/life-spaces';
import { CHORE_SUGGESTIONS, LAST_DONE_PRESETS, REPEAT_LABELS, choreChange, choreViews, lastDoneChange, lastDoneViews, newChoreId, newLastDoneId, toggleChore, type Chore, type ChoreView, type LastDone, type LastDoneView } from '../lib/chores';
import { dayKey } from '../lib/habits';

const short = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
type ChoreForm = { id: string | null; title: string; area: Chore['area']; repeat: Chore['repeat']; dueDate: string; error: string };
type LastForm = { id: string | null; name: string; category: LastDone['category']; suggestedDays: string; lastDoneDate: string; note: string; error: string };

export function choreMeta(view: ChoreView) {
  const c = view.chore;
  if (view.done) return c.repeat === 'none' ? 'Đã xong' : `Xong hôm nay · lần tới ${c.dueDate ? short(c.dueDate) : ''}`;
  if (view.overdueDays) return `Quá hạn ${view.overdueDays} ngày`;
  if (view.dueToday) return `${REPEAT_LABELS[c.repeat]} · hạn hôm nay`;
  return `${REPEAT_LABELS[c.repeat]}${c.dueDate ? ` · hạn ${short(c.dueDate)}` : ''}`;
}
export function lastDoneChip(view: LastDoneView) {
  if (view.daysSince === null) return 'Chưa ghi lần nào';
  if (view.overdue) return `Quá gợi ý ${view.overdueDays} ngày`;
  return view.daysSince === 0 ? 'Vừa làm hôm nay' : `${view.daysSince} ngày trước`;
}

export function ChoreBoard({ today = dayKey(new Date()) }: { today?: string }) {
  const space = useLifeSpace('chores');
  const [notice, setNotice] = useState('');
  const [choreForm, setChoreForm] = useState<ChoreForm | null>(null);
  const [lastForm, setLastForm] = useState<LastForm | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const chores = useMemo(() => choreViews(space.items, today), [space.items, today]);
  const lasts = useMemo(() => lastDoneViews(space.items, today), [space.items, today]);
  const due = chores.filter(view => view.due).length, overdueLast = lasts.filter(view => view.overdue).length;

  const apply = (changes: Parameters<typeof space.apply>[0], message: string) => {
    const result = space.apply(changes);
    setNotice(result.ok ? message : result.reason);
    return result.ok;
  };
  const addChore = (title: string, area: Chore['area'], repeat: Chore['repeat'], dueDate: string | null) => apply([choreChange(newChoreId(), {
    title, area, repeat, dueDate: dueDate ?? (repeat === 'none' ? null : today), doneDate: null, lastDoneDate: null, prevDueDate: null, prevLastDoneDate: null, createdDay: today,
    order: chores.length ? Math.max(...chores.map(view => view.chore.order)) + 1 : 0,
  })], `Đã thêm “${title}”.`);
  const saveChore = () => {
    if (!choreForm) return;
    const title = choreForm.title.trim();
    if (!title) { setChoreForm({ ...choreForm, error: 'Hãy nhập tên việc.' }); return; }
    const dueDate = choreForm.dueDate || null;
    const ok = choreForm.id
      ? apply([choreChange(choreForm.id, { ...chores.find(view => view.id === choreForm.id)!.chore, title, area: choreForm.area, repeat: choreForm.repeat, dueDate: dueDate ?? (choreForm.repeat === 'none' ? null : today) })], 'Đã lưu thay đổi.')
      : addChore(title, choreForm.area, choreForm.repeat, dueDate);
    if (ok) setChoreForm(null);
  };
  const saveLast = () => {
    if (!lastForm) return;
    const name = lastForm.name.trim(), days = Number(lastForm.suggestedDays);
    if (!name) { setLastForm({ ...lastForm, error: 'Hãy nhập tên việc.' }); return; }
    if (!Number.isInteger(days) || days < 1 || days > 3650) { setLastForm({ ...lastForm, error: 'Khoảng gợi ý là số ngày từ 1 đến 3650.' }); return; }
    if (lastForm.lastDoneDate && lastForm.lastDoneDate > today) { setLastForm({ ...lastForm, error: 'Ngày làm gần nhất không thể ở tương lai.' }); return; }
    if (apply([lastDoneChange(lastForm.id ?? newLastDoneId(), { name, category: lastForm.category, suggestedDays: days, lastDoneDate: lastForm.lastDoneDate || null, note: lastForm.note.trim() })], lastForm.id ? 'Đã lưu thay đổi.' : `Đã thêm “${name}” vào sổ.`)) setLastForm(null);
  };

  if (!space.ready) return <p role="status">Đang mở việc nhà…</p>;
  return <div className="chore-board life-app">
    <section className="life-card chore-section" aria-labelledby="chore-title">
      <header className="chore-head"><div><span className="chore-kicker">VIỆC ĐỊNH KỲ</span><h3 id="chore-title">{chores.length ? due ? `${due} việc đến hạn` : 'Không có việc đến hạn' : 'Việc nhà lặp lại'}</h3></div><button type="button" className="life-secondary" onClick={() => setChoreForm({ id: null, title: '', area: 'Nhà ở', repeat: 'weekly', dueDate: today, error: '' })}><Plus size={16} aria-hidden="true" />Thêm</button></header>
      {!chores.length ? <><p className="life-caption">Đặt việc lặp lại một lần, app tự dời hạn sang kỳ sau khi bạn đánh dấu xong.</p><div className="life-chips">{CHORE_SUGGESTIONS.map(s => <button type="button" key={s.title} onClick={() => addChore(s.title, s.area, s.repeat, null)}>{s.title} · {REPEAT_LABELS[s.repeat].toLowerCase()}</button>)}</div></>
        : <ul className="chore-list">{chores.map(view => <li key={view.id} data-done={view.done || undefined} data-overdue={view.overdueDays > 0 || undefined}>
          <button type="button" className="chore-check" aria-pressed={view.done} aria-label={`${view.done ? 'Bỏ đánh dấu' : 'Đánh dấu xong'} ${view.chore.title}`} onClick={() => apply([choreChange(view.id, toggleChore(view.chore, today))], view.done ? `Đã bỏ đánh dấu “${view.chore.title}”.` : view.chore.repeat === 'none' ? `Đã xong “${view.chore.title}”.` : `Đã xong “${view.chore.title}”, hạn mới đã được dời.`)}>{view.done && <Check size={18} strokeWidth={3} aria-hidden="true" />}</button>
          <button type="button" className="chore-main" onClick={() => setChoreForm({ id: view.id, title: view.chore.title, area: view.chore.area, repeat: view.chore.repeat, dueDate: view.chore.dueDate ?? '', error: '' })}><strong>{view.chore.title}</strong><span>{view.chore.area} · {choreMeta(view)}</span></button>
        </li>)}</ul>}
    </section>

    <section className="life-card chore-section" aria-labelledby="lastdone-title">
      <header className="chore-head"><div><span className="chore-kicker">LẦN CUỐI LÀM</span><h3 id="lastdone-title">{overdueLast ? `${overdueLast} việc đã quá gợi ý` : 'Việc thỉnh thoảng mới làm'}</h3></div><button type="button" className="life-secondary" onClick={() => setLastForm({ id: null, name: '', category: 'Nhà cửa', suggestedDays: '90', lastDoneDate: '', note: '', error: '' })}><Plus size={16} aria-hidden="true" />Thêm</button></header>
      {!lasts.length ? <><p className="life-caption">Ghi ngày làm gần nhất cho những việc vài tuần, vài tháng mới làm một lần. App nhắc khi đã quá lâu.</p><div className="life-chips">{LAST_DONE_PRESETS.map(p => <button type="button" key={p.name} onClick={() => apply([lastDoneChange(newLastDoneId(), { ...p, lastDoneDate: null, note: '' })], `Đã thêm “${p.name}” vào sổ.`)}>{p.name}</button>)}</div></>
        : <ul className="lastdone-list">{lasts.map(view => <li key={view.id} data-overdue={view.overdue || undefined}>
          <button type="button" className="chore-main" onClick={() => setLastForm({ id: view.id, name: view.item.name, category: view.item.category, suggestedDays: String(view.item.suggestedDays), lastDoneDate: view.item.lastDoneDate ?? '', note: view.item.note, error: '' })}><strong>{view.item.name}</strong><span>{lastDoneChip(view)} · gợi ý {view.item.suggestedDays} ngày/lần</span></button>
          {view.daysSince === 0 ? <span className="lastdone-today"><Check size={16} aria-hidden="true" />Hôm nay</span> : <button type="button" className="life-secondary lastdone-mark" onClick={() => apply([lastDoneChange(view.id, { ...view.item, lastDoneDate: today })], `Đã ghi “${view.item.name}” vừa làm hôm nay.`)}><History size={15} aria-hidden="true" />Vừa làm</button>}
        </li>)}</ul>}
    </section>
    {notice && <p className="chore-notice" role="status">{notice}</p>}
    <LifeSyncCard space={space} what="việc nhà" stored="Danh sách việc nhà, hạn làm và sổ lần cuối làm" notify={setNotice} />

    {choreForm && <LifeDialog title={choreForm.id ? 'Sửa việc nhà' : 'Thêm việc nhà'} onClose={() => setChoreForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{choreForm.id ? <button type="button" className="life-secondary" onClick={() => { setRemoving({ id: choreForm.id!, name: choreForm.title }); setChoreForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setChoreForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveChore}>Lưu</button></div>}>
      <label>Tên việc<input maxLength={120} value={choreForm.title} placeholder="Ví dụ: Lau nhà" onChange={e => setChoreForm({ ...choreForm, title: e.target.value, error: '' })} /></label>
      <fieldset><legend>Lặp lại</legend><div className="life-chips">{CHORE_REPEATS.map(r => <button type="button" key={r} className={choreForm.repeat === r ? 'selected' : ''} aria-pressed={choreForm.repeat === r} onClick={() => setChoreForm({ ...choreForm, repeat: r })}>{REPEAT_LABELS[r]}</button>)}</div></fieldset>
      <label>Khu vực<select value={choreForm.area} onChange={e => setChoreForm({ ...choreForm, area: e.target.value as Chore['area'] })}>{CHORE_AREAS.map(a => <option key={a}>{a}</option>)}</select></label>
      <label>{choreForm.repeat === 'none' ? 'Hạn làm (tuỳ chọn)' : 'Lần tới cần làm'}<input type="date" value={choreForm.dueDate} onChange={e => setChoreForm({ ...choreForm, dueDate: e.target.value })} /></label>
      {choreForm.error && <p className="habits-error" role="alert">{choreForm.error}</p>}
    </LifeDialog>}

    {lastForm && <LifeDialog title={lastForm.id ? 'Sửa việc trong sổ' : 'Thêm vào sổ lần cuối làm'} onClose={() => setLastForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions">{lastForm.id ? <button type="button" className="life-secondary" onClick={() => { setRemoving({ id: lastForm.id!, name: lastForm.name }); setLastForm(null); }}>Xoá</button> : <button type="button" className="life-secondary" onClick={() => setLastForm(null)}>Huỷ</button>}<button type="button" className="life-primary" onClick={saveLast}>Lưu</button></div>}>
      <label>Tên việc<input maxLength={120} value={lastForm.name} placeholder="Ví dụ: Vệ sinh máy lạnh" onChange={e => setLastForm({ ...lastForm, name: e.target.value, error: '' })} /></label>
      <label>Nhóm<select value={lastForm.category} onChange={e => setLastForm({ ...lastForm, category: e.target.value as LastDone['category'] })}>{LAST_DONE_CATEGORIES.map(c => <option key={c}>{c}</option>)}</select></label>
      <label>Nên làm lại sau (ngày)<input inputMode="numeric" maxLength={4} value={lastForm.suggestedDays} onChange={e => setLastForm({ ...lastForm, suggestedDays: e.target.value.replace(/\D/g, ''), error: '' })} /></label>
      <label>Lần gần nhất đã làm (nếu nhớ)<input type="date" max={today} value={lastForm.lastDoneDate} onChange={e => setLastForm({ ...lastForm, lastDoneDate: e.target.value, error: '' })} /></label>
      <label>Ghi chú<textarea rows={2} maxLength={300} value={lastForm.note} onChange={e => setLastForm({ ...lastForm, note: e.target.value })} /></label>
      {lastForm.error && <p className="habits-error" role="alert">{lastForm.error}</p>}
    </LifeDialog>}

    {removing && <LifeDialog title="Xoá việc này?" onClose={() => setRemoving(null)} footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setRemoving(null)}><RotateCcw size={15} aria-hidden="true" />Giữ lại</button><button type="button" className="life-primary habits-danger" onClick={() => { if (apply([{ id: removing.id, deleted: true }], `Đã xoá “${removing.name}”.`)) setRemoving(null); }}>Xoá</button></div>}>
      <p>“{removing.name}” sẽ bị xoá{space.mode === 'account' ? ' khỏi máy này và tài khoản' : ' khỏi máy này'}.</p>
    </LifeDialog>}
  </div>;
}

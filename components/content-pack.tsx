'use client';
import { useMemo, useState } from 'react';
import { Download, PackageOpen, Upload } from 'lucide-react';
import { useLifeSpace } from './use-life-space';
import { buildPack, packChoices, parsePack, planPackImport, type ContentPack } from '../lib/content-pack';
import { dayKey } from '../lib/habits';

type Pick = { decks: string[]; challenges: string[]; dishes: string[] };
// Gói nội dung chia sẻ: chọn bộ thẻ, thử thách, món tủ để gửi người khác; nhập gói người khác gửi.
export function ContentPackPanel({ bare = false }: { bare?: boolean } = {}) {
  const learning = useLifeSpace('learning'), goals = useLifeSpace('goals'), kitchen = useLifeSpace('kitchen');
  const today = dayKey(new Date());
  const books = { learning: learning.items, goals: goals.items, kitchen: kitchen.items };
  const choices = useMemo(() => packChoices({ learning: learning.items, goals: goals.items, kitchen: kitchen.items }), [learning.items, goals.items, kitchen.items]);
  const [pick, setPick] = useState<Pick>({ decks: [], challenges: [], dishes: [] });
  const [incoming, setIncoming] = useState<ContentPack | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  if (!learning.ready || !goals.ready || !kitchen.ready) return null;
  const total = pick.decks.length + pick.challenges.length + pick.dishes.length;
  const toggle = (group: keyof Pick, id: string) => setPick(p => ({ ...p, [group]: p[group].includes(id) ? p[group].filter(x => x !== id) : [...p[group], id] }));
  const exportPack = () => {
    try {
      const pack = buildPack(books, pick, today);
      const url = URL.createObjectURL(new Blob([JSON.stringify(pack, null, 1)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = `goi-noi-dung-toi-tu-lap-${today}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMessage(`Đã tạo gói ${total} mục. Gửi tệp cho người bạn muốn chia sẻ.`); setError('');
    } catch { setError('Chưa tạo được gói trên trình duyệt này.'); }
  };
  const read = async (file: File | undefined) => {
    if (!file) return;
    setError(''); setMessage(''); setIncoming(null);
    try { if (file.size > 2_000_000) throw new Error('Tệp quá lớn. Gói nội dung tối đa 2 MB.'); setIncoming(parsePack(await file.text())); } catch (e) { setError((e as Error).message); }
  };
  const plan = incoming ? planPackImport(incoming, books, today) : null;
  const apply = () => {
    if (!plan || plan.problem) return;
    for (const [space, list] of [[learning, plan.learning], [goals, plan.goals], [kitchen, plan.kitchen]] as const) {
      for (let i = 0; i < list.length; i += 150) { const r = space.apply(list.slice(i, i + 150)); if (!r.ok) { setError(r.reason); return; } }
    }
    setMessage(`Đã nhập ${plan.summary.decks} bộ thẻ (${plan.summary.cards} thẻ), ${plan.summary.challenges} thử thách bắt đầu hôm nay và ${plan.summary.dishes} món tủ.${plan.summary.skipped ? ` Bỏ qua ${plan.summary.skipped} mục đã có.` : ''}`);
    setIncoming(null);
  };
  const group = (key: keyof Pick, title: string, rows: { id: string; label: string; count: number }[], unit: string) => rows.length ? <fieldset className="pack-group"><legend>{title}</legend>{rows.map(r => <label key={r.id} className="commit-check"><input type="checkbox" checked={pick[key].includes(r.id)} onChange={() => toggle(key, r.id)} />{r.label}<small> · {r.count} {unit}</small></label>)}</fieldset> : null;
  const hasAny = choices.decks.length + choices.challenges.length + choices.dishes.length > 0;
  return <section className="personal-section content-pack">{!bare && <h3>Gói nội dung chia sẻ</h3>}<div className="personal-group"><article className="personal-prose">
    <h3><PackageOpen size={16} aria-hidden="true" /> Chia sẻ bộ thẻ, thử thách và món tủ</h3>
    <p>Gói chỉ gồm nội dung để người khác dùng: chữ trên thẻ, tên và số ngày thử thách, nguyên liệu và cách làm món. Không có lịch sử ôn, ngày đã làm hay điểm chấm của bạn.</p>
    {hasAny ? <>{group('decks', 'Bộ thẻ ghi nhớ', choices.decks, 'thẻ')}{group('challenges', 'Thử thách', choices.challenges, 'ngày')}{group('dishes', 'Món tủ', choices.dishes, 'nguyên liệu')}
      <button type="button" className="personal-primary" disabled={!total} onClick={exportPack}><Download size={17} />Tạo gói {total ? `${total} mục` : ''}</button></> : <p className="life-caption">Chưa có bộ thẻ, thử thách hay món tủ nào để chia sẻ.</p>}
    <label className="personal-primary life-backup-pick pack-pick"><Upload size={17} />Nhập gói người khác gửi<input type="file" accept=".json,application/json" hidden onChange={e => { void read(e.target.files?.[0]); e.target.value = ''; }} /></label>
    {incoming && plan && <div className="pack-preview">
      <p>Gói có {incoming.decks.length} bộ thẻ ({plan.summary.cards} thẻ), {incoming.challenges.length} thử thách và {incoming.dishes.length} món.{plan.summary.skipped ? ` ${plan.summary.skipped} mục trùng tên sẽ bỏ qua.` : ''} Thử thách mới bắt đầu từ hôm nay.</p>
      {plan.problem ? <p className="life-backup-error" role="alert">{plan.problem}</p> : <button type="button" className="personal-primary" onClick={apply}>Nhập vào sổ của tôi</button>}
      <button type="button" className="life-text-button" onClick={() => setIncoming(null)}>Huỷ</button>
    </div>}
    {message && <p role="status">{message}</p>}
    {error && <p role="alert" className="life-backup-error">{error}</p>}
  </article></div></section>;
}

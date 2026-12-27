'use client';
// Ví · Trang Quỹ, phần Hũ mục tiêu: mỗi việc muốn để dành là một hũ, đầy lên theo số tiền thật đã bỏ vào. Hũ nằm trong sổ tiền (kind `jar`), cùng chỗ với Thu chi.
// Bảng thêm, sửa, bỏ vào, lấy ra ở commitment-panels.tsx; phép tính ở lib/commitments.ts.
import { useMemo, useState, type ReactNode } from 'react';
import { Check, Minus, Plus, Target } from 'lucide-react';
import { JarMovePanel, JarPanel, type JarForm } from './commitment-panels';
import { useLifeSpace } from './use-life-space';
import { Pic } from './wallet-home-cards';
import { DoneLine, HeroStats, HeroTag, Meter, PageHero, Sum, sized, type PageTone } from './wallet-page-kit';
import type { LifeChange } from '../lib/life-spaces';
import { jarChange, jarViews, type JarView } from '../lib/commitments';
import { amountOf, vnd } from '../lib/ledger';
import { compactMoney, dayMonth, roundMoney } from '../lib/wallet-widget';
import { wordPicture, type PictureId } from '../lib/wallet-picture';

const TONES: readonly PageTone[] = ['mint', 'yellow', 'sky', 'violet', 'peach', 'pink'];
/** Chưa có hũ nào, hoặc còn lẻ ô: vài việc hay để dành, chạm để tạo hũ với tên ấy. Không điền sẵn số tiền. */
const IDEAS: readonly { name: string; picture: PictureId; tone: PageTone }[] = [{ name: 'Về quê ăn Tết', picture: 'bus', tone: 'mint' }, { name: 'Du lịch', picture: 'trip', tone: 'sky' }, { name: 'Điện thoại mới', picture: 'phone', tone: 'violet' }, { name: 'Khoá học', picture: 'study', tone: 'yellow' }];
const blank = (name = ''): JarForm => ({ id: null, name, target: '', saved: '', deadline: '', note: '', error: '' });

export function JarsTab({ today, hidden, eye, notify }: { today: string; hidden: boolean; eye: ReactNode; notify: (message: string) => void }) {
  const money = useLifeSpace('money'), views = useMemo(() => jarViews(money.items, today), [money.items, today]);
  const [form, setForm] = useState<JarForm | null>(null), [move, setMove] = useState<{ view: JarView; dir: 'in' | 'out' } | null>(null), [undo, setUndo] = useState<{ text: string; changes: LifeChange[] } | null>(null);
  if (!money.ready) return <p role="status">Đang mở các hũ…</p>;
  const amount = (n: number) => hidden ? '••••' : vnd(n), brief = (n: number) => hidden ? '••••' : roundMoney(n), tiny = (n: number) => hidden ? '••' : compactMoney(n).join('');
  const apply = (change: LifeChange, text: string, keep = true) => {
    const old = money.items.find(i => i.id === change.id), result = money.apply([change]);
    if (!result.ok) { notify(result.reason); return false; }
    if (keep) setUndo({ text, changes: [old ? { id: old.id, kind: old.kind, day: old.day, data: old.data } : { id: change.id, deleted: true }] }); else { setUndo(null); notify(text); }
    return true;
  };
  const saveMove = (sum: number, dir: 'in' | 'out') => {
    if (!move) return;
    const { id, jar } = move.view;
    if (dir === 'out' && sum > jar.saved) { notify(`Hũ chỉ còn ${vnd(jar.saved)}.`); return; }
    if (apply(jarChange(id, { ...jar, saved: jar.saved + (dir === 'in' ? sum : -sum) }), dir === 'in' ? `Đã bỏ ${vnd(sum)} vào ${jar.name}.` : `Đã lấy ${vnd(sum)} từ ${jar.name}.`)) setMove(null);
  };
  const save = () => {
    if (!form) return;
    const target = amountOf(form.target), saved = form.saved.trim() ? amountOf(form.saved) : 0, name = form.name.trim();
    if (!name || !target) { setForm({ ...form, error: 'Nhập tên hũ và số tiền mục tiêu.' }); return; }
    if (saved === null) { setForm({ ...form, error: 'Số đã có chưa đọc được.' }); return; }
    if (apply(jarChange(form.id, { name, target, saved, deadline: form.deadline || null, note: form.note.trim() }), form.id ? 'Đã lưu hũ.' : `Đã tạo hũ ${name}.`, false)) setForm(null);
  };
  const edit = (v: JarView) => setForm({ id: v.id, name: v.jar.name, target: String(v.jar.target), saved: String(v.jar.saved), deadline: v.jar.deadline ?? '', note: v.jar.note, error: '' });

  const open = views.filter(v => !v.full), total = views.reduce((n, v) => n + v.jar.saved, 0), left = open.reduce((n, v) => n + v.left, 0), monthly = open.reduce((n, v) => n + (v.perMonth ?? 0), 0), next = open.find(v => v.jar.deadline && v.jar.deadline >= today), text = amount(total);
  const used = new Set(views.map(v => v.jar.name.toLocaleLowerCase('vi'))), ideas = IDEAS.filter(i => !used.has(i.name.toLocaleLowerCase('vi'))).slice(0, views.length ? views.length % 2 : 4);
  const about = (v: JarView) => v.full ? 'Sẵn sàng để dùng' : v.jar.deadline && v.jar.deadline < today ? `Quá hẹn ${dayMonth(v.jar.deadline)}` : v.perMonth ? `Mỗi tháng ${tiny(v.perMonth)} tới ${dayMonth(v.jar.deadline!)}` : `Còn thiếu ${brief(v.left)}`;

  return <>
    <PageHero hue="green" label="Các hũ mục tiêu" picture="goals" tag={<HeroTag Icon={Target}>{views.length ? `${views.length} hũ của bạn` : 'Hũ của bạn'}</HeroTag>} lead={<>{views.length ? 'Đang có' : 'Để dành cho việc gì?'}{views.length > 0 && eye}</>}
      value={views.length ? text : <button type="button" className="wh-enter" onClick={() => setForm(blank())}>Tạo hũ đầu tiên<Plus aria-hidden="true" /></button>} size={sized(text)}
      sub={!views.length ? 'Mỗi việc một hũ, thấy rõ còn thiếu bao nhiêu' : monthly ? <>Bỏ <b>{brief(monthly)}</b> mỗi tháng là kịp mọi hẹn</> : open.length ? 'Hẹn ngày cho hũ để biết mỗi tháng cần bỏ bao nhiêu' : 'Mọi hũ đều đã đủ'}>
      {views.length > 0 && <><HeroStats items={[[brief(left), 'Còn thiếu'], [`${views.length - open.length} trên ${views.length}`, 'Hũ đã đủ'], next ? [dayMonth(next.jar.deadline!), 'Hẹn gần nhất'] : ['Chưa hẹn', 'Ngày cần đủ']]} />
        <div className="wq-do"><button type="button" data-main="" onClick={() => setForm(blank())}><Plus size={18} strokeWidth={2.6} aria-hidden="true" />Hũ mới</button></div></>}
    </PageHero>
    {undo && <DoneLine text={undo.text} onUndo={() => { const r = money.apply(undo.changes); notify(r.ok ? 'Đã hoàn tác.' : r.reason); setUndo(null); }} />}
    <ul className="wq-jars" aria-label="Các hũ mục tiêu">{views.map((v, i) => <li key={v.id} className="wh-card" data-tone={TONES[i % TONES.length]} data-full={v.full || undefined}>
      <button type="button" className="wq-jar" aria-label={`Sửa hũ ${v.jar.name}, đã có ${v.progress}%`} onClick={() => edit(v)}><span><Pic id={wordPicture(v.jar.name) ?? 'savings'} later /></span><b>{v.jar.name}</b><strong><Sum>{amount(v.jar.saved)}</Sum></strong><Meter value={v.jar.saved / v.jar.target} /><span className="wq-of"><em>{v.full ? <><Check size={14} strokeWidth={3.4} aria-hidden="true" />Đủ</> : `${v.progress}%`}</em><small>trong {brief(v.jar.target)}</small></span><small data-late={!v.full && !!v.jar.deadline && v.jar.deadline < today || undefined}>{about(v)}</small></button>
      <div>{v.full ? <button type="button" onClick={() => setMove({ view: v, dir: 'out' })}><Minus size={16} strokeWidth={2.7} aria-hidden="true" />Lấy ra</button> : <><button type="button" onClick={() => setMove({ view: v, dir: 'in' })}><Plus size={16} strokeWidth={2.7} aria-hidden="true" />Bỏ vào</button>{v.jar.saved > 0 && <button type="button" data-round="" aria-label={`Lấy ra khỏi ${v.jar.name}`} onClick={() => setMove({ view: v, dir: 'out' })}><Minus size={17} strokeWidth={2.7} aria-hidden="true" /></button>}</>}</div></li>)}
      {ideas.map(i => <li key={i.name} className="wh-card" data-tone={i.tone} data-idea=""><button type="button" className="wq-jar" onClick={() => setForm(blank(i.name))}><span><Pic id={i.picture} later /></span><b>{i.name}</b><Meter value={0} /><small>Chưa đặt mục tiêu</small></button><div><button type="button" onClick={() => setForm(blank(i.name))}><Plus size={16} strokeWidth={2.7} aria-hidden="true" />Tạo hũ</button></div></li>)}</ul>

    {move && <JarMovePanel view={move.view} start={move.dir} today={today} onSave={saveMove} onClose={() => setMove(null)} />}
    {form && <JarPanel form={form} today={today} onChange={setForm} onSave={save} onClose={() => setForm(null)} onDelete={form.id ? () => { if (apply({ id: form.id!, deleted: true }, `Đã xoá hũ ${form.name}.`)) setForm(null); } : undefined} />}
  </>;
}

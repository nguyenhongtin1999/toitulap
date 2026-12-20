'use client';
import { useEffect, useState } from 'react';
import { BookCopy, Download, Upload } from 'lucide-react';
import { useAccount } from './account-provider';
import { lifeOwner, lifeStoreFor } from './use-life-space';
import { LIFE_BOOKS, bookLabel, buildLifeBackup, parseLifeBackup, planRestore, type ParsedLifeBackup, type RestoreMode } from '../lib/life-backup';

const MODES: [RestoreMode, string][] = [['skip', 'Bỏ qua'], ['merge', 'Thêm vào sổ đang có'], ['replace', 'Thay toàn bộ sổ']];
const stamp = () => { const d = new Date(), p = (n: number) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

// Sao lưu và khôi phục các sổ (thói quen, ví, sức khoẻ, học tập, ký ức…), có xem trước.
// part="backup": chỉ tải bản sao; part="restore": chỉ xem trước và khôi phục tệp đã đọc sẵn (preset).
export function LifeBooksBackup({ part = 'all', preset }: { part?: 'all' | 'backup' | 'restore'; preset?: ParsedLifeBackup } = {}) {
  const account = useAccount();
  const owner = lifeOwner(account), member = owner !== 'guest';
  const store = (space: string) => lifeStoreFor(space, owner, member);
  const [, setTick] = useState(0);
  const [parsed, setParsed] = useState<ParsedLifeBackup | null>(preset ?? null);
  const [modes, setModes] = useState<Record<string, RestoreMode>>(() => preset ? Object.fromEntries(preset.books.map(b => [b.space, b.items.length ? 'merge' : 'skip'])) : {});
  // Thành viên: chờ các sổ đồng bộ xong rồi mới cho khôi phục, để kế hoạch tính trên bản mới nhất.
  const [synced, setSynced] = useState(!member);
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!member) return;
    let live = true;
    void Promise.all(LIFE_BOOKS.map(space => lifeStoreFor(space, owner, member).sync())).then(() => { if (live) { setTick(t => t + 1); setSynced(true); } });
    return () => { live = false; };
  }, [owner, member]);

  const rows = LIFE_BOOKS.map(space => { const snap = store(space).snapshot(); return { space, count: snap.items.length, mode: snap.mode }; });
  const total = rows.reduce((s, r) => s + r.count, 0);

  const download = () => {
    try {
      const data = buildLifeBackup(Object.fromEntries(LIFE_BOOKS.map(space => [space, store(space).snapshot().items])), new Date().toISOString());
      const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
      const a = document.createElement('a'); a.href = url; a.download = `toi-tu-lap-cac-so-${stamp()}.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setDone(`Đã tạo bản sao ${total.toLocaleString('vi-VN')} mục. Kiểm tra mục Tải xuống.`); setError('');
    } catch { setError('Chưa tạo được bản sao trên trình duyệt này.'); }
  };
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(''); setDone(''); setParsed(null);
    try {
      if (file.size > 25_000_000) throw new Error('Tệp quá lớn. Bản sao các sổ tối đa 25 MB.');
      const next = parseLifeBackup(await file.text());
      if (member) await Promise.all(next.books.map(b => store(b.space).sync()));
      setModes(Object.fromEntries(next.books.map(b => [b.space, b.items.length ? 'merge' : 'skip'])));
      setParsed(next);
    } catch (e) { setError((e as Error).message); }
  };
  const plans = parsed ? parsed.books.map(b => {
    const snap = store(b.space).snapshot();
    return { book: b, plan: planRestore(b.space, snap.items, b.items, modes[b.space] ?? 'skip', { dropPhotos: b.space === 'reflect' && snap.mode !== 'account' }) };
  }) : [];
  const chosen = plans.filter(p => (modes[p.book.space] ?? 'skip') !== 'skip');
  const ready = synced && chosen.length > 0 && chosen.every(p => !p.plan.problem);
  const restore = () => {
    setBusy(true); setError('');
    const failed: string[] = [];
    let changed = 0;
    for (const { book, plan } of chosen) {
      if (!plan.changes.length) continue;
      const result = store(book.space).apply(plan.changes);
      if (result.ok) changed += plan.changes.length; else failed.push(`${book.label}: ${result.reason}`);
    }
    setBusy(false); setParsed(null); setTick(t => t + 1);
    if (failed.length) setError('Chưa khôi phục được ' + failed.join(' · '));
    setDone(changed ? `Đã khôi phục ${changed.toLocaleString('vi-VN')} thay đổi vào ${chosen.length} sổ.${member ? ' Sổ nào đang lưu vào tài khoản sẽ tự gửi lên.' : ''}` : 'Không có gì thay đổi: các sổ đã giống bản sao.');
  };

  const article = <article className={`personal-prose${part === 'backup' ? ' life-backup' : ''}`}>
    {part === 'backup' && <h3>Bản sao các sổ ghi chép</h3>}
    {part !== 'restore' && <>{part === 'backup' ? <p className="life-backup-count"><BookCopy size={16} aria-hidden="true" /> {total.toLocaleString('vi-VN')} mục trong {rows.filter(r => r.count).length} sổ</p> : <h3><BookCopy size={16} aria-hidden="true" /> {total.toLocaleString('vi-VN')} mục trong {rows.filter(r => r.count).length} sổ</h3>}
    <p>Thói quen, Ví, Sức khoẻ, Học tập, Ký ức và các sổ khác trên máy này. Bản sao là tệp JSON có nội dung cá nhân, hãy cất ở nơi an toàn. Ảnh ký ức không nằm trong tệp.</p>
    <ul className="life-backup-books">{rows.filter(r => r.count).map(r => <li key={r.space}><span>{bookLabel(r.space)}</span><small>{r.count.toLocaleString('vi-VN')} mục{r.mode === 'account' ? ' · trong tài khoản' : ''}</small></li>)}</ul>
    <button type="button" className={part === 'backup' ? 'personal-secondary' : 'personal-primary'} disabled={!total} onClick={download}><Download size={17} />Tải bản sao các sổ</button></>}
    {part === 'all' && <label className="personal-primary life-backup-pick"><Upload size={17} />Khôi phục từ tệp<input type="file" accept=".json,application/json" hidden disabled={busy} onChange={e => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></label>}
    {parsed && <div className="restore-preview">
      <p>{parsed.exportedAt ? `Bản sao lúc ${new Date(parsed.exportedAt).toLocaleString('vi-VN')}` : 'Bản sao các sổ'} · chọn cách khôi phục cho từng sổ.</p>
      {plans.map(({ book, plan }) => <fieldset key={book.space}><legend>{book.label} · {book.items.length.toLocaleString('vi-VN')} mục trong tệp</legend>
        {MODES.map(([mode, label]) => <label key={mode}><input type="radio" name={`life-restore-${book.space}`} checked={(modes[book.space] ?? 'skip') === mode} disabled={!book.items.length && mode !== 'skip'} onChange={() => setModes({ ...modes, [book.space]: mode })} />{label}</label>)}
        {(modes[book.space] ?? 'skip') !== 'skip' && <p className="life-backup-plan" data-problem={plan.problem ? true : undefined}>{plan.problem ?? ([plan.added && `${plan.added} mục mới`, plan.updated && `${plan.updated} mục cập nhật`, plan.removed && `xoá ${plan.removed} mục không có trong tệp`, plan.unchanged && `${plan.unchanged} mục giữ nguyên`].filter(Boolean).join(' · ') || 'Không có gì thay đổi')}</p>}
        {book.skipped > 0 && <p className="life-backup-plan">Bỏ qua {book.skipped} dòng không đúng định dạng.</p>}
      </fieldset>)}
      {parsed.ignored.length > 0 && <p>Bỏ qua phần chưa hỗ trợ: {parsed.ignored.join(', ')}.</p>}
      <p>“Thêm vào sổ” giữ mọi mục đang có và lấy bản trong tệp cho mục trùng. “Thay toàn bộ” xoá mục không có trong tệp. Hãy tải bản sao hiện tại trước nếu chưa chắc.</p>
      <div className="personal-button-pair"><button type="button" onClick={() => setParsed(null)}>Huỷ</button><button type="button" disabled={!ready || busy} onClick={restore}>{busy ? 'Đang khôi phục…' : `Khôi phục ${chosen.length} sổ`}</button></div>
    </div>}
    {part === 'restore' && !parsed && !done && !error && <p>Đã bỏ qua các sổ trong tệp này.</p>}
    {error && <p role="alert" className="life-backup-error">{error}</p>}
    {done && <p role="status">{done}</p>}
  </article>;
  // Phần sao lưu nằm chung nhóm Sao lưu và xuất của trang Dữ liệu nên chỉ trả về một khối.
  if (part === 'backup') return article;
  return <section className="personal-section life-backup"><h3>{part === 'restore' ? 'Sổ ghi chép trong tệp' : 'Sổ ghi chép: sao lưu và khôi phục'}</h3><div className="personal-group">{article}</div></section>;
}

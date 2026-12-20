'use client';
import { useState } from 'react';
import { FileUp, Info } from 'lucide-react';
import { useAccount } from './account-provider';
import { lifeOwner, lifeStoreFor } from './use-life-space';
import { DataRestore } from './data-restore';
import { LifeBooksBackup } from './life-backup';
import { parseBackup } from '../lib/backup-records.mjs';
import { parseLifeBackup, type ParsedLifeBackup } from '../lib/life-backup';

type Backup = ReturnType<typeof parseBackup>;
type Picked = { id: number; name: string; backup: Backup | null; books: ParsedLifeBackup | null };

/**
 * Một chỗ để khôi phục: chọn một tệp, ứng dụng tự nhận ra tệp xuất dữ liệu hay bản sao các sổ,
 * rồi cho xem trước từng phần (sổ ghi chép, dữ liệu ứng dụng) trước khi ghi.
 */
export function RestoreHub() {
  const account = useAccount();
  const admin = account.session.account?.role === 'admin';
  const [picked, setPicked] = useState<Picked | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = async (file: File | undefined) => {
    if (!file) return;
    setError(''); setPicked(null); setBusy(true);
    try {
      if (file.size > 25_000_000) throw new Error('Tệp quá lớn. Bản sao tối đa 25 MB.');
      const text = await file.text();
      let raw: unknown;
      try { raw = JSON.parse(text); } catch { throw new Error('Tệp chưa phải JSON hợp lệ.'); }
      // Bản sao các sổ chỉ có sổ; tệp xuất dữ liệu có cả dữ liệu ứng dụng và có thể kèm các sổ.
      const onlyBooks = !!raw && typeof raw === 'object' && (raw as { kind?: unknown }).kind === 'life-books';
      let backup: Backup | null = null, books: ParsedLifeBackup | null = null, reason = '';
      if (!onlyBooks) { try { backup = parseBackup(text, admin); } catch (e) { reason = (e as Error).message; } }
      try { books = parseLifeBackup(text); } catch (e) { if (onlyBooks) reason = (e as Error).message; }
      if (!backup && !books) throw new Error(reason || 'Chưa nhận diện được bản sao Tôi Tự Lập.');
      const owner = lifeOwner(account), member = owner !== 'guest';
      if (books && member) await Promise.all(books.books.map(b => lifeStoreFor(b.space, owner, member).sync()));
      setPicked({ id: Date.now(), name: file.name, backup, books });
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const parts = picked ? [
    picked.books && `${picked.books.books.filter(b => b.items.length).length} sổ ghi chép`,
    picked.backup && `${new Set(picked.backup.candidates.map(c => c.key)).size} nhóm dữ liệu ứng dụng`,
  ].filter(Boolean) : [];
  return <>
    <section className="personal-section" id="settings-restore"><h3>Khôi phục và nhập</h3><div className="personal-group"><article className="personal-prose">
      <h3>Một chỗ cho mọi bản sao</h3>
      <p>Nhận tệp xuất dữ liệu (JSON) và bản sao các sổ. Ứng dụng đọc tệp, cho bạn chọn từng nhóm và xem trước rồi mới ghi; nhóm không chọn giữ nguyên.</p>
      <label className="personal-primary"><FileUp size={17} aria-hidden="true" />{busy ? 'Đang đọc tệp…' : picked ? 'Chọn tệp khác' : 'Chọn tệp để xem trước'}<input type="file" accept=".json,application/json" hidden disabled={busy} onChange={e => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
      {picked && <p role="status">Đã đọc {picked.name}: {parts.join(' và ')}.</p>}
      {error && <p role="alert" className="life-backup-error">{error}</p>}
    </article></div></section>
    {picked?.books && <LifeBooksBackup key={`books-${picked.id}`} part="restore" preset={picked.books} />}
    {picked?.books && picked.backup && <p className="personal-note"><Info size={15} aria-hidden="true" /><span>Khôi phục phần sổ trước: thay dữ liệu ứng dụng sẽ mở lại ứng dụng để áp dụng.</span></p>}
    {picked?.backup && <DataRestore key={`data-${picked.id}`} preset={picked.backup} />}
  </>;
}

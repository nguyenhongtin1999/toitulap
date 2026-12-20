'use client';
import { useEffect, useRef, useState } from 'react';
import { Laptop, LogOut, MonitorSmartphone, RefreshCw, Smartphone, Tablet } from 'lucide-react';
import { useAccount } from './account-provider';
import { lastSeenText, listAccountSessions, revokeAccountSession, revokeOtherAccountSessions, type AccountSession } from '../lib/account-sessions-client';

const iconFor = (label: string) => /^(iPhone|Android)/.test(label) ? Smartphone : /^iPad/.test(label) ? Tablet : /^(Mac|Windows|Linux|Chromebook)/.test(label) ? Laptop : MonitorSmartphone;

/** Thiết bị đã đăng nhập (Đợt 3, mục 3.2): xem các máy đang dùng tài khoản và đăng xuất từ xa. */
export function AccountDevices() {
  const account = useAccount();
  const accountId = account.session.account?.id || '';
  const [sessions, setSessions] = useState<AccountSession[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const [done, setDone] = useState('');
  const [reload, setReload] = useState(0);
  // Giữ chỗ cho bàn phím và trình đọc màn hình: mở hỏi lại thì vào nút Huỷ, huỷ thì về nút vừa bấm, xong thì về tiêu đề danh sách.
  const cancelRef = useRef<HTMLButtonElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const focusNext = useRef<string | null>(null);
  useEffect(() => { if (confirm) cancelRef.current?.focus(); }, [confirm]);
  useEffect(() => {
    const next = focusNext.current;
    if (!next) return;
    focusNext.current = null;
    const target = next === 'heading' ? headingRef.current
      : next === 'all' ? document.querySelector<HTMLElement>('button.personal-signins-all')
      : document.querySelector<HTMLElement>(`.personal-signin[data-id="${CSS.escape(next)}"] .personal-signin-out`);
    target?.focus();
  });
  useEffect(() => {
    if (!account.isMember) return;
    let live = true;
    listAccountSessions().then(result => { if (live) { setSessions(result.sessions); setError(''); } })
      .catch(failure => { if (live) setError(failure instanceof Error ? failure.message : 'Chưa tải được danh sách thiết bị.'); });
    return () => { live = false; };
  }, [account.isMember, accountId, reload]);

  if (!account.isMember) return <section className="personal-signins-guest">
    <p>Danh sách thiết bị chỉ có khi bạn đăng nhập. Bản xem thử lưu trên trình duyệt này, không có máy nào khác dùng chung.</p>
    <button type="button" className="personal-primary" onClick={() => void account.navigate('login')}>Đăng nhập</button>
  </section>;

  const run = async (key: string, work: () => Promise<{ sessions: AccountSession[]; revoked?: number }>, message: (result: { revoked?: number }) => string) => {
    setBusy(key); setError(''); setDone('');
    try { const result = await work(); setSessions(result.sessions); setConfirm(null); setDone(message(result)); focusNext.current = 'heading'; }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Chưa đăng xuất được. Hãy thử lại.'); }
    finally { setBusy(''); }
  };
  const others = sessions?.filter(item => !item.current) ?? [];
  return <>
    {error && <p className="personal-signins-error" role="alert">{error} <button type="button" onClick={() => { setError(''); setSessions(null); setReload(n => n + 1); }}><RefreshCw size={15} aria-hidden="true" />Tải lại</button></p>}
    {done && <p className="personal-signins-done" role="status">{done}</p>}
    {sessions === null && !error && <p className="personal-signins-loading" role="status">Đang tải danh sách thiết bị…</p>}
    {sessions && <section className="personal-section" aria-labelledby="personal-signins-title"><h3 id="personal-signins-title" ref={headingRef} tabIndex={-1}>{sessions.length} thiết bị đang đăng nhập</h3><div className="personal-group personal-signins">
      {sessions.map(item => { const Icon = iconFor(item.label); return <article key={item.id} className="personal-signin" data-row={item.label} data-id={item.id}>
        <div className="personal-signin-main"><span className="personal-row-icon" data-tint="mint" aria-hidden="true"><Icon size={19} strokeWidth={1.7} /></span><div><strong>{item.label}</strong><small>{item.current ? 'Máy này · đang dùng' : `${lastSeenText(item.lastSeen)} · đăng nhập ${new Date(item.signedInAt).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })}`}</small></div>
          {item.current ? <em>Máy này</em> : confirm !== item.id && <button type="button" className="personal-signin-out" disabled={!!busy} onClick={() => { setConfirm(item.id); setDone(''); }}>Đăng xuất</button>}</div>
        {confirm === item.id && <div className="personal-confirm"><p>Đăng xuất {item.label}? Máy đó cần đăng nhập lại để dùng tài khoản; dữ liệu đã lưu vào tài khoản vẫn còn.</p><div className="personal-button-pair"><button type="button" ref={cancelRef} onClick={() => { setConfirm(null); focusNext.current = item.id; }}>Huỷ</button><button type="button" disabled={!!busy} onClick={() => void run(item.id, () => revokeAccountSession(accountId, item.id), () => `Đã đăng xuất ${item.label}.`)}>{busy === item.id ? 'Đang đăng xuất…' : 'Đăng xuất'}</button></div></div>}
      </article>; })}
    </div></section>}
    {others.length > 1 && (confirm === 'others'
      ? <div className="personal-confirm personal-signins-all"><p>Đăng xuất {others.length} thiết bị khác? Chỉ máy này còn đăng nhập.</p><div className="personal-button-pair"><button type="button" ref={cancelRef} onClick={() => { setConfirm(null); focusNext.current = 'all'; }}>Huỷ</button><button type="button" disabled={!!busy} onClick={() => void run('others', () => revokeOtherAccountSessions(accountId), result => `Đã đăng xuất ${result.revoked ?? 0} thiết bị khác.`)}>{busy === 'others' ? 'Đang đăng xuất…' : 'Đăng xuất tất cả'}</button></div></div>
      : <button type="button" className="personal-danger-button personal-signins-all" disabled={!!busy} onClick={() => { setConfirm('others'); setDone(''); }}><LogOut size={16} aria-hidden="true" />Đăng xuất mọi thiết bị khác</button>)}
  </>;
}

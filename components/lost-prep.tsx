'use client';
import { useState } from 'react';
import { ClipboardList, Phone } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import type { LostInfo } from '../lib/life-spaces';
import { emptyLostInfo, lostFilledCount, lostInfoChange, lostInfoOf } from '../lib/tidy-more';
import { telHref } from '../lib/wellbeing-more';

// Chuẩn bị sẵn khi mất đồ: điền lúc bình thường, lúc mất điện thoại hay giấy tờ thì mở ra là có.
// Chỉ hiện trong Tình huống khẩn (mất điện thoại, mất giấy tờ); không chảy ra trang Hôm nay.
export function LostPrepPanel() {
  const papers = useLifeSpace('papers');
  const [form, setForm] = useState<(LostInfo & { error: string }) | null>(null), [message, setMessage] = useState('');
  if (!papers.ready) return null;
  const info = lostInfoOf(papers.items), filled = lostFilledCount(info), tel = info ? telHref(info.bankHotline) : null;
  const save = () => {
    if (!form) return;
    const { error: _e, ...data } = form; void _e;
    if (data.bankHotline && !telHref(data.bankHotline)) { setForm({ ...form, error: 'Số tổng đài chưa đúng.' }); return; }
    const r = papers.apply([lostInfoChange(data)]);
    if (!r.ok) { setForm({ ...form, error: r.reason }); return; }
    setMessage('Đã lưu phần chuẩn bị sẵn.'); setForm(null);
  };
  const rows: [string, string][] = info ? ([['Tổng đài khoá thẻ', info.bankHotline], ['Seri / IMEI điện thoại', info.phoneSerial], ['Bản sao giấy tờ để ở', info.backupDocsLocation], ['Ghi chú', info.note]] as [string, string][]).filter(([, v]) => v) : [];
  return <section className="lost-prep" aria-label="Chuẩn bị sẵn khi mất đồ">
    <header><ClipboardList size={18} aria-hidden="true" /><strong>Chuẩn bị sẵn khi mất đồ</strong><small>{filled}/3</small></header>
    {rows.length ? <dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{k === 'Tổng đài khoá thẻ' && tel ? <a href={tel}><Phone size={13} aria-hidden="true" />{v}</a> : v}</dd></div>)}</dl>
      : <p>Ghi trước số tổng đài khoá thẻ ngân hàng, số IMEI điện thoại (bấm *#06#) và nơi để bản sao giấy tờ. Lúc mất đồ, mọi thứ cần gọi và cần khai đã nằm sẵn ở đây.</p>}
    <button type="button" className="life-secondary" onClick={() => setForm({ ...(info ?? emptyLostInfo()), error: '' })}>{info ? 'Sửa' : 'Điền ngay'}</button>
    <p className="life-caption">Không ghi mật khẩu, mã PIN hay số thẻ vào đây. Phần này nằm trong sổ Giấy tờ, ở trên máy cho đến khi bạn lưu sổ vào tài khoản.</p>
    {message && <p className="life-caption" role="status">{message}</p>}
    {form && <LifeDialog title="Chuẩn bị sẵn khi mất đồ" onClose={() => setForm(null)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-primary" onClick={save}>Lưu</button></div>}>
      <div className="life-form">
        <label>Tổng đài khoá thẻ ngân hàng<input inputMode="tel" maxLength={20} value={form.bankHotline} placeholder="Số in ở mặt sau thẻ" onChange={e => setForm({ ...form, bankHotline: e.target.value, error: '' })} /></label>
        <label>Seri / IMEI điện thoại<input maxLength={40} value={form.phoneSerial} placeholder="Bấm *#06# để xem" onChange={e => setForm({ ...form, phoneSerial: e.target.value })} /></label>
        <label>Bản sao giấy tờ để ở đâu<input maxLength={120} value={form.backupDocsLocation} placeholder="VD: ảnh chụp trong hộp thư, bản giấy ở ngăn kéo" onChange={e => setForm({ ...form, backupDocsLocation: e.target.value })} /></label>
        <label>Ghi chú<textarea rows={2} maxLength={300} value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
        {form.error && <p className="habits-error" role="alert">{form.error}</p>}
      </div>
    </LifeDialog>}
  </section>;
}

'use client';
import { useState } from 'react';
import { Cloud, CloudOff, Smartphone } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import type { useLifeSpace } from './use-life-space';

// Same choice for every moved tool: kept on this device until the person turns saving on.
// beforeDisable runs first when saving to the account is turned off (for records that only exist there, such as photos).
export function LifeSyncCard({ space, what, stored, notify, beforeDisable, offNote }: { space: ReturnType<typeof useLifeSpace>; what: string; stored: string; notify: (message: string) => void; beforeDisable?: () => Promise<void>; offNote?: string }) {
  const [ask, setAsk] = useState<'on' | 'off' | null>(null);
  const offline = space.status === 'offline' || space.status === 'error';
  const confirm = () => {
    const choice = ask; setAsk(null);
    const run = choice === 'on' ? space.enableAccount() : (beforeDisable ? beforeDisable() : Promise.resolve()).then(() => space.disableAccount());
    void run.then(() => notify(choice === 'on' ? 'Đã bật lưu vào tài khoản.' : `Đã xoá bản trong tài khoản. Máy này vẫn giữ ${what}.`), () => notify('Chưa ngừng được. Kiểm tra kết nối rồi thử lại.'));
  };
  return <>
    {!space.member ? <section className="life-sync-card"><Smartphone size={20} aria-hidden="true" /><div><strong>Đang lưu trên trình duyệt này</strong><p>Đăng nhập để giữ {what} khi đổi máy.</p></div></section>
      : space.mode !== 'account' ? <section className="life-sync-card"><Smartphone size={20} aria-hidden="true" /><div><strong>Đang lưu trên máy này</strong><p>{space.message || `Chỉ máy này thấy ${what} của bạn.`}</p><button type="button" className="life-secondary" disabled={space.mode === 'unknown'} onClick={() => setAsk('on')}>Lưu vào tài khoản</button></div></section>
      : <section className="life-sync-card" data-state={space.status}>{offline ? <CloudOff size={20} aria-hidden="true" /> : <Cloud size={20} aria-hidden="true" />}<div>
        <strong>{space.status === 'saving' ? 'Đang lưu vào tài khoản…' : offline ? 'Chưa gửi được lên tài khoản' : 'Đã lưu vào tài khoản'}</strong>
        <p role={offline ? 'alert' : undefined}>{space.message || (space.pending ? `${space.pending} thay đổi đang chờ gửi.` : `Mở trên máy khác cũng thấy cùng ${what}.`)}</p>
        <div className="life-actions">{offline && <button type="button" className="life-secondary" onClick={() => void space.retry()}>Thử lại</button>}<button type="button" className="life-text-button" onClick={() => setAsk('off')}>Ngừng lưu vào tài khoản</button></div>
      </div></section>}
    {ask && <LifeDialog title={ask === 'on' ? `Lưu ${what} vào tài khoản?` : 'Ngừng lưu vào tài khoản?'} onClose={() => setAsk(null)} footer={<div className="life-actions"><button type="button" className="life-secondary" onClick={() => setAsk(null)}>Để sau</button><button type="button" className="life-primary" onClick={confirm}>{ask === 'on' ? 'Lưu vào tài khoản' : 'Ngừng và xoá bản tài khoản'}</button></div>}>
      {ask === 'on'
        ? <p>{stored} sẽ được lưu vào tài khoản, để mở được trên điện thoại hoặc máy khác. Bạn có thể tắt và xoá bản trong tài khoản bất cứ lúc nào.</p>
        : <p>Bản {what} trong tài khoản sẽ bị xoá. Máy này vẫn giữ đủ; các máy khác sẽ không cập nhật nữa.{offNote ? ` ${offNote}` : ''}</p>}
    </LifeDialog>}
  </>;
}

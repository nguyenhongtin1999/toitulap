'use client';
// Ví · Trang Cân nhắc mua: gõ giá một món rồi xem nó bằng mấy ngày chi tiêu, mấy bữa ăn, mấy giờ làm; thử trừ vào một hũ; chưa chắc thì để đó 48 giờ.
// Mức so sánh do người dùng gõ, để trống thì lấy từ chính sổ của họ (lib/wallet-pages.ts · usualCosts), sổ chưa có gì thì ô chờ số liệu. Không kết luận nên mua hay không.
import { useState, type ReactNode } from 'react';
import { RotateCcw, Scale, X } from 'lucide-react';
import { useLife } from './life-workspace';
import { useMoneyBook } from './use-money-book';
import { useMoneyChanges } from './use-money-changes';
import { Pic } from './wallet-home-cards';
import { HeroAmount, HeroTag, MoneyLine, PageHero, WalletPage, WayRow } from './wallet-page-kit';
import { Facts, HeroBlocks, PickRow, jarTone, JAR_PICTURES } from './wallet-page-parts';
import { openSavingTab } from './saving-wealth';
import { readAmount } from '../lib/everyday-math.mjs';
import { uid, type Finance } from '../lib/everyday';
import { dayKey } from '../lib/habits';
import { vnd } from '../lib/ledger';
import { newWish } from '../lib/money-insights';
import { budgetCycleSummary } from '../lib/wallet-budget.mjs';
import { costBlocks, usualCosts } from '../lib/wallet-pages';
import { wordPicture, type PictureId } from '../lib/wallet-picture';
import { roundMoney } from '../lib/wallet-widget';
import type { LifeItem } from '../lib/life-spaces';
import type { PageTone } from './wallet-page-kit';

/** 0,4 · 6,5 · 48 · 178 nghìn: số nhỏ giữ một chữ số lẻ, số lớn thì làm tròn, rất lớn (đang gõ dở mức chi, món tiền tỷ) thì viết gọn để không tràn ô. */
const times = (n: number) => n >= 999_950 ? `${(Math.round(n / 1e5) / 10).toLocaleString('vi-VN')} triệu` : n >= 10_000 ? `${Math.round(n / 1000).toLocaleString('vi-VN')} nghìn` : (n >= 20 ? Math.round(n) : Math.round(n * 10) / 10).toLocaleString('vi-VN');
const stamp = () => Date.now();
type Legacy = { buyName?: string; buyPrice?: string };

export function CompareWorkspace({ finance, hidden, eye, tips, done, legacy, notify, onSave, onOpen }: { finance: Finance; hidden: boolean; eye: ReactNode; tips: ReactNode; done: ReactNode; /** Món ghi ở bản app rất cũ, nếu còn. */ legacy: Legacy; notify: (text: string) => void; /** `text`: báo vừa làm gì, kèm nút Hoàn tác. */ onSave: (next: Finance, text?: string) => boolean; onOpen: (tool: string) => void }) {
  const life = useLife(), book = useMoneyBook(), { apply, done: added } = useMoneyChanges(notify, book), { compare } = finance, title = compare.title.trim(), price = readAmount(compare.price), today = dayKey(new Date()), usual = usualCosts(book.items as readonly LifeItem[], today), [jar, setJar] = useState('');
  const brief = (n: number) => hidden ? '••••' : roundMoney(n), set = (patch: Partial<Finance['compare']>, text?: string) => onSave({ ...finance, compare: { ...compare, ...patch } }, text), typedDay = readAmount(compare.dayCost), typedMeal = readAmount(compare.mealCost), day = typedDay ?? usual.day, meal = typedMeal ?? usual.meal;
  const per = (unit: number | null) => price !== null && unit ? price / unit : null, days = per(day), blocks = costBlocks(days ?? 0), picture: PictureId = title ? wordPicture(title) ?? 'shopping' : 'shopping';
  const measures: readonly { name: string; unit: string; value: number | null; one: number | null; picture: PictureId; tone: PageTone }[] = [{ name: 'Ngày chi tiêu', unit: 'ngày', value: days, one: day, picture: 'week', tone: 'sky' }, { name: 'Bữa ăn', unit: 'bữa', value: per(meal), one: meal, picture: 'meal', tone: 'peach' }, { name: 'Giờ làm', unit: 'giờ', value: per(usual.hour), one: usual.hour, picture: 'work', tone: 'mint' }];
  const plan = budgetCycleSummary(finance), envelope = plan && (plan.envelopes.find(e => e.id === jar) ?? plan.envelopes.find(e => e.key === 'leisure') ?? plan.envelopes[0]), left = envelope && envelope.keep !== null && price !== null ? envelope.keep - price : null;
  const named = () => { if (title) return true; notify('Ghi tên món trước đã.'); return false; };
  const wait = () => { if (!named()) return; if (!price) { notify('Nhập giá món để app cộng vào số tiền đang giữ lại.'); return; } apply([newWish({ name: title, price }, stamp(), today)], `Đã để ${title} chờ 48 giờ.`, true); };
  const later = () => { if (!named()) return; if (life.values.shopping.items.some(i => !i.deletedAt && i.title.toLocaleLowerCase('vi-VN') === title.toLocaleLowerCase('vi-VN'))) { notify('Món này đã có trong danh sách mua.'); return; }
    if (life.set('shopping', { ...life.values.shopping, updatedAt: stamp(), items: [{ id: uid(), title, quantity: 1, unit: 'món', price: compare.price, need: 'later', bought: false, source: 'Món định mua' }, ...life.values.shopping.items] })) notify('Đã lưu món vào Để sau, ở danh sách Cần mua.'); };

  return <WalletPage name="compare">
    <PageHero hue="blue" label="Cân nhắc mua" picture={picture} tag={<HeroTag Icon={Scale}>Cân nhắc mua</HeroTag>} lead={<>Giá món này{price !== null && eye}</>} value={hidden && price !== null ? '••••' : <HeroAmount label="Giá món đang cân nhắc" value={compare.price} onChange={value => set({ price: value })} hint="Nhập giá" />}
      sub={days !== null ? <>Bằng <b>{times(days)} ngày</b> chi tiêu của bạn</> : price === null ? 'Xem nó bằng mấy ngày chi tiêu của bạn' : 'Ghi chi tiêu vài tuần để so được'}>
      <HeroBlocks label={days === null ? 'Chưa đủ số để so' : `Khoảng ${times(blocks.count)} trên ${blocks.total} ô, mỗi ô một ${blocks.unit}`} count={blocks.count} total={blocks.total} />
      <p className="wq-ends"><span>Mỗi ô là một {blocks.unit}</span><span>{day ? `${brief(day)} mỗi ngày` : 'Chưa có mức chi'}</span></p>
      {(title || compare.price) && <div className="wq-do"><button type="button" onClick={() => { set({ title: '', price: '' }, title ? `Đã xoá ${title}. Nhập món khác nhé.` : 'Đã xoá giá vừa nhập.'); }}><RotateCcw size={17} strokeWidth={2.4} aria-hidden="true" />Xem món khác</button></div>}
    </PageHero>
    {done}{added}

    <section className="wh-card" aria-labelledby="wq-item"><div className="wh-head"><h3 className="wh-title" id="wq-item">Món đang cân nhắc</h3></div>
      <label className="wq-find"><input value={compare.title} maxLength={120} enterKeyHint="done" autoComplete="off" placeholder="tai nghe, giày, máy lọc khí…" aria-label="Tên món đang cân nhắc" onChange={e => set({ title: e.target.value })} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />{compare.title && <button type="button" aria-label="Xoá tên món" onClick={() => set({ title: '' })}><X size={18} strokeWidth={2.4} aria-hidden="true" /></button>}</label>
      <ul className="wq-trio">{measures.map(m => <li key={m.name} data-tone={m.tone}><Pic id={m.picture} later /><b data-size={(m.value ?? 0) >= 10_000 ? 's' : (m.value ?? 0) >= 1000 ? 'm' : undefined}>{m.value === null && price !== null ? 'Chưa rõ' : <>{times(m.value ?? 0)}{(m.value ?? 0) < 10_000 && <small>{m.unit}</small>}</>}</b><span>{m.name}</span></li>)}</ul>
      {!title && legacy.buyName && <WayRow plain picture="boxes" tone="gray" title={`Lấy lại món cũ: ${legacy.buyName}`} text={`Ghi ở bản trước${readAmount(legacy.buyPrice) ? `, giá ${brief(readAmount(legacy.buyPrice)!)}` : ''}`} onClick={() => set({ title: legacy.buyName!.slice(0, 120), price: readAmount(legacy.buyPrice) === null ? '' : legacy.buyPrice! }, `Đã lấy lại ${legacy.buyName}.`)} />}</section>

    <section className="wh-card" aria-labelledby="wq-base"><div className="wh-head"><h3 className="wh-title" id="wq-base">So với mức nào</h3></div>
      <MoneyLine label="Chi một ngày" value={compare.dayCost} hint={usual.day ? brief(usual.day) : 'Nhập mức'} hidden={hidden} onChange={value => set({ dayCost: value })} /><MoneyLine label="Chi một bữa" value={compare.mealCost} hint={usual.meal ? brief(usual.meal) : 'Nhập mức'} hidden={hidden} onChange={value => set({ mealCost: value })} />
      <p className="wq-note">{typedDay === 0 || typedMeal === 0 ? 'Mức 0 đồng không so được. ' : ''}{usual.day || usual.meal ? 'Số mờ lấy từ sổ của bạn trong 60 ngày qua, gõ số khác để so theo ý mình.' : 'Gõ mức chi của bạn, hoặc ghi chi tiêu vài tuần để app tự lấy từ sổ.'}{usual.hour ? ` Mỗi giờ làm tính là ${brief(usual.hour)}, theo lương hoặc ca làm bạn đã ghi.` : ''}</p></section>

    {plan && envelope ? <section className="wh-card" aria-labelledby="wq-jarfit"><div className="wh-head"><h3 className="wh-title" id="wq-jarfit">Nếu lấy tiền từ hũ</h3><button type="button" className="wh-new" onClick={() => onOpen('budget')}>Xem kỳ này</button></div>
      <PickRow label="Chọn hũ để thử" value={envelope.id}>{plan.envelopes.map(e => <button type="button" key={e.id} data-pic="" aria-pressed={e.id === envelope.id} onClick={() => setJar(e.id)}><span className="wq-tile" data-tone={jarTone(e.tone)}><Pic id={JAR_PICTURES[e.key ?? ''] ?? 'wallet'} later /></span>{e.name}</button>)}</PickRow>
      <Facts rows={[{ label: 'Hũ đang giữ', value: envelope.keep === null ? 'Chưa đặt' : hidden ? '••••' : vnd(envelope.keep) }, { label: title || 'Món này', value: price === null ? 'Chưa nhập giá' : `−${hidden ? '••••' : vnd(price)}` }, { label: left !== null && left < 0 ? 'Vượt hũ' : 'Hũ còn lại', value: left === null ? 'Chưa đủ số' : hidden ? '••••' : vnd(Math.abs(left)), bad: left !== null && left < 0, total: true }]} />
      <p className="wq-note">{envelope.committed > 0 ? `Hũ này còn phải trả ${brief(envelope.committed)} cho khoản đang chờ. ` : ''}Chỉ là phép thử, chưa ghi mua hay trừ tiền.{plan.reconciled ? '' : ' Số tiền hiện có đang chờ bạn xem lại.'}</p></section>
      : <section className="wh-card wq-tips"><ul><li><WayRow picture="savings" tone="mint" title="Thử xem lấy từ hũ nào" text="Lập kế hoạch kỳ này rồi so ngay ở đây" onClick={() => onOpen('budget')} /></li></ul></section>}

    <section className="wh-card wq-tips" aria-labelledby="wq-notyet"><div className="wh-head"><h3 className="wh-title" id="wq-notyet">Chưa chắc thì để đó</h3><button type="button" className="wh-new" onClick={() => { openSavingTab('wish'); onOpen('saving'); }}>Đang chờ</button></div>
      <ul><li><WayRow picture="shift" tone="yellow" title="Chờ 48 giờ rồi quyết" text="Hết giờ thì chọn mua hay thôi" onClick={wait} /></li><li><WayRow picture="boxes" tone="violet" title="Lưu vào Để sau" text="Nằm trong danh sách Cần mua" onClick={later} /></li></ul></section>
    {tips}
  </WalletPage>;
}

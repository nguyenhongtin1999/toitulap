'use client';
// Trang Ở ghép theo kiểu trang Học tập, Thói quen, Tiến độ, Ký ức và Liên lạc (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
// Năm phần ở thanh đáy: Nhà mình, Quy ước, Việc nhà, Tiền chung, Mở lời. Tệp này giữ hai sổ, phần đang mở và chồng bảng; mỗi phần cùng các
// bảng của nó nằm ở tệp riêng (roommate-home, -rules, -chores, -board, -money, -talk). Người ở cùng và khoản chung là nhóm chia tiền loại “Ở ghép” trong Ví.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BrushCleaning, ClipboardCheck, HandCoins, House, MessageCircle, type LucideIcon } from 'lucide-react';
import { BentoDock } from './bento-dock';
import { HabitSyncPanel } from './habit-parts';
import { LifeSyncCard } from './life-sync-card';
import { MonthPanel } from './roommate-board';
import { ChoresPart, TurnFormPanel, TurnPanel } from './roommate-chores';
import { AddPanel, GuestFormPanel, GuestPanel, HomePart, HousesPanel, PersonFormPanel, PersonPanel } from './roommate-home';
import { BillFormPanel, BillPanel, MoneyPart, OwedPanel, SpendFormPanel, SpendPanel } from './roommate-money';
import type { Desk, Sheet, Tab } from './roommate-parts';
import { CardPanel, RuleFormPanel, RulePanel, RulesPart } from './roommate-rules';
import { TalkPart, WritePanel } from './roommate-talk';
import { useLifeSpace } from './use-life-space';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { dayKey } from '../lib/habits';
import { agreedIds, billViews, guestViews, houseOf, ruleViews, turnViews, undoHouse, type HouseChanges } from '../lib/shared-home';
import type { TalkId } from '../lib/shared-home-look';

// Thanh đáy: phần đang mở hiện tên đầy đủ, các phần khác hiện chữ ngắn.
const HOUSE_TABS: [Tab, string, string, LucideIcon][] = [['home', 'Nhà mình', 'Nhà', House], ['rules', 'Quy ước', 'Quy ước', ClipboardCheck], ['chores', 'Việc nhà', 'Việc', BrushCleaning], ['money', 'Tiền chung', 'Tiền', HandCoins], ['talk', 'Mở lời', 'Nhắn', MessageCircle]];
const ADD: Record<Tab, [string, Sheet]> = {
  home: ['Thêm vào nhà mình', { kind: 'add' }], rules: ['Thêm một điều', { kind: 'rule-form', id: null }], chores: ['Thêm việc nhà', { kind: 'turn-form', id: null }],
  money: ['Ghi khoản chung', { kind: 'spend-form', id: null }], talk: ['Soạn lời khác', { kind: 'write', title: 'Soạn lời khác', text: '' }],
};
const minuteOf = (time: Date) => Math.floor(time.getTime() / 60_000);
/** Giờ hiện tại, tự nhích theo từng phút để “còn bao lâu” và “hôm nay” luôn đúng. */
function useMinute() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(old => { const next = new Date(); return minuteOf(next) === minuteOf(old) ? old : next; }), timer = setInterval(tick, 5000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', tick); };
  }, []);
  return now;
}

type Props = { /** Các điều đã ghi nhận ở bản cũ; cũng là danh sách mà Trợ lý, Xem nhanh và Bộ sưu tập đang đọc. */ agreements: readonly string[]; onAgreements: (ids: string[]) => void; /** Danh sách trên đã đọc xong từ máy. */ ready: boolean; onOpenWallet: () => void; onOpenChores: () => void; notify: (message: string, undo?: () => void) => void; initialQuick?: QuickViewLaunch | null };
export function RoommateWorkspace({ agreements, onAgreements, ready, onOpenWallet, onOpenChores, notify, initialQuick }: Props) {
  const book = useLifeSpace('home'), purse = useLifeSpace('money'), home = book.items, money = purse.items, now = useMinute(), today = dayKey(now);
  const [tab, setTab] = useState<Tab>(() => HOUSE_TABS.find(([id]) => id === initialQuick?.view)?.[0] ?? 'home'), [topic, setTopic] = useState<TalkId>('dishes'), [sheets, setSheets] = useState<Sheet[]>([]);
  // Điều đã ghi nhận ở bản cũ mà chưa có trong Sổ nhà: chụp lại một lần lúc mở, nên bỏ chốt rồi bấm Hoàn tác vẫn trở về đúng như trước.
  const [legacy, setLegacy] = useState<readonly string[] | null>(null);
  if (!legacy && ready && book.ready) setLegacy(agreements.filter(id => !home.some(item => item.id === `hr-${id}`)));
  const house = useMemo(() => houseOf(home, money), [home, money]), rules = useMemo(() => ruleViews(home, legacy ?? []), [home, legacy]);
  const turns = useMemo(() => turnViews(home, house, today), [home, house, today]), bills = useMemo(() => billViews(home, house, today), [home, house, today]), guests = useMemo(() => guestViews(home, today), [home, today]);
  useEffect(() => { if (!legacy) return; const ids = agreedIds(rules); if (ids.join() !== agreements.join()) onAgreements(ids); }, [legacy, rules, agreements, onAgreements]);
  const page = useRef<HTMLDivElement>(null), shown = useRef(tab);
  // Sang phần khác thì xem từ đầu trang.
  useLayoutEffect(() => { if (shown.current === tab) return; shown.current = tab; page.current?.closest('.mini-app-scroll')?.scrollTo({ top: 0 }); }, [tab]);
  // Bảng nói về thứ không còn nữa thì đóng theo, và bỏ hẳn để bấm Hoàn tác thì nó không tự bật lên lại.
  const has = (list: readonly { id: string }[], id: string | null) => id === null || list.some(row => row.id === id);
  const alive = (sheet: Sheet) => sheet.kind === 'rule' || sheet.kind === 'rule-form' ? has(rules, sheet.id) : sheet.kind === 'turn' || sheet.kind === 'turn-form' ? has(turns, sheet.id) : sheet.kind === 'bill' || sheet.kind === 'bill-form' ? has(bills, sheet.id)
    : sheet.kind === 'spend' || sheet.kind === 'spend-form' ? has(house.group?.expenses ?? [], sheet.id) : sheet.kind === 'guest' || sheet.kind === 'guest-form' ? has(guests, sheet.id) : sheet.kind === 'person' || sheet.kind === 'person-form' ? sheet.name === null || house.people.includes(sheet.name)
      : sheet.kind === 'owed' ? !!house.group?.transfers.some(row => row.from === sheet.from && row.to === sheet.to) : sheet.kind === 'card' ? rules.some(rule => rule.agreed) : true;
  const open = sheets.filter(alive), opened = book.ready && purse.ready && !!legacy;
  useEffect(() => { if (opened && open.length < sheets.length) setSheets(open); });
  if (!opened) return <div className="mini-app-content life-app roommate-app tq hk"><p role="status">Đang mở sổ nhà…</p></div>;

  /** Sổ tiền lưu trước, Sổ nhà lưu sau; Sổ nhà không lưu được thì sổ tiền trở về như cũ. */
  const run = (changes: HouseChanges) => {
    const first = changes.money?.length ? purse.apply(changes.money) : null;
    if (first && !first.ok) return first;
    const second = changes.home?.length ? book.apply(changes.home) : null;
    if (second && !second.ok && first) purse.apply(undoHouse(home, money, changes).money!);
    return second ?? first ?? { ok: true as const };
  };
  // Việc nào cũng cần biết chia cho ai: nhà chưa có ai khác thì thêm một người trước, xong mới mở tiếp biểu mẫu.
  const needs = (sheet: Sheet): Sheet => house.people.length < 2 && ['turn-form', 'bill-form', 'spend-form', 'guest-form'].includes(sheet.kind) ? { kind: 'person-form', name: null, then: sheet } : sheet;
  const desk: Desk = {
    home, money, today, minutes: now.getHours() * 60 + now.getMinutes(), hour: now.getHours(), house, rules, turns, bills, guests, notify,
    save: (changes, message) => {
      const before = undoHouse(home, money, changes), result = run(changes);
      if (!result.ok) { notify(result.reason); return false; }
      if (message) notify(message, () => { const back = run(before); notify(back.ok ? 'Đã hoàn tác.' : back.reason); });
      return true;
    },
    // Mở lại thứ đang nằm sẵn bên dưới thì quay về đó, không chồng thêm. Lời báo của việc trước được cất đi để không nằm đè lên bảng.
    open: sheet => { const next = needs(sheet), key = JSON.stringify(next); window.dispatchEvent(new Event('ttl-ticket-open')); setSheets(list => { const at = list.findIndex(other => JSON.stringify(other) === key); return at < 0 ? [...list, next] : list.slice(0, at + 1); }); },
    back: () => setSheets(list => list.slice(0, -1)),
    swap: (sheet, sure = false) => setSheets(list => [...list.slice(0, -1), sure ? sheet : needs(sheet)]),
    show: setTab, talkAbout: id => { setSheets([]); setTopic(id); setTab('talk'); }, openWallet: onOpenWallet, openChores: onOpenChores,
  };

  return <div className="mini-app-content life-app roommate-app tq hk">
    <div className="tq-page" ref={page} key={tab}>
      {tab === 'home' && <HomePart desk={desk} />}
      {tab === 'rules' && <RulesPart desk={desk} />}
      {tab === 'chores' && <ChoresPart desk={desk} />}
      {tab === 'money' && <MoneyPart desk={desk} />}
      {tab === 'talk' && <TalkPart desk={desk} topic={topic} onTopic={setTopic} />}
      {tab === 'home' && <LifeSyncCard space={book} what="sổ nhà" stored="Quy ước, việc nhà xoay vòng, khoản hằng tháng, khách ghé và mọi thứ đã ghi trong trang Nhà ở" notify={notify} Panel={HabitSyncPanel} />}
    </div>
    <div className="tq-dock"><BentoDock label="Phần" accent="sky" current={tab} onPick={id => setTab(id as Tab)} items={HOUSE_TABS.map(([id, label, short, icon]) => ({ id, label, short: id === tab ? label : short, icon }))} add={{ label: ADD[tab][0], onClick: () => desk.open(ADD[tab][1]) }} /></div>
    {open.map((sheet, i) => <SheetPanel key={`${i}:${JSON.stringify(sheet)}`} sheet={sheet} desk={desk} />)}
  </div>;
}

function SheetPanel({ sheet, desk }: { sheet: Sheet; desk: Desk }) {
  switch (sheet.kind) {
    case 'rule': return <RulePanel id={sheet.id} desk={desk} />;
    case 'rule-form': return <RuleFormPanel id={sheet.id} desk={desk} />;
    case 'card': return <CardPanel desk={desk} />;
    case 'turn': return <TurnPanel id={sheet.id} desk={desk} />;
    case 'turn-form': return <TurnFormPanel id={sheet.id} start={sheet.start} desk={desk} />;
    case 'month': return <MonthPanel name={sheet.name} desk={desk} />;
    case 'bill': return <BillPanel id={sheet.id} desk={desk} />;
    case 'bill-form': return <BillFormPanel id={sheet.id} start={sheet.start} desk={desk} />;
    case 'spend': return <SpendPanel id={sheet.id} desk={desk} />;
    case 'spend-form': return <SpendFormPanel id={sheet.id} start={sheet.start} desk={desk} />;
    case 'owed': return <OwedPanel from={sheet.from} to={sheet.to} desk={desk} />;
    case 'guest': return <GuestPanel id={sheet.id} desk={desk} />;
    case 'guest-form': return <GuestFormPanel id={sheet.id} desk={desk} />;
    case 'person': return <PersonPanel name={sheet.name} desk={desk} />;
    case 'person-form': return <PersonFormPanel name={sheet.name} then={sheet.then} desk={desk} />;
    case 'write': return <WritePanel title={sheet.title} text={sheet.text} talk={sheet.talk} desk={desk} />;
    case 'add': return <AddPanel desk={desk} />;
    case 'houses': return <HousesPanel desk={desk} />;
  }
}

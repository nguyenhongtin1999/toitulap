'use client';
// Trang Liên lạc theo kiểu trang Học tập, Thói quen, Tiến độ và Ký ức (ScreenBench · Color Bento, MIT © 2026 ScreenBench).
// Năm phần ở thanh đáy: Mọi người, Ngày, Mượn, Quà, Pin. Tệp này giữ sổ, phần đang mở và chồng bảng; mỗi phần có tệp riêng
// (people-home, people-lend, people-gifts, people-battery), các bảng của người và ngày ở people-panels.
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BatteryMedium, CalendarHeart, Gift, Handshake, Users, type LucideIcon } from 'lucide-react';
import { BentoDock } from './bento-dock';
import { HabitSyncPanel } from './habit-parts';
import { LifeSyncCard } from './life-sync-card';
import { BatteryPart, MeetFormPanel, MeetsPanel } from './people-battery';
import { GiftFormPanel, GiftPanel, GiftsPart, GotFormPanel, GotPanel, type GiftSide } from './people-gifts';
import { DatesPart, PeoplePart } from './people-home';
import { LendFormPanel, LendPart, LentPanel } from './people-lend';
import { DateFormPanel, DatePanel, LogPanel, PersonFormPanel, PersonPanel, SearchPanel, WritePanel } from './people-panels';
import type { Desk, Sheet } from './people-parts';
import { useLifeSpace } from './use-life-space';
import type { QuickViewLaunch } from '../lib/app-quick-actions';
import { dayKey } from '../lib/habits';
import { dateViews, personViews } from '../lib/people';
import { giftLooks, personTones, undoOf } from '../lib/people-look';

type PeopleTab = 'people' | 'dates' | 'lend' | 'gifts' | 'battery';
// Thanh đáy: chữ ngắn cho mắt, tên đầy đủ cho trình đọc màn hình.
const PEOPLE_TABS: [PeopleTab, string, string, LucideIcon][] = [['people', 'Mọi người', 'Mọi người', Users], ['dates', 'Ngày quan trọng', 'Ngày', CalendarHeart], ['lend', 'Đồ cho mượn', 'Mượn', Handshake], ['gifts', 'Quà tặng', 'Quà', Gift], ['battery', 'Pin xã hội', 'Pin', BatteryMedium]];

export function PeopleWorkspace({ notify, initialQuick }: { notify: (message: string, undo?: () => void) => void; initialQuick?: QuickViewLaunch | null }) {
  const space = useLifeSpace('people'), today = dayKey(new Date()), { items } = space;
  const people = useMemo(() => personViews(items, today), [items, today]), dates = useMemo(() => dateViews(items, today), [items, today]), toneOf = useMemo(() => personTones(items), [items]), giftLook = useMemo(() => giftLooks(items), [items]);
  const [tab, setTab] = useState<PeopleTab>(() => PEOPLE_TABS.find(([id]) => id === initialQuick?.view)?.[0] ?? 'people'), [side, setSide] = useState<GiftSide>('give');
  const [sheets, setSheets] = useState<Sheet[]>(() => initialQuick?.view === 'new' ? [{ kind: 'person-form', id: null }] : []);
  const page = useRef<HTMLDivElement>(null), shown = useRef(tab);
  // Sang phần khác thì xem từ đầu trang.
  useLayoutEffect(() => { if (shown.current === tab) return; shown.current = tab; page.current?.closest('.mini-app-scroll')?.scrollTo({ top: 0 }); }, [tab]);
  if (!space.ready) return <div className="mini-app-content life-app people-app tq hk"><p role="status">Đang mở danh bạ…</p></div>;

  // Bảng nói về thứ không còn nữa thì tự đóng theo.
  const open = sheets.filter(sheet => !('id' in sheet) || sheet.id === null || items.some(item => item.id === sheet.id));
  const desk: Desk = {
    items, today, people, dates, toneOf, giftLook, notify,
    save: (changes, message, undo = false) => {
      const before = undo ? undoOf(items, changes) : null, result = space.apply(changes);
      if (!result.ok) { notify(result.reason); return false; }
      // Bỏ hẳn bảng của thứ vừa xoá, để bấm Hoàn tác thì thứ đó trở lại mà bảng cũ không tự bật lên.
      const gone = new Set(changes.filter(change => 'deleted' in change).map(change => change.id));
      if (gone.size) setSheets(list => list.filter(sheet => !('id' in sheet) || sheet.id === null || !gone.has(sheet.id)));
      if (message) notify(message, before ? () => { const back = space.apply(before); notify(back.ok ? 'Đã hoàn tác.' : back.reason); } : undefined);
      return true;
    },
    // Mở lại thứ đang nằm sẵn bên dưới thì quay về đó, không chồng thêm. Lời báo của việc trước được cất đi để không nằm đè lên bảng.
    open: sheet => { window.dispatchEvent(new Event('ttl-ticket-open')); setSheets(list => { const key = JSON.stringify(sheet), at = list.findIndex(other => JSON.stringify(other) === key); return at < 0 ? [...list, sheet] : list.slice(0, at + 1); }); },
    back: () => setSheets(open.slice(0, -1)),
    swap: sheet => setSheets(list => [...list.slice(0, -1), sheet]),
  };
  const ADD: Record<PeopleTab, [string, Sheet]> = {
    people: ['Thêm người', { kind: 'person-form', id: null }], dates: ['Thêm ngày quan trọng', { kind: 'date-form', id: null }], lend: ['Ghi món cho mượn', { kind: 'lend-form', id: null }],
    gifts: side === 'got' ? ['Ghi quà đã nhận', { kind: 'got-form', id: null }] : ['Thêm quà sẽ tặng', { kind: 'gift-form', id: null }], battery: ['Ghi buổi gặp', { kind: 'meet-form', id: null }],
  };

  return <div className="mini-app-content life-app people-app tq hk">
    <div className="tq-page" ref={page} key={tab}>
      {tab === 'people' && <PeoplePart desk={desk} onDates={() => setTab('dates')} />}
      {tab === 'dates' && <DatesPart desk={desk} />}
      {tab === 'lend' && <LendPart desk={desk} />}
      {tab === 'gifts' && <GiftsPart desk={desk} side={side} onSide={setSide} />}
      {tab === 'battery' && <BatteryPart desk={desk} />}
      <LifeSyncCard space={space} what="danh bạ giữ liên lạc" stored="Tên, số điện thoại, lần liên lạc, ngày quan trọng, đồ cho mượn, quà tặng và pin xã hội bạn đã ghi" notify={notify} Panel={HabitSyncPanel} />
    </div>
    <div className="tq-dock"><BentoDock label="Phần" accent="lavender" current={tab} onPick={id => setTab(id as PeopleTab)} items={PEOPLE_TABS.map(([id, label, short, icon]) => ({ id, label, short, icon }))} add={{ label: ADD[tab][0], onClick: () => desk.open(ADD[tab][1]) }} /></div>
    {open.map((sheet, i) => <SheetPanel key={`${i}:${sheet.kind}:${'id' in sheet ? sheet.id : ''}`} sheet={sheet} desk={desk} />)}
  </div>;
}

function SheetPanel({ sheet, desk }: { sheet: Sheet; desk: Desk }) {
  switch (sheet.kind) {
    case 'person': return <PersonPanel id={sheet.id} desk={desk} />;
    case 'log': return <LogPanel id={sheet.id} how={sheet.how} desk={desk} />;
    case 'write': return <WritePanel about={sheet.about} id={sheet.id} start={sheet.text} desk={desk} />;
    case 'person-form': return <PersonFormPanel id={sheet.id} start={sheet.start} desk={desk} />;
    case 'search': return <SearchPanel desk={desk} />;
    case 'date': return <DatePanel id={sheet.id} desk={desk} />;
    case 'date-form': return <DateFormPanel id={sheet.id} start={sheet.start} desk={desk} />;
    case 'lend': return <LentPanel id={sheet.id} desk={desk} />;
    case 'lend-form': return <LendFormPanel id={sheet.id} desk={desk} />;
    case 'gift': return <GiftPanel id={sheet.id} desk={desk} />;
    case 'gift-form': return <GiftFormPanel id={sheet.id} start={sheet.start} desk={desk} />;
    case 'got': return <GotPanel id={sheet.id} desk={desk} />;
    case 'got-form': return <GotFormPanel id={sheet.id} desk={desk} />;
    case 'meet-form': return <MeetFormPanel id={sheet.id} energy={sheet.energy} desk={desk} />;
    case 'meets': return <MeetsPanel desk={desk} />;
  }
}

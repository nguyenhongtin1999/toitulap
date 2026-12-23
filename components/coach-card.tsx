'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronRight, Mail, Settings2, Sparkles, X, Zap } from 'lucide-react';
import { LifeDialog } from './life-dialog';
import { useLifeSpace } from './use-life-space';
import { useMoneyBook } from './use-money-book';
import { useLife } from './life-workspace';
import { useMealWater } from './wellness-panel';
import { ArticleLink } from './life-article';
import { AUTO_RULES } from '../lib/life-spaces';
import { AUTO_LABELS, autoChange, autoStateOf, letterViews, missingLetters, runRules, smartSuggestions, withLog, type CoachBooks } from '../lib/coach';
import { uid } from '../lib/everyday';

export type OpenTarget = (app: string, view?: string) => void;
const DISMISS_KEY = 'ttl-coach-dismiss-v1';
const readDismissed = (today: string): string[] => { try { const v = JSON.parse(localStorage.getItem(DISMISS_KEY) ?? 'null'); return v && v.day === today && Array.isArray(v.keys) ? v.keys.filter((k: unknown) => typeof k === 'string') : []; } catch { return []; } };
const writeDismissed = (today: string, keys: string[]) => { try { localStorage.setItem(DISMISS_KEY, JSON.stringify({ day: today, keys })); } catch { /* storage may be unavailable */ } };
const SUGGESTION_ARTICLES: Record<string, string> = { 'fund-thin': 'quy-du-phong', 'sleep-energy': 'pin-co-the', 'screen-over': 'man-hinh', 'workout-idle': 'tap-luyen' };

// The books the suggestions and rules read; loaded once for the card.
export function useCoachBooks() {
  const s = { habits: useLifeSpace('habits'), money: useMoneyBook(), chores: useLifeSpace('chores'), health: useLifeSpace('health'), learning: useLifeSpace('learning'), goals: useLifeSpace('goals'), people: useLifeSpace('people'), quit: useLifeSpace('quit'), mood: useLifeSpace('mood'), papers: useLifeSpace('papers'), garage: useLifeSpace('garage'), home: useLifeSpace('home'), kitchen: useLifeSpace('kitchen'), coach: useLifeSpace('coach') };
  const water = useMealWater();
  const ready = Object.values(s).every(x => x.ready) && water.ready;
  const books = useMemo<CoachBooks>(() => ({ habits: s.habits.items, money: s.money.items, chores: s.chores.items, health: s.health.items, learning: s.learning.items, goals: s.goals.items, people: s.people.items, quit: s.quit.items, mood: s.mood.items, papers: s.papers.items, garage: s.garage.items, home: s.home.items, kitchen: s.kitchen.items, coach: s.coach.items, water: water.rows, waterGoal: water.goal }),
    [s.habits.items, s.money.items, s.chores.items, s.health.items, s.learning.items, s.goals.items, s.people.items, s.quit.items, s.mood.items, s.papers.items, s.garage.items, s.home.items, s.kitchen.items, s.coach.items, water.rows, water.goal]);
  return { books, ready, coach: s.coach };
}

// Cò gợi ý: gợi ý từ dữ liệu, kết quả của quy tắc tự động và thư mới từ Cò.
export function CoachTodayCard({ today, onOpen }: { today: string; onOpen: OpenTarget }) {
  const { books, ready, coach } = useCoachBooks();
  const life = useLife();
  const [settings, setSettings] = useState(false);
  const [more, setMore] = useState(false);
  const [dismissed, setDismissed] = useState<string[]>(() => typeof window === 'undefined' ? [] : readDismissed(today));
  const state = autoStateOf(coach.items);
  const pantry = useMemo(() => (life.values.pantry?.items ?? []).map(i => ({ id: i.id, title: i.title, expiry: i.expiry, used: i.used })), [life.values.pantry]);
  const shopping = life.values.shopping;
  const run = useMemo(() => ready ? runRules(books, state, pantry, shopping?.items ?? [], today) : { notices: [], add: [] }, [ready, books, state, pantry, shopping, today]);
  const suggestions = useMemo(() => ready ? smartSuggestions(books, today) : [], [ready, books, today]);
  const unread = letterViews(coach.items).filter(l => !l.data.read).length;
  const done = useRef('');
  // Write what the rules decided (shopping items, log) and any letters still to compose, once per change.
  useEffect(() => {
    if (!ready || !life.ready) return;
    const key = today + '|' + run.notices.map(n => n.key).join(';');
    if (done.current === key) return;
    done.current = key;
    if (run.add.length && shopping && !life.conflicts.shopping) life.set('shopping', { ...shopping, updatedAt: Date.now(), items: [...run.add.map(title => ({ id: uid(), title, quantity: 1, unit: 'món', price: '', need: 'soon' as const, bought: false, source: 'Ăn uống · tự động' })), ...shopping.items] });
    const logged = withLog(state, run.notices, today);
    const letters = missingLetters(books, today);
    const changes = [...(logged ? [autoChange(logged)] : []), ...letters];
    if (changes.length) coach.apply(changes);
  }, [ready, life, run, shopping, state, today, books, coach]);
  if (!ready) return null;
  // Pantry additions show from the log (they are written right away); the other rules show as they stand today.
  const todays = [...run.notices.filter(n => n.rule !== 'pantryShopping'), ...state.log.filter(e => e.rule === 'pantryShopping' && e.date === today).map(e => ({ rule: e.rule, key: e.key, message: e.message, target: { app: 'shopping' } as { app: string; view?: string } }))];
  // A budget rule notice already says what the budget suggestion would; keep one of them.
  const covered = new Set(todays.filter(n => n.rule === 'budgetCut').map(n => 'budget-' + n.key.split('|')[2]));
  const items = [...todays.map(n => ({ key: n.key, tone: 'warn' as const, title: AUTO_LABELS[n.rule].title, text: n.message, target: n.target, auto: true })), ...suggestions.filter(s => !covered.has(s.key)).map(s => ({ ...s, auto: false }))].filter(i => !dismissed.includes(i.key));
  const toggle = (rule: typeof AUTO_RULES[number], on: boolean) => coach.apply([autoChange({ ...state, rules: { ...state.rules, [rule]: on } })]);
  const settingsSheet = settings && <LifeDialog title="Cò gợi ý và quy tắc tự động" onClose={() => setSettings(false)} className="habits-sheet" scrollBody footer={<div className="life-actions"><button type="button" className="life-primary" onClick={() => setSettings(false)}>Xong</button></div>}>
    <p className="life-caption">Gợi ý tính ngay trên máy từ dữ liệu bạn đã ghi. Quy tắc chỉ làm đúng việc ghi bên dưới, có nhật ký để xem lại.</p>
    {AUTO_RULES.map(r => <label key={r} className="commit-check coach-rule"><input type="checkbox" checked={state.rules[r]} onChange={e => toggle(r, e.target.checked)} /><span><strong>{AUTO_LABELS[r].title}</strong><small>{AUTO_LABELS[r].text}</small></span></label>)}
    <label className="commit-check coach-rule"><input type="checkbox" checked={!state.hidden} onChange={e => coach.apply([autoChange({ ...state, hidden: !e.target.checked })])} /><span><strong>Hiện thẻ Cò gợi ý trên Hôm nay</strong><small>Tắt thẻ thì các quy tắc đang bật vẫn chạy.</small></span></label>
    {state.log.length > 0 && <><h4 className="ledger-subhead">Nhật ký quy tắc</h4><ul className="records-plain coach-log">{state.log.slice(0, 12).map(e => <li key={e.key}><span><strong>{AUTO_LABELS[e.rule].title} · {Number(e.date.slice(8))}/{Number(e.date.slice(5, 7))}</strong><small>{e.message}</small></span></li>)}</ul></>}
    <ArticleLink id="doc-du-lieu" />
  </LifeDialog>;
  if (state.hidden) return settingsSheet || null;
  if (!items.length && !unread) return null;
  const shown = more ? items : items.slice(0, 3);
  return <section className="today-daily-card coach-card" aria-labelledby="coach-card-title">
    <header><span id="coach-card-title"><Sparkles size={17} aria-hidden="true" />Cò gợi ý</span><button type="button" className="coach-settings" aria-label="Cài đặt gợi ý và quy tắc" onClick={() => setSettings(true)}><Settings2 size={17} /></button></header>
    {unread > 0 && <button type="button" className="coach-letter" onClick={() => onOpen('progress', 'letters')}><Mail size={18} aria-hidden="true" /><span><strong>Cò gửi bạn {unread} lá thư mới</strong><small>Tổng kết tuần và tháng vừa qua</small></span><ChevronRight size={16} aria-hidden="true" /></button>}
    <ul className="coach-list">{shown.map(i => <li key={i.key} data-tone={i.tone}>
      <span className="coach-icon" aria-hidden="true">{i.auto ? <Zap size={15} /> : <Sparkles size={15} />}</span>
      <div><strong>{i.title}</strong><p>{i.text}</p>
        <div className="coach-actions">{i.target && <button type="button" className="life-text-button" onClick={() => onOpen(i.target!.app, i.target!.view)}>Mở<ChevronRight size={14} aria-hidden="true" /></button>}{SUGGESTION_ARTICLES[i.key] && <ArticleLink id={SUGGESTION_ARTICLES[i.key]!} compact />}</div></div>
      <button type="button" className="coach-dismiss" aria-label={`Ẩn hôm nay: ${i.title}`} onClick={() => { const next = [...dismissed, i.key]; setDismissed(next); writeDismissed(today, next); }}><X size={15} /></button>
    </li>)}</ul>
    {items.length > 3 && <button type="button" className="life-text-button coach-more" onClick={() => setMore(!more)}>{more ? 'Thu gọn' : `Xem thêm ${items.length - 3} gợi ý`}</button>}
    {settingsSheet}
  </section>;
}

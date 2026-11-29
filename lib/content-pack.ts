// Gói nội dung chia sẻ (ported from the package's content packs): bộ thẻ ghi nhớ, thử thách và món tủ
// in one JSON file to send to someone. Nothing personal goes in: no review history, no check-ins,
// no ratings or cook counts. Importing creates fresh items; nothing already there is changed.
import type { Challenge, Deck, Flashcard, LifeChange, LifeItem, MyDish } from './life-spaces.ts';
import { checkLifeChange, lifeKindLimit } from './life-spaces.ts';
import { cardChange, challengeChange, deckChange } from './growth.ts';
import { dishChange } from './kitchen-book.ts';

type Row<T> = { id: string; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(i => i.kind === kind).map(i => ({ id: i.id, data: i.data as unknown as T }));
export type PackDeck = { name: string; note: string; cards: { front: string; back: string }[] };
export type PackChallenge = { title: string; why: string; days: number };
export type PackDish = { name: string; minutes: number | null; cost: number | null; servings: number | null; ingredients: string[]; steps: string[]; note: string };
export type ContentPack = { app: 'Tôi Tự Lập'; kind: 'content-pack'; version: 1; exportedAt: string; decks: PackDeck[]; challenges: PackChallenge[]; dishes: PackDish[] };
export type PackBooks = { learning?: readonly LifeItem[]; goals?: readonly LifeItem[]; kitchen?: readonly LifeItem[] };
export const PACK_MAX = 2_000_000;

export function packChoices(b: PackBooks) {
  return {
    decks: of<Deck>(b.learning, 'deck').map(d => ({ id: d.id, label: d.data.name, count: of<Flashcard>(b.learning, 'card').filter(c => c.data.deckId === d.id).length })),
    challenges: of<Challenge>(b.goals, 'challenge').map(c => ({ id: c.id, label: c.data.title, count: c.data.days })),
    dishes: of<MyDish>(b.kitchen, 'dish').map(d => ({ id: d.id, label: d.data.name, count: d.data.ingredients.length })),
  };
}
export function buildPack(b: PackBooks, pick: { decks: string[]; challenges: string[]; dishes: string[] }, exportedAt: string): ContentPack {
  const cards = of<Flashcard>(b.learning, 'card');
  return {
    app: 'Tôi Tự Lập', kind: 'content-pack', version: 1, exportedAt,
    decks: of<Deck>(b.learning, 'deck').filter(d => pick.decks.includes(d.id)).map(d => ({ name: d.data.name, note: d.data.note, cards: cards.filter(c => c.data.deckId === d.id).map(c => ({ front: c.data.front, back: c.data.back })) })),
    challenges: of<Challenge>(b.goals, 'challenge').filter(c => pick.challenges.includes(c.id)).map(c => ({ title: c.data.title, why: c.data.why, days: c.data.days })),
    dishes: of<MyDish>(b.kitchen, 'dish').filter(d => pick.dishes.includes(d.id)).map(d => ({ name: d.data.name, minutes: d.data.minutes, cost: d.data.cost, servings: d.data.servings, ingredients: d.data.ingredients, steps: d.data.steps, note: d.data.note })),
  };
}
const str = (v: unknown, max: number) => typeof v === 'string' ? v.trim().slice(0, max) : '';
const int = (v: unknown, min: number, max: number) => Number.isInteger(v) && (v as number) >= min && (v as number) <= max ? v as number : null;
const strs = (v: unknown, rows: number, max: number) => Array.isArray(v) ? v.slice(0, rows).map(x => str(x, max)).filter(Boolean) : [];
// Reads a pack file; throws a Vietnamese message the screen can show.
export function parsePack(text: string): ContentPack {
  if (text.length > PACK_MAX) throw new Error('Tệp quá lớn. Gói nội dung tối đa 2 MB.');
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { throw new Error('Tệp chưa phải JSON hợp lệ.'); }
  const r = raw as Record<string, unknown>;
  if (!r || typeof r !== 'object' || r.kind !== 'content-pack' || (r.app !== 'Tôi Tự Lập' && r.app !== 'toi-tu-lap')) throw new Error('Đây chưa phải gói nội dung của Tôi Tự Lập.');
  const decks = (Array.isArray(r.decks) ? r.decks : []).slice(0, 50).map((d: Record<string, unknown>) => ({ name: str(d?.name, 60), note: str(d?.note ?? d?.description, 200), cards: (Array.isArray(d?.cards) ? d.cards : []).slice(0, 2000).map((c: Record<string, unknown>) => ({ front: str(c?.front, 300), back: str(c?.back, 600) })).filter((c: { front: string; back: string }) => c.front && c.back) })).filter((d: PackDeck) => d.name);
  const challenges = (Array.isArray(r.challenges) ? r.challenges : []).slice(0, 50).map((c: Record<string, unknown>) => ({ title: str(c?.title, 80), why: str(c?.why ?? c?.description, 200), days: int(c?.days ?? c?.targetDays, 3, 365) ?? 0 })).filter((c: PackChallenge) => c.title && c.days);
  const dishes = (Array.isArray(r.dishes) ? r.dishes : Array.isArray(r.recipes) ? r.recipes : []).slice(0, 100).map((d: Record<string, unknown>) => ({ name: str(d?.name, 80), minutes: int(d?.minutes, 1, 1440), cost: int(d?.cost, 0, 50_000_000), servings: int(d?.servings, 1, 50), ingredients: strs(d?.ingredients, 30, 80), steps: strs(d?.steps, 15, 300), note: str(d?.note, 300) })).filter((d: PackDish) => d.name);
  if (!decks.length && !challenges.length && !dishes.length) throw new Error('Gói này không có bộ thẻ, thử thách hay món nào.');
  return { app: 'Tôi Tự Lập', kind: 'content-pack', version: 1, exportedAt: str(r.exportedAt, 30), decks, challenges, dishes };
}
// Fresh items for each space; challenges start today; a dish or challenge with the same name is skipped.
export function planPackImport(pack: ContentPack, b: PackBooks, today: string) {
  const learning: LifeChange[] = [], goals: LifeChange[] = [], kitchen: LifeChange[] = [];
  const deckNames = new Set(of<Deck>(b.learning, 'deck').map(d => d.data.name.toLowerCase()));
  const activeTitles = new Set(of<Challenge>(b.goals, 'challenge').filter(c => c.data.status === 'active').map(c => c.data.title.toLowerCase()));
  const dishNames = new Set(of<MyDish>(b.kitchen, 'dish').map(d => d.data.name.toLowerCase()));
  let skipped = 0, cards = 0;
  for (const d of pack.decks) {
    const name = deckNames.has(d.name.toLowerCase()) ? `${d.name.slice(0, 52)} (gói mới)` : d.name;
    const deck = deckChange(null, { name, note: d.note });
    learning.push(deck);
    for (const c of d.cards) { learning.push(cardChange(null, { deckId: deck.id, front: c.front, back: c.back, interval: 0, due: today, reviews: 0, lastGrade: null })); cards++; }
  }
  for (const c of pack.challenges) {
    if (activeTitles.has(c.title.toLowerCase())) { skipped++; continue; }
    goals.push(challengeChange(null, { title: c.title, why: c.why, days: c.days, startDate: today, checkins: [], status: 'active' }));
  }
  for (const d of pack.dishes) {
    if (dishNames.has(d.name.toLowerCase())) { skipped++; continue; }
    kitchen.push(dishChange(null, { ...d, rating: 0, cookCount: 0, lastCooked: null }));
  }
  // Every change must pass the same rules the server uses, and stay inside each list's limit.
  const problems: string[] = [];
  for (const [space, list] of [['learning', learning], ['goals', goals], ['kitchen', kitchen]] as const) {
    if (list.some(c => !checkLifeChange(space, c).ok)) problems.push('Có mục trong gói chưa hợp lệ.');
    const kinds = new Map<string, number>();
    for (const c of list) if (!('deleted' in c)) kinds.set(c.kind, (kinds.get(c.kind) ?? 0) + 1);
    const current = (space === 'learning' ? b.learning : space === 'goals' ? b.goals : b.kitchen) ?? [];
    for (const [kind, n] of kinds) if (current.filter(i => i.kind === kind).length + n > lifeKindLimit(space, kind)) problems.push('Gói làm vượt số mục tối đa của một sổ.');
  }
  return { learning, goals, kitchen, summary: { decks: pack.decks.length, cards, challenges: goals.length, dishes: kitchen.length, skipped }, problem: problems[0] ?? null };
}

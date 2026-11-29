// Học & mục tiêu: books, courses, flashcards with spaced review, goals, challenges and the bucket list.
import type { Book, BookQuote, BucketItem, Challenge, Course, Deck, Flashcard, Goal, GoalProgress, Lesson, LifeChange, LifeItem, Practice, ReadSession, YearMotto } from './life-spaces.ts';
import { daysBetween } from './commitments.ts';
import { addDays } from './health-records.ts';

export type { Book, BookQuote, BucketItem, Challenge, Course, Deck, Flashcard, Goal, Lesson, Practice, ReadSession } from './life-spaces.ts';
const rid = (prefix: string) => prefix + Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
const of = <T>(items: readonly LifeItem[], kind: string) => items.filter(item => item.kind === kind).map(item => ({ id: item.id, day: item.day, data: item.data as unknown as T }));
const make = (prefix: string, kind: string) => <T>(id: string | null, data: T, day: string | null = null): LifeChange => ({ id: id ?? rid(prefix), kind, day, data: data as unknown as Record<string, unknown> });
export const bookChange = make('b', 'book'), readChange = make('r', 'read'), quoteChange = make('q', 'quote'), courseChange = make('c', 'course'), lessonChange = make('l', 'lesson'), practiceChange = make('p', 'practice'), deckChange = make('d', 'deck'), cardChange = make('k', 'card');
export const goalChange = make('g', 'goal'), challengeChange = make('h', 'challenge'), bucketChange = make('w', 'bucket');
export const BOOK_STATUS_LABELS = { want: 'Muốn đọc', reading: 'Đang đọc', paused: 'Tạm dừng', done: 'Đã đọc xong' } as const;

// Books: progress, the reading streak of the last week, and a log that moves the bookmark.
export function bookViews(items: readonly LifeItem[]) {
  const sessions = of<ReadSession>(items, 'read');
  return of<Book>(items, 'book').map(({ id, data }) => {
    const mine = sessions.filter(s => s.data.bookId === id);
    return { id, book: data, progress: data.totalPages ? Math.min(100, Math.round(data.currentPage / data.totalPages * 100)) : null, minutes: mine.reduce((s, r) => s + r.data.minutes, 0), lastRead: mine.map(s => s.day!).sort().at(-1) ?? null, quotes: of<BookQuote>(items, 'quote').filter(q => q.data.bookId === id).length };
  }).sort((a, b) => ['reading', 'paused', 'want', 'done'].indexOf(a.book.status) - ['reading', 'paused', 'want', 'done'].indexOf(b.book.status) || (b.lastRead ?? '').localeCompare(a.lastRead ?? '') || a.book.title.localeCompare(b.book.title, 'vi'));
}
export function logReading(book: { id: string; book: Book }, day: string, minutes: number, toPage: number | null): LifeChange[] {
  const b = book.book, page = toPage === null ? b.currentPage : Math.min(b.totalPages ?? toPage, Math.max(b.currentPage, toPage));
  const finished = b.totalPages !== null && page >= b.totalPages;
  return [readChange(null, { bookId: book.id, minutes, pages: page - b.currentPage }, day), bookChange(book.id, { ...b, currentPage: page, status: finished ? 'done' : 'reading', finishedOn: finished ? b.finishedOn ?? day : b.finishedOn })];
}
export function readingWeek(items: readonly LifeItem[], today: string) {
  const sessions = of<ReadSession>(items, 'read');
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map(day => ({ day, minutes: sessions.filter(s => s.day === day).reduce((n, s) => n + s.data.minutes, 0) }));
  let streak = 0; for (let d = today; sessions.some(s => s.day === d); d = addDays(d, -1)) streak++;
  return { days, total: days.reduce((n, d) => n + d.minutes, 0), streak, finishedThisYear: of<Book>(items, 'book').filter(b => b.data.finishedOn?.startsWith(today.slice(0, 4))).length };
}
export const quotesOf = (items: readonly LifeItem[], bookId: string) => of<BookQuote>(items, 'quote').filter(q => q.data.bookId === bookId);
export const deleteBook = (items: readonly LifeItem[], bookId: string): LifeChange[] => items.filter(i => i.id === bookId || (i.data as { bookId?: string }).bookId === bookId).map(i => ({ id: i.id, deleted: true as const }));

// Courses: lessons done, practice minutes this week and days to the exam.
export function courseViews(items: readonly LifeItem[], today: string) {
  const lessons = of<Lesson>(items, 'lesson'), practice = of<Practice>(items, 'practice'), weekStart = addDays(today, -6);
  return of<Course>(items, 'course').map(({ id, data }) => {
    const mine = lessons.filter(l => l.data.courseId === id).sort((a, b) => a.data.order - b.data.order), done = mine.filter(l => l.data.doneOn).length;
    const minutes = practice.filter(p => p.data.courseId === id && p.day! >= weekStart).reduce((n, p) => n + p.data.minutes, 0);
    return { id, course: data, lessons: mine, done, total: mine.length, weekMinutes: minutes, examIn: data.examDate ? daysBetween(today, data.examDate) : null, next: mine.find(l => !l.data.doneOn) ?? null };
  }).sort((a, b) => Number(a.course.status === 'done') - Number(b.course.status === 'done') || (a.examIn ?? 9999) - (b.examIn ?? 9999));
}
export const deleteCourse = (items: readonly LifeItem[], courseId: string): LifeChange[] => items.filter(i => i.id === courseId || (i.data as { courseId?: string }).courseId === courseId).map(i => ({ id: i.id, deleted: true as const }));

// Flashcards: a small spaced-review schedule. "Quên" comes back today, the others spread out.
export function nextInterval(card: Pick<Flashcard, 'interval'>, grade: Flashcard['lastGrade']) {
  const i = card.interval;
  if (grade === 'again') return 0;
  if (grade === 'hard') return Math.max(1, Math.round(i * 1.2));
  const good = i === 0 ? 1 : i === 1 ? 3 : Math.round(i * 2.5);
  return Math.min(365, grade === 'easy' ? Math.round(good * 1.5) + 1 : good);
}
export function reviewCard(id: string, card: Flashcard, grade: NonNullable<Flashcard['lastGrade']>, today: string): LifeChange {
  const interval = nextInterval(card, grade);
  return cardChange(id, { ...card, interval, due: addDays(today, interval), reviews: card.reviews + 1, lastGrade: grade });
}
export function deckViews(items: readonly LifeItem[], today: string) {
  const cards = of<Flashcard>(items, 'card');
  return of<Deck>(items, 'deck').map(({ id, data }) => { const mine = cards.filter(c => c.data.deckId === id); return { id, deck: data, total: mine.length, due: mine.filter(c => c.data.due <= today).length, learned: mine.filter(c => c.data.interval >= 21).length }; }).sort((a, b) => b.due - a.due || a.deck.name.localeCompare(b.deck.name, 'vi'));
}
export const dueCards = (items: readonly LifeItem[], deckId: string | null, today: string) => of<Flashcard>(items, 'card').filter(c => (!deckId || c.data.deckId === deckId) && c.data.due <= today).sort((a, b) => a.data.due.localeCompare(b.data.due) || a.data.reviews - b.data.reviews);
export const cardsOf = (items: readonly LifeItem[], deckId: string) => of<Flashcard>(items, 'card').filter(c => c.data.deckId === deckId);
export const newCard = (deckId: string, front: string, back: string, today: string): LifeChange => cardChange(null, { deckId, front, back, interval: 0, due: today, reviews: 0, lastGrade: null });
export const deleteDeck = (items: readonly LifeItem[], deckId: string): LifeChange[] => items.filter(i => i.id === deckId || (i.kind === 'card' && (i.data as { deckId?: string }).deckId === deckId)).map(i => ({ id: i.id, deleted: true as const }));
// Cards typed one per line as "mặt trước | mặt sau" (or a tab between them).
export function parseCards(text: string) {
  return text.split(/\r?\n/).map(line => line.split(/\t| \| |\|/)).filter(parts => parts.length >= 2 && parts[0]!.trim() && parts.slice(1).join(' | ').trim()).map(parts => ({ front: parts[0]!.trim().slice(0, 300), back: parts.slice(1).join(' | ').trim().slice(0, 600) })).slice(0, 200);
}

// Goals: progress against a target, the history of updates and whether the pace keeps the deadline.
export const goalProgressId = (goalId: string, day: string) => `gp-${goalId}-${day.replace(/-/g, '')}`;
export function goalViews(items: readonly LifeItem[], today: string) {
  const logs = of<GoalProgress>(items, 'gprog');
  return of<Goal>(items, 'goal').filter(g => !g.data.archived).map(({ id, data }) => {
    const history = logs.filter(l => l.data.goalId === id).map(l => ({ day: l.day!, value: l.data.value })).sort((a, b) => a.day.localeCompare(b.day));
    const progress = data.target ? Math.min(100, Math.round(data.current / data.target * 100)) : null;
    const daysLeft = data.deadline ? daysBetween(today, data.deadline) : null;
    const perDay = data.target && daysLeft && daysLeft > 0 && data.current < data.target ? (data.target - data.current) / daysLeft : null;
    return { id, goal: data, history, progress, daysLeft, perDay };
  }).sort((a, b) => Number(a.goal.done) - Number(b.goal.done) || (a.daysLeft ?? 99999) - (b.daysLeft ?? 99999));
}
export const updateGoal = (id: string, goal: Goal, value: number, today: string): LifeChange[] => [
  goalChange(id, { ...goal, current: value, done: goal.target !== null && value >= goal.target ? true : goal.done }),
  { id: goalProgressId(id, today), kind: 'gprog', day: today, data: { goalId: id, value } },
];
export const deleteGoal = (items: readonly LifeItem[], goalId: string): LifeChange[] => items.filter(i => i.id === goalId || (i.kind === 'gprog' && (i.data as { goalId?: string }).goalId === goalId)).map(i => ({ id: i.id, deleted: true as const }));
export const motto = (items: readonly LifeItem[], year: string) => (items.find(i => i.id === `motto-${year}`)?.data as unknown as YearMotto | undefined)?.text ?? '';
export const mottoChange = (year: string, text: string): LifeChange => text.trim() ? { id: `motto-${year}`, kind: 'motto', day: null, data: { text: text.trim() } } : { id: `motto-${year}`, deleted: true };

// Challenges: day N of M, today's check, and the current run of consecutive days.
export function challengeViews(items: readonly LifeItem[], today: string) {
  return of<Challenge>(items, 'challenge').map(({ id, data }) => {
    const dayNo = Math.min(data.days, daysBetween(data.startDate, today) + 1), endOn = addDays(data.startDate, data.days - 1);
    const inWindow = data.checkins.filter(d => d <= endOn);
    let run = 0; for (let d = data.checkins.includes(today) ? today : addDays(today, -1); data.checkins.includes(d); d = addDays(d, -1)) run++;
    return { id, challenge: data, dayNo, endOn, done: inWindow.length, checkedToday: data.checkins.includes(today), run, over: today > endOn, started: today >= data.startDate };
  }).sort((a, b) => Number(a.challenge.status !== 'active') - Number(b.challenge.status !== 'active') || a.endOn.localeCompare(b.endOn));
}
export function toggleCheckin(id: string, challenge: Challenge, day: string): LifeChange {
  const checkins = challenge.checkins.includes(day) ? challenge.checkins.filter(d => d !== day) : [...challenge.checkins, day].sort();
  const endOn = addDays(challenge.startDate, challenge.days - 1), complete = checkins.filter(d => d <= endOn).length >= challenge.days;
  return challengeChange(id, { ...challenge, checkins, status: complete ? 'done' : challenge.status === 'done' ? 'active' : challenge.status });
}
export const CHALLENGE_IDEAS: [string, number][] = [['Đi bộ 20 phút', 30], ['Đọc 10 trang sách', 30], ['Không đồ uống có đường', 21], ['Ngủ trước 23h', 21], ['Tự nấu bữa tối', 30], ['Không mua sắm online', 30]];

export function bucketViews(items: readonly LifeItem[]) {
  const rows = of<BucketItem>(items, 'bucket');
  return { open: rows.filter(r => !r.data.doneOn).sort((a, b) => a.data.title.localeCompare(b.data.title, 'vi')), done: rows.filter(r => r.data.doneOn).sort((a, b) => b.data.doneOn!.localeCompare(a.data.doneOn!)), cost: rows.filter(r => !r.data.doneOn).reduce((s, r) => s + (r.data.cost ?? 0), 0) };
}

// Hôm nay: cards to review, challenges to tick and goals near their date.
export function growthToday(items: readonly LifeItem[], goals: readonly LifeItem[], today: string) {
  return {
    cardsDue: dueCards(items, null, today).length,
    reading: bookViews(items).filter(b => b.book.status === 'reading').slice(0, 1),
    challenges: challengeViews(goals, today).filter(c => c.challenge.status === 'active' && c.started && !c.over),
    goalsSoon: goalViews(goals, today).filter(g => !g.goal.done && g.daysLeft !== null && g.daysLeft >= 0 && g.daysLeft <= 7),
  };
}

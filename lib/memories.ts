// Ký ức bổ sung (ported from the package's memories, memory_birth_year and memory_interview):
// thẻ chủ đề, chặng đời theo năm sinh, người & nơi chốn, ký ức ghé thăm, câu hỏi khơi ký ức và
// buổi phỏng vấn cùng Cò (từng câu một, dừng giữa chừng vẫn tiếp tục được, kết thúc thành nháp).
import type { InterviewAnswer, LifeChange, LifeItem, Memory, MemoryDraft, MemoryInterview, MemoryProfile, MemoryTag } from './life-spaces.ts';
import { MEMORY_TAGS } from './life-spaces.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[], kind: string): Row<T>[] => items.filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const shortId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => (b % 36).toString(36)).join('');
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/\s+/g, ' ').trim();
const sortKey = (m: Memory) => m.year === null ? '9999' : `${m.year}-${String(m.month ?? 0).padStart(2, '0')}-${String(m.dayOfMonth ?? 0).padStart(2, '0')}`;

export const MEMORY_TAG_LABELS: Record<MemoryTag, string> = { childhood: 'Thời thơ ấu', family: 'Gia đình', school: 'Học đường', friends: 'Bạn bè', love: 'Tình cảm', homeland: 'Quê hương', milestone: 'Cột mốc', other: 'Khác' };
export const tagOf = (m: Memory): MemoryTag => m.tag ?? 'other';

// ---------------------------------------------------------------- Chặng đời
export const MEMORY_STAGES = [
  { key: 'prebirth', label: 'Trước khi bạn ra đời', hint: 'Chuyện gia đình từ trước ngày bạn chào đời, nghe người thân kể lại' },
  { key: 'childhood', label: 'Thơ ấu', hint: '0–11 tuổi' },
  { key: 'teen', label: 'Thiếu niên', hint: '12–17 tuổi' },
  { key: 'youth', label: 'Thanh xuân', hint: '18–29 tuổi' },
  { key: 'adult', label: 'Trưởng thành', hint: 'Từ 30 tuổi' },
  { key: 'unknown', label: 'Chưa rõ năm', hint: 'Chưa nhớ được năm thì cứ để ở đây, nhớ ra lúc nào sửa lúc đó' },
] as const;
export type StageKey = typeof MEMORY_STAGES[number]['key'];
export function stageOf(year: number | null, birthYear: number | null): { stage: StageKey; age: number | null } {
  if (year === null || birthYear === null) return { stage: 'unknown', age: null };
  const age = year - birthYear;
  if (age < 0) return { stage: 'prebirth', age: null };
  return { stage: age <= 11 ? 'childhood' : age <= 17 ? 'teen' : age <= 29 ? 'youth' : 'adult', age };
}
export const memoryProfile = (items: readonly LifeItem[]): MemoryProfile => (items.find(i => i.id === 'mb-settings')?.data as unknown as MemoryProfile | undefined) ?? { birthYear: null };
export const memoryProfileChange = (p: MemoryProfile): LifeChange => p.birthYear === null ? { id: 'mb-settings', deleted: true } : { id: 'mb-settings', kind: 'mprofile', day: null, data: p as unknown as Record<string, unknown> };

// Dòng thời gian, cũ nhất trước. Có năm sinh thì chia theo chặng đời, chưa có thì theo thập kỷ.
export function memoryTimeline(items: readonly LifeItem[], birthYear: number | null, tag: MemoryTag | null = null) {
  const rows = of<Memory>(items, 'memory').filter(r => !tag || tagOf(r.data) === tag).sort((a, b) => sortKey(a.data).localeCompare(sortKey(b.data)) || a.data.title.localeCompare(b.data.title, 'vi'));
  if (birthYear !== null) {
    return MEMORY_STAGES.map(s => ({ key: s.key as string, label: s.label, hint: s.hint, list: rows.filter(r => stageOf(r.data.year, birthYear).stage === s.key).map(r => ({ ...r, age: stageOf(r.data.year, birthYear).age })) })).filter(g => g.list.length);
  }
  const groups = new Map<string, Row<Memory>[]>();
  for (const r of rows) { const key = r.data.year === null ? 'unknown' : `${Math.floor(r.data.year / 10) * 10}`; groups.set(key, [...(groups.get(key) ?? []), r]); }
  return [...groups.entries()].map(([key, list]) => ({ key, label: key === 'unknown' ? 'Chưa rõ năm' : `Thập niên ${key}`, hint: key === 'unknown' ? 'Nhớ ra năm thì sửa lại, ký ức sẽ về đúng chỗ' : `${key}–${Number(key) + 9}`, list: list.map(r => ({ ...r, age: null as number | null })) }));
}

// ---------------------------------------------------------------- Người & nơi chốn
export const splitPeople = (s: string) => s.split(/[,;]|\s+và\s+/i).map(x => x.trim()).filter(Boolean);
type Who = { name: string; count: number; ids: string[]; first: Row<Memory>; last: Row<Memory> };
function indexBy(rows: Row<Memory>[], keys: (m: Memory) => string[]): Who[] {
  const map = new Map<string, Who>();
  const sorted = [...rows].sort((a, b) => sortKey(a.data).localeCompare(sortKey(b.data)));
  for (const r of sorted) for (const name of new Set(keys(r.data))) {
    const k = fold(name); if (!k) continue;
    const cur = map.get(k);
    if (cur) { cur.count++; cur.ids.push(r.id); if (r.data.year !== null || cur.last.data.year === null) cur.last = r; }
    else map.set(k, { name: name.charAt(0).toLocaleUpperCase('vi') + name.slice(1), count: 1, ids: [r.id], first: r, last: r });
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
}
export const peopleIndex = (items: readonly LifeItem[]) => indexBy(of<Memory>(items, 'memory'), m => splitPeople(m.people));
export const placeIndex = (items: readonly LifeItem[]) => indexBy(of<Memory>(items, 'memory'), m => m.place.trim() ? [m.place.trim()] : []);
export const usedPlaces = (items: readonly LifeItem[]) => placeIndex(items).map(p => p.name).slice(0, 30);
export const usedPeople = (items: readonly LifeItem[]) => peopleIndex(items).map(p => p.name).slice(0, 30);

// ---------------------------------------------------------------- Ký ức ghé thăm
// Mỗi ngày một ký ức cũ (từ một năm trước trở về trước, hoặc chưa rõ năm), cố định trong ngày, khác ký ức “ngày này năm xưa”.
export function visitMemory(items: readonly LifeItem[], today: string) {
  const year = Number(today.slice(0, 4)), m = Number(today.slice(5, 7)), d = Number(today.slice(8, 10));
  const pool = of<Memory>(items, 'memory').filter(r => (r.data.year === null || r.data.year < year) && !(r.data.month === m && r.data.dayOfMonth === d)).sort((a, b) => a.id.localeCompare(b.id));
  if (pool.length < 2) return null;
  let h = 0; for (const ch of today) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

// ---------------------------------------------------------------- Câu hỏi khơi ký ức và phỏng vấn cùng Cò
export const MEMORY_PROMPTS: { q: string; title: string; tag: MemoryTag }[] = [
  { q: 'Món ăn nào của ngày xưa mà giờ nghĩ lại bạn vẫn còn thèm?', title: 'Món ăn nhớ nhất thời nhỏ', tag: 'childhood' },
  { q: 'Người bạn thân đầu tiên của bạn là ai? Hai đứa ngày đó thường chơi gì với nhau?', title: 'Người bạn thân đầu tiên', tag: 'friends' },
  { q: 'Trò chơi tuổi thơ nào bạn có thể chơi hoài không chán?', title: 'Trò chơi tuổi thơ', tag: 'childhood' },
  { q: 'Kỷ niệm nào với ông bà còn in rõ nhất trong đầu bạn?', title: 'Kỷ niệm với ông bà', tag: 'family' },
  { q: 'Căn nhà đầu tiên bạn ở trông như thế nào? Bạn nhớ nhất góc nào trong nhà?', title: 'Căn nhà đầu tiên', tag: 'childhood' },
  { q: 'Ngày đầu tiên đi học, bạn còn nhớ được những gì?', title: 'Ngày đầu tiên đi học', tag: 'school' },
  { q: 'Món đồ chơi bạn quý nhất hồi nhỏ là gì? Nó đến với bạn như thế nào?', title: 'Món đồ chơi quý nhất', tag: 'childhood' },
  { q: 'Lần đầu tiên bạn được đi xa khỏi nhà là đi đâu, với ai?', title: 'Chuyến đi xa đầu tiên', tag: 'milestone' },
  { q: 'Bài hát hay bộ phim nào gắn liền với một thời của bạn?', title: 'Bài hát của một thời', tag: 'other' },
  { q: 'Lần đầu tiên bạn tự kiếm được tiền là làm gì? Bạn đã tiêu số tiền đó vào việc gì?', title: 'Lần đầu tự kiếm tiền', tag: 'milestone' },
  { q: 'Có người thầy, người cô nào để lại dấu ấn lớn trong bạn không?', title: 'Người thầy đáng nhớ', tag: 'school' },
  { q: 'Kỷ niệm đáng nhớ nhất của bạn với anh chị em là chuyện gì?', title: 'Kỷ niệm với anh chị em', tag: 'family' },
  { q: 'Lần đầu tiên bạn tự nấu một bữa ăn: món gì, và kết quả ra sao?', title: 'Lần đầu tự nấu ăn', tag: 'milestone' },
  { q: 'Có một mùa hè nào bạn không bao giờ quên được không?', title: 'Mùa hè không quên', tag: 'other' },
  { q: 'Ngày bạn dọn ra ở riêng, cảm giác lúc khoá cửa căn phòng đầu tiên của riêng mình thế nào?', title: 'Ngày đầu tự lập', tag: 'milestone' },
  { q: 'Bức ảnh cũ nào bạn thích nhất? Nó được chụp ở đâu, có những ai trong ảnh?', title: 'Bức ảnh cũ yêu thích', tag: 'other' },
];
export const promptOfDay = (today: string, skip = 0) => { let h = 7; for (const ch of today) h = (h * 33 + ch.charCodeAt(0)) >>> 0; return MEMORY_PROMPTS[(h + skip) % MEMORY_PROMPTS.length]; };

export const INTERVIEW_TOPICS = [
  { key: 'childhood', label: 'Thời thơ ấu', hint: 'Căn nhà đầu tiên, trò chơi, món ăn và những buổi chiều hồi nhỏ', tag: 'childhood', questions: [
    { q: 'Căn nhà đầu tiên bạn ở hồi nhỏ trông như thế nào? Bạn nhớ nhất góc nào trong nhà?', title: 'Căn nhà đầu tiên' },
    { q: 'Trò chơi tuổi thơ nào bạn có thể chơi hoài không chán? Thường chơi với ai, ở đâu?', title: 'Trò chơi tuổi thơ' },
    { q: 'Món ăn nào của ngày xưa mà giờ nghĩ lại bạn vẫn còn thèm?', title: 'Món ăn nhớ nhất thời nhỏ' },
    { q: 'Một buổi chiều điển hình hồi nhỏ của bạn diễn ra như thế nào: chơi ở đâu, với ai, ăn gì?', title: 'Một buổi chiều thời thơ ấu' },
    { q: 'Món đồ chơi bạn quý nhất hồi nhỏ là gì? Nó đến với bạn như thế nào?', title: 'Món đồ chơi quý nhất' },
    { q: 'Hồi nhỏ bạn sợ điều gì nhất? Và ai là người làm bạn yên tâm lại?', title: 'Nỗi sợ hồi nhỏ' },
  ] },
  { key: 'family', label: 'Gia đình', hint: 'Ông bà, ba mẹ, anh chị em và những bữa cơm nhà', tag: 'family', questions: [
    { q: 'Kỷ niệm nào với ông bà còn in rõ nhất trong đầu bạn?', title: 'Kỷ niệm với ông bà' },
    { q: 'Bữa cơm gia đình nào bạn nhớ nhất? Hôm đó có gì đặc biệt?', title: 'Bữa cơm gia đình đáng nhớ' },
    { q: 'Ba hoặc mẹ của bạn có câu nói nào mà tới giờ bạn vẫn nhớ?', title: 'Câu nói của ba mẹ' },
    { q: 'Kỷ niệm đáng nhớ nhất của bạn với anh chị em là chuyện gì?', title: 'Kỷ niệm với anh chị em' },
    { q: 'Gia đình bạn có truyền thống hay thói quen riêng nào vào dịp Tết hay ngày giỗ?', title: 'Truyền thống gia đình' },
    { q: 'Có điều gì về gia đình mà chỉ khi lớn lên bạn mới hiểu ra?', title: 'Điều lớn lên mới hiểu về gia đình' },
  ] },
  { key: 'school', label: 'Học đường', hint: 'Ngày đầu đi học, thầy cô, bạn cùng lớp và những lần nghịch ngợm', tag: 'school', questions: [
    { q: 'Ngày đầu tiên đi học, bạn còn nhớ được những gì?', title: 'Ngày đầu tiên đi học' },
    { q: 'Có người thầy, người cô nào để lại dấu ấn lớn trong bạn không?', title: 'Người thầy đáng nhớ' },
    { q: 'Kỷ niệm vui nhất của bạn với bạn bè thời đi học là chuyện gì?', title: 'Kỷ niệm vui thời đi học' },
    { q: 'Môn học nào bạn thích nhất? Có kỷ niệm nào gắn với môn đó không?', title: 'Môn học yêu thích' },
    { q: 'Bạn còn nhớ lần bị phạt hay lần nghịch ngợm nào ở trường không?', title: 'Lần nghịch ngợm ở trường' },
    { q: 'Ngày chia tay trường cũ, bạn nhớ nhất điều gì?', title: 'Ngày chia tay trường' },
  ] },
  { key: 'friends', label: 'Bạn bè', hint: 'Người bạn thân đầu tiên, hội bạn cũ và những chuyến đi cùng nhau', tag: 'friends', questions: [
    { q: 'Người bạn thân đầu tiên của bạn là ai? Hai đứa ngày đó thường chơi gì với nhau?', title: 'Người bạn thân đầu tiên' },
    { q: 'Kỷ niệm nào với bạn bè khiến bạn cười mỗi lần nhớ lại?', title: 'Kỷ niệm cười với bạn bè' },
    { q: 'Có người bạn nào đã lâu không gặp mà bạn vẫn hay nghĩ tới?', title: 'Người bạn lâu không gặp' },
    { q: 'Lần đầu tiên bạn đi chơi xa cùng bạn bè là đi đâu, với ai?', title: 'Chuyến đi với bạn bè' },
    { q: 'Bạn bè đã từng giúp bạn qua một lúc khó khăn như thế nào?', title: 'Bạn bè lúc khó khăn' },
    { q: 'Nếu gặp lại hội bạn cũ ngay bây giờ, bạn muốn làm gì cùng nhau đầu tiên?', title: 'Nếu gặp lại hội bạn cũ' },
  ] },
  { key: 'homeland', label: 'Quê hương', hint: 'Góc quê, mùa quê, phiên chợ và những lần xa quê', tag: 'homeland', questions: [
    { q: 'Con đường, dòng sông hay góc quê nào hiện lên đầu tiên khi bạn nghĩ về quê hương?', title: 'Góc quê trong trí nhớ' },
    { q: 'Mùa nào ở quê là đẹp nhất trong ký ức của bạn? Mùa đó có gì đặc biệt?', title: 'Mùa đẹp nhất ở quê' },
    { q: 'Âm thanh hay mùi hương nào làm bạn nhớ quê ngay lập tức?', title: 'Mùi hương nhớ quê' },
    { q: 'Chợ quê, phiên chợ hay quán nhỏ nào gắn với tuổi thơ của bạn?', title: 'Phiên chợ quê' },
    { q: 'Lần xa quê lâu nhất của bạn là khi nào? Lúc đó bạn nhớ quê ra sao?', title: 'Lần xa quê' },
    { q: 'Nếu quay lại quê một ngày, nơi đầu tiên bạn muốn ghé là đâu?', title: 'Nơi muốn ghé khi về quê' },
  ] },
] as const satisfies readonly { key: string; label: string; hint: string; tag: MemoryTag; questions: readonly { q: string; title: string }[] }[];
export type TopicKey = typeof INTERVIEW_TOPICS[number]['key'];

const EMPTY: MemoryInterview = { topic: null, answers: [], drafts: [], sessions: 0, created: 0, topicsDone: [] };
export const interviewState = (items: readonly LifeItem[]): MemoryInterview => (items.find(i => i.id === 'mi-state')?.data as unknown as MemoryInterview | undefined) ?? EMPTY;
const save = (s: MemoryInterview): LifeChange => ({ id: 'mi-state', kind: 'minterview', day: null, data: s as unknown as Record<string, unknown> });
export function interviewView(s: MemoryInterview) {
  const topic = s.topic ? INTERVIEW_TOPICS.find(t => t.key === s.topic)! : null;
  const next = topic && s.answers.length < topic.questions.length ? topic.questions[s.answers.length] : null;
  return { topic, next, index: s.answers.length, total: topic?.questions.length ?? 0, answered: s.answers.filter(a => !a.skipped).length };
}
export const interviewStart = (s: MemoryInterview, topic: TopicKey) => save({ ...s, topic, answers: [] });
// Trả lời (hoặc bỏ qua khi answer rỗng) câu hiện tại; câu cuối thì khép buổi và biến các câu đã trả lời thành nháp.
export function interviewAnswer(s: MemoryInterview, answer: string): { change: LifeChange; finished: boolean; drafts: number } {
  const v = interviewView(s);
  if (!v.topic || !v.next) return { change: save(s), finished: false, drafts: 0 };
  const a: InterviewAnswer = { question: v.next.q, title: v.next.title, answer: answer.trim().slice(0, 2000), skipped: !answer.trim() };
  const answers = [...s.answers, a];
  if (answers.length < v.total) return { change: save({ ...s, answers }), finished: false, drafts: 0 };
  return finish({ ...s, answers });
}
function finish(s: MemoryInterview) {
  const v = interviewView(s);
  const fresh: MemoryDraft[] = s.answers.filter(a => !a.skipped).map(a => ({ id: shortId(), title: a.title, story: a.answer.slice(0, 2000), tag: v.topic!.tag }));
  const drafts = [...s.drafts, ...fresh].slice(-12);
  return { change: save({ ...s, topic: null, answers: [], drafts, sessions: s.sessions + 1, topicsDone: [...new Set([...s.topicsDone, v.topic!.key])] }), finished: true, drafts: fresh.length };
}
// Dừng sớm: giữ các câu đã trả lời thành nháp. Huỷ: bỏ hết câu trả lời của buổi này.
export const interviewStop = (s: MemoryInterview) => s.topic && s.answers.some(a => !a.skipped) ? finish(s) : { change: save({ ...s, topic: null, answers: [] }), finished: false, drafts: 0 };
export const interviewCancel = (s: MemoryInterview): LifeChange => save({ ...s, topic: null, answers: [] });
export const draftDone = (s: MemoryInterview, draftId: string, saved: boolean): LifeChange => save({ ...s, drafts: s.drafts.filter(d => d.id !== draftId), created: s.created + (saved ? 1 : 0) });

export const memoryTagCounts = (items: readonly LifeItem[]) => MEMORY_TAGS.map(t => ({ tag: t, count: of<Memory>(items, 'memory').filter(r => tagOf(r.data) === t).length })).filter(x => x.count);

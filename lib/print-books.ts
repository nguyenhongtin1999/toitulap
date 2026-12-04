// Bản in: dòng thời gian ký ức và nhật ký một năm, thành một trang HTML tự đứng để mở rồi chọn In
// (hoặc Lưu thành PDF). Mọi chữ đều được thoát ký tự; không kèm ảnh vì ảnh chỉ nằm trong tài khoản.
import type { Decision, Dream, EveningEntry, LifeItem, Memory, MoodEntry, WeekReview } from './life-spaces.ts';
import { MEMORY_STAGES, MEMORY_TAG_LABELS, stageOf, tagOf } from './memories.ts';
import { memoryWhen, topicLabel } from './reflect.ts';
import { FEELING_LABELS } from './wellbeing-more.ts';

type Row<T> = { id: string; day: string | null; data: T };
const of = <T>(items: readonly LifeItem[] | undefined, kind: string): Row<T>[] => (items ?? []).filter(i => i.kind === kind).map(i => ({ id: i.id, day: i.day, data: i.data as unknown as T }));
const ESC: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s: string) => s.replace(/[&<>"']/g, c => ESC[c]!);
const para = (s: string) => s.trim() ? s.trim().split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') : '';
const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
const dayLabel = (day: string) => `${WEEKDAYS[new Date(day + 'T00:00:00Z').getUTCDay()]}, ${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const viDate = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}/${day.slice(0, 4)}`;

const CSS = `*{box-sizing:border-box}body{margin:0;background:#f6f4ef;color:#22211f;font:16px/1.65 Georgia,'Times New Roman',serif}
main{max-width:720px;margin:auto;padding:40px 24px 60px}header{border-bottom:2px solid #22211f;margin-bottom:28px;padding-bottom:16px}
header small{font:600 12px/1.4 system-ui,sans-serif;letter-spacing:.14em;color:#6b665d}h1{font-size:34px;line-height:1.15;margin:6px 0 8px}
header p{margin:0;color:#5c574f;font:14px/1.5 system-ui,sans-serif}h2{font-size:24px;margin:34px 0 4px;break-after:avoid}
h2 small{font:500 14px system-ui,sans-serif;color:#6b665d;margin-left:8px}h3{font-size:18px;margin:0 0 2px}
article{break-inside:avoid;margin:16px 0 0;padding:0 0 14px;border-bottom:1px solid #ddd8cc}article p{margin:6px 0}
.meta{font:13px/1.5 system-ui,sans-serif;color:#6b665d;margin:0}.label{font:600 12px system-ui,sans-serif;letter-spacing:.06em;color:#6b665d;text-transform:uppercase}
ol{margin:6px 0;padding-left:22px}.empty{color:#6b665d;font-style:italic}.summary{display:flex;flex-wrap:wrap;gap:8px 20px;font:14px system-ui,sans-serif;margin:0 0 8px}
footer{margin-top:40px;font:12px system-ui,sans-serif;color:#6b665d}
@page{margin:18mm 16mm}@media print{body{background:#fff}main{padding:0;max-width:none}a{color:inherit}}`;

function page(title: string, kicker: string, intro: string, body: string, today: string) {
  return `<!doctype html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(title)}</title><style>${CSS}</style></head>`
    + `<body><main><header><small>${esc(kicker)}</small><h1>${esc(title)}</h1><p>${esc(intro)}</p></header>${body}`
    + `<footer>Tạo bởi Tôi Tự Lập ngày ${viDate(today)}. Mở tệp trong trình duyệt rồi chọn In, hoặc In → Lưu thành PDF.</footer></main></body></html>`;
}

const sortKey = (m: Memory) => m.year === null ? '9999' : `${m.year}-${String(m.month ?? 0).padStart(2, '0')}-${String(m.dayOfMonth ?? 0).padStart(2, '0')}`;
function memoryArticle(m: Memory) {
  const meta = [memoryWhen(m), m.place, m.people ? `Cùng ${m.people}` : '', MEMORY_TAG_LABELS[tagOf(m)]].filter(Boolean).map(esc).join(' · ');
  return `<article><h3>${esc(m.title)}</h3><p class="meta">${meta}</p>${para(m.story)}</article>`;
}

// Dòng thời gian ký ức: cũ trước, mới sau, chia theo năm (kèm chặng đời nếu đã ghi năm sinh); ký ức chưa rõ năm ở cuối.
export function memoryTimelineHtml(items: readonly LifeItem[], birthYear: number | null, today: string) {
  const rows = of<Memory>(items, 'memory').sort((a, b) => sortKey(a.data).localeCompare(sortKey(b.data)) || a.data.title.localeCompare(b.data.title, 'vi'));
  const groups = new Map<string, Memory[]>();
  for (const r of rows) { const key = r.data.year === null ? '' : String(r.data.year); groups.set(key, [...(groups.get(key) ?? []), r.data]); }
  const body = rows.length ? [...groups].map(([year, list]) => {
    const st = year ? stageOf(Number(year), birthYear) : null, stage = st && st.stage !== 'unknown' ? MEMORY_STAGES.find(s => s.key === st.stage)!.label : '';
    const sub = [stage, st?.age != null ? `${st.age} tuổi` : ''].filter(Boolean).join(' · ');
    return `<section><h2>${year ? esc(year) : 'Chưa rõ năm'}${sub ? `<small>${esc(sub)}</small>` : ''}</h2>${list.map(memoryArticle).join('')}</section>`;
  }).join('') : '<p class="empty">Chưa có ký ức nào.</p>';
  const years = [...groups.keys()].filter(Boolean);
  const intro = rows.length ? `${rows.length} ký ức${years.length ? `, từ năm ${years[0]} đến năm ${years[years.length - 1]}` : ''}. Ảnh không kèm trong bản in.` : 'Chưa có ký ức nào.';
  return page('Dòng thời gian ký ức', 'TÔI TỰ LẬP · KÝ ỨC', intro, body, today);
}

// Nhật ký một năm: theo tháng, mỗi ngày có tâm trạng và nhật ký tối; kèm ký ức, tổng kết tuần và quyết định của năm đó.
export function yearJournalHtml(year: string, books: { evening?: readonly LifeItem[]; mood?: readonly LifeItem[]; reflect?: readonly LifeItem[]; health?: readonly LifeItem[] }, today: string) {
  const inYear = (day: string | null) => !!day && day.startsWith(year + '-') && day <= today;
  const evening = new Map(of<EveningEntry>(books.evening, 'entry').filter(r => inYear(r.day)).map(r => [r.day!, r.data]));
  const mood = new Map(of<MoodEntry>(books.mood, 'entry').filter(r => inYear(r.day)).map(r => [r.day!, r.data]));
  const memories = of<Memory>(books.reflect, 'memory').filter(r => r.data.year === Number(year)).map(r => r.data);
  const weeks = of<WeekReview>(books.reflect, 'week').filter(r => inYear(r.day)).sort((a, b) => a.day!.localeCompare(b.day!));
  const decisions = of<Decision>(books.reflect, 'decision').filter(r => inYear(r.day)).sort((a, b) => a.day!.localeCompare(b.day!));
  // Giấc mơ giữ thứ tự đã ghi trong ngày.
  const dreams = new Map<string, Dream[]>();
  for (const r of of<Dream>(books.health, 'dream').filter(r => inYear(r.day))) dreams.set(r.day!, [...(dreams.get(r.day!) ?? []), r.data]);
  const days = [...new Set([...evening.keys(), ...mood.keys(), ...dreams.keys()])].sort();
  const gratitude = [...evening.values()].reduce((s, e) => s + e.gratitude.length, 0);

  const dayBlock = (day: string) => {
    const e = evening.get(day), m = mood.get(day), parts: string[] = [];
    if (m) parts.push(`<p class="meta">Tâm trạng: ${esc(FEELING_LABELS[m.feeling])}${m.energy !== null ? ` · năng lượng ${m.energy}/5` : ''}</p>${m.note ? para(m.note) : ''}`);
    if (e?.oneLine) parts.push(`<p><strong>${esc(e.oneLine)}</strong></p>`);
    if (e?.note) parts.push(para(e.note));
    if (e?.gratitude.length) parts.push(`<p class="label">Biết ơn</p><ol>${e.gratitude.map(g => `<li>${esc(g)}</li>`).join('')}</ol>`);
    if (e?.learned) parts.push(`<p class="label">Học được</p>${para(e.learned)}`);
    for (const d of dreams.get(day) ?? []) parts.push(`<p class="label">Giấc mơ${d.tags.length ? ` · ${esc(d.tags.join(', '))}` : ''}</p>${para(d.text)}`);
    return `<article><h3>${dayLabel(day)}</h3>${parts.join('')}</article>`;
  };
  const sections: string[] = [];
  const yearOnly = memories.filter(m => m.month === null);
  if (yearOnly.length) sections.push(`<section><h2>Cả năm ${esc(year)}<small>Ký ức chưa rõ tháng</small></h2>${yearOnly.map(memoryArticle).join('')}</section>`);
  for (let month = 1; month <= 12; month++) {
    const prefix = `${year}-${String(month).padStart(2, '0')}`;
    const mDays = days.filter(d => d.startsWith(prefix)), mMem = memories.filter(m => m.month === month).sort((a, b) => (a.dayOfMonth ?? 0) - (b.dayOfMonth ?? 0));
    const mWeeks = weeks.filter(w => w.day!.startsWith(prefix)), mDec = decisions.filter(d => d.day!.startsWith(prefix));
    if (!mDays.length && !mMem.length && !mWeeks.length && !mDec.length) continue;
    const blocks = [
      ...mDays.map(dayBlock),
      ...mMem.map(m => memoryArticle(m).replace('<article>', '<article><p class="label">Ký ức</p>')),
      ...mWeeks.map(w => `<article><p class="label">Tổng kết tuần từ ${dayLabel(w.day!)}</p>${w.data.good.filter(Boolean).length ? `<ol>${w.data.good.filter(Boolean).map(g => `<li>${esc(g)}</li>`).join('')}</ol>` : ''}${w.data.notGood ? `<p>Chưa ổn: ${esc(w.data.notGood)}</p>` : ''}${w.data.lesson ? `<p>Bài học: ${esc(w.data.lesson)}</p>` : ''}${w.data.nextFocus ? `<p>Tuần sau tập trung: ${esc(w.data.nextFocus)}</p>` : ''}</article>`),
      ...mDec.map(d => `<article><p class="label">Quyết định · ${esc(topicLabel(d.data.topic))} · ${dayLabel(d.day!)}</p><h3>${esc(d.data.title)}</h3><p>${esc(d.data.decision)}</p>${d.data.reason ? `<p class="meta">Vì: ${esc(d.data.reason)}</p>` : ''}${d.data.lesson ? `<p class="meta">Bài học: ${esc(d.data.lesson)}</p>` : ''}</article>`),
    ];
    sections.push(`<section><h2>Tháng ${month}<small>${mDays.length ? `${mDays.length} ngày có ghi` : ''}</small></h2>${blocks.join('')}</section>`);
  }
  const summary = `<p class="summary"><span>${days.length} ngày có ghi</span><span>${gratitude} điều biết ơn</span><span>${memories.length} ký ức</span><span>${[...dreams.values()].reduce((n, l) => n + l.length, 0)} giấc mơ</span><span>${weeks.length} tổng kết tuần</span><span>${decisions.length} quyết định</span></p>`;
  const body = sections.length ? summary + sections.join('') : '<p class="empty">Năm này chưa có nhật ký, tâm trạng hay ký ức nào.</p>';
  return page(`Nhật ký năm ${year}`, 'TÔI TỰ LẬP · NHẬT KÝ', `Từ nhật ký tối, tâm trạng, giấc mơ, ký ức, tổng kết tuần và quyết định bạn đã ghi trong năm ${year}.`, body, today);
}

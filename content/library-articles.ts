// Thư viện tự lập: 74 bài đọc, mỗi bài có mở bài, 3–4 mục có tiêu đề nhỏ, "Thử ngay hôm nay", một ví dụ cụ thể và nguồn
// tham khảo cho số liệu sức khoẻ, pháp lý, tiền bạc. Nội dung từng chủ đề nằm trong content/library/*.ts; số liệu rà lại 12/2026.
// 12/2026: gộp 14 bài trùng vào bài giữ lại (xem LIBRARY_ALIASES), thêm 10 bài Nấu ăn và Nhà cửa.
import { TAI_CHINH } from './library/tai-chinh.ts';
import { SUC_KHOE } from './library/suc-khoe.ts';
import { NHA_CUA } from './library/nha-cua.ts';
import { NAU_AN } from './library/nau-an.ts';
import { NANG_SUAT } from './library/nang-suat.ts';
import { KY_NANG } from './library/ky-nang.ts';

export const LIBRARY_TOPICS = ['Tài chính', 'Sức khoẻ', 'Nhà cửa', 'Nấu ăn', 'Năng suất', 'Kỹ năng sống'] as const;
export type LibraryTopic = typeof LIBRARY_TOPICS[number];
export type SeasonId = 'mua-mua' | 'tet' | 'tuu-truong' | 'cuoi-nam';
export const SEASON_INFO: Record<SeasonId, { label: string; months: string; hint: string }> = {
  'mua-mua': { label: 'Mùa mưa', months: 'tháng 3–7 và 10', hint: 'Chống ẩm mốc, côn trùng mùa mưa và giữ nhịp sống khi trời ẩm ướt' },
  tet: { label: 'Tết', months: 'tháng 1–2', hint: 'Dọn nhà đón Tết, chi tiêu dịp Tết và những món ăn sum vầy nấu nồi nhỏ' },
  'tuu-truong': { label: 'Tựu trường', months: 'tháng 8–9', hint: 'Lấy lại nhịp học và làm việc sau mùa hè, chuẩn bị cho chặng mới' },
  'cuoi-nam': { label: 'Cuối năm', months: 'tháng 11–12', hint: 'Tổng kết năm, dọn dẹp không gian và lên kế hoạch cho năm mới' },
};
export const seasonForMonth = (month: number): SeasonId => month === 1 || month === 2 ? 'tet' : month === 8 || month === 9 ? 'tuu-truong' : month === 11 || month === 12 ? 'cuoi-nam' : 'mua-mua';

/** How a topic file writes an article: sections are [heading, ...paragraphs], refs are [title, https url]. */
export type LibraryDraft = {
  id: string;
  title: string;
  season?: SeasonId;
  target: [app: string, label: string] | null;
  lead: string;
  sections: [heading: string, ...paragraphs: string[]][];
  tryToday: [string, string, string];
  example: [title: string, text: string];
  refs?: [title: string, url: string][];
};
export type LibrarySection = { heading: string; paragraphs: string[] };
export type LibraryRef = { title: string; url: string };
export type LibraryArticle = {
  id: string; topic: LibraryTopic; title: string; minutes: number; season: SeasonId | null;
  lead: string; sections: LibrarySection[]; tryToday: string[]; example: { title: string; text: string }; refs: LibraryRef[];
  /** The lead and every section paragraph, in reading order: used for search, excerpts and the offline copy. */
  body: string[];
  target: { app: string; label: string } | null;
};

export const LIBRARY_REVIEWED = '2026-12-14';
const words = (s: string) => s.split(/\s+/).filter(Boolean).length;
function article(topic: LibraryTopic, d: LibraryDraft): LibraryArticle {
  const sections = d.sections.map(([heading, ...paragraphs]) => ({ heading, paragraphs }));
  const body = [d.lead, ...sections.flatMap(s => s.paragraphs)];
  const example = { title: d.example[0], text: d.example[1] };
  const count = [...body, ...sections.map(s => s.heading), ...d.tryToday, example.title, example.text].reduce((n, s) => n + words(s), 0);
  return {
    id: d.id, topic, title: d.title, minutes: Math.max(2, Math.ceil(count / 200)), season: d.season ?? null,
    lead: d.lead, sections, tryToday: [...d.tryToday], example, refs: (d.refs ?? []).map(([title, url]) => ({ title, url })),
    body, target: d.target ? { app: d.target[0], label: d.target[1] } : null,
  };
}

export const LIBRARY: LibraryArticle[] = ([
  ['Tài chính', TAI_CHINH], ['Sức khoẻ', SUC_KHOE], ['Nhà cửa', NHA_CUA], ['Nấu ăn', NAU_AN], ['Năng suất', NANG_SUAT], ['Kỹ năng sống', KY_NANG],
] as const).flatMap(([topic, list]) => list.map(d => article(topic, d)));

/** Articles merged into another one in 12/2026: old id → the article that now carries its content. */
export const LIBRARY_ALIASES: Readonly<Record<string, string>> = {
  'tra-no-thong-minh': 'snowball-hay-avalanche',
  'tra-no-qua-cau-tuyet': 'snowball-hay-avalanche',
  'quy-du-phong-3-6-thang': 'quy-khan-cap',
  'chuan-bi-tien-hoa-don': 'hoa-don-dinh-ky',
  'tu-dong-hoa-thu-chi-dinh-ky': 'hoa-don-dinh-ky',
  'di-cho-thong-minh': 'di-cho-co-danh-sach',
  'tam-trang-va-giac-ngu': 'tam-trang-giac-ngu',
  'so-tay-bao-tri-nha': 'bao-tri-nha-theo-chu-ky',
  'pomodoro-tap-trung': 'pomodoro',
  'thuc-don-tuan-15-phut': 'thuc-don-tuan',
  'nhin-lai-nam': 'cuoi-nam-tong-ket-don-dep',
  'hoc-ky-nang-online-den-cung': 'hoc-ky-nang-moi',
  'doc-du-lieu-cua-minh': 'diem-tu-lap-tong-hop',
  'lich-tong-hop-thang': 'ke-hoach-tuan',
};
export const libraryArticle = (id: string) => LIBRARY.find(a => a.id === id) ?? LIBRARY.find(a => a.id === LIBRARY_ALIASES[id]) ?? null;

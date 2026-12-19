// Mục Kênh tivi ở trang Quản trị nội dung: các kênh thông tin đã thiết kế cho tivi ở Xem nhanh (Không khí và tia UV, Lịch thi đấu
// đội tuyển, Giá vàng và tỷ giá, Phơi đồ hôm nay, Năm cũ sắp qua, Ngày nhận lương). Người quản trị xem trước, chỉnh nội dung, lưu nháp,
// rồi đưa kênh lên tivi của người dùng (hoặc gỡ xuống) bằng mã xác thực 6 chữ số. Tệp này chỉ có định nghĩa trường và hàm kiểm tra,
// dùng chung cho trang quản trị, máy chủ và tivi trong app.
import { isTvFlag, TV_FLAGS } from './tv-shows.ts';

export const TV_CMS_ADMIN = '/api/admin/tv-channels';
/** Đường đọc công khai các kênh đang trên tivi (không cần đăng nhập, không có thông tin người quản trị). */
export const TV_CMS_READ = '/api/content/v1/tv-channels';
export const TV_CMS_IDS = ['air', 'football', 'gold', 'laundry', 'year', 'payday'] as const;
export type TvCmsId = typeof TV_CMS_IDS[number];
export const isTvCmsId = (value: unknown): value is TvCmsId => TV_CMS_IDS.some(id => id === value);
export const TV_CMS_MAX_BYTES = 4096;
/** Khoá lưu nháp trong bảng editorial_drafts; không trùng khoá của thẻ gợi ý và cẩm nang. */
export const tvCmsKey = (id: TvCmsId) => 'tv-channel:' + id;

export type TvCmsSky = 'sun' | 'cloud' | 'rain' | 'night';
export const TV_CMS_SKIES: readonly { id: TvCmsSky; label: string }[] = [
  { id: 'sun', label: 'Nắng' }, { id: 'cloud', label: 'Nhiều mây' }, { id: 'rain', label: 'Mưa' }, { id: 'night', label: 'Buổi tối' },
];
export type TvCmsField = {
  key: string; label: string; kind: 'text' | 'number' | 'date' | 'time' | 'flag' | 'lines' | 'sky';
  hint?: string; max?: number; min?: number; step?: number; lines?: number; optional?: boolean; placeholder?: string;
};
/** Nội dung một kênh: tên trên nhãn vàng, các trường riêng của kênh (lưu dạng chữ để sửa trên biểu mẫu) và ghi chú biên tập. */
export type TvCmsDoc = { tag: string; values: Record<string, string>; note: string };
export type TvCmsTemplate = { id: TvCmsId; name: string; about: string; data: string; fields: readonly TvCmsField[]; defaults: TvCmsDoc };
export type TvCmsDraft = { revision: number; document: TvCmsDoc; updatedAt: number };
/** Một lần đưa lên tivi (visible) hoặc gỡ khỏi tivi (không visible); bản mới nhất quyết định kênh có trên tivi không. */
export type TvCmsRelease = { revision: number; visible: boolean; publishedAt: number; document: TvCmsDoc };
export type TvCmsHistory = { revision: number; visible: boolean; publishedAt: number };
export type TvCmsItem = { id: TvCmsId; draft: TvCmsDraft | null; live: TvCmsRelease | null; history: TvCmsHistory[] };
export type TvCmsList = { items: TvCmsItem[]; authenticator: 'setup' | 'enabled'; mfaReady: boolean };
export type TvCmsFeedChannel = { id: TvCmsId; revision: number; publishedAt: number; document: TvCmsDoc };
export type TvCmsFeed = { schemaVersion: 1; channels: TvCmsFeedChannel[] };

const source: TvCmsField = { key: 'source', label: 'Nguồn số liệu', kind: 'text', max: 120, optional: true, placeholder: 'Tên cơ quan, đơn vị công bố', hint: 'Cần có trước khi đưa lên tivi.' };
const checked: TvCmsField = { key: 'checked', label: 'Ngày lấy số liệu', kind: 'date', optional: true, hint: 'Hôm nay hoặc hôm qua; cũ hơn thì kênh tự ẩn khỏi tivi.' };

/** Sáu kênh lưu ở trang quản trị, theo thứ tự hiển thị. Giá trị mặc định là nội dung của bản thiết kế đã duyệt (số liệu mẫu). */
export const TV_CMS_TEMPLATES: readonly TvCmsTemplate[] = [
  { id: 'air', name: 'Không khí và tia UV', about: 'Chỉ số AQI theo thang VN_AQI và lời khuyên, cột màu có vạch chỉ mức hiện tại; ban ngày thêm tia UV, buổi tối thêm bụi mịn PM2.5.',
    data: 'Cần nguồn VN_AQI chính thức theo từng thành phố và chỉ số tia UV.',
    fields: [
      { key: 'aqi', label: 'Chỉ số AQI', kind: 'number', min: 0, max: 500, step: 1 },
      { key: 'pm25', label: 'Bụi mịn PM2.5 (µg/m³)', kind: 'number', min: 0, max: 999, step: 1 },
      { key: 'uv', label: 'Chỉ số tia UV', kind: 'number', min: 0, max: 20, step: 1 },
      { key: 'advice', label: 'Lời khuyên', kind: 'text', max: 22, optional: true, hint: 'Để trống thì dùng lời khuyên theo mức AQI.' },
      source, checked,
    ],
    defaults: { tag: 'Không khí', note: 'Số liệu mẫu. Cần nối nguồn chính thức trước khi lên tivi.', values: { aqi: '132', pm25: '48', uv: '8', advice: '', source: '', checked: '' } } },
  { id: 'football', name: 'Lịch thi đấu đội tuyển', about: 'Thẻ trận đấu có cờ hai đội và số ngày tới trận.',
    data: 'Cần lịch thi đấu chính thức của VFF hoặc AFC.',
    fields: [
      { key: 'home', label: 'Đội thứ nhất', kind: 'text', max: 16 }, { key: 'homeFlag', label: 'Cờ đội thứ nhất', kind: 'flag' },
      { key: 'away', label: 'Đội thứ hai', kind: 'text', max: 16 }, { key: 'awayFlag', label: 'Cờ đội thứ hai', kind: 'flag' },
      { key: 'date', label: 'Ngày thi đấu', kind: 'date', hint: 'Qua ngày thi đấu thì kênh tự ẩn khỏi tivi.' },
      { key: 'time', label: 'Giờ thi đấu (giờ Việt Nam)', kind: 'time', optional: true, hint: 'Có giờ thì dòng cuối hiện ngày và giờ; tên giải có thể đặt ở nhãn vàng.' },
      { key: 'event', label: 'Giải đấu', kind: 'text', max: 20 },
      source, checked,
    ],
    defaults: { tag: 'Đội tuyển', note: 'Các báo đưa lịch Asian Cup 2027 chưa khớp ngày giờ. Cần xác nhận theo VFF hoặc AFC.',
      values: { home: 'UAE', homeFlag: 'uae', away: 'Việt Nam', awayFlag: 'vn', date: '2027-01-10', time: '', event: 'Asian Cup 2027', source: '', checked: '' } } },
  { id: 'gold', name: 'Giá vàng và tỷ giá', about: 'Bảng Mua, Bán như ở tiệm vàng: vàng miếng SJC và đô la Mỹ trong ngày.',
    data: 'Cần nguồn chính thức của SJC và ngân hàng, cập nhật trong ngày.',
    fields: [
      { key: 'date', label: 'Ngày cập nhật', kind: 'date', hint: 'Hôm nay hoặc hôm qua; cũ hơn thì kênh tự ẩn khỏi tivi.' },
      { key: 'sjcBuy', label: 'Vàng SJC mua vào (triệu đồng/lượng)', kind: 'number', min: 1, max: 1000, step: 0.1 },
      { key: 'sjcSell', label: 'Vàng SJC bán ra (triệu đồng/lượng)', kind: 'number', min: 1, max: 1000, step: 0.1 },
      { key: 'usdBuy', label: 'USD mua vào (đồng)', kind: 'number', min: 1000, max: 100000, step: 1 },
      { key: 'usdSell', label: 'USD bán ra (đồng)', kind: 'number', min: 1000, max: 100000, step: 1 },
      source,
    ],
    defaults: { tag: 'Giá vàng', note: 'Số liệu theo tin ngày 19/12/2026. Cần nguồn chính thức trước khi lên tivi.',
      values: { date: '2026-12-19', sjcBuy: '154.4', sjcSell: '156.4', usdBuy: '26095', usdSell: '26405', source: '' } } },
  { id: 'laundry', name: 'Phơi đồ hôm nay', about: 'Dây phơi và bầu trời đổi theo thời tiết; nắng thì nhắc giờ phơi, mưa hay tối thì quần áo vào giỏ.',
    data: 'Dùng bản tin thời tiết và lời nhắc phơi đồ sẵn có của app.',
    fields: [
      { key: 'dryBefore', label: 'Nhắc phơi trước (giờ)', kind: 'number', min: 9, max: 16, step: 1 },
      { key: 'takeInBefore', label: 'Nhắc cất đồ trước (giờ)', kind: 'number', min: 12, max: 20, step: 1, hint: 'Phải muộn hơn giờ nhắc phơi.' },
      { key: 'sky', label: 'Xem thử với thời tiết', kind: 'sky', hint: 'Chỉ để xem trước; trên tivi kênh theo thời tiết thật.' },
    ],
    defaults: { tag: 'Phơi đồ hôm nay', note: '', values: { dryBefore: '14', takeInBefore: '17', sky: 'sun' } } },
  { id: 'year', name: 'Năm cũ sắp qua', about: 'Tờ lịch bóc hôm nay, số ngày còn lại của năm và một câu hỏi gợi ý viết vài dòng nhìn lại. Không chấm điểm.',
    data: 'Dùng ngày hiện tại; chạm kênh mở Nhật ký.',
    fields: [
      { key: 'fromDay', label: 'Hiện từ ngày (tháng 12)', kind: 'number', min: 1, max: 31, step: 1 },
      { key: 'line', label: 'Dòng nhắc viết', kind: 'text', max: 24 },
      { key: 'prompts', label: 'Câu hỏi gợi ý', kind: 'lines', lines: 7, max: 24, hint: 'Mỗi dòng một câu, tối đa 7 câu; kênh đổi câu theo ngày.' },
    ],
    defaults: { tag: 'Năm cũ sắp qua', note: '', values: { fromDay: '1', line: 'Viết vài dòng nhìn lại',
      prompts: ['Điều gì làm bạn vui?', 'Bạn đã học được gì?', 'Bạn muốn cảm ơn ai?', 'Năm nay đã đi đâu?', 'Muốn giữ lại điều gì?'].join('\n') } } },
  { id: 'payday', name: 'Ngày nhận lương', about: 'Phong bì lương: còn mấy ngày tới kỳ lương và mỗi ngày còn tiêu được bao nhiêu.',
    data: 'Dùng khoản thu định kỳ và số tiền an toàn mỗi ngày trong Ví của từng người.',
    fields: [
      { key: 'within', label: 'Chỉ hiện khi còn tối đa (ngày)', kind: 'number', min: 1, max: 31, step: 1, hint: 'Kênh chỉ hiện với người đã nhập số dư và khoản thu định kỳ trong Ví.' },
      { key: 'previewDays', label: 'Xem thử: còn mấy ngày', kind: 'number', min: 0, max: 31, step: 1, hint: 'Hai ô xem thử chỉ dùng cho bản xem trước.' },
      { key: 'previewPerDay', label: 'Xem thử: mỗi ngày còn tiêu (đồng)', kind: 'number', min: 0, max: 100000000, step: 1000 },
    ],
    defaults: { tag: 'Ngày lương', note: '', values: { within: '31', previewDays: '12', previewPerDay: '185000' } } },
];
export const tvCmsTemplate = (id: TvCmsId) => TV_CMS_TEMPLATES.find(item => item.id === id)!;

const unsafe = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u;
function text(value: unknown, max: number, required: boolean): string | null {
  if (typeof value !== 'string' || unsafe.test(value)) return null;
  const clean = value.normalize('NFC').replace(/\s+/g, ' ').trim();
  return clean.length > max || required && !clean ? null : clean;
}
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && new Date(Date.parse(value + 'T00:00:00Z')).toISOString().slice(0, 10) === value;
function field(def: TvCmsField, value: unknown): string | null {
  if (typeof value !== 'string' || value.length > 400) return null;
  const raw = value.trim();
  if (!raw) return def.optional ? '' : null;
  switch (def.kind) {
    case 'text': return text(raw, def.max ?? 60, !def.optional);
    case 'number': {
      if (!/^\d{1,9}(\.\d{1,2})?$/.test(raw)) return null;
      const n = Number(raw), step = def.step ?? 1, units = n / step;
      if (n < (def.min ?? 0) || n > (def.max ?? 1e9) || Math.abs(units - Math.round(units)) > 1e-6) return null;
      return String(step < 1 ? Number((Math.round(units) * step).toFixed(1)) : n);
    }
    case 'date': return isDay(raw) ? raw : null;
    case 'time': return /^([01]\d|2[0-3]):[0-5]\d$/.test(raw) ? raw : null;
    case 'flag': return isTvFlag(raw) ? raw : null;
    case 'sky': return ['sun', 'cloud', 'rain', 'night'].includes(raw) ? raw : null;
    case 'lines': {
      const rows = raw.split('\n').map(row => text(row, def.max ?? 60, false));
      const kept = rows.filter((row): row is string => row !== null && row !== '');
      return rows.some(row => row === null) || !kept.length || kept.length > (def.lines ?? 7) ? null : kept.join('\n');
    }
  }
}
/** Một trường có giá trị hợp lệ không (để đánh dấu ô cần sửa trên biểu mẫu). */
export const tvCmsFieldOk = (def: TvCmsField, value: string) => field(def, value) !== null;
/** Kiểm tra nội dung một kênh: chỉ nhận đúng các trường của kênh, chữ không có ký tự điều khiển, số trong khoảng cho phép. */
export function parseTvCmsDoc(id: TvCmsId, value: unknown): TvCmsDoc | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const doc = value as Record<string, unknown>, values = doc.values as Record<string, unknown> | undefined;
  if (!values || typeof values !== 'object' || Array.isArray(values)) return null;
  const template = tvCmsTemplate(id), tag = text(doc.tag, 18, true), note = text(doc.note ?? '', 300, false);
  if (!tag || note === null || Object.keys(values).some(key => !template.fields.some(def => def.key === key))) return null;
  const parsed: Record<string, string> = {};
  for (const def of template.fields) {
    const result = field(def, values[def.key] ?? '');
    if (result === null) return null;
    parsed[def.key] = result;
  }
  if (id === 'laundry' && Number(parsed.takeInBefore) <= Number(parsed.dryBefore)) return null;
  if (id === 'gold' && (Number(parsed.sjcSell) < Number(parsed.sjcBuy) || Number(parsed.usdSell) < Number(parsed.usdBuy))) return null;
  const result = { tag, values: parsed, note };
  return new TextEncoder().encode(JSON.stringify(result)).length <= TV_CMS_MAX_BYTES ? result : null;
}
/** Lời nhắc cho từng trường chưa hợp lệ, để trang quản trị chỉ rõ cần sửa ở đâu trước khi lưu. */
export function tvCmsIssues(id: TvCmsId, doc: TvCmsDoc): string[] {
  const template = tvCmsTemplate(id), issues: string[] = [];
  if (!text(doc.tag, 18, true)) issues.push('Tên trên nhãn vàng: từ 1 đến 18 ký tự.');
  for (const def of template.fields) {
    if (field(def, doc.values[def.key] ?? '') !== null) continue;
    const need = def.optional ? '' : ', không để trống';
    issues.push(def.kind === 'text' ? `${def.label}: tối đa ${def.max ?? 60} ký tự${need}.`
      : def.kind === 'number' ? `${def.label}: nhập số từ ${def.min ?? 0} đến ${def.max}${(def.step ?? 1) < 1 ? ', lẻ một chữ số' : ''}.`
      : def.kind === 'date' ? `${def.label}: chọn một ngày hợp lệ.`
      : def.kind === 'time' ? `${def.label}: nhập giờ dạng 18:30.`
      : def.kind === 'lines' ? `${def.label}: từ 1 đến ${def.lines ?? 7} dòng, mỗi dòng tối đa ${def.max ?? 60} ký tự.`
      : `${def.label}: chọn trong danh sách.`);
  }
  if (text(doc.note ?? '', 300, false) === null) issues.push('Ghi chú biên tập: tối đa 300 ký tự.');
  if (!issues.length && id === 'laundry' && Number(doc.values.takeInBefore) <= Number(doc.values.dryBefore)) issues.push('Giờ nhắc cất đồ phải muộn hơn giờ nhắc phơi.');
  if (!issues.length && id === 'gold' && (Number(doc.values.sjcSell) < Number(doc.values.sjcBuy) || Number(doc.values.usdSell) < Number(doc.values.usdBuy))) issues.push('Giá bán ra không thấp hơn giá mua vào.');
  return issues;
}
/** Ngày theo giờ Việt Nam (YYYY-MM-DD) của một thời điểm. */
const vnFormat = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' });
export const tvCmsDay = (time = Date.now()) => vnFormat.format(time);
/** Số ngày từ ngày a tới ngày b (YYYY-MM-DD). */
export const tvCmsGap = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);
/** Số liệu nhập tay (không khí, giá vàng) chỉ dùng trong hôm nay và hôm sau: cũ hơn thì kênh tự ẩn khỏi tivi. */
export const tvCmsFresh = (day: string, today: string) => !!day && tvCmsGap(day, today) >= 0 && tvCmsGap(day, today) <= 1;

/** Việc cần làm trước khi đưa kênh lên tivi: số liệu nhập tay phải có nguồn và còn mới; trận đấu chưa diễn ra. */
export function tvCmsPublishIssues(id: TvCmsId, doc: TvCmsDoc, today: string): string[] {
  const v = doc.values, issues: string[] = [];
  if ((id === 'air' || id === 'football' || id === 'gold') && !v.source) issues.push('Ghi nguồn số liệu.');
  if (id === 'air' && !tvCmsFresh(v.checked, today)) issues.push('Ngày lấy số liệu phải là hôm nay hoặc hôm qua.');
  if (id === 'gold' && !tvCmsFresh(v.date, today)) issues.push('Ngày cập nhật giá phải là hôm nay hoặc hôm qua.');
  if (id === 'football' && tvCmsGap(today, v.date) < 0) issues.push('Ngày thi đấu đã qua.');
  return issues;
}
/** Đọc danh sách kênh đang trên tivi từ máy chủ; kênh không hợp lệ thì bỏ qua. */
export function parseTvCmsFeed(value: unknown): TvCmsFeedChannel[] {
  if (!value || typeof value !== 'object' || (value as TvCmsFeed).schemaVersion !== 1 || !Array.isArray((value as TvCmsFeed).channels)) return [];
  const seen = new Set<string>(), result: TvCmsFeedChannel[] = [];
  for (const row of (value as TvCmsFeed).channels.slice(0, TV_CMS_IDS.length)) {
    if (!row || typeof row !== 'object' || !isTvCmsId(row.id) || seen.has(row.id) || !Number.isSafeInteger(row.revision) || row.revision < 1 || !Number.isSafeInteger(row.publishedAt)) continue;
    const document = parseTvCmsDoc(row.id, row.document);
    if (!document) continue;
    seen.add(row.id);
    result.push({ id: row.id, revision: row.revision, publishedAt: row.publishedAt, document });
  }
  return TV_CMS_IDS.flatMap(id => result.filter(row => row.id === id));
}

/** Tên đội ngắn cho màn hình hẹp: tên dài hơn 8 ký tự thì dùng mã ba chữ của đội (Việt Nam thành VIE). */
export const tvTeamShort = (name: string, flag: string) => name.length <= 8 ? name : TV_FLAGS.find(item => item.id === flag)?.code || name.slice(0, 8);

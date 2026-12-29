export type LibraryApp<Id extends string = string> = {
  id: Id;
  title: string;
  shortTitle: string;
  subtitle: string;
  keywords: readonly string[];
};

export type LibraryGroup<Id extends string = string> = {
  /** Stable short id, also used for Xem nhanh's pinned, hidden and ordered life corners. */
  key: string;
  title: string;
  note: string;
  tone: string;
  ids: readonly Id[];
};

/** View position lives only in the current app session, separately from user records. */
export type LibraryScrollMemory = {
  overviewTop: number;
  search: {query: string; top: number} | null;
};

export function createLibraryScrollMemory(): LibraryScrollMemory {
  return {overviewTop: 0, search: null};
}

// Every mini app belongs to one small, everyday-use category.
export const APP_LIBRARY_GROUPS = [
  {key:'day', title:'Nhịp ngày', note:'Hôm nay, việc & lịch', tone:'blue', ids:['today','tasks','checklist','calendar']},
  {key:'money', title:'Tiền & mua sắm', note:'Chi tiêu có tính toán', tone:'mint', ids:['money','shopping','pausebuy','mentalMath']},
  {key:'home', title:'Nhà ở & sinh hoạt', note:'Chăm nhà & sống chung', tone:'violet', ids:['homecare','laundry','moving','roommate']},
  {key:'care', title:'Chăm sóc hằng ngày', note:'Ăn, mặc & chăm bé', tone:'coral', ids:['meal','clothing','health','pets']},
  {key:'notes', title:'Ghi chép & cảm xúc', note:'Nhớ, viết, ký ức & nhìn lại', tone:'violet', ids:['notes','journal','mood','reflect']},
  {key:'growth', title:'Học & tiến bộ', note:'Đọc, học, giữ nhịp & điểm tuần', tone:'mint', ids:['growth','habits','progress','coach']},
  {key:'travel', title:'Đi lại & giấy tờ', note:'Chuẩn bị trước khi ra ngoài', tone:'blue', ids:['transport','pack','documents']},
  {key:'fixes', title:'Gỡ rối & sự cố', note:'Trục trặc nhỏ, việc cần ngay', tone:'coral', ids:['fixes','incident']},
  {key:'connect', title:'Khám phá & kết nối', note:'Chia sẻ theo cách riêng', tone:'coral', ids:['explore','message','people','profile']},
] as const satisfies readonly LibraryGroup[];

export function normalizeLibraryQuery(value: string) {
  return value.toLocaleLowerCase('vi').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').trim();
}

export function searchLibraryApps<App extends LibraryApp>(apps: readonly App[], query: string): App[] {
  const tokens = normalizeLibraryQuery(query).split(/\s+/).filter(Boolean);
  if (!tokens.length) return [...apps];
  const phrase = tokens.join(' ');
  return apps.map(app => {
    const text = normalizeLibraryQuery([app.title, app.shortTitle, app.subtitle, ...app.keywords].join(' '));
    const names = [app.title, app.shortTitle].map(normalizeLibraryQuery);
    const score = names.includes(phrase) ? 4
      : names.some(name => name.startsWith(phrase)) ? 3
      : text.includes(phrase) ? 2 : 1;
    return {app, score, matches: tokens.every(token => text.includes(token))};
  }).filter(item => item.matches).sort((a, b) => b.score - a.score).map(item => item.app);
}

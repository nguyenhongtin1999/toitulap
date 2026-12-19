// Dựng màn hình tivi của các kênh ở mục Kênh tivi (trang Quản trị nội dung) từ nội dung đã soạn:
// - tvCmsPreview: bản xem trước ở trang quản trị, với số liệu xem thử cho phần phụ thuộc dữ liệu từng người (thời tiết, Ví).
// - tvCmsLive: kênh đã đưa lên tivi, trên tivi ở Xem nhanh của từng người, với dữ liệu thật; trả null khi kênh nên ẩn
//   (số liệu nhập tay cũ hơn một ngày, trận đấu đã qua, chưa có bản tin thời tiết, chưa tới tháng 12, chưa có dữ liệu Ví).
import { aqiLevel, aqiScale, dryingPlan, laundrySky, uvLevel, yearLeft } from './quick-wall.ts';
import { tvCmsFresh, tvCmsGap, tvCmsTemplate, tvTeamShort, type TvCmsDoc, type TvCmsId } from './tv-channel-cms.ts';
import type { TvFlag, TvInfo, TvShow } from './tv-shows.ts';

type Weather = { code: number; isDay: boolean; forecastDay: string; forecast: readonly { day: string; code: number }[] };
/** Dữ liệu ngoài nội dung kênh: ngày giờ, bản tin thời tiết, kỳ lương kế tiếp của Ví (null khi chưa có). */
export type TvCmsContext = { today: string; hour: number; weather: Weather | null; pay: { days: number; day: string; perDay: number } | null };
/** Mục mở ra khi chạm kênh trên tivi trong app. */
export const TV_CMS_OPEN: Record<TvCmsId, { app: string; view?: string; label: string }> = {
  air: { app: 'utilities', label: 'Mở Tiện ích' }, football: { app: 'calendar', label: 'Mở Lịch' }, gold: { app: 'money', view: 'wealth', label: 'Mở Ví' },
  laundry: { app: 'laundry', label: 'Mở Giặt đồ' }, year: { app: 'journal', label: 'Mở Nhật ký' }, payday: { app: 'money', label: 'Mở Ví' },
};

const money = (n: number) => new Intl.NumberFormat('vi-VN').format(Math.round(n));
const decimal = (n: number) => new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const dayMonth = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const dayNumber = (day: string) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86400000;
const addDays = (day: string, days: number) => new Date((dayNumber(day) + days) * 86400000).toISOString().slice(0, 10);
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'] as const;
const SKY_WEATHER = { sun: { code: 1, isDay: true, hour: 10 }, cloud: { code: 3, isDay: true, hour: 10 }, rain: { code: 61, isDay: true, hour: 10 }, night: { code: 1, isDay: false, hour: 20 } } as const;

/** Màn hình của một kênh từ nội dung và dữ liệu đã có; null khi thiếu dữ liệu để hiện kênh. */
function build(id: TvCmsId, doc: TvCmsDoc, ctx: TvCmsContext): { show: TvShow; label: string } | null {
  const v = doc.values;
  switch (id) {
    case 'air': {
      const aqi = Number(v.aqi), level = aqiLevel(aqi), uv = Number(v.uv), day = ctx.hour >= 6 && ctx.hour < 18;
      return { show: { kind: 'air', aqi, level: level.name, advice: v.advice || { long: level.advice, short: level.short }, sub: day ? `Tia UV ${uv}, ${uvLevel(uv)}` : `PM2.5: ${v.pm25} µg/m³`, scale: aqiScale(aqi) },
        label: `Không khí: chỉ số AQI ${aqi}, mức ${level.name.toLocaleLowerCase('vi')}. ${v.advice || level.advice}. Tia UV ${uv}, ${uvLevel(uv)}. Bụi mịn PM2.5 ${v.pm25} microgam mỗi mét khối.${v.source ? ` Nguồn: ${v.source}.` : ''}` };
    }
    case 'football': {
      const days = tvCmsGap(ctx.today, v.date), small = v.time ? `${dayMonth(v.date)} lúc ${v.time}` : `${v.event}, ${dayMonth(v.date)}`;
      return { show: { kind: 'football', home: { name: { long: v.home, short: tvTeamShort(v.home, v.homeFlag) }, flag: v.homeFlag as TvFlag },
        away: { name: { long: v.away, short: tvTeamShort(v.away, v.awayFlag) }, flag: v.awayFlag as TvFlag }, days, small },
        label: `${v.home} gặp ${v.away}, ${v.event}, ngày ${dayMonth(v.date)}${v.time ? ` lúc ${v.time}` : ''}${days > 0 ? `, còn ${days} ngày` : days === 0 ? ', hôm nay' : ''}.` };
    }
    case 'gold': {
      const rows = [{ name: 'SJC', buy: decimal(Number(v.sjcBuy)), sell: decimal(Number(v.sjcSell)) }, { name: 'USD', buy: money(Number(v.usdBuy)), sell: money(Number(v.usdSell)) }];
      return { show: { kind: 'gold', rows, foot: { long: `Vàng: triệu/lượng, ${dayMonth(v.date)}`, short: `Triệu/lượng, ${dayMonth(v.date)}` } },
        label: `Ngày ${dayMonth(v.date)}. Vàng miếng SJC: mua vào ${rows[0].buy} triệu, bán ra ${rows[0].sell} triệu đồng một lượng. Đô la Mỹ: mua ${rows[1].buy}, bán ${rows[1].sell} đồng.${v.source ? ` Nguồn: ${v.source}.` : ''}` };
    }
    case 'laundry': {
      if (!ctx.weather) return null;
      const plan = dryingPlan(ctx.weather, ctx.hour, { dryBefore: Number(v.dryBefore), takeInBefore: Number(v.takeInBefore) });
      return { show: { kind: 'laundry', headline: plan.headline, line: plan.line, small: plan.small, sky: laundrySky(ctx.weather.code, ctx.weather.isDay) },
        label: `Phơi đồ hôm nay: ${plan.headline}. ${plan.line}.${plan.small ? ` ${plan.small}.` : ''}` };
    }
    case 'year': {
      const left = yearLeft(ctx.today), prompts = v.prompts.split('\n'), prompt = prompts[Number(ctx.today.slice(8, 10)) % prompts.length];
      return { show: { kind: 'year', days: left.days, line: left.days > 0 ? v.line : 'là ngày cuối năm', prompt, day: Number(ctx.today.slice(8, 10)), month: Number(ctx.today.slice(5, 7)),
        weekday: WEEKDAYS[new Date(dayNumber(ctx.today) * 86400000).getUTCDay()] },
        label: `${left.days > 0 ? `Năm ${left.year} còn ${left.days} ngày` : `Hôm nay là ngày cuối năm ${left.year}`}. ${v.line}. Gợi ý: ${prompt}` };
    }
    case 'payday': {
      if (!ctx.pay) return null;
      const { days, day } = ctx.pay, perDay = money(ctx.pay.perDay);
      return { show: { kind: 'payday', days, line: days > 0 ? { long: `đến kỳ lương ${dayMonth(day)}`, short: `kỳ lương ${dayMonth(day)}` } : 'là ngày nhận lương', small: `Tiêu ${perDay} đ/ngày` },
        label: `${days > 0 ? `Còn ${days} ngày đến kỳ lương ${dayMonth(day)}` : 'Hôm nay là ngày nhận lương'}. Mỗi ngày còn tiêu được khoảng ${perDay} đồng.` };
    }
  }
}

/** Kênh đã đưa lên tivi, trên tivi của một người: null khi kênh nên ẩn lúc này. */
export function tvCmsLive(id: TvCmsId, doc: TvCmsDoc, ctx: TvCmsContext, onOpen: () => void): TvInfo | null {
  const v = doc.values, december = ctx.today.slice(5, 7) === '12';
  if (id === 'air' && !tvCmsFresh(v.checked, ctx.today)) return null;
  if (id === 'gold' && !tvCmsFresh(v.date, ctx.today)) return null;
  if (id === 'football' && tvCmsGap(ctx.today, v.date) < 0) return null;
  if (id === 'year' && (!december || Number(ctx.today.slice(8, 10)) < Number(v.fromDay))) return null;
  if (id === 'payday' && (!ctx.pay || ctx.pay.days > Number(v.within))) return null;
  const view = build(id, doc, ctx);
  return view ? { id: 'cms-' + id, name: tvCmsTemplate(id).name, tag: doc.tag, label: `${view.label} ${TV_CMS_OPEN[id].label}`, show: view.show, onOpen } : null;
}

/** Ngày tháng 12 dùng để xem trước kênh Năm cũ: hôm nay nếu đang trong khoảng hiện kênh, không thì ngày đầu tiên kênh hiện. */
const yearDay = (today: string, fromDay: number) => {
  const first = `${today.slice(0, 4)}-12-${String(Math.min(31, fromDay)).padStart(2, '0')}`;
  return today.slice(5, 7) === '12' && today >= first ? today : first;
};
/** Bản xem trước ở trang quản trị; chạm vào màn hình không mở gì. */
export function tvCmsPreview(id: TvCmsId, doc: TvCmsDoc, today: string): TvInfo {
  const v = doc.values, sky = SKY_WEATHER[(v.sky || 'sun') as keyof typeof SKY_WEATHER] ?? SKY_WEATHER.sun;
  const ctx: TvCmsContext = {
    today: id === 'year' ? yearDay(today, Number(v.fromDay)) : today, hour: id === 'laundry' ? sky.hour : 10,
    weather: { code: sky.code, isDay: sky.isDay, forecastDay: today, forecast: [{ day: today, code: sky.code }, { day: addDays(today, 1), code: 2 }] },
    pay: id === 'payday' ? { days: Number(v.previewDays), day: addDays(today, Number(v.previewDays)), perDay: Number(v.previewPerDay) } : null,
  };
  const view = build(id, doc, ctx)!, name = tvCmsTemplate(id).name;
  return { id, name, tag: doc.tag, label: `Xem trước kênh ${name}. ${view.label}`, show: view.show, onOpen: () => {} };
}

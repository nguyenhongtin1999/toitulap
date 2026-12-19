// Dựng màn hình tivi của một kênh ở mục Kênh tivi (trang Quản trị nội dung) từ nội dung đang chỉnh: cùng chương trình và cách
// tính như khi kênh lên tivi, với số liệu xem thử cho phần phụ thuộc dữ liệu từng người (thời tiết, Ví).
import { aqiLevel, aqiScale, dryingPlan, uvLevel, yearLeft } from './quick-wall.ts';
import { tvCmsTemplate, tvTeamShort, type TvCmsDoc, type TvCmsId } from './tv-channel-cms.ts';
import type { TvFlag, TvInfo, TvShow } from './tv-shows.ts';

const money = (n: number) => new Intl.NumberFormat('vi-VN').format(Math.round(n));
const decimal = (n: number) => new Intl.NumberFormat('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const dayMonth = (day: string) => `${Number(day.slice(8, 10))}/${Number(day.slice(5, 7))}`;
const dayNumber = (day: string) => Date.UTC(+day.slice(0, 4), +day.slice(5, 7) - 1, +day.slice(8, 10)) / 86400000;
const addDays = (day: string, days: number) => new Date((dayNumber(day) + days) * 86400000).toISOString().slice(0, 10);
const WEEKDAYS = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'] as const;
/** Ngày tháng 12 dùng để xem trước kênh Năm cũ: hôm nay nếu đang trong khoảng hiện kênh, không thì ngày đầu tiên kênh hiện. */
const yearDay = (today: string, fromDay: number) => {
  const day = Math.min(31, fromDay), first = `${today.slice(0, 4)}-12-${String(day).padStart(2, '0')}`;
  return today.slice(5, 7) === '12' && today >= first ? today : first;
};
const SKY_WEATHER = { sun: { code: 1, isDay: true, hour: 10 }, cloud: { code: 3, isDay: true, hour: 10 }, rain: { code: 61, isDay: true, hour: 10 }, night: { code: 1, isDay: false, hour: 20 } } as const;

/** Màn hình tivi (TvInfo) của một kênh ở trang quản trị; chạm vào màn hình không mở gì. */
export function tvCmsPreview(id: TvCmsId, doc: TvCmsDoc, today: string): TvInfo {
  const v = doc.values, name = tvCmsTemplate(id).name, noop = () => {};
  let show: TvShow, label: string;
  switch (id) {
    case 'air': {
      const aqi = Number(v.aqi), level = aqiLevel(aqi), uv = Number(v.uv);
      show = { kind: 'air', aqi, level: level.name, advice: v.advice || { long: level.advice, short: level.short }, sub: `Tia UV ${uv}, ${uvLevel(uv)}`, scale: aqiScale(aqi) };
      label = `Không khí: chỉ số AQI ${aqi}, mức ${level.name.toLocaleLowerCase('vi')}. ${v.advice || level.advice}. Tia UV ${uv}, ${uvLevel(uv)}. Bụi mịn PM2.5 ${v.pm25} microgam mỗi mét khối.`;
      break;
    }
    case 'football': {
      const days = dayNumber(v.date) - dayNumber(today), small = v.time ? `${dayMonth(v.date)} lúc ${v.time}` : `${v.event}, ${dayMonth(v.date)}`;
      show = { kind: 'football', home: { name: { long: v.home, short: tvTeamShort(v.home, v.homeFlag) }, flag: v.homeFlag as TvFlag },
        away: { name: { long: v.away, short: tvTeamShort(v.away, v.awayFlag) }, flag: v.awayFlag as TvFlag }, days, small };
      label = `${v.home} gặp ${v.away}, ${v.event}, ngày ${dayMonth(v.date)}${v.time ? ` lúc ${v.time}` : ''}.`;
      break;
    }
    case 'gold': {
      const rows = [{ name: 'SJC', buy: decimal(Number(v.sjcBuy)), sell: decimal(Number(v.sjcSell)) }, { name: 'USD', buy: money(Number(v.usdBuy)), sell: money(Number(v.usdSell)) }];
      show = { kind: 'gold', rows, foot: { long: `Vàng: triệu/lượng, ${dayMonth(v.date)}`, short: `Triệu/lượng, ${dayMonth(v.date)}` } };
      label = `Ngày ${dayMonth(v.date)}. Vàng miếng SJC: mua vào ${rows[0].buy} triệu, bán ra ${rows[0].sell} triệu đồng một lượng. Đô la Mỹ: mua ${rows[1].buy}, bán ${rows[1].sell} đồng.`;
      break;
    }
    case 'laundry': {
      const weather = SKY_WEATHER[(v.sky || 'sun') as keyof typeof SKY_WEATHER];
      const plan = dryingPlan({ code: weather.code, isDay: weather.isDay, forecastDay: today, forecast: [{ day: today, code: weather.code }, { day: addDays(today, 1), code: 2 }] }, weather.hour,
        { dryBefore: Number(v.dryBefore), takeInBefore: Number(v.takeInBefore) });
      show = { kind: 'laundry', headline: plan.headline, line: plan.line, small: plan.small, sky: (v.sky || 'sun') as 'sun' | 'cloud' | 'rain' | 'night' };
      label = `Phơi đồ hôm nay: ${plan.headline}. ${plan.line}. ${plan.small}.`;
      break;
    }
    case 'year': {
      const day = yearDay(today, Number(v.fromDay)), left = yearLeft(day), prompts = v.prompts.split('\n'), prompt = prompts[Number(day.slice(8, 10)) % prompts.length];
      show = { kind: 'year', days: left.days, line: left.days > 0 ? v.line : 'là ngày cuối năm', prompt, day: Number(day.slice(8, 10)), month: 12,
        weekday: WEEKDAYS[new Date(dayNumber(day) * 86400000).getUTCDay()] };
      label = `Năm ${left.year} còn ${left.days} ngày. ${v.line}. Gợi ý: ${prompt}`;
      break;
    }
    case 'payday': {
      const days = Number(v.previewDays), pay = addDays(today, days), perDay = money(Number(v.previewPerDay));
      show = { kind: 'payday', days, line: days > 0 ? { long: `đến kỳ lương ${dayMonth(pay)}`, short: `kỳ lương ${dayMonth(pay)}` } : 'là ngày nhận lương', small: `Tiêu ${perDay} đ/ngày` };
      label = `${days > 0 ? `Còn ${days} ngày đến kỳ lương ${dayMonth(pay)}` : 'Hôm nay là ngày nhận lương'}. Mỗi ngày còn tiêu được khoảng ${perDay} đồng.`;
      break;
    }
  }
  return { id, name, tag: doc.tag, label: `Xem trước kênh ${name}. ${label}`, show, onOpen: noop };
}

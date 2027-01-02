/* eslint-disable @next/next/no-img-element -- hình vẽ sẵn của cửa sổ, nằm ngay trong app */
// Cửa sổ trên thẻ “Theo nhịp của bạn”: nhìn ra trời đúng khung giờ, mặt trời và mặt trăng đi dần theo ngày, trên bệ có một món hợp lúc đó.
import type { CSSProperties } from 'react';
import type { PickSlot } from '../lib/today-picks';

export const SCENE_SLOTS: readonly PickSlot[] = ['overnight', 'early', 'morning', 'noon', 'afternoon', 'homeward', 'evening', 'winddown'];
const NIGHT: readonly PickSlot[] = ['evening', 'winddown', 'overnight'];
export const isNightScene = (slot: PickSlot) => NIGHT.includes(slot);
/** Chỗ của mặt trời, hay mặt trăng, trong ô cửa vuông: phần trăm từ trái và từ trên. Cửa có bốn ô kính, tâm các ô ở khoảng 25 và 74 theo chiều ngang, 25 và 73 theo chiều dọc. */
const LIGHT: Record<PickSlot, readonly [number, number]> = { early: [25.5, 71], morning: [25.1, 27], noon: [25.1, 23], afternoon: [74.1, 27], homeward: [72, 71], evening: [25.1, 29], winddown: [25.1, 23], overnight: [74.1, 27] };
const SILL: Record<PickSlot, string> = { early: 'tragung', morning: 'cafesua', noon: 'trada', afternoon: 'tradao', homeward: 'hoagiay', evening: 'bongngo', winddown: 'sachtrang', overnight: 'suaam' };
/** Sao ở nửa cửa không có mặt trăng. */
const STARS = [[10, 9], [22, 17], [37, 7], [15, 33], [34, 27], [59, 10], [69, 5], [88, 9], [62, 27], [75, 20], [90, 31]] as const;
const at = ([x, y]: readonly [number, number], hidden: boolean) => ({ left: `${x}%`, top: `${hidden ? 70 : y}%` }) as CSSProperties;
const scene = (name: string) => `/today-picks/scene/${name}.webp`;

export function TodayWindow({ slot }: { slot: PickSlot }) {
  const night = isNightScene(slot), sun = night ? LIGHT.noon : LIGHT[slot], moon = night ? LIGHT[slot] : LIGHT.evening;
  return <div className="tp-window" data-slot={slot} data-night={night || undefined} aria-hidden="true">
    <div className="tp-pane">{SCENE_SLOTS.map(name => <i key={name} className="tp-sky" data-sky={name} data-on={name === slot || undefined} />)}
      {STARS.map(([x, y], i) => <i key={i} className="tp-star" data-off={x > 50 === moon[0] > 50 || undefined} style={{ left: `${x}%`, top: `${y}%`, ['--s' as string]: i % 3 ? '3px' : '4px' }} />)}
      <i className="tp-hill" /><i className="tp-hill" /><img className="tp-cloud" src={scene('cloud')} alt="" />
      <img className="tp-light" data-off={night || undefined} src={scene(slot === 'noon' ? 'sun-cool' : 'sun')} alt="" style={at(sun, night)} /><img className="tp-light tp-moon" data-off={!night || undefined} src={scene('moon')} alt="" style={at(moon, !night)} /></div>
    <img className="tp-frame" src={scene(night ? 'window-night' : 'window-day')} width={800} height={597} alt="" /><span key={slot} className="tp-sill"><img src={`/today-picks/${SILL[slot]}.webp`} alt="" /></span></div>;
}

/* Mẫu màn hình khởi động 777 "Lỗ khoá", giữ ở Quản trị nội dung, mục Màn hình khởi động. App chưa dùng.
 * Nhìn qua lỗ khoá thấy căn phòng nhỏ. Ban ngày rèm mở, nắng vào phòng. Giao diện tối thì đèn bàn bật sáng. Hết phần mở đầu thì lao qua lỗ khoá vào app.
 * Phần mở đầu chạy hoàn toàn bằng CSS (app/launch-keyhole.css) nên đưa vào app được ngay: vẽ từ khung hình đầu, chưa cần chờ mã của app. Khi dùng thật thì thay LOOK bằng lúc app đã sẵn sàng, xem các bước ở đầu components/launch-designs.ts.
 * Mọi phần có chuyển động đều vẽ quanh gốc 0 0 của nhóm bọc nó, nên trình duyệt nào cũng xoay, co giãn đúng tâm. */
import { useEffect, useId, useRef } from 'react';
import { WORDMARK } from './brand-wordmark';
import { H, W, glide, part, type LaunchTheme } from './launch-kit';
import '../app/launch-keyhole.css';

const HOLE = 'M151.1 394.8A110 110 0 1 1 262.9 394.8L310 548C314 561 306 572 293 572H121C108 572 100 561 104 548Z';
/** Tâm phần tròn của lỗ khoá, chỗ lao tới; bán kính lọt lòng để tính phải phóng bao nhiêu lần thì phủ kín màn hình. */
const EYE = { x: 207, y: 300, radius: 108 };
/** Ngắm căn phòng bao lâu rồi mới lao vào, và lao trong bao lâu. Đơn vị: mili giây. */
const LOOK = 2400, RUSH = 820;
const RINGS = [907, 713, 570, 454, 356, 275, 207, 149];
const STARS = [[391.6, 61.3, 0.6], [27.1, 135.8, 0.75], [386.6, 395.5, 0.95], [163.5, 23.6, 0.95], [61.4, 43.2, 0.6]];
/** Dòng "Không gian của riêng bạn" vẽ sẵn thành nét, vì lúc mở app phông chữ có thể chưa tải xong. */
const NOTE = 'M1.3 0V-11.7H3.5V-6.4L8.1 -11.7H10.6L6.2 -6.6L10.9 0H8.4L4.8 -5.1L3.5 -3.6V0ZM11.9 0V-11.7H14V-7.6Q14.4 -8.3 15 -8.7Q15.7 -9 16.5 -9Q18 -9 18.8 -8.1Q19.5 -7.1 19.5 -5.7V0H17.4V-5.1Q17.4 -7.3 15.9 -7.3Q15 -7.3 14.5 -6.7Q14 -6.2 14 -5.1V0ZM25.3 0.2Q24 0.2 23 -0.4Q22 -0.9 21.5 -2Q20.9 -3 20.9 -4.4Q20.9 -5.8 21.5 -6.8Q22 -7.9 23 -8.4Q24 -9 25.3 -9Q26.6 -9 27.6 -8.4Q28.5 -7.9 29.1 -6.8Q29.6 -5.8 29.6 -4.4Q29.6 -3 29.1 -2Q28.5 -0.9 27.6 -0.4Q26.6 0.2 25.3 0.2ZM25.3 -1.5Q26.3 -1.5 26.8 -2.3Q27.4 -3 27.4 -4.4Q27.4 -5.8 26.8 -6.5Q26.3 -7.3 25.3 -7.3Q24.3 -7.3 23.7 -6.5Q23.1 -5.8 23.1 -4.4Q23.1 -3 23.7 -2.3Q24.3 -1.5 25.3 -1.5ZM22.7 -9.8 24.2 -12.2H26.3L27.9 -9.8H26.4L25.3 -11.3L24.2 -9.8ZM31.1 0V-8.8H33L33 -7.3Q33.4 -8.2 34.1 -8.6Q34.8 -9 35.7 -9Q37.1 -9 37.9 -8.1Q38.7 -7.1 38.7 -5.7V0H36.6V-5Q36.6 -6.1 36.2 -6.7Q35.9 -7.3 35 -7.3Q34.2 -7.3 33.7 -6.7Q33.2 -6.1 33.2 -5V0ZM44.4 2.7Q42.6 2.7 41.6 2Q40.7 1.3 40.4 0.2L42.5 0Q42.7 0.5 43.1 0.8Q43.5 1.1 44.4 1.1Q45.3 1.1 45.9 0.6Q46.4 0.2 46.4 -0.7V-1.8Q46.1 -1.2 45.4 -0.8Q44.7 -0.4 43.8 -0.4Q42.8 -0.4 41.9 -1Q41.1 -1.5 40.6 -2.5Q40.1 -3.4 40.1 -4.7Q40.1 -6 40.6 -6.9Q41.1 -7.9 41.9 -8.5Q42.7 -9 43.8 -9Q44.7 -9 45.4 -8.6Q46.1 -8.2 46.5 -7.4V-8.8H48.5V-0.8Q48.5 0.9 47.4 1.8Q46.2 2.7 44.4 2.7ZM44.3 -2.1Q45.3 -2.1 45.8 -2.8Q46.4 -3.5 46.4 -4.7Q46.4 -5.9 45.9 -6.6Q45.3 -7.4 44.3 -7.4Q43.4 -7.4 42.8 -6.6Q42.3 -5.9 42.3 -4.7Q42.3 -3.5 42.8 -2.8Q43.4 -2.1 44.3 -2.1ZM58.2 2.7Q56.4 2.7 55.4 2Q54.5 1.3 54.2 0.2L56.3 0Q56.5 0.5 56.9 0.8Q57.3 1.1 58.2 1.1Q59.1 1.1 59.7 0.6Q60.2 0.2 60.2 -0.7V-1.8Q59.9 -1.2 59.2 -0.8Q58.5 -0.4 57.6 -0.4Q56.5 -0.4 55.7 -1Q54.8 -1.5 54.4 -2.5Q53.9 -3.4 53.9 -4.7Q53.9 -6 54.4 -6.9Q54.8 -7.9 55.7 -8.5Q56.5 -9 57.6 -9Q58.5 -9 59.2 -8.6Q59.9 -8.2 60.3 -7.4V-8.8H62.3V-0.8Q62.3 0.9 61.2 1.8Q60 2.7 58.2 2.7ZM58.1 -2.1Q59.1 -2.1 59.6 -2.8Q60.2 -3.5 60.2 -4.7Q60.2 -5.9 59.7 -6.6Q59.1 -7.4 58.1 -7.4Q57.2 -7.4 56.6 -6.6Q56.1 -5.9 56.1 -4.7Q56.1 -3.5 56.6 -2.8Q57.2 -2.1 58.1 -2.1ZM64.3 0V-8.8H66.4V0ZM64.3 -10V-11.9H66.4V-10ZM71 0.2Q69.6 0.2 68.7 -0.4Q67.9 -1.1 67.9 -2.2Q67.9 -3.3 68.6 -4Q69.3 -4.6 70.8 -4.9L73.7 -5.5Q73.7 -7.4 72 -7.4Q71.2 -7.4 70.8 -7Q70.3 -6.7 70.2 -6L68 -6.1Q68.3 -7.5 69.3 -8.2Q70.3 -9 72 -9Q73.9 -9 74.8 -8.1Q75.8 -7.1 75.8 -5.3V-2.1Q75.8 -1.8 75.9 -1.7Q76 -1.5 76.3 -1.5H76.6V0Q76.3 0.1 75.8 0.1Q75.1 0.1 74.6 -0.2Q74.1 -0.5 74 -1.3V-1.4Q73.6 -0.7 72.8 -0.2Q72 0.2 71 0.2ZM71.4 -1.3Q72.4 -1.3 73.1 -1.9Q73.7 -2.6 73.7 -3.6V-4.1L71.4 -3.6Q70.7 -3.4 70.4 -3.2Q70.1 -2.9 70.1 -2.4Q70.1 -1.3 71.4 -1.3ZM77.8 0V-8.8H79.7L79.7 -7.3Q80.1 -8.2 80.8 -8.6Q81.5 -9 82.4 -9Q83.8 -9 84.6 -8.1Q85.4 -7.1 85.4 -5.7V0H83.3V-5Q83.3 -6.1 82.9 -6.7Q82.6 -7.3 81.7 -7.3Q80.9 -7.3 80.4 -6.7Q79.9 -6.1 79.9 -5V0ZM95.1 0.2Q93.8 0.2 92.8 -0.4Q91.8 -0.9 91.3 -2Q90.7 -3 90.7 -4.4Q90.7 -5.8 91.3 -6.8Q91.8 -7.9 92.8 -8.4Q93.8 -9 95.1 -9Q96.8 -9 97.9 -8.1Q99 -7.3 99.2 -5.7L97 -5.6Q96.9 -6.4 96.4 -6.9Q95.8 -7.3 95.1 -7.3Q94 -7.3 93.5 -6.5Q92.9 -5.8 92.9 -4.4Q92.9 -3 93.5 -2.3Q94 -1.5 95.1 -1.5Q95.8 -1.5 96.4 -2Q96.9 -2.4 97 -3.3L99.2 -3.3Q99 -1.7 97.9 -0.7Q96.8 0.2 95.1 0.2ZM103.4 0.2Q102 0.2 101.3 -0.7Q100.5 -1.6 100.5 -3.1V-8.8H102.6V-3.7Q102.6 -2.5 103 -2Q103.3 -1.5 104.1 -1.5Q104.9 -1.5 105.4 -2.1Q105.9 -2.7 105.9 -3.7V-8.8H108V0H106.1L106 -1.4Q105.4 0.2 103.4 0.2ZM104.8 -9.7H103.5Q103.8 -10 104 -10.3Q104.2 -10.6 104.2 -10.9Q104.2 -11.1 104.1 -11.3Q104 -11.4 103.6 -11.4Q103.2 -11.4 102.8 -11.3V-12.4Q103 -12.5 103.3 -12.5Q103.6 -12.6 104 -12.6Q104.8 -12.6 105.2 -12.2Q105.6 -11.9 105.6 -11.2Q105.6 -10.7 105.3 -10.3Q105.1 -9.9 104.8 -9.7ZM112.7 0.2Q111.3 0.2 110.5 -0.4Q109.7 -1.1 109.7 -2.2Q109.7 -3.3 110.4 -4Q111.1 -4.6 112.5 -4.9L115.5 -5.5Q115.5 -7.4 113.8 -7.4Q113 -7.4 112.5 -7Q112.1 -6.7 112 -6L109.8 -6.1Q110.1 -7.5 111.1 -8.2Q112.1 -9 113.8 -9Q115.6 -9 116.6 -8.1Q117.6 -7.1 117.6 -5.3V-2.1Q117.6 -1.8 117.7 -1.7Q117.8 -1.5 118.1 -1.5H118.3V0Q118.1 0.1 117.6 0.1Q116.9 0.1 116.4 -0.2Q115.9 -0.5 115.7 -1.3V-1.4Q115.4 -0.7 114.6 -0.2Q113.8 0.2 112.7 0.2ZM113.2 -1.3Q114.2 -1.3 114.8 -1.9Q115.5 -2.6 115.5 -3.6V-4.1L113.2 -3.6Q112.5 -3.4 112.2 -3.2Q111.9 -2.9 111.9 -2.4Q111.9 -1.3 113.2 -1.3ZM123.3 0V-8.8H125.3L125.3 -7.1Q125.6 -8 126.1 -8.4Q126.6 -8.8 127.4 -8.8H128.3V-7H127.4Q126.4 -7 125.9 -6.5Q125.4 -6.1 125.4 -5.1V0ZM129.5 0V-8.8H131.6V0ZM129.4 -10V-11.9H131.6V-10ZM137.4 0.2Q136.1 0.2 135.1 -0.4Q134.1 -0.9 133.6 -2Q133.1 -3 133.1 -4.4Q133.1 -5.8 133.6 -6.8Q134.1 -7.9 135.1 -8.4Q136 -9 137.3 -9Q138.6 -9 139.5 -8.4Q140.5 -7.9 141 -6.8Q141.5 -5.8 141.5 -4.3V-3.8H135.3Q135.3 -2.7 135.9 -2.1Q136.5 -1.5 137.4 -1.5Q138.8 -1.5 139.2 -2.7L141.4 -2.6Q141 -1.3 140 -0.5Q138.9 0.2 137.4 0.2ZM135.3 -5.2H139.3Q139.2 -6.3 138.7 -6.8Q138.2 -7.3 137.3 -7.3Q136.5 -7.3 135.9 -6.8Q135.4 -6.3 135.3 -5.2ZM134.8 -9.8 136.3 -12.2H138.5L140 -9.8H138.5L137.4 -11.2L136.3 -9.8ZM143 0V-8.8H144.9L145 -7.3Q145.3 -8.2 146 -8.6Q146.7 -9 147.6 -9Q149 -9 149.8 -8.1Q150.6 -7.1 150.6 -5.7V0H148.5V-5Q148.5 -6.1 148.1 -6.7Q147.8 -7.3 146.9 -7.3Q146.1 -7.3 145.6 -6.7Q145.1 -6.1 145.1 -5V0ZM156.3 2.7Q154.6 2.7 153.6 2Q152.6 1.3 152.3 0.2L154.5 0Q154.6 0.5 155 0.8Q155.4 1.1 156.3 1.1Q157.3 1.1 157.8 0.6Q158.3 0.2 158.3 -0.7V-1.8Q158 -1.2 157.3 -0.8Q156.6 -0.4 155.8 -0.4Q154.7 -0.4 153.8 -1Q153 -1.5 152.5 -2.5Q152 -3.4 152 -4.7Q152 -6 152.5 -6.9Q153 -7.9 153.8 -8.5Q154.6 -9 155.7 -9Q156.7 -9 157.4 -8.6Q158.1 -8.2 158.4 -7.4V-8.8H160.4V-0.8Q160.4 0.9 159.3 1.8Q158.2 2.7 156.3 2.7ZM156.3 -2.1Q157.2 -2.1 157.8 -2.8Q158.3 -3.5 158.3 -4.7Q158.4 -5.9 157.8 -6.6Q157.2 -7.4 156.3 -7.4Q155.3 -7.4 154.7 -6.6Q154.2 -5.9 154.2 -4.7Q154.2 -3.5 154.8 -2.8Q155.3 -2.1 156.3 -2.1ZM171.1 0.2Q170.1 0.2 169.4 -0.2Q168.7 -0.6 168.4 -1.3L168.3 0H166.3V-11.7H168.4V-7.6Q168.8 -8.2 169.5 -8.6Q170.1 -9 171.1 -9Q172.2 -9 173 -8.4Q173.9 -7.9 174.3 -6.8Q174.8 -5.8 174.8 -4.4Q174.8 -3 174.3 -2Q173.9 -0.9 173 -0.4Q172.2 0.2 171.1 0.2ZM170.6 -1.5Q171.5 -1.5 172 -2.3Q172.6 -3.1 172.6 -4.4Q172.6 -5.8 172 -6.5Q171.5 -7.3 170.6 -7.3Q169.6 -7.3 169 -6.5Q168.4 -5.8 168.4 -4.4Q168.4 -3.1 169 -2.3Q169.6 -1.5 170.6 -1.5ZM178.9 0.2Q177.5 0.2 176.7 -0.4Q175.9 -1.1 175.9 -2.2Q175.9 -3.3 176.6 -4Q177.3 -4.6 178.7 -4.9L181.6 -5.5Q181.6 -7.4 179.9 -7.4Q179.2 -7.4 178.7 -7Q178.3 -6.7 178.2 -6L176 -6.1Q176.3 -7.5 177.3 -8.2Q178.3 -9 179.9 -9Q181.8 -9 182.8 -8.1Q183.8 -7.1 183.8 -5.3V-2.1Q183.8 -1.8 183.9 -1.7Q184 -1.5 184.3 -1.5H184.5V0Q184.3 0.1 183.8 0.1Q183.1 0.1 182.6 -0.2Q182.1 -0.5 181.9 -1.3V-1.4Q181.6 -0.7 180.8 -0.2Q180 0.2 178.9 0.2ZM179.4 -1.3Q180.4 -1.3 181 -1.9Q181.6 -2.6 181.6 -3.6V-4.1L179.4 -3.6Q178.7 -3.4 178.4 -3.2Q178.1 -2.9 178.1 -2.4Q178.1 -1.3 179.4 -1.3ZM178.9 2.5V0.8H180.8V2.5ZM185.7 0V-8.8H187.7L187.7 -7.3Q188.1 -8.2 188.8 -8.6Q189.5 -9 190.3 -9Q191.8 -9 192.6 -8.1Q193.3 -7.1 193.3 -5.7V0H191.2V-5Q191.2 -6.1 190.9 -6.7Q190.6 -7.3 189.7 -7.3Q188.8 -7.3 188.3 -6.7Q187.9 -6.1 187.9 -5V0Z';

/** play: chạy từ đầu tới lúc vào app. Không thì đứng ở trạng thái sau cùng của căn phòng. */
export function LaunchKeyhole({ theme, play, onEnd }: { theme: LaunchTheme; play: boolean; onEnd?: () => void }) {
  const art = useRef<SVGSVGElement>(null), key = useId().replace(/[^\w-]/g, ''), id = (name: string) => `lk-${key}-${name}`, url = (name: string) => `url(#${id(name)})`;
  useEffect(() => {
    const sheet = art.current, inside = sheet?.querySelector<SVGGElement>('.lk-inside'), veil = sheet?.querySelector<SVGRectElement>('.lk-veil');
    if (!play || !sheet || !inside || !veil) return;
    const close = W / (Math.hypot(W, H) / 2 / EYE.radius); let frame = 0, begin = 0;
    const step = (now: number) => {
      begin ||= now; const x = Math.min(1, (now - begin) / RUSH), wide = W * (close / W) ** glide(x), rest = (wide - close) / (W - close), high = wide * H / W;
      sheet.setAttribute('viewBox', [EYE.x + (W / 2 - EYE.x) * rest - wide / 2, EYE.y + (H / 2 - EYE.y) * rest - high / 2, wide, high].map(value => value.toFixed(3)).join(' '));
      // Ánh sáng tràn kín căn phòng trước, rồi mới nhạt đi để lộ app, nên đồ đạc không chồng lên màn hình của app.
      veil.style.opacity = String(part(x, .16, .38)); inside.style.opacity = String((1 - part(x, .4, .68)) ** 1.6); sheet.style.opacity = String(1 - part(x, .6, .86));
      if (x < 1) frame = requestAnimationFrame(step); else onEnd?.();
    };
    const timer = setTimeout(() => { frame = requestAnimationFrame(step); }, LOOK);
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [play, onEnd]);
  return <svg ref={art} className="lk" data-theme={theme} data-still={play ? undefined : true} viewBox={`0 0 ${W} ${H}`}>
    <defs>
      <clipPath id={id("hole")}><path d={HOLE}/></clipPath>
      <clipPath id={id("wall")}><path clipRule="evenodd" d={'M-1200-1200H1614V2100H-1200Z' + HOLE}/></clipPath>
      <clipPath id={id("pane")}><rect x="160" y="220" width="94" height="110" rx="4"/></clipPath>
      <clipPath id={id("screen")}><rect x="187" y="409" width="42" height="24" rx="3"/></clipPath>
      <linearGradient id={id("sky")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky-1)"/><stop offset="1" stopColor="var(--sky-2)"/></linearGradient>
      <radialGradient id={id("light")} gradientUnits="userSpaceOnUse" cx="246" cy="404" r="230"><stop offset="0" stopColor="#ffe9a0"/><stop offset=".22" stopColor="#ffcb4a" stopOpacity=".85"/><stop offset=".6" stopColor="#e09a24" stopOpacity=".3"/><stop offset="1" stopColor="#5a3608" stopOpacity=".55"/></radialGradient>
      <radialGradient id={id("spill")} gradientUnits="userSpaceOnUse" cx="207" cy="360" r="250"><stop offset="0" stopColor="#ff9a34" stopOpacity=".4"/><stop offset=".45" stopColor="#ff9a34" stopOpacity=".24"/><stop offset="1" stopColor="#ff9a34" stopOpacity="0"/></radialGradient>
    </defs>

    <g className="lk-inside" clipPath={url("hole")}>
      <rect x="90" y="180" width="234" height="400" fill="var(--room)"/>
      <rect className="is-night" x="90" y="180" width="234" height="400" fill={url("light")}/>
      <rect x="152" y="212" width="110" height="126" rx="10" fill="var(--frame)"/>
      <rect x="160" y="220" width="94" height="110" rx="4" fill={url("sky")}/>
      <g clipPath={url("pane")}>
        <g className="is-day lk-sun"><circle cx="226" cy="298" r="34" fill="#fff6cf"/><circle cx="226" cy="298" r="23" fill="#ffd12a"/></g>
        <g className="is-night"><path d="M239 238.6A13 13 0 1 1 222.4 257 11 11 0 0 0 239 238.6Z" fill="#fff1c0"/><path className="lk-twinkle" d="M176 242h.01M184 280h.01" stroke="#fff" strokeWidth="3" strokeLinecap="round"/><path className="lk-twinkle is-late" d="M194 258h.01M206 236h.01" stroke="#ffe9ae" strokeWidth="2.6" strokeLinecap="round"/></g>
        <path d="M160 306H176V296H190V312H206V302H220V316H240V300H254V330H160Z" fill="var(--city)"/>
        <path className="is-night" d="M180 301h4v4h-4zM224 321h4v4h-4zM244 306h4v4h-4zM168 314h4v4h-4z" fill="#ffd34d"/>
      </g>
      <path d="M207 220V330M160 275H254" stroke="var(--frame)" strokeWidth="6"/><rect x="144" y="334" width="126" height="9" rx="4.5" fill="var(--frame)"/>
      <g transform="translate(134 204)"><path className="lk-drape" d="M0 0H38C36 46 22 82 0 102Z" fill="var(--drape)"/></g>
      <g transform="translate(280 204)"><path className="lk-drape" d="M0 0H-38C-36 46-22 82 0 102Z" fill="var(--drape)"/></g>
      <rect x="126" y="200" width="162" height="7" rx="3.5" fill="var(--wood-2)"/>
      <path className="is-day lk-beam" d="M170 343H244L286 572H140Z" fill="#fffdf0"/>

      <rect x="90" y="522" width="234" height="60" fill="var(--floor)"/>
      <rect x="124" y="438" width="166" height="10" rx="4" fill="var(--wood)"/><path d="M144 448L136 532M270 448L278 532" stroke="var(--wood-2)" strokeWidth="7" strokeLinecap="round"/>
      <rect x="183" y="405" width="50" height="32" rx="5" fill="var(--laptop)"/><rect x="187" y="409" width="42" height="24" rx="3" fill="var(--screen)"/>
      <g clipPath={url("screen")}><rect x="194" y="419.4" width="28" height="3.4" rx="1.7" fill="var(--track)"/><g transform="translate(187 419.4)"><rect className="lk-load" width="13" height="3.4" rx="1.7" fill="var(--bar)"/></g></g>
      <rect x="176" y="434" width="64" height="5" rx="2.5" fill="var(--laptop-2)"/>
      <path d="M156 438L158 417H174L172 438Z" fill="var(--pot)"/>
      <g transform="translate(165.5 418)"><g className="lk-leaf"><path d="M0 0C-5-10-9-13-13-14C-12-6-7 0 0 0ZM1 0C1-15 6-22 12-26C14-14 9-4 1 0Z" fill="var(--leaf)"/><path d="M0 0C-3-12-2-20-3-27C-9-20-7-7 0 0Z" fill="var(--leaf-2)"/></g></g>
      <path d="M246 437H264M255 437L250 414" stroke="var(--arm)" strokeWidth="3.6" strokeLinecap="round"/><path d="M238 414L244 397H258L264 414Z" fill="var(--lamp)"/>
      <ellipse cx="207" cy="548" rx="62" ry="12" fill="var(--rug)"/>
      <g transform="translate(205 553)">
        <g className="lk-cat"><path d="M-27 0C-34-15-19-31 4-31C25-31 37-17 35-4C34 1 29 2 23 2H-19C-24 2-26 2-27 0Z" fill="var(--cat)"/><path d="M9-30.7C24-29 35.4-18 35.2-5C25-6 11-14 9-30.7Z" fill="#ff9d57"/></g>
        <path d="M33-5C35 4 18 5.4-1 2.6" fill="none" stroke="#f08a45" strokeWidth="7" strokeLinecap="round"/><path d="M6 3.4L-1 2.6" stroke="var(--cat)" strokeWidth="7" strokeLinecap="round"/>
        <path d="M-37-9C-37-14-36.4-21-35.4-24.6C-32.6-24.4-30-22-28.4-20.4C-26-21-22.6-21-20.2-20.4C-18.4-22-15.8-24.4-13-24.6C-12-21-11.4-14-11.4-9C-11.4-1.6-17 2.6-24.2 2.6C-31.4 2.6-37-1.6-37-9Z" fill="var(--cat)" stroke="var(--cat-line)" strokeWidth="1"/><path d="M-14-22C-12.6-19-12.2-15-12-12C-14.6-13.6-17.4-17-18.4-19.8C-17-21-15.6-22-14-22Z" fill="#ff9d57"/>
        <path d="M-31.4-8.6q2.4 2.6 4.8 0M-21.8-8.6q2.4 2.6 4.8 0" stroke="#15181f" strokeWidth="1.5" fill="none" strokeLinecap="round"/><path d="M-25.4-5h2.4l-1.2 1.4z" fill="#ff7a5c" stroke="#ff7a5c" strokeWidth=".8" strokeLinejoin="round"/>
        <g fill="none" stroke="var(--wood-2)" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><g transform="translate(-14 -31)"><path className="lk-snore" d="M0 0H5L0 6H5"/></g><g transform="translate(-6 -40)"><path className="lk-snore is-late" d="M0 0H6.4L0 7.6H6.4"/></g></g>
      </g>
      <rect className="lk-shade" x="90" y="180" width="234" height="400" fill="var(--shade)"/>
      <rect className="lk-veil" x="90" y="180" width="234" height="400" fill="var(--veil)"/>
    </g>

    <g clipPath={url("wall")}>
      <rect x="-1200" y="-1200" width="2814" height="3300" fill="var(--ring-8)"/>
      {RINGS.map((r, i) => <circle key={r} cx="207" cy="300" r={r} fill={`var(--ring-${7 - i})`}/>)}
      <g className="is-night">
        <path d="M71 110.5h.01M277.9 68.1h.01M345 72.2h.01M351.2 753.8h.01M325.3 159.5h.01M385.4 9.1h.01M221.7 838.5h.01M289.8 878.7h.01M392.3 516h.01M226.8 666.9h.01M63.3 134.9h.01M367.2 759.4h.01M92.2 629.8h.01M63.8 850.5h.01M269.5 98.8h.01M44.2 508.2h.01M411.7 353.7h.01M346.3 11.2h.01M17.9 417.4h.01M264.8 29h.01" stroke="#dbe5ff" strokeOpacity=".62" strokeWidth="1.4" strokeLinecap="round"/><path d="M277.9 135.1h.01M28 651.8h.01M15.1 391.9h.01M122.1 151.3h.01M382 104.2h.01M23 472.7h.01M10.3 528.4h.01M71.5 177.3h.01M136 863.4h.01M50.8 701.3h.01M280.6 856h.01M229.9 65.7h.01" stroke="#fff" strokeOpacity=".7" strokeWidth="2.2" strokeLinecap="round"/><path d="M74.4 83.1h.01M11.8 3.8h.01M344.5 207.1h.01M63.6 808.9h.01M373.6 332.9h.01M213.9 139.7h.01M197.1 4.8h.01M101.1 104.6h.01M215.4 895.2h.01M329.7 12.1h.01M33.9 422.6h.01M48.7 834.4h.01M328.2 638.9h.01M50.7 796.4h.01M382.4 566.9h.01M48.7 102.1h.01" stroke="#ffe9ae" strokeOpacity=".7" strokeWidth="1.6" strokeLinecap="round"/>
        {STARS.map(([x, y, size], i) => <g key={x} transform={`translate(${x} ${y}) scale(${size})`}><path className={`lk-twinkle${i % 2 ? ' is-late' : ''}`} d="M0-9C.8-2.4 2.4-.8 9 0 2.4.8.8 2.4 0 9-.8 2.4-2.4.8-9 0-2.4-.8-.8-2.4 0-9Z" fill="#ffe9ae"/></g>)}
        <rect className="lk-spill" x="-60" y="90" width="534" height="540" fill={url("spill")}/>
      </g>
      <g transform="translate(207 300)" fill="none" stroke="var(--wave)"><circle className="lk-wave" r="120" strokeWidth="3"/><circle className="lk-wave is-late" r="120" strokeWidth="3"/></g>
      <path className="lk-edge" d={HOLE} fill="none" stroke="var(--edge)" strokeWidth="var(--edge-width)" strokeLinejoin="round"/>
      <path d={WORDMARK} transform="translate(97 690) scale(.54686)" fill="var(--ink)"/>
      <path className="lk-note" d={NOTE} transform="translate(109.8 790)" fill="var(--note)"/>
    </g>
  </svg>;
}

/* Bức tường phía sau thẻ chìa khoá ở đầu trang Đăng nhập, theo mẫu 658 "Kệ sách và mèo": vòng sáng, ba khung tranh, kệ, sách, mèo và chậu cây, vẽ phẳng.
 * Nét vẽ nằm sẵn trong mã nên hiện ngay cùng trang, không phải tải ảnh. Số đo là điểm màn hình trên trang rộng 414 điểm, neo theo mép phải như thẻ chìa khoá;
 * chỗ đứng trên máy hẹp hơn đặt trong app/account-pages.css. Chỉ để trang trí nên trình đọc màn hình bỏ qua. */
import type { ReactNode } from 'react';

const PAPER = '#fffbec', FUR = '#3b2c46';
/** Mặt kệ nằm ở điểm 210, sát trên tấm trắng (điểm 218). */
const SHELF = 210;
const BOOKS = [
  { x: 186, w: 7, h: 27, cover: '#ff8c73', band: '#fff1d0' },
  { x: 193.6, w: 6, h: 32, cover: '#4fb3a2', band: '#eaf8f2' },
  { x: 200.2, w: 8, h: 24, cover: '#ffc12a', band: '#fff6d6' },
  { x: 210, w: 6, h: 30, cover: '#6c8fd6', band: '#e8f0ff', lean: 12 },
];
const LEAVES = [[-72, .9, '#4e9a62'], [72, .9, '#4e9a62'], [-44, 1, '#6cbf7e'], [44, 1, '#6cbf7e'], [-16, 1.1, '#4e9a62'], [16, 1.1, '#7ccb8e']] as const;

function Frame({ x, y, w, h, wood, children }: { x: number; y: number; w: number; h: number; wood: string; children: ReactNode }) {
  return <g><rect x={x} y={y} width={w} height={h} rx={2} fill={wood}/><rect x={x + 3.4} y={y + 3.4} width={w - 6.8} height={h - 6.8} rx={1} fill={PAPER}/>{children}</g>;
}

export function HeroWall() {
  return <div className="hero-wall" aria-hidden="true"><svg viewBox="0 0 414 236" width={414} height={236}>
    <g className="hero-frames">
      <circle cx={318} cy={110} r={104} fill="#fff3d0" opacity={.72}/>
      <Frame x={216} y={62} w={34} h={42} wood="#c98a4b"><path fill="#7cc28a" d="M221 96V88C225 80 230 84 233 80C236 76 240 82 245 86V96Z"/><circle cx={239} cy={74} r={4} fill="#ff9f3a"/></Frame>
      <Frame x={380} y={40} w={30} h={30} wood="#4fb3a2"><path fill="#ff7a6b" d="M395 60C388 55 390 48.6 393 49C394.2 49.2 395 50.4 395 51.4C395 50.4 395.8 49.2 397 49C400 48.6 402 55 395 60Z"/></Frame>
      <Frame x={384} y={80} w={40} h={30} wood="#ff8c73"><path fill="#7fc4e8" d="M388 106V100L396 92L402 98L408 90L420 101V106Z"/></Frame>
    </g>
    <g className="hero-shelf">
      <rect x={178} y={SHELF} width={260} height={7} rx={2} fill={PAPER}/><rect x={178} y={SHELF + 6} width={260} height={2.6} fill="#e09a3a"/>
      <rect x={380} y={188} width={26} height={22} rx={4} fill="#e8734a"/><rect x={378} y={185} width={30} height={6} rx={2} fill="#f2895e"/>
      {LEAVES.map(([turn, size, green]) => <path key={turn} fill={green} d="M0 0C-8 -8 -8 -24 0 -34C8 -24 8 -8 0 0Z" transform={`translate(393 187) rotate(${turn}) scale(${size})`}/>)}
    </g>
    <g className="hero-nook">
      {BOOKS.map(({ x, w, h, cover, band, lean }) => <g key={x} transform={lean ? `rotate(${lean} ${x + w} ${SHELF})` : undefined}><rect x={x} y={SHELF - h} width={w} height={h} rx={1.2} fill={cover}/><path fill={band} d={`M${x} ${SHELF - h + 5}h${w}v2.4h${-w}zM${x} ${SHELF - 9}h${w}v2.4h${-w}z`}/></g>)}
      <g transform={`translate(243 ${SHELF}) scale(.98)`}>
        <path fill={FUR} d="M-15 0C-19 -14 -13 -27 -7 -31C-12 -36 -12 -44 -10 -50L-4.6 -45.6H4.6L10 -50C12 -44 12 -36 7 -31C13 -27 19 -14 15 0Z"/>
        <path fill="none" stroke={FUR} strokeWidth={4.4} strokeLinecap="round" d="M13 -2C21 1 23 8.6 18 12.6C14.6 15.2 10.8 13.4 11.8 10.4"/>
        {[-4.4, 4.4].map(x => <g key={x}><ellipse cx={x} cy={-38.6} rx={1.9} ry={2.4} fill="#ffd84a"/><ellipse cx={x} cy={-38.6} rx={.7} ry={2} fill="#1e1428"/></g>)}
        <path fill="#ff9fa8" d="M-1.4 -34.6H1.4L0 -33Z"/><path fill="none" stroke="#57456a" strokeWidth={1.2} strokeLinecap="round" d="M-6 0V-9M6 0V-9"/>
        <rect x={-7.4} y={-31.6} width={14.8} height={2.8} rx={1.3} fill="#ff7a6b"/><circle cy={-28.4} r={1.8} fill="#ffd23a"/>
      </g>
    </g>
  </svg></div>;
}

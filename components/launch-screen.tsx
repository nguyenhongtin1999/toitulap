'use client';
/* Màn hình khởi động "Nắng dâng đầy chữ" (mẫu 850): phủ lên app từ khung hình đầu tiên. Màu dâng dần trong tên app theo lúc tải; đầy thì tràn ra,
 * ba lớp màu rút lên theo sóng để lộ app, còn tên app bay về đúng chỗ của logo ở đầu trang.
 * Phần mở đầu và lúc chờ chạy hoàn toàn bằng CSS nên hiện và chuyển động ngay khi trang vừa về, chưa cần chờ mã của app. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { announceAppShown, endLaunchTint, wakeLaunchGuard } from '../lib/launch-theme';
import { WORDMARK } from './brand-wordmark';

/** Tên app rộng 292 điểm trên mọi máy (máy nhỏ nhất còn chừa 14 điểm mỗi bên). */
const WIDTH = 292, UNIT = WIDTH / 402.3, HEIGHT = 100 * UNIT;
const strokes = WORDMARK.split('M').slice(1).map(stroke => `M${stroke}`);
/** Mười hai mảnh của tên app, trái sang phải: chữ kèm ruột chữ, hai chiếc mũ và hai dấu nặng. */
export const LAUNCH_PIECES = [[0], [1, 2], [3], [4], [5], [6], [7], [8], [9, 10], [12], [11], [13, 14]].map(parts => parts.map(part => strokes[part]).join(''));
const HATS = [2, 9];
/** Tâm của từng mảnh, để mảnh nảy ra từ chính giữa nó. Dấu nặng (a) là vòng tròn bắt đầu từ mép trái. */
const CENTRES = LAUNCH_PIECES.map(shape => {
  const values = shape.match(/-?[\d.]+/g)!.map(Number), across = shape.includes('a') ? [values[0], values[0] + 2 * values[2]] : values.filter((_, i) => !(i % 2)), down = shape.includes('a') ? [values[1]] : values.filter((_, i) => i % 2);
  return [across, down].map(side => `${((Math.min(...side) + Math.max(...side)) / 2 * UNIT).toFixed(1)}px`).join(' ');
});
/** Khuôn cắt theo đúng nét chữ, tính sẵn ra điểm ảnh vì CSS không co giãn được khuôn. Nét tròn (a) có ba số giữa là góc và cờ nên giữ nguyên. */
export const LAUNCH_MOULD = `path("${WORDMARK.replace(/([A-Za-z])([^A-Za-z]*)/g, (_, kind: string, rest: string) => kind + (rest.match(/-?[\d.]+/g) ?? []).map((value, i) => kind === 'a' && i % 7 > 1 && i % 7 < 5 ? value : +(Number(value) * UNIT).toFixed(2)).join(' '))}")`;
/** Mép sóng: đường cong đều, nối đầu với cuối để trôi mãi không thấy chỗ nối. */
const ripple = (length: number, height: number, level: number, count: number) => `Q${length / 4} ${level - 2 * height} ${length / 2} ${level}${Array.from({ length: count * 2 - 1 }, (_, i) => `T${(i + 2) * length / 2} ${level}`).join('')}`;
const LIQUID = [`M0 0${ripple(97, 3.8, 0, 5)}V130H0Z`, `M0 0${ripple(114, 3.4, 0, 4)}V130H0Z`];
const EDGE = `M0 0V28${ripple(414, 26, 28, 6)}V0Z`;
const BUBBLES = [[14, 5, 0, 1.5], [58, 3.6, .7, 1.9], [97, 5.4, .3, 1.7], [140, 3.2, 1.1, 1.4], [178, 4.6, .5, 2], [221, 5.2, .15, 1.6], [262, 3.8, .9, 1.8]];
/** Giọt nắng văng lên khi chữ đầy: chỗ bắt đầu, đi ngang, bật lên (điểm ảnh), cỡ. */
const DROPS = Array.from({ length: 18 }, (_, i) => { const wild = (seed: number) => { const value = Math.sin((i + 1) * seed) * 43758.5453; return value - Math.floor(value); }; return { left: 10 + i * 16 + wild(3.7) * 7, drift: -46 + wild(5.3) * 92, jump: 34 + wild(8.1) * 62, size: 3.6 + wild(2.9) * 6 }; });

/** Mở đầu chạy ít nhất chừng này rồi mới đi tiếp (mở lại sau khi đổi tài khoản thì nhanh hơn). Lâu hơn SLOW mới coi là mạng chậm. CLOSE: chờ bảng báo lùi xuống. Đơn vị: mili giây. */
const SHOW = 1050, AGAIN = 520, SLOW = 6000, CLOSE = 460;
/** Đoạn kết, tính từ lúc app đã sẵn sàng: đầy chữ, tràn ra, ba lớp màu rút lên, tên app bay về đầu trang. */
const FILL = 320, BURST = 270, CURTAIN = 550, FLY = CURTAIN + 260, FLIGHT = 680;
/** Chỗ của nét chữ bên trong ảnh logo ở đầu trang, tính theo bề rộng và bề cao của ảnh. */
const ARTWORK = { light: { left: .01306, top: .12917, width: .97965 }, dark: { left: .01319, top: .13042, width: .98097 } };
const wantsCalm = () => { const { launch, reduceMotion } = document.documentElement.dataset; return reduceMotion === 'true' || !!launch?.includes('calm') || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; };

/** Logo đang hiện trên cùng của màn hình vừa mở (đầu trang, màn hình khoá hoặc trang chào mừng). Bị trang khác che thì coi như không có. */
function landing() {
  const theme = document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
  for (const mark of document.querySelectorAll<HTMLImageElement | SVGSVGElement>(`.app-utility-logo-${theme} img,.auth-logo`)) {
    const box = mark.getBoundingClientRect(), image = 'complete' in mark ? mark : null;
    if (box.width < 40 || box.width > 420 || image && !(image.complete && image.naturalWidth)) continue;
    const above = document.elementsFromPoint?.(box.left + box.width / 2, box.top + box.height / 2).find(node => !node.closest('.launch'));
    // Trang Đăng nhập dùng chính nét chữ này một màu, nên chỉ cần bay tới; đầu trang app dùng ảnh logo có màu chuyển.
    if (above && (above.contains(mark) || mark.contains(above))) return { mark, image, box, hidden: mark.closest<HTMLElement>('.app-utility-wordmark') ?? mark, art: image ? ARTWORK[theme] : { left: 0, top: 0, width: 1 } };
  }
  return null;
}

function Wave({ shape, width, className }: { shape: string; width: number; className: string }) {
  return <svg className={className} width={width} height="130" viewBox={`0 0 ${width} 130`}><path d={shape}/></svg>;
}
function Sheet({ className }: { className: string }) {
  return <i className={`launch-sheet ${className}`}><svg width="2484" height="56" viewBox="0 0 2484 56"><path d={EDGE}/></svg></i>;
}
/** Mỗi mảnh là một lớp riêng để máy tự chạy chuyển động, không khựng khi trang đang bận mở mã của app. */
function Letter({ className, shape, style }: { className: string; shape: string; style?: CSSProperties }) {
  return <svg className={className} viewBox="0 0 402.3 100" style={style}><path d={shape}/></svg>;
}
function Name() {
  return <div className="launch-name" style={{ width: WIDTH, height: HEIGHT }}><div className="launch-across"><div className="launch-up"><div className="launch-beat">
    {LAUNCH_PIECES.map((shape, i) => <Letter key={i} className="launch-ghost" shape={shape} style={{ transformOrigin: CENTRES[i], animationDelay: `${20 + i * 26}ms` }}/>)}
    <div className="launch-ink" style={{ clipPath: LAUNCH_MOULD }}><div className="launch-rise">
      <Wave className="launch-wave is-sun" shape={LIQUID[0]} width={485}/><Wave className="launch-wave" shape={LIQUID[1]} width={456}/>
      {BUBBLES.map(([left, size, delay, time]) => <b key={left} style={{ left, width: size, height: size, animationDelay: `${delay}s`, animationDuration: `${time}s` }}/>)}
    </div></div>
    <Letter className="launch-solid" shape={LAUNCH_PIECES.filter((_, i) => !HATS.includes(i)).join('')}/>{HATS.map(i => <Letter key={i} className="launch-solid launch-hat" shape={LAUNCH_PIECES[i]} style={{ transformOrigin: CENTRES[i] }}/>)}
    {DROPS.map((drop, i) => <i key={i} className="launch-drop" style={{ left: +drop.left.toFixed(1), '--size': `${drop.size.toFixed(1)}px` } as CSSProperties}/>)}
  </div></div></div></div>;
}

export function LaunchScreen({ waiting, error, onRetry, onGuest }: { waiting: boolean; error: string; onRetry: () => Promise<unknown>; onGuest: () => void }) {
  const [phase, setPhase] = useState<'show' | 'leave' | 'gone'>('show'), [round, setRound] = useState(0), [slow, setSlow] = useState(false), [retrying, setRetrying] = useState(false);
  // Bảng báo mạng chậm hoặc lỗi. Hết lỗi thì bảng giữ nguyên chữ và lùi xuống, chứ không biến mất đột ngột.
  const [help, setHelp] = useState<{ error: string; closing: boolean } | null>(null);
  const shell = useRef<HTMLDivElement>(null), clear = useRef(0);
  if (waiting && phase !== 'show') { setPhase('show'); setRound(round + 1); setSlow(false); setHelp(null); }
  const stuck = waiting && !!(error || slow);
  if (stuck && (help?.error !== error || help.closing)) setHelp({ error, closing: false });
  if (!stuck && help && !help.closing) setHelp({ ...help, closing: true });
  const helped = !!help;

  // Mã của app đã chạy nên phần canh lúc mở app nghỉ. Bảng báo của nó còn đang lùi xuống thì chờ xong rồi mới đi tiếp.
  useEffect(() => { if (wakeLaunchGuard()) clear.current = performance.now() + CLOSE; }, []);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), SLOW); return () => clearTimeout(timer);
  }, [waiting]);

  // App đã dựng xong ở dưới: chờ mở đầu chạy hết và app vẽ xong một nhịp, rồi mới đi tiếp.
  useEffect(() => {
    if (waiting || phase !== 'show') return;
    const least = round ? AGAIN : SHOW, shown = wantsCalm() ? least : Math.max(0, ...(shell.current?.getAnimations?.({ subtree: true }) ?? []).map(motion => Number(motion.currentTime) || 0));
    let frame = 0; const timer = setTimeout(() => { frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => setPhase('leave')); }); }, Math.max(helped ? CLOSE : 60, least - shown, clear.current - performance.now()));
    return () => { clearTimeout(timer); cancelAnimationFrame(frame); };
  }, [waiting, phase, round, helped]);

  useEffect(() => {
    if (phase !== 'leave') return;
    const root = shell.current, timers: ReturnType<typeof setTimeout>[] = [], later = (run: () => void, wait: number) => { timers.push(setTimeout(run, wait)); };
    if (!root || !root.animate || wantsCalm()) { endLaunchTint(); later(() => setPhase('gone'), 220); return () => timers.forEach(clearTimeout); }
    let target: ReturnType<typeof landing> = null;
    const settle = () => { if (target) delete target.hidden.dataset.landing; };
    // Hẹn giờ thay vì chờ chuyển động báo xong, để trình duyệt có ngừng vẽ thì vẫn nhường chỗ cho app. Logo thật hiện lại đúng lúc tên app hạ xuống.
    const finish = () => { root.style.visibility = 'hidden'; settle(); setPhase('gone'); };
    const play = (selector: string, frames: Keyframe[] | ((index: number) => Keyframe[]), options: KeyframeAnimationOptions, gap = 0) => root.querySelectorAll<HTMLElement | SVGElement>(selector).forEach((node, index) => {
      node.animate(typeof frames === 'function' ? frames(index) : frames, { fill: 'both', ...options, delay: Number(options.delay ?? 0) + index * gap });
    });
    // 1. Màu dâng nốt từ chỗ đang đứng cho tới khi đầy.
    const rise = root.querySelector<HTMLElement>('.launch-rise'), level = rise ? new DOMMatrixReadOnly(getComputedStyle(rise).transform).m42 : 0;
    play('.launch-rise', [{ transform: `translateY(${level}px)` }, { transform: 'translateY(-16px)' }], { duration: FILL, easing: 'cubic-bezier(.45,0,.4,1)' });
    // 2. Tràn ra: chữ liền khối nảy một nhịp, hai chiếc mũ bật lên, giọt nắng văng ra.
    play('.launch-solid', [{ opacity: 0 }, { opacity: 1 }], { delay: BURST, duration: 1 }); play('.launch-ghost,.launch-ink', [{ opacity: 1 }, { opacity: 0 }], { delay: BURST + 34, duration: 1 });
    play('.launch-beat', [{ transform: 'scale(1)' }, { transform: 'scale(1.064)', offset: .14 }, { transform: 'scale(.981)', offset: .44 }, { transform: 'scale(1.005)', offset: .75 }, { transform: 'scale(1)' }], { delay: BURST, duration: 620, easing: 'ease-in-out' });
    play('.launch-hat', index => [{ transform: 'none', easing: 'cubic-bezier(.5,1,.89,1)' }, { transform: `translateY(-46px) rotate(${index ? 14 : -14}deg)`, easing: 'cubic-bezier(.11,0,.5,0)' }, { transform: 'none' }], { delay: BURST, duration: 440 }, 50);
    play('.launch-drop', index => { const { drift, jump } = DROPS[index]; return Array.from({ length: 9 }, (_, step) => { const t = step / 8; return { opacity: 1, transform: `translate(${(drift * t).toFixed(1)}px,${(-4 * jump * t * (1 - t) - 8 + 74 * t * t).toFixed(1)}px) scale(${(1 - t).toFixed(3)})` }; }); }, { delay: BURST - 10, duration: 640, fill: 'forwards' });
    // 3. Ba lớp màu nối nhau rút lên, mép dưới là sóng; lớp cuối đi qua tới đâu, app hiện ra tới đó.
    ['.is-top', '.is-mid', '.is-low'].forEach((sheet, index) => play(sheet, [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(0,calc(-100% - 60px),0)' }], { delay: CURTAIN + index * 85, duration: 710 + index * 25, easing: 'cubic-bezier(.65,0,.35,1)' }));
    later(endLaunchTint, CURTAIN + 400);
    // 4. Tên app thu nhỏ, bay về chỗ logo ở đầu trang và đổi sang màu của logo ở đó. Màn hình không có logo thì tên app đi lên cùng lớp màu.
    later(() => {
      target = landing();
      if (!target) { play('.launch-up', [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-240px)', opacity: 0 }], { duration: 330, easing: 'cubic-bezier(.5,0,.8,.5)' }); later(finish, FLIGHT); return; }
      const { box: { left, top, width, height }, art, image, mark, hidden } = target, from = root.querySelector('.launch-name')!.getBoundingClientRect(), size = width * art.width / WIDTH, wide = WIDTH / art.width, high = wide * height / width;
      const x = left + art.left * width - from.left, y = top + art.top * height - from.top;
      hidden.dataset.landing = '';
      play('.launch-across', [{ transform: 'translateX(0)' }, { transform: `translateX(${x}px)` }], { duration: FLIGHT, easing: 'cubic-bezier(.65,0,.35,1)' });
      play('.launch-up', [{ transform: 'translateY(0) scale(1)' }, { transform: `translateY(${y}px) scale(${size})` }], { duration: FLIGHT, easing: 'cubic-bezier(.8,0,.18,1)' });
      if (image) {
        const copy = document.createElement('img'); copy.src = image.currentSrc || image.src; copy.alt = ''; copy.className = 'launch-real';
        Object.assign(copy.style, { width: `${wide}px`, height: `${high}px`, left: `${-art.left * wide}px`, top: `${-art.top * high}px` }); root.querySelector('.launch-up')?.append(copy);
        play('.launch-real', [{ opacity: 0 }, { opacity: 1 }], { delay: FLIGHT * .42, duration: FLIGHT * .36 }); play('.launch-solid', [{ opacity: 1 }, { opacity: 0 }], { delay: FLIGHT * .8, duration: 50, fill: 'forwards' });
      } else root.querySelectorAll<SVGElement>('.launch-solid').forEach(node => { node.style.transition = `fill ${FLIGHT * .4}ms ${FLIGHT * .4}ms`; node.style.fill = getComputedStyle(mark).color; });
      later(finish, FLIGHT + 20);
    }, FLY);
    return () => { settle(); timers.forEach(clearTimeout); };
  }, [phase]);

  // Màu của màn hình khởi động đứng yên từ khung hình đầu (data-launch, đặt ở đầu trang) dù app bên dưới vừa đổi sáng tối; rút hết rồi mới theo app.
  useEffect(() => { if (phase === 'gone') { delete document.documentElement.dataset.launch; announceAppShown(); } }, [phase]);

  if (phase === 'gone') return null;
  const retry = () => { setRetrying(true); void onRetry().catch(() => {}).finally(() => setRetrying(false)); };
  return <div className="os-page launch" data-phase={phase} data-stuck={stuck ? error ? 'error' : 'slow' : undefined}>
    {phase === 'show' && <div className="device-shadow"/>}
    <div ref={shell} className="iphone-shell launch-shell">
      <div key={round} className="launch-art" aria-hidden="true"><Sheet className="is-low"/><Sheet className="is-mid"/><Sheet className="is-top"/><Name/></div>
      <p className="launch-status" role="status">Đang mở không gian của bạn…</p>
      {help && <section className="launch-help" data-closing={help.closing || undefined} inert={help.closing} role={help.error ? 'alert' : undefined}>
        <h1>{help.error ? 'Chưa kết nối được' : 'Mạng đang chậm'}</h1>
        <p>{help.error || 'App vẫn đang mở. Trong lúc chờ, bạn có thể xem thử.'}</p>
        {help.error && <button type="button" className="launch-primary" disabled={retrying || help.closing} onClick={retry}>{retrying || help.closing ? 'Đang kết nối…' : 'Kết nối lại'}</button>}
        <button type="button" className="launch-secondary" onClick={onGuest}>Mở chế độ xem thử</button>
      </section>}
    </div>
  </div>;
}

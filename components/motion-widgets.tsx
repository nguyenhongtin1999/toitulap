'use client';
// Widget theo Motionary (https://github.com/alanfeiyuchang/motionary-ios-animations, MIT, © 2026 Feiyu (Alan) Chang):
// Water Glass Tracker, Daily Steps Ring (dùng cho thói quen), Breathing Flower Guide, Focus Timer Dial.
// Làm lại cho web bằng React + canvas/CSS, giữ thông số chuyển động của bản gốc; dữ liệu vẫn do màn hình gọi truyền vào.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Check, CircleCheck, Droplet, Flag, Leaf, Plus, Repeat, Timer } from 'lucide-react';

// ---------------------------------------------------------------- công cụ chung
export const SIGNATURE = { accent: '#FF8A1F', accentHot: '#FF5A1F', accentSoft: '#FFB45C', lime: '#C8F560', ink: '#0B0B0D', mint: '#4FE3B0' };

export function reducedMotion() {
  if (typeof window === 'undefined') return true;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.reduceMotion === 'true';
}
// Tiến độ lò xo kiểu SwiftUI spring(response, dampingFraction), dạng đóng.
export function springAt(t: number, response: number, damping: number) {
  if (t <= 0) return 0;
  const w0 = (2 * Math.PI) / Math.max(response, 0.01), z = damping;
  if (z < 1) { const wd = w0 * Math.sqrt(1 - z * z); return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t)); }
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}
const hash = (x: number) => { const n = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return n - Math.floor(n); };
const ease = (p: number) => { const x = Math.min(Math.max(p, 0), 1); return x * x * (3 - 2 * x); };
const mixHex = (a: number, b: number, t: number, alpha = 1) => {
  const k = Math.min(Math.max(t, 0), 1), ch = (s: number) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * k);
  return `rgb(${ch(16)} ${ch(8)} ${ch(0)} / ${alpha})`;
};

// Một khung hình mỗi lần vẽ, chỉ chạy khi widget đang thấy trên màn hình.
function useFrame(active: boolean, ref: React.RefObject<Element | null>) {
  const [now, setNow] = useState(0);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(entries => setVisible(entries.some(e => e.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  useEffect(() => {
    if (!active || !visible || typeof requestAnimationFrame !== 'function') return;
    let id = 0;
    const loop = (t: number) => { setNow(t / 1000); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [active, visible]);
  return now;
}

// Một con số đi tới đích bằng lò xo; tắt chuyển động thì nhảy thẳng tới đích.
function useSpring(target: number, response: number, damping: number, delayMs = 0) {
  const [value, setValue] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    const calm = reducedMotion() || typeof requestAnimationFrame !== 'function';
    let id = 0, start = 0;
    const set = (v: number) => { shown.current = v; setValue(v); };
    const timer = window.setTimeout(() => {
      if (calm) { set(target); return; }
      const from = shown.current;
      const step = (t: number) => {
        if (!start) start = t;
        const s = (t - start) / 1000;
        if (s < response * 4) { set(from + (target - from) * springAt(s, response, damping)); id = requestAnimationFrame(step); } else set(target);
      };
      id = requestAnimationFrame(step);
    }, calm ? 0 : delayMs);
    return () => { window.clearTimeout(timer); if (id) cancelAnimationFrame(id); };
  }, [target, response, damping, delayMs]);
  return value;
}

// Mực của giao diện (biến --mw-fg của thẻ): trắng trên thẻ tối, gần đen trên thẻ sáng. Vẽ canvas theo mực này
// và vẽ lại khi người dùng đổi giao diện sáng/tối.
function useInk(ref: React.RefObject<Element | null>) {
  const [ink, setInk] = useState('23 23 26');
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const read = () => setInk(getComputedStyle(el).getPropertyValue('--mw-fg').trim() || '23 23 26');
    const id = window.setTimeout(read, 0);
    const mo = typeof MutationObserver === 'undefined' ? null : new MutationObserver(read);
    const shell = el.closest('.iphone-shell');
    mo?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    if (shell) mo?.observe(shell, { attributes: true, attributeFilter: ['data-theme'] });
    return () => { window.clearTimeout(id); mo?.disconnect(); };
  }, [ref]);
  return ink;
}

export function WidgetEyebrow({ icon, title, trailing }: { icon?: ReactNode; title: string; trailing?: ReactNode }) {
  return <div className="mw-eyebrow">{icon && <span className="mw-eyebrow-icon">{icon}</span>}<span>{title}</span><span className="mw-spacer" />{trailing != null && <span>{trailing}</span>}</div>;
}

// ---------------------------------------------------------------- Water Glass Tracker
const GW = 112, GH = 172;
function tumbler(g: CanvasRenderingContext2D, inset: number) {
  const taper = GW * 0.13, corner = Math.max(16 - inset, 6);
  g.beginPath(); g.moveTo(inset, inset); g.lineTo(GW - inset, inset);
  g.arcTo(GW - inset - taper, GH - inset, inset + taper, GH - inset, corner);
  g.arcTo(inset + taper, GH - inset, inset, inset, corner);
  g.closePath();
}
function wave(g: CanvasRenderingContext2D, level: number, phase: number, amplitude: number, cycles: number) {
  const surface = GH - GH * level;
  g.beginPath(); g.moveTo(0, GH);
  for (let i = 0; i <= 28; i++) { const u = i / 28; g.lineTo(GW * u, surface + amplitude * Math.sin(u * 2 * Math.PI * cycles + phase)); }
  g.lineTo(GW, GH); g.closePath();
}
const vnNumber = (n: number) => Math.round(n).toLocaleString('vi-VN');

export function WaterGlassWidget({ ml, goal, disabled, onAdd, cups = [250, 500] }: { ml: number; goal: number; disabled?: boolean; onAdd: (amount: number) => boolean; cups?: number[] }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const capacity = Math.max(goal * 1.2, ml + 1);
  // Mực nước dâng 0,3 s sau khi giọt nước rơi xuống, bằng lò xo spring(0.6, 0.6) như bản gốc.
  const level = useSpring(Math.min(ml / capacity, 1), 0.6, 0.6, 300);
  const reached = ml >= goal, mix = useSpring(reached ? 1 : 0, 0.5, 1);
  const [drop, setDrop] = useState<{ at: number; landing: number; splashLevel: number } | null>(null);
  const calm = reducedMotion();
  const now = useFrame(!calm || !!drop, box);
  const t = now || 0;
  const ink = useInk(box), light = ink !== '255 255 255';
  useEffect(() => {
    const el = canvas.current, g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    if (el.width !== GW * dpr) { el.width = GW * dpr; el.height = GH * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, GW, GH);
    const since = drop ? t - drop.at - 0.3 : -1, kick = since >= 0 ? 7 * Math.exp(-2.6 * since) : 0, amp = calm ? 0 : 3.5;
    tumbler(g, 0); g.fillStyle = `rgb(${ink} / ${light ? 0.035 : 0.05})`; g.fill();
    g.save(); tumbler(g, 5); g.clip();
    wave(g, level, -t * 1.7 + 1.3, amp * 0.7 + kick * 0.6, 1.7); g.fillStyle = mixHex(0x8fd8ff, 0x9be86a, mix, 0.45 + 0.05 * mix); g.fill();
    wave(g, level, t * 2.3, amp + kick, 1.2);
    const top = GH - GH * level - (amp + kick), grad = g.createLinearGradient(0, top, 0, GH);
    grad.addColorStop(0, mixHex(0x6fd3ff, 0xc8f560, mix)); grad.addColorStop(1, mixHex(0x2a6ff0, 0x2fb98c, mix));
    g.fillStyle = grad; g.fill();
    const depth = GH * level;
    if (depth > 14 && !calm) for (let i = 0; i < 7; i++) {
      const rise = (t * (0.16 + hash(i * 2.3) * 0.2) + hash(i * 7.1)) % 1;
      g.globalAlpha = 0.4 * (1 - rise * 0.6); g.strokeStyle = '#fff'; g.lineWidth = 0.9; g.beginPath();
      g.arc(GW * (0.22 + hash(i * 4.9) * 0.56) + Math.sin(t * 2 + i) * 2, GH - depth * rise, 1.2 + hash(i * 1.3) * 1.8, 0, Math.PI * 2); g.stroke();
    }
    if (drop && since >= 0 && since < 0.7) for (let i = 0; i < 6; i++) {
      const side = i % 2 === 0 ? 1 : -1, vx = side * (16 + hash(i * 3.3) * 46), vy = 95 + hash(i * 5.7) * 70, r = 2.6 - since * 2;
      if (r <= 0.4) continue;
      g.globalAlpha = Math.min(1, (0.7 - since) * 4); g.fillStyle = '#CDEFFF'; g.beginPath();
      g.arc(GW / 2 + vx * since, GH * (1 - drop.splashLevel) - (vy * since - 210 * since * since), r, 0, Math.PI * 2); g.fill();
    }
    g.restore(); g.globalAlpha = 1;
    tumbler(g, 0); const rim = g.createLinearGradient(0, 0, 0, GH); rim.addColorStop(0, `rgb(${ink} / ${light ? 0.34 : 0.55})`); rim.addColorStop(1, `rgb(${ink} / ${light ? 0.12 : 0.14})`);
    g.strokeStyle = rim; g.lineWidth = 1.6; g.stroke();
  });
  useEffect(() => { if (!drop) return; const id = window.setTimeout(() => setDrop(null), 1100); return () => window.clearTimeout(id); }, [drop]);
  const add = (amount: number) => {
    if (disabled || !onAdd(amount)) return;
    if (!calm) setDrop({ at: performance.now() / 1000, landing: GH * (1 - level) + 4, splashLevel: level });
  };
  const de = drop ? t - drop.at : -1, landing = drop?.landing ?? GH;
  const dropY = de < 0 ? 0 : de < 0.16 ? -10 + (landing + 10) * 0.26 * (de / 0.16) ** 2 : -10 + (landing + 10) * 0.26 + (landing - (-10 + (landing + 10) * 0.26)) * Math.min((de - 0.16) / 0.14, 1);
  const stretch = de < 0 ? 0 : 0.5 * Math.min(de / 0.3, 1), dropOpacity = de < 0 || de >= 0.31 ? 0 : de < 0.28 ? 1 : 1 - (de - 0.28) / 0.03;
  const unit = cups[0] ?? 250, count = Math.min(Math.ceil(goal / unit), 14), done = Math.floor(ml / unit + 0.001), goalY = GH * (1 - goal / capacity);
  return <div ref={box} className="mw-card mw-water" data-reached={reached || undefined}>
    <button type="button" className="mw-glass" aria-label={`Thêm ${unit} ml nước`} disabled={disabled} onClick={() => add(unit)}>
      <canvas ref={canvas} width={GW} height={GH} aria-hidden="true" />
      <span className="mw-goal-line" style={{ top: goalY - 5 }} aria-hidden="true"><i />{reached ? <Check size={9} strokeWidth={4.5} /> : <Flag size={9} fill="currentColor" strokeWidth={2.5} />}</span>
      <span className="mw-glass-shine" aria-hidden="true" />
      {drop && <span className="mw-drop" aria-hidden="true" style={{ opacity: dropOpacity, transform: `translateY(${dropY}px) scale(${1 - stretch * 0.25}, ${1 + stretch})` }}><Droplet size={22} fill="currentColor" strokeWidth={0} /></span>}
    </button>
    <div className="mw-water-side">
      <WidgetEyebrow icon={<Droplet size={14} fill="currentColor" strokeWidth={0} />} title="Nước hôm nay" />
      <div className="mw-water-value"><strong key={ml} className="mw-number mw-roll">{vnNumber(ml)}</strong><small>ml</small></div>
      <span className="mw-water-goal">{reached ? 'Đã đủ mục tiêu' : `Mục tiêu ${vnNumber(goal)} ml`}</span>
      <div className="mw-drops" aria-hidden="true">{Array.from({ length: count }, (_, i) => <span key={i} data-on={i < done || undefined}><Droplet size={17} fill="currentColor" strokeWidth={0} /></span>)}</div>
      <div className="mw-water-actions">{cups.map(c => <button type="button" key={c} className="mw-pill" disabled={disabled} onClick={() => add(c)}><Plus size={13} strokeWidth={3.4} aria-hidden="true" />{c} ml</button>)}</div>
    </div>
  </div>;
}

// ---------------------------------------------------------------- Daily Steps Ring → vòng thói quen hôm nay
const RING_BOX = 168, RING_D = 128;
export function HabitRingWidget({ done, total, best, onOpen }: { done: number; total: number; best: number; onOpen?: () => void }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const ratio = total ? done / total : 0;
  const progress = useSpring(ratio, 0.9, 0.85);
  const reached = total > 0 && done >= total;
  // Vừa đủ 100%: vòng nảy lên 107%, loé sáng, một vòng chanh toả ra và 12 tia sáng bay ra (như bản gốc).
  const [burst, setBurst] = useState<{ n: number; at: number } | null>(null);
  const was = useRef(reached);
  const onReach = (at: number) => setBurst(b => ({ n: (b?.n ?? 0) + 1, at }));
  useEffect(() => {
    if (reached && !was.current && !reducedMotion() && typeof requestAnimationFrame === 'function') {
      const id = requestAnimationFrame(at => onReach(at / 1000));
      was.current = reached;
      return () => cancelAnimationFrame(id);
    }
    was.current = reached;
  }, [reached]);
  useEffect(() => { if (!burst) return; const id = window.setTimeout(() => setBurst(null), 1700); return () => window.clearTimeout(id); }, [burst]);
  const t = useFrame(!!burst, box);
  const pe = burst && t ? t - burst.at - 0.45 : -1;
  const scale = pe < 0 || pe > 1.2 ? 1 : pe < 0.14 ? 1 + 0.07 * ease(pe / 0.14) : 1.07 - 0.07 * springAt(pe - 0.14, 0.35, 0.45);
  const flash = pe < 0 || pe > 1.2 ? 0 : pe < 0.1 ? (0.35 * pe) / 0.1 : 0.35 * (1 - ease((pe - 0.1) / 0.5));
  const ring = pe < 0 || pe > 1.2 ? 0 : pe < 0.35 ? 0.75 * ease(pe / 0.35) : 0.75 + 0.25 * ease((pe - 0.35) / 0.35);
  useEffect(() => {
    const el = canvas.current, g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    if (el.width !== RING_BOX * dpr) { el.width = RING_BOX * dpr; el.height = RING_BOX * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, RING_BOX, RING_BOX);
    const c = RING_BOX / 2, start = -Math.PI / 2, f = Math.min(Math.max(progress, 0.0001), 1);
    if (progress <= 0.001) return;
    const span = Math.min(Math.max(progress, 0.08), 1);
    const grad = typeof g.createConicGradient === 'function' ? g.createConicGradient(start, c, c) : null;
    if (grad) { grad.addColorStop(0, SIGNATURE.accentHot); grad.addColorStop(span * 0.5, SIGNATURE.accent); grad.addColorStop(span, SIGNATURE.accentSoft); }
    g.strokeStyle = grad ?? SIGNATURE.accent; g.lineWidth = 14; g.lineCap = 'round';
    g.beginPath(); g.arc(c, c, RING_D / 2, start, start + f * 2 * Math.PI); g.stroke();
  });
  const pct = Math.round(Math.min(progress, 1) * 100);
  return <div ref={box} className="mw-card mw-ring" data-reached={reached || undefined}>
    <WidgetEyebrow icon={<Repeat size={13} strokeWidth={2.8} />} title="Thói quen hôm nay" trailing={total ? `${done}/${total}` : undefined} />
    <button type="button" className="mw-ring-dial" onClick={onOpen} aria-label={`Đã làm ${done} trên ${total} thói quen hôm nay. Mở Thói quen`} style={{ transform: `scale(${scale})`, filter: flash > 0.001 ? `brightness(${1 + flash * 1.4})` : undefined }}>
      <span className="mw-ring-track" aria-hidden="true" />
      <canvas ref={canvas} width={RING_BOX} height={RING_BOX} aria-hidden="true" />
      {progress > 0.02 && <span className="mw-ring-head" aria-hidden="true" style={{ transform: `rotate(${Math.min(progress, 1) * 360}deg)` }}><i /></span>}
      <span className="mw-ring-center">
        <span className="mw-ring-glyph" aria-hidden="true"><Repeat size={16} strokeWidth={2.6} /></span>
        <strong key={done} className="mw-number mw-roll">{done}<small>/{total}</small></strong>
        {reached ? <span key="done" className="mw-ring-chip"><CircleCheck size={12} strokeWidth={2.8} aria-hidden="true" />Đủ hôm nay</span> : <span key="pct" className="mw-ring-pct">{pct}%</span>}
      </span>
      <span className="mw-ring-pulse" aria-hidden="true" style={{ transform: `scale(${1 + 0.45 * ring})`, opacity: ring > 0 && ring < 1 ? 1 - ring : 0 }} />
      {burst && pe >= 0 && <span key={burst.n} className="mw-burst" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => { const ang = (i * 30 + hash(i) * 14) * Math.PI / 180, r = 70 + hash(i * 3.1) * 40; return <i key={i} style={{ ['--x' as string]: `${Math.cos(ang) * r}px`, ['--y' as string]: `${Math.sin(ang) * r}px` }} />; })}</span>}
    </button>
    <div className="mw-ring-stats">
      <span><b>{best}</b><small>ngày chuỗi dài nhất</small></span>
      <span><b>{Math.max(0, total - done)}</b><small>còn lại hôm nay</small></span>
    </div>
  </div>;
}

// ---------------------------------------------------------------- Breathing Flower Guide (nhịp 5-5 của Thở 60 giây)
export function BreathFlowerWidget({ startedAt, seconds, inhale = 5, exhale = 5, onStop }: { startedAt: number; seconds: number; inhale?: number; exhale?: number; onStop: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const now = useFrame(true, box);
  const calm = reducedMotion();
  const elapsed = Math.max(0, now * 1000 - startedAt) / 1000;
  const cycle = inhale + exhale, u = elapsed % cycle, inhaling = u < inhale;
  const amount = inhaling ? 0.5 - 0.5 * Math.cos((Math.PI * u) / inhale) : 0.5 + 0.5 * Math.cos((Math.PI * (u - inhale)) / exhale);
  const phaseLeft = Math.max(1, Math.ceil(inhaling ? inhale - u : cycle - u)), total = Math.round(seconds / cycle), breath = Math.min(Math.trunc(elapsed / cycle), total);
  const left = Math.max(0, Math.ceil(seconds - elapsed)), D = 76;
  return <div ref={box} className="mw-card mw-breath" role="timer" aria-live="polite" aria-label={`${inhaling ? 'Hít vào' : 'Thở ra'}, còn ${left} giây`}>
    <WidgetEyebrow icon={<Leaf size={12} strokeWidth={2.6} fill="currentColor" />} title="Thở 60 giây" trailing={`Còn ${left} giây`} />
    <div className="mw-flower" aria-hidden="true">
      <span className="mw-flower-halo" style={{ transform: `scale(${0.5 + 0.75 * amount})`, opacity: 0.16 + 0.3 * amount }} />
      <span className="mw-flower-orbit" />
      <span className="mw-flower-petals" style={{ transform: `rotate(${(calm ? 0 : 120 * amount) - 90}deg)` }}>
        {Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * Math.PI; return <i key={i} style={{ width: D, height: D, marginLeft: -D / 2, marginTop: -D / 2, transform: `translate(${Math.cos(a) * D * 0.46 * amount}px, ${Math.sin(a) * D * 0.46 * amount}px) scale(${0.42 + 0.58 * amount})` }} />; })}
      </span>
    </div>
    <div className="mw-breath-cue"><span key={String(inhaling)} className="mw-cue">{inhaling ? 'Hít vào' : 'Thở ra'}</span><strong key={phaseLeft} className="mw-number mw-roll-down">{phaseLeft}</strong></div>
    <div className="mw-breath-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <span key={i} data-on={i < breath || undefined} data-now={i === breath || undefined}>{i === breath && <i style={{ width: 6 + 12 * (u / cycle) }} />}</span>)}</div>
    <button type="button" className="mw-pill mw-pill-ghost" onClick={onStop}>Dừng</button>
  </div>;
}

// ---------------------------------------------------------------- Focus Timer Dial
const DIAL = 220;
export function FocusDialWidget({ seconds, duration, running, label, minutesLabel, ariaLabel }: { seconds: number; duration: number; running: boolean; label: string; minutesLabel: string; ariaLabel: string }) {
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const calm = reducedMotion();
  const t = useFrame(running && !calm, box) || 0;
  const ink = useInk(box);
  const target = duration ? Math.min(Math.max(seconds / duration, 0), 1) : 0;
  const fraction = useSpring(target, running ? 0.2 : 0.7, running ? 0.8 : 0.7);
  const zero = duration > 0 && seconds <= 0;
  const [pop, setPop] = useState(false);
  const wasZero = useRef(zero);
  useEffect(() => { if (zero && !wasZero.current && !calm) { setPop(true); const id = window.setTimeout(() => setPop(false), 700); wasZero.current = zero; return () => window.clearTimeout(id); } wasZero.current = zero; }, [zero, calm]);
  useEffect(() => {
    const el = canvas.current, g = el?.getContext('2d');
    if (!el || !g) return;
    const dpr = Math.max(2, window.devicePixelRatio || 1);
    if (el.width !== DIAL * dpr) { el.width = DIAL * dpr; el.height = DIAL * dpr; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, DIAL, DIAL);
    const c = DIAL / 2, R = 78, start = -Math.PI / 2;
    // 60 vạch; vạch trong phần còn lại sáng cam, một vệt trắng quét qua mỗi 1,5 s khi đang chạy.
    const sweep = running && !calm ? (t % 1.5) / 1.5 : -1;
    for (let i = 0; i < 60; i++) {
      const p = i / 60, a = start + p * 2 * Math.PI, lit = p < fraction - 0.0001, major = i % 5 === 0;
      const r1 = 98, r2 = major ? 89 : 92;
      let color = lit ? SIGNATURE.accent : `rgb(${ink} / .16)`;
      if (lit && sweep >= 0) { const d = Math.abs(p - sweep * fraction); if (d < 0.04) color = mixHex(0xff8a1f, 0xffffff, 1 - d / 0.04); }
      g.strokeStyle = color; g.lineWidth = major ? 2.4 : 1.4; g.lineCap = 'round';
      g.beginPath(); g.moveTo(c + Math.cos(a) * r1, c + Math.sin(a) * r1); g.lineTo(c + Math.cos(a) * r2, c + Math.sin(a) * r2); g.stroke();
    }
    g.strokeStyle = `rgb(${ink} / .07)`; g.lineWidth = 13; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.stroke();
    if (fraction > 0.001) {
      const grad = typeof g.createConicGradient === 'function' ? g.createConicGradient(start, c, c) : null;
      if (grad) { grad.addColorStop(0, SIGNATURE.accentSoft); grad.addColorStop(Math.max(fraction, 0.05) * 0.5, SIGNATURE.accent); grad.addColorStop(Math.max(fraction, 0.05), SIGNATURE.accentHot); }
      g.strokeStyle = grad ?? SIGNATURE.accent; g.lineWidth = 13; g.lineCap = 'round';
      g.beginPath(); g.arc(c, c, R, start, start + fraction * 2 * Math.PI); g.stroke();
    }
  });
  const halo = running && !calm ? 0.5 + 0.5 * Math.sin((t / 4) * 2 * Math.PI) : 0.25;
  const time = `${Math.floor(Math.max(seconds, 0) / 60).toString().padStart(2, '0')}:${(Math.max(seconds, 0) % 60).toString().padStart(2, '0')}`;
  return <div ref={box} className="mw-card mw-focus" data-running={running || undefined} data-pop={pop || undefined} aria-label={ariaLabel} role="img">
    <WidgetEyebrow icon={<Timer size={13} strokeWidth={2.6} />} title="Tập trung" trailing={minutesLabel} />
    <div className="mw-dial">
      <span className="mw-dial-halo" aria-hidden="true" style={{ opacity: 0.18 + 0.32 * halo, transform: `scale(${0.92 + 0.12 * halo})` }} />
      <canvas ref={canvas} width={DIAL} height={DIAL} aria-hidden="true" />
      <span className="mw-dial-center" aria-hidden="true"><strong className="mw-number">{time}</strong><small>{label}</small></span>
    </div>
  </div>;
}

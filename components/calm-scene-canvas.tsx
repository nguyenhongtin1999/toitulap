'use client';
import { useEffect, useRef } from 'react';

export type Scene = 'rain' | 'ocean' | 'fire' | 'soft' | 'fan' | 'forest';
// Tên cảnh khi chọn riêng; "Theo âm thanh" thì cảnh đi theo lớp âm chính.
export const SCENE_LABELS: Record<Scene, string> = { rain: 'Mưa bên cửa sổ', ocean: 'Biển hoàng hôn', forest: 'Rừng xanh', soft: 'Trời sao đêm', fire: 'Lửa trại', fan: 'Gió nhẹ' };
// Số giả ngẫu nhiên có hạt giống, để cảnh giống nhau mỗi lần mở.
const seeded = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// Cảnh vẽ bằng canvas đi cùng âm thanh: mưa rơi, sóng biển, rừng xanh, lửa, đêm sao (nền trầm), gió quạt.
// Không tải gì từ ngoài. Khi máy bật giảm chuyển động thì chỉ vẽ một khung đứng yên, Cò cũng đứng yên.
export function CalmSceneCanvas({ scene, label, withCo = false, big = false }: { scene: Scene; label: string; withCo?: boolean; big?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const still = document.documentElement.dataset.reduceMotion === 'true' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0;
    const fit = () => {
      const box = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(1, box.width); h = Math.max(1, box.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const rand = seeded(17);
    const drops = Array.from({ length: 110 }, () => ({ x: rand(), y: rand(), v: 0.55 + rand() * 0.5, l: 9 + rand() * 12, a: 0.25 + rand() * 0.45 }));
    const stars = Array.from({ length: 70 }, () => ({ x: rand(), y: rand() * 0.75, r: 0.5 + rand() * 1.3, p: rand() * Math.PI * 2 }));
    const embers = Array.from({ length: 36 }, () => ({ x: 0.36 + rand() * 0.28, y: rand(), v: 0.08 + rand() * 0.14, p: rand() * Math.PI * 2 }));
    const streams = Array.from({ length: 14 }, () => ({ y: 0.12 + rand() * 0.76, s: 0.03 + rand() * 0.05, o: rand(), a: 0.18 + rand() * 0.3 }));
    const trees = Array.from({ length: 9 }, (_, i) => ({ x: (i + 0.3 * rand()) / 8.6, h: 0.42 + rand() * 0.3, w: 0.09 + rand() * 0.05, p: rand() * 6.28, layer: i % 2 }));
    const flies = Array.from({ length: 22 }, () => ({ x: rand(), y: 0.45 + rand() * 0.45, p: rand() * 6.28, s: 0.4 + rand() * 0.6 }));
    const leaves = Array.from({ length: 10 }, () => ({ x: rand(), o: rand(), s: 0.04 + rand() * 0.05, p: rand() * 6.28 }));
    const sky = (top: string, bottom: string) => { const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, top); g.addColorStop(1, bottom); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      if (scene === 'rain') {
        sky('#1d2738', '#3d4d63');
        ctx.lineCap = 'round';
        for (const d of drops) {
          const y = ((d.y + t * d.v * 0.9) % 1.1) * h - 20, x = d.x * w - (y / h) * 18;
          ctx.strokeStyle = `rgba(206,222,240,${d.a})`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 3, y + d.l); ctx.stroke();
        }
        ctx.fillStyle = 'rgba(206,222,240,.10)'; ctx.fillRect(0, h * 0.86, w, h * 0.14);
      } else if (scene === 'ocean') {
        sky('#f2c9a8', '#a9cfe2');
        ctx.fillStyle = 'rgba(255,240,214,.9)'; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.34, Math.min(w, h) * 0.09, 0, Math.PI * 2); ctx.fill();
        [['#4f8fb0', 0.5, 0.6, 7], ['#3b7699', 0.62, 0.45, 9], ['#2d5f80', 0.75, 0.3, 11]].forEach(([color, base, speed, amp]) => {
          ctx.fillStyle = color as string; ctx.beginPath(); ctx.moveTo(0, h);
          for (let x = 0; x <= w; x += 6) ctx.lineTo(x, h * (base as number) + Math.sin(x / w * 7 + t * (speed as number)) * (amp as number) + Math.sin(x / w * 13 - t * (speed as number) * 0.7) * 3);
          ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
        });
      } else if (scene === 'fire') {
        sky('#120c0b', '#2a1712');
        const cx = w / 2, base = h * 0.86, glow = ctx.createRadialGradient(cx, base, 4, cx, base, h * 0.75);
        glow.addColorStop(0, 'rgba(255,150,60,.35)'); glow.addColorStop(1, 'rgba(255,120,40,0)'); ctx.fillStyle = glow; ctx.fillRect(0, 0, w, h);
        [['#c2410c', 1, 0], ['#ea7a1f', 0.74, 1.7], ['#f8c35a', 0.46, 3.1]].forEach(([color, scale, phase]) => {
          const s = scale as number, height = h * 0.55 * s * (0.9 + 0.1 * Math.sin(t * 3.1 + (phase as number))), width = w * 0.16 * s;
          ctx.fillStyle = color as string; ctx.beginPath(); ctx.moveTo(cx - width, base);
          ctx.bezierCurveTo(cx - width, base - height * 0.5, cx - width * 0.25 + Math.sin(t * 2.3 + (phase as number)) * 6, base - height * 0.75, cx + Math.sin(t * 1.7 + (phase as number)) * 8, base - height);
          ctx.bezierCurveTo(cx + width * 0.25 + Math.sin(t * 2 + (phase as number)) * 6, base - height * 0.7, cx + width, base - height * 0.45, cx + width, base);
          ctx.closePath(); ctx.fill();
        });
        ctx.fillStyle = '#3a2418'; ctx.fillRect(cx - w * 0.2, base, w * 0.4, 7);
        for (const e of embers) { const y = base - ((e.y + t * e.v) % 1) * h * 0.8, x = e.x * w + Math.sin(t + e.p) * 10; ctx.fillStyle = `rgba(255,190,110,${0.7 * (y / base)})`; ctx.fillRect(x, y, 2, 2); }
      } else if (scene === 'forest') {
        sky('#d9ecd0', '#5f8f62');
        // Tia nắng xiên qua tán lá.
        for (let i = 0; i < 4; i++) { const x = w * (0.15 + i * 0.22), g = ctx.createLinearGradient(x, 0, x + w * 0.2, h); g.addColorStop(0, `rgba(255,248,214,${0.22 + 0.06 * Math.sin(t * 0.4 + i)})`); g.addColorStop(1, 'rgba(255,248,214,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + w * 0.06, 0); ctx.lineTo(x + w * 0.26, h); ctx.lineTo(x + w * 0.16, h); ctx.fill(); }
        for (const layer of [0, 1]) for (const tr of trees.filter(x => x.layer === layer)) {
          const sway = Math.sin(t * 0.6 + tr.p) * (layer ? 5 : 3), base = h * (layer ? 0.98 : 0.9), top = base - h * tr.h * (layer ? 1 : 0.8), cx = tr.x * w;
          ctx.fillStyle = layer ? '#3f6e44' : '#7aa877';
          ctx.beginPath(); ctx.moveTo(cx - w * tr.w, base); ctx.quadraticCurveTo(cx - w * tr.w * 0.4 + sway, (base + top) / 2, cx + sway, top); ctx.quadraticCurveTo(cx + w * tr.w * 0.4 + sway, (base + top) / 2, cx + w * tr.w, base); ctx.fill();
        }
        ctx.fillStyle = '#35603a'; ctx.fillRect(0, h * 0.95, w, h * 0.05);
        for (const l of leaves) { const y = ((l.o + t * l.s) % 1.1) * h - 10, x = l.x * w + Math.sin(t * 1.3 + l.p) * 14; ctx.fillStyle = 'rgba(226,176,72,.8)'; ctx.beginPath(); ctx.ellipse(x, y, 4, 2, Math.sin(t + l.p), 0, Math.PI * 2); ctx.fill(); }
        for (const f of flies) { const a = 0.3 + 0.7 * Math.max(0, Math.sin(t * f.s * 2 + f.p)), x = f.x * w + Math.sin(t * 0.5 + f.p) * 12, y = f.y * h + Math.cos(t * 0.4 + f.p) * 8; ctx.fillStyle = `rgba(250,255,170,${a})`; ctx.beginPath(); ctx.arc(x, y, 1.8, 0, Math.PI * 2); ctx.fill(); }
      } else if (scene === 'soft') {
        sky('#121933', '#2c2f57');
        for (const s of stars) { ctx.fillStyle = `rgba(240,236,255,${0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 0.9 + s.p))})`; ctx.beginPath(); ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#f4ecd2'; ctx.beginPath(); ctx.arc(w * 0.78, h * 0.26, Math.min(w, h) * 0.08, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#2c2f57'; ctx.beginPath(); ctx.arc(w * 0.78 + Math.min(w, h) * 0.035, h * 0.26 - Math.min(w, h) * 0.02, Math.min(w, h) * 0.075, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1a1e3c'; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 8) ctx.lineTo(x, h * 0.84 + Math.sin(x / w * 5) * 9); ctx.lineTo(w, h); ctx.fill();
      } else {
        sky('#e6eef2', '#f6f8f8');
        ctx.lineCap = 'round';
        for (const st of streams) {
          const off = ((st.o + t * st.s) % 1.4) - 0.2;
          ctx.strokeStyle = `rgba(110,140,160,${st.a})`; ctx.lineWidth = 1.6; ctx.beginPath();
          for (let i = 0; i <= 30; i++) { const p = i / 30, x = (off + p * 0.45) * w, y = st.y * h + Math.sin(p * 6 + t * 0.8 + st.o * 9) * 6; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
          ctx.stroke();
        }
      }
    };
    fit();
    const start = performance.now();
    const loop = (now: number) => { draw((now - start) / 1000); raf = requestAnimationFrame(loop); };
    if (still) draw(0); else raf = requestAnimationFrame(loop);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => { fit(); if (still) draw(0); }) : null;
    observer?.observe(canvas);
    return () => { cancelAnimationFrame(raf); observer?.disconnect(); };
  }, [scene]);
  return <div className="peace-scene-box" data-big={big || undefined}>
    <canvas ref={ref} className="peace-canvas" role="img" aria-label={label} />
    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh Cò nhỏ có sẵn trong app */}
    {withCo && <img className="calm-co" src="/island-co-vang.webp" alt="" width={140} height={140} />}
  </div>;
}

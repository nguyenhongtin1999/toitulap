'use client';
/* Thẻ chìa khoá ở đầu trang Đăng nhập: rơi xuống khi mở trang, đung đưa rồi đứng yên; kéo để lắc, vuốt ngang để xoay.
 * Bộ vẽ và hình in đều nằm sẵn trong app nên thẻ rơi ngay khi mở trang, không phải tải ảnh nào. Máy không vẽ được 3D thì dùng ảnh chụp sẵn của cùng mô hình.
 * Chỉ để trang trí nên trình đọc màn hình bỏ qua, và không có thao tác nào phải làm bằng thẻ. */
import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { createKeyTag3D } from '../lib/key-tag-3d.mjs';
import { CORD_LENGTH, UNIT, createKeyTagMotion } from '../lib/key-tag-motion.mjs';
import { PERSON } from '../lib/key-tag-person.mjs';
import { buildKeyTag } from '../lib/key-tag-shape.mjs';
import { whenAppShown } from '../lib/launch-theme';

type Drawing = ReturnType<typeof createKeyTag3D>;
type Hold = { id: number; x: number; y: number; moved: boolean; at: number };
const LABEL = 'Thành viên', REACH = 160;
const wantsCalm = () => document.documentElement.dataset.reduceMotion === 'true' || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/* Hình mặt cười nằm sẵn trong mã nên mở ra là có. Hỏng thì ô tròn giữ nền kem, thẻ vẫn rơi. */
let person: HTMLImageElement | null = null, opened: Promise<void> | null = null;
function openPerson() { return opened ??= new Promise(done => { const image = new Image(); image.onload = () => { person = image; done(); }; image.onerror = () => done(); image.src = PERSON; }); }
/** Gọi từ nơi có nút Đăng nhập: dựng sẵn hình khối và mở hình in lúc máy rảnh, để mở trang là thẻ rơi ngay. */
export function preloadKeyTag() { const idle = window.requestIdleCallback ?? ((work: () => void) => setTimeout(work, 300)); idle(() => { buildKeyTag(); void openPerson(); }); }
/** Ảnh chụp sẵn, tải xong thì rơi và đung đưa bằng CSS. Bước đặt tên: mảng nhãn trống che chữ trong ảnh để tên đang gõ nằm đúng trên mặt thẻ. */
export function KeyTagStill({ name }: { name?: string }) {
  const [ready, setReady] = useState(false);
  return <div className={`key-swing${ready ? ' is-ready' : ''}`}>
    <img className="key-art" src="/account-art/key-tag-v5.webp" alt="" width={169} height={296} draggable={false} ref={image => { if (image?.complete) setReady(true); }} onLoad={() => setReady(true)}/>
    {name && <><img className="key-blank" src="/account-art/key-tag-blank-v3.webp" alt="" width={76} height={42} draggable={false}/><b className={name.length > 10 ? 'is-long' : undefined}>{name}</b></>}
  </div>;
}
/** name: bước đặt tên truyền tên đang gõ để in lên thẻ. Bỏ trống thì thẻ ghi "Thành viên".
 *  side: bên đang chọn của hai thẻ Đăng nhập, Đăng ký, để bóng của thẻ chìa khoá không lem lên phần nhô màu trắng. */
export function KeyTag({ name, side }: { name?: string; side?: 'left' | 'right' }) {
  const stage = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), hook = useRef<HTMLElement>(null), grip = useRef<HTMLDivElement>(null);
  // wait: chưa có gì. live: thẻ 3D. still: ảnh chụp sẵn.
  const [mode, setMode] = useState<'wait' | 'live' | 'still'>('wait'), [attempt, setAttempt] = useState(0);
  const motion = useRef<ReturnType<typeof createKeyTagMotion> | null>(null), wake = useRef(() => {}), fit = useRef(() => {}), print = useRef<(text: string) => void>(() => {}), hold = useRef<Hold | null>(null), scale = useRef(1);
  const label = name || LABEL, latest = useRef(label);

  useEffect(() => {
    const box = stage.current, sheet = canvas.current; if (!box || !sheet) return;
    let closed = false, seen = true, pending = 0, last = 0, drawing: Drawing | null = null, context: WebGL2RenderingContext | null = null, spot = { x: 0, y: 0 };
    const mover = createKeyTagMotion({ calm: wantsCalm() }); motion.current = mover;
    const font = getComputedStyle(box).fontFamily, pictured = openPerson();
    const measure = () => {
      if (!drawing || !hook.current) return; const area = box.getBoundingClientRect(), ring = hook.current.getBoundingClientRect(), page = box.parentElement?.nextElementSibling, rect = page?.getBoundingClientRect(), tabs = page?.querySelector('.auth-tabs'), row = tabs?.getBoundingClientRect();
      if (area.width < 1 || area.height < 1) return;
      const look = getComputedStyle(box), shadow = look.getPropertyValue('--key-shadow').trim().split(/\s+/).map(Number);
      scale.current = Number(look.getPropertyValue('--key-scale')) || 1; spot = { x: ring.left - area.left, y: ring.top - area.top };
      drawing.resize({ w: area.width, h: area.height, ...spot, scale: scale.current, ratio: Math.max(2, Math.min(3, window.devicePixelRatio || 1)), sheet: page && rect ? { x: rect.left - area.left, y: rect.top - area.top, w: rect.width, r: 28 } : undefined,
        tab: tabs && row ? { x: row.left - area.left + (tabs.classList.contains('is-register') ? row.width / 2 : 0), y: row.top - area.top, w: row.width / 2, r: 28 } : undefined, shadow: shadow.length === 4 && shadow.every(Number.isFinite) ? shadow : undefined });
    };
    const paint = () => {
      if (!drawing) return; const pose = mover.pose(); drawing.draw(pose);
      // Vùng chạm đi theo thẻ, nên bắt được cả khi thẻ đang lắc.
      const unit = UNIT * scale.current, x = spot.x + CORD_LENGTH * Math.sin(pose.swing) * unit, y = spot.y - (CORD_LENGTH * (1 - Math.cos(pose.swing)) - pose.drop) * unit;
      if (grip.current) grip.current.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(-(pose.swing + pose.tag * .5)).toFixed(4)}rad) scale(${scale.current})`;
    };
    const awake = () => !closed && seen && !document.hidden && !!drawing;
    const frame = (now: number) => { pending = 0; if (!awake()) { last = 0; return; } const more = mover.step(last ? (now - last) / 1000 : 1 / 60); last = now; try { paint(); } catch { giveUp(); return; } if (more) pending = requestAnimationFrame(frame); else last = 0; };
    wake.current = () => { if (awake() && !pending) pending = requestAnimationFrame(frame); };
    const giveUp = () => { if (closed) return; cancelAnimationFrame(pending); pending = 0; drawing?.dispose(); drawing = null; hold.current = null; mover.rest(); setMode('still'); };
    const write = (text: string) => { if (!drawing || closed) return; drawing.print(text, person); wake.current(); };
    // Chữ có dấu nằm trong phần phông nạp sau, nên in lại khi phông đã về.
    print.current = text => { write(text); const kind = `740 40px ${font}`; if (document.fonts && !document.fonts.check(kind, text)) void document.fonts.load(kind, text).then(() => { if (latest.current === text) write(text); }).catch(() => {}); };
    // Trang hiện ra trước, rồi mới dựng thẻ ở nhịp kế tiếp để cú bấm Đăng nhập không bị khựng.
    const start = () => { if (closed) return; try {
      context = sheet.getContext('webgl2', { alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!context || context.isContextLost()) throw new Error('Không có WebGL2');
      drawing = createKeyTag3D(sheet, context, { family: font, name: latest.current, person }); measure();
      mover.drop(-(spot.y / (UNIT * scale.current) + REACH)); paint(); setMode('live'); wake.current(); if (!person) void pictured.then(() => write(latest.current));
    } catch { giveUp(); } };
    // Vào thẳng trang này thì màn hình khởi động còn phủ ở trên: đợi nó rút hết thẻ mới rơi, để không ai lỡ mất.
    let opening = 0; const unwait = whenAppShown(() => { opening = requestAnimationFrame(() => { opening = 0; setTimeout(start); }); });
    const visible = () => { last = 0; if (awake()) { paint(); wake.current(); } };
    const watcher = new IntersectionObserver(entries => { seen = !!entries.at(-1)?.isIntersecting; visible(); }); watcher.observe(box);
    fit.current = () => { measure(); if (awake()) paint(); };
    const sizes = new ResizeObserver(() => fit.current()); sizes.observe(box); if (box.parentElement) sizes.observe(box.parentElement);
    // Đổi giao diện sáng, tối khi trang đang mở thì bóng của thẻ đổi màu theo.
    const themes = new MutationObserver(() => fit.current()); for (const node of [document.documentElement, box.closest('.iphone-shell')]) if (node) themes.observe(node, { attributeFilter: ['data-theme'] });
    const lost = (event: Event) => { event.preventDefault(); giveUp(); }, restored = () => { if (!closed) setAttempt(count => count + 1); };
    document.addEventListener('visibilitychange', visible); sheet.addEventListener('webglcontextlost', lost); sheet.addEventListener('webglcontextrestored', restored);
    return () => { closed = true; unwait(); cancelAnimationFrame(opening); cancelAnimationFrame(pending); watcher.disconnect(); sizes.disconnect(); themes.disconnect(); document.removeEventListener('visibilitychange', visible); sheet.removeEventListener('webglcontextlost', lost); sheet.removeEventListener('webglcontextrestored', restored); drawing?.dispose(); drawing = null; wake.current = () => {}; fit.current = () => {}; print.current = () => {};
      // Đã rời trang thì trả luôn bộ nhớ đồ hoạ, vì iPhone chỉ cho mở vài ô 3D cùng lúc.
      if (!sheet.isConnected) context?.getExtension('WEBGL_lose_context')?.loseContext(); };
  }, [attempt]);
  useEffect(() => { latest.current = label; print.current(label); }, [label]);
  useEffect(() => { fit.current(); }, [side]);
  // Vùng chạm vừa hiện ra: vẽ thêm một khung để đặt nó đúng chỗ, kể cả khi thẻ đang đứng yên.
  useEffect(() => { if (mode === 'live') wake.current(); }, [mode]);

  const start = (event: PointerEvent<HTMLDivElement>) => { if (mode !== 'live' || hold.current || event.button !== 0) return; try { event.currentTarget.setPointerCapture(event.pointerId); } catch {} hold.current = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, at: event.timeStamp }; motion.current?.grab(); wake.current(); };
  const move = (event: PointerEvent<HTMLDivElement>) => { const held = hold.current; if (held?.id !== event.pointerId) return; const dx = event.clientX - held.x, dy = event.clientY - held.y; if (Math.hypot(dx, dy) > 6) held.moved = true; const unit = UNIT * scale.current; motion.current?.drag(dx / unit, dy / unit); wake.current(); };
  const end = (event: PointerEvent<HTMLDivElement>) => {
    const held = hold.current; if (held?.id !== event.pointerId) return; hold.current = null; motion.current?.release();
    // Chạm nhẹ mà không kéo: thẻ lắc sang phía đối diện chỗ chạm.
    if (event.type === 'pointerup' && !held.moved && event.timeStamp - held.at < 320) motion.current?.poke(event.clientX < event.currentTarget.getBoundingClientRect().left ? 1 : -1);
    wake.current();
  };
  return <div ref={stage} className="key-stage" data-mode={mode} aria-hidden="true">
    <div className="key-still">{mode === 'still' && <KeyTagStill name={name}/>}</div>
    <canvas ref={canvas}/><i ref={hook} className="key-hook"/>
    {mode === 'live' && <div ref={grip} className="key-grip" onPointerDown={start} onPointerMove={move} onPointerUp={end} onPointerCancel={end} onLostPointerCapture={end}><i/><i/></div>}
  </div>;
}

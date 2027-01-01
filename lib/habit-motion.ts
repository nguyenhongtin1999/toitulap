// Chuyển động khi đánh dấu một thói quen: viên màu bay từ dòng vừa chạm lên đúng chỗ của nó trên tờ lịch.
// Chỉ là phần nhìn: dữ liệu đã lưu xong trước khi gọi, máy không chạy được hoạt ảnh thì bỏ qua.

export type HabitMark = { id: string; on: boolean; /** Vừa xong thói quen cuối cùng của hôm nay. */ all: boolean };
const POP = 'cubic-bezier(.3,1.5,.5,1)';
const play = (element: Element | null | undefined, frames: Keyframe[], options: KeyframeAnimationOptions) => {
  if (element && typeof element.animate === 'function') return element.animate(frames, { easing: 'cubic-bezier(.22,1,.36,1)', ...options });
};

export function playHabitMark(page: HTMLElement, { id, on, all }: HabitMark) {
  const row = page.querySelector(`[data-habit="${id}"]`), button = row?.querySelector('.tq-mark'), calendar = page.querySelector('.tq-calendar');
  play(button, [{ transform: 'scale(.7)' }, { transform: 'none' }], { duration: 380, easing: POP });
  if (!on) return;
  play(row?.querySelector('.tq-tile img'), [{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-9deg) scale(1.1)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  play(calendar?.querySelector('.tq-calendar-loop'), [{ transform: 'rotate(0)' }, { transform: `rotate(${all ? 360 : 16}deg)` }, ...(all ? [] : [{ transform: 'rotate(0)' }])], { duration: all ? 1100 : 700, delay: all ? 420 : 380 });
  if (all) play(calendar?.querySelector('.tq-calendar-stars'), [{ transform: 'scale(.3) rotate(-40deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, delay: 620, fill: 'backwards', easing: POP });

  const disc = page.querySelector<HTMLElement>(`[data-disc="${id}"]`), color = disc?.querySelector<HTMLImageElement>('.tq-disc-on');
  if (!button || !disc || !color || typeof color.animate !== 'function') return;
  const from = button.getBoundingClientRect(), to = disc.getBoundingClientRect(), frame = page.getBoundingClientRect(), scroller = page.closest('.mini-app-scroll')?.getBoundingClientRect();
  // Tờ lịch đã cuộn khuất dưới thanh tiêu đề: viên chỉ nảy tại chỗ, không bay ra ngoài màn hình.
  if (!to.width || to.top < (scroller?.top ?? 0) + 100) { play(color, [{ transform: 'scale(0)' }, { transform: 'none' }], { duration: 420, easing: POP }); return; }
  const zoom = frame.width / page.offsetWidth || 1, near = (value: number) => value / zoom;
  const fly = color.cloneNode() as HTMLImageElement;
  fly.className = 'tq-fly'; fly.style.cssText = `left:${near(to.left - frame.left)}px;top:${near(to.top - frame.top)}px;width:${near(to.width)}px`;
  page.appendChild(fly);
  const dx = near(from.left + from.width / 2 - to.left - to.width / 2), dy = near(from.top + from.height / 2 - to.top - to.height / 2);
  const flight = fly.animate([
    { transform: `translate(${dx}px,${dy}px) scale(.55)`, opacity: .2 },
    { transform: `translate(${dx * .62}px,${dy * .34 - 34}px) scale(1.25) rotate(-50deg)`, opacity: 1, offset: .5 },
    { transform: 'none', opacity: 1 },
  ], { duration: 540, easing: 'cubic-bezier(.4,.1,.3,1)' });
  const land = () => fly.remove();
  flight.onfinish = flight.oncancel = land;
  setTimeout(land, 1200); // phòng khi trình duyệt tạm dừng hoạt ảnh giữa chừng
  color.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 520 });
  play(color, [{ transform: 'scale(1.32)' }, { transform: 'scale(.92)' }, { transform: 'none' }], { duration: 300, delay: 530 });
}

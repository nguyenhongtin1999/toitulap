// Chuyển động của chồng thẻ ở trang Tiến độ: thẻ vừa xem bay ra bên trái rồi về cuối chồng, các thẻ sau trồi lên một bậc.
// Vị trí đứng yên của từng thẻ nằm ở app/progress-bento.css (data-at); ở đây chỉ diễn đoạn đường ở giữa, máy không chạy
// được hoạt ảnh thì thẻ vẫn đổi đúng chỗ.

export type DeckMove = { /** Thẻ đang ở trên cùng trước khi lật. */ front: number; step: 1 | -1; /** Ngón tay đã kéo thẻ đi bao xa. */ x: number };
const EASE = 'cubic-bezier(.25,1,.35,1)', AWAY = 'translateX(-118%) rotate(-9deg)';
/** Thẻ thứ mấy tính từ trên xuống; từ thẻ thứ tư trở đi nằm khuất hẳn phía sau. */
export const deckPlace = (index: number, front: number, count: number) => (index - front + count) % count;
export const held = (x: number) => `translateX(${x.toFixed(1)}px) rotate(${(x * .03).toFixed(2)}deg)`;
const pose = (place: number): Keyframe => { const depth = Math.min(place, 3); return { transform: `translateY(${depth * 13}px) scale(${1 - depth * .055})`, opacity: place > 2 ? 0 : 1 }; };

export function playDeck(deck: HTMLElement, { front, step, x }: DeckMove) {
  const cards = [...deck.children].filter((card): card is HTMLElement => card instanceof HTMLElement && typeof card.animate === 'function'), count = cards.length;
  const now = (front + step + count) % count;
  for (const [index, card] of cards.entries()) {
    card.getAnimations().forEach(running => running.cancel());
    const was = deckPlace(index, front, count), place = deckPlace(index, now, count), flying = step === 1 ? index === front : index === now;
    if (!flying) { card.animate([index === front && x ? { transform: held(x), opacity: 1 } : pose(was), pose(place)], { duration: 430, easing: EASE }); continue; }
    card.style.zIndex = '30';
    const flight = card.animate(step === 1 ? [{ transform: held(x), opacity: 1 }, { transform: AWAY, opacity: 1 }] : [{ transform: AWAY, opacity: 1 }, { transform: 'none', opacity: 1 }], { duration: 430, easing: EASE });
    const land = () => { card.style.zIndex = ''; };
    flight.oncancel = land;
    // Chồng chỉ có hai, ba thẻ thì thẻ vừa bay đi lộ ra ngay phía sau: cho nó trồi lên thay vì hiện đột ngột.
    flight.onfinish = () => { land(); if (step === 1 && place < 3) card.animate([pose(3), pose(place)], { duration: 200, easing: EASE }); };
  }
}
/** Ngón tay nhả ra khi chưa kéo đủ xa: thẻ trở về chỗ cũ. */
export const settleCard = (card: HTMLElement, x: number) => { if (typeof card.animate === 'function') card.animate([{ transform: held(x) }, { transform: 'none' }], { duration: 260, easing: EASE }); };
/** Hình của ngày vừa đánh dấu xong nảy lên. */
export const popDay = (picture: Element | null | undefined) => { if (picture && typeof picture.animate === 'function') picture.animate([{ transform: 'scale(.3) rotate(-25deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 620, easing: 'cubic-bezier(.3,1.5,.5,1)' }); };

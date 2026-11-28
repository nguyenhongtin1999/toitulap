// Plus and Pro are preview designs for visitors. The verified Admin can try them.
// The server enforces the entitlement for account writes and restored sessions.
export const AVATAR_FRAMES = Object.freeze([
  { id: 'none', name: 'Nguyên bản', note: 'Giữ nét riêng của bạn.', available: true, badge: 'none', label: '', shortLabel: '' },
  { id: 'newcomer', name: 'Người mới', note: 'Một khởi đầu, nhiều điều mới.', available: true, badge: 'sprout', label: 'Người mới', shortLabel: 'Mới' },
  { id: 'sunshine', name: 'Nắng vàng', note: 'Một chút nắng cho ngày của bạn.', available: true, badge: 'sun', label: 'Nắng vàng', shortLabel: 'Nắng' },
  { id: 'ocean', name: 'Đại dương', note: 'Nhẹ nhàng theo nhịp của riêng mình.', available: true, badge: 'waves', label: 'Đại dương', shortLabel: 'Biển' },
  { id: 'blossom', name: 'Hoa nở', note: 'Lớn lên từ những điều nhỏ bé.', available: true, badge: 'flower', label: 'Hoa nở', shortLabel: 'Hoa' },
  { id: 'aurora', name: 'Cực quang', note: 'Sắc màu cho những ý tưởng mới.', available: true, badge: 'sparkles', label: 'Cực quang', shortLabel: 'Sắc' },
  { id: 'plus', name: 'Plus', note: 'Ánh bạc tinh tế, sắc tím thanh lịch.', available: false, badge: 'gem', label: 'Plus', shortLabel: 'Plus' },
  { id: 'pro', name: 'Pro', note: 'Sắc vàng sang trọng, dấu ấn riêng.', available: false, badge: 'crown', label: 'Pro', shortLabel: 'Pro' },
]);

/** @param {unknown} value */
export function avatarFrameFor(value) {
  return AVATAR_FRAMES.find(frame => frame.id === value) || AVATAR_FRAMES[0];
}

/** @param {unknown} value @param {boolean} [allowPremium] */
export function normalizeAvatarFrame(value, allowPremium = false) {
  const frame = avatarFrameFor(value);
  return frame.available || allowPremium ? frame.id : 'none';
}

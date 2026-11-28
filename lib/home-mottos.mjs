import { HOME_MOTTOS } from '../content/home-mottos.mjs';

export function nextMottoIndex(index) {
  return ((index + 1) % HOME_MOTTOS.length + HOME_MOTTOS.length) % HOME_MOTTOS.length;
}

export function mottoOnVisibility(index, wasVisible, visible) {
  return visible && !wasVisible ? nextMottoIndex(index) : index;
}

export function mottoAtEnd({ scrollTop, scrollHeight, clientHeight, hasScrolled, wasVisible = false }) {
  return hasScrolled && clientHeight > 0 && scrollTop >= 0 && scrollHeight - clientHeight - scrollTop <= (wasVisible ? 28 : 12);
}

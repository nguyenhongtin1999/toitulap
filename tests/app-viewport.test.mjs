import test from 'node:test';
import assert from 'node:assert/strict';
import {installAppViewportGuard} from '../lib/app-viewport.mjs';

const event = (type, fields = {}, cancelable = true) => {
  const value = new Event(type, {cancelable});
  for (const [key, field] of Object.entries(fields)) Object.defineProperty(value, key, {value:field});
  return value;
};

test('Safari gesture starts and changes cannot zoom the page', () => {
  const target = new EventTarget(), cleanup = installAppViewportGuard(target);
  for (const type of ['gesturestart','gesturechange']) {
    const value = event(type); target.dispatchEvent(value);
    assert.equal(value.defaultPrevented, true);
  }
  cleanup();
});

test('multi-touch movement cancels browser zoom without swallowing custom handlers', () => {
  const target = new EventTarget(), cleanup = installAppViewportGuard(target);
  let customMoves = 0;
  target.addEventListener('touchmove', () => customMoves++);
  for (const count of [1,2,3]) {
    const value = event('touchmove', {touches:Array(count).fill({})}); target.dispatchEvent(value);
    assert.equal(value.defaultPrevented, count > 1);
  }
  assert.equal(customMoves, 3);
  cleanup();
});

test('trackpad pinch is cancelled while ordinary wheel scrolling stays native', () => {
  const target = new EventTarget(), cleanup = installAppViewportGuard(target);
  for (const ctrlKey of [false,true]) {
    const value = event('wheel', {ctrlKey}); target.dispatchEvent(value);
    assert.equal(value.defaultPrevented, ctrlKey);
  }
  cleanup();
});

test('focus, single-touch taps, text editing and custom pointer events remain available', () => {
  const target = new EventTarget(), cleanup = installAppViewportGuard(target);
  for (const type of ['touchstart','touchend','pointerdown','pointermove','click','focusin','beforeinput','keydown']) {
    const value = event(type); target.dispatchEvent(value);
    assert.equal(value.defaultPrevented, false, type);
  }
  const value = event('gesturechange', {}, false); target.dispatchEvent(value);
  assert.equal(value.defaultPrevented, false);
  cleanup();
});

test('unmount removes listeners and remount does not retain stale zoom guards', () => {
  const target = new EventTarget(), first = installAppViewportGuard(target);
  first();
  const unmounted = event('gesturestart'); target.dispatchEvent(unmounted);
  assert.equal(unmounted.defaultPrevented, false);
  const second = installAppViewportGuard(target);
  const mounted = event('gesturestart'); target.dispatchEvent(mounted);
  assert.equal(mounted.defaultPrevented, true);
  second();
  for (const [type,fields] of [['gesturechange',{}],['touchmove',{touches:[{},{}]}],['wheel',{ctrlKey:true}]]) {
    const value = event(type,fields); target.dispatchEvent(value);
    assert.equal(value.defaultPrevented, false, type);
  }
});

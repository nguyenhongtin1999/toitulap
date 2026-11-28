/** Safari may ignore viewport scale limits, so cancel only browser zoom gestures.
 *  Do not consume ordinary scrolling, focus, keyboard or custom pointer events.
 *  @param {Document} target
 */
export function installAppViewportGuard(target) {
  const options = { capture: true, passive: false };
  /** @param {Event} event */
  const preventGesture = event => {
    if (event.cancelable) event.preventDefault();
  };
  /** @param {TouchEvent} event */
  const preventMultiTouchZoom = event => {
    if (event.touches.length > 1 && event.cancelable) event.preventDefault();
  };
  /** @param {WheelEvent} event */
  const preventTrackpadZoom = event => {
    if (event.ctrlKey && event.cancelable) event.preventDefault();
  };

  target.addEventListener("gesturestart", preventGesture, options);
  target.addEventListener("gesturechange", preventGesture, options);
  target.addEventListener("touchmove", preventMultiTouchZoom, options);
  target.addEventListener("wheel", preventTrackpadZoom, options);

  return () => {
    target.removeEventListener("gesturestart", preventGesture, options);
    target.removeEventListener("gesturechange", preventGesture, options);
    target.removeEventListener("touchmove", preventMultiTouchZoom, options);
    target.removeEventListener("wheel", preventTrackpadZoom, options);
  };
}

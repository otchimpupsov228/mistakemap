// Small motion helpers. Most motion lives in CSS (src/styles/motion.css);
// these are the few effects that need JavaScript.
//
// Every effect checks the "reduce motion" setting first. Some people get
// dizzy or sick from movement on screen, so if they've asked their device for
// less motion, we skip the movement and just show the final result.

/** True if the person has turned on "reduce motion" on their device. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Counts a number up from 0 to its value, quickly at first, then slowing down
 * (ease-out), like a scoreboard settling. Takes about 0.7 seconds.
 */
export function countUp(node: HTMLElement, to: number, duration = 700): void {
  node.textContent = String(to);
  // Skip it if motion is reduced, or if the page is hidden (a background tab
  // doesn't draw frames, so the number would sit at 0).
  if (prefersReducedMotion() || document.hidden || to === 0) return;

  const start = performance.now();
  const step = (now: number) => {
    const t = Math.min((now - start) / duration, 1); // 0 → 1 over the duration
    const eased = 1 - Math.pow(1 - t, 3); // ease-out: fast start, gentle stop
    node.textContent = String(Math.round(eased * to));
    if (t < 1) requestAnimationFrame(step);
  };
  node.textContent = '0';
  requestAnimationFrame(step);
}

/**
 * Restarts a CSS animation class on an element. Removing and re-adding a
 * class doesn't replay the animation by itself; reading offsetWidth in between
 * makes the browser notice the change.
 */
export function replayClass(node: HTMLElement, className: string): void {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}

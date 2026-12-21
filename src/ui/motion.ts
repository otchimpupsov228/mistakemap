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
 * Restarts a CSS animation class on an element. Removing and re-adding a
 * class doesn't replay the animation by itself; reading offsetWidth in between
 * makes the browser notice the change.
 */
export function replayClass(node: HTMLElement, className: string): void {
  node.classList.remove(className);
  void node.offsetWidth;
  node.classList.add(className);
}

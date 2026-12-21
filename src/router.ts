// A tiny "hash router". The part of the URL after # (like #/log) picks the
// screen. Changing the hash doesn't reload the page, and it works on any
// static host with no server setup, which is perfect for Cloudflare Pages.

/**
 * A screen draws itself into the container. `params` holds parts like :id from the path.
 * It may return a cleanup function, which runs when you leave the screen
 * (the dashboard uses this to remove its charts properly).
 */
export type View = (container: HTMLElement, params: Record<string, string>) => void | (() => void);

export interface Route {
  path: string; // e.g. '/log', or '/edit/:id' where :id can be anything
  title: string; // shown in the browser tab
  view: View;
  navPath?: string; // which nav link to highlight, if not this route's own path
}

/** Checks a path like '/edit/abc' against a pattern like '/edit/:id'. */
export function matchPath(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/');
  const pathParts = path.split('/');
  if (patternParts.length !== pathParts.length) return null;

  const params: Record<string, string> = {};
  for (let i = 0; i < patternParts.length; i++) {
    if (patternParts[i].startsWith(':')) {
      if (pathParts[i] === '') return null; // a :param can't be empty
      params[patternParts[i].slice(1)] = decodeURIComponent(pathParts[i]);
    } else if (patternParts[i] !== pathParts[i]) {
      return null;
    }
  }
  return params;
}

export function startRouter(routes: Route[], container: HTMLElement, defaultPath: string): void {
  let cleanup: void | (() => void);
  let enterTimer: ReturnType<typeof setTimeout> | undefined;

  function show(): void {
    const path = location.hash.slice(1); // '#/log' -> '/log'

    let route: Route | undefined;
    let params: Record<string, string> | null = null;
    for (const candidate of routes) {
      params = matchPath(candidate.path, path);
      if (params) {
        route = candidate;
        break;
      }
    }
    if (!route || !params) {
      location.replace(`#${defaultPath}`); // unknown address: go to the default screen
      return;
    }

    document.title = `${route.title} · MistakeMap`;
    if (cleanup) cleanup(); // let the old screen tidy up
    container.replaceChildren(); // clear the old screen
    cleanup = route.view(container, params);

    // Highlight the current link in the nav (aria-current also tells screen readers).
    const navHref = `#${route.navPath ?? route.path}`;
    for (const link of document.querySelectorAll('.nav a')) {
      if (link.getAttribute('href') === navHref) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    // Play the entrance animation (see .is-entering in motion.css), then
    // remove the class so later re-draws on the same screen don't replay it.
    container.classList.remove('is-entering');
    void container.offsetWidth; // makes the browser restart the animation
    container.classList.add('is-entering');
    clearTimeout(enterTimer);
    enterTimer = setTimeout(() => container.classList.remove('is-entering'), 900);

    // Move keyboard/screen-reader focus to the new screen's heading.
    container.querySelector<HTMLElement>('h1')?.focus();
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', show);
  show();
}

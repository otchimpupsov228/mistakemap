// A tiny "hash router". The part of the URL after # (like #/log) picks the
// screen. Changing the hash doesn't reload the page, and it works on any
// static host with no server setup, which is perfect for Cloudflare Pages.

/** A screen draws itself into the container it is given. */
export type View = (container: HTMLElement) => void;

export interface Route {
  path: string; // e.g. '/log'
  title: string; // shown in the browser tab
  view: View;
}

export function startRouter(routes: Route[], container: HTMLElement, defaultPath: string): void {
  function show(): void {
    const path = location.hash.slice(1); // '#/log' -> '/log'
    const route = routes.find((r) => r.path === path);
    if (!route) {
      location.replace(`#${defaultPath}`); // unknown address: go to the default screen
      return;
    }

    document.title = `${route.title} · MistakeMap`;
    container.replaceChildren(); // clear the old screen
    route.view(container);

    // Highlight the current link in the nav (aria-current also tells screen readers).
    for (const link of document.querySelectorAll('.nav a')) {
      if (link.getAttribute('href') === `#${path}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }

    // Move keyboard/screen-reader focus to the new screen's heading.
    container.querySelector<HTMLElement>('h1')?.focus();
    window.scrollTo(0, 0);
  }

  window.addEventListener('hashchange', show);
  show();
}

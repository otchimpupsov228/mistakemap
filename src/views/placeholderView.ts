import type { View } from '../router';
import { el } from '../ui/dom';

/** A temporary screen for features that haven't been built yet. */
export function placeholderView(title: string, description: string): View {
  return (container) => {
    container.append(
      el('section', { className: 'card' }, [
        el('h1', { text: title, attrs: { tabindex: '-1' } }),
        el('p', { className: 'muted', text: description }),
        el('p', {}, [el('a', { text: 'Log a mistake', attrs: { href: '#/log' } })]),
      ]),
    );
  };
}

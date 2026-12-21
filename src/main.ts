import './styles.css';
import { el } from './ui/dom';

// The screens the app will have. Each one gets built in a later milestone.
const NAV_ITEMS = [
  { href: '#/dashboard', label: 'Dashboard' },
  { href: '#/log', label: 'Log' },
  { href: '#/mistakes', label: 'Mistakes' },
  { href: '#/plan', label: 'Plan' },
  { href: '#/data', label: 'Data' },
];

function buildShell(): HTMLElement {
  const nav = el(
    'nav',
    { className: 'nav', attrs: { 'aria-label': 'Main' } },
    NAV_ITEMS.map((item) => el('a', { text: item.label, attrs: { href: item.href } })),
  );

  const header = el('header', { className: 'header' }, [
    el('a', { className: 'brand', text: 'MistakeMap', attrs: { href: '#/dashboard' } }),
    nav,
  ]);

  const main = el('main', { className: 'main', attrs: { id: 'main' } }, [
    el('section', { className: 'card' }, [
      el('h1', { text: 'MistakeMap' }),
      el('p', {
        className: 'muted',
        text: 'Track the past-paper mistakes you make, find your weakest topics, and get a weekly plan to fix them.',
      }),
      el('p', { text: 'Setup is done. The screens are coming in the next milestones.' }),
    ]),
  ]);

  return el('div', { className: 'shell' }, [header, main]);
}

document.querySelector('#app')!.append(buildShell());

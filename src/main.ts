import './styles/index.css';
import { startRouter, type Route } from './router';
import { storageWorks } from './storage';
import { el } from './ui/dom';
import { icon, type IconName } from './ui/icons';
import { dashboardView } from './views/dashboardView';
import { dataView } from './views/dataView';
import { editView } from './views/editView';
import { listView } from './views/listView';
import { logView } from './views/logView';
import { planView } from './views/planView';

// Every screen in the app.
const ROUTES: Route[] = [
  { path: '/dashboard', title: 'Dashboard', view: dashboardView },
  { path: '/log', title: 'Log a mistake', view: logView },
  { path: '/mistakes', title: 'Mistakes', view: listView },
  { path: '/edit/:id', title: 'Edit mistake', view: editView, navPath: '/mistakes' },
  { path: '/plan', title: 'Weekly plan', view: planView },
  { path: '/data', title: 'Your data', view: dataView },
];

const NAV_ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: '#/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { href: '#/log', label: 'Log', icon: 'log' },
  { href: '#/mistakes', label: 'Mistakes', icon: 'mistakes' },
  { href: '#/plan', label: 'Plan', icon: 'plan' },
  { href: '#/data', label: 'Data', icon: 'data' },
];

const nav = el(
  'nav',
  { className: 'nav', attrs: { 'aria-label': 'Main' } },
  // The icons only show on phones, in the bottom tab bar.
  NAV_ITEMS.map((item) => el('a', { attrs: { href: item.href } }, [icon(item.icon), el('span', { text: item.label })])),
);

const header = el('header', { className: 'header' }, [
  el('a', { className: 'brand', attrs: { href: '#/dashboard' } }, [
    // The same map-pin mark as the favicon. Empty alt: the text next to it is the name.
    el('img', { className: 'brand-mark', attrs: { src: '/favicon.svg', alt: '', width: '28', height: '28' } }),
    'MistakeMap',
  ]),
  nav,
]);

const main = el('main', { className: 'main', attrs: { id: 'main' } });

// If the browser blocks storage, nothing can be saved: say so clearly on every screen.
const storageWarning = storageWorks()
  ? null
  : el('div', { className: 'storage-warning', attrs: { role: 'alert' } }, [
      el('strong', { text: "MistakeMap can't save in this browser. " }),
      'Storage is blocked (for example by a private window or by blocking all site data). Anything you enter will be lost when you close the page.',
    ]);

document.querySelector('#app')!.append(...[header, storageWarning, main].filter((part): part is HTMLElement => Boolean(part)));
startRouter(ROUTES, main, '/dashboard');

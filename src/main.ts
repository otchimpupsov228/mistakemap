import './styles/index.css';
import { startRouter, type Route } from './router';
import { storageWorks } from './storage';
import { el } from './ui/dom';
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

const NAV_ITEMS = [
  { href: '#/dashboard', label: 'Dashboard' },
  { href: '#/log', label: 'Log' },
  { href: '#/mistakes', label: 'Mistakes' },
  { href: '#/plan', label: 'Plan' },
  { href: '#/data', label: 'Data' },
];

const nav = el(
  'nav',
  { className: 'nav', attrs: { 'aria-label': 'Main' } },
  NAV_ITEMS.map((item) => el('a', { text: item.label, attrs: { href: item.href } })),
);

const header = el('header', { className: 'header' }, [
  el('a', { className: 'brand', text: 'MistakeMap', attrs: { href: '#/dashboard' } }),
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

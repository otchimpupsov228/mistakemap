import './styles.css';
import { startRouter, type Route } from './router';
import { el } from './ui/dom';
import { logView } from './views/logView';
import { placeholderView } from './views/placeholderView';

// Every screen in the app. The ones marked "placeholder" are built in later milestones.
const ROUTES: Route[] = [
  {
    path: '/dashboard',
    title: 'Dashboard',
    view: placeholderView('Dashboard', 'Your weakest topics and mistake patterns will appear here.'),
  },
  { path: '/log', title: 'Log a mistake', view: logView },
  {
    path: '/mistakes',
    title: 'Mistakes',
    view: placeholderView('Mistakes', 'A list of everything you have logged will appear here.'),
  },
  { path: '/plan', title: 'Weekly plan', view: placeholderView('Weekly plan', 'Your plan for the week will appear here.') },
  { path: '/data', title: 'Your data', view: placeholderView('Your data', 'Export and import will appear here.') },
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

document.querySelector('#app')!.append(header, main);
startRouter(ROUTES, main, '/dashboard');

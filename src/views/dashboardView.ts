import type { Chart } from 'chart.js';
import { formatDayMonth, todayISO } from '../logic/dates';
import { totalMarks } from '../logic/filters';
import {
  errorTypeCounts,
  mistakesPerWeek,
  mostCommonErrorType,
  weakestTopics,
  type ErrorTypeStat,
  type TopicStat,
  type WeekStat,
} from '../logic/stats';
import { ERROR_TYPE_LABELS, SUBJECT_LABELS, SUBJECTS } from '../options';
import type { View } from '../router';
import { loadData } from '../storage';
import type { Mistake, Subject } from '../types';
import { BAR_STYLE, categoryAxis, createBarChart, TOOLTIP_STYLE, valueAxis } from '../ui/charts';
import { el } from '../ui/dom';
import { loadSampleButton, sampleBanner } from '../ui/sample';
import { showMistakesFor } from './listView';

// The Dashboard: where you stand at a glance.
// Order on the page = order of importance:
//   1. your weakest topic (the one thing to act on)
//   2. three headline numbers
//   3. charts: weakest topics, types of mistake, mistakes per week
// Every chart also has a "Show as a table" version for screen readers.

const WEEKS_SHOWN = 8;

// Kept outside the view so the subject you picked is remembered.
let subjectFilter: Subject | '' = '';

export const dashboardView: View = (container) => {
  let charts: Chart[] = [];
  let resizeObserver: ResizeObserver | null = null;

  function cleanup(): void {
    charts.forEach((chart) => chart.destroy());
    charts = [];
    resizeObserver?.disconnect();
    resizeObserver = null;
  }

  function render(): void {
    cleanup();
    const all = loadData().mistakes;

    if (all.length === 0) {
      container.replaceChildren(welcome(render));
      return;
    }

    const mistakes = subjectFilter ? all.filter((m) => m.subject === subjectFilter) : all;
    const parts = [
      header(render),
      sampleBanner(render),
      mistakes.length === 0
        ? el('section', { className: 'card empty-state' }, [
            el('h2', { text: `No ${SUBJECT_LABELS[subjectFilter as Subject]} mistakes yet` }),
            el('p', { className: 'muted', text: 'Pick another subject, or log a mistake for this one.' }),
            el('a', { className: 'btn btn-primary', text: 'Log a mistake', attrs: { href: '#/log' } }),
          ])
        : el('div', { className: 'dashboard' }, [
            heroCard(mistakes),
            statTiles(mistakes),
            topicsCard(mistakes),
            typesCard(mistakes),
            weeksCard(mistakes),
          ]),
    ];
    container.replaceChildren(...parts.filter((part): part is HTMLElement => Boolean(part)));

    // Charts and the segmented bar measure themselves, so they're finished
    // after they're on the page.
    for (const finish of pendingCharts.splice(0)) charts.push(finish());
    const segbar = container.querySelector<HTMLElement>('.segbar');
    if (segbar) {
      fitSegmentLabels(segbar);
      resizeObserver = new ResizeObserver(() => fitSegmentLabels(segbar));
      resizeObserver.observe(segbar);
    }
  }

  render();
  return cleanup;
};

// Charts can only be drawn once their canvas is on the page, so the cards
// queue a "finish" step here and render() runs them after inserting the cards.
const pendingCharts: (() => Chart)[] = [];

// ---------- Header ----------

function header(render: () => void): HTMLElement {
  const select = el(
    'select',
    {
      attrs: { id: 'dashboard-subject' },
      on: {
        change: () => {
          subjectFilter = select.value as Subject | '';
          render();
          document.getElementById('dashboard-subject')?.focus();
        },
      },
    },
    [
      el('option', { text: 'All subjects', attrs: { value: '' } }),
      ...SUBJECTS.map((s) => el('option', { text: SUBJECT_LABELS[s], attrs: { value: s } })),
    ],
  );
  select.value = subjectFilter;

  return el('div', { className: 'page-header' }, [
    el('h1', { text: 'Dashboard', attrs: { tabindex: '-1' } }),
    el('div', { className: 'field filter inline-filter' }, [
      el('label', { text: 'Showing', attrs: { for: 'dashboard-subject' } }),
      select,
    ]),
  ]);
}

// ---------- 1. Weakest topic (the hero) ----------

function heroCard(mistakes: Mistake[]): HTMLElement {
  const [top] = weakestTopics(mistakes, 1);
  const marks = plural(top.marksLost, 'mark');
  return el('section', { className: 'card hero' }, [
    el('p', { className: 'eyebrow', text: 'Your weakest topic' }),
    el('p', { className: 'hero-topic', text: top.topic }),
    el('p', {
      className: 'muted',
      text: `${SUBJECT_LABELS[top.subject]} · ${marks} lost in ${plural(top.count, 'mistake')}`,
    }),
    el('div', { className: 'hero-actions' }, [
      el('button', {
        className: 'btn btn-primary btn-small',
        text: 'See these mistakes',
        attrs: { type: 'button' },
        on: { click: () => showMistakesFor({ subject: top.subject, topic: top.topic.toLowerCase() }) },
      }),
      el('a', { className: 'btn btn-secondary btn-small', text: 'Plan my week', attrs: { href: '#/plan' } }),
    ]),
  ]);
}

// ---------- 2. Headline numbers ----------

function statTiles(mistakes: Mistake[]): HTMLElement {
  const weeks = mistakesPerWeek(mistakes, todayISO(), 2);
  const [lastWeek, thisWeek] = weeks;
  return el('section', { className: 'tiles', attrs: { 'aria-label': 'Totals' } }, [
    tile('Mistakes logged', mistakes.length),
    tile('Marks lost', totalMarks(mistakes)),
    tile('This week', thisWeek.count, `Last week: ${lastWeek.count}`),
  ]);
}

function tile(label: string, value: number, detail?: string): HTMLElement {
  // The real number is shown from the start, so the tiles always agree with
  // the charts (and screen readers only ever read the final value). The motion
  // in motion.css only fades it into focus; the digits never change.
  return el('div', { className: 'tile' }, [
    el('p', { className: 'tile-label', text: label }),
    el('p', { className: 'tile-value', text: String(value) }),
    detail && el('p', { className: 'tile-detail', text: detail }),
  ]);
}

// ---------- 3a. Weakest topics: ranked horizontal bars ----------

function topicsCard(mistakes: Mistake[]): HTMLElement {
  const topics = weakestTopics(mistakes, 5);
  const showSubject = subjectFilter === ''; // with all subjects, say which subject each topic is
  const label = (t: TopicStat) => (showSubject ? `${t.topic} (${SUBJECT_LABELS[t.subject]})` : t.topic);

  const canvas = chartCanvas(
    `Bar chart of marks lost by topic. ${topics.map((t) => `${label(t)}: ${t.marksLost}`).join('; ')}.`,
  );
  const box = el('div', { className: 'chart-box', style: { height: `${topics.length * 48 + 40}px` } }, [canvas]);

  pendingCharts.push(() =>
    createBarChart(canvas, {
      type: 'bar',
      data: {
        // On narrow screens a two-line label (topic, then subject) fits better.
        labels: topics.map((t) => (showSubject ? [t.topic, SUBJECT_LABELS[t.subject]] : t.topic)),
        datasets: [{ data: topics.map((t) => t.marksLost), ...BAR_STYLE }],
      },
      options: {
        indexAxis: 'y', // horizontal bars: long topic names stay readable
        layout: { padding: { right: 28 } }, // room for the value at the bar's tip
        scales: { x: valueAxis(), y: categoryAxis() },
        plugins: {
          tooltip: {
            ...TOOLTIP_STYLE,
            callbacks: {
              title: (items) => label(topics[items[0].dataIndex]),
              label: (item) => {
                const t = topics[item.dataIndex];
                return `${plural(t.marksLost, 'mark')} lost · ${plural(t.count, 'mistake')}`;
              },
            },
          },
          valueLabels: { which: 'all' },
        },
      },
    }),
  );

  return chartCard(
    'Weakest topics',
    'Marks lost per topic, most first',
    box,
    tableView(
      ['Topic', 'Subject', 'Marks lost', 'Mistakes'],
      topics.map((t) => [t.topic, SUBJECT_LABELS[t.subject], String(t.marksLost), String(t.count)]),
    ),
  );
}

// ---------- 3b. Types of mistake: one bar split into parts ----------

function typesCard(mistakes: Mistake[]): HTMLElement {
  const stats = errorTypeCounts(mistakes);
  const total = mistakes.length;
  const top = mostCommonErrorType(mistakes)!; // there's at least one mistake here
  const percent = (s: ErrorTypeStat) => Math.round((s.count / total) * 100);
  const describe = (s: ErrorTypeStat) => `${ERROR_TYPE_LABELS[s.errorType]}: ${plural(s.count, 'mistake')} (${percent(s)}%)`;

  // Each part's width is its share. A type with 0 mistakes draws nothing.
  const bar = el(
    'div',
    { className: 'segbar', attrs: { role: 'img', 'aria-label': `Types of mistake. ${stats.map(describe).join('; ')}.` } },
    stats
      .filter((s) => s.count > 0)
      .map((s) =>
        el('div', { className: `segbar-part seg-${s.errorType}`, style: { flexGrow: String(s.count) }, attrs: { title: describe(s) } }, [
          el('span', { className: 'segbar-label', text: `${percent(s)}%` }),
        ]),
      ),
  );

  const legend = el(
    'ul',
    { className: 'legend' },
    stats.map((s) =>
      el('li', {}, [
        el('span', { className: `legend-dot seg-${s.errorType}`, attrs: { 'aria-hidden': 'true' } }),
        el('span', { text: ERROR_TYPE_LABELS[s.errorType] }),
        el('span', { className: 'legend-count', text: String(s.count) }),
      ]),
    ),
  );

  return chartCard(
    'Types of mistake',
    `Most common: ${ERROR_TYPE_LABELS[top.errorType]} (${top.count} of ${plural(total, 'mistake')})`,
    el('div', {}, [bar, legend]),
    tableView(
      ['Type', 'Mistakes', 'Share', 'Marks lost'],
      stats.map((s) => [ERROR_TYPE_LABELS[s.errorType], String(s.count), `${percent(s)}%`, String(s.marksLost)]),
    ),
  );
}

/** Hides a part's % label when the part is too narrow to fit it (never clip text). */
function fitSegmentLabels(bar: HTMLElement): void {
  for (const label of bar.querySelectorAll<HTMLElement>('.segbar-label')) {
    label.hidden = false;
    const part = label.parentElement!;
    if (label.offsetWidth + 16 > part.clientWidth) label.hidden = true;
  }
}

// ---------- 3c. Mistakes per week: columns ----------

function weeksCard(mistakes: Mistake[]): HTMLElement {
  const weeks = mistakesPerWeek(mistakes, todayISO(), WEEKS_SHOWN);
  const weekLabel = (w: WeekStat, i: number) => (i === weeks.length - 1 ? 'This week' : formatDayMonth(w.weekStart));

  const canvas = chartCanvas(
    `Column chart of mistakes per week, last ${WEEKS_SHOWN} weeks. ${weeks.map((w, i) => `${weekLabel(w, i)}: ${w.count}`).join('; ')}.`,
  );
  const box = el('div', { className: 'chart-box', style: { height: '240px' } }, [canvas]);

  pendingCharts.push(() =>
    createBarChart(canvas, {
      type: 'bar',
      data: {
        labels: weeks.map(weekLabel),
        datasets: [{ data: weeks.map((w) => w.count), ...BAR_STYLE }],
      },
      options: {
        layout: { padding: { top: 20 } }, // room for this week's number above its column
        scales: { x: categoryAxis(), y: valueAxis() },
        plugins: {
          tooltip: {
            ...TOOLTIP_STYLE,
            callbacks: {
              title: (items) => `Week of ${formatDayMonth(weeks[items[0].dataIndex].weekStart)}`,
              label: (item) => {
                const w = weeks[item.dataIndex];
                return `${plural(w.count, 'mistake')} · ${plural(w.marksLost, 'mark')} lost`;
              },
            },
          },
          valueLabels: { which: 'last' }, // only label this week, so the chart stays calm
        },
      },
    }),
  );

  return chartCard(
    'Mistakes per week',
    `Last ${WEEKS_SHOWN} weeks, by the date you did the paper`,
    box,
    tableView(
      ['Week starting', 'Mistakes', 'Marks lost'],
      weeks.map((w) => [formatDayMonth(w.weekStart), String(w.count), String(w.marksLost)]),
    ),
  );
}

// ---------- Shared pieces ----------

function chartCanvas(description: string): HTMLCanvasElement {
  // A canvas is just pixels to a screen reader, so it gets a text description.
  return el('canvas', { attrs: { role: 'img', 'aria-label': description } });
}

function chartCard(title: string, subtitle: string, body: HTMLElement, table: HTMLElement): HTMLElement {
  return el('section', { className: 'card chart-card' }, [
    el('h2', { text: title }),
    el('p', { className: 'chart-subtitle', text: subtitle }),
    body,
    table,
  ]);
}

/** The same numbers as a plain table, folded away until you open it. */
function tableView(headers: string[], rows: string[][]): HTMLElement {
  return el('details', { className: 'table-view' }, [
    el('summary', { text: 'Show as a table' }),
    el('table', {}, [
      el('thead', {}, [el('tr', {}, headers.map((h) => el('th', { text: h, attrs: { scope: 'col' } })))]),
      el('tbody', {}, rows.map((row) => el('tr', {}, row.map((cell) => el('td', { text: cell }))))),
    ]),
  ]);
}

/** "1 mark", "3 marks" */
function plural(n: number, word: string): string {
  return `${n} ${n === 1 ? word : `${word}s`}`;
}

// ---------- First visit ----------

function welcome(render: () => void): HTMLElement {
  return el('section', { className: 'card welcome' }, [
    el('h1', { text: 'Welcome to MistakeMap', attrs: { tabindex: '-1' } }),
    el('p', {
      className: 'muted',
      text: 'Stop repeating the same past-paper mistakes. Your data stays in this browser: no account, nothing uploaded.',
    }),
    el('ol', { className: 'steps' }, [
      step('Log', 'After marking a paper, log each question you lost marks on, and why.'),
      step('See', 'This dashboard shows your weakest topics and your most common kind of mistake.'),
      step('Fix', 'Get a short weekly plan of topics to redo, and tick them off.'),
    ]),
    el('div', { className: 'empty-actions' }, [
      el('a', { className: 'btn btn-primary', text: 'Log your first mistake', attrs: { href: '#/log' } }),
      loadSampleButton(render),
    ]),
  ]);
}

function step(title: string, text: string): HTMLElement {
  return el('li', {}, [el('strong', { text: title }), el('span', { text })]);
}

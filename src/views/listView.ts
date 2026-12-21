import { formatDate, todayISO } from '../logic/dates';
import { filterMistakes, NO_FILTERS, sortNewestFirst, topicOptions, totalMarks, type Filters } from '../logic/filters';
import { makeSampleMistakes } from '../logic/sampleData';
import { ERROR_TYPE_LABELS, ERROR_TYPES, SUBJECT_LABELS, SUBJECTS } from '../options';
import type { View } from '../router';
import {
  addSampleData,
  clearSampleData,
  deleteMistake,
  hasSampleData,
  loadData,
  restoreMistake,
} from '../storage';
import type { Mistake } from '../types';
import { el } from '../ui/dom';

// The Mistakes screen: filter, edit and delete what you've logged.

// Kept outside the view so your filters are still set when you come back
// from editing a mistake.
let filters: Filters = { ...NO_FILTERS };

// The last deleted mistake, so it can be put back with Undo.
let lastDeleted: { mistake: Mistake; index: number } | null = null;

export const listView: View = (container) => {
  lastDeleted = null; // a fresh visit starts without an Undo message

  function render(focusSelector?: string): void {
    const all = loadData().mistakes;
    const parts = [
      el('div', { className: 'page-header' }, [
        el('h1', { text: 'Mistakes', attrs: { tabindex: '-1' } }),
        all.length > 0 && el('a', { className: 'btn btn-primary btn-small', text: 'Log a mistake', attrs: { href: '#/log' } }),
      ]),
      undoMessage(render),
      hasSampleData() && sampleBanner(render),
      all.length === 0 ? emptyState(render) : listSection(all, render),
    ];
    // Drop the parts that aren't shown right now (null or false).
    container.replaceChildren(...parts.filter((part): part is HTMLElement => Boolean(part)));
    if (focusSelector) container.querySelector<HTMLElement>(focusSelector)?.focus();
  }

  render();
};

// ---------- Parts of the screen ----------

function listSection(all: Mistake[], render: (focus?: string) => void): HTMLElement {
  // If the chosen topic no longer exists (e.g. after a delete), drop that filter.
  const topics = topicOptions(all, filters.subject);
  if (filters.topic && !topics.some((t) => t.value === filters.topic)) {
    filters = { ...filters, topic: '' };
  }

  const shown = sortNewestFirst(filterMistakes(all, filters));
  const anyFilter = filters.subject !== '' || filters.topic !== '' || filters.errorType !== '';
  const marks = totalMarks(shown);

  const clearFilters = () => {
    filters = { ...NO_FILTERS };
    render('#filter-subject');
  };

  return el('section', { className: 'card' }, [
    el('div', { className: 'filters', attrs: { role: 'group', 'aria-label': 'Filter mistakes' } }, [
      filterSelect(
        'subject',
        'Subject',
        'All subjects',
        SUBJECTS.map((s) => ({ value: s, label: SUBJECT_LABELS[s] })),
        filters.subject,
        (value) => {
          filters = { ...filters, subject: value as Filters['subject'], topic: '' };
          render('#filter-subject');
        },
      ),
      filterSelect('topic', 'Topic', 'All topics', topics, filters.topic, (value) => {
        filters = { ...filters, topic: value };
        render('#filter-topic');
      }),
      filterSelect(
        'errorType',
        'Type',
        'All types',
        ERROR_TYPES.map((t) => ({ value: t, label: ERROR_TYPE_LABELS[t] })),
        filters.errorType,
        (value) => {
          filters = { ...filters, errorType: value as Filters['errorType'] };
          render('#filter-errorType');
        },
      ),
    ]),

    el('div', { className: 'list-summary' }, [
      el('p', {
        text: `Showing ${shown.length} of ${all.length} ${all.length === 1 ? 'mistake' : 'mistakes'} · ${marks} ${marks === 1 ? 'mark' : 'marks'} lost`,
        attrs: { 'aria-live': 'polite' },
      }),
      anyFilter && el('button', { className: 'btn-link', text: 'Clear filters', attrs: { type: 'button' }, on: { click: clearFilters } }),
    ]),

    shown.length === 0
      ? el('div', { className: 'empty-state empty-state-small' }, [
          el('h2', { text: 'No mistakes match these filters' }),
          el('p', { className: 'muted', text: 'Try a different subject, topic or type.' }),
          el('button', { className: 'btn btn-secondary', text: 'Clear filters', attrs: { type: 'button' }, on: { click: clearFilters } }),
        ])
      : el('ul', { className: 'mistake-list' }, shown.map((m) => mistakeCard(m, render))),
  ]);
}

function mistakeCard(m: Mistake, render: (focus?: string) => void): HTMLElement {
  const marks = `${m.marksLost} ${m.marksLost === 1 ? 'mark' : 'marks'}`;

  const onDelete = () => {
    lastDeleted = deleteMistake(m.id);
    // Focus moves to the Undo button, so keyboard users can undo straight away.
    render(lastDeleted ? '#undo-button' : undefined);
  };

  return el('li', { className: 'mistake' }, [
    el('div', { className: 'mistake-head' }, [
      el('h2', { className: 'mistake-title', text: m.questionRef }),
      el('span', { className: 'marks', text: marks }),
    ]),
    el('p', { className: 'mistake-meta', text: `${SUBJECT_LABELS[m.subject]} · ${m.level} · ${m.topic}` }),
    el('p', { className: 'mistake-meta', text: `${m.paper} · ${formatDate(m.date)}` }),
    el('div', { className: 'tags' }, [
      el('span', { className: `tag tag-${m.errorType}`, text: ERROR_TYPE_LABELS[m.errorType] }),
      m.isSample && el('span', { className: 'tag tag-sample', text: 'Sample' }),
    ]),
    m.note && el('p', { className: 'mistake-note', text: m.note }),
    el('div', { className: 'mistake-actions' }, [
      el('a', {
        className: 'btn btn-secondary btn-small',
        text: 'Edit',
        attrs: { href: `#/edit/${encodeURIComponent(m.id)}`, 'aria-label': `Edit ${m.questionRef}` },
      }),
      el('button', {
        className: 'btn btn-danger-quiet btn-small',
        text: 'Delete',
        attrs: { type: 'button', 'aria-label': `Delete ${m.questionRef}` },
        on: { click: onDelete },
      }),
    ]),
  ]);
}

/** Shown after a delete. Undo is kinder than an "Are you sure?" pop-up. */
function undoMessage(render: (focus?: string) => void): HTMLElement | null {
  if (!lastDeleted) return null;
  const { mistake, index } = lastDeleted;
  return el('div', { className: 'status status-neutral', attrs: { role: 'status' } }, [
    el('span', { text: `Deleted ${mistake.questionRef}.` }),
    el('button', {
      className: 'btn-link',
      text: 'Undo',
      attrs: { type: 'button', id: 'undo-button' },
      on: {
        click: () => {
          restoreMistake(mistake, index);
          lastDeleted = null;
          render('h1');
        },
      },
    }),
  ]);
}

function sampleBanner(render: (focus?: string) => void): HTMLElement {
  return el('div', { className: 'banner', attrs: { role: 'note' } }, [
    el('p', {}, [
      el('strong', { text: 'Sample data is loaded. ' }),
      'These entries are made up and marked "Sample". Your own entries are never touched.',
    ]),
    el('button', {
      className: 'btn btn-secondary btn-small',
      text: 'Clear sample data',
      attrs: { type: 'button' },
      on: {
        click: () => {
          clearSampleData();
          render('h1');
        },
      },
    }),
  ]);
}

function emptyState(render: (focus?: string) => void): HTMLElement {
  return el('section', { className: 'card empty-state' }, [
    el('h2', { text: 'No mistakes logged yet' }),
    el('p', {
      className: 'muted',
      text: 'After you mark a past paper, log each question you lost marks on. MistakeMap then shows your weak spots and plans your revision.',
    }),
    el('div', { className: 'empty-actions' }, [
      el('a', { className: 'btn btn-primary', text: 'Log your first mistake', attrs: { href: '#/log' } }),
      el('button', {
        className: 'btn btn-secondary',
        text: 'Try it with sample data',
        attrs: { type: 'button' },
        on: {
          click: () => {
            addSampleData(makeSampleMistakes(todayISO()));
            render('h1');
          },
        },
      }),
    ]),
  ]);
}

function filterSelect(
  name: string,
  label: string,
  anyLabel: string,
  options: { value: string; label: string }[],
  selected: string,
  onChange: (value: string) => void,
): HTMLElement {
  const id = `filter-${name}`;
  const select = el(
    'select',
    { attrs: { id }, on: { change: () => onChange(select.value) } },
    [
      el('option', { text: anyLabel, attrs: { value: '' } }),
      ...options.map((o) => el('option', { text: o.label, attrs: { value: o.value } })),
    ],
  );
  select.value = selected;
  return el('div', { className: 'field filter' }, [el('label', { text: label, attrs: { for: id } }), select]);
}

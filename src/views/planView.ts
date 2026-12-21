import { formatDate, todayISO } from '../logic/dates';
import {
  BASE_MINUTES,
  generatePlan,
  LONGER_MINUTES,
  planPreview,
  planProgress,
  RECENT_DAYS,
  TIMED_MINUTES,
  TOPICS_PER_WEEK,
} from '../logic/plan';
import { weekStart } from '../logic/stats';
import { SUBJECT_LABELS } from '../options';
import type { View } from '../router';
import { loadData, savePlan, setPlanItemDone } from '../storage';
import type { PlanItem, WeeklyPlan } from '../types';
import { el } from '../ui/dom';
import { prefersReducedMotion, replayClass } from '../ui/motion';
import { loadSampleButton, sampleBanner } from '../ui/sample';
import { showMistakesFor } from './listView';

// The Weekly plan screen: make a plan from your own mistakes, then tick items off.
// The plan is saved, so your ticks are still there when you come back.

export const planView: View = (container) => {
  function render(focusId?: string): void {
    const { mistakes, plan } = loadData();
    const thisWeek = weekStart(todayISO());
    const current = plan && plan.weekStart === thisWeek ? plan : null;

    const parts = [
      el('div', { className: 'page-header' }, [
        el('div', {}, [
          el('h1', { text: "This week's plan", attrs: { tabindex: '-1' } }),
          el('p', { className: 'muted page-subtitle', text: `Week of ${formatDate(thisWeek)}` }),
        ]),
      ]),
      sampleBanner(() => render()),
      mistakes.length === 0
        ? noMistakes(() => render())
        : current
          ? planCard(current, render)
          : startCard(plan, planPreview(mistakes), () => {
              savePlan(generatePlan(mistakes, todayISO()));
              render('h1');
            }),
      mistakes.length > 0 && howItWorks(),
    ];
    container.replaceChildren(...parts.filter((part): part is HTMLElement => Boolean(part)));
    if (focusId) container.querySelector<HTMLElement>(focusId)?.focus();
  }

  render();
};

// ---------- No plan yet this week ----------

function startCard(lastPlan: WeeklyPlan | null, preview: string | null, onMake: () => void): HTMLElement {
  // If there's a plan from an earlier week, say how it went.
  let lastWeekNote: HTMLElement | null = null;
  if (lastPlan && lastPlan.items.length > 0) {
    const { done, total } = planProgress(lastPlan);
    lastWeekNote = el('p', {
      className: 'muted',
      text: `Your last plan (week of ${formatDate(lastPlan.weekStart)}): ${done} of ${total} done.`,
    });
  }

  return el('section', { className: 'card empty-state' }, [
    el('h2', { text: 'Ready for this week?' }),
    el('p', {
      className: 'muted',
      text: `MistakeMap picks your ${TOPICS_PER_WEEK} weakest topics from your own mistakes, with a time and a tip for each.`,
    }),
    lastWeekNote,
    el('button', { className: 'btn btn-primary', text: 'Make my plan', attrs: { type: 'button' }, on: { click: onMake } }),
    // A taste of the plan, so the page is useful before the click.
    preview && el('p', { className: 'plan-preview', text: preview }),
  ]);
}

function noMistakes(onChange: () => void): HTMLElement {
  return el('section', { className: 'card empty-state' }, [
    el('h2', { text: 'Nothing to plan yet' }),
    el('p', {
      className: 'muted',
      text: 'Your plan is made from the mistakes you log. Log a few from your last past paper, then come back.',
    }),
    el('div', { className: 'empty-actions' }, [
      el('a', { className: 'btn btn-primary', text: 'Log a mistake', attrs: { href: '#/log' } }),
      loadSampleButton(onChange),
    ]),
  ]);
}

// ---------- The plan ----------

function planCard(plan: WeeklyPlan, render: (focusId?: string) => void): HTMLElement {
  const progress = planProgress(plan);
  const allDone = progress.total > 0 && progress.done === progress.total;
  const percent = progress.total === 0 ? 0 : Math.round((progress.minutesDone / progress.minutesTotal) * 100);

  const remake = () => {
    // Uses your latest mistakes; ticks on topics that are still in the plan are kept.
    savePlan(generatePlan(loadData().mistakes, todayISO(), plan));
    render('#remake-button');
  };

  return el('section', { className: 'card plan' }, [
    el('div', { className: 'plan-progress' }, [
      el('p', {
        className: 'plan-progress-text',
        attrs: { 'aria-live': 'polite' },
        text: `${progress.done} of ${progress.total} done · ${progress.minutesDone} of ${progress.minutesTotal} minutes`,
      }),
      // A meter: the filled part shows minutes done. Blue on a lighter blue track.
      el('div', {
        className: 'meter',
        attrs: { role: 'progressbar', 'aria-label': 'Minutes done', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(percent) },
      }, [meterFill(percent)]),
    ]),

    allDone &&
      el('div', { className: 'status status-success', attrs: { role: 'status' } }, [
        el('strong', { text: 'All done for this week. ' }),
        'Nice work. Log the mistakes from your next paper and the plan will move on to new topics.',
      ]),

    el('ul', { className: 'plan-list' }, plan.items.map((item) => planItem(item, render))),

    el('div', { className: 'plan-footer' }, [
      el('button', {
        className: 'btn btn-secondary btn-small',
        text: 'Remake plan',
        attrs: { type: 'button', id: 'remake-button' },
        on: { click: remake },
      }),
      el('p', { className: 'muted', text: 'Uses your latest mistakes. Ticks on topics still in the plan are kept.' }),
    ]),
  ]);
}

// The meter's last width, so after a re-draw it slides from there to the new
// width instead of jumping. (null = first time: it grows from 0.)
let lastPercent: number | null = null;

function meterFill(percent: number): HTMLElement {
  // The real width is set straight away, so it's always correct...
  const fill = el('div', { className: 'meter-fill', style: { width: `${percent}%` } });
  // ...and an animation (Web Animations API) only shows it sliding there.
  const from = lastPercent ?? 0;
  if (from !== percent && !prefersReducedMotion()) {
    fill.animate([{ width: `${from}%` }, { width: `${percent}%` }], {
      duration: 600,
      easing: 'cubic-bezier(0.23, 1, 0.32, 1)', // the same ease-out as the CSS
    });
  }
  lastPercent = percent;
  return fill;
}

function planItem(item: PlanItem, render: (focusId?: string) => void): HTMLElement {
  const checkboxId = `plan-${item.id.replace(/[^a-z0-9]/gi, '-')}`;
  const title = item.kind === 'topic' ? `Redo ${item.topic}` : 'Timed practice';

  const checkbox = el('input', {
    // A name of its own: some browsers leave struck-through text (a ticked
    // title) out of the label, so the topic would go missing for screen readers.
    attrs: { type: 'checkbox', id: checkboxId, 'aria-label': `${title}, ${SUBJECT_LABELS[item.subject]} · ${item.minutes} min` },
    on: {
      change: () => {
        setPlanItemDone(item.id, checkbox.checked);
        render(`#${checkboxId}`); // keep focus on the same checkbox
        // The screen was re-drawn, so find the new checkbox and give only
        // this one the little "pop" (see .just-ticked in motion.css).
        const fresh = document.getElementById(checkboxId);
        if (fresh && checkbox.checked) replayClass(fresh, 'just-ticked');
      },
    },
  });
  checkbox.checked = item.done;

  return el('li', { className: `plan-item${item.done ? ' is-done' : ''}` }, [
    checkbox,
    el('div', { className: 'plan-item-body' }, [
      el('label', { attrs: { for: checkboxId } }, [
        el('span', { className: 'plan-item-title', text: title }),
        el('span', { className: 'plan-item-meta', text: `${SUBJECT_LABELS[item.subject]} · ${item.minutes} min` }),
      ]),
      el('p', { className: 'plan-item-reason', text: item.reason }),
      el('p', { className: 'plan-item-tip', text: item.tip }),
      item.kind === 'topic' &&
        el('button', {
          className: 'btn-link plan-item-link',
          text: 'See these mistakes',
          attrs: { type: 'button' },
          on: { click: () => showMistakesFor({ subject: item.subject, topic: item.topic!.toLowerCase() }) },
        }),
    ]),
  ]);
}

// ---------- Explanation ----------

function howItWorks(): HTMLElement {
  return el('details', { className: 'card how-it-works' }, [
    el('summary', { text: 'How is this plan made?' }),
    el('ol', {}, [
      el('li', { text: 'Your mistakes are grouped by subject and topic.' }),
      el('li', { text: `Each topic scores the marks you lost there. Marks from the last ${RECENT_DAYS} days count double, so recent problems come first.` }),
      el('li', {
        text: `The ${TOPICS_PER_WEEK} highest-scoring topics go in the plan: ${BASE_MINUTES} minutes each, or ${LONGER_MINUTES} if most of that topic's mistakes were "didn't understand".`,
      }),
      el('li', { text: `If "ran out of time" is your most common mistake, a ${TIMED_MINUTES}-minute timed practice is added.` }),
      el('li', { text: "Each tip matches that topic's most common type of mistake." }),
    ]),
    el('p', { className: 'muted', text: 'No AI and no randomness: the same mistakes always give the same plan.' }),
  ]);
}

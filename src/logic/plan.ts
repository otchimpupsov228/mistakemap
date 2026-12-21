import type { ErrorType, Mistake, PlanItem, Subject, WeeklyPlan } from '../types';
import { addDays } from './dates';
import { SUBJECT_LABELS } from '../options';
import { mostCommonErrorType, weakestTopics, weekStart } from './stats';

// The weekly plan generator. It is rule-based (no AI): the same mistakes on
// the same day always give the same plan, and every rule can be explained.
//
// The rules:
//   1. Group mistakes by subject + topic.
//   2. Score each topic by marks lost. Mistakes from the last 14 days count
//      double, so recent problems come first.
//   3. Pick the 3 highest-scoring topics. Each gets 20 minutes, or 30 if more
//      than half of its mistakes were "didn't understand" (those need more time).
//   4. If "ran out of time" is your most common type of mistake overall,
//      add one 30-minute timed-practice item.
//   5. Each item says why it was picked, and gives a tip based on that
//      topic's most common type of mistake.

export const TOPICS_PER_WEEK = 3;
/** The plan screen shows a preview line once there are at least this many mistakes. */
export const PREVIEW_MIN_MISTAKES = 3;
export const RECENT_DAYS = 14;
export const BASE_MINUTES = 20;
export const LONGER_MINUTES = 30;
export const TIMED_MINUTES = 30;

/** How to spend the time, depending on the kind of mistake. */
export const TIPS: Record<ErrorType, string> = {
  careless: 'Redo the questions slowly, checking each line as you go.',
  forgot: 'Write the key formulas or facts from memory first, then redo the questions.',
  misunderstood: 'Go over the method in your notes or textbook first, then redo the questions.',
  time: 'Redo the questions with a timer running, aiming for about a minute per mark.',
};

interface TopicGroup {
  subject: Subject;
  topic: string;
  mistakes: Mistake[];
  marksLost: number;
  recentMarks: number;
  score: number;
}

/**
 * Makes the plan for the week that `today` falls in.
 * If `previous` is a plan for the same week, items that are still in the new
 * plan keep their ticks, so remaking the plan never loses your progress.
 */
export function generatePlan(mistakes: Mistake[], today: string, previous: WeeklyPlan | null = null): WeeklyPlan {
  const thisWeek = weekStart(today);
  const items: PlanItem[] = [];

  // Rules 1-3: the weakest topics, with recent marks counting double.
  for (const group of rankTopics(mistakes, today).slice(0, TOPICS_PER_WEEK)) {
    const top = mostCommonErrorType(group.mistakes)!;
    const misunderstood = group.mistakes.filter((m) => m.errorType === 'misunderstood').length;
    items.push({
      id: `topic:${group.subject}:${group.topic.toLowerCase()}`,
      kind: 'topic',
      subject: group.subject,
      topic: group.topic,
      minutes: misunderstood > group.mistakes.length / 2 ? LONGER_MINUTES : BASE_MINUTES,
      reason: reasonText(group),
      tip: TIPS[top.errorType],
      done: false,
    });
  }

  // Rule 4: timed practice, in the subject where you run out of time most.
  if (mostCommonErrorType(mistakes)?.errorType === 'time') {
    const subject = subjectWithMostTimeMistakes(mistakes);
    items.push({
      id: `timed:${subject}`,
      kind: 'timed',
      subject,
      minutes: TIMED_MINUTES,
      reason: '"Ran out of time" is your most common type of mistake.',
      tip: 'Do one section of a past paper you haven\'t tried, with a timer set to the real time allowed.',
      done: false,
    });
  }

  // Keep ticks from earlier this week for items that are still in the plan.
  if (previous && previous.weekStart === thisWeek) {
    const doneBefore = new Set(previous.items.filter((i) => i.done).map((i) => i.id));
    for (const item of items) item.done = doneBefore.has(item.id);
  }

  return { weekStart: thisWeek, items };
}

/** Groups mistakes by subject + topic and sorts them by score, highest first. */
export function rankTopics(mistakes: Mistake[], today: string): TopicGroup[] {
  const recentFrom = addDays(today, -(RECENT_DAYS - 1)); // today and the 13 days before it
  const groups = new Map<string, TopicGroup>();

  for (const m of mistakes) {
    const key = `${m.subject}|${m.topic.toLowerCase()}`;
    const group = groups.get(key) ?? { subject: m.subject, topic: m.topic, mistakes: [], marksLost: 0, recentMarks: 0, score: 0 };
    const recent = m.date >= recentFrom;
    group.mistakes.push(m);
    group.marksLost += m.marksLost;
    if (recent) group.recentMarks += m.marksLost;
    group.score += recent ? m.marksLost * 2 : m.marksLost;
    groups.set(key, group);
  }

  // Ties: more marks lost overall, then A to Z, so the order never changes at random.
  return [...groups.values()].sort(
    (a, b) => b.score - a.score || b.marksLost - a.marksLost || a.topic.localeCompare(b.topic),
  );
}

function reasonText(group: TopicGroup): string {
  const marks = `${group.marksLost} ${group.marksLost === 1 ? 'mark' : 'marks'}`;
  if (group.recentMarks === 0) return `Lost ${marks} here.`;
  if (group.recentMarks === group.marksLost) return `Lost ${marks} here, all in the last 2 weeks.`;
  return `Lost ${marks} here, ${group.recentMarks} in the last 2 weeks.`;
}

function subjectWithMostTimeMistakes(mistakes: Mistake[]): Subject {
  const counts = new Map<Subject, number>();
  for (const m of mistakes) {
    if (m.errorType === 'time') counts.set(m.subject, (counts.get(m.subject) ?? 0) + 1);
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/** Progress numbers for a plan: items and minutes done. */
export function planProgress(plan: WeeklyPlan): { done: number; total: number; minutesDone: number; minutesTotal: number } {
  const doneItems = plan.items.filter((i) => i.done);
  return {
    done: doneItems.length,
    total: plan.items.length,
    minutesDone: doneItems.reduce((sum, i) => sum + i.minutes, 0),
    minutesTotal: plan.items.reduce((sum, i) => sum + i.minutes, 0),
  };
}

/**
 * A one-line taste of the plan, shown under "Make my plan" before it's made,
 * e.g. "Based on your 16 mistakes, your weakest topic is Integration (Maths)."
 * Uses the same "weakest topic" as the dashboard, so the two always agree.
 * Returns null with fewer than PREVIEW_MIN_MISTAKES: too little to go on.
 */
export function planPreview(mistakes: Mistake[]): string | null {
  if (mistakes.length < PREVIEW_MIN_MISTAKES) return null;
  const [top] = weakestTopics(mistakes, 1);
  return `Based on your ${mistakes.length} mistakes, your weakest topic is ${top.topic} (${SUBJECT_LABELS[top.subject]}).`;
}

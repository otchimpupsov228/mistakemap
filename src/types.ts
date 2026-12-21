// The shape of all the data the app stores.
// Using string "union" types (like 'IGCSE' | 'A-Level') means TypeScript
// will complain if we ever mistype one of these values in the code.

export type Level = 'IGCSE' | 'A-Level';

export type Subject = 'maths' | 'further-maths' | 'physics' | 'computer-science';

export type ErrorType = 'careless' | 'forgot' | 'misunderstood' | 'time';

/** Everything the user fills in when logging a mistake. */
export interface MistakeInput {
  level: Level;
  subject: Subject;
  paper: string; // e.g. "June 2023 Paper 2", in the user's own words
  topic: string; // e.g. "Integration"
  questionRef: string; // e.g. "Q5b, integration by parts"
  marksLost: number; // a whole number, 1 or more
  errorType: ErrorType;
  note?: string; // optional, one line
  date: string; // "YYYY-MM-DD": the day the paper was done, never in the future
}

/** A saved mistake: the input plus a unique id. */
export interface Mistake extends MistakeInput {
  id: string;
  isSample?: boolean; // true for the fake demo entries, so they can be cleared on their own
}

/** One thing to do this week. */
export interface PlanItem {
  id: string; // made from the subject and topic, so the same topic keeps the same id
  kind: 'topic' | 'timed'; // redo a topic, or practise working against the clock
  subject: Subject;
  topic?: string; // only for kind 'topic'
  minutes: number;
  reason: string; // why it's in the plan, e.g. "Lost 14 marks here, 9 in the last 2 weeks."
  tip: string; // how to spend the time
  done: boolean;
}

/** The plan for one week (Monday to Sunday). */
export interface WeeklyPlan {
  weekStart: string; // the Monday, "YYYY-MM-DD"
  items: PlanItem[];
}

/** Everything saved in localStorage, under one key. */
export interface AppData {
  version: 1; // bump this if the format ever changes
  mistakes: Mistake[];
  plan: WeeklyPlan | null; // null until you make your first plan
}

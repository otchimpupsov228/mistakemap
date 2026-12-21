import { todayISO } from '../logic/dates';
import { validateMistake, type FieldErrors } from '../logic/validation';
import {
  ERROR_TYPE_HINTS,
  ERROR_TYPE_LABELS,
  ERROR_TYPES,
  LEVELS,
  MAX_LENGTHS,
  MAX_MARKS_LOST,
  SUBJECT_LABELS,
  SUBJECTS,
} from '../options';
import type { View } from '../router';
import { addMistake, loadData } from '../storage';
import type { Mistake } from '../types';
import { el } from '../ui/dom';

// The "Log a mistake" screen.
// After saving, the paper details (level, subject, paper, date) stay filled in,
// because students usually log several questions from the same paper in a row.

export const logView: View = (container) => {
  const today = todayISO();
  const mistakes = loadData().mistakes;
  const last = mistakes[mistakes.length - 1]; // used to pre-fill level and subject

  // ----- Build the inputs -----
  const subjectSelect = el('select', { attrs: { name: 'subject', required: '' } }, [
    el('option', { text: 'Choose a subject', attrs: { value: '' } }),
    ...SUBJECTS.map((s) => el('option', { text: SUBJECT_LABELS[s], attrs: { value: s } })),
  ]);
  if (last) subjectSelect.value = last.subject;

  // A <datalist> suggests topics you've used before, so "Integration" and
  // "integration " don't end up counted as two different topics.
  const topicSuggestions = el('datalist', { attrs: { id: 'topic-suggestions' } });
  const updateTopicSuggestions = () => {
    const topics = topicsForSubject(loadData().mistakes, subjectSelect.value);
    topicSuggestions.replaceChildren(...topics.map((t) => el('option', { attrs: { value: t } })));
  };
  subjectSelect.addEventListener('change', updateTopicSuggestions);
  updateTopicSuggestions();

  const status = el('div', { className: 'status', attrs: { role: 'status', 'aria-live': 'polite' } });

  const form = el('form', { className: 'form', attrs: { novalidate: '' } }, [
    el('div', { className: 'form-section' }, [
      el('h2', { text: 'Which paper?' }),
      choiceField('level', 'Level', LEVELS.map((l) => ({ value: l, label: l })), 'segmented'),
      el('div', { className: 'field-row' }, [
        field('subject', 'Subject', subjectSelect),
        field('date', 'Date you did it', el('input', { attrs: { type: 'date', name: 'date', value: today, max: today, required: '' } })),
      ]),
      field(
        'paper',
        'Paper',
        textInput('paper', MAX_LENGTHS.paper, 'e.g. June 2023 Paper 2'),
      ),
    ]),

    el('div', { className: 'form-section' }, [
      el('h2', { text: 'Which question?' }),
      el('div', { className: 'field-row' }, [
        field('topic', 'Topic', textInput('topic', MAX_LENGTHS.topic, 'e.g. Integration', { list: 'topic-suggestions' })),
        field(
          'marksLost',
          'Marks lost',
          el('input', {
            attrs: { type: 'number', name: 'marksLost', min: '1', max: String(MAX_MARKS_LOST), step: '1', inputmode: 'numeric', required: '' },
          }),
        ),
      ]),
      topicSuggestions,
      field(
        'questionRef',
        'Question',
        textInput('questionRef', MAX_LENGTHS.questionRef, 'e.g. Q5b, integration by parts'),
        'Your own short reference. Don\'t copy the question text.',
      ),
    ]),

    el('div', { className: 'form-section' }, [
      el('h2', { text: 'What went wrong?' }),
      choiceField(
        'errorType',
        'Type of mistake',
        ERROR_TYPES.map((t) => ({ value: t, label: ERROR_TYPE_LABELS[t], hint: ERROR_TYPE_HINTS[t] })),
        'cards',
      ),
      field(
        'note',
        'Note (optional)',
        textInput('note', MAX_LENGTHS.note, 'e.g. Forgot the minus sign when differentiating cos', { required: null }),
        'One line to remind future you.',
      ),
    ]),

    el('div', { className: 'form-actions' }, [
      el('button', { className: 'btn btn-primary', text: 'Save mistake', attrs: { type: 'submit' } }),
    ]),
    status,
  ]);

  // Pre-select the level used last time, so repeat entries are quicker.
  if (last) checkRadio(form, 'level', last.level);

  // Clear a field's error as soon as the user starts fixing it.
  form.addEventListener('input', (event) => {
    const wrapper = (event.target as HTMLElement).closest<HTMLElement>('[data-field]');
    if (wrapper) setFieldError(wrapper, undefined);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault(); // stop the browser reloading the page

    const formData = new FormData(form);
    const text = (name: string) => {
      const value = formData.get(name);
      return typeof value === 'string' ? value : undefined;
    };

    // Form inputs always give text, so marks lost is turned into a number here.
    // An empty box becomes 0, which validation then rejects.
    const result = validateMistake(
      {
        level: text('level'),
        subject: text('subject'),
        paper: text('paper'),
        topic: text('topic'),
        questionRef: text('questionRef'),
        marksLost: Number(text('marksLost') ?? ''),
        errorType: text('errorType'),
        note: text('note'),
        date: text('date'),
      },
      todayISO(),
    );

    showErrors(form, result.ok ? {} : result.errors);
    if (!result.ok) {
      setStatus(status, 'error', ['Please fix the highlighted fields.']);
      form.querySelector<HTMLElement>('.has-error input, .has-error select')?.focus();
      return;
    }

    const saved = addMistake(result.value);
    if (!saved) {
      setStatus(status, 'error', [
        "Couldn't save. Your browser may be blocking storage (for example in a private window).",
      ]);
      return;
    }

    // Clear the question details, keep the paper details for the next entry.
    for (const name of ['topic', 'questionRef', 'marksLost', 'note']) {
      (form.elements.namedItem(name) as HTMLInputElement).value = '';
    }
    for (const radio of form.querySelectorAll<HTMLInputElement>('input[name="errorType"]')) {
      radio.checked = false;
    }
    updateTopicSuggestions();

    setStatus(status, 'success', [
      `Saved ${saved.questionRef} (${saved.marksLost} ${saved.marksLost === 1 ? 'mark' : 'marks'}). Log another from this paper, or `,
      el('a', { text: 'see all your mistakes', attrs: { href: '#/mistakes' } }),
      '.',
    ]);
    (form.elements.namedItem('topic') as HTMLInputElement).focus();
  });

  container.append(
    el('section', { className: 'card' }, [
      el('h1', { text: 'Log a mistake', attrs: { tabindex: '-1' } }),
      el('p', { className: 'muted', text: 'Just marked a past paper? Log each question you lost marks on.' }),
      form,
    ]),
  );
};

// ---------- Helpers ----------

/** Unique topics already used for a subject, sorted A–Z (ignoring upper/lower case). */
function topicsForSubject(mistakes: Mistake[], subject: string): string[] {
  const byLowerCase = new Map<string, string>();
  for (const m of mistakes) {
    if (m.subject === subject) byLowerCase.set(m.topic.toLowerCase(), m.topic);
  }
  return [...byLowerCase.values()].sort((a, b) => a.localeCompare(b));
}

function textInput(
  name: string,
  maxLength: number,
  placeholder: string,
  extra: Record<string, string | null> = {},
): HTMLInputElement {
  const attrs: Record<string, string> = {
    type: 'text',
    name,
    maxlength: String(maxLength),
    placeholder,
    autocomplete: 'off',
    required: '',
  };
  // Passing null for an attribute removes it (used to make the note optional).
  for (const [key, value] of Object.entries(extra)) {
    if (value === null) delete attrs[key];
    else attrs[key] = value;
  }
  return el('input', { attrs });
}

/** Wraps an input with its label, an optional hint, and a place for an error message. */
function field(name: string, label: string, control: HTMLElement, hint?: string): HTMLElement {
  const id = `field-${name}`;
  const hintId = `${id}-hint`;
  const errorId = `${id}-error`;
  control.id = id;
  control.setAttribute('aria-describedby', hint ? `${hintId} ${errorId}` : errorId);

  return el('div', { className: 'field', attrs: { 'data-field': name } }, [
    el('label', { text: label, attrs: { for: id } }),
    hint && el('p', { className: 'field-hint', text: hint, attrs: { id: hintId } }),
    control,
    el('p', { className: 'field-error', attrs: { id: errorId } }),
  ]);
}

interface Choice {
  value: string;
  label: string;
  hint?: string;
}

/** A group of radio buttons, styled as a segmented control or as cards. */
function choiceField(name: string, legend: string, choices: Choice[], style: 'segmented' | 'cards'): HTMLElement {
  const errorId = `field-${name}-error`;
  return el('fieldset', { className: `field choice-group ${style}`, attrs: { 'data-field': name, 'aria-describedby': errorId } }, [
    el('legend', { text: legend }),
    el(
      'div',
      { className: 'choices' },
      choices.map((choice) =>
        el('label', { className: 'choice' }, [
          el('input', { attrs: { type: 'radio', name, value: choice.value } }),
          el('span', { className: 'choice-text' }, [
            el('span', { className: 'choice-label', text: choice.label }),
            choice.hint && el('span', { className: 'choice-hint', text: choice.hint }),
          ]),
        ]),
      ),
    ),
    el('p', { className: 'field-error', attrs: { id: errorId } }),
  ]);
}

function checkRadio(form: HTMLFormElement, name: string, value: string): void {
  for (const radio of form.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) {
    radio.checked = radio.value === value;
  }
}

/** Shows (or clears) the error message on every field. */
function showErrors(form: HTMLFormElement, errors: FieldErrors): void {
  for (const wrapper of form.querySelectorAll<HTMLElement>('[data-field]')) {
    const name = wrapper.dataset.field as keyof FieldErrors;
    setFieldError(wrapper, errors[name]);
  }
}

function setFieldError(wrapper: HTMLElement, message: string | undefined): void {
  wrapper.classList.toggle('has-error', Boolean(message));
  wrapper.querySelector('.field-error')!.textContent = message ?? '';
  for (const input of wrapper.querySelectorAll('input, select')) {
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }
}

function setStatus(status: HTMLElement, kind: 'success' | 'error', content: (Node | string)[]): void {
  status.className = `status status-${kind}`;
  status.replaceChildren(...content);
}

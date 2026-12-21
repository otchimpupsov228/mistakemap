import type { View } from '../router';
import { addMistake, loadData } from '../storage';
import { el } from '../ui/dom';
import { createMistakeForm } from './mistakeForm';

// The "Log a mistake" screen.
// After saving, the paper details (level, subject, paper, date) stay filled in,
// because students usually log several questions from the same paper in a row.

export const logView: View = (container) => {
  const mistakes = loadData().mistakes.filter((m) => !m.isSample);
  const last = mistakes[mistakes.length - 1]; // pre-fill level and subject from your last real entry

  const { form } = createMistakeForm({
    initial: last ? { level: last.level, subject: last.subject } : {},
    submitLabel: 'Save mistake',
    onValid(value, api) {
      const saved = addMistake(value);
      if (!saved) {
        api.showStatus('error', [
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
      api.refreshTopicSuggestions();

      const marks = `${saved.marksLost} ${saved.marksLost === 1 ? 'mark' : 'marks'}`;
      api.showStatus('success', [
        `Saved ${saved.questionRef} (${marks}). Log another from this paper, or `,
        el('a', { text: 'see all your mistakes', attrs: { href: '#/mistakes' } }),
        '.',
      ]);
      (form.elements.namedItem('topic') as HTMLInputElement).focus();
    },
  });

  container.append(
    el('section', { className: 'card' }, [
      el('h1', { text: 'Log a mistake', attrs: { tabindex: '-1' } }),
      el('p', { className: 'muted', text: 'Just marked a past paper? Log each question you lost marks on.' }),
      form,
    ]),
  );
};

import { todayISO } from '../logic/dates';
import { makeSampleMistakes } from '../logic/sampleData';
import { addSampleData, clearSampleData, hasSampleData } from '../storage';
import { el } from './dom';

// The sample-data controls, shared by the Dashboard and Mistakes screens.
// `onChange` re-draws the screen after sample data is loaded or cleared.

/** A banner saying sample data is loaded, with a button to clear it. Null if none is loaded. */
export function sampleBanner(onChange: () => void): HTMLElement | null {
  if (!hasSampleData()) return null;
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
          onChange();
        },
      },
    }),
  ]);
}

/** A button that loads the demo entries. */
export function loadSampleButton(onChange: () => void, label = 'Try it with sample data'): HTMLElement {
  return el('button', {
    className: 'btn btn-secondary',
    text: label,
    attrs: { type: 'button' },
    on: {
      click: () => {
        addSampleData(makeSampleMistakes(todayISO()));
        onChange();
      },
    },
  });
}

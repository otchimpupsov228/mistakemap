import type { View } from '../router';
import { getMistake, updateMistake } from '../storage';
import { el } from '../ui/dom';
import { createMistakeForm } from './mistakeForm';

// The Edit screen: the same form as Log, filled in with an existing mistake.
// Reached from the Mistakes list at #/edit/<id>.

export const editView: View = (container, params) => {
  const backLink = el('a', { className: 'back-link', text: '← Back to mistakes', attrs: { href: '#/mistakes' } });
  const mistake = getMistake(params.id);

  if (!mistake) {
    container.append(
      el('section', { className: 'card empty-state' }, [
        el('h1', { text: "That mistake wasn't found", attrs: { tabindex: '-1' } }),
        el('p', { className: 'muted', text: 'It may have been deleted, or the link is out of date.' }),
        el('a', { className: 'btn btn-secondary', text: 'Back to mistakes', attrs: { href: '#/mistakes' } }),
      ]),
    );
    return;
  }

  const { id, isSample: _isSample, ...initial } = mistake;
  const { form } = createMistakeForm({
    initial,
    submitLabel: 'Save changes',
    onValid(value, api) {
      if (!updateMistake(id, value)) {
        api.showStatus('error', ["Couldn't save your changes. Please try again."]);
        return;
      }
      location.hash = '#/mistakes'; // back to the list, which shows the updated entry
    },
  });

  container.append(
    backLink,
    el('section', { className: 'card' }, [
      el('h1', { text: 'Edit mistake', attrs: { tabindex: '-1' } }),
      el('p', { className: 'muted', text: `${mistake.questionRef} · ${mistake.paper}` }),
      form,
    ]),
  );
};

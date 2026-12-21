import { daysBetween, formatDate, todayISO } from '../logic/dates';
import { buildExport, exportFileName, MAX_IMPORT_BYTES, parseImport } from '../logic/importExport';
import type { View } from '../router';
import { clearSampleData, deleteAllData, getLastBackup, loadData, replaceAllData, setLastBackup } from '../storage';
import type { AppData } from '../types';
import { el } from '../ui/dom';
import { loadSampleButton } from '../ui/sample';

// The Data screen: back up (export), restore (import), sample data, and delete.
// Everything happens in your browser. Nothing is uploaded anywhere.

const BACKUP_WARNING_DAYS = 7;

export const dataView: View = (container) => {
  // What the screen is in the middle of doing. Each action changes one of
  // these, then render() redraws the screen from them.
  let pendingImport: { fileName: string; data: AppData; warnings: string[] } | null = null;
  let importError: { error: string; details: string[] } | null = null;
  let confirmingDelete = false;
  let message: { kind: 'success' | 'error'; content: (Node | string)[] } | null = null;

  function render(focusSelector?: string): void {
    const data = loadData();
    container.replaceChildren(
      el('div', { className: 'page-header' }, [el('h1', { text: 'Your data', attrs: { tabindex: '-1' } })]),
      backupReminder(data),
      message
        ? el('div', { className: `status status-${message.kind}`, attrs: { role: 'status', id: 'data-message', tabindex: '-1' } }, message.content)
        : el('div', { className: 'status', attrs: { role: 'status', id: 'data-message', tabindex: '-1' } }),
      exportCard(data),
      importCard(data),
      sampleCard(data),
      deleteCard(data),
    );
    if (focusSelector) container.querySelector<HTMLElement>(focusSelector)?.focus();
  }

  // ---------- Backup reminder ----------

  function backupReminder(data: AppData): HTMLElement {
    const last = getLastBackup();
    const days = last ? daysBetween(last, todayISO()) : null;
    const hasData = data.mistakes.length > 0;
    const overdue = hasData && (days === null || days > BACKUP_WARNING_DAYS);

    let lastText = 'You haven\'t exported a backup yet.';
    if (days === 0) lastText = 'Your last backup was today.';
    else if (days === 1) lastText = 'Your last backup was yesterday.';
    else if (days !== null) lastText = `Your last backup was ${days} days ago (${formatDate(last!)}).`;

    // A warning always has an icon and a label, never colour alone.
    return el('section', { className: `notice ${overdue ? 'notice-warning' : 'notice-info'}`, attrs: { role: 'note' } }, [
      el('span', { className: 'notice-icon', text: overdue ? '!' : 'i', attrs: { 'aria-hidden': 'true' } }),
      el('div', {}, [
        el('p', { className: 'notice-title', text: overdue ? 'Time to back up' : 'Your data stays on this device' }),
        el('p', {
          text: 'MistakeMap saves everything in this browser only. Clearing your browsing data, using a private window, or switching device or browser means it\'s gone. Export a backup regularly.',
        }),
        el('p', { className: 'notice-last', text: lastText }),
      ]),
    ]);
  }

  // ---------- Export ----------

  function exportCard(data: AppData): HTMLElement {
    const download = () => {
      const today = todayISO();
      // Make the file in memory, give it a temporary link, and "click" it to download.
      const text = JSON.stringify(buildExport(data, today), null, 2);
      const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
      const link = el('a', { attrs: { href: url, download: exportFileName(today) } });
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000); // free the memory afterwards

      setLastBackup(today);
      message = { kind: 'success', content: [`Backup saved as ${exportFileName(today)}. Keep it somewhere safe, like your school drive.`] };
      render('#data-message');
    };

    const hasData = data.mistakes.length > 0;
    const contents = `${count(data.mistakes.length, 'mistake')}${data.plan ? ' and your weekly plan' : ''}`;
    return card('Export a backup', [
      el('p', {
        className: 'muted',
        text: hasData
          ? `Downloads one file with your ${contents}. You can import it later, on this device or another one.`
          : 'Nothing to back up yet. Log some mistakes first.',
      }),
      el('button', {
        className: 'btn btn-primary',
        text: 'Download backup',
        attrs: { type: 'button', id: 'export-button', ...(hasData ? {} : { disabled: '' }) },
        on: { click: download },
      }),
    ]);
  }

  // ---------- Import ----------

  function importCard(data: AppData): HTMLElement {
    const input = el('input', {
      className: 'visually-hidden',
      attrs: { type: 'file', id: 'import-file', accept: '.json,application/json' },
      on: { change: () => void readFile(input) },
    });

    const body: (HTMLElement | null)[] = [
      el('p', { className: 'muted', text: 'Restore a backup file exported from MistakeMap. Every entry is checked before anything changes.' }),
      // The real file input is hidden; its label is styled as a button.
      el('div', {}, [
        input,
        el('label', { className: 'btn btn-secondary', text: 'Choose a backup file', attrs: { for: 'import-file' } }),
      ]),
    ];

    if (importError) {
      body.push(
        el('div', { className: 'status status-error', attrs: { role: 'alert', id: 'import-result' } }, [
          el('p', { text: importError.error }),
          importError.details.length > 0 &&
            el('ul', {}, importError.details.map((detail) => el('li', { text: detail }))),
        ]),
      );
    }

    if (pendingImport) {
      const incoming = pendingImport.data;
      const samples = incoming.mistakes.filter((m) => m.isSample).length;
      body.push(
        el('div', { className: 'confirm-box', attrs: { id: 'import-result', tabindex: '-1' } }, [
          el('p', {}, [el('strong', { text: `Ready to import ${pendingImport.fileName}` })]),
          el('ul', {}, [
            el('li', { text: `${count(incoming.mistakes.length, 'mistake')}${samples ? ` (${samples} sample)` : ''}` }),
            el('li', { text: incoming.plan ? `A weekly plan for the week of ${formatDate(incoming.plan.weekStart)}` : 'No weekly plan' }),
            ...pendingImport.warnings.map((warning) => el('li', { text: warning })),
          ]),
          data.mistakes.length > 0 &&
            el('p', {
              className: 'confirm-warning',
              text: `This replaces the ${count(data.mistakes.length, 'mistake')} in this browser. Export a backup first if you might want them back.`,
            }),
          el('div', { className: 'confirm-actions' }, [
            el('button', {
              className: 'btn btn-primary',
              text: data.mistakes.length > 0 ? 'Replace my data' : 'Import',
              attrs: { type: 'button' },
              on: { click: confirmImport },
            }),
            el('button', {
              className: 'btn btn-secondary',
              text: 'Cancel',
              attrs: { type: 'button' },
              on: {
                click: () => {
                  pendingImport = null;
                  render('#import-file');
                },
              },
            }),
          ]),
        ]),
      );
    }

    return card('Import a backup', body);
  }

  async function readFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = ''; // so choosing the same file again still works
    if (!file) return;

    message = null;
    pendingImport = null;
    importError = null;

    if (file.size > MAX_IMPORT_BYTES) {
      importError = { error: 'This file is too big to be a MistakeMap backup.', details: [] };
    } else {
      const result = parseImport(await file.text(), todayISO());
      if (result.ok) pendingImport = { fileName: file.name, data: result.data, warnings: result.warnings };
      else importError = { error: result.error, details: result.details };
    }
    render('#import-result');
  }

  function confirmImport(): void {
    if (!pendingImport) return;
    const imported = pendingImport.data;
    pendingImport = null;
    if (replaceAllData(imported)) {
      message = {
        kind: 'success',
        content: [`Imported ${count(imported.mistakes.length, 'mistake')}. `, el('a', { text: 'Go to your dashboard', attrs: { href: '#/dashboard' } })],
      };
    } else {
      message = { kind: 'error', content: ["Couldn't save the imported data. Your browser may be blocking storage."] };
    }
    render('#data-message');
  }

  // ---------- Sample data ----------

  function sampleCard(data: AppData): HTMLElement {
    const samples = data.mistakes.filter((m) => m.isSample).length;
    return card('Sample data', [
      el('p', {
        className: 'muted',
        text: samples
          ? `${count(samples, 'sample entry', 'sample entries')} loaded. Clearing them keeps your own entries.`
          : 'Made-up entries for trying MistakeMap out. They are marked "Sample" and can be cleared at any time.',
      }),
      samples
        ? el('button', {
            className: 'btn btn-secondary',
            text: 'Clear sample data',
            attrs: { type: 'button', id: 'sample-button' },
            on: {
              click: () => {
                clearSampleData();
                message = { kind: 'success', content: ['Sample data cleared. Your own entries were kept.'] };
                render('#data-message');
              },
            },
          })
        : loadSampleButton(() => {
            message = { kind: 'success', content: ['Sample data loaded. ', el('a', { text: 'See the dashboard', attrs: { href: '#/dashboard' } })] };
            render('#data-message');
          }, 'Load sample data'),
    ]);
  }

  // ---------- Delete everything ----------

  function deleteCard(data: AppData): HTMLElement {
    const hasData = data.mistakes.length > 0 || data.plan !== null;
    // Deleting is permanent, so it takes two clicks, and the second one says exactly what goes.
    return card('Delete all data', [
      el('p', { className: 'muted', text: 'Removes every mistake and your plan from this browser.' }),
      !confirmingDelete
        ? el('button', {
            className: 'btn btn-danger-outline',
            text: 'Delete all data…',
            attrs: { type: 'button', id: 'delete-start', ...(hasData ? {} : { disabled: '' }) },
            on: {
              click: () => {
                confirmingDelete = true;
                render('#delete-confirm');
              },
            },
          })
        : el('div', { className: 'confirm-box confirm-danger' }, [
            el('p', {
              text: `This permanently deletes ${count(data.mistakes.length, 'mistake')}${data.plan ? ' and your weekly plan' : ''}. It can't be undone unless you have a backup file.`,
            }),
            el('div', { className: 'confirm-actions' }, [
              el('button', {
                className: 'btn btn-danger',
                text: 'Delete everything',
                attrs: { type: 'button', id: 'delete-confirm' },
                on: {
                  click: () => {
                    deleteAllData();
                    confirmingDelete = false;
                    message = { kind: 'success', content: ['All data deleted from this browser.'] };
                    render('#data-message');
                  },
                },
              }),
              el('button', {
                className: 'btn btn-secondary',
                text: 'Cancel',
                attrs: { type: 'button' },
                on: {
                  click: () => {
                    confirmingDelete = false;
                    render('#delete-start');
                  },
                },
              }),
            ]),
          ]),
    ]);
  }

  render();
};

// ---------- Helpers ----------

function card(title: string, children: (HTMLElement | null | false)[]): HTMLElement {
  return el('section', { className: 'card data-card' }, [el('h2', { text: title }), ...children]);
}

/** "1 mistake", "3 mistakes" (or a custom plural like "entries"). */
function count(n: number, singular: string, plural = `${singular}s`): string {
  return `${n} ${n === 1 ? singular : plural}`;
}

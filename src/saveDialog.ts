import type { Recovery } from './profileRecovery';
import './saveDialog.css';

interface Choice { label: string; run?: () => void }

/** Native HTML dialogs scope keyboard and pad navigation to these choices.
 * The first button is always safe. Escape and B close without writing. */
function ask(title: string, message: string, choices: Choice[], onBack?: () => void): void {
  const sheet = document.createElement('dialog');
  sheet.className = 'save-dialog';
  sheet.setAttribute('aria-labelledby', 'save-heading');
  sheet.setAttribute('aria-describedby', 'save-message');
  sheet.innerHTML = '<h2 id="save-heading"></h2><p id="save-message"></p><div></div>';
  sheet.querySelector('h2')!.textContent = title;
  sheet.querySelector('p')!.textContent = message;
  choices.forEach(({ label, run }, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.autofocus = !i;
    button.onclick = () => {
      sheet.close();
      sheet.remove();
      run?.();
    };
    sheet.querySelector('div')!.append(button);
  });
  if (onBack) sheet.oncancel = event => {
    event.preventDefault();
    sheet.close();
    sheet.remove();
    onBack();
  };
  sheet.onclose = () => sheet.remove();
  document.body.append(sheet);
  sheet.showModal();
}

export function askReplace(message: string, replace: () => void): void {
  ask('Saved Attempt', message, [{ label: 'Cancel' }, { label: 'Replace', run: replace }]);
}

export function showRecovery(problem: Recovery): void {
  const retry = { label: 'Reload', run: () => location.reload() };
  const later = { label: 'Continue without saving progress' };
  const save = (restore: () => void) => {
    try { restore(); location.reload(); }
    catch {
      ask('Could not restore progress', 'Your profile may have changed or storage may be full. Check the save folder and reload.', [retry, later]);
    }
  };
  const confirm = (title: string, message: string, button: string, run: () => void) => {
    const back = () => showRecovery(problem);
    ask(title, message, [
      { label: 'Cancel', run: back },
      { label: button, run: () => save(run) },
    ], back);
  };
  const why = problem.reason === 'unavailable' ? 'Storage is unavailable.'
    : problem.reason === 'missing' ? 'Your profile is missing.' : 'Your profile could not be read.';
  const detail = problem.copies.length ? 'Choose a local copy to restore.' : 'No usable local backup was found.';
  ask('Recover progress', why + ' ' + detail + ' Your saved Attempt is separate. New unlocks cannot be saved until the profile is available.', [
    retry,
    ...problem.copies.map(copy => ({ label: 'Restore ' + copy.label, run: () =>
      confirm('Restore progress?', copy.label + '. This will load the selected profile and restart Ninefold. Your saved Attempt will stay in place.', 'Restore', copy.restore) })),
    later,
    ...(problem.fresh ? [{ label: 'Start fresh…', run: () =>
      confirm('Start a fresh profile?', 'This resets the profile’s unlocks. A local copy of any damaged file will be kept. Your Attempt and records are separate.', 'Start fresh', problem.fresh!) }] : []),
  ]);
}

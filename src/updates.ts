import { desktop, type UpdateStatus } from './desktop';

let status: UpdateStatus | undefined;
/** Later holds until the next launch, and each edition is a page of its own. */
const LATER = 'ninefold-update-later';

const labels: Record<UpdateStatus, string> = {
  idle: 'Check for Updates',
  checking: 'Checking for updates…',
  current: 'Check for Updates',
  retrying: 'Update failed · Retry now',
  ready: 'Restart to Update',
  app: 'New app required · Check again',
  rejected: 'Update could not start · Check again',
  steam: 'Updates managed by Steam',
  unavailable: 'Download a fresh copy to update',
};

function buildLabel() {
  const build = Number(document.querySelector<HTMLMetaElement>('meta[name="ninefold-build"]')?.content);
  const label = build ? 'Build ' + build : 'Development build';
  if (status === 'current') return label + ' · Up to date';
  if (status === 'retrying') return label + ' · Auto-retry scheduled';
  return label;
}

export function updateSettings(): string {
  if (!desktop()) return '';
  let control = '<span>Download the latest app for update controls</span>';
  if (status === 'steam' || status === 'unavailable') control = `<span>${labels[status]}</span>`;
  else if (status) control = `<button type="button" data-act="update-game" aria-disabled="${status === 'checking'}">${labels[status]}</button>`;
  return `<div class="game-updates" aria-live="polite"><span>${buildLabel()}</span>${control}</div>`;
}

export function updateGame() {
  const updates = desktop()?.updates;
  if (status === 'ready') updates?.restart();
  else if (status !== 'checking') updates?.check();
}

/** Keep both Settings pages current without repainting the game or moving keyboard focus. */
export function watchUpdates() {
  const updates = desktop()?.updates;
  if (!updates) return;
  function show(next: UpdateStatus) {
    if (status === next) return;
    status = next;
    for (const button of document.querySelectorAll<HTMLButtonElement>('.game-updates button')) {
      button.previousElementSibling!.textContent = buildLabel();
      button.textContent = labels[next];
      button.setAttribute('aria-disabled', String(next === 'checking'));
    }
    if (next !== 'ready' || sessionStorage.getItem(LATER) || document.querySelector('.update-notice')) return;
    const notice = document.createElement('aside');
    notice.className = 'update-notice';
    notice.innerHTML = `<span role="status">A Ninefold update is ready. It will open next time you play.</span>
      <button type="button">Restart to Update</button><button type="button">Later</button>`;
    const [restart, later] = notice.querySelectorAll('button');
    restart.onclick = updateGame;
    later.onclick = () => {
      sessionStorage.setItem(LATER, '1');
      notice.remove();
    };
    document.body.append(notice);
  }
  updates.listen(show);
  show(updates.status());
}

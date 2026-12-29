import './observance.css';
import { challenge, result, rules, utcDay, type Receipt } from './daily';
import { AttemptSlot } from './attempt';
import { storage } from './storage';
import { boardOf } from './game/board';
import { INSTRUMENT_DEFS } from './game/instruments';

const env = (import.meta as ImportMeta & { env: { VITE_STANDINGS_URL?: string } }).env;
const endpoint = env.VITE_STANDINGS_URL || '/api/standings';
const receiptKey = 'ninefold-daily-result';
const identityKey = 'ninefold-daily-player';
export const dailySlot = () => new AttemptSlot('ninefold-daily-' + rules);

export function finishDaily(receipt: Receipt) {
  try {
    if (receipt.day !== utcDay() || readDaily(receipt.day)) return;
    result(receipt, receipt.day);
    storage().setItem(receiptKey, JSON.stringify(receipt));
  } catch {
    window.alert('Your daily result could not be saved on this device.');
  }
}

function readDaily(day: string): Receipt | null {
  try {
    const r = JSON.parse(storage().getItem(receiptKey) || 'null');
    if (r?.day !== day || r.rules !== rules) return null;
    result(r, day);
    return r;
  } catch { return null; }
}

function identity() {
  const saved = storage().getItem(identityKey);
  if (saved) return saved;
  const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2,'0')).join('');
  storage().setItem(identityKey, token);
  return token;
}

type Standing = { place: number; players: number; name: string; mine: boolean; kept: number; total: string; day: string };

export function showObservance(begin?: (day: string) => void) {
  if (document.querySelector('dialog[open]')) return;
  const day = utcDay();
  const setup = challenge(day);
  const receipt = readDaily(day);
  const saved = dailySlot().open()?.game;
  const resumable = saved?.seed === setup.seed;
  const dialog = document.createElement('dialog');
  dialog.className = 'observance';
  dialog.setAttribute('aria-labelledby','observance-heading');
  dialog.innerHTML = `
    <button class="dismiss" aria-label="Close">×</button>
    <small>THE DAILY OBSERVANCE · ${day} UTC</small>
    <h2 id="observance-heading">${boardOf(setup.board).name} · ${INSTRUMENT_DEFS[setup.instrument].name}</h2>
    <p>One shared deal. Nine Measures. Finish before midnight UTC.<br>Your regular Attempt stays in its own save.</p>
    <p class="personal"></p>
    <button class="enter" hidden></button>
    <h3>Global standings</h3>
    <nav><button data-scope="today">Today</button><button data-scope="yesterday">Yesterday</button><button data-scope="all">All-time best</button></nav>
    <p role="status"></p>
    <div class="ranks"><table><thead><tr><th>Rank</th><th>Practitioner</th><th>Kept</th><th>Points</th></tr></thead><tbody></tbody></table></div>
    <p>Most Measures kept, then total points. One anonymous result per local profile each day. Scores are unverified.</p>
    <button class="submit" hidden>Publish my score</button>
    <button class="refresh">Refresh</button>`;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
  const personal = get('.personal');
  const enter = get<HTMLButtonElement>('.enter');
  const submit = get<HTMLButtonElement>('.submit');
  const status = get('[role=status]');
  const body = get('tbody');
  if (receipt) {
    const { kept, total } = result(receipt, day);
    personal.textContent = `Your result · ${kept}/9 kept · ${BigInt(total).toLocaleString()} points`;
  } else if (begin) {
    enter.hidden = false;
    enter.textContent = resumable ? 'Continue daily Attempt' : 'Begin daily Attempt';
    enter.onclick = () => {
      dialog.close();
      if (utcDay() !== day || readDaily(day)) return showObservance(begin);
      begin(day);
    };
  }
  let scope = 'today';
  let serial = 0;
  async function refresh(publish = false) {
    const id = ++serial;
    body.replaceChildren();
    submit.hidden = true;
    status.textContent = publish ? 'Publishing…' : 'Opening the register…';
    dialog.querySelectorAll<HTMLButtonElement>('[data-scope]').forEach(b =>
      b.setAttribute('aria-pressed', String(scope === b.dataset.scope)));
    try {
      const response = await fetch(endpoint + '?scope=' + scope, {
        method: publish ? 'POST' : 'GET', signal: AbortSignal.timeout(8000),
        headers: { Authorization: 'Bearer ' + identity(), 'Content-Type': 'application/json' },
        body: publish ? JSON.stringify(receipt) : undefined,
      });
      if (!response.ok) throw Error();
      const data: { today: string; rules: string; rows: Standing[] } = await response.json();
      if (id !== serial) return;
      if (data.rules !== rules || day !== data.today) {
        status.textContent = 'Date or edition differs from the register. Check your clock and game version.';
        return;
      }
      const mine = data.rows.find(row => row.mine);
      status.textContent = mine ? `Your rank · ${mine.place} of ${mine.players}` :
        data.rows.length ? `${data.rows[0].players} ${data.rows[0].players === 1 ? 'practitioner' : 'practitioners'}` : 'No results yet.';
      submit.hidden = !receipt || !!mine || scope !== 'today';
      for (const row of data.rows) {
        const tr = document.createElement('tr');
        if (row.mine) tr.className = 'mine';
        for (const value of [row.place, (row.mine ? 'You · ' : '') + row.name, row.kept, BigInt(row.total).toLocaleString()]) {
          const td = document.createElement('td');
          td.textContent = String(value);
          tr.append(td);
        }
        if (scope === 'all') tr.title = row.day;
        body.append(tr);
      }
    } catch {
      if (id === serial) status.textContent = 'Register unavailable. Play offline or refresh to retry before midnight UTC.';
    }
  }
  dialog.querySelectorAll<HTMLButtonElement>('[data-scope]').forEach(b => {
    b.onclick = () => { scope = b.dataset.scope!; void refresh(); };
  });
  submit.onclick = () => void refresh(true);
  get('.refresh').onclick = () => void refresh();
  get('.dismiss').onclick = () => dialog.close();
  document.body.append(dialog);
  dialog.showModal();
  const timer = window.setInterval(() => {
    if (day !== utcDay()) { dialog.close(); showObservance(begin); }
  }, 1000);
  dialog.onclose = () => { ++serial; clearInterval(timer); dialog.remove(); };
  void refresh();
}

import { careerBook, type Ranked } from './career';
import { watchReplay } from './watchReplay';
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

export function linkedProfile(){
  const match=location.hash.match(/^#practitioner=([a-f0-9]{20})$/);
  if(match&&!document.querySelector('dialog[open]'))careerBook(endpoint,identity,undefined,'profile',match[1]);
}

type Standing = { profile:string; id: number; place: number; players: number; name: string; mine: boolean; kept: number; total: string; day: string };

export function showObservance(begin?: (day: string, ticket?: string) => void, startRanked?:(r:Ranked)=>void, rankedEnd=false) {
  if (document.querySelector('dialog[open]')) return;
  if(rankedEnd)return careerBook(endpoint,identity,undefined,'ranked');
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
    <nav><button class="ranked">Ranked play</button><button class="world">All rankings</button><button class="profile">My profile</button></nav>
    <p>Daily rankings</p>
    <nav><button data-scope="today">Today</button><button data-scope="yesterday">Yesterday</button><button data-scope="all">All-time best</button></nav>
    <p role="status"></p>
    <div class="ranks"><table><thead><tr><th>Rank</th><th>Practitioner</th><th>Percentile</th><th>Kept</th><th>Points</th><th>Replay</th></tr></thead><tbody></tbody></table></div>
    <p>Most Measures kept, then total points. One anonymous result per local profile each day. Scores are checked by replay. Publishing links scores to your public profile. Your daily moves and build become public after midnight UTC.</p>
    <button class="submit" hidden>Publish my score</button>
    <button class="refresh">Refresh</button>`;
  const get = <T extends HTMLElement = HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
  const launch=startRanked?(run:Ranked)=>{dialog.close();startRanked(run);}:undefined;
  get('.world').onclick=()=>careerBook(endpoint,identity,launch);
  get('.profile').onclick=()=>careerBook(endpoint,identity,launch,'profile');
  get('.ranked').onclick=()=>careerBook(endpoint,identity,launch,'ranked');
  const personal = get('.personal');
  const enter = get<HTMLButtonElement>('.enter');
  const submit = get<HTMLButtonElement>('.submit');
  const status = get('[role=status]');
  const body = get('tbody');
  if (receipt) {
    const { kept, total } = result(receipt, day);
    personal.textContent = `Your result · ${kept}/9 kept · ${BigInt(total).toLocaleString()} points`;
    if (receipt.recording?.steps.length) {
      if (!receipt.recording.ticket) personal.append(' · Offline');
      const watch=document.createElement('button');
      watch.textContent='Replay my Attempt';
      watch.onclick=()=>{try { watchReplay(day,receipt.recording!.steps); } catch { status.textContent='This record is unreadable.'; }};
      personal.after(watch);
    }
  } else if (begin) {
    enter.hidden = false;
    enter.textContent = resumable ? 'Continue daily Attempt' : 'Begin daily Attempt';
    enter.onclick = async () => {
      enter.disabled = true;
      let ticket: string | undefined;
      if (!resumable) {
        try {
          const response = await fetch(endpoint+'?start=1', {
            method:'POST', headers:{Authorization:'Bearer '+identity(),'Content-Type':'application/json'},
            body:JSON.stringify(setup),signal:AbortSignal.timeout(6000),
          });
          if (!response.ok) throw Error();
          ticket=(await response.json()).ticket;
          if (!ticket) throw Error();
        } catch {
          if (!dialog.open) return;
          enter.disabled=false;
          if (!window.confirm('Ranked registration unavailable. Start an offline daily without publishing?')) return;
        }
      }
      if (!dialog.open) return;
      dialog.close();
      if (utcDay() !== day || readDaily(day)) return showObservance(begin,startRanked);
      begin(day,ticket);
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
        body: publish && receipt ? JSON.stringify({ ...receipt, recording: undefined, ...receipt.recording }) : undefined,
      });
      if (publish && [403,409,422].includes(response.status)) {
        status.textContent = response.status===409 ? 'A different result was already published.' : 'The register could not verify this Attempt. Your local result is preserved.';
        return;
      }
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
      submit.hidden = !receipt?.recording?.ticket || !!mine || scope !== 'today';
      for (const row of data.rows) {
        const tr = document.createElement('tr');
        if (row.mine) tr.className = 'mine';
        tr.insertCell().textContent=String(row.place);
        const person=document.createElement('button');
        person.textContent=(row.mine?'You · ':'')+row.name;
        person.onclick=()=>careerBook(endpoint,identity,launch,'profile',row.profile);
        tr.insertCell().append(person);
        const percentile=row.players===1?100:Math.round(1000*(row.players-row.place)/(row.players-1))/10;
        for (const value of [percentile+'%',row.kept, BigInt(row.total).toLocaleString()]) {
          const td = document.createElement('td');
          td.textContent = String(value);
          tr.append(td);
        }
        const cell = document.createElement('td');
        if (row.mine || row.day < day) {
          const watch = document.createElement('button');
          watch.textContent = 'Watch';
          watch.onclick = async () => {
            watch.disabled=true;
            try {
              const response=await fetch(endpoint+'?replay='+row.id, {
                headers:{ Authorization:'Bearer '+identity() },signal:AbortSignal.timeout(8000),
              });
              if (!response.ok) throw Error();
              const film=await response.json();
              if (film.rules!==rules || film.day!==row.day || !/^\d{4}-\d{2}-\d{2}$/.test(film.day)) throw Error();
              if(dialog.open) watchReplay(film.day,film.steps);
            } catch { status.textContent='Replay unavailable.'; }
            finally { watch.disabled=false; }
          };
          cell.append(watch);
        } else cell.textContent='Sealed';
        tr.append(cell);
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
    if (day !== utcDay()) { dialog.close(); showObservance(begin,startRanked); }
  }, 1000);
  dialog.onclose = () => { ++serial; clearInterval(timer); dialog.remove(); };
  void refresh();
}

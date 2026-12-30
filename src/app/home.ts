import { dayStreak, msToNextRound, roundNumber, utcDay } from '../engine/day.ts';
import { mean } from '../engine/result.ts';
import { historyChart } from './chart.ts';
import { el, stripHtml } from './dom.ts';
import { store, type Kind, type SavedRound } from './storage.ts';
import { countdown, facts, focusMain } from './ui.ts';

export interface HomeActions { start(kind: Kind): void; progress(): void; preview(): void }

const setting = (id: string, name: string, on: boolean, whenOn: string, whenOff: string): string =>
  `<label class="switch"><span><b>${name}</b><small class="on">${whenOn}</small><small class="off">${whenOff}</small></span><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span class="state" aria-hidden="true"><i class="on">On</i><i class="off">Off</i></span></label>`;

export function homeScreen(root: HTMLElement, today: SavedRound | undefined, go: HomeActions): void {
  const now = Date.now(), daily = store.history('daily'), scores = daily.map((r) => r.score);
  const streak = dayStreak(daily.map((r) => r.day), utcDay(now));
  const isNew = !scores.length;
  root.innerHTML = `
  <main class="home">
    <header><strong>Daily 120</strong><span>${streak > 1 ? `<b class="streak">${streak} days running</b>` : ''}<button class="icon" id="settings" aria-label="Settings"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg></button></span></header>
    <p class="round">Round ${roundNumber(now)}</p>
    <h1>${today ? today.score : '120'}</h1>
    <p class="lead">${today ? 'is your score today.' : 'seconds. Answer as many sums as you can.'}</p>
    ${stripHtml(new Array(120).fill(0), 'One mark for each of the 120 seconds')}
    ${isNew ? '<p class="note left">One mark a second. They rise when you get a sum right.</p>' : ''}
    <button class="main" id="go">${today ? 'See your progress' : "Play today's round"}</button>
    <button class="second" id="practice">${today ? 'Practise' : 'Practise first'}</button>
    <p class="note">${today ? `Round ${roundNumber(now) + 1} opens in ${countdown(msToNextRound(now))}` : isNew ? 'Free, with no sign-up.' : 'One go. Same questions for everyone.'}</p>
    ${isNew ? '' : `<section class="recent"><h2>Your daily rounds</h2>${scores.length > 1 ? historyChart(daily, { show: 30, height: 150, byDate: true }) : ''}${facts([[scores.length < 30 ? 'Average so far' : '30-game average', mean(scores.slice(-30)).toFixed(1)], ['Best', Math.max(...scores)], ['Played', scores.length]])}${today ? '' : '<button class="link" id="progress">See your progress</button>'}</section>`}
    <p class="note foot">Prototype. Scores stay in this browser.</p>
    <dialog id="sheet" aria-labelledby="sheet-title"><form method="dialog">
      <h2 id="sheet-title">Settings</h2>
      ${setting('clear', 'Clear wrong answers for me', store.autoClear(), 'They flash red and disappear', 'They turn red and stay')}
      ${setting('race', 'Race your usual pace', store.race(), 'The track shows if you are ahead', 'No track while you play')}
      <button class="link" type="button" id="preview">Preview the future results screen</button>
      <button class="second" value="done">Done</button>
    </form></dialog>
  </main>`;
  const sheet = el<HTMLDialogElement>(root, '#sheet');
  const on = (id: string, run: () => void) => root.querySelector(id)?.addEventListener('click', run);
  on('#go', () => (today ? go.progress() : go.start('daily')));
  on('#practice', () => go.start('practice'));
  on('#progress', go.progress);
  on('#preview', () => { sheet.close(); go.preview(); });
  on('#settings', () => sheet.showModal());
  sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
  el<HTMLInputElement>(root, '#clear').addEventListener('change', (e) => store.setAutoClear((e.target as HTMLInputElement).checked));
  el<HTMLInputElement>(root, '#race').addEventListener('change', (e) => store.setRace((e.target as HTMLInputElement).checked));
  scrollTo(0, 0);
  focusMain(root);
}

/** Shown once, the first time there is something to race. */
export function raceIntro(root: HTMLElement, rounds: number, start: () => void): void {
  root.innerHTML = `
  <main class="intro">
    <h1>Now race yourself</h1>
    <div class="race demo"><div class="track"><i id="usual" style="left:46%"></i><i id="me" style="left:60%"></i></div><span id="gap" class="up">3 ahead</span></div>
    <ul><li><i class="dot me"></i>Green is you, right now</li><li><i class="dot usual"></i>Amber is your average pace${rounds < 7 ? `, from ${rounds === 1 ? 'one round' : `${rounds} rounds`} so far` : ''}</li><li><i class="dot end"></i>The line is your best score</li></ul>
    <button class="main" id="ready">Start</button>
    <p class="note">You can turn this off in settings.</p>
  </main>`;
  el(root, '#ready').addEventListener('click', start);
  focusMain(root);
}

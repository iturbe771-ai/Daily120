import { roundNumber } from '../engine/day.ts';
import { mean, secondsByOperation, SECTIONS, slowest } from '../engine/result.ts';
import { paceOf } from '../engine/stats.ts';
import { historyChart } from './chart.ts';
import { calmMotion, el, markClass, opSign, stripHtml } from './dom.ts';
import type { Finished } from './play.ts';
import type { Kind, SavedRound } from './storage.ts';
import { facts, focusMain, signed } from './ui.ts';

const NAMES = { '+': 'Addition', '-': 'Subtraction', '×': 'Multiplication', '÷': 'Division' };
const GAMES_FOR_PACE = 7;

/** Always both comparisons: against the average, and against the best. */
function comparison(score: number, before: readonly SavedRound[]): string {
  if (!score) return '<b class="below">No right answers this time</b><small>It counts as 0 in your averages.</small>';
  if (!before.length) return '<b>Your first mark is set</b><small>Next time, beat it.</small>';
  const scores = before.map((r) => r.score), best = Math.max(...scores);
  const gap = Math.round(score - mean(scores.slice(-30)));
  const average = before.length < 30 ? 'your average so far' : 'your 30-game average';
  const first = gap === 0 ? `Level with ${average}` : `${Math.abs(gap)} ${gap > 0 ? 'above' : 'below'} ${average}`;
  const second = score > best ? `<em>New best, by ${score - best}</em>` : score === best ? 'Equals your best' : `Your best is ${best}`;
  return `<b class="${gap < 0 ? 'below' : ''}">${first}</b><small>${second}</small>`;
}

function sections(kind: Kind, now: readonly number[], before: readonly SavedRound[]): string {
  const recent = before.slice(-30);
  const usual = recent.length < GAMES_FOR_PACE ? null
    : Array.from({ length: SECTIONS }, (_, i) => Math.round(mean(recent.map((r) => r.sections[i] ?? 0))));
  const cells = now.map((n, i) => {
    const gap = usual ? n - usual[i]! : 0;
    const look = usual ? paceOf(gap) : '';
    return `<li class="${look}"><b>${n}</b>${usual ? `<small>${signed(gap)}</small>` : ''}</li>`;
  }).join('');
  return `<section class="pace"><h2>Right answers every 20 seconds</h2><ol class="sections">${cells}</ol><p class="note">${usual
    ? 'Below each: against your usual. Green is 2 or more ahead, amber is within 1, outlined is 2 or more behind.'
    : `From your ${GAMES_FOR_PACE + 1}th ${kind} round, each block is compared with your usual pace.`}</p></section>`;
}

const REPLAY_MS = 1_500;

/** Replays the round in a second and a half: the strip refills and the score climbs as it really did. */
function reveal(root: HTMLElement, { result }: Finished, before: readonly SavedRound[]): () => void {
  const main = el(root, '.result'), number = el(root, '#total'), live = el(root, '#live');
  const marks = [...root.querySelectorAll<HTMLElement>('.strip i')];
  const scores = before.map((r) => r.score);
  const average = scores.length ? mean(scores.slice(-30)) : Infinity, best = scores.length ? Math.max(...scores) : Infinity;
  let frame = 0, began = 0, second = 0, count = 0;
  const finish = (): void => {
    cancelAnimationFrame(frame);
    main.removeEventListener('pointerdown', finish);
    window.removeEventListener('keydown', finish);
    marks.forEach((m, i) => { m.className = markClass(result.perSecond[i]!); });
    number.textContent = String(result.score);
    main.classList.remove('revealing');
    focusMain(root);
  };
  if (calmMotion() || !result.score) { finish(); return () => {}; }
  marks.forEach((m) => { m.className = ''; });
  number.textContent = '0';
  main.classList.add('revealing');
  const step = (now: number): void => {
    began ||= now;
    const reached = Math.min(marks.length, Math.floor(((now - began) / REPLAY_MS) * marks.length));
    for (; second < reached; second++) {
      count += result.perSecond[second]!;
      marks[second]!.className = markClass(result.perSecond[second]!);
    }
    number.textContent = String(count);
    const text = count > best ? 'Past your best' : count > average ? 'Past your average' : '';
    if (live.textContent !== text) live.textContent = text;
    if (reached < marks.length) frame = requestAnimationFrame(step);
    else finish();
  };
  frame = requestAnimationFrame(step);
  // A tap or key skips it. The buttons are hidden until it ends, so a skip cannot press one.
  main.addEventListener('pointerdown', finish);
  window.addEventListener('keydown', finish);
  return finish;
}

export interface ResultActions { practise(): void; progress(): void; home(): void }

export function resultScreen(root: HTMLElement, { saved, result }: Finished, before: readonly SavedRound[], go: ResultActions): () => void {
  const daily = saved.kind === 'daily';
  const ops = secondsByOperation(result.answered), longest = Math.max(...ops.map((o) => o.seconds), 0.1);
  const slow = result.answered.length >= 6 ? slowest(result.answered) : [];
  const history = [...before, saved];
  const bestRun = Math.max(result.longestRun, ...before.map((r) => r.longestRun ?? 0));
  root.innerHTML = `
  <main class="result">
    <header><strong>${daily ? `Round ${roundNumber(Date.parse(saved.day))}` : 'Practice'}</strong></header>
    <div class="score"><h1 aria-label="${saved.score}"><span id="total" aria-hidden="true">${saved.score}</span></h1><div class="verdict"><p class="later">${comparison(saved.score, before)}</p><b id="live" aria-hidden="true"></b></div></div>
    ${stripHtml(result.perSecond, `${saved.score} answers across 120 seconds`)}
    <div class="later">
      ${history.length > 1 ? `<section><h2>Your ${daily ? 'daily' : 'practice'} rounds</h2>${historyChart(history, { show: 30, height: 150, byDate: daily })}</section>` : ''}
      <div class="actions"><button class="main" id="${daily ? 'progress' : 'again'}">${daily ? 'See your progress' : 'Practise again'}</button><div class="pair">${daily ? '<button class="second" id="again">Practise</button>' : ''}<button class="second" id="home">Done</button></div></div>
      ${sections(saved.kind, result.sections, before)}
      ${facts([[daily ? "Today's longest run" : 'Longest run', result.longestRun], ['All-time longest', bestRun], ['Wrong answers', saved.misses]])}
      ${ops.length ? `<section><h2>Typical time per answer</h2><ul class="ops">${ops.map((o) =>
        `<li><span>${NAMES[o.op]}</span><i class="${o.seconds === longest && ops.length > 1 ? 'slow' : ''}" style="width:${(o.seconds / longest) * 100}%"></i><b>${o.seconds.toFixed(1)} s</b></li>`).join('')}</ul></section>` : ''}
      ${slow.length ? `<section><h2>The ones that held you up</h2><ul class="slow-list">${slow.map(({ question: q, took }) =>
        `<li><span>${q.left} ${opSign(q.op)} ${q.right} = <b>${q.answer}</b></span><span>${(took / 1000).toFixed(1)} s</span></li>`).join('')}</ul></section>` : ''}
    </div>
  </main>`;
  el(root, '#again').addEventListener('click', go.practise);
  root.querySelector('#progress')?.addEventListener('click', go.progress);
  el(root, '#home').addEventListener('click', go.home);
  scrollTo(0, 0);
  return reveal(root, { saved, result }, before);
}

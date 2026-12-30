import { dayNumber } from '../engine/day.ts';
import { SECTIONS } from '../engine/result.ts';
import { paceOf, PLAYERS_FOR_CURVE, standing } from '../engine/stats.ts';
import { distributionChart, historyChart } from './chart.ts';
import { el, stripHtml } from './dom.ts';
import { plural, tabs } from './ui.ts';

/**
 * A design preview of the stage 2 results screen. Every number here is invented and the page says so.
 * It reads and writes no real results, and nothing links to it as if it were live.
 */
const YOU = 55;
const HISTORY = [38, 41, 40, 44, 39, 43, 45, 42, 46, 44, 47, 43, 48, 45, 49, 46, 44, 50, 47, 51, 48, 46, 52, 49, 47, 53, 50, 48, 51, 49, 52, 50, 48, 53, 51, 49, YOU]
  .map((score, i) => ({ score, day: new Date((dayNumber('2026-12-30') + i) * 86_400_000).toISOString().slice(0, 10) }));
/** Invented, lopsided on purpose: real scores will not form a neat bell. */
const SAMPLE = new Map(Array.from({ length: 104 }, (_, i) => i + 4).map((v) => [v, Math.round(58 * (v / 36) ** 4 * Math.exp(4 * (1 - v / 36)) + (v > 60 && v < 78 ? 5 : 0))] as const).filter(([, n]) => n > 0));
const COUNTRY = new Map([[24, 3], [31, 6], [38, 7], [44, 6], [49, 5], [YOU, 2], [63, 3], [72, 2]]);
const LEAGUE = [['Priya', 58, '51.2'], ['You', YOU, '48.4'], ['Tom', 49, '50.4'], ['Ana', 46, '44.0']] as const;
const PER_SECOND: readonly number[] = Array.from({ length: 120 }, (_, i) => ((i * 7 + Math.floor(i / 20) * 3) % 24 < 11 && i < 119 ? 1 : 0));
const USUAL = 8;
/** The squares come from the same 20-second blocks as the results screen, never from decoration. */
const SQUARES = Array.from({ length: SECTIONS }, (_, i) => PER_SECOND.slice(i * 20, i * 20 + 20).reduce((a, b) => a + b, 0))
  .map((n) => ({ ahead: '🟩', level: '🟨', behind: '⬜' })[paceOf(n - USUAL)]).join('');
const ordinal = (n: number): string => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

export function previewScreen(root: HTMLElement, home: () => void, view = 0): void {
  const counts = view === 0 ? SAMPLE : COUNTRY, s = standing(counts, YOU)!;
  const enough = s.players >= PLAYERS_FOR_CURVE;
  root.innerHTML = `
  <main class="result preview">
    <p class="banner"><b>Design preview.</b> Every score and player below is made up.</p>
    <header><strong>Round 37</strong><button class="link" id="back">Close</button></header>
    <div class="score"><h1>${YOU}</h1><div class="verdict"><p><b>7 above your 30-game average</b><small><em>New best, by 2</em></small></p></div></div>
    ${stripHtml(PER_SECOND, 'Sample strip')}
    <section><h2>${enough && s.betterThan ? `Better than ${s.betterThan}% of players so far` : `${s.tied > 1 ? 'Joint ' : ''}${ordinal(s.rank)} of ${s.players} ${view ? 'Australians' : 'players'} so far`}</h2>
      ${tabs('view', ['Everyone', 'Australia'], view)}
      ${enough ? distributionChart(counts, YOU, 48, s.median) : `<p class="few">The chart appears once ${PLAYERS_FOR_CURVE} Australians have played. With fewer, a percentage would mislead.</p>`}
      <p class="note left">${plural(s.players, 'player')}. Provisional until the round closes at midnight UTC.</p></section>
    <div class="actions"><button class="main" id="share" aria-expanded="false">Share result</button><pre id="message" hidden>Daily 120 #37
55 correct in 120 seconds
↑ 7 above my average
${SQUARES}
Better than ${standing(SAMPLE, YOU)!.betterThan}% of players
New personal best

Beat me: [link]</pre></div>
    <section><h2>The Sunday Club</h2><ol class="league">${LEAGUE.map(([n, score, avg], i) => `<li class="${n === 'You' ? 'you' : ''}"><span>${i + 1}</span><b>${n}</b><span>${score}</span><small>${avg}</small></li>`).join('')}</ol><p class="note left">Today, then 30-day average. 4 of 6 have played.</p></section>
    <section><h2>Your daily rounds</h2>${historyChart(HISTORY, { show: 30, height: 170, byDate: true })}</section>
    <p class="note left">Below this: 20-second blocks, runs, time per operation and slowest sums, as they are now.</p>
  </main>`;
  el(root, '#back').addEventListener('click', home);
  el(root, '#view').addEventListener('click', (e) => {
    const tab = (e.target as Element).closest<HTMLElement>('[data-tab]');
    if (tab) { const at = scrollY; previewScreen(root, home, Number(tab.dataset.tab)); scrollTo(0, at); }
  });
  el(root, '#share').addEventListener('click', () => { const m = el(root, '#message'); m.hidden = !m.hidden; el(root, '#share').setAttribute('aria-expanded', String(!m.hidden)); });
}

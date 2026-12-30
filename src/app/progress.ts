import { dayStreak, longestDayStreak, utcDay } from '../engine/day.ts';
import { mean } from '../engine/result.ts';
import { improvement, usualRange } from '../engine/stats.ts';
import { historyChart } from './chart.ts';
import { el } from './dom.ts';
import { store, type Kind } from './storage.ts';
import { facts, plural, signed, tabs } from './ui.ts';

const PERIODS = [['30 games', 30], ['90 games', 90], ['All games', Infinity]] as const;
const KINDS: readonly Kind[] = ['daily', 'practice'];

export function progressScreen(root: HTMLElement, home: () => void, kind = 0, period = 0): void {
  const which = KINDS[kind]!, rounds = store.history(which), scores = rounds.map((r) => r.score);
  const gained = improvement(scores), range = usualRange(scores), days = store.history('daily').map((r) => r.day);
  const last = scores.slice(-30), last7 = scores.slice(-7);
  const change = gained && Math.round(gained.points * 10) / 10;
  const headline = !scores.length ? `No ${which} rounds yet`
    : change === null ? plural(scores.length, `${which} round`)
    : Math.abs(change) < 2 ? 'About level with when you started' : change > 0 ? `Up ${change} since you started` : `Down ${-change} since you started`;
  const detail = !scores.length ? 'Play one and it will appear here.'
    : gained ? `${signed(Math.round(gained.points * 10) / 10)} points${gained.percent === null ? '' : `, or ${signed(Math.round(gained.percent))}%`}. Your last 7 rounds against your first 7.`
    : `Improvement appears after 14 rounds. ${14 - scores.length} to go.`;
  root.innerHTML = `
  <main class="progress">
    <header><strong>Your progress</strong><button class="link" id="back">Done</button></header>
    ${tabs('kind', ['Daily rounds', 'Practice'], kind)}
    <h1>${headline}</h1><p class="note left">${detail}</p>
    ${scores.length ? `
    ${scores.length > 30 ? tabs('period', PERIODS.map(([n]) => n), period) : ''}
    ${historyChart(rounds, { show: PERIODS[period]![1], height: 240, byDate: which === 'daily' })}
    <p class="note left">${which === 'daily' ? 'Placed by date. Missed days are gaps, not zeros, and averages skip them.' : 'One step per round.'}${scores.length < 7 ? ' The 7-game average starts at round 7.' : scores.length < 30 ? ' The 30-game average starts at round 30.' : ''}</p>
    <section><h2>Now</h2>${facts([[last7.length < 7 ? 'Average so far' : '7-game average', mean(last7).toFixed(1)], [last.length < 30 ? `Average of ${last.length}` : '30-game average', mean(last).toFixed(1)], ...(which === 'daily' ? [['Days running', dayStreak(days, utcDay(Date.now()))]] as const : [])])}</section>
    <section><h2>All time</h2>${facts([['Best', Math.max(...scores)], ['Played', scores.length], which === 'daily' ? ['Longest streak', longestDayStreak(days)] : ['Longest run', Math.max(0, ...rounds.map((r) => r.longestRun ?? 0))]])}</section>
    <section><h2>How steady you have been</h2><p class="${range ? '' : 'note left'}">${range ? `Most of your last ${last.length} rounds scored between <b>${range[0]}</b> and <b>${range[1]}</b>.` : `Your range appears after 10 rounds. ${10 - scores.length} to go.`}</p></section>` : ''}
  </main>`;
  el(root, '#back').addEventListener('click', home);
  const onTab = (id: string, run: (i: number) => void) => root.querySelector(id)?.addEventListener('click', (e) => {
    const tab = (e.target as Element).closest<HTMLElement>('[data-tab]');
    if (tab) run(Number(tab.dataset.tab));
  });
  onTab('#kind', (i) => progressScreen(root, home, i, period));
  onTab('#period', (i) => progressScreen(root, home, kind, i));
}

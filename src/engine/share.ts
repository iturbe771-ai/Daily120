import { roundNumber } from './day.ts';
import { mean } from './result.ts';
import { paceGaps, paceOf } from './stats.ts';

export interface Shareable { readonly day: string; readonly score: number; readonly sections: readonly number[] }
const SQUARE = { ahead: '🟩', level: '🟨', behind: '⬜' } as const;

/** The message a player sends. Every line is true for this round; a line with nothing to say is left out.
 *  `extra` is for facts only the server knows, such as a ranking. */
export function shareText(round: Shareable, before: readonly Shareable[], link: string, extra: readonly string[] = []): string {
  const scores = before.map((r) => r.score);
  const above = scores.length ? Math.round(round.score - mean(scores.slice(-30))) : 0;
  const gaps = paceGaps(round.sections, before.map((r) => r.sections));
  return [
    `Numbat #${roundNumber(Date.parse(round.day))}`,
    `${round.score} correct in 120 seconds`,
    ...(above > 0 ? [`↑ ${above} above my average`] : []),
    gaps.map((g) => SQUARE[paceOf(g)]).join(''),
    ...extra,
    '',
    `Beat me: ${link}`,
  ].join('\n');
}

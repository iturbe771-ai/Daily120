import type { Entry } from '../engine/game.ts';
import { COMPARABLE_QUESTIONS, COMPARABLE_RULES } from '../engine/questions.ts';

export type Kind = 'daily' | 'practice';
export type InputType = 'keyboard' | 'touch' | 'mixed';
export interface SavedRound {
  kind: Kind; day: string; finishedAt: number; score: number; misses: number; longestRun?: number;
  sections: number[]; autoClear: boolean; input: InputType; rules: number;
  /** Question version. Rounds saved before this was recorded were all version 1. */
  questions?: number;
}
/** A round in progress, so a reload can pick it up again. */
export interface ActiveRound {
  kind: Kind; day: string; seed: string; startedAt: number; entries: Entry[];
  autoClear: boolean; keys: number; taps: number; rules: number; questions?: number;
}

/** What was typed in one round, enough to list every answer. Only the latest daily round is kept. */
export type RoundLog = Pick<ActiveRound, 'kind' | 'day' | 'seed' | 'entries' | 'questions'>;

const memory = new Map<string, string>();
function read<T>(key: string, fallback: T): T {
  let raw: string | null | undefined;
  try { raw = localStorage.getItem(key); } catch { /* storage blocked: use memory */ }
  raw ??= memory.get(key);
  if (!raw) return fallback;
  try { return JSON.parse(raw) as T; } catch { return fallback; }
}
function write(key: string, value: unknown): void {
  const raw = JSON.stringify(value);
  memory.set(key, raw);
  try { localStorage.setItem(key, raw); } catch { /* kept in memory for this visit */ }
}

export const questionsVersion = (r: { questions?: number }): number => r.questions ?? 1;

const PRACTICE_KEPT = 2_000;
export const store = {
  rounds: (kind: Kind) => read<SavedRound[]>(`d120.${kind}`, []),
  /** Rounds that may be averaged and compared: one kind, with rules and questions that score alike.
   *  A round that was started always counts, even at zero. A day that was never started is simply absent. */
  history: (kind: Kind) => store.rounds(kind).filter((r) => COMPARABLE_RULES.includes(r.rules) && COMPARABLE_QUESTIONS.includes(questionsVersion(r))),
  /** Ranked and practice results are never mixed. One ranked result a day. */
  add(round: SavedRound): boolean {
    const all = store.rounds(round.kind);
    if (round.kind === 'daily' && all.some((r) => r.day === round.day)) return false;
    all.push(round);
    write(`d120.${round.kind}`, round.kind === 'practice' ? all.slice(-PRACTICE_KEPT) : all);
    return true;
  },
  active: () => read<ActiveRound | null>('d120.active', null),
  setActive: (round: ActiveRound | null) => write('d120.active', round),
  /** Today's totals from the score counter: how many players got each score. */
  totals: () => read<{ day: string; pairs: [number, number][] } | null>('d120.totals', null),
  setTotals: (t: { day: string; pairs: [number, number][] }) => write('d120.totals', t),
  /** Friends groups as last seen, and the name this player gave. */
  clubs: () => read<{ day: string; clubs: unknown } | null>('d120.clubs', null),
  setClubs: (c: { day: string; clubs: unknown }) => write('d120.clubs', c),
  nick: () => read('d120.nick', ''),
  setNick: (name: string) => write('d120.nick', name),
  /** Chosen by the player, as two letters. */
  country: () => read('d120.country', ''),
  setCountry: (code: string) => write('d120.country', code),
  log: () => read<RoundLog | null>('d120.log', null),
  setLog: (log: RoundLog) => write('d120.log', log),
  testCounter: () => read('d120.testCounter', false),
  autoClear: () => read('d120.autoClear', true),
  setAutoClear: (on: boolean) => write('d120.autoClear', on),
  race: () => read('d120.race', true),
  setRace: (on: boolean) => write('d120.race', on),
  raceExplained: () => read('d120.raceExplained', false),
  setRaceExplained: () => write('d120.raceExplained', true),
  /** Decides this player's order inside each group of 8. */
  player(): string {
    let id = read('d120.player', '');
    if (!id) write('d120.player', (id = randomId()));
    return id;
  },
};
export const randomId = (): string =>
  [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

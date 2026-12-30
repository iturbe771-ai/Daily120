import { dailySeed, utcDay } from '../engine/day.ts';
import { ROUND_MS } from '../engine/game.ts';
import { QUESTIONS_VERSION, RULES_VERSION } from '../engine/questions.ts';
import { invited, joinScreen } from './friends.ts';
import { answersScreen } from './answers.ts';
import { homeScreen, raceIntro } from './home.ts';
import { finish, playScreen, rivals, type Finished } from './play.ts';
import { progressScreen } from './progress.ts';
import { resultScreen } from './results.ts';
import { questionsVersion, randomId, store, type ActiveRound, type Kind, type RoundLog } from './storage.ts';

const root = document.getElementById('app')!;
let leave = (): void => {};
/** Every screen change goes through here, so timers and key handlers never outlive their screen. */
function show(screen: () => void | (() => void)): void {
  leave();
  leave = () => {};
  leave = screen() ?? (() => {});
}

const todays = () => store.rounds('daily').find((r) => r.day === utcDay(Date.now()));
let invite = invited(); // kept until any running round is finished
const home = (): void => show(() => {
  if (invite) { const code = invite; invite = ''; return joinScreen(root, code, home); }
  const day = utcDay(Date.now());
  homeScreen(root, todays(), { start, progress: () => progress(), answers: (log) => answers(log, home) });
  // A tab left open overnight moves on to the new round by itself.
  const check = window.setInterval(() => { if (utcDay(Date.now()) !== day) home(); }, 5_000);
  return () => clearInterval(check);
});
const progress = (kind = 0): void => show(() => { progressScreen(root, home, kind); scrollTo(0, 0); });

const answers = (log: RoundLog, back: () => void): void => show(() => answersScreen(root, log, back));
function start(kind: Kind): void {
  if (resume()) return; // a round is already running, perhaps in another tab
  if (kind === 'daily' && todays()) return home();
  // The day here is provisional: play.ts sets it again when question 1 appears.
  const day = utcDay(Date.now());
  const begin = () => play({
    kind, day, seed: kind === 'daily' ? dailySeed(day) : `practice:${randomId()}`, startedAt: 0, entries: [],
    autoClear: store.autoClear(), keys: 0, taps: 0, rules: RULES_VERSION, questions: QUESTIONS_VERSION,
  }, false);
  const past = store.race() ? rivals(kind) : [], rounds = past.some((r) => r.score) ? past.length : 0;
  if (!rounds || store.raceExplained()) return begin();
  store.setRaceExplained();
  show(() => raceIntro(root, rounds, begin));
}
function play(round: ActiveRound, resuming: boolean): void {
  const before = store.history(round.kind);
  scrollTo(0, 0);
  show(() => playScreen(root, round, resuming, (f) => results(f, before), home));
}
function results(finished: Finished, before = store.history(finished.saved.kind).filter((r) => r.finishedAt !== finished.saved.finishedAt)): void {
  show(() => resultScreen(root, finished, before, { practise: () => start('practice'), progress: () => progress(), home, answers: () => answers(finished.log, home) }));
}

// A touch on a laptop with a touch screen brings up the number pad there too.
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') document.documentElement.classList.add('touch'); }, true);

/** Picks up a round in progress, or scores it if its time ran out. */
function resume(): boolean {
  const active = store.active();
  if (!active) return false;
  if (active.rules !== RULES_VERSION || questionsVersion(active) !== QUESTIONS_VERSION) {
    // We changed the game mid-round, so its questions are gone. That is our fault: the attempt is void, not used.
    store.setActive(null);
    return false;
  }
  if (Date.now() - active.startedAt < ROUND_MS) play(active, true);
  else results(finish(active));
  return true;
}
addEventListener('hashchange', () => { invite = invited(); if (invite && !store.active()) home(); });
if (!resume()) home();

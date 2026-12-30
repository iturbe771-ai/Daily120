# Testing

Last full run: 30 December 2026, Chrome on Linux.

- **36 engine tests**, including regressions for: answers during the guessing pause; values and times the game could never record; malformed, oversized and wrongly versioned data; averages leaving the history chart; markers or bars leaving the distribution, checked over thousands of score pairs; tied players counted as beaten. Also random key presses where `verify()` must agree with the live game, and medians checked against a full list.
- **26 browser tests:** full daily round; one attempt from question 1, with Cancel; an abandoned round counting as zero; reload and resume; returning after time is up; countdown and round crossing midnight; home page left open overnight; question version changes; a second tab resuming the same question; keyboard; reveal and results; four screen sizes; race; an answer typed straight after a mistake; keyboard-only play and numeric keypad; touch-screen laptop; progress; sharing on a phone and a computer; branding on home and results only, with no made-up players; the score counter, including no connection and bad replies; real-time typing and clock.

## Not tested
- A real iPhone, or Safari on any device. Two-thumb speed is simulated, not felt.
- Screen readers.
- Whether days, devices or wrong-answer settings are equally hard. That needs beta data.
- Playing one round in two tabs at once: their answers overwrite each other. Known limit, fixed by the server in stage 2.
- Two tabs starting a daily round in the same instant. The server will decide that.

## Stage 1 is accepted when
The owner chooses it over his usual game for 5 days running, with no missed key presses on their iPhone.

// The screenshot scenes behind ?shot=start|play|end. Each one plays the real
// rules forward from a fresh round: the autopilot picks the first valid word
// for the needed letter (preferring a power word when one is handy), submits
// it through the same submitWord the player uses, and lets 4 seconds of clock
// pass per word. The same seed always gives the same frame.
//   start: the title screen with the rules, before any word is played.
//   play:  a round in progress, eight words linked, feedback showing.
//   end:   a round played until the clock runs out, on the results screen.
import { candidatesFor, isPowerWord } from './words.js';
import { endRound, neededLetter, startRound, submitWord, tick } from './state.js';

const PLAY_WORDS = 8;
const SECONDS_PER_WORD = 4;

/** The autopilot's pick: a power word first, else the first valid word. */
function autopilotWord(game) {
  const options = candidatesFor(neededLetter(game), game.used);
  if (options.length === 0) return null;
  return options.find((word) => isPowerWord(word)) ?? options[0];
}

/** Play `count` words forward, 4 seconds of clock per word. */
function playForward(game, count) {
  for (let index = 0; index < count && !game.over; index += 1) {
    const word = autopilotWord(game);
    if (word === null) break;
    submitWord(game, word);
    tick(game, SECONDS_PER_WORD);
  }
}

/**
 * Set `game` to the named scene (start, play or end) and return the best
 * score to show.
 */
export function stageShot(name, game) {
  if (name !== 'play' && name !== 'end') {
    return { best: 0 };
  }
  startRound(game);
  if (name === 'play') {
    playForward(game, PLAY_WORDS);
    return { best: game.score };
  }
  playForward(game, 60);
  if (!game.over) endRound(game);
  return { best: game.score };
}

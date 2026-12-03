// The rules, as a state machine with no DOM in it, so the screenshots and the
// live game drive the exact same code.
//
// A round: the game deals a starter word and a bonus letter, then the player
// types words. Each word must start with the last letter of the word before
// it, must be in the wordbook, and must not have been played already.
//   - points: word length x 10, times the combo multiplier.
//   - combo: every 3 valid words in a row without a mistake raises the
//     multiplier by one, up to x3. A mistake resets the streak.
//   - power word: a word holding J, Q, X or Z scores triple and adds 5 s.
//   - bonus letter: any word holding the round's bonus letter scores double.
//   - mistake: a word that breaks a rule costs 3 seconds and the streak.
//   - hint: shows a valid next word in the input, costs 5 seconds.
//   - dead end: when no unused word starts with the needed letter, the game
//     deals a fresh starter word instead of stranding the player.
// The round ends when the clock reaches zero.
import { candidatesFor, isPowerWord, isWord, WORDS } from './words.js';

export const ROUND_SECONDS = 90;
export const MISTAKE_COST_SECONDS = 3;
export const HINT_COST_SECONDS = 5;
export const POWER_BONUS_SECONDS = 5;
export const POWER_POINTS_MULTIPLIER = 3;
export const BONUS_POINTS_MULTIPLIER = 2;
export const MAX_COMBO = 3;

/** A fresh, unstarted round. `random` deals the starter and bonus letter. */
export function createGame(random) {
  const starter = random.pick(WORDS);
  const bonusLetter = random.pick('abcdefghijklmnopqrstuvwxyz'.split(''));
  return {
    screen: 'title',
    random,
    starter,
    bonusLetter,
    currentWord: starter,
    chain: [],
    used: new Set([starter]),
    score: 0,
    streak: 0,
    combo: 1,
    bestWord: null,
    bestWordPoints: 0,
    timeLeft: ROUND_SECONDS,
    mistakes: 0,
    hintsUsed: 0,
    feedback: '',
    feedbackKind: '',
    lastPoints: 0,
    over: false,
    paused: false,
  };
}

/** The letter the next word must start with: the tail of the current word. */
export function neededLetter(game) {
  return game.currentWord[game.currentWord.length - 1];
}

/** Points for `word` at the game's current combo, before any power/bonus. */
export function pointsFor(game, word) {
  let points = word.length * 10 * game.combo;
  let power = false;
  let bonus = false;
  if (isPowerWord(word)) {
    points *= POWER_POINTS_MULTIPLIER;
    power = true;
  }
  if (word.includes(game.bonusLetter)) {
    points *= BONUS_POINTS_MULTIPLIER;
    bonus = true;
  }
  return { points, power, bonus };
}

/** Why `word` cannot be played, or '' when it can. */
export function rejectionReason(game, word) {
  if (word.length < 3) return 'Too short — words need at least 3 letters.';
  if (word[0] !== neededLetter(game)) {
    return `It must start with “${neededLetter(game).toUpperCase()}” — the tail of ${game.currentWord.toUpperCase()}.`;
  }
  if (game.used.has(word)) return `“${word.toUpperCase()}” is already in your chain.`;
  if (!isWord(word)) return `“${word.toUpperCase()}” is not in the wordbook — try another.`;
  return '';
}

/** Play `word` (already lowercased and trimmed). Returns true when accepted. */
export function submitWord(game, word) {
  const reason = rejectionReason(game, word);
  if (reason !== '') {
    game.mistakes += 1;
    game.streak = 0;
    game.combo = 1;
    game.timeLeft = Math.max(0, game.timeLeft - MISTAKE_COST_SECONDS);
    game.feedback = reason;
    game.feedbackKind = 'bad';
    game.lastPoints = 0;
    if (game.timeLeft <= 0) endRound(game);
    return false;
  }
  const { points, power, bonus } = pointsFor(game, word);
  game.chain.push({ word, points, power, bonus });
  game.used.add(word);
  game.score += points;
  game.streak += 1;
  game.combo = Math.min(MAX_COMBO, 1 + Math.floor(game.streak / 3));
  game.lastPoints = points;
  if (points > game.bestWordPoints) {
    game.bestWordPoints = points;
    game.bestWord = word;
  }
  if (power) game.timeLeft += POWER_BONUS_SECONDS;
  const tags = [];
  if (power) tags.push('POWER WORD');
  if (bonus) tags.push(`BONUS LETTER “${game.bonusLetter.toUpperCase()}”`);
  game.feedback =
    `+${points} — ${word.toUpperCase()}${tags.length > 0 ? ` · ${tags.join(' · ')}` : ''}` +
    (power ? ` · +${POWER_BONUS_SECONDS}s` : '');
  game.feedbackKind = 'good';
  game.currentWord = word;
  if (candidatesFor(neededLetter(game), game.used).length === 0) {
    dealFreshWord(game);
  }
  return true;
}

/** A dead end: no unused word starts with the needed letter, so deal a new one. */
export function dealFreshWord(game) {
  const fresh = game.random.pick(WORDS);
  game.used.add(fresh);
  game.currentWord = fresh;
  game.feedback += ' · Dead end — fresh word dealt!';
}

/** The hint: put a valid next word in the input. Costs 5 seconds. */
export function hintWord(game) {
  const options = candidatesFor(neededLetter(game), game.used);
  if (options.length === 0) return null;
  game.hintsUsed += 1;
  game.timeLeft = Math.max(0, game.timeLeft - HINT_COST_SECONDS);
  game.feedback = `Hint: a word starting with “${neededLetter(game).toUpperCase()}” is waiting in the box — it cost ${HINT_COST_SECONDS}s.`;
  game.feedbackKind = 'hint';
  if (game.timeLeft <= 0) endRound(game);
  return game.random.pick(options);
}

/** Advance the clock by `seconds`. Ends the round at zero. */
export function tick(game, seconds) {
  if (game.screen !== 'play' || game.paused || game.over) return;
  game.timeLeft = Math.max(0, game.timeLeft - seconds);
  if (game.timeLeft <= 0) endRound(game);
}

/** Close the round: the screen flips to the results. */
export function endRound(game) {
  game.over = true;
  game.screen = 'over';
  game.timeLeft = 0;
}

/** Start a round from the title or results screen. */
export function startRound(game) {
  const fresh = createGame(game.random);
  Object.assign(game, fresh, { screen: 'play' });
}

// Boot and the one loop: the clock ticks in real time while the round runs,
// the renderer repaints what is there, and the input is read as the player
// types. The game moves between three screens: title, play and results.
//
// ?seed=N fixes the dealt starter word and bonus letter.
// ?shot=start|play|end (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
// window.__tailEndState() reports the live state for play-testing.
import { createRandom } from './random.js';
import {
  createGame,
  endRound,
  hintWord,
  startRound,
  submitWord,
  tick,
} from './state.js';
import { createRenderer } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'tail-end-best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer();
const sound = createSound();
renderer.setSoundLabel(sound.muted);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

let best = readBest();

/** The state a play-test reads back: screen, score, clock, chain, feedback. */
window.__tailEndState = function tailEndState() {
  return {
    screen: game.screen,
    score: game.score,
    timeLeft: Math.round(game.timeLeft * 10) / 10,
    currentWord: game.currentWord,
    chain: game.chain.map((entry) => entry.word),
    feedback: game.feedback,
    combo: game.combo,
    bonusLetter: game.bonusLetter,
    best,
  };
};

function finishRound() {
  if (game.score > best) {
    best = game.score;
    saveBest(best);
  }
  sound.end();
}

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.best);
    // A focused input blinks its caret, which would make two screenshots of
    // the same scene differ by a pixel: no focus while staging a shot.
    if (document.activeElement) document.activeElement.blur();
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = renderer.els.input;
  const status = document.getElementById('status');

  function announce(message) {
    status.textContent = message;
  }

  function submitCurrent() {
    const word = input.value.trim().toLowerCase();
    input.value = '';
    if (word === '') return;
    const accepted = submitWord(game, word);
    if (accepted) {
      const entry = game.chain[game.chain.length - 1];
      if (entry.power) sound.power();
      else sound.good();
      announce(`${word} accepted. ${game.score} points.`);
    } else {
      sound.bad();
      announce(game.feedback);
      document.getElementById('play-panel').classList.remove('shake');
      void document.getElementById('play-panel').offsetWidth;
      document.getElementById('play-panel').classList.add('shake');
    }
    if (game.over) finishRound();
    renderer.draw(game, best);
  }

  document.getElementById('start-button').addEventListener('click', () => {
    startRound(game);
    sound.good();
    announce(`Playing. First word ${game.currentWord}. Your word must start with ${game.currentWord[game.currentWord.length - 1]}.`);
    renderer.draw(game, best);
  });
  document.getElementById('again-button').addEventListener('click', () => {
    startRound(game);
    sound.good();
    renderer.draw(game, best);
  });
  document.getElementById('new-button').addEventListener('click', () => {
    startRound(game);
    renderer.draw(game, best);
  });
  document.getElementById('hint-button').addEventListener('click', () => {
    const hint = hintWord(game);
    if (hint !== null) {
      input.value = hint;
      input.focus({ preventScroll: true });
      input.select();
      sound.hint();
    }
    if (game.over) finishRound();
    renderer.draw(game, best);
  });
  document.getElementById('sound-button').addEventListener('click', () => {
    renderer.setSoundLabel(sound.toggleMute());
  });
  document.getElementById('pause-button').addEventListener('click', () => {
    if (game.screen !== 'play') return;
    game.paused = !game.paused;
    document.getElementById('pause-button').textContent = game.paused ? 'Resume (Esc)' : 'Pause (Esc)';
    announce(game.paused ? 'Paused.' : 'Playing.');
    renderer.draw(game, best);
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitCurrent();
    } else if (event.key === 'Tab') {
      // Tab is the hint key: it is not a letter, so it never fights typing,
      // and it reads as autocomplete — fill in a word for 5 seconds.
      event.preventDefault();
      document.getElementById('hint-button').click();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      document.getElementById('pause-button').click();
    }
  });
  document.addEventListener('keydown', (event) => {
    // Single letters are for typing, so the shortcuts that live here are the
    // keys typing never uses: Escape pauses, Space starts a round. (The
    // input's own handler above takes Enter, Tab and Escape while typing.)
    if (event.target === input) return;
    const key = event.key.toLowerCase();
    if (key === 'escape' && game.screen === 'play') {
      document.getElementById('pause-button').click();
    } else if (key === ' ' && (game.screen === 'title' || game.screen === 'over')) {
      // A focused button already fires on Space: let it, and do not start twice.
      if (event.target instanceof HTMLButtonElement) return;
      event.preventDefault();
      document.getElementById(game.screen === 'title' ? 'start-button' : 'again-button').click();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'play' && !game.paused) {
      game.paused = true;
      document.getElementById('pause-button').textContent = 'Resume (Esc)';
      announce('Paused.');
    }
  });

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const elapsed = Math.min((now - last) / 1000, 1);
    last = now;
    if (game.screen === 'play') {
      const wasOver = game.over;
      tick(game, elapsed);
      if (game.over && !wasOver) finishRound();
    }
    renderer.draw(game, best);
  }

  announce('Tail End. A last-letter word chain. Press Space or click Start to play.');
  renderer.draw(game, best);
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();

// The painter: turns the game state into DOM. Screens are plain HTML so the
// rules, the chain and the feedback stay readable at a glance — including in
// a screenshot. Only text that changed is rewritten each frame.
import { neededLetter } from './state.js';

const $ = (id) => document.getElementById(id);

function formatTime(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The chain as a readable line: CAT → TIGER → RAT, newest last. */
function chainText(game) {
  const words = [game.starter, ...game.chain.map((entry) => entry.word)];
  return words.map((word) => word.toUpperCase()).join('  →  ');
}

export function createRenderer() {
  const els = {
    screenTitle: $('screen-title'),
    screenPlay: $('screen-play'),
    screenOver: $('screen-over'),
    timer: $('timer'),
    score: $('score'),
    combo: $('combo'),
    bonusLetter: $('bonus-letter'),
    currentWord: $('current-word'),
    tailLetter: $('tail-letter'),
    neededLetter: $('needed-letter'),
    chain: $('chain'),
    chainCount: $('chain-count'),
    feedback: $('feedback'),
    input: $('word-input'),
    bestTitle: $('best-title'),
    finalScore: $('final-score'),
    finalWords: $('final-words'),
    finalBest: $('final-best'),
    finalChain: $('final-chain'),
    bestOver: $('best-over'),
    soundButton: $('sound-button'),
  };

  let lastScreen = '';
  let lastFeedback = '';
  let lastChain = '';
  let lastTimer = '';
  let lastScore = -1;
  let lastCombo = -1;
  let lastCurrentWord = '';

  function show(screen) {
    els.screenTitle.hidden = screen !== 'title';
    els.screenPlay.hidden = screen !== 'play';
    els.screenOver.hidden = screen !== 'over';
  }

  function draw(game, best) {
    if (game.screen !== lastScreen) {
      show(game.screen);
      lastScreen = game.screen;
      if (game.screen === 'title') {
        els.bestTitle.textContent = best > 0 ? `Best score so far: ${best}` : 'Your first round — good luck!';
        els.input.value = '';
      }
      if (game.screen === 'over') {
        els.finalScore.textContent = String(game.score);
        els.finalWords.textContent = String(game.chain.length);
        els.finalBest.textContent =
          game.bestWord === null
            ? '—'
            : `${game.bestWord.toUpperCase()} (+${game.bestWordPoints})`;
        els.finalChain.textContent = chainText(game);
        els.bestOver.textContent = best > 0 ? `Best score: ${best}` : '';
      }
      if (game.screen === 'play') els.input.focus({ preventScroll: true });
      if (game.screen === 'title') document.getElementById('start-button').focus({ preventScroll: true });
      if (game.screen === 'over') document.getElementById('again-button').focus({ preventScroll: true });
    }

    if (game.screen === 'play') {
      const timer = formatTime(game.timeLeft);
      if (timer !== lastTimer) {
        els.timer.textContent = timer;
        lastTimer = timer;
        els.timer.classList.toggle('low', game.timeLeft <= 10);
      }
      if (game.score !== lastScore) {
        els.score.textContent = String(game.score);
        lastScore = game.score;
      }
      if (game.combo !== lastCombo) {
        els.combo.textContent = game.combo > 1 ? `COMBO ×${game.combo}` : `COMBO ×1`;
        els.combo.classList.toggle('hot', game.combo > 1);
        lastCombo = game.combo;
      }
      els.bonusLetter.textContent = game.bonusLetter.toUpperCase();
      const upper = game.currentWord.toUpperCase();
      const shown = `${upper.slice(0, -1)}|${upper.slice(-1)}`;
      if (shown !== lastCurrentWord) {
        lastCurrentWord = shown;
        els.currentWord.textContent = '';
        els.currentWord.append(document.createTextNode(upper.slice(0, -1)));
        const tail = document.createElement('span');
        tail.className = 'tail';
        tail.textContent = upper.slice(-1);
        els.currentWord.append(tail);
      }
      els.tailLetter.textContent = neededLetter(game).toUpperCase();
      els.neededLetter.textContent = neededLetter(game).toUpperCase();
      const chain = chainText(game);
      if (chain !== lastChain) {
        els.chain.textContent = chain;
        els.chainCount.textContent = `${game.chain.length} word${game.chain.length === 1 ? '' : 's'} linked`;
        lastChain = chain;
        els.chain.scrollLeft = els.chain.scrollWidth;
      }
      if (game.feedback !== lastFeedback) {
        els.feedback.textContent = game.feedback;
        els.feedback.className = `feedback ${game.feedbackKind}`;
        lastFeedback = game.feedback;
      }
    }
  }

  return {
    draw,
    els,
    setSoundLabel(muted) {
      els.soundButton.textContent = muted ? 'Sound: off' : 'Sound: on';
    },
  };
}

# Tail End — a last-letter word chain

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/DigitalDreams-Px/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/DigitalDreams-Px/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

Bounty: [Build a Word Game People Want to Play](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**Tail End** is a 90-second word chain race. The game deals a word — say
`APPLE` — and every word you play must start with the **tail letter** of the
word before it, so `EAGLE` follows `APPLE`, and then your next word must
start with `E` again, and on it goes until the clock runs out.

## The wordplay at its heart

The chain is the game: each word you play hands you your next starting
letter, so you are always one word ahead in your head — thinking of a word
that starts with the tail of the word you have not typed yet. The twist is
what the tail is worth: words holding **J, Q, X or Z** are *power words* —
triple points and +5 seconds — and every round deals a **bonus letter**,
so any word holding it scores double. Long words pay more, three good
words in a row raise your combo to ×2 and then ×3, and a wrong word costs
3 seconds and breaks the combo. A 2,071-word wordbook (everyday words,
written for this game) judges every guess instantly, and a hint fills in
a valid next word when you are stuck — for 5 seconds.

## Rules

- A word must start with the last letter of the current word, be in the
  wordbook, and not already be in your chain.
- Points: word length × 10, times your combo (×1, ×2 or ×3). Power words
  (holding J, Q, X or Z) score triple and add 5 seconds. Words holding
  the round's bonus letter score double.
- A wrong word costs 3 seconds and resets your combo. A hint costs
  5 seconds. If no unused word starts with the needed letter, the game
  deals a fresh starter word instead of stranding you.
- The round ends when the clock reaches zero. Best score is kept in
  your browser.

## Controls

- Type a word, press **Enter** to play it.
- **Tab** — hint (fills in a valid next word, −5s).
- **Esc** — pause / resume. **Space** — start / play again. New game is the button on the play screen.
- Mouse: the Hint, Pause, New game and Sound buttons all work by click.

## Run it

Serve `game/` with any static server and open `index.html` — no build
step, no install, no network. For example:

```sh
node serve.ts
# then open http://localhost:8080
```

`?seed=N` fixes the dealt starter word and bonus letter.
`?shot=start|play|end&seed=N` stages a screenshot scene instead of
running the loop.

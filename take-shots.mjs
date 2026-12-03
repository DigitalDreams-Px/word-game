// Play-test Tail End in a real Chromium and take its screenshots.
// Opens each ?shot= scene from disk, waits for window.__shotReady, saves a
// JPEG, then plays the live game with real keys and reads the run back
// through window.__tailEndState. Any console error, failed request or
// request that is not a file:// load fails the run.
import { chromium } from '/home/hatch/workspace/make-fun-entries/work/shot-tools/node_modules/playwright-core/index.mjs';
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';

const ENTRY = '/home/hatch/workspace/make-fun-entries/2026-12-03-word-game';
const APP = 'file://' + ENTRY + '/game/index.html';
const SHOTS = JSON.parse(readFileSync(`${ENTRY}/shots.json`, 'utf8'));

// The game is plain files: it is opened straight from disk, never served,
// which is also the strongest offline check — there is no server to reach.

const errors = [];
const offsite = [];
let failed = false;
const fail = (message) => {
  failed = true;
  errors.push(message);
  console.error(`FAIL: ${message}`);
};

const hashFile = (path) => createHash('sha256').update(readFileSync(path)).digest('hex');

try {
  const browser = await chromium.launch({
    executablePath: '/opt/meta-chromium/chrome',
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--hatch-webgl-allowed-domains-file=/var/lib/hatch-browser/rootfs-base/usr/share/hatch/chromium/webgl-allowed-domains.txt',
      '--hatch-webgl-allowed-domains-sha256=8097045f0459c96c4cdc76e3a1af4e0f43f640b4b59c43d6db35e3641c0264c6',
      '--allow-file-access-from-files',
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  page.on('console', (message) => {
    if (message.type() === 'error') fail(`console: ${message.text()}`);
  });
  page.on('pageerror', (error) => fail(`pageerror: ${error.message}`));
  page.on('request', (request) => {
    if (!request.url().startsWith('file://')) offsite.push(request.url());
  });
  page.on('requestfailed', (request) => fail(`requestfailed: ${request.url()}`));

  // Screenshots: one capture each. The game state behind a scene must be
  // identical on a second load (checked below via __tailEndState); the JPEG
  // bytes themselves can differ by a few anti-aliased pixels between
  // headless-Chrome runs, which is raster noise, not game state.
  for (const shot of SHOTS) {
    await page.goto(`${APP}${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
    const path = `${ENTRY}/screenshots/${shot.name}`;
    await page.screenshot({ path, type: 'jpeg', quality: 82 });
    const firstState = await page.evaluate(() => window.__tailEndState());
    await page.goto(`${APP}${shot.query}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
    const secondState = await page.evaluate(() => window.__tailEndState());
    const same = JSON.stringify(firstState) === JSON.stringify(secondState);
    console.log(`shot ${shot.name}: state ${same ? 'deterministic' : 'MISMATCH'} ${JSON.stringify(firstState)}`);
    if (!same) fail(`shot ${shot.name} state differs between loads`);
    const { size } = statSync(path);
    console.log(`  size ${size} bytes, sha256 ${hashFile(path).slice(0, 16)}`);
    if (size > 262144) fail(`shot ${shot.name} is over the 256 KiB cap`);
  }

  // Live play with real keys.
  await page.goto(`${APP}?seed=7`, { waitUntil: 'load' });
  await page.waitForTimeout(600);
  const state = () => page.evaluate(() => window.__tailEndState());
  let s = await state();
  console.log('title state:', JSON.stringify(s));
  if (s.screen !== 'title') fail(`expected title screen, got ${s.screen}`);

  await page.keyboard.press('Space');
  await page.waitForTimeout(400);
  s = await state();
  console.log('after start:', JSON.stringify(s));
  if (s.screen !== 'play') fail(`expected play screen, got ${s.screen}`);
  if (!(s.timeLeft > 85 && s.timeLeft <= 90)) fail(`clock not near 90s: ${s.timeLeft}`);

  // A valid word, via the hint: Tab fills the input, Enter plays it.
  await page.keyboard.press('Tab');
  await page.waitForTimeout(200);
  const hinted = await page.evaluate(() => document.getElementById('word-input').value);
  console.log('hint filled:', hinted);
  if (!hinted) fail('hint did not fill the input');
  const scoreBefore = s.score;
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  s = await state();
  console.log('after valid word:', JSON.stringify(s));
  if (s.chain.length !== 1) fail(`expected 1 word in the chain, got ${s.chain.length}`);
  if (s.score <= scoreBefore) fail(`score did not rise after a valid word: ${s.score}`);
  if (!s.feedback.startsWith('+')) fail(`feedback does not show points: ${s.feedback}`);

  // A wrong word: 'zzz' neither starts with the needed letter nor is a word.
  const timeBefore = s.timeLeft;
  const scoreBeforeWrong = s.score;
  await page.keyboard.type('zzz');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  s = await state();
  console.log('after wrong word:', JSON.stringify(s));
  if (s.chain.length !== 1) fail('wrong word entered the chain');
  if (s.score !== scoreBeforeWrong) fail(`score changed on a wrong word: ${scoreBeforeWrong} -> ${s.score}`);
  if (s.timeLeft > timeBefore - 2.5) fail(`mistake did not cost ~3s: ${timeBefore} -> ${s.timeLeft}`);
  if (!/must start|not in the wordbook/.test(s.feedback)) fail(`bad feedback: ${s.feedback}`);

  // Pause freezes the clock.
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  const pausedAt = (await state()).timeLeft;
  await page.waitForTimeout(1200);
  const pausedLater = (await state()).timeLeft;
  console.log(`pause: ${pausedAt} -> ${pausedLater}`);
  if (Math.abs(pausedAt - pausedLater) > 0.05) fail('clock kept running while paused');
  await page.keyboard.press('Escape');

  // New game resets the round.
  await page.click('#new-button');
  await page.waitForTimeout(300);
  s = await state();
  console.log('after new game:', JSON.stringify(s));
  if (s.chain.length !== 0 || s.score !== 0) fail('new game did not reset');
  if (!(s.timeLeft > 85)) fail(`new game clock not reset: ${s.timeLeft}`);

  await browser.close();
} catch (error) {
  fail(`exception: ${error.message}`);
}

if (offsite.length > 0) fail(`off-local requests (not file://): ${offsite.join(', ')}`);
console.log(failed ? 'PLAY-TEST FAILED' : 'PLAY-TEST PASSED: no console errors, no failed requests, no network requests (file:// only)');
process.exit(failed ? 1 : 0);

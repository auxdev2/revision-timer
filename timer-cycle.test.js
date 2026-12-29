const puppeteer = require('puppeteer-core');
const path = require('path');
const FILE = require('url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
function check(name, ok, detail) {
  if (!ok) fails++;
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (detail ? ' | ' + detail : ''));
}
(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await page.goto(FILE, { waitUntil: 'load' });
  // Pretend a focus session is 2 seconds from the end, as the app itself would have stored it.
  await page.evaluateOnNewDocument(() => {
    localStorage.setItem('revision-timer-v1', JSON.stringify({
      settings: { work: 25, short: 5, long: 15, rounds: 4 },
      mode: 'work', remaining: 2, running: true, endsAt: Date.now() + 2000, completed: 3,
      tasks: [{ id: 'a', text: 'Chemistry: organic reactions', done: false }]
    }));
  });
  await page.reload({ waitUntil: 'load' });
  const text = (s) => page.$eval(s, e => e.textContent.trim());
  check('restored 3 completed sessions', (await text('#rounds')).startsWith('3'), await text('#rounds'));
  await sleep(4000);
  check('at zero it auto-switched to a break', (await text('#label')) !== 'Focus', await text('#label'));
  check('4th session done -> long break (rounds=4)', (await text('#label')) === 'Long break', await text('#label'));
  check('break timer is counting', (await text('#start')) === 'Pause', await text('#start'));
  check('rounds counter now 4', (await text('#rounds')).startsWith('4'), await text('#rounds'));
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('revision-timer-v1')));
  check('new mode persisted', stored.mode === 'long' && stored.running === true, JSON.stringify({ mode: stored.mode, running: stored.running }));
  await browser.close();
  console.log(fails ? '\nFAILURES: ' + fails : '\nall cycle checks passed');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });

const puppeteer = require('puppeteer-core');
const path = require('path');

const FILE = require('url').pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const results = [];
function check(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log((ok ? 'PASS' : 'FAIL') + ' | ' + name + (detail ? ' | ' + detail : ''));
}
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/usr/bin/google-chrome',
    headless: 'new',
    args: ['--no-sandbox', '--disable-dev-shm-usage', '--allow-file-access-from-files']
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errors.push('console: ' + m.text()); });

  await page.goto(FILE, { waitUntil: 'load' });
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: 'load' });

  const text = (sel) => page.$eval(sel, e => e.textContent.trim());

  check('initial time is 25:00', (await text('#time')) === '25:00', await text('#time'));
  check('initial mode label is Focus', (await text('#label')) === 'Focus', await text('#label'));
  check('start button says Start', (await text('#start')) === 'Start', await text('#start'));

  // task list
  await page.type('#newtask', 'Maths: produit scalaire');
  await page.click('#addform button[type="submit"]');
  await page.type('#newtask', 'Physics: exercises ch.4');
  await page.keyboard.press('Enter');
  let items = await page.$$eval('#tasks li', ls => ls.map(l => l.textContent));
  check('two tasks listed', items.length === 2, JSON.stringify(items));
  check('task counter shows 0/2', (await text('#taskcount')) === '0/2', await text('#taskcount'));
  await page.click('#tasks li input[type="checkbox"]');
  check('task counter shows 1/2 after checking', (await text('#taskcount')) === '1/2', await text('#taskcount'));

  // start the timer and watch it count down
  await page.click('#start');
  const t0 = await text('#time');
  await sleep(2600);
  const t1 = await text('#time');
  check('timer counts down after Start', t1 !== t0 && t1 < t0, `${t0} -> ${t1}`);
  check('start button becomes Pause', (await text('#start')) === 'Pause', await text('#start'));
  check('document title shows the running time', (await page.title()).includes(':'), await page.title());

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('revision-timer-v1') || 'null'));
  check('state written to localStorage', !!stored && stored.running === true && stored.tasks.length === 2,
    stored ? `running=${stored.running} tasks=${stored.tasks.length} endsAt=${stored.endsAt}` : 'null');

  // reload: timer + tasks must come back
  await page.reload({ waitUntil: 'load' });
  await sleep(800);
  const t2 = await text('#time');
  check('after reload timer still running (state restored)', t2 !== '25:00' && (await text('#start')) === 'Pause', t2);
  check('after reload tasks restored', (await page.$$eval('#tasks li', l => l.length)) === 2);
  check('after reload checked task still checked', (await text('#taskcount')) === '1/2', await text('#taskcount'));

  // pause
  await page.click('#start');
  const paused = await text('#time');
  await sleep(1500);
  check('pause freezes the countdown', (await text('#time')) === paused, `${paused} -> ${await text('#time')}`);

  // skip to break
  await page.click('#skip');
  check('skip moves to Short break', (await text('#label')) === 'Short break', await text('#label'));
  check('short break length is 5:00', (await text('#time')) === '05:00', await text('#time'));
  check('skip counted a focus session', (await text('#rounds')).startsWith('1'), await text('#rounds'));

  // mode tabs
  await page.click('.modes button[data-mode="long"]');
  check('long break tab gives 15:00', (await text('#time')) === '15:00', await text('#time'));
  await page.click('.modes button[data-mode="work"]');

  // settings
  await page.click('details.settings summary');
  await page.$eval('#s-work', e => { e.value = '30'; });
  await page.$eval('#s-work', e => e.dispatchEvent(new Event('change', { bubbles: true })));
  check('changing focus duration applies 30:00', (await text('#time')) === '30:00', await text('#time'));
  await page.$eval('#s-work', e => { e.value = '25'; });
  await page.$eval('#s-work', e => e.dispatchEvent(new Event('change', { bubbles: true })));

  // delete a task
  await page.click('#tasks li .del');
  check('delete removes a task', (await page.$$eval('#tasks li', l => l.length)) === 1);

  // end-to-end cycle: 1-minute focus, then break starts on its own
  await page.$eval('#s-work', e => { e.value = '1'; });
  await page.$eval('#s-work', e => e.dispatchEvent(new Event('change', { bubbles: true })));
  await page.click('details.settings summary'); // close settings so the phone screenshot is clean
  await page.click('#reset');
  await page.click('#start');
  check('1 minute focus session running', (await text('#time')) === '01:00' || (await text('#time')) === '00:59', await text('#time'));

  // screenshot mid-session (this is the attached evidence)
  await page.click('#addform button[type="submit"]').catch(() => {});
  await sleep(3200);
  const shot = path.join(__dirname, '..', 'screenshot.png');
  await page.screenshot({ path: shot, fullPage: true });
  check('screenshot written', true, shot);

  check('no page errors', errors.length === 0, errors.join(' | ') || 'none');

  const failed = results.filter(r => !r.ok);
  console.log('\n' + (results.length - failed.length) + '/' + results.length + ' checks passed');
  await browser.close();
  process.exit(failed.length ? 1 : 0);
})().catch(e => { console.error('HARNESS ERROR', e); process.exit(2); });

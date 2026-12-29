# Revision Timer

A pomodoro timer for studying that lives in a single HTML file. Open it from disk, it works. No build step, no server, no account, no network.

![The timer running mid-session](screenshot.png)

## Why

Revision sessions need a clock and a short list of what you meant to do. This is both, in one file you can copy to your phone, put on a USB stick, or keep in your notes app. It works offline, and nothing it stores ever leaves the device.

## Use it

Download `index.html` and open it in any browser:

- Desktop: double-click it, or `xdg-open index.html`.
- Android/iOS: open the file, then "Add to home screen" for an app-like icon.
- Optional local server (not needed): `python3 -m http.server` then visit `http://localhost:8000`.

## What it does

- **Work / break cycles.** 25 minute focus, 5 minute short break, 15 minute long break after every 4 focus sessions. Each duration and the round count are editable in Settings.
- **Countdown you can read across the room.** Big monospace clock, a ring that empties as the session runs, and the running time in the tab title.
- **Start, pause, reset, skip.** Pause keeps the remaining time; reset returns to the start of the current mode; skip ends the cycle early and moves on.
- **A task list.** Add what you are revising, tick it off, delete it. A counter shows `done/total`.
- **Saved state.** The current mode, remaining seconds, whether it is running, how many focus sessions you finished and the whole task list are written to `localStorage` on every change. Reload the page, close the tab, reboot the phone: come back and the timer is still counting down from where it should be. A running timer stores its end timestamp, so time spent with the tab closed is accounted for.
- **Automatic transitions.** When a focus session hits zero the app beeps (Web Audio, no asset files) and starts the break on its own.
- **Dark, phone-first layout.** One column, thumb-sized buttons, safe-area padding for notched screens, `prefers-reduced-motion` respected.

## Privacy

Everything is in `localStorage` under the key `revision-timer-v1`. There is no analytics, no font or script from a CDN, no fetch call of any kind. Settings has a "Clear saved data" link that wipes the stored state.

## Tests

The app is tested by driving a real Chrome instance with Puppeteer against the `file://` URL, so what is checked is the page as a browser actually runs it.

```sh
npm install                 # puppeteer-core only, no browser download: it drives the Chrome you already have
node timer.test.js          # 23 checks: start/pause/skip, tasks, persistence, settings, screenshot
node timer-cycle.test.js    # 6 checks: a session reaching zero rolls into the right break
```

Both scripts open `index.html` through `file://` in headless Chrome at a 390x844 phone viewport, so they exercise the page the same way a phone does.

`timer.test.js` also rewrites `screenshot.png`. Last run: 29/29 checks passed on Chrome 159.

## Files

```
index.html               the whole app
screenshot.png           phone-size capture of a running session
timer.test.js            interaction + persistence tests
timer-cycle.test.js      cycle-completion test
package.json             the test dependencies
```

## License

MIT. See `LICENSE`.

# The Christmas Alibi (聖夜のアリバイ)

A murder mystery for two players, one TV or laptop and two phones. About ninety minutes. No spoilers in this file.

> **Spoiler warning.** This repository contains the whole solution (`data/story.json`, `docs/`, `tests/`).
> Do not browse the code if you want to play. Free GitHub Pages needs a public repository, which also
> makes the solution public to anyone who looks.

## Play

1. Open the site on the TV or laptop and choose **Open on the TV**, then **START EXPERIENCE**.
2. Scan the code with both phones. One of you is Moon, the other Star.
3. Press **Begin**.

TV controls: → / Space / Enter / click / remote OK moves on. ← re-reads. `M` mutes. `Esc` / Back opens the menu.
If anything blocks, hold **Hold to skip** (or the forward key) for three seconds and confirm.

**Demo mode** (`tv.html?demo=1`, also used automatically when no Firebase config exists) runs all three
screens as tabs of one browser. Put the tabs in separate windows side by side.

## Run locally

```bash
npm ci
npm run serve          # http://localhost:8080  (demo mode unless js/config.js exists)
npm test               # validator, unit tests, rules tests, end-to-end tests (about 10 minutes)
npm run test:firebase  # the real Firebase code against local emulators (needs Java 21)
```

The first time, `npx playwright install chromium` downloads the test browser.

## Deploy to GitHub Pages

1. Set up Firebase: follow [SETUP_FIREBASE.md](SETUP_FIREBASE.md).
2. In the repository: **Settings → Secrets and variables → Actions → New repository secret**. Add
   `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_DATABASE_URL`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID`.
3. **Settings → Pages → Source: GitHub Actions**.
4. Merge to the default branch (`main`), or run **Actions → Test and deploy → Run workflow** on it.

Without the secrets the site still deploys, in demo mode only, which cannot connect real phones.
Only the site files are published; `docs/`, `tests/` and `tools/` are left out.

## Installing on phones

Installing is optional. Playing in the browser works just as well.

* **Android (Chrome):** menu → *Install app* or *Add to Home screen*.
* **iPhone and iPad:** open in Safari → Share → **Add to Home Screen**. There is no automatic install
  prompt, web pages cannot vibrate the phone, and an installed app has separate storage from Safari, so
  you may need to enter the room code once.

Offline, a phone can re-read evidence it has already downloaded. Live play needs a connection.

## Rooms and data

Rooms stay in the database until deleted. Use the TV menu's **End game and delete room**, or delete
old entries under `rooms/` in the Firebase console (Realtime Database → Data).

## Layout

`js/state.js`, `engine.js`, `scoring.js` are pure logic; `js/transport/` is the only code that knows about
Firebase; `js/tv/` and `js/phone/` are the screens. Fonts are subsetted by `tools/make-fonts.py`
(rerun it if the text of the interface changes), icons by `tools/make-icons.mjs`.
Optional background pictures can be listed in `assets/manifest.json`.

---
name: verify
description: How to build, launch, and drive this reveal.js slide series (home, decks, live presenter) to verify changes end-to-end in a real browser.
---

# Verifying this repo

A set of reveal.js decks (one `index.html` per top-level folder, no build step) plus a
live presentation server (`server.js`, covered by `test/`). `assets/decks.js` is the one
list of decks; the home page, presenter console, heads, share cards and sitemap read it.

Two templates exist:

- **New** (`assets/slides.css` + `assets/slides.js`, cover toys in `assets/toys.js`): every listed deck except `use-cases/`
  and `film/`. Parts are shown in `docs/slides.html`.
- **Old** (`assets/deck.css`, `deck.js`, `core.js`): `use-cases/` only.

Seven merged decks (`debugging orchestration knowledge verification security automation ai-map`)
are redirect pages: opening one must land on the new deck, on the right slide.

## Launch

```bash
npm test                              # links, heads, zips, template rules, answers recomputed from the practice data, server (a few seconds)
python3 -m http.server 8801 &         # static pages; a 404 for /qa/health is expected
PORT=8802 node server.js              # presenter flow; do not assume 8080 is free
```

`python3 -m http.server` drops requests when many decks load at once, which looks like
"Reveal is not defined". Load decks one by one or use `server.js`.

## Drive

In the cloud image Playwright is global and Chromium is pre-provisioned, so do not run
`playwright install`:

```js
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome' });
```

On a Mac use `chromium.launch({ channel: 'chrome' })`. Pages with the Q&A client keep an
SSE connection open, so wait for `load`, never `networkidle`.

### A new-template deck

Check four screens after any change to a deck or to `slides.css` / `slides.js`:
`?view=slides` at 1280×766 and `?view=read` at 390×844, each with `?theme=dark` and `?theme=light`.

- `Reveal.slide(i)` works in both views (`read` installs a stand-in for `window.Reveal`).
- Slides are 1280×720. Nothing may reach the bottom 22px or touch the title, and no text
  may render under 18px (SVG text included, so multiply by the SVG's scale).
- In `read`, `document.documentElement.scrollWidth` must equal `innerWidth`; only wide
  tables and `.fig.scroll` may scroll sideways on their own.
- Press what can be pressed: `.turn`, `.seg button`, `.quiz`, `.hunt > button`, `.copy`.
  Opening an answer must not push the slide over its edge.
- Covers hold one toy (`.toy`): press or drag it. With `localStorage['vibe-motion'] = 'off'` it must stand still.
- Quizzes (`section.ask`): before a pick the answer, the notes and `.late` stay hidden; a pick or `→`
  opens them; "다시" closes them. A two-line title must not run into the options.
- `N` toggles the notes, `R` the view, `T` the theme, `F` full screen, `Esc` the overview.
- `?print-pdf` prints one slide per page without the bottom bar.

### The film (`film/`)

A four-minute story drawn on a canvas. `film/README.md` explains the files. Every picture is a pure function of the beat, so
look at stills before you watch it move:

```bash
node film/make/look.mjs /tmp/a.jpg seven:12-30/2 undo --cols 6      # wide; add --tall for a phone
```

- Press the bubble "필름 틀어 줘" (or Space). Picture and sound must agree: `PLAYER.beat * .5` is within .06 s of `sound.currentTime`.
- `→`/`←` 5 s, with Shift one scene, `M`, `F`, the colored bar, and the pictures in "장면과 대본" below. Controls hide after 2 s.
- At the end type a chore and press Enter: the light goes on and a card with a first prompt appears. The text must not leave the page.
- Check 1366×650, 844×390 (phone on its side), 390×844 and 820×1180: the buttons, the bar and the mascot's face must not overlap.
- Live: start it from `/present/`. An audience tab on `/live` shows the same picture without sound, ignores keys and taps, and gets
  its own blank at the end. A tab that joins late catches up within 4 s. "따라가는 중" turns it into a normal player.
- After a change to `film/script.js` run `node film/make/page.mjs` and `film/make/score.py`; `npm test` says so if you forget.

### Home (`index.html`)

- The film poster is a dark room with sleeping eyes. Hover or focus turns the light on; on touch screens it goes on by itself.

- The first screen is one flat color with the mascot. The four order buttons (`#orders button`) change the
  page itself: title size, color, crowd, dancing letters. Each toggles, so a second press must undo it
  (color just moves on). On a phone the page scrolls to what changed.
- The entrance (letters drop, mascot rises) takes about a second. With motion off nothing moves, but the orders still work.
- The Konami code, or "vibe" in the search, gives all orders at once and undoes them after 8 s.
- The lists are posters in each deck's color with a small toy. The color must be the same in both themes.
- Posters use a stretched link, so click by coordinates rather than by text.
- Keys `1`–`9` open the matching symptom row; `/` or `Ctrl/⌘ K` opens the search. Try
  "보안", "에러", "엑셀", "RAG" and check the first hit.

### Web icons

`scripts/build-icons.js` draws them: lime for the home, presenter, live and 404 pages, the deck's own color for a deck. A browser
shows them at 16 px, so judge them at that size on a light and a dark tab, not enlarged. Chrome keeps what it picked in the
`Favicons` database of its profile; that is the only way to see the real bitmap without a window.

### Presenting

Quizzes are live: picks from phones (`POST /qa/pick`) are counted, a phone sees no counts before the
answer, and the presenter's `→` (`POST /qa/tell`) opens the answer on every screen that follows.

Open `/present/`, start a deck, and keep one desktop and one phone-sized audience tab on
`/live`. Both must follow the presenter, show the question row above the bottom bar without
covering text, and keep questions when the presenter moves to another deck. Pressing an
arrow key in the audience tab must switch it to "따라가기" (not following).

### Theme

`assets/theme.js` derives light colors from each page's own `<style>`, inline styles and SVG
colors. Linked CSS is not converted, so `slides.css`, `qa.css`, `deck.css` and `core.css`
carry hand-written light rules. Colors that mean something (Go stones, example screens) must
stay as they are: wrap them in `/* @keep-colors */ … /* @end-keep */` and look at them in light.

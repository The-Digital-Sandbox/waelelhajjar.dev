# waelelhajjar.dev

Personal site for Wael El Hajjar: a home page with a card per project, and one page per project. Hand-written HTML, CSS and JS with no build step, served by GitHub Pages.

## Pages

- `index.html` (home)
- `projects/spondula-apps.html`
- `projects/spondula-web.html`
- `projects/thursday.html`
- `projects/crimson-desert.html`
- `projects/the-digital-sandbox.html`
- `projects/smaller-things.html`

## Tests and smoke

Run the full suite from the repo root:

    node --test tests/*.test.mjs

`tests/copy-rules.test.mjs` reads its list of banned terms from `tests/banned.local.txt`. That file is private and git-ignored, so it is never published; create it locally before running the suite. Shape: one term per line, lines starting with `#` are comments, blank lines are ignored, and `\uXXXX` escapes are decoded (an em dash is written as the escape on its own line). The test fails with a clear message if the file is missing or has no terms.

Smoke a page in headless Chrome (path or URL):

    node tools/smoke.mjs index.html
    node tools/smoke.mjs index.html --width 390 --height 844
    node tools/smoke.mjs index.html --reduced-motion
    node tools/smoke.mjs index.html --budget 6000 --assert "some string"

- `--width` sets the window width (default 1440; `--height` sets height, default 900).
- `--reduced-motion` forces `prefers-reduced-motion`.
- `--budget` is the virtual-time budget in ms (default 4000).
- `--frame WxH` (http URLs only) loads the page in a same-origin iframe of exactly that size through `tools/frame.html`, because headless Chrome will not make its window narrower than about 500px. The iframe's `<html>` data attributes are copied onto the dumped page and its markup into `<template id="inner">`, so assertions read the same. The mobile tests use `--frame 390x844`.
- A run fails on any console output (the only exception is a 404 for `/favicon.ico`), on an abnormal Chrome exit, on an empty DOM, or after 60 seconds of wall-clock time.

Pages that load ES modules do not run from `file://`. Serve the folder over http first:

    python3 -m http.server 8000
    node tools/smoke.mjs http://localhost:8000/index.html

`tools/shot.sh <url> <out.png> [w] [h]` takes a screenshot of the top of a page. Adding `?goto=<id>` to a URL scrolls instantly to that id.

`js/diag.js` sets `data-inner-width`, `data-overflow`, `data-herolines` and `data-videos-playing` on `<html>` for the tests.

The layers figure on each project page is static markup written from the figure's `data-layers` JSON. After editing that JSON run `node tools/build-layers.mjs`; the tests run it with `--check`.

## Swapping in a render

Card and hero images are driven by the sidecar files in `renders/`. See `renders/README.md` for how a finished render replaces a placeholder, and `renders/prompts/README.md` for the prompt files that produce them.

## Owed assets

- Fresh iOS and Android recordings
- Spondula web captures
- 4K dragon captures and a flight clip
- Telegram screenshots
- Clean TDS captures
- The portrait
- The DNS records
- A teaser poster with something in it: every frame grabbed from the clip so far is flat ground, so this needs a frame-accurate grab (ffmpeg) or a different clip.
- Confirm the Spondula recordings show a staging persona, not a real person, and re-record from the staging rig if not.
- Approve the Thursday example exchange text

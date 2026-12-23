# Card templates

One folder per design. The website uploads the whole folder.

- `card.json`: name, type, entry page and the fields a buyer fills in.
- `card.html`, `card.css`, `card.js`: the design and animation.
- `fonts/`, `lib/`: bundled typefaces (OFL licences included) and GSAP (see https://gsap.com for its licence).

The site passes a buyer's details either as `window.CARD_DATA` before `card.js` loads,
or with `postMessage({type:'card:data', data, open})` to the card's iframe.
The card posts `{type:'card:ready'}` when it can receive them. `preview/index.html` shows both.

To try locally, copy `preview/index.html` next to `card.html` in a temporary folder and serve it.

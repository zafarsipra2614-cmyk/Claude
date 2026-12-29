# Card studio (Next.js)

`npm install`, then `npm run dev`. `npm run build` writes a static site to `out/`.

- `lib/wedding.js`: everything a buyer can change.
- `components/Invitation.js`: the story the guest scrolls through.
- `components/Scene.js`: the 3D garden. `lib/textures.js` and `lib/arch.js` paint and shape it.
- `lib/music.js`: the music, generated in the browser.
- `/birthday`: the pop-up birthday card (`components/birthday/`, `lib/birthday.js`, `lib/synth.js`). Original artwork in code.
  `atmosphere.js` (lighting), `water.js`, `nature.js` (cloth banner, grass, trees, ducks, boats), `wind.js`.
- `public/fonts/`: typefaces with their OFL licences.

The guest reply is not sent anywhere yet; it needs the website's backend.
GSAP has its own licence: https://gsap.com

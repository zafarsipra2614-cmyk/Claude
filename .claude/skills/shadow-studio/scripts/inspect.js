// Loads the engine in Node (no canvas needed: nothing is drawn) and prints the library as JSON.
const fs = require('fs'), path = require('path'), vm = require('vm');
const E = path.join(__dirname, '..', 'engine');
const ctx = { STORY: JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'defaults.json'))).props, console, Math, Date, Array, Object, JSON, Set, String, Number };
Object.assign(ctx.STORY, { hero: {}, villain: {} }); vm.createContext(ctx);
const src = ['lib.js', 'env.js', 'shots.js', 'fight.js', 'places.js', 'stage.js', 'home.js'].map(f => fs.readFileSync(path.join(E, f), 'utf8')).join('\n;\n');
vm.runInContext(src + `\n;this.__lib = { scenes: Object.keys(SHOTS), places: Object.fromEntries(Object.entries(PLACES).map(([k, v]) => [k, { floor: v.floor, desc: v.desc }])),
  poses: Object.keys(POSE), gestures: Object.keys(GESTURE), faces: Object.keys(EXPR), feels: Object.keys(FEEL), outfits: Object.keys(OUTFIT), moods: Object.keys(VMOOD), props: Object.keys(PROPS), frames: Object.keys(FRAME) };`, ctx);
process.stdout.write(JSON.stringify(ctx.__lib, null, 1));

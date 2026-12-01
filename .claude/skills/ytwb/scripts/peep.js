#!/usr/bin/env node
/*
  Build an Open Peeps character (hand-drawn people by Pablo Stanley, CC0) as an SVG for IMG().

  node peep.js <out.svg> '{"body":"PointingUp","face":"SmileBig","hair":"Long","accessory":"GlassRound","accent":"#4D96FF"}'
  "accent" draws the body (clothes and their outlines) in that colour; the head stays black.
  node peep.js <out.png> '{"cast":"james","pose":"happy"}'     a locked cast member (james, maya, leo, zara): fixed look, skin
                                                              tone and signature outfit; only the pose changes. Written as PNG.
  node peep.js <out.svg> '{"cast":"woman1","body":"Coffee","face":"Calm","accent":"#4D96FF"}'   an extra (unlocked) person
  node peep.js            list the cast and every body, face, hair, facial hair and accessory

  The SVG is cropped tightly around the figure. Then run prep.js on the project.
*/
const fs = require("fs");
const React = require("react"), { renderToStaticMarkup } = require("react-dom/server");
const peeps = require("react-peeps"), Peep = peeps.default;
const puppeteer = require("puppeteer-core");
const { findChrome } = require("./chrome");

// House style: no expressions that show teeth (or fangs). Use the suggested face instead.
const TEETH = { Concerned: "Solemn or ConcernedFear", Explaining: "Smile or Awe", Hectic: "Fear", LoveGrin: "Smile",
  LoveGrinTeeth: "Smile", Rage: "VeryAngry", SmileBig: "Smile, Cute or CheersNM", SmileLol: "Cute or CheersNM",
  SmileTeeth: "Smile", Monster: "Suspicious", Cyclops: "Suspicious" };
// Skin tones for the cast (applied to face, neck, arms and hands; clothes stay as drawn)
const SKIN = { fair: "#F7D9C4", light: "#EDBF99", medium: "#CF9466", tan: "#A86B45", deep: "#6E4430" };
// THE LOCKED CAST: named recurring characters. Each has a fixed look, skin tone and signature outfit, and a set of
// ready-made poses. Only "pose" (or a body from the outfit plus a face) may be chosen; nothing else can change.
const LOCKED = {
  james: { about: "25, Gen Z lead: volume quiff, clean-shaven, blue tee and white trousers",
    look: { hair: "ShortVolumed", facialHair: "None", accessory: "None" }, skin: "light",
    poses: { calm: ["ShirtFilled", "Calm"], happy: ["ShirtFilled", "Smile"], worried: ["ShirtFilled", "ConcernedFear"],
      thinking: ["ArmsCrossed", "Suspicious"], serious: ["ArmsCrossed", "Serious"], shrug: ["Whatever", "Blank"],
      explain: ["PointingFingerBW", "Smile"], stand: ["CrossedArmsBW", "Calm"], walk: ["WalkingBW", "Calm"],
      celebrate: ["RoboDanceBW", "CheersNM"], relaxed: ["RestingBW", "Smile"] } },
  maya: { about: "27, co-lead: long hair, white tee and blue trousers",
    look: { hair: "Long", facialHair: "None", accessory: "None" }, skin: "medium",
    poses: { calm: ["Shirt", "Calm"], happy: ["Shirt", "Smile"], worried: ["Shirt", "Solemn"], explain: ["PointingFingerWB", "Smile"],
      stand: ["CrossedArmsWB", "Calm"], thinking: ["CrossedArmsWB", "Suspicious"], walk: ["WalkingWB", "Calm"],
      sit: ["HandsBackWB", "Cute"], celebrate: ["RoboDanceWB", "CheersNM"], relaxed: ["RestingWB", "Smile"] } },
  leo: { about: "45, mentor: grey hair and moustache, round glasses, white blazer over a blue tee",
    look: { hair: "GrayShort", facialHair: "GrayFull", accessory: "GlassRound" }, skin: "fair",
    poses: { calm: ["BlazerBlackTee", "Calm"], happy: ["BlazerBlackTee", "Smile"], serious: ["BlazerBlackTee", "Serious"],
      thinking: ["BlazerBlackTee", "Suspicious"], stand: ["BlazerPantsWB", "Calm"], confident: ["BlazerPantsWB", "Smile"] } },
  zara: { about: "34, the expert: big natural hair, white collared shirt",
    look: { hair: "LongAfro", facialHair: "None", accessory: "None" }, skin: "deep",
    poses: { calm: ["ButtonShirt", "Calm"], happy: ["ButtonShirt", "Smile"], thinking: ["ButtonShirt", "Suspicious"],
      coffee: ["Coffee", "Calm"], stand: ["ShirtPantsWB", "Calm"], confident: ["ShirtPantsWB", "Smile"] } },
};
// Extra, unlocked people for crowds and one-off roles (no fixed outfit; add "skin" only with a body listed in skin-seeds.json)
const CAST = {
  man2: { hair: "Short", facialHair: "Goatee" }, man3: { hair: "Afro", facialHair: "FullMedium" },
  man4: { hair: "BaldSides", facialHair: "Full", accessory: "GlassRound" },
  woman1: { hair: "MediumBangs" }, woman2: { hair: "BunCurly", accessory: "GlassRound" }, woman3: { hair: "Bun" }, woman4: { hair: "Hijab" },
};
const SEEDS_ALL = JSON.parse(fs.readFileSync(require("path").join(__dirname, "skin-seeds.json"), "utf8"));
const POLYS = SEEDS_ALL._polygons || {};
const SEEDS = Object.fromEntries(Object.entries(SEEDS_ALL).filter(([k]) => !k.startsWith("_")));
const [, , out, spec] = process.argv;
if (out === "--cast") { console.log(JSON.stringify(LOCKED)); process.exit(0); }   // the locked cast as data (cast_sheets.py)
if (!out) {
  const k = o => Object.keys(o).join(", ");
  console.log("LOCKED CAST (\"cast\" + \"pose\"):");
  for (const [n, c] of Object.entries(LOCKED)) console.log(`  ${n.padEnd(6)} ${c.about}; skin ${c.skin}; poses: ${Object.keys(c.poses).join(", ")}`);
  console.log("extra cast:      " + Object.entries(CAST).map(([n, v]) => `${n} (${Object.values(v).join(", ")})`).join("; "));
  console.log("skin tones:      " + Object.keys(SKIN).join(", ") + "   (bodies with skin: " + Object.keys(SEEDS).join(", ") + ")");
  console.log("bust bodies:     " + k(peeps.BustPose));
  console.log("standing bodies: " + k(peeps.StandingPose));
  console.log("sitting bodies:  " + k(peeps.SittingPose));
  console.log("faces:           " + Object.keys(peeps.Face).filter(f => !TEETH[f]).join(", ") + "   (faces showing teeth are not allowed)");
  console.log("hair:            " + k(peeps.Hair));
  console.log("facial hair:     " + k(peeps.FacialHair));
  console.log("accessories:     " + k(peeps.Accessories));
  process.exit(0);
}
let o = JSON.parse(spec || "{}");
if (o.cast && LOCKED[o.cast]) {             // a locked character: pick a pose (or a body from the outfit + a face), nothing else
  const c = LOCKED[o.cast], { cast, pose, body, face, ...rest } = o;
  if (Object.keys(rest).length) { console.error(`${cast} is locked: only "pose" (or "body" + "face") can be chosen, not ${Object.keys(rest).join(", ")}.`); process.exit(1); }
  const outfit = [...new Set(Object.values(c.poses).map(p => p[0]))];
  let b0 = body, f0 = face;
  if (pose) { if (!c.poses[pose]) { console.error(`${cast} has no pose "${pose}": ${Object.keys(c.poses).join(", ")}`); process.exit(1); } [b0, f0] = [body || c.poses[pose][0], face || c.poses[pose][1]]; }
  if (!b0 || !f0) { console.error(`choose a pose for ${cast}: ${Object.keys(c.poses).join(", ")}`); process.exit(1); }
  if (!outfit.includes(b0)) { console.error(`"${b0}" is not ${cast}'s signature outfit; use one of: ${outfit.join(", ")}`); process.exit(1); }
  o = { ...c.look, body: b0, face: f0, accent: "#4D96FF", skin: c.skin };
} else if (o.cast) {
  if (!CAST[o.cast]) { console.error(`unknown cast "${o.cast}": ${[...Object.keys(LOCKED), ...Object.keys(CAST)].join(", ")}`); process.exit(1); }
  const { cast, ...rest } = o; o = { ...CAST[cast], ...rest };
}
if (o.skin) {
  if (SKIN[o.skin]) o.skin = SKIN[o.skin];
  if (!SEEDS[o.body]) { console.error(`skin tones need a body listed in skin-seeds.json (${Object.keys(SEEDS).join(", ")}); "${o.body}" is not mapped yet.`); process.exit(1); }
  if (!out.endsWith(".png")) { console.error("a character with a skin tone is written as a PNG: give an out path ending in .png"); process.exit(1); }
}
const big = { x: -1200, y: -1200, width: 3200, height: 4200 };
if (TEETH[o.face]) { console.error(`face "${o.face}" shows teeth, which the house style does not allow. Use ${TEETH[o.face]} instead.`); process.exit(1); }
const { accent, skin, ...props } = o;
const draw = ink => renderToStaticMarkup(React.createElement(Peep, { strokeColor: ink, backgroundColor: "#ffffff", viewBox: big, ...props }));
let svg = draw("#1f2328");
if (accent) {
  // brand accent: the body (clothes and their outlines) in the accent colour, the head stays black
  const bodyOf = m => { const i = m.indexOf("<g", m.indexOf("<g") + 2), j = m.indexOf("</g>", i);   // inside the wrapper group: the body first, then the head
    let depth = 0, k = i; while (k < m.length) { if (m.startsWith("<g", k)) depth++; if (m.startsWith("</g>", k) && --depth === 0) return [i, k + 4]; k++; } return [i, j]; };
  const blue = draw(accent), [bi, bj] = bodyOf(blue), [ki, kj] = bodyOf(svg);
  svg = svg.slice(0, ki) + blue.slice(bi, bj) + svg.slice(kj);
}
svg = svg.replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
(async () => {
  const browser = await puppeteer.launch({ executablePath: findChrome(), headless: "new",
    args: process.getuid && process.getuid() === 0 ? ["--no-sandbox"] : [] });
  const page = await browser.newPage();
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  const b = await page.evaluate(() => { const r = document.querySelector("svg > g").getBBox(); return { x: r.x, y: r.y, w: r.width, h: r.height }; });
  await browser.close();
  const pad = 12, vb = `${(b.x - pad).toFixed(0)} ${(b.y - pad).toFixed(0)} ${(b.w + 2 * pad).toFixed(0)} ${(b.h + 2 * pad).toFixed(0)}`;
  svg = svg.replace(/viewBox="[^"]*"/, `viewBox="${vb}" width="${(b.w + 2 * pad).toFixed(0)}" height="${(b.h + 2 * pad).toFixed(0)}"`);
  const Wv = b.w + 2 * pad, Hv = b.h + 2 * pad, vx = b.x - pad, vy = b.y - pad;
  if (!skin) {
    fs.writeFileSync(out, svg);
    console.log(`${out}: ${Wv.toFixed(0)} x ${Hv.toFixed(0)}`);
    return;
  }
  // skin tone: render at high resolution on a transparent background, then paint the skin regions
  const k = 1400 / Hv, pw = Math.round(Wv * k), ph = Math.round(Hv * k);
  const page2 = await (await puppeteer.launch({ executablePath: findChrome(), headless: "new",
    args: process.getuid && process.getuid() === 0 ? ["--no-sandbox"] : [] })).newPage();
  await page2.setViewport({ width: pw, height: ph });
  const big2 = svg.replace(/width="[^"]*" height="[^"]*"/, `width="${pw}" height="${ph}"`);
  await page2.setContent(`<html><body style="margin:0;background:transparent">${big2}</body></html>`);
  const tmp = out.replace(/\.png$/, ".raw.png");
  await page2.screenshot({ path: tmp, omitBackground: true });
  await page2.browser().close();
  const px = ([sx, sy]) => `${Math.round((sx - vx) * k)},${Math.round((sy - vy) * k)}`;
  const seeds = [...SEEDS[o.body].map(px), ...(POLYS[o.body] || []).map(pl => "poly:" + pl.map(px).join(";"))];
  require("child_process").execFileSync("python3", [require("path").join(__dirname, "skin.py"), tmp, out, skin, ...seeds], { stdio: "inherit" });
  fs.rmSync(tmp, { force: true });
  console.log(`${out}: ${pw} x ${ph} (skin ${skin})`);
})();

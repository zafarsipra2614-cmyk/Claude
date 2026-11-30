// The 4Ps of Marketing, captions only, ytwb house style.
// Each scene runs on a cursor `c`: every item starts when the previous one ends (+ a short breath).
const GAP = .06;
function write(s, x, y, size, at, o = {}) {           // handwriting pace
  const d = Math.max(.45, s.length * (o.rate || .08));
  return { b: T(s, x, y, size, at, d, o), end: at + d + GAP };
}
function draw(name, x, y, w, at, d, o) { const r = IMG(name, x, y, w, at, d, o); r.end = at + d + GAP; return r; }
function path(dstr, at, d, o) { P(dstr, at, d, o); return at + d + GAP; }
function title(s, A) { return write(s, 960, 150, 96, A(0, 0), { rate: .085, font: TITLE_FONT }).end; }

window.SCENES = {
  intro(A) {
    let c = A(0, 0);
    const t = write('The 4Ps of Marketing', 960, 215, 110, c, { rate: .075, font: TITLE_FONT }); c = t.end;
    c = path(wave(t.b.x + 20, t.b.x + t.b.width - 20, 252, 6, 110), c, .25, { c: BLUE, w: 10 });
    c = draw('james-phone', 300, 310, 380, c, 1.5).end;
    for (const x of [1000, 1220, 1440, 1660]) {
      c = path(circ(x, 560, 82), c, .25, { c: BLUE, w: 9, fill: BLUE, fillOp: .12 });
      c = write('P', x, 592, 100, c, { font: TITLE_FONT, rate: .22 }).end;
    }
    write('the 4Ps', 1330, 765, 64, c, { c: BLUE, font: TITLE_FONT, rate: .07 });
  },

  product(A) {
    let c = title('1. Product', A);
    c = draw('sneaker', 200, 360, 720, c, 1.0).end;
    c = path(icon.tick(1110, 470, 34), c, .25, { c: BLUE, fill: BLUE, fillOp: .15 });
    c = write('what you sell', 1170, 492, 66, c, { anchor: 'start' }).end;
    c = path(icon.tick(1110, 620, 34), c, .25, { c: BLUE, fill: BLUE, fillOp: .15 });
    write('the problem it solves', 1170, 642, 66, c, { anchor: 'start', c: BLUE });
  },

  price(A) {
    let c = title('2. Price', A);
    c = draw('price-tag', 300, 300, 400, c, .9).end;
    c = write('what they pay', 1300, 450, 70, c).end;
    c = path(arrow(1300, 500, 1300, 590), c, .25, { w: 8 });
    write('how they see you', 1300, 680, 70, c, { c: BLUE });
  },

  place(A) {
    let c = title('3. Place', A);
    c = draw('shop', 300, 290, 470, c, 1.0).end;
    c = write('in stores', 535, 840, 66, c).end;
    c = draw('phone-pin', 1220, 290, 290, c, .8).end;
    write('online', 1365, 840, 66, c, { c: BLUE });
  },

  promotion(A) {
    let c = title('4. Promotion', A);
    c = draw('megaphone', 240, 330, 560, c, 1.0).end;
    c = draw('customer', 1260, 280, 290, c, 1.5).end;
    write('ads · social posts · word of mouth', 960, 880, 56, c, { c: BLUE });
  },

  mix(A) {
    let c = title('The Marketing Mix', A);
    const boxes = [['Product', 470, 400], ['Price', 870, 400], ['Place', 870, 640], ['Promotion', 470, 640]];
    for (const [w, x, y] of boxes) {
      c = path(rect(x - 140, y - 60, 280, 120, 2), c, .3, { c: BLUE, w: 8, fill: BLUE, fillOp: .1 });
      c = write(w, x, y + 18, 56, c).end;
    }
    for (const a of [[625, 400, 715, 400], [870, 475, 870, 565], [715, 640, 625, 640], [470, 565, 470, 475]])
      c = path(arrow(...a), c, .14, { w: 7, label: 'loop arrow' });
    c = draw('james-think', 1260, 300, 340, c, 1.4).end;
    c = Math.max(c, A(1, 0));
    write('all four have to fit', 670, 850, 62, c, { c: BLUE });
  },

  remember(A) {
    let c = title('Remember', A);
    c = path(rect(180, 290, 720, 220, 2), c, .4, { c: BLUE, w: 8, fill: BLUE, fillOp: .08 });
    c = write('1960', 540, 395, 92, c, { font: TITLE_FONT, c: BLUE, rate: .15 }).end;
    c = write('E. Jerome McCarthy', 540, 470, 56, c).end;
    c = draw('james-point', 1260, 250, 330, c, 1.5).end;
    c = Math.max(c, A(1, 0));
    const t = write('Product · Price · Place · Promotion', 960, 830, 66, c, { c: BLUE, rate: .065 });
    path(wave(t.b.x + 20, t.b.x + t.b.width - 20, 868, 5, 110), t.end, .3, { c: BLUE, w: 9 });
  },
};

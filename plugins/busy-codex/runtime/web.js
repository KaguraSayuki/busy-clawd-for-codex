"use strict";
(() => {
  // src/art/pixels.ts
  var PER_COLUMN = 16 / 3;
  var PER_ROW = 12;
  var WIDTH = 96;
  var HELPER_WIDTH = 38;
  var INSET = 2;
  var MOST_HELPERS = 5;
  var HEIGHT = 48;
  var CLAY = "#819fff";
  var TERMINAL_BADGE = "#4155ff";
  var HAND = "#4964f5";
  var INK = "#081a43";
  var PAPER = "#f6faff";
  var LINE = "#95abc9";
  var GREEN = "#169f91";
  var MINT = "#5de3c2";
  var GOLD = "#ffc453";
  var RED = "#ed5369";
  var BLUE = "#69ceff";
  var PALE = "#d2e4fa";
  var GRAY = "#6883aa";
  var LEFT = 12;
  var paint = {
    parts: [],
    origin: LEFT,
    drop: 0,
    isBlinking: false,
    into: 1,
    lean: 0,
    shrug: 0,
    raised: [0, 0],
    dip: 0,
    turned: 0,
    head: [0, 0],
    isCoarse: false,
    isCoarsest: false,
    wider: 0
  };
  var isBack = () => Math.abs(paint.turned) > 12;
  var clicked = {};
  var half = (n) => Math.round(n * 2) / 2;
  var lay = (x, y, width2, h, color) => {
    const left = x + half(paint.origin);
    const from = y + half(paint.drop);
    const top = Math.max(0, from);
    const height = Math.min(HEIGHT, from + h) - top;
    if (width2 > 0 && height > 0) paint.parts.push([left, top, width2, height, color]);
  };
  var fitted = (left, top, right, bottom) => {
    const { fit } = paint;
    if (fit === void 0) return { left, top, right, bottom };
    const [x, y] = fit;
    return { left: x + half(left / 2), top: y + half(top / 2), right: x + half(right / 2), bottom: y + half(bottom / 2) };
  };
  var put = (x, y, w, h, color) => {
    const { window: window2, fit } = paint;
    if (window2 === void 0 && fit === void 0) return lay(x, y, w, h, color);
    const { left, top, right, bottom } = fitted(x, y, x + w, y + h);
    if (window2 === void 0) return lay(left, top, right - left, bottom - top, color);
    const from = Math.max(left, window2.left);
    const high = Math.max(top, window2.top);
    lay(from, high, Math.min(right, window2.right) - from, Math.min(bottom, window2.bottom) - high, color);
  };
  var within = (x, y, x2, y2, draw2) => {
    const { window: outer } = paint;
    const { left, top, right, bottom } = fitted(x, y, x2, y2);
    paint.window = outer === void 0 ? { left, top, right, bottom } : { left: Math.max(left, outer.left), top: Math.max(top, outer.top), right: Math.min(right, outer.right), bottom: Math.min(bottom, outer.bottom) };
    if (paint.window.left < paint.window.right && paint.window.top < paint.window.bottom) draw2();
    paint.window = outer;
  };
  var r = (x, y, w, h, color) => put(Math.round(x), Math.round(y), Math.round(w), Math.round(h), color);
  var drawnBy = (draw2) => {
    const { parts, origin, drop, window: window2, fit } = paint;
    Object.assign(paint, { parts: [], origin: 0, drop: 0, window: void 0, fit: void 0 });
    draw2();
    const drawn = paint.parts;
    Object.assign(paint, { parts, origin, drop, window: window2, fit });
    return drawn;
  };
  var widened = (q) => q < 8 ? q : q > 16 ? q + paint.wider : q + Math.round(paint.wider / 2);
  var cutFor = (x, draw2) => {
    if (paint.wider === 0) return draw2();
    drawnBy(draw2).forEach(([left, y, w, h, color]) => put(x + widened(left - x), y, widened(left + w - x) - widened(left - x), h, color));
  };
  var thin = () => paint.fit === void 0 ? 0.5 : 1;
  var edge = (x, y, w, h) => {
    if (paint.isCoarse) return;
    const by = thin();
    if (fitted(x, y, x, y).top + half(paint.drop) < HEIGHT) put(x - by, y - by, w + by * 2, h + by * 2, LINE);
  };
  var onMini = (x, y, draw2) => {
    const { fit, turned } = paint;
    Object.assign(paint, { fit: [x, y], turned: 0 });
    draw2();
    Object.assign(paint, { fit, turned });
  };
  var times = (n, fn) => {
    for (let i = 0; i < n; i++) fn(i);
  };
  var ease = (t, from, to) => {
    const p = Math.max(0, Math.min(1, (t - from) / (to - from)));
    return (1 - Math.cos(p * Math.PI)) / 2;
  };
  var pick = (list, i) => list[i % list.length] ?? list[0];
  var miniEyes = () => paint.isCoarse ? [3, 9] : [4, 11];
  var dressed = {};
  var SKY = "#acaeff";
  var GLEAM = "#d4d8ff";
  var BASE = "#343fca";
  var WHITE = "#ffffff";
  var promptMark = (x, y, scale = 1) => {
    for (const [dx, dy] of [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]]) {
      put(x + dx * scale, y + dy * scale, 2 * scale, scale, WHITE);
    }
    put(x + 5 * scale, y + 4 * scale, 4 * scale, scale, WHITE);
  };
  var cloud = (x, y, w, h, lean = 0, badge = true) => {
    const bottom = y + h;
    const flat = paint.isCoarse;
    const side = Math.round(lean / 2);
    const wide = w - 24;
    const frost = flat ? CLAY : GLEAM;
    const lilac = flat ? CLAY : SKY;
    const edge2 = flat ? CLAY : "#607ff9";
    if (!flat && !dressed.hat && h >= 14) {
      r(x + 6 + lean, y - 2, 6 + wide, 1, frost);
      r(x + 4 + lean, y - 1, 10 + wide, 2, lilac);
      r(x + 5 + lean, y - 1, 3, 1, frost);
      r(x + 15 + wide, y - 1, 4, 1, frost);
      r(x + 14 + wide, y, 7, 2, lilac);
    } else r(x + 4 + side, y, w - 8 - side, 1, frost);
    r(x + 3 + side, y + 1, w - 6 - side, 3, lilac);
    r(x + 2, y + 3, w - 4, 1, lilac);
    r(x + 4 + side, y + 3, w - 8 - side, 1, CLAY);
    r(x + 1, y + 4, w - 2, h - 6, CLAY);
    r(x, y + 6, w, h - 10, CLAY);
    r(x + 1, bottom - 4, w - 2, 2, edge2);
    r(x + 3, bottom - 3, w - 6, 2, edge2);
    r(x + 3, bottom - 2, w - 6, 2, flat ? CLAY : HAND);
    if (flat) return;
    r(x + 2, y + 3, 2, 1, frost);
    r(x + 1, y + 4, 2, 1, lilac);
    r(x, y + 6, 1, Math.min(3, h - 8), lilac);
    r(x + w - 1, y + 6, 1, h - 10, edge2);
    r(x + w - 2, bottom - 6, 1, 3, edge2);
    r(x + 2, bottom - 3, 3, 1, HAND);
    r(x + w - 5, bottom - 3, 3, 1, HAND);
    if (badge && h >= 13 && !isBack() && paint.lid === void 0 && !dressed.isCovered) {
      const at2 = x + 12 + paint.turned;
      const pin = h >= 20 ? bottom - 2 : bottom;
      within(x + 2, y, x + w - 2, bottom, () => {
        r(at2 - 5, pin - 6, 10, 6, "#3d52df");
        r(at2 - 6, pin - 5, 12, 4, "#3d52df");
        for (const [dx, dy] of [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]]) {
          put(at2 - 4 + dx, pin - 5.5 + dy, 1.5, 1, WHITE);
        }
        put(at2 + 0.5, pin - 2, 3.5, 1.5, WHITE);
      });
    }
  };
  var body = (x, y, h = 16, badge = true) => {
    const dip = Math.round(paint.dip);
    paint.head = [Math.round(x + paint.lean), Math.round(y + dip)];
    const high = Math.round(h - dip);
    cloud(...paint.head, 24, high, 0, badge);
    dressed.body?.(...paint.head, high);
  };
  var stub = (x, y, isRight = false) => {
    const up = paint.shrug + paint.raised[isRight ? 1 : 0];
    const left = Math.round(x + paint.lean);
    const top = Math.round(y - up);
    r(left, top, 5, 4, CLAY);
    const { length } = paint.parts;
    if (!paint.isCoarse) {
      r(left, top + 3, 5, 1, HAND);
      r(left + (isRight ? 1 : 0), top, 4, 1, SKY);
      r(left + (isRight ? 5 : -1), top + 1, 1, 2, CLAY);
    }
    dressed.arm?.(left, top, isRight);
    dressed.sleeve = paint.parts.length - length;
  };
  var foot = (x, y, high) => {
    r(x, y, 4, high, HAND);
    if (high < 2 || paint.isCoarse) return;
    r(x - 1, y + high - 2, 6, 2, BASE);
    r(x - 1, y + high - 2, 6, 1, HAND);
  };
  var legs = (x, y) => [4, 16].forEach((q) => foot(x + q, y - 1, 5));
  var miniCloud = (x, y, h) => {
    r(x + 3, y, 6, 1, paint.isCoarse ? CLAY : SKY);
    r(x + 1, y + 1, 10, 1, CLAY);
    r(x, y + 2, 12, h - 3, CLAY);
    r(x + 1, y + h - 1, 10, 1, HAND);
    if (!paint.isCoarse && h >= 8) {
      r(x + 2, y + h - 2, 8, 1, HAND);
      promptMark(x + 4, y + h - 3.5, 0.5);
    }
  };
  var hand = (x, y) => r(x, y - paint.shrug, 4, 4, HAND);
  var keys = (x, y, n, gap2) => times(n, (i) => r(x + i * gap2, y, gap2 > 3 ? 2 : 1, 1, GRAY));
  var REACH = { open: [0, 2], shut: [1, 3], happy: [2, 4], peek: [1, 3], stir: [1, 3] };
  var inView = (left, y, look, gap2) => {
    const { view } = dressed;
    if (view === void 0) return [left, y, gap2];
    const [x, top] = paint.head;
    const [before, after] = REACH[look];
    const [from, to] = [x + widened(view[0]) + before, x + widened(view[1]) - after];
    const wide = Math.min(gap2, to - from);
    return [Math.max(from, Math.min(to - wide, left)), Math.max(top + (view[3] ?? 0), Math.min(y, top + view[2] - 4)), wide];
  };
  var eyes = (ahead, high, look, apart = 12) => {
    if (clicked.him?.(ahead, high, apart) === true) return;
    dressed.face?.(...inView(ahead, high, "open", apart));
    const [left, y, gap2] = inView(ahead, high, look === "open" && paint.isBlinking ? "shut" : look, apart);
    [left, left + gap2].forEach((x, i) => {
      if (look === "open" && !paint.isBlinking || look === "peek" && i === 1) {
        if (paint.isCoarse || dressed.face || paint.turned !== 0 || paint.wider !== 0) return r(x, y, 2, 4, INK);
        const eye = Math.min(paint.head[0] + 19, Math.max(
          paint.head[0] + 2,
          Math.round(x + (gap2 > 12 ? 1 - 2 * i : 0) - i)
        ));
        const top = Math.max(paint.head[1] + 3, Math.round(y));
        r(eye, top + 1, 3, 3, INK);
        put(eye + 0.5, top, 2, 5, INK);
        put(eye + 0.5, top + 0.5, 1, 1, WHITE);
        if (!dressed.view && !dressed.face && top <= paint.head[1] + 5) {
          put(eye + (i ? 1.5 : -1.5), top + 5, 3, 1, "#ffc0d8");
        }
        return;
      }
      if (look === "stir" && i === 1) return r(x, y + 2, 2, 2, INK);
      if (look !== "happy") return r(x - 1, y + 2, 4, 1, INK);
      const smile = dressed.face || paint.isCoarse ? x : Math.max(paint.head[0] + 4, Math.min(paint.head[0] + 18, x));
      r(smile - 2, y + 2, 2, 2, INK);
      r(smile - 1, y + 1, 4, 2, INK);
      r(smile + 2, y + 2, 2, 2, INK);
    });
  };

  // src/art/repertoire.ts
  var keyOf = (kind, turn) => `${kind.id}/${turn.id}`;
  var restOf = (kind) => `${kind.id}/*`;
  var comes = (turn) => turn.isExtra !== true;
  var isOnElse = (kind, turn, chosen) => chosen[restOf(kind)] ?? comes(turn);
  var isTicked = (kind, turn, chosen) => chosen[keyOf(kind, turn)] ?? isOnElse(kind, turn, chosen);
  var firstOf = (turns) => turns.find(comes) ?? turns[0];
  var tickedOf = (kind, chosen) => {
    const ticked = kind.turns.filter((turn) => isTicked(kind, turn, chosen));
    return ticked.length > 0 || kind.mayBeNone === true ? ticked : kind.turns.filter((turn) => turn === firstOf(kind.turns));
  };
  var asItCame = (kind, chosen) => Object.fromEntries(Object.entries(chosen).filter(([key2]) => !key2.startsWith(`${kind.id}/`)));
  var tick = (kind, turn, chosen) => {
    const isOn = !isTicked(kind, turn, chosen);
    if (!isOn && kind.mayBeNone !== true && tickedOf(kind, chosen).length === 1) return chosen;
    const { [keyOf(kind, turn)]: _, ...others } = chosen;
    const next2 = isOn === isOnElse(kind, turn, chosen) ? others : { ...others, [keyOf(kind, turn)]: isOn };
    return kind.turns.every((one) => isTicked(kind, one, next2) === comes(one)) ? asItCame(kind, next2) : next2;
  };
  var pick2 = (kind, chosen, last2, can = () => true, random = Math.random) => {
    const able = kind.turns.filter(can);
    const ticked = able.filter((turn) => isTicked(kind, turn, chosen));
    if (ticked.length === 0) return kind.mayBeNone === true ? void 0 : firstOf(able);
    const others = ticked.filter(({ id }) => id !== last2);
    const from = others.length > 0 ? others : ticked;
    if (from.length === 1) return from[0];
    const alike = (list, share) => list.filter((one) => (one.share ?? 1) === share).length;
    const chances = from.map(({ share = 1 }) => share * alike(ticked, share) / alike(from, share));
    let at2 = random() * chances.reduce((sum, chance) => sum + chance, 0);
    return from.find((_, i) => (at2 -= chances[i] ?? 0) < 0) ?? from[from.length - 1];
  };
  var pickPlace = (kind, ...rest) => {
    const turn = pick2(kind, ...rest);
    return turn && kind.turns.indexOf(turn);
  };
  var chosenFrom = (kept) => typeof kept === "object" && kept !== null && !Array.isArray(kept) ? Object.fromEntries(Object.entries(kept).filter((one) => typeof one[1] === "boolean").slice(0, 500)) : {};

  // src/art/costumes.ts
  var INKS = {
    r: RED,
    R: "#9c2430",
    a: "#f58a2c",
    A: "#d96a1c",
    o: GOLD,
    O: "#d9982b",
    Y: "#f9d74c",
    h: "#efd291",
    t: "#cfa468",
    T: "#8f5d3b",
    d: "#6b4430",
    g: GREEN,
    G: "#62b96c",
    m: MINT,
    q: "#2f9c9c",
    b: BLUE,
    u: "#3f70b8",
    n: "#3f4c6b",
    N: "#56658a",
    v: "#8763c4",
    V: "#6a48a3",
    c: "#ee8fb4",
    C: "#c9527f",
    k: "#4d5162",
    K: "#6d7286",
    i: INK,
    w: PAPER,
    W: PAPER,
    p: PALE,
    l: LINE,
    y: GRAY,
    L: "#c3dc35",
    e: "#e8505a",
    f: "#45b4e0",
    x: CLAY
  };
  var ink = (letter2) => INKS[letter2] ?? INK;
  var picture = (...rows) => {
    const pieces = [];
    rows.forEach((row2, y) => {
      for (const run of row2.matchAll(/([^.])\1*/g)) {
        const [{ length: w }, letter2 = "i"] = run;
        const above = pieces.find((one) => one.x === run.index && one.w === w && one.letter === letter2 && one.y + one.h === y);
        if (above === void 0) pieces.push({ x: run.index, y, w, h: 1, letter: letter2 });
        else above.h += 1;
      }
    });
    return (left, top) => {
      const x = Math.round(left);
      const y = Math.round(top);
      pieces.forEach((one) => one.letter === "w" && edge(x + one.x, y + one.y, one.w, one.h));
      pieces.forEach((one) => put(x + one.x, y + one.y, one.w, one.h, ink(one.letter)));
    };
  };
  var small = (rows) => {
    const draw2 = picture(...rows);
    return (x, y) => draw2(x + Math.floor((10 - (rows[0]?.length ?? 0)) / 2), y + Math.floor((7 - rows.length) / 2));
  };
  var isRows = (back) => Array.isArray(back);
  var hat = (name, left, low, rows, icon, { back, ...fit } = {}) => {
    const front = picture(...rows);
    const behind2 = back === void 0 ? front : picture(...isRows(back) ? back : rows.map((row2) => [...row2].map((letter2) => back[letter2] ?? letter2).join("")));
    return {
      name,
      icon: small(icon),
      ...fit,
      draw: (x, y, away) => within(
        x - 20,
        -100,
        x + 44,
        y + 1 + Math.round((low - 1) * Math.max(0, 1 - away * 3)),
        () => (isBack() ? behind2 : front)(x + left, y + low - rows.length + Math.round(rows.length * away))
      )
    };
  };
  var nightcapOn = (x, y) => {
    if (paint.isCoarse) {
      r(x + 2, y - 10, 12, 2, BLUE);
      r(x, y - 8, 18, 2, BLUE);
      r(x - 2, y - 6, 24, 4, BLUE);
      r(x - 4, y - 6, 4, 8, BLUE);
      r(x - 6, y + 2, 4, 4, PAPER);
      return r(x - 2, y - 2, 28, 6, PAPER);
    }
    r(x, y - 5, 22, 3, BLUE);
    r(x - 1, y - 8, 19, 3, BLUE);
    r(x + 1, y - 10, 12, 2, BLUE);
    r(x - 4, y - 6, 4, 7, BLUE);
    edge(x - 6, Math.round(y) + 1, 5, 5);
    r(x - 6, y + 1, 5, 5, PAPER);
    r(x - 1, y - 2, 26, 3, PAPER);
  };
  var NUMBERS = [
    ".ooo. ..oo. oooo. oooo. oo.oo ooooo .ooo. ooooo .ooo. .ooo.",
    "oo.oo .ooo. ...oo ...oo oo.oo oo... oo... ...oo oo.oo oo.oo",
    "oo.oo ..oo. ...oo ...oo oo.oo oo... oo... ...oo oo.oo oo.oo",
    "OO.OO ..OO. .OOO. .OOO. OOOOO OOOO. OOOO. ..OO. .OOO. .OOOO",
    "OO.OO ..OO. OO... ...OO ...OO ...OO OO.OO ..OO. OO.OO ...OO",
    "OO.OO ..OO. OO... ...OO ...OO ...OO OO.OO .OO.. OO.OO ...OO",
    ".OOO. .OOOO OOOOO OOOO. ...OO OOOO. .OOO. .OO.. .OOO. .OOO."
  ];
  var SMALL_NUMBERS = [
    ".OO. .OO. OOO. OOO. O..O OOOO .OO. OOOO .OO. .OO.",
    "O..O ..O. ...O ...O O..O O... O... ...O O..O O..O",
    "O..O ..O. .OO. .OO. OOOO OOO. OOO. ..O. .OO. .OOO",
    "O..O ..O. O... ...O ...O ...O O..O .O.. O..O ...O",
    ".OO. .OOO OOOO OOO. ...O OOO. .OO. .O.. .OO. .OO."
  ];
  var spell = (numbers, text) => {
    const wide = (numbers[0] ?? "").indexOf(" ");
    return numbers.map((row2) => [...text].map((number) => row2.slice(Number(number) * (wide + 1)).slice(0, wide)).join("."));
  };
  var yearFor = (now) => now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
  var yearBand = (year) => [...[...spell(NUMBERS, String(year)), "..k.....k.....k.....k..", "..k.....k.....k.....k.."].map((row2) => `${row2}.`), "k".repeat(24)];
  var smallYearBand = (year) => [...spell(SMALL_NUMBERS, String(year).slice(-2)).map((row2) => `..${row2}...`), ".kkkkkkkkkkkk."];
  var YEAR = yearFor(/* @__PURE__ */ new Date());
  var COARSE_NUMBERS = [
    "ooo .o. oo. ooo o.o ooo o.. ooo ooo ooo",
    "o.o oo. ..o .oo o.o oo. ooo ..o ooo o.o",
    "o.o .o. .o. ..o ooo ..o o.o .o. o.o ooo",
    "ooo ooo ooo ooo ..o oo. ooo .o. ooo ..o"
  ];
  var COARSE_YEAR = picture(...spell(COARSE_NUMBERS, String(YEAR).slice(-2)).flatMap((row2) => Array(2).fill([...row2].map((dot2) => dot2.repeat(2)).join(""))));
  var coarseYear = (x, y) => {
    const top = 8 * Math.round((y - 4) / 8) - 8;
    r(x, top, 24, y - top, ink("k"));
    if (paint.isCoarsest) [4, 14].forEach((q) => r(x + q, top, 6, 4, GOLD));
    else COARSE_YEAR(x + 5, top);
  };
  var withCoarse = (one, coarse) => ({ ...one, draw: orCoarse(one.draw, coarse) });
  var orCoarse = (draw2, coarse) => (...at2) => (paint.isCoarse ? coarse : draw2)(...at2);
  var HATS = {
    chef: hat(
      "Chef\u2019s hat",
      4,
      1,
      [
        "....wwwwwwww....",
        "..wwwwwwwwwwww..",
        ".wwwwwwwwwwwwww.",
        ".wwwwwwwwwwwwww.",
        ".wwwwwwwwwwwwww.",
        "..wwwwwwwwwwww..",
        "...wwlwwwwlww...",
        "...wwlwwwwlww...",
        "...pppppppppp...",
        "...pppppppppp..."
      ],
      [".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", ".wwwwwwww.", "..wwwwww..", "..yyyyyy.."]
    ),
    hard: hat(
      "Hard hat",
      2,
      1,
      [
        ".......YYYYYY.......",
        "....YYYOYYYYOYYY....",
        "...YYYYOYYYYOYYYY...",
        "..YYYYYOYYYYOYYYYY..",
        "..YYYYYOYYYYOYYYYY..",
        "..YYYYYOYYYYOYYYYY..",
        "OOOOOOOOOOOOOOOOOOOO",
        "OOOOOOOOOOOOOOOOOOOO"
      ],
      ["...YYYY...", ".YYOYYOYY.", ".YYOYYOYY.", "YYYOYYOYYY", "OOOOOOOOOO"]
    ),
    cowboy: hat(
      "Cowboy hat",
      1,
      1,
      [
        "......TTT....TTT......",
        "......TTTTTTTTTT......",
        "......TTTTTTTTTT......",
        "......TTTTTTTTTT......",
        "TT....hhhhhhhhhh....TT",
        "TTT...TTTTTTTTTT...TTT",
        ".TTTTTTTTTTTTTTTTTTTT.",
        "...TTTTTTTTTTTTTTTT..."
      ],
      ["...TTTT...", "...TTTT...", "...hhhh...", "T..TTTT..T", "TTTTTTTTTT", ".TTTTTTTT."]
    ),
    wizard: hat(
      "Wizard\u2019s hat",
      2,
      1,
      [
        "............vvvv....",
        "..........vvvv......",
        ".........vvvvv......",
        "........vvvvvvv.....",
        "........vvvvovv.....",
        ".......vvvvooovv....",
        ".......vvvvvovvv....",
        "......vvvvvvvvvvv...",
        "......ooooooooooo...",
        "vvvvvvvvvvvvvvvvvvvv",
        ".vvvvvvvvvvvvvvvvvv."
      ],
      ["......vv..", "....vvv...", "....vvvv..", "...vvovv..", "...vvvvvv.", "...oooooo.", "vvvvvvvvvv"]
    ),
    space: hat(
      "Space helmet",
      -3,
      10,
      [
        ".......wwwwwwwwwwwwwwww.......",
        ".....wwwwwwwwwwwwwwwwwwww.....",
        "....wwwwwwwwwwwwwwwwwwwwww....",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "..wwwwwwwwwwwwwwwwwwwwwwwwww..",
        "..wwwyyyyyyyyyyyyyyyyyyyywww..",
        "..wwy....................yww..",
        "..wwy....................yww..",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "rrwwy....................ywwrr",
        "..wwy....................yww..",
        "..wwy....................yww..",
        "..wwwyyyyyyyyyyyyyyyyyyyywww.."
      ],
      [".wwwwwwww.", "wwwwwwwwww", "wwyyyyyyww", "wyxxxxxxyw", "wyxxxxxxyw", "wwyyyyyyww"],
      {
        view: [2, 22, 9, 1],
        isSealed: true,
        back: [
          ".......wwwwwwwwwwwwwwww.......",
          ".....wwwwwwwwwwwwwwwwwwww.....",
          "....wwwwwwwwwwwwwwwwwwwwww....",
          "...wwwwwwwwwwwwwwwwwwwwwwww...",
          ...Array(4).fill("..wwwwwwwwwwwwwwwwwwwwwwwwww.."),
          ...Array(4).fill("rrwwwwwwwwwwwwwwwwwwwwwwwwwwrr"),
          ...Array(3).fill("..wwwwwwwwwwwwwwwwwwwwwwwwww..")
        ]
      }
    ),
    crown: hat(
      "Crown",
      5,
      1,
      ["oo....oo....oo", "oo...oooo...oo", "ooo.oooooo.ooo", "oooooooooooooo", "oorroobboorroo", "oorroobboorroo", "OOOOOOOOOOOOOO"],
      ["o...oo...o", "oo.oooo.oo", "oooooooooo", "orrobborro", "oooooooooo", "OOOOOOOOOO"]
    ),
    graduate: hat(
      "Graduation cap",
      1,
      1,
      [
        ".........KKKK.........",
        ".....KKKKKKKKKKKK.....",
        ".KKKKKKKKKooooooooooK.",
        ".....KKKKKKKKKKKK..o..",
        "......kkkkkkkkkk...o..",
        "......kkkkkkkkkk..ooo.",
        "......kkkkkkkkkk..ooo.",
        "......kkkkkkkkkk..ooo."
      ],
      ["....KK....", ".KKKKKKKK.", "KKKKooooKo", ".KKKKKKKKo", "..kkkkkk.o", "..kkkkkk.o"]
    ),
    headband: hat(
      "Headband",
      0,
      7,
      [
        "..............................",
        "rrrrrrrrrrrrrrrrrrrrrrrr......",
        "rrrrrrrrrrrrrrrrrrrrrrrrRRR...",
        "........................RRRRR.",
        ".........................rrrRR",
        "..........................rrr.",
        "...........................rr."
      ],
      ["rrrrrrr...", "rrrrrrrRR.", ".......RRR", "........rr", ".........r"],
      { view: [0, 24, Infinity, 3] }
    ),
    antennae: hat(
      "Antennae",
      4,
      1,
      [
        "ooo..........ooo",
        "ooo..........ooo",
        "ooo..........ooo",
        "..k..........k..",
        "..kk........kk..",
        "...k........k...",
        "...kk......kk...",
        ".kkkkkkkkkkkkkk."
      ],
      ["oo......oo", "oo......oo", ".k......k.", ".kk....kk.", "..k....k..", "..kkkkkk.."]
    ),
    bow: hat(
      "Big bow",
      4,
      1,
      [
        "rrr..........rrr",
        "rrrrr......rrrrr",
        "rrrrrrRRRRrrrrrr",
        "rRRrrrRRRRrrrRRr",
        "rrrrrrRRRRrrrrrr",
        "rrrrr......rrrrr",
        "rrr..rr..rr..rrr",
        "....rrr..rrr...."
      ],
      ["rr......rr", "rrrr..rrrr", "rrrrRRrrrr", "rrrrRRrrrr", "rrrr..rrrr", "rr.r..r.rr"]
    ),
    top: hat(
      "Top hat",
      4,
      1,
      [
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...kkkkkkkkkk...",
        "...rrrrrrrrrr...",
        "...rrrrrrrrrr...",
        "kkkkkkkkkkkkkkkk",
        "kkkkkkkkkkkkkkkk"
      ],
      ["..kkkkkk..", "..kkkkkk..", "..kkkkkk..", "..rrrrrr..", "..kkkkkk..", "kkkkkkkkkk"]
    ),
    bowler: hat(
      "Bowler hat",
      3,
      1,
      [
        "......dddddd......",
        "....dddddddddd....",
        "...dddddddddddd...",
        "...dddddddddddd...",
        "...dddddddddddd...",
        "...TTTTTTTTTTTT...",
        "dd.dddddddddddd.dd",
        ".dddddddddddddddd."
      ],
      ["...dddd...", "..dddddd..", ".dddddddd.", ".TTTTTTTT.", "dddddddddd"]
    ),
    straw: hat(
      "Straw hat",
      -1,
      1,
      [
        "........hhhhhhhhhh........",
        ".......hhhhhhhhhhhh.......",
        ".......hhhhhhhhhhhh.......",
        ".......rrrrrrrrrrrr.......",
        ".......rrrrrrrrrrrr.......",
        "hhhhhhhhhhhhhhhhhhhhhhhhhh",
        ".tttttttttttttttttttttttt."
      ],
      ["...hhhh...", "..hhhhhh..", "..rrrrrr..", "hhhhhhhhhh", ".tttttttt."]
    ),
    frog: hat(
      "Frog hood",
      -1,
      10,
      [
        "..GGGGGG..........GGGGGG..",
        ".GGwwwwGG........GGwwwwGG.",
        ".GGwiiwGG........GGwiiwGG.",
        ".GGwiiwGG........GGwiiwGG.",
        ".GGGGGGGGGGGGGGGGGGGGGGGG.",
        "GGGGGGGGGGGGGGGGGGGGGGGGGG",
        "GGGGGGGGGGGGGGGGGGGGGGGGGG",
        ...Array(9).fill("GG......................GG")
      ],
      ["GGGG..GGGG", "GWWG..GWWG", "GWiG..GiWG", "GGGGGGGGGG", "GGGGGGGGGG", "GG......GG"],
      {
        view: [1, 23, Infinity],
        back: ["..GGGGGG..........GGGGGG..", ...Array(3).fill(".GGGGGGGG........GGGGGGGG."), ".GGGGGGGGGGGGGGGGGGGGGGGG.", ...Array(11).fill("GGGGGGGGGGGGGGGGGGGGGGGGGG")]
      }
    ),
    duck: hat(
      "Rubber duck",
      6,
      1,
      [
        "...YYYY.......",
        "..YYYYYY......",
        "..YiYYYY......",
        "aaYYYYYY......",
        "aaYYYYYY....Y.",
        "...YYYYYYYYYY.",
        "..YYYYYYYYYYY.",
        "..YYYOOOYYYYY.",
        "..YYYYYYYYYY..",
        "...YYYYYYYY..."
      ],
      ["..YYY.....", ".YiYY.....", "aaYYY...Y.", "..YYYYYYY.", ".YYYOOYYY.", ".YYYYYYYY.", "..YYYYYY.."]
    ),
    beret: hat(
      "Beret",
      2,
      1,
      [
        "........RR..........",
        "....rrrrrrrrrr......",
        "..rrrrrrrrrrrrrr....",
        "rrrrrrrrrrrrrrrrrr..",
        "rrrrrrrrrrrrrrrrrrr.",
        ".rrrrrrrrrrrrrrrrrr.",
        "....RRRRRRRRRRRRR..."
      ],
      ["....RR....", "..rrrrrr..", "rrrrrrrrr.", "rrrrrrrrrr", ".rrrrrrrrr", "..RRRRRR.."]
    ),
    pumpkin: hat(
      "Pumpkin",
      3,
      1,
      [
        ".........gg.......",
        "........gg........",
        "....aaaaaaaaaa....",
        "..aaaaaaaaaaaaaa..",
        ".aaakkaaaaaakkaaa.",
        ".aakkkkaaaakkkkaa.",
        ".aaaaaaaaaaaaaaaa.",
        ".aakakkakkakkakaa.",
        "..aakkkkkkkkkkaa..",
        "...aaaaaaaaaaaa..."
      ],
      [".....gg...", "..aaaaaa..", ".akkaakka.", "aaaaaaaaaa", "aakkkkkkaa", ".aaaaaaaa."],
      { back: { k: "a" } }
    ),
    antlers: hat(
      "Reindeer antlers",
      1,
      1,
      [
        ".TT...TT......TT...TT.",
        ".TT...TT......TT...TT.",
        ".TT..TTT......TTT..TT.",
        ".TTTTTT........TTTTTT.",
        "..TTTT..........TTTT..",
        "....TT..........TT....",
        "....TTT........TTT....",
        "...rrrrrrrrrrrrrrrr..."
      ],
      ["T..T..T..T", "TT.T..T.TT", ".TTT..TTT.", "..TT..TT..", "..T....T..", ".rrrrrrrr."]
    ),
    tree: hat(
      "Christmas tree",
      6,
      1,
      [
        ".....oo.....",
        "....oooo....",
        ".....gg.....",
        "....gggg....",
        "...grrggg...",
        "...grrggg...",
        "....gggg....",
        "..gggggoog..",
        "..rrgggoogg.",
        ".grrggggggg.",
        "gggggggggggg"
      ],
      ["....oo....", "....gg....", "...grgg...", "....gg....", "..ggggog..", "...gggg...", ".grgggggg."]
    ),
    beanie: hat(
      "Beanie",
      4,
      1,
      [
        ".......ww.......",
        "......wwww......",
        "......wwww......",
        "...mmmmmmmmmm...",
        "..mmmmmmmmmmmm..",
        ".mmmmmmmmmmmmmm.",
        ".mmmmmmmmmmmmmm.",
        "gggggggggggggggg",
        "gggggggggggggggg"
      ],
      ["....ww....", "....ww....", "..mmmmmm..", ".mmmmmmmm.", ".mmmmmmmm.", ".gggggggg."]
    ),
    cap: hat(
      "Cap",
      2,
      1,
      [
        "........uu..........",
        ".....uuuuuuuu.......",
        "...uuuuuuuuuuuu.....",
        "..uuuuuuuuuWWWWu....",
        "..uuuuuuuuuWWWWu....",
        "..uuuuuuuuuuuuuu....",
        "..uuuuuurrrrrrrrrrr.",
        ".........rrrrrrrrrrr"
      ],
      ["...uuuu...", ".uuuuuu...", "uuuuuuuu..", "uuuuuuuu..", "uuuurrrrrr"],
      { back: { W: "u" } }
    ),
    flower: hat(
      "Flower",
      13,
      1,
      ["..cc.cc..", ".ccccccc.", ".ccooocc.", "..coooc..", ".ccooocc.", ".ccccccc.", "GGcc.ccGG", ".GGG.GGG."],
      ["..cc.cc..", ".ccccccc.", ".ccooocc.", "..coooc..", ".ccooocc.", ".ccccccc.", "GGcc.ccGG"]
    ),
    sprout: hat(
      "Sprout",
      6,
      1,
      [".GGG....GGG.", "GGGGG..GGGGG", ".GGGGggGGGG.", "...GGggGG...", ".....gg.....", ".....gg.....", ".....gg....."],
      [".GG....GG.", "GGGG..GGGG", ".GGGggGGG.", "....gg....", "....gg....", "....gg...."]
    ),
    bulb: hat(
      "Bright idea",
      7,
      1,
      ["...YYYY...", ".YYYYYYYY.", ".YwYYYYYY.", "YYwYYYYYYY", "YYYOYYOYYY", ".YYYOOYYY.", "..YYOOYY..", "...yyyy...", "...llll...", "...yyyy..."],
      ["..YYYY..", ".YWYYYY.", ".YWYYYY.", ".YYOOYY.", "..YYYY..", "...yy...", "...kk..."]
    ),
    mushroom: hat(
      "Mushroom",
      -2,
      1,
      [
        "........rrrrrrrrrrrr........",
        ".....rrrrrwwwwrrrrrrrrr.....",
        "...rrrrrrwwwwwwrrrrwwrrrr...",
        "..rrwwrrrwwwwwwrrrwwwwrrrr..",
        ".rrwwwwrrrwwwwrrrrwwwwrrrrr.",
        ".rrwwwwrrrrrrrrrrrrwwrrwwrr.",
        "rrrrwwrrrrrrrrrrrrrrrrrwwrrr",
        "rrrrrrrrrrrrrrrrrrrrrrrrrrrr",
        ".hhhhhhhhhhhhhhhhhhhhhhhhhh."
      ],
      ["...rrrr...", ".rrWWrrrr.", "rrrWWrrWWr", "rWWrrrrWWr", "rrrrrrrrrr", ".hhhhhhhh."]
    ),
    pirate: hat(
      "Pirate hat",
      1,
      1,
      [
        ".......kkkkkkkk.......",
        "....kkkkkkkkkkkkkk....",
        "...kkkkkwwwwwwkkkkk...",
        "..kkkkkkwkwwkwkkkkkk..",
        ".kkkkkkkwwwwwwkkkkkkk.",
        "kkkkkkkkkwwwwkkkkkkkkk",
        "kkkkkkkkkkkkkkkkkkkkkk",
        "oooooooooooooooooooooo"
      ],
      ["...kkkk...", ".kkWWWWkk.", "kkkWiiWkkk", "kkkkWWkkkk", "kkkkkkkkkk", "oooooooooo"],
      { back: { w: "k" } }
    ),
    viking: hat(
      "Viking helmet",
      -1,
      1,
      [
        "ww......................ww",
        "ww........yyooyy........ww",
        "www.....yyyyooyyyy.....www",
        "wwww...yyyyyooyyyyy...wwww",
        ".wwwwwyyyyyyooyyyyyywwwww.",
        "..wwwwyyyyyyooyyyyyywwww..",
        "......yyyyyyooyyyyyy......",
        ".....oooooooooooooooo.....",
        ".....oooooooooooooooo....."
      ],
      ["w........w", "w..yooy..w", "wwyyooyyww", ".wyyooyyw.", "..yyooyy..", ".oooooooo."]
    ),
    party: hat(
      "Party hat",
      7,
      1,
      ["....bb....", "....bb....", "....cc....", "...cccc...", "...oooo...", "..cccccc..", "..cccccc..", ".oooooooo.", ".cccccccc.", "cccccccccc"],
      ["....bb....", "....cc....", "...cccc...", "...oooo...", "..cccccc..", "..oooooo..", ".cccccccc."]
    ),
    propeller: hat(
      "Propeller cap",
      4,
      1,
      [
        "rrrrrrr..rrrrrrr",
        "rrrrrrrkkrrrrrrr",
        ".......kk.......",
        "....bbooooGG....",
        "...bbbooooGGG...",
        "..bbbbooooGGGG..",
        "..bbbbooooGGGG..",
        ".rrrrrrrrrrrrrr."
      ],
      ["rrrr..rrrr", "....kk....", "...booG...", "..bbooGG..", ".bbbooGGG.", ".rrrrrrrr."]
    ),
    headphones: hat(
      "Headphones",
      -3,
      8,
      [
        "......kkkkkkkkkkkkkkkkkk......",
        "....kkkkkkkkkkkkkkkkkkkkkk....",
        "...kkk..................kkk...",
        "..kk......................kk..",
        "..kk......................kk..",
        "..kk......................kk..",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr",
        "rrrr......................rrrr"
      ],
      ["..kkkkkk..", ".kk....kk.", ".k......k.", "rr......rr", "rr......rr", "rr......rr"],
      { view: [1, 23, Infinity] }
    ),
    halo: hat(
      "Halo",
      4,
      -2,
      ["...oooooooooo...", ".ooo........ooo.", ".ooo........ooo.", "...oooooooooo..."],
      [".oooooooo.", "oo......oo", "oo......oo", ".oooooooo."]
    ),
    bunny: hat(
      "Bunny ears",
      3,
      1,
      [
        "..www.............",
        ".wwwww............",
        ".wcccw....wwwwww..",
        ".wcccw...wwwwwwww.",
        ".wcccw...wcccwwww.",
        ".wcccw...wcccw.ww.",
        ".wcccw...wcccw....",
        ".wcccw...wcccw....",
        ".wcccw...wcccw....",
        ".wwwww...wwwww...."
      ],
      [".www..www.", ".wcw..wcw.", ".wcw..wcw.", ".wcw..wcw.", ".wcw..wcw.", ".www..www."],
      { back: { c: "w" } }
    ),
    cat: hat(
      "Cat ears",
      1,
      1,
      [
        "...k..............k...",
        "..kkk............kkk..",
        "..kck............kck..",
        ".kkckk..........kkckk.",
        ".kccck..........kccck.",
        "kkccckk........kkccckk",
        "kkkkkkkkkkkkkkkkkkkkkk"
      ],
      [".k......k.", "kkk....kkk", "kck....kck", "kck....kck", "kkkkkkkkkk"],
      { back: { c: "k" } }
    ),
    egg: hat(
      "Fried egg",
      1,
      3,
      [
        ".......oooooo.........",
        "......oowooooo........",
        "....wwoooooooowww.....",
        "..wwwwwwwwwwwwwwwwww..",
        "wwwwwwwwwwwwwwwwwwwwww",
        ".wwwwwwwwwwwwwwwwwwww.",
        ".www..wwww.....www....",
        ".......ww............."
      ],
      ["....oo....", "...oooo...", ".wwoooowww", "wwwwwwwwww", ".wwwwwwww.", "..ww..ww.."],
      { view: [0, 24, Infinity, 3] }
    ),
    books: hat(
      "Stack of books",
      3,
      1,
      [
        "....rrrrrrrrrrrr..",
        "....rwwwwwwwwwww..",
        "....rrrrrrrrrrrr..",
        ".uuuuuuuuuuuuuu...",
        ".wwwwwwwwwwwwwu...",
        ".uuuuuuuuuuuuuu...",
        "gggggggggggggggggg",
        "gwwwwwwwwwwwwwwwww",
        "gggggggggggggggggg"
      ],
      ["..rrrrrrr.", "..rwwwwww.", ".uuuuuuuu.", ".wwwwwwwu.", "gggggggggg", "gwwwwwwwww", "gggggggggg"]
    ),
    cone: hat(
      "Traffic cone",
      4,
      1,
      [
        ".......aa.......",
        "......aaaa......",
        "......aaaa......",
        "......wwww......",
        ".....wwwwww.....",
        ".....aaaaaa.....",
        "....aaaaaaaa....",
        "....wwwwwwww....",
        "...aaaaaaaaaa...",
        "..aaaaaaaaaaaa..",
        "AAAAAAAAAAAAAAAA"
      ],
      ["....aa....", "....ww....", "...wwww...", "...aaaa...", "..wwwwww..", "..aaaaaa..", ".AAAAAAAA."]
    ),
    umbrella: hat(
      "Umbrella hat",
      -2,
      1,
      [
        "..........rwwrrwwr..........",
        ".......rrrwwwrrwwwrrr.......",
        ".....rrrrwwwwrrwwwwrrrr.....",
        "...rrrrrwwwwrrrrwwwwrrrrr...",
        "..rrrrrrwwwwrrrrwwwwrrrrrr..",
        "..rr..rr.ww.rrrr.ww.rr..rr..",
        ".............KK.............",
        ".............KK.............",
        "..........KKKKKKKK.........."
      ],
      ["...rwwr...", ".rrwwwwrr.", "rrwwrrwwrr", "rrwwrrwwrr", "....KK....", "....KK...."]
    ),
    sailor: hat(
      "Sailor\u2019s cap",
      4,
      1,
      [
        ".......rr.......",
        "......rrrr......",
        ".wwwwwwwwwwwwww.",
        "wwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwww",
        ".nnnnnnnnnnnnnn.",
        ".nnnnnnnnnnnnnn."
      ],
      ["....rr....", "....rr....", ".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", ".nnnnnnnn."]
    ),
    headscarf: hat(
      "Headscarf",
      0,
      2,
      [
        "....rrrrrrrrrrrrrrrr.........",
        "..rrrrrrrrrrrrrrrrrrrr.......",
        ".rrrwwrrrrwwrrrrwwrrrrr..RRR.",
        ".rrrwwrrrrwwrrrrwwrrrrr.RRRR.",
        "rrrrrrrrrrrrrrrrrrrrrrrrRR...",
        "rrrrrrrrrrrrrrrrrrrrrrrrRRRR.",
        ".........................RRRR"
      ],
      ["..rrrrr...", ".rrrrrrr..", "rrWrrWrrRR", "rrrrrrrrR.", "rrrrrrrrRR"]
    ),
    nurse: hat(
      "Nurse\u2019s cap",
      4,
      1,
      [
        "..wwwwwwwwwwww..",
        ".wwwwwwwwwwwwww.",
        ".wwwwrrwwrrwwww.",
        ".wwwwrrrrrrwwww.",
        ".wwwwwrrrrwwwww.",
        ".wwwwwwrrwwwwww.",
        "..wwwwwwwwwwww.."
      ],
      [".wwwwwwww.", "wwwrwwrwww", "wwwrrrrwww", "wwwwrrwwww", ".wwwwwwww."],
      { back: { r: "w" } }
    ),
    mirror: hat(
      "Doctor\u2019s mirror",
      0,
      4,
      [
        "........pppppppp........",
        ".......pppppppppp.......",
        ".......pppyyyyppp.......",
        ".......pppyWWyppp.......",
        "kkkkkkkpppyWWypppkkkkkkk",
        "kkkkkkkpppyyyypppkkkkkkk",
        ".......pppppppppp......."
      ],
      ["...wwww...", "..wwwwww..", "..wwyyww..", "kkwwyywwkk", "..wwwwww..", "...wwww..."],
      { view: [0, 24, Infinity, 4], back: [...Array(4).fill(".".repeat(24)), ...Array(2).fill("k".repeat(24)), ".".repeat(24)] }
    ),
    jester: hat(
      "Jester\u2019s hat",
      -3,
      3,
      [
        "......vvvvvv....LLLLLL......",
        "....vvvvvvvvv..LLLLLLLLL....",
        "..vvvvvvvvvvv..LLLLLLLLLLL..",
        ".vvvv..vvvvvvvLLLLLLL..LLLL.",
        ".vvv...vvvvvvvLLLLLLL...LLL.",
        ".vvv...oooooooooooooo...LLL.",
        "oooo....................oooo",
        "oooo....................oooo"
      ].map((row2) => `.${row2}.`),
      ["..vvvLLL..", ".vvvvLLLL.", "vv.vvLL.LL", "v..vvLL..L", "o..oooo..o"],
      { view: [2, 22, Infinity] }
    ),
    elf: hat(
      "Elf\u2019s hat",
      4,
      1,
      [
        "...........oo...",
        "........GG.oo...",
        "......GGGGGG....",
        ".....GGGGGGG....",
        "....GGGGGGGG....",
        "...GGGGGGGGGG...",
        "..GGGGGGGGGGGG..",
        ".rrrrrrrrrrrrrr.",
        ".rrrrrrrrrrrrrr."
      ],
      ["......oo", "...GG.oo", "..GGGG..", "..GGGGG.", ".GGGGGG.", "rrrrrrrr"]
    ),
    sheep: hat(
      "Sheep\u2019s wool",
      -3,
      4,
      [
        ".......wwwwww....wwwwww.......",
        ".....wwwwwwwwwwwwwwwwwwww.....",
        "....wwwwwwwwwwwwwwwwwwwwww....",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "...wwwwwwwwwwwwwwwwwwwwwwww...",
        "kkkkwwwwwwwwwwwwwwwwwwwwwwkkkk",
        "kkkk.wwww..wwwwwwww..wwww.kkkk",
        ".kk........................kk."
      ],
      ["..ww..ww..", ".wwwwwwww.", ".wwwwwwww.", "kwwwwwwwwk", "k.xixxix.k", "..xixxix.."],
      { view: [0, 24, Infinity, 4] }
    ),
    cow: hat(
      "Cow\u2019s horns",
      -3,
      5,
      [
        "....hh..................hh....",
        "....hhh................hhh....",
        ".....hhh..............hhh.....",
        "......hhhhkkkkkkkkkkhhhh......",
        ".......kkkkkkkkkkkkkkkk.......",
        "kkkk....kkkkkkkkkkkkkk....kkkk",
        "kkkkk....................kkkkk",
        ".kkk......................kkk."
      ],
      ["h........h", "hh......hh", ".hhkkkkhh.", "k..kkkk..k", "kk.xxxx.kk"],
      { view: [2, 22, Infinity, 3] }
    ),
    pig: hat(
      "Pig\u2019s ears",
      0,
      2,
      [
        ".cccc..............cccc.",
        "cccccc............cccccc",
        "cCCCccc..........cccCCCc",
        "ccCCcccc........ccccCCcc",
        ".cCCccccccccccccccccCCc.",
        ".ccccc............ccccc."
      ],
      ["cc......cc", "ccc....ccc", "cCcccccCcc", ".cxxxxxxc."],
      { back: { C: "c" } }
    ),
    hen: hat(
      "Hen\u2019s comb",
      6,
      1,
      [
        ".....rr.....",
        ".rr.rrrr.rr.",
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
        "rrrrrrrrrrrr",
        ".rrrrrrrrrr."
      ],
      ["...rr...", "r.rrrr.r", "rrrrrrrr", "rrrrrrrr", ".rrrrrr."]
    ),
    shell: hat(
      "Eggshell",
      2,
      3,
      [
        "......wwwwwwww......",
        "....wwwwwwwwwwww....",
        "..wwwwwwwwwwwwwwww..",
        ".wwwwwwwwwwwwwwwwww.",
        "wwwwwwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwwwwwww",
        "wwwwwwwwwwwwwwwwwwww",
        "www..wwww..wwww..www",
        ".w....ww....ww....w."
      ],
      ["...wwww...", ".wwwwwwww.", "wwwwwwwwww", "wwwwwwwwww", "w.ww..ww.w"],
      { view: [0, 24, Infinity, 4] }
    ),
    ball: hat(
      "Football",
      6,
      1,
      [
        "...wwwwww...",
        "..wwwkkwww..",
        ".wwwkkkkwww.",
        "wwwwkkkkwwww",
        "wkwwwkkwwwkw",
        "wkkwwwwwwkkw",
        "wkkwwwwwwkkw",
        ".wwwwkkwwww.",
        "..wwkkkkww..",
        "...wkkkkw..."
      ],
      ["..wwww..", ".wwkkww.", "wwwkkwww", "kwwwwwwk", ".wwkkww.", "..wkkw.."]
    ),
    clapper: hat(
      "Clapperboard",
      3,
      1,
      [
        "............WWkkWW",
        ".......kkWWkkWWk..",
        "..kWWkkWWkkWWk....",
        ".kkWWkkWWk........",
        ".WWkkWWkkWWkkWWkk.",
        ".kkkkkkkkkkkkkkkk.",
        ".kkWWWWWWkkWWWWkk.",
        ".kkkkkkkkkkkkkkkk.",
        ".kkWWWWkkkkWWWWkk.",
        ".kkkkkkkkkkkkkkkk."
      ],
      ["......kWWk", "..kWWkkWW.", "kWWkkW....", "kkWWkkWWkk", "kkkkkkkkkk", "kWWWWkWWWk", "kkkkkkkkkk"]
    ),
    year: withCoarse(hat("New Year headband", 0, 1, yearBand(YEAR), smallYearBand(YEAR).map((row2) => row2.slice(2, 11)), { back: yearBand(YEAR).map((row2) => [...row2].reverse().join("")) }), coarseYear),
    clock: hat(
      "Alarm clock",
      6,
      1,
      [
        ".rr......rr.",
        "rr.oooooo.rr",
        "..oWWWkWWo..",
        ".oWWkWkWWWo.",
        ".oWWWkkWWWo.",
        ".oWWWWkWWWo.",
        ".oWWWWWWWWo.",
        "..oWWWWWWo..",
        "...oooooo...",
        "..o......o.."
      ],
      ["rr......rr", "r.oooooo.r", ".oWkWkWWo.", ".oWWkkWWo.", ".oWWWWWWo.", "..oooooo..", ".o......o."],
      { back: { W: "o", k: "o" } }
    ),
    nightcap: { name: "Nightcap", icon: small(["..bbbbb...", ".bbbbbbbb.", "bbbbbbbbb.", "bWWWWWWWWW", "WW........", "WW........"]), draw: nightcapOn },
    curlers: hat(
      "Hair curlers",
      1,
      1,
      [
        ".......cccccccc.......",
        ".......CcCcCcCc.......",
        ".......cccccccc.......",
        ".cccccc.cccccc.cccccc.",
        "cCcCcCc.CcCcCc.CcCcCcc",
        "cCcCcCc.CcCcCc.CcCcCcc",
        ".cccccc.cccccc.cccccc."
      ],
      ["..cccccc..", "..CcCcCc..", "..cccccc..", "cccc..cccc", "CcCc..CcCc", "cccc..cccc"]
    ),
    sleepMask: hat(
      "Sleep mask",
      0,
      3,
      [
        "...vvvvvvv....vvvvvvv...",
        "..vvvvvvvvvvvvvvvvvvvv..",
        "VVvvWvvvWvvvvvvWvvvWvvVV",
        "VVvvvWWWvvvvvvvvWWWvvvVV",
        "..vvvvvvvvvvvvvvvvvvvv..",
        "...vvvvvvv....vvvvvvv..."
      ],
      [".vvv..vvv.", "vvvvvvvvvv", "vWvWvvWvWv", "vvWvvvvWvv", ".vvv..vvv."],
      { view: [0, 24, Infinity, 4] }
    )
  };
  var COLLAR = 10;
  var clothes = (name, icon, letter2, front, arm) => ({
    name,
    icon: small(icon),
    ...arm && { arm },
    body: (x, y, h) => within(x, y + COLLAR, x + 24, y + h, () => {
      if (letter2 === "w") r(x, y + COLLAR, 24, 20, LINE);
      if (letter2 === "w") put(x + thin(), y + COLLAR, 24 - 2 * thin(), h - COLLAR - thin(), PAPER);
      else if (letter2 !== "") r(x, y + COLLAR, 24, 20, ink(letter2));
      front(x + paint.turned, y + COLLAR, y + h);
    })
  });
  var allRound = (at2, spots, draw2) => [-24, 0, 24].forEach((by) => spots.forEach(([x, down], i) => draw2(at2 + by + x, down, i)));
  var sleeve = (letter2, cuff = letter2) => (x, y, isRight) => {
    const from = isRight ? x : x + 2;
    if (letter2 === "w") r(from, y, 3, 4, LINE);
    put(from, letter2 === "w" ? y + thin() : y, 3, letter2 === "w" ? 4 - 2 * thin() : 4, ink(letter2));
    if (cuff !== letter2) r(x + 2, y, 1, 4, ink(cuff));
  };
  var vee = (at2, top, wide, rows, letter2, lapel = "") => times(rows, (i) => {
    const [x, w] = [at2 + 12 - wide / 2 + i, wide - i * 2];
    if (lapel !== "") r(x - 2, top + i, w + 4, 1, ink(lapel));
    if (w > 0) r(x, top + i, w, 1, ink(letter2));
  });
  var flare = (x, y, h, color, trim = color) => within(
    x - 3,
    y + COLLAR + 2,
    x + 27,
    y + h + 2,
    () => times(3, (i) => {
      ;
      [x - 1 - i, x + 22 + i].forEach((left) => {
        r(left, y + 12 + i * 2, 3, 20, color);
        r(left, y + h + 1, 3, 1, trim);
      });
    })
  );
  var BOW = picture("rrr..rrr", "rrrRRrrr", "rrr..rrr");
  var STRINGS = picture("WW.WW", ".WWW.", "WW.WW");
  var TEN = picture("W.WWW", "W.W.W", "W.W.W", "W.WWW");
  var STAR = picture("..o..", "ooooo", ".ooo.", ".o.o.");
  var MOON = picture(".YY", "YY.", "YY.", ".YY");
  var EARS = picture(".TTTT..............TTTT.", "TThhTT............TThhTT", "TThhTT............TThhTT", "TTTTTT............TTTTTT");
  var SPIKES = picture("..o......oo......o..", ".ooo....oooo....ooo.", "ooooo..oooooo..ooooo");
  var around = (x, y, h, out, draw2) => within(x - out, y + COLLAR, x + 24 + out, y + h + 1, () => draw2(y + h));
  var GHOST = picture(".......wwwwwwwwwwwwww.......", "....wwwwwwwwwwwwwwwwwwww....", "..wwwwwwwwwwwwwwwwwwwwwwww..", ".wwwwwwwwwwwwwwwwwwwwwwwwww.", ...Array(6).fill(".wwwwwwwwwwwwwwwwwwwwwwwwww."));
  var HOOD = [3, 21, 9, 3];
  var hooded = (x, y, h, letter2, belly) => {
    r(x + 3, y - 1, 18, 1, ink(letter2));
    r(x, y, 24, isBack() ? h : 3, ink(letter2));
    const aside = paint.fit === void 0 ? 0 : 1;
    r(x, y + 3, 3 + aside, h - 3, ink(letter2));
    r(x + 21 + aside, y + 3, 3 - aside, h - 3, ink(letter2));
    r(x, y + COLLAR - 1, 24, h - COLLAR + 1, ink(letter2));
    within(x, y, x + 24, y + h, () => {
      r(x + 6 + paint.turned, y + COLLAR + 1, 12, 20, ink(belly));
      r(x + 4 + paint.turned, y + COLLAR + 2, 16, 20, ink(belly));
    });
  };
  var CLOTHES = {
    chef: clothes(
      "Chef\u2019s jacket",
      ["wwwppppwww", "wwwwwwwwww", "wwwkwwkwww", "wwwwwwwwww", "wwwkwwkwww", "wwwwwwwwww"],
      "w",
      (at2, top) => {
        r(at2 + 6, top, 12, 1, PALE);
        times(4, (i) => {
          r(at2 + 8, top + 2 + i * 2, 1, 1, ink("k"));
          r(at2 + 15, top + 2 + i * 2, 1, 1, ink("k"));
        });
        put(at2 + 17.5, top + 1, 0.5, 16, LINE);
      },
      sleeve("w")
    ),
    hivis: clothes("Hi-vis vest", ["LyLxxxxLyL", "LyLLkkLLyL", "yyyyyyyyyy", "yyyyyyyyyy", "LyLLkkLLyL", "LyLLkkLLyL"], "", (at2, top) => {
      r(at2 - 24, top, 72, 20, ink("L"));
      [4, 18].forEach((x) => r(at2 + x, top, 2, 20, GRAY));
      r(at2 - 24, top + 3, 72, 2, GRAY);
      r(at2 + 8, top, 8, 1, CLAY);
      r(at2 + 11.5, top + 1, 1, 20, ink("k"));
    }),
    sheriff: clothes(
      "Sheriff",
      ["TTTxxxxTTT", "TTThhhhToT", "TTThhhhooo", "TTThhhhToT", "TTThhhhTTT", "TTThhhhTTT"],
      "T",
      (at2, top) => {
        r(at2 + 8, top, 8, 20, ink("h"));
        r(at2 + 10, top, 4, 1, CLAY);
        r(at2 + 7, top, 1, 20, ink("d"));
        r(at2 + 16, top, 1, 20, ink("d"));
        STAR(at2 + 18, top + 1);
      },
      sleeve("h")
    ),
    wizard: clothes(
      "Wizard\u2019s robe",
      ["vvoxxxxovv", "vvvoxxovvv", "vYvvoovvvv", "vvvvoovvYv", "vvYvoovvvv", "vvvvoovvvv"],
      "v",
      (at2, top) => {
        vee(at2, top, 8, 3, "x", "o");
        r(at2 + 11, top + 4, 2, 14, GOLD);
        allRound(at2, [[3, 2], [19, 3], [6, 5]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
      },
      sleeve("v", "o")
    ),
    space: clothes(
      "Space suit",
      ["yyyyyyyyyy", "wwwwwwwwww", "wyyyyyyyyw", "wyryoybbyw", "wyyyyyyyyw", "wwwwwwwwww"],
      "w",
      (at2, top) => {
        r(at2 - 24, top, 72, 1, GRAY);
        r(at2 + 6, top + 2, 12, 4, GRAY);
        r(at2 + 7, top + 3, 2, 2, RED);
        r(at2 + 10, top + 3, 2, 2, GOLD);
        r(at2 + 13, top + 3, 4, 2, BLUE);
      },
      sleeve("w", "b")
    ),
    robe: {
      name: "Royal robe",
      icon: small([".wkwwwwkw.", ".wwkwwkww.", ".rrroorrr.", "rrrroorrrr", "rrrroorrrr", "wwwwwwwwww"]),
      arm: sleeve("r", "w"),
      body: (x, y, h) => {
        const at2 = x + paint.turned;
        flare(x, y, h, RED, PAPER);
        within(x, y + COLLAR, x + 24, y + h, () => {
          r(x, y + 10, 24, 20, RED);
          r(at2 + 11, y + 12, 2, 20, GOLD);
        });
        r(x, y + 10, 24, 2, PAPER);
        [2, 7, 16, 21].forEach((spot, i) => within(x, y, x + 24, y + 30, () => r(at2 + spot, y + 10 + i % 2, 1, 1, ink("k"))));
      }
    },
    gown: clothes(
      "Graduation gown",
      ["kkokxxkokk", "kkookkookk", "kkookkookk", "kkookkookk", "kkookkookk", "kkkkkkkkkk"],
      "k",
      (at2, top) => {
        vee(at2, top, 6, 3, "x");
        times(6, (i) => {
          r(at2 + 5 + Math.min(i, 3), top + i, 3, 1, GOLD);
          r(at2 + 16 - Math.min(i, 3), top + i, 3, 1, GOLD);
        });
        r(at2 + 8, top + 6, 3, 10, GOLD);
        r(at2 + 13, top + 6, 3, 10, GOLD);
      },
      sleeve("k")
    ),
    karate: clothes(
      "Karate suit",
      ["wwlxxxxlww", "wwwlxxlwww", "wwwwllwwww", "kkkkkkkkkk", "wwwkwwkwww", "wwwkwwkwww"],
      "w",
      (at2, top) => {
        vee(at2, top, 6, 3, "x", "l");
        r(at2 - 24, top + 3, 72, 2, ink("k"));
        r(at2 + 9, top + 5, 2, 3, ink("k"));
        r(at2 + 13, top + 5, 2, 3, ink("k"));
      },
      sleeve("w")
    ),
    bee: clothes(
      "Bee",
      ["oooooooooo", "oooooooooo", "dddddddddd", "dddddddddd", "oooooooooo", "oooooooooo", "dddddddddd"],
      "o",
      (at2, top) => times(4, (i) => r(at2 - 24, top + 1 + i * 4, 72, 2, ink("d")))
    ),
    gift: {
      name: "Present",
      icon: small(["mmmmrrmmmm", "mmmmrrmmmm", "rrrrrrrrrr", "rrrrrrrrrr", "mmmmrrmmmm", "mmmmrrmmmm"]),
      body: (x, y, h) => around(x, y, h, 1, (hem) => {
        r(x - 1, y + 10, 26, hem - y - 9, MINT);
        r(x + 10, y + 10, 4, 20, RED);
        r(x - 1, y + 13, 26, 2, RED);
      })
    },
    tuxedo: clothes(
      "Tuxedo",
      ["kkrrWWrrkk", "kkrrRRrrkk", "kkrrWWrrkk", "kkKWWWWKkk", "kkKWiiWKkk", "kkKWWWWKkk"],
      "k",
      (at2, top) => {
        r(at2 + 7, top, 10, 20, ink("K"));
        r(at2 + 8, top, 8, 20, PAPER);
        if (dressed.isTied !== true) BOW(at2 + 8, top);
        [4, 6, 8].forEach((down) => r(at2 + 11.5, top + down, 1, 1, INK));
      },
      sleeve("k", "w")
    ),
    waistcoat: clothes(
      "Waistcoat and tie",
      ["TdWWggWWdT", "TTdWggWdTT", "TTTdggdTTT", "TTTTggTTTT", "TTTTooTTTT", "TTTTTTTTTT"],
      "T",
      (at2, top) => {
        vee(at2, top, 8, 4, "W", "d");
        if (dressed.isTied !== true) {
          r(at2 + 11, top, 2, 5, GREEN);
          r(at2 + 10, top + 5, 4, 1, GREEN);
        }
        ;
        [7, 9].forEach((down) => r(at2 + 11, top + down, 2, 1, GOLD));
        [3, 17].forEach((x) => r(at2 + x, top + 4, 4, 1, ink("d")));
      },
      sleeve("w")
    ),
    hawaii: clothes(
      "Holiday shirt",
      ["qWqxxxxqqq", "WWWqxxqqoq", "qWqqqqqooo", "qqqoqqqqoq", "qqoooqqWqq", "qqqoqqWWWq", "qqqqqqqWqq"],
      "q",
      (at2, top) => {
        vee(at2, top, 8, 3, "x");
        allRound(at2, [[2, 1], [19, 0], [15, 3], [6, 4], [21, 5], [12, 7]], (x, down, i) => {
          const color = i % 2 === 0 ? PAPER : GOLD;
          r(x, top + down, 3, 1, color);
          r(x + 1, top + down - 1, 1, 3, color);
        });
      },
      sleeve("q")
    ),
    raincoat: clothes(
      "Raincoat",
      ["YOOxxxxOOY", "YYOOOOOOYY", "YYYYOOYYYY", "YYYYOOYYYY", "YOOYOOYOOY", "YYYYOOYYYY"],
      "Y",
      (at2, top) => {
        r(at2 + 4, top, 16, 2, ink("O"));
        r(at2 + 9, top, 6, 1, CLAY);
        r(at2 + 11, top + 2, 2, 14, ink("O"));
        r(at2 + 2, top + 5, 6, 1, ink("O"));
        r(at2 + 16, top + 5, 6, 1, ink("O"));
      },
      sleeve("Y", "O")
    ),
    bathrobe: clothes(
      "Bathrobe",
      ["bbWxxxxWbb", "bbbWxxWbbb", "bbbbWWbbbb", "WWWWWWWWWW", "bbbbWWbbbb", "bbbbbWbbbb"],
      "b",
      (at2, top) => {
        vee(at2, top, 6, 4, "x", "w");
        r(at2 - 24, top + 4, 72, 1, PAPER);
        r(at2 + 10, top + 4, 4, 2, PAPER);
        r(at2 + 13, top + 5, 1, 3, PAPER);
      },
      sleeve("b", "w")
    ),
    breton: clothes(
      "Striped jumper",
      ["wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww", "nnnnnnnnnn", "wwwwwwwwww"],
      "w",
      (at2, top) => times(5, (i) => r(at2 - 24, top + 1 + i * 2, 72, 1, ink("n"))),
      (x, y, isRight) => {
        sleeve("w")?.(x, y, isRight);
        r(isRight ? x : x + 2, y + 1, 3, 1, ink("n"));
        r(isRight ? x : x + 2, y + 3, 3, 1, ink("n"));
      }
    ),
    skeleton: clothes(
      "Skeleton",
      ["kkkkWWkkkk", "kWWWWWWWWk", "kkkkWWkkkk", "kWWWWWWWWk", "kkkkWWkkkk", "kkWWWWWWkk"],
      "k",
      (at2, top) => {
        r(at2 + 11, top, 2, 20, PAPER);
        [16, 14, 10].forEach((w, i) => r(at2 + 12 - w / 2, top + 1 + i * 2, w, 1, PAPER));
        r(at2 + 7, top + 8, 10, 2, PAPER);
      },
      (x, y, isRight) => {
        sleeve("k")?.(x, y, isRight);
        r(isRight ? x : x + 2, y + 1.5, 3, 1, PAPER);
      }
    ),
    christmas: clothes(
      "Christmas jumper",
      ["rrrrrrrrrr", "WWrrrWWrrr", "rrWWWrrWWW", "rrrrrrrrrr", "gggggggggg", "rWWrrrWWrr"],
      "r",
      (at2, top) => {
        times(12, (i) => r(at2 - 24 + i * 6, top + 2, 3, 1, PAPER));
        times(12, (i) => r(at2 - 21 + i * 6, top + 3, 3, 1, PAPER));
        r(at2 - 24, top + 5, 72, 2, GREEN);
        times(12, (i) => r(at2 - 23 + i * 6, top + 8, 2, 1, PAPER));
      },
      sleeve("r", "g")
    ),
    santa: clothes(
      "Santa suit",
      ["rrWWWWWWrr", "rrrrWWrrrr", "kkkooookkk", "kkkooookkk", "rrrrWWrrrr", "rrrrWWrrrr"],
      "r",
      (at2, top) => {
        r(at2 + 10, top, 4, 20, PAPER);
        r(at2 + 6, top, 12, 1, PAPER);
        r(at2 - 24, top + 3, 72, 2, ink("k"));
        r(at2 + 9, top + 3, 6, 2, GOLD);
      },
      sleeve("r", "w")
    ),
    glitter: clothes(
      "Glitter jacket",
      ["OYkWWWWkOO", "OOkrRRrkYO", "OOkWWWWkOO", "YOkWkkWkOY", "OOkWWWWkOO", "OYkWkkWkYO"],
      "O",
      (at2, top) => {
        allRound(at2, [[2, 1], [5, 3], [1, 5], [4, 7], [19, 0], [22, 2], [18, 4], [21, 6]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
        r(at2 + 7, top, 10, 20, ink("k"));
        r(at2 + 8, top, 8, 20, PAPER);
        if (dressed.isTied !== true) BOW(at2 + 8, top);
        [4, 6, 8].forEach((down) => r(at2 + 11.5, top + down, 1, 1, INK));
      },
      sleeve("O", "k")
    ),
    hoodie: clothes(
      "Hoodie",
      ["vVVxxxxVVv", "vvVWVVWVvv", "vvvWvvWvvv", "vvvvvvvvvv", "vvVVVVVVvv", "vVVVVVVVVv"],
      "v",
      (at2, top) => {
        r(at2 + 4, top, 16, 2, ink("V"));
        r(at2 + 8, top, 8, 1, CLAY);
        r(at2 + 9, top + 1, 1, 3, PAPER);
        r(at2 + 14, top + 1, 1, 3, PAPER);
        r(at2 + 6, top + 5, 12, 9, ink("V"));
      },
      sleeve("v")
    ),
    varsity: clothes(
      "Varsity jacket",
      ["rrrWWWWrrr", "rrrrWWrooo", "rrrrWWrorr", "rrrrWWrorr", "rrrrWWrooo", "rrrrWWrrrr"],
      "r",
      (at2, top) => {
        r(at2 + 6, top, 12, 1, PAPER);
        r(at2 + 11, top + 1, 2, 20, PAPER);
        picture("oooo", "oo..", "oo..", "oooo")(at2 + 16, top + 2);
      },
      sleeve("w", "r")
    ),
    heart: clothes(
      "Heart T-shirt",
      ["wwwxxxxwww", "wwrrwwrrww", "wwrrrrrrww", "wwrrrrrrww", "wwwrrrrwww", "wwwwrrwwww", "wwwwwwwwww"],
      "w",
      (at2, top) => {
        r(at2 + 8, top, 8, 1, CLAY);
        picture(".rr.rr.", "rrrrrrr", ".rrrrr.", "..rrr..", "...r...")(at2 + 8.5, top + 1);
      },
      sleeve("w")
    ),
    strawberry: clothes("Strawberry", ["GGGGGGGGGG", "rGGrGGrGGr", "rrrrrrrrrr", "rYrrrYrrYr", "rrrYrrrYrr", "rrrrrrrrrr", "rrYrrrYrrr"], "r", (at2, top) => {
      r(at2 - 24, top, 72, 1, ink("G"));
      times(12, (i) => r(at2 - 24 + i * 6, top + 1, 4, 1, ink("G")));
      times(12, (i) => r(at2 - 23 + i * 6, top + 2, 2, 1, ink("G")));
      allRound(at2, [[4, 4], [10, 3], [16, 4], [21, 3], [7, 6], [13, 6], [19, 6]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
    }),
    lab: clothes(
      "Lab coat",
      ["wwqqqqqqww", "wwwqqqqwww", "wwwwqqwwww", "wwwwlwwrww", "wwwwlwpppw", "wwwwlwwwww"],
      "w",
      (at2, top, hem) => {
        vee(at2, top, 8, 4, "q", "l");
        vee(at2, top, 8, 4, "q");
        times(4, (i) => r(at2 + 6 + i, top + i, 1, 1, PALE));
        put(at2 + 11.5, top + 4, 1, hem - top - 4, LINE);
        r(at2 + 17, top + 3, 4, 2, PALE);
        r(at2 + 18, top + 2, 1, 2, RED);
      },
      sleeve("w")
    ),
    scrubs: clothes(
      "Scrubs",
      ["mmgxxxxgmm", "mmmgxxgmmm", "mmmmggmmmm", "mmmmmmmmmm", "mmmmmmgggm", "mmmmmmmmmm"],
      "m",
      (at2, top) => {
        vee(at2, top, 8, 4, "x", "g");
        r(at2 + 17, top + 3, 4, 4, GREEN);
        r(at2 + 17, top + 4, 4, 3, MINT);
      },
      sleeve("m")
    ),
    dungarees: clothes("Dungarees", [".uu....uu.", ".uo....ou.", ".uuuuuuuu.", ".uubbbbuu.", "uuubbbbuuu", "uuuuuuuuuu", "uuuuuuuuuu"], "", (at2, top, hem) => {
      const x = at2 - paint.turned;
      r(x + 4, top, 3, 4, ink("u"));
      r(x + 17, top, 3, 4, ink("u"));
      r(at2 + 4, top + 2, 16, 14, ink("u"));
      r(x, Math.min(top + 4, hem - 1), 24, 14, ink("u"));
      r(at2 + 5, top + 2, 1, 1, GOLD);
      r(at2 + 18, top + 2, 1, 1, GOLD);
      r(at2 + 9, top + 3, 6, 3, ink("b"));
    }),
    apron: clothes("Striped apron", [".u......u.", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu", "uuwwuuwwuu"], "", (at2, top, hem) => {
      r(at2 + 6, top, 1, 3, PAPER);
      r(at2 + 17, top, 1, 3, PAPER);
      const x = at2 - paint.turned;
      r(x, Math.min(top + 4, hem - 1), 24, 1, PAPER);
      if (isBack()) STRINGS(x + 9.5, top + 3);
      times(7, (i) => r(at2 + 5 + i * 2, top + 1, 2, 20, i % 2 === 0 ? ink("u") : PAPER));
    }),
    football: clothes(
      "Football shirt",
      ["uuWxxxxWuu", "uuuuuuuuuu", "uuWuWWWuuu", "uuWuWuWuuu", "uuWuWuWuuu", "uuWuWWWuuu", "uuuuuuuuuu"],
      "u",
      (at2, top) => {
        r(at2 + 7, top, 10, 1, PAPER);
        r(at2 + 9, top, 6, 1, CLAY);
        TEN(at2 + 9, top + 2);
      },
      sleeve("u", "w")
    ),
    hero: {
      name: "Superhero",
      icon: small([".rrrrrrrr.", "rrbbbbbbrr", "rrbboobbrr", "rrboooobrr", "rrboooobrr", "rrbobbobrr", "rrbbbbbbrr"]),
      arm: sleeve("b"),
      body: (x, y, h) => {
        flare(x, y, h, RED);
        within(x, y + COLLAR, x + 24, y + h, () => {
          r(x, y + 10, 24, 20, RED);
          if (isBack()) return;
          r(x + 2, y + 11, 20, 20, BLUE);
          STAR(x + paint.turned + 9.5, y + 12);
        });
      }
    },
    pyjamas: clothes(
      "Pyjamas",
      ["bWbWxxWbWb", "bWbbuubbWb", "bWbbbbbbWb", "bWbbuubbWb", "bWbbbbbbWb", "bWbbuubbWb"],
      "b",
      (at2, top) => {
        times(24, (i) => put(at2 - 24 + i * 3, top, 1, 20, ink("p")));
        vee(at2, top, 6, 2, "x", "w");
        r(at2 + 11, top + 3, 2, 1, PAPER);
        r(at2 + 11, top + 5, 2, 1, PAPER);
      },
      sleeve("b", "w")
    ),
    night: clothes(
      "Moon and stars pyjamas",
      ["nnxxxxxxnn", "nYYnnnnnYn", "nYnnwwnnnn", "nYYnnnnYYn", "nnnnwwnnYn", "nYnnnnnYYn"],
      "n",
      (at2, top) => {
        vee(at2, top, 8, 2, "x", "N");
        [3, 5].forEach((down) => r(at2 + 11, top + down, 2, 1, PAPER));
        MOON(at2 + 4, top + 2);
        allRound(at2, [[1, 0], [2, 7], [16, 1], [21, 2], [17, 5], [20, 7], [9, 6]], (x, down) => r(x, top + down, 1, 1, ink("Y")));
      },
      sleeve("n", "N")
    ),
    bear: {
      name: "Bear onesie",
      icon: small(["TT......TT", "TTTTTTTTTT", "TTxxxxxxTT", "TTxixxixTT", "TTxxxxxxTT", "TTThhhhTTT", "TThhhhhhTT"]),
      arm: sleeve("T"),
      view: HOOD,
      body: (x, y, h) => {
        EARS(x, y - 4);
        hooded(x, y, h, "T", "h");
      }
    },
    dino: {
      name: "Dinosaur onesie",
      icon: small(["..o.oo.o..", "GGGGGGGGGG", "GGxxxxxxGG", "GGxixxixGG", "GGxxxxxxGG", "GGGLLLLGGG", "GGLLLLLLGG"]),
      arm: sleeve("G"),
      view: HOOD,
      body: (x, y, h) => {
        SPIKES(x + 2, y - 4);
        hooded(x, y, h, "G", "L");
      }
    },
    melon: clothes("Watermelon", ["rrrrrrrrrr", "rirrrirrir", "rrrrrrrrrr", "rrrirrrirr", "rrrrrrrrrr", "WWWWWWWWWW", "gggggggggg"], "r", (at2, top, hem) => {
      allRound(at2, [[3, 1], [9, 2], [15, 1], [20, 2], [6, 4], [12, 5], [18, 4]], (x, down) => r(x, top + down, 1, 1, INK));
      r(at2 - 24, hem - 2, 72, 1, PAPER);
      r(at2 - 24, hem - 1, 72, 1, GREEN);
    }),
    box: {
      name: "Cardboard box",
      icon: small(["hhhhhhhhhh", "tttthhtttt", "tttthhtttt", "tttthhtttt", "tttthhtttt", "tttthhtttt"]),
      body: (x, y, h) => around(x, y, h, 2, (hem) => {
        r(x - 2, y + 10, 28, hem - y - 9, ink("t"));
        r(x - 2, y + 10, 28, 1, ink("h"));
        r(x + 10, y + 10, 4, 20, ink("h"));
      })
    },
    ring: {
      name: "Rubber ring",
      icon: small(["..rrwwrr..", ".rrrwwrrr.", "rr......rr", "ww......ww", "rr......rr", ".rrrwwrrr.", "..rrwwrr.."]),
      view: [0, 24, 11],
      body: (x, y) => {
        const top = Math.min(y + 12, (paint.lid ?? Infinity) - 2);
        times(5, (i) => {
          const left = x - 3 + i * 6;
          if (i % 2 === 1) edge(left, top, 6, 5);
          r(left, top, 6, 5, i % 2 === 0 ? RED : PAPER);
        });
      }
    },
    snowman: {
      name: "Snowman",
      icon: small([".wwwwwwww.", "wwwwkkwwww", "wwwwwwwwww", "wwwwkkwwww", "wwwwwwwwww", "wwwwkkwwww", ".wwwwwwww."]),
      arm: sleeve("w"),
      body: (x, y, h) => {
        const at2 = x + paint.turned;
        r(x - 1, y + 11, 26, h - 11, LINE);
        r(x, y + 10, 24, h - 10, LINE);
        put(x + thin(), y + 10, 24 - 2 * thin(), h - 10 - thin(), PAPER);
        put(x - 1 + thin(), y + 11 + thin(), 26 - 2 * thin(), h - 12 - thin() * 2, PAPER);
        within(x, y + 10, x + 24, y + h, () => [1, 4, 7].forEach((down) => r(at2 + 11, y + 10 + down, 2, 2, ink("k"))));
      }
    },
    ghost: {
      name: "Ghost",
      icon: small(["..wwwwww..", ".wwwwwwww.", ".wwiwwiww.", ".wwiwwiww.", ".wwwwwwww.", ".wwwwwwww.", ".w.ww.ww.."]),
      view: [0, 24, Infinity],
      body: (x, y, h) => {
        GHOST(x - 2, y - 3);
        const hem = y + h;
        edge(x - 1, y + 10, 26, h - 9);
        r(x - 1, y + 5, 26, h - 4, PAPER);
        [0, 9, 18].forEach((from) => {
          edge(x - 1 + from, hem, 7, 3);
          r(x - 1 + from, hem - 1, 7, 4, PAPER);
        });
      }
    },
    penguin: {
      name: "Penguin",
      icon: small([".kkkkkkkk.", "kkxxkkxxkk", "kkxixxixkk", "kkkxxxxkkk", "kkwwwwwwkk", "kwwwwwwwwk", "kwwwwwwwwk"]),
      arm: sleeve("k"),
      view: HOOD,
      body: (x, y, h) => hooded(x, y, h, "k", "w")
    },
    duckling: {
      name: "Duck suit",
      icon: small(["....YY....", ".YYYYYYYY.", "YYxxxxxxYY", "YYxixxixYY", "YYxxaaxxYY", "YYYYYYYYYY", "OYYYYYYYYO"]),
      arm: sleeve("Y", "O"),
      view: HOOD,
      body: (x, y, h) => hooded(x, y, h, "Y", "h")
    },
    cow: clothes("Cow", ["wwwwwwwwkk", "wkkwwwwwkk", "kkkkwwwwww", "wkkwwwkkww", "wwwwwkkkkw", "wwwwwwkkww"], "w", (at2, top) => {
      allRound(at2, [[0, 0]], (x) => {
        r(x + 1, top + 1, 6, 4, ink("k"));
        r(x + 2, top, 4, 6, ink("k"));
        r(x + 13, top + 3, 7, 3, ink("k"));
        r(x + 14, top + 2, 4, 5, ink("k"));
        r(x + 20, top, 4, 2, ink("k"));
      });
    }, sleeve("w")),
    fleece: {
      name: "Fleece",
      icon: small([".www..www.", "wwwwwwwwww", "wwlwwwwlww", "wwwwlwwwww", "wwwwwwwlww", "wwwwwwwwww", ".www..www."]),
      body: (x, y, h) => around(x, y, h, 3, (hem) => {
        const tall = hem - y - 10;
        const puffs = [
          [-2, 0, 28, tall - 2],
          [-3, 2, 30, tall - 5],
          [0, 2, 6, tall - 2],
          [9, 2, 6, tall - 2],
          [18, 2, 6, tall - 2]
        ];
        puffs.forEach(([left, top, w, high]) => edge(x + left, y + 10 + top, w, high));
        puffs.forEach(([left, top, w, high]) => put(x + left, y + 10 + top, w, high, PAPER));
        [[3, 2], [15, 1], [9, 4], [20, 4]].forEach(([left = 0, top = 0]) => r(x + left + paint.turned, y + 10 + top, 3, 1, LINE));
      })
    }
  };
  var NECK = { view: [0, 24, 9], isTied: true };
  var onFront = (x, draw2) => {
    if (isBack()) return;
    if (paint.turned === 0) draw2(x);
    else within(x, -100, x + 24, 100, () => draw2(x + paint.turned));
  };
  var RING = ["..####..", ".#....#.", "#......#", "#......#", "#......#", "#......#", ".#....#.", "..####.."];
  var ringOf = (letter2, glass = ".") => picture(
    ...RING.map((row2, j) => row2.replace(new RegExp("(?<=#)\\.+(?=#)", "g"), (inside) => j === 0 || j === 7 ? inside : glass.repeat(inside.length)).replaceAll("#", letter2))
  );
  var GOLD_RING = ringOf("o");
  var PLAIN_RING = ringOf("k");
  var GLASS_RING = ringOf("o", "p");
  var SPECS = ringOf("k", "w");
  var nose = (left, gap2) => Math.round(left) + gap2 / 2 + 1;
  var MOUSTACHE = picture("..ddd..ddd..", ".dddddddddd.", "dddddddddddd", "ddd..dd..ddd");
  var NOSE = picture(".rr.", "rrrr", "rrrr", ".rr.");
  var HEART = picture(".ccc..ccc.", "cccccccccc", "cccccccccc", "cccccccccc", ".cccccccc.", "..cccccc..", "...cccc...", "....cc....");
  var BOW_TIE = picture("uuu......uuu", "uuuuunnuuuuu", "uuuuunnuuuuu", "uuuuunnuuuuu", "uuu......uuu");
  var MEDAL = picture("uuu....uuu", ".uuu..uuu.", "..uuuuuu..", "..oooooo..", ".ooOOOOoo.", ".oOoooOoo.", ".ooOOOOoo.", "..oooooo..");
  var BADGE = picture("gg......gg", ".gg....gg.", "..gggggg..", "wwwwwwwwww", "wuuwllllww", "wuuwwwwwww", "wuuwlllwww", "wwwwwwwwww");
  var KNOT = picture("....rrrr....", "...rrRRrr...", "..rrrRRrrr..", ".rrrr..rrrr.", ".rrr....rrr.", "..r......r..");
  var TIE = picture(".uuuu.", ".uuuu.", "..uu..", ".uuuu.", ".bbbb.", "uuuuuu", "bbbbbb", "uuuuuu", ".uuuu.", "..uu..");
  var BELL = picture(".oo.", "oooo", "oiio", ".oo.");
  var BEARD = picture(
    "ww....................ww",
    "ww......wwwwwwww......ww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    "wwwwwwwwwwwwwwwwwwwwwwww",
    ".wwwwwwwwwwwwwwwwwwwwww.",
    "..wwwwwwwwwwwwwwwwwwww..",
    "....wwwwwwwwwwwwwwww....",
    "......wwwwwwwwwwww......",
    ".........wwwwww........."
  );
  var PENCIL = picture("ccpYYYYYYYhk", "ccpYYYYYYYhk");
  var PATCH = picture("iiiiiiii", "iiiiiiii", "iiiiiiii", "iiiiiiii", ".iiiiii.", "..iiii..");
  var BIRD = picture(".bbb...", "bibbb..", "aabbbb.", ".bwbbbb", ".wwbbbb", "..wbb.b");
  var STETHOSCOPE = picture("kk..........kk", "kk..........kk", ".kk........kk.", "..kk......kk..", "...kkkkkkkk...", "......kk......", "......kk......", ".....pppp.....", ".....pppp.....");
  var SNOUT = picture("..cccccc..", ".cccccccc.", "ccCCccCCcc", "ccCCccCCcc", ".cccccccc.", "..cccccc..");
  var BEAK = picture("...aaaa...", ".aaaaaaaa.", "aaaaaaaaaa", "AAAAAAAAAA", ".AAAAAAAA.");
  var HORN = picture("..........uu.", ".........u..u", "ooWWuuWWuu..u", "ooWWuuWWuu.u.");
  var TEDDY = picture(".TT..TT.", ".TTTTTT.", ".TiTTiT.", ".ThiihT.", "..TTTT..", ".TThhTT.", "TTThhTTT", ".TTTTTT.", ".TT..TT.");
  var SPARKLER = picture("...a...", ".a.o.a.", "..oYo..", "aoYWYoa", "..oYo..", ".a.o.a.", "...a...", "...y...", "...y...", "...y...");
  var COARSE_TEDDY = picture("TT..TT", "TT..TT", "TTTTTT", "TTTTTT", "TThhTT", "TThhTT", "TTTTTT", "TTTTTT");
  var coarseSparkler = (x, y) => {
    const thick = paint.isCoarsest ? 4 : 2;
    r(x + 2, y - thick * 3, 2, thick * 3, GOLD);
    r(x, y - thick * 2, 6, thick, GOLD);
  };
  var pair = (across, up, ...rows) => {
    const [left, right] = [picture(...rows), picture(...rows.map((row2) => [...row2].reverse().join("")))];
    return (x, y) => {
      left(x - across, y + up);
      right(x + 24, y + up);
    };
  };
  var WINGS = pair(9, 1, ".www.....", "wwwww....", "wwwwwww..", ".wwwwwwww", ".wwwwwwww", "...wwwwww", "....wwwww");
  var BAT_WINGS = pair(9, 1, "v........", "vv.....vv", "vvvv.vvvv", "vvvvvvvvv", ".vvvvvvvv", ".vv.vv.vv", ".v...v..v");
  var ACCESSORIES = {
    monocleChain: {
      name: "Monocle on a chain",
      icon: small(["..oooo....", ".o....o...", ".o....o...", ".o....o...", "..ooooo...", "......o...", ".......o.."]),
      face: (left, y, gap2) => {
        const x = left + gap2;
        times(4, (i) => r(x + 4, y + 6 + i * 1.5, 1, 1, GOLD));
        GOLD_RING(x - 3, y - 2);
      }
    },
    monoclePlain: {
      name: "Plain monocle",
      icon: small(["..kkkk..", ".k....k.", "k......k", "k......k", "k......k", ".k....k.", "..kkkk.."]),
      face: (left, y, gap2) => PLAIN_RING(left + gap2 - 3, y - 2)
    },
    monocleGlass: {
      name: "Monocle with glass",
      icon: small(["..oooo..", ".obbWbo.", "obbbWbbo", "obbbbbbo", "obbbbbbo", ".obbbbo.", "..oooo.."]),
      face: (left, y, gap2) => {
        GLASS_RING(left + gap2 - 3, y - 2);
        r(left + gap2 + 2, y - 1, 1, 2, PAPER);
      }
    },
    glasses: {
      name: "Round glasses",
      icon: small([".kk....kk.", "kWWk..kWWk", "kWWkkkkWWk", "kWWk..kWWk", ".kk....kk."]),
      face: (left, y, gap2) => {
        r(left + 4, y + 1, gap2 - 6, 1, ink("k"));
        SPECS(left - 3, y - 2);
        SPECS(left + gap2 - 3, y - 2);
      }
    },
    shades: {
      name: "Sunglasses",
      icon: small(["kkkkkkkkkk", "kKkk..kKkk", "kkkk..kkkk", ".kk....kk."]),
      face: (left, y, gap2) => {
        r(left - 4, y - 1, gap2 + 10, 1, ink("k"));
        [left, left + gap2].forEach((x) => {
          r(x - 3, y - 1, 8, 5, ink("k"));
          r(x - 2, y + 4, 6, 1, ink("k"));
          r(x - 2, y, 1, 2, ink("K"));
        });
      }
    },
    cinema: {
      name: "3D glasses",
      icon: small(["wwwwwwwwww", "weewwwwffw", "weew..wffw", "weew..wffw", "wwww..wwww"]),
      face: (left, y, gap2) => {
        r(left - 4, y - 2, gap2 + 10, 3, PAPER);
        [left, left + gap2].forEach((x, i) => {
          r(x - 4, y - 2, 10, 8, PAPER);
          r(x - 3, y - 1, 8, 6, i === 0 ? ink("e") : ink("f"));
        });
      }
    },
    hearts: {
      name: "Heart glasses",
      icon: small(["cc.cccc.cc", "cccccccccc", "cccccccccc", ".ccc..ccc.", "..c....c.."]),
      face: (left, y, gap2) => {
        r(left + 4, y, gap2 - 6, 1, ink("c"));
        HEART(left - 4, y - 2);
        HEART(left + gap2 - 4, y - 2);
      }
    },
    patch: {
      name: "Eyepatch",
      icon: small(["........ii", "......ii..", "iiiiii....", "iiiiii....", "iiiiii....", ".iiii....."]),
      body: (x, y) => times(6, (i) => r(x + i * 4, y + 6 - i, 4, 1, INK)),
      face: (left, y) => PATCH(left - 3, y - 1)
    },
    mask: {
      name: "Hero mask",
      icon: small(["rr......rr", "rrrrrrrrrr", "rrirrrrirr", "rrirrrrirr", ".rrr..rrr."]),
      face: (left, y, gap2) => {
        r(left - 3, y - 1, gap2 + 8, 4, RED);
        [left, left + gap2].forEach((x) => r(x - 3, y - 1, 8, 6, RED));
        r(left - 4, y - 2, 4, 3, RED);
        r(left + gap2 + 2, y - 2, 4, 3, RED);
      }
    },
    snorkel: {
      name: "Snorkel",
      icon: small([".........a", "kkkkkkk..a", "kbbbbbk..a", "kbbbbbk..a", "kbbbbbk..a", "kkkkkkk..a", "......aaaa"]),
      face: (left, y, gap2) => {
        r(left + gap2 + 7, y - 9, 2, 16, ink("a"));
        r(left + gap2 + 3, y + 6, 6, 2, ink("a"));
        r(left - 4, y - 2, gap2 + 10, 8, ink("k"));
        r(left - 3, y - 1, gap2 + 8, 6, ink("b"));
      }
    },
    moustache: {
      name: "Moustache",
      icon: small([".ddd..ddd.", "dddddddddd", "dddddddddd", "dd..dd..dd"]),
      isOnMouth: true,
      face: (left, y, gap2) => MOUSTACHE(nose(left, gap2) - 6, y + 4)
    },
    beard: {
      name: "White beard",
      icon: small(["w........w", "w..wwww..w", "wwwwwwwwww", "wwwwwwwwww", ".wwwwwwww.", "..wwwwww..", "....ww...."]),
      view: [2, 22, 8],
      mouth: 14,
      body: (x, y) => onFront(x, (at2) => BEARD(at2, y + 6))
    },
    redNose: {
      name: "Red nose",
      icon: small([".rrrr.", "rccrrr", "rcrrrr", "rrrrrr", "rrrrrr", ".rrrr."]),
      isOnMouth: true,
      face: (left, y, gap2) => {
        NOSE(nose(left, gap2) - 2, y + 3);
        put(nose(left, gap2) - 1, y + 4, 1, 1, ink("c"));
      }
    },
    cheeks: {
      name: "Rosy cheeks",
      icon: small(["xxxxxxxxxx", "xxixxxxixx", "xxixxxxixx", "cccxxxxccc", "cccxxxxccc", "xxxxxxxxxx"]),
      face: (left, y, gap2) => [left - 3, left + gap2 + 1].forEach((x) => r(x, y + 5, 4, 2, ink("c")))
    },
    whiskers: {
      name: "Whiskers",
      icon: small(["xxxxxxxxxx", "xxixxxxixx", "xxixxxxixx", "iiixccxiii", "xxxxxxxxxx", "iiixxxxiii", "xxxxxxxxxx"]),
      isOnMouth: true,
      face: (left, y, gap2) => {
        const at2 = nose(left, gap2);
        r(at2 - 1.5, y + 4, 3, 2, ink("c"));
        [5, 7].forEach((down, i) => {
          r(left - 3 - i, y + down, 5, 1, INK);
          r(left + gap2 + i, y + down, 5, 1, INK);
        });
      }
    },
    surgical: {
      name: "Face mask",
      icon: small(["W.bbbbbb.W", ".WbbbbbbW.", "..bWWWWb..", "..bbbbbb..", "..bWWWWb..", ".WbbbbbbW.", "W.bbbbbb.W"]),
      view: [0, 24, 8],
      isSealed: true,
      body: (x, y) => {
        r(x, y + 8, 24, 1, PAPER);
        r(x, y + 12, 24, 1, PAPER);
      },
      face: (left, y, gap2) => {
        const at2 = nose(left, gap2);
        r(at2 - 7, y + 4.5, 14, 6, ink("b"));
        put(at2 - 5, y + 6.5, 10, 0.5, PAPER);
        put(at2 - 5, y + 8.5, 10, 0.5, PAPER);
      }
    },
    pencil: {
      name: "Pencil behind his ear",
      icon: small(["cclYYYYYhk", "cclYYYYYhk", "cclYYYYYhk"]),
      view: [0, 24, Infinity, 3],
      over: (x, y) => PENCIL(x + 16, y + 1)
    },
    scarf: {
      name: "Scarf",
      icon: small(["rrhhrrhhrr", "rrhhrrhhrr", "rrhhrrhhrr", ".....rrr..", ".....hhh..", ".....rrr..", ".....hhh.."]),
      ...NECK,
      body: (x, y) => {
        onFront(x, (at2) => times(3, (i) => r(at2 + 15, y + 12 + i * 2, 5, 2, i % 2 === 0 ? RED : ink("h"))));
        times(5, (i) => r(x - 1 + i * 6, y + 9, i === 4 ? 2 : 6, 3, i % 2 === 0 ? RED : ink("h")));
      }
    },
    bowTie: {
      name: "Bow tie",
      icon: small(["uu......uu", "uuuunnuuuu", "uuuunnuuuu", "uuuunnuuuu", "uu......uu"]),
      ...NECK,
      body: (x, y) => onFront(x, (at2) => BOW_TIE(at2 + 6, y + 9))
    },
    tie: { name: "Tie", icon: small([".uuuu.", "..uu..", ".bbbb.", ".uuuu.", ".bbbb.", ".uuuu.", "..uu.."]), ...NECK, body: (x, y) => onFront(x, (at2) => TIE(at2 + 9, y + 9)) },
    bandana: {
      name: "Neckerchief",
      icon: small(["rrrrrrrrrr", "rrrrrrrrrr", "...rRRr...", "..rrRRrr..", ".rrr..rrr.", ".rr....rr."]),
      ...NECK,
      body: (x, y) => {
        r(x, y + 9, 24, 2, RED);
        onFront(x, (at2) => KNOT(at2 + 6, y + 10));
      }
    },
    medal: {
      name: "Gold medal",
      icon: small([".uu....uu.", "..uu..uu..", "...uoou...", "..oOOOOo..", "..oOooOo..", "..oOOOOo..", "...oooo..."]),
      ...NECK,
      body: (x, y) => onFront(x, (at2) => MEDAL(at2 + 7, y + 9))
    },
    badge: {
      name: "Work badge",
      icon: small([".gg....gg.", "..gg..gg..", ".wwwwwwww.", ".wuuwllww.", ".wuuwwwww.", ".wuuwllww.", ".wwwwwwww."]),
      ...NECK,
      body: (x, y) => onFront(x, (at2) => BADGE(at2 + 7, y + 9))
    },
    bell: {
      name: "Collar with a bell",
      icon: small(["rrrrrrrrrr", "rrrrrrrrrr", "...oooo...", "..oooooo..", "..ooiioo..", "...oooo..."]),
      ...NECK,
      body: (x, y) => {
        r(x, y + 9, 24, 2, RED);
        onFront(x, (at2) => BELL(at2 + 10, y + 10));
      }
    },
    bird: {
      name: "Little bird",
      icon: small(["..bbb...", ".bibbb..", "aabbbbb.", ".bWbbbbb", ".WWbbbbb", "..WWbb.b", "...a.a.."]),
      view: [2, 24, Infinity],
      over: (x, _, floor) => BIRD(x - 5, floor - 6)
    },
    wings: { name: "Angel wings", icon: small(["w........w", "www....www", "wwww..wwww", ".www..www.", "..ww..ww.."]), body: WINGS },
    bat: { name: "Bat wings", icon: small(["v........v", "vvv.vv.vvv", "vvvvvvvvvv", ".vvvvvvvv.", ".v.vvvv.v.", "....vv...."]), body: BAT_WINGS },
    stethoscope: {
      name: "Stethoscope",
      icon: small(["k........k", "kk......kk", ".kk....kk.", "..kkkkkk..", "....kk....", "....pppp..", "....pppp.."]),
      view: [0, 24, 9],
      body: (x, y) => onFront(x, (at2) => STETHOSCOPE(at2 + 5, y + 9))
    },
    snout: {
      name: "Pig\u2019s snout",
      icon: small([".cccccccc.", "cccccccccc", "ccCCccCCcc", "ccCCccCCcc", "cccccccccc", ".cccccccc."]),
      isOnMouth: true,
      face: (left, y, gap2) => SNOUT(nose(left, gap2) - 5, y + 3)
    },
    beak: {
      name: "Beak",
      icon: small(["...aaaa...", ".aaaaaaaa.", "aaaaaaaaaa", "AAAAAAAAAA", ".AAAAAAAA.", "...AAAA..."]),
      isOnMouth: true,
      face: (left, y, gap2) => BEAK(nose(left, gap2) - 5, y + 3)
    },
    horn: {
      name: "Party horn",
      icon: small([".......uu.", "......u..u", "ooWWuuW..u", "ooWWuuW.u."]),
      isOnMouth: true,
      // By his right eye, so that it never goes further past his side.
      face: (left, y, gap2) => HORN(left + gap2 - 7, y + 3)
    },
    teddy: {
      name: "Teddy",
      icon: small(["TT....TT", "TTTTTTTT", "TTiTTiTT", "TThiihTT", ".TTTTTT.", "TTThhTTT", "TTThhTTT"]),
      view: [2, 24, Infinity],
      over: orCoarse((x, _, floor) => TEDDY(x - 6, floor - 9), (x, _, floor) => COARSE_TEDDY(x - 6, floor - 8))
    },
    sparkler: {
      name: "Sparkler",
      icon: small(["...a...", ".a.Y.a.", "..YWY..", "aYWWWYa", "..YWY..", ".a.y.a.", "...y..."]),
      view: [2, 24, Infinity],
      over: orCoarse((x, _, floor) => SPARKLER(x - 6, floor - 10), (x, _, floor) => coarseSparkler(x - 6, floor - 4))
    }
  };
  var REDS = ["robe", "gift", "christmas", "santa", "varsity", "strawberry", "melon", "hero"];
  var YELLOWS = ["bee", "raincoat", "duckling"];
  var BLUES = ["dungarees", "apron", "football"];
  var DARKS = ["suit", "gown", "tuxedo", "skeleton", "penguin", "night"];
  var [DARK_RED, DARK_BLUE, DARK_GOLD] = ["#7a1a26", "#26344f", "#8f5d3b"];
  var LINED = {
    bandana: [[DARK_RED, REDS]],
    bell: [[DARK_RED, REDS]],
    scarf: [[DARK_RED, REDS]],
    mask: [[DARK_RED, [], ["headband", "headscarf"]]],
    medal: [[DARK_GOLD, YELLOWS], [DARK_BLUE, BLUES]],
    bowTie: [[DARK_BLUE, BLUES]],
    tie: [[DARK_BLUE, BLUES]],
    shades: [[INK, ["penguin"]]],
    cinema: [[LINE, ["ghost"], ["space", "egg", "shell", "sheep"]]],
    stethoscope: [[PALE, DARKS]],
    monocleChain: [[DARK_GOLD, ["duckling"]]],
    monocleGlass: [[DARK_GOLD, ["duckling"]]]
  };
  var lineAround = (accessory = "", clothes3 = "", hat3 = "") => (Object.hasOwn(LINED, accessory) ? LINED[accessory] : void 0)?.find(([, on, under = []]) => on.includes(clothes3) || under.includes(hat3))?.[0];
  var lined = (draw2, color) => {
    if (color === void 0) return draw2();
    const pieces = drawnBy(draw2);
    const by = thin();
    pieces.forEach(([x, y, w, h]) => put(x - by, y - by, w + by * 2, h + by * 2, color));
    pieces.forEach(([x, y, w, h, its]) => put(x, y, w, h, its));
  };

  // src/art/wardrobe.ts
  var JACKET = "#3f4c6b";
  var LAPEL = "#56658a";
  var KNOT2 = "#9c2430";
  var COLLAR2 = 10;
  var suit = (x, y, h) => within(x, y + COLLAR2, x + 24, y + h, () => {
    const top = y + COLLAR2;
    r(x, top, 24, 20, JACKET);
    const at2 = x + paint.turned;
    times(3, (i) => {
      r(at2 + 8 + i, top + i * 2, 8 - i * 2, 2, PAPER);
      r(at2 + 7 + i, top + i * 2, 1, 2, LAPEL);
      r(at2 + 16 - i, top + i * 2, 1, 2, LAPEL);
    });
    if (dressed.isTied === true) return;
    r(at2 + 11, top, 2, 5, RED);
    r(at2 + 11, top + 2, 2, 1, KNOT2);
    r(at2 + 10, top + 5, 4, 2, RED);
  });
  var sleeve2 = (x, y, isRight) => r(isRight ? x + 1 : x + 2, y, 2, 4, JACKET);
  var FUR = "#d8ded8";
  var santa = (x, y) => {
    if (paint.isCoarse) {
      r(x + 14, y - 8, 10, 4, RED);
      r(x + 18, y - 12, 4, 4, RED);
      r(x + 22, y - 12, 4, 4, FUR);
      return r(x + 12, y - 4, 14, 4, FUR);
    }
    edge(x + 11, y - 1, 13, 2);
    r(x + 13, y - 4, 9, 3, RED);
    r(x + 15, y - 6, 7, 2, RED);
    r(x + 18, y - 8, 5, 2, RED);
    edge(x + 22, y - 8, 3, 3);
    r(x + 22, y - 8, 3, 3, PAPER);
    r(x + 11, y - 1, 13, 2, PAPER);
  };
  var piecesOf = (hat3) => drawnBy(() => hat3(0, HEIGHT / 2)).map(([x, y, w, h, color]) => [x, y - HEIGHT / 2, w, h, color]);
  var reach = (pieces, from = Number.NEGATIVE_INFINITY, to = Number.POSITIVE_INFINITY) => Math.max(0, ...pieces.filter(([x, , w]) => x < to && x + w > from).map(([, y]) => Math.floor(-y)));
  var LEAST = 4;
  var FOREHEAD = 2;
  var squash = (x, y, pieces, room) => {
    const top = Math.max(...pieces.map(([, at2]) => -at2));
    const hangs = Math.max(0, ...pieces.filter(([left, , w]) => left < 21 && left + w > 3).map(([, at2, , h]) => Math.floor(at2 + h)));
    const low = 1 + Math.max(0, Math.min(FOREHEAD, FOREHEAD + 1 - hangs, LEAST - 1 - room));
    const to = (at2) => half(at2 >= 1 ? at2 + low - 1 : low - (1 - at2) * (room + low) / (top + 1));
    pieces.forEach(([left, at2, w, h, color]) => put(x + left, y + to(at2), w, Math.max(0.5, to(at2 + h) - to(at2)), color));
  };
  var WARDROBE = {
    hat: { santa: { name: "Santa hat", draw: santa }, ...Object.fromEntries(Object.entries(HATS).map(([key2, { draw: draw2, ...rest }]) => [key2, { ...rest, draw: (x, y) => draw2(x, y, 0) }])) },
    clothes: { suit: { name: "Suit", body: suit, arm: sleeve2 }, ...CLOTHES },
    accessory: ACCESSORIES
  };
  var SLOTS = ["hat", "clothes", "accessory"];
  var THERE_IS = { hat: Object.keys(WARDROBE.hat), clothes: Object.keys(WARDROBE.clothes), accessory: Object.keys(WARDROBE.accessory) };
  var NOTHING = {};
  var lookFrom = (kept) => {
    const names = Object(kept);
    const worn2 = SLOTS.flatMap((slot2) => typeof names[slot2] === "string" && Object.hasOwn(WARDROBE[slot2], names[slot2]) ? [{ [slot2]: names[slot2] }] : []);
    return worn2.length === 0 ? NOTHING : Object.assign({}, ...worn2);
  };
  var everyoneFrom = (kept) => {
    const { him: him3, minis } = Object(kept);
    const [a, b, c, d, e] = Array.isArray(minis) ? minis : [];
    return { him: lookFrom(him3 ?? (minis === void 0 ? kept : void 0)), minis: [lookFrom(a), lookFrom(b), lookFrom(c), lookFrom(d), lookFrom(e)] };
  };
  var NOBODY = { him: NOTHING, minis: [NOTHING, NOTHING, NOTHING, NOTHING, NOTHING] };
  var isSameLook = (one, other2) => one === other2 || SLOTS.every((slot2) => one[slot2] === other2[slot2]);
  var isSameEveryone = (one, other2) => isSameLook(one.him, other2.him) && one.minis.every((look, i) => isSameLook(look, other2.minis[i] ?? NOTHING));
  var MOST_FAVOURITES = 24;
  var favouritesFrom = (kept) => (Array.isArray(kept) ? kept : []).map(everyoneFrom).filter((one, i, all2) => !isSameEveryone(one, NOBODY) && all2.findIndex((other2) => isSameEveryone(one, other2)) === i).slice(0, MOST_FAVOURITES);
  var find = (shelf, name) => name !== void 0 && Object.hasOwn(shelf, name) ? shelf[name] : void 0;
  var once = (work) => {
    const [fine, coarse] = [/* @__PURE__ */ new WeakMap(), /* @__PURE__ */ new WeakMap()];
    return (of2) => {
      const known2 = paint.isCoarse ? coarse : fine;
      const was = known2.get(of2) ?? work(of2);
      known2.set(of2, was);
      return was;
    };
  };
  var COLLARED = [0, 24, COLLAR2];
  var between = (views) => views.reduce((one, other2) => one === void 0 || other2 === void 0 ? one ?? other2 : [Math.max(one[0], other2[0]), Math.min(one[1], other2[1]), Math.min(one[2], other2[2]), Math.max(one[3] ?? 0, other2[3] ?? 0)], void 0);
  var APART = 14;
  var spanOf = once((face) => {
    const pieces = piecesOf((x, y) => face(x, y, APART));
    return [Math.min(...pieces.map(([x]) => x)), Math.min(6, Math.max(...pieces.map(([x, , w]) => x + w)) - APART)];
  });
  var beardOf = once((face) => Math.max(...piecesOf((x, y) => face(x, y, APART)).map(([, y, , h]) => y + h)));
  var staysOn = (face, left, gap2) => {
    if (paint.turned !== 0) return left;
    const [before, after] = spanOf(face);
    const side = paint.head[0];
    return Math.max(side - before, Math.min(side + 24 + paint.wider - gap2 - after, left));
  };
  var hatOf = once(({ draw: draw2 }) => piecesOf(draw2));
  var hoodOf = once((garment) => piecesOf((x, y) => garment.body(x, y, 16)).filter(([, y]) => y < 0));
  var fitOf = (hasHat) => once((look) => {
    const { clothes: clothes3 = "", accessory = "", hat: under = "" } = look;
    const garment = find(WARDROBE.clothes, look.clothes);
    const extra = find(WARDROBE.accessory, look.accessory);
    const hat3 = hasHat ? find(WARDROBE.hat, look.hat) : void 0;
    const line = lineAround(accessory, clothes3, hat3 && under);
    const view = between([garment && (garment.view ?? COLLARED), extra?.view, hat3?.view]);
    const reaches2 = extra?.mouth ?? view?.[2];
    const mouth = reaches2 === Infinity ? void 0 : reaches2;
    const its = hat3 === void 0 ? [] : hatOf(hat3);
    const all2 = [...its, ...garment === void 0 ? [] : hoodOf(garment)];
    return {
      garment,
      extra,
      hat: hat3,
      line,
      view,
      mouth,
      // Up above a collar there is no room for his mouth under what is on his face, nor in his beard under the rim of a helmet, so that stays shut.
      isCovered: extra?.isSealed === true || mouth !== void 0 && (extra?.isOnMouth === true || mouth > (hat3?.view?.[2] ?? Infinity)),
      isSealed: extra?.isSealed === true || hat3?.isSealed === true,
      its,
      tall: reach(its),
      low: Math.max(0, ...its.map(([, y, , h]) => y + h)),
      top: all2.length === 0 ? void 0 : { tall: reach(all2), over: (from, to) => reach(all2, from, to), isOnEars: its.some(([x, y, , h]) => x < 0 && y + h > 3) }
    };
  });
  var [hatted, hatless] = [fitOf(true), fitOf(false)];
  var sleeves = [];
  var shoulders;
  var dress = (look = NOTHING, cap = 0) => {
    for (const key2 in dressed) delete dressed[key2];
    sleeves = [];
    shoulders = void 0;
    if (isSameLook(look, NOTHING)) return;
    const hasNightcap = look.hat === "nightcap";
    const gone = hasNightcap ? 0 : Math.min(1, cap / 0.8);
    const { garment, extra, hat: hat3, line, view, mouth, isCovered, isSealed, its, tall, low, top } = (gone < 1 ? hatted : hatless)(look);
    Object.assign(dressed, { isCovered, isSealed, isTied: extra?.isTied === true, hasNightcap, ...view && { view }, ...mouth !== void 0 && { mouth } });
    let floor;
    dressed.arm = (x, y, isRight) => {
      const { length } = paint.parts;
      if (!isRight) floor = y;
      garment?.arm?.(x, y, isRight);
      if (paint.parts.length > length) sleeves.push([length, paint.parts.length - length]);
    };
    dressed.hang = (x, y, isRight) => drawnBy(() => garment?.arm?.(20, 20, isRight)).forEach(([left, top2, w, h, color]) => put(x + half((top2 - 20) * 1.25), y + (isRight ? left - 21 : 24 - left - w), half(h * 1.25), w, color));
    const { face, over } = extra ?? {};
    if (face !== void 0) {
      dressed.beard = beardOf(face);
      dressed.face = (left, y, gap2) => {
        const apart = Number.isInteger(gap2) ? gap2 : Math.round(left + gap2) - Math.round(left);
        lined(() => face(staysOn(face, Math.round(left), apart), Math.round(y), apart), line);
      };
    }
    if (over !== void 0) dressed.over = () => over(paint.head[0], paint.head[1], floor ?? paint.head[1] + 8);
    const draw2 = (x, y) => {
      if (hat3 === void 0) return;
      const room = y + half(paint.drop);
      if (gone > 0) {
        within(x - 12, y - HEIGHT, x + 36, y, () => hat3.draw(x, y + Math.round(tall * gone)));
        within(x - 12, y, x + 36, y + Math.round(low * (1 - gone)), () => hat3.draw(x, y));
      } else if (room < tall) squash(x, y, its, room);
      else hat3.draw(x, y);
    };
    if (top !== void 0) dressed.hat = { x: 0, y: 0, draw: draw2, ...top };
    dressed.body = (x, y, h) => {
      const left = x + half(paint.origin);
      shoulders = [y + COLLAR2 + half(paint.drop), left, left + 24 + paint.wider];
      if (paint.lid !== void 0) floor = paint.lid;
      if (garment !== void 0) cutFor(x, () => garment.body(x, y, h));
      if (extra?.body !== void 0) cutFor(x, () => lined(() => extra.body?.(x, y, h), line));
      const on = x + Math.round(paint.wider / 2);
      if (dressed.hat !== void 0) Object.assign(dressed.hat, { x: on, y });
      draw2(on, y);
      dressed.over?.();
    };
  };
  var sew = () => {
    if (shoulders === void 0) return;
    const [high, left, right] = shoulders;
    for (const [at2, count] of sleeves.reverse()) {
      const [x, y, w, h, color] = paint.parts[at2] ?? [0, HEIGHT, 0, 0, CLAY];
      const from = Math.max(x < left ? x : right, 0);
      const wide = (x < left ? left : x + w) - from;
      const long = Math.min(HEIGHT, high) - (y + h);
      if (long <= 0 || wide <= 0) continue;
      const more = [[from, y + h, wide, long, color]];
      const white = paint.parts.slice(at2, at2 + count).find((part) => part[4] === PAPER);
      if (color === LINE && white !== void 0) more.push([from + (x < left ? 0.5 : 0), y + h - 0.5, wide - 0.5, long + 0.5, PAPER]);
      const [stripe, next2] = paint.parts.slice(at2, at2 + count).filter((part) => part[2] === w && part[3] === 1);
      if (stripe !== void 0 && next2 !== void 0) {
        const apart = next2[1] - stripe[1];
        for (let row2 = next2[1] + apart; row2 < y + h + long; row2 += apart) if (row2 >= y + h) more.push([from, row2, wide, 1, stripe[4]]);
      }
      paint.parts.splice(at2 + count, 0, ...more);
    }
    sleeves = [];
  };

  // src/art/arrivals.ts
  var arc = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var along = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));
  var tallest = () => dressed.hat?.tall ?? 0;
  var hidden = () => 20 + tallest();
  var him = ({ down = 0, squash: squash2 = 0, arms = 0, wave: wave3 = 0, look = "open", ex = 0, ey = 0 } = {}) => {
    paint.drop += down;
    legs(12, 44);
    stub(8, 36 - arms + squash2);
    stub(35, 36 - arms - wave3 + squash2, true);
    body(12, 28 + squash2, 16 - squash2);
    eyes(16 + ex, 32 + squash2 + ey, look, 14);
    paint.drop -= down;
  };
  var popsUp = (t) => ({ down: hidden() * (1 - ease(t, 0, 7)) - 4 * arc(t, 5, 13), squash: 3 * arc(t, 12, 18) });
  var PEEKING = 11;
  var climbsUp = (t) => {
    const grip = 3 * ease(t, 0, 4) * (1 - along(t, 33, 36));
    if (t >= 9) {
      const hop = 3 * arc(t, 34, 43);
      const down = t < 32 ? hidden() - (hidden() - PEEKING) * ease(t, 9, 14) : PEEKING * (1 - ease(t, 32, 39)) - hop;
      const squash2 = 3 * arc(t, 42, 49) + 1.5 * arc(t, 28, 33);
      const [ex, look] = [t >= 16 && t < 22 ? -3 : t >= 24 && t < 30 ? 3 : 0, t >= 22 && t < 24 ? "shut" : "open"];
      if (t > 33) him({ down, squash: squash2, arms: hop, ex, look });
      else {
        paint.drop += down;
        body(12, 28 + squash2, 16 - squash2);
        eyes(16 + ex, 32 + squash2, look, 14);
        paint.drop -= down;
      }
    }
    if (grip > 0) [6, 37].forEach((x) => r(x, 48 - grip, 5, 3, HAND));
  };
  var dropsIn = (t) => {
    him({ down: t < 9 ? -50 * (1 - along(t, 0, 9) ** 2) : -5 * arc(t, 14, 22), squash: 6 * arc(t, 8, 15) + 2.5 * arc(t, 21, 27), arms: t < 9 ? 5 : 0, look: t >= 9 && t < 15 ? "shut" : "open" });
    const late = t - 9;
    if (late < 0 || late > 7) return;
    for (const side of [-1, 1]) {
      r(24 + side * (17 + late * 1.3) - 1, 46 - late * 0.35, late < 3 ? 2 : 1, late < 3 ? 2 : 1, LINE);
      r(24 + side * (14 + late * 0.7) - 1, 44 - late * 0.7, 1, 1, LINE);
    }
  };
  var switchesOn = (t) => {
    if (t < 8) {
      const wide = 2 + 30 * ease(t, 2, 7);
      return r(24 - wide / 2, 36, wide, 1, PAPER);
    }
    const open = ease(t, 8, 14);
    const [top, low] = [36 - (8 + tallest()) * open, 37 + 11 * open];
    within(-12, top, 84, low, () => him({ look: t < 21 || t >= 25 && t < 27 ? "shut" : "open" }));
    if (open < 1) [top, low - 1].forEach((y) => r(8, y, 32, 1, PAPER));
  };
  var comesInALift = (t) => {
    const up = ease(t, 0, 12) * (1 - ease(t, 44, 56));
    const [low, open] = [44 * (1 - up), ease(t, 18, 27)];
    const lift2 = (draw2) => {
      paint.drop += low;
      draw2();
      paint.drop -= low;
    };
    lift2(() => {
      r(2, 4, 44, 44, GRAY);
      r(5, 9, 38, 39, INK);
      r(20, paint.isCoarse ? 4 : 5, 8, paint.isCoarse ? 5 : 2, t < 13 ? RED : GREEN);
    });
    const door = Math.round(19 * (1 - open));
    if (door === 0) him({ look: t >= 29 && t < 31 ? "shut" : "open", arms: 4 * arc(t, 32, 42) });
    else within(5 + door, -20, 43 - door, 60, () => him());
    if (door > 0) {
      lift2(() => {
        r(5, 9, door, 39, PALE);
        r(43 - door, 9, door, 39, PALE);
        if (door > 2) [4 + door, 43 - door].forEach((x) => r(x, 9, 1, 39, LINE));
      });
    }
  };
  var popsUpAndWaves = (t) => {
    const up = ease(t, 13, 17) * (1 - ease(t, 34, 38));
    him({ ...popsUp(t), wave: up * (9 + 1.5 * Math.sin((t - 15) * 0.9)), look: up > 0.5 ? "happy" : "open" });
  };
  var springsUp = (t) => {
    const x = paint.isCoarse && t >= 33.75 ? 0 : (hidden() + 1) * Math.exp(-t / 12) * Math.cos(Math.PI * t / 7.5);
    const up = x < 0 ? Math.min(11, -x) : 0;
    if (up > 1) for (let y = 0; y < up + 1; y += 2) r(19 + y / 2 % 2 * 2, 47 - y, 8, 1, y % 4 === 0 ? GRAY : LINE);
    him({ down: t <= 7 && x > 0 ? x : -up, squash: t > 7 && x > 0 ? Math.min(6, x) : 0, arms: Math.min(6, up * 0.8), look: up > 5 ? "happy" : "open" });
  };
  var sprouts = (t) => {
    const down = hidden() * (1 - ease(t, 22, 31)) - 3 * arc(t, 28, 38);
    const squash2 = 2.5 * arc(t, 37, 43);
    const small2 = 1 - ease(t, 47, 53);
    if (t > 21) him({ down, squash: squash2, ey: t > 38 && t < 47 ? -2 : 0, look: t > 45 && t < 48 ? "shut" : "open" });
    const foot2 = t > 21 ? Math.min(48, 28 + squash2 - tallest() + down) : 48;
    const tall = 7 * ease(t, 0, 7) * small2;
    if (tall < 1) return;
    const sway = t > 12 && t < 23 ? Math.round(Math.sin(t * 0.9) * 1.2) : 0;
    r(23, foot2 - tall, 2, tall, GREEN);
    const wide = Math.round(5 * ease(t, 6, 12) * small2);
    if (wide < 1) return;
    r(23 - wide + sway, foot2 - tall - 1, wide, 2, MINT);
    r(25 + sway, foot2 - tall - 2, wide, 2, GREEN);
    if (wide > 3 && !paint.isCoarse) {
      r(22 - wide + sway, foot2 - tall - 2, 2, 2, MINT);
      r(24 + wide + sway, foot2 - tall - 3, 2, 2, GREEN);
    }
  };
  var SLABS = [[44, 48], [40, 44], [36, 40], [32, 36], [-20, 32]];
  var buildsUp = (t) => {
    if (t >= 27) return him({ squash: 2 * arc(t, 31, 37), look: t < 31 ? "shut" : "open" });
    SLABS.forEach(([top, low], i) => {
      const near2 = along(t, i * 5, i * 5 + 4);
      if (near2 === 0) return;
      const off = Math.round(-8 * (1 - near2 * near2));
      paint.drop += off;
      within(-12, top, 84, low, () => him({ look: "shut" }));
      paint.drop -= off;
    });
  };
  var BOX = { side: "#c49a66", lid: "#a5784a", print: "#8f6a41" };
  var isDelivered = (t) => {
    const up = 18 * ease(t, 0, 7) * (1 - ease(t, 42, 51));
    const rim = 48 - up;
    if (t >= 22) {
      const down = Math.round(hidden() * (1 - ease(t, 22, 29)) - 9 * ease(t, 26, 30) * (1 - ease(t, 42, 50)));
      const how = { down, squash: 2 * arc(t, 29, 35) + 2 * arc(t, 49, 55), look: t < 40 ? "happy" : "open" };
      if (up === 0) him(how);
      else {
        within(-12, -40, 84, Math.round(rim) - down, () => him(how));
        dress();
      }
    }
    if (up === 0) return;
    const shake = t > 9 && t < 20 ? Math.round(Math.sin(t * 1.7) * 1.4) : 0;
    if (t >= 21) [3, 38].forEach((x) => r(x, rim - 1, 7, 2, BOX.lid));
    else r(9 + shake, rim - 1, 30, 1, BOX.lid);
    r(10 + shake, rim, 28, up, BOX.side);
    r(10 + shake, rim, 28, 2, BOX.lid);
    r(22 + shake, rim, 4, 7, PAPER);
    r(14 + shake, rim + 11, 5, 1, BOX.print);
    r(14 + shake, rim + 13, 3, 1, BOX.print);
  };
  var LONG = 0.4;
  var ARRIVE = {
    id: "arrive",
    title: "Turning up",
    when: "When a session starts, or is switched on again",
    mayBeNone: true,
    without: "He is simply there.",
    turns: [
      { id: "climb", name: "Climbs up", lasts: 51, draw: climbsUp },
      { id: "drop", name: "Drops in", lasts: 29, still: 11, draw: dropsIn },
      { id: "switch", name: "Switches on", lasts: 30, still: 11, draw: switchesOn },
      { id: "lift", name: "Comes up in a lift", lasts: 58, still: 24, share: LONG, draw: comesInALift },
      { id: "wave", name: "Pops up and waves", lasts: 40, still: 23, draw: popsUpAndWaves },
      { id: "spring", name: "Springs up", lasts: 44, still: 8, draw: springsUp },
      { id: "sprout", name: "Sprouts", lasts: 55, still: 34, share: LONG, draw: sprouts },
      { id: "build", name: "Builds up", lasts: 39, still: 17, draw: buildsUp },
      { id: "parcel", name: "Is delivered", lasts: 57, still: 32, share: LONG, draw: isDelivered }
    ]
  };
  var ARRIVALS = ARRIVE.turns;
  var nextArrival = (last2, chosen = {}) => pickPlace(ARRIVE, chosen, typeof last2 === "number" ? ARRIVALS[last2]?.id : String(last2));
  var arrive = (which, t) => ARRIVALS[which]?.draw(t);

  // src/art/idles.ts
  var OWN = 20;
  var PINK = "#ee8fb4";
  var during = (t, from, to, soft2 = 4) => ease(t, from, from + soft2) - ease(t, to - soft2, to);
  var wave = (t, period) => Math.sin(t / period * Math.PI * 2);
  var isIn = (t, from, to) => t >= from && t < to;
  var him2 = ({ look = "open", ex = 0, ey = 0, left = 0, right = 0, squash: squash2 = 0, lean = 0, dx = 0, feet = [0, 0, 0, 0], slid = [0, 0, 0, 0], shoe, flat = 0, mouth } = {}) => {
    const { into } = paint;
    const at2 = (dx + lean) * into;
    const give = Math.round(squash2 * into);
    [4, 16].forEach((q, side) => {
      const i = side * 3;
      const x = 12 + dx * into + q + Math.round((slid[i] ?? 0) * into);
      const up = Math.round((feet[i] ?? 0) * into);
      foot(x, 43, 5 - up);
      shoe?.(x, up);
    });
    const lies = flat * into;
    const to = (stands, down) => stands + (down - stands) * lies;
    const top = Math.round(to(28 + give, 40));
    if (lies > 0.5) [41, 45].forEach((y) => r(36 + at2, y, (lies - 0.5) * 12, 2, CLAY));
    if (!lies) {
      if (left * into > 3) r(11 + at2, 39 - left * into + give, 2, left * into - 2, HAND);
      if (right * into > 3) r(35 + at2, 39 - right * into + give, 2, right * into - 2, HAND);
    }
    stub(8 + at2, to(36 - left * into + give, 44));
    stub(to(35, 29) + at2, to(36 - right * into + give, 44), true);
    body(12 + at2, top, Math.round(to(44, 48)) - top, !mouth?.[0]);
    if (mouth !== void 0 && dressed.isCovered !== true) {
      const [size, y] = mouth;
      r(24 - size / 2, dressed.mouth === void 0 ? y : 28 + give + dressed.mouth - size, size, size, INK);
    }
    if (look !== "none") eyes(16 + at2 + ex * into, top + 4 - Math.round(2 * lies) + ey * into, into < 0.5 ? "open" : look, 14);
  };
  var thing = (draw2, away = 24) => {
    const { drop } = paint;
    paint.drop += away * (1 - paint.into);
    draw2();
    paint.drop = drop;
  };
  var mug = (x, y, t) => {
    times(2, (i) => {
      const u = (t + i * 8) % 16;
      if (u < 13 && y < 44) r(x + 1 + i * 2, y - 2 - u / 4, 1, 1, LINE);
    });
    const [left, top] = [Math.round(x), Math.round(y)];
    edge(left, top, 5, 5);
    edge(left + 5, top + 1, 1, 3);
    r(x, y, 5, 5, PAPER);
    r(x, y + 2, 5, 1, RED);
    r(x + 5, y + 1, 1, 3, PAPER);
  };
  var note = (x, y, isWhole2) => {
    r(x, y + 4, 3, 2, LINE);
    if (!isWhole2) return;
    r(x + 2, y, 1, 5, LINE);
    r(x + 3, y, 2, 1, LINE);
  };
  var turnedFace = (x, left, y, gap2) => {
    const { turned } = paint;
    within(x, 0, x + 24, 48, () => dressed.face?.(left + turned, y, gap2));
    const [from, to] = dressed.view ?? [0, 24];
    [left, left + gap2].forEach((eye) => {
      const at2 = eye + turned;
      if (at2 >= x + Math.max(1, from) && at2 <= x - 2 + Math.min(23, to)) r(at2, y, 2, 4, INK);
    });
  };
  var turning = (slide, pose = {}) => {
    const dx = Math.round((pose.dx ?? 0) * paint.into);
    const high = 32 + Math.round((pose.squash ?? 0) * paint.into);
    paint.turned = Math.round(slide);
    him2({ ...pose, look: "none" });
    turnedFace(12 + dx, 16 + dx, high, 14);
    paint.turned = 0;
  };
  var walking = (t, isWalking) => {
    const up = (side) => isWalking && Math.floor(t / 2) % 2 === side ? 2 : 0;
    return [up(0), up(1), up(0), up(1)];
  };
  var [SETS_OFF, IS_BACK] = [12, 85];
  var GLIDES = 0.78;
  var crossings = (free) => free > 0 ? 2 : 6;
  var crossing = (t, free) => {
    const all2 = Math.max(0, Math.min(IS_BACK - SETS_OFF, t - SETS_OFF)) / (IS_BACK - SETS_OFF) * crossings(free);
    const n = Math.min(crossings(free) - 1, Math.floor(all2));
    return [n, all2 - n];
  };
  var moonwalkAt = (t, free) => {
    const [n, p] = crossing(t, free);
    const gone = ease(p, 0, GLIDES);
    return -(free > 0 ? Math.min(140, 12 + free) : 7) * (n % 2 === 0 ? gone : 1 - gone);
  };
  var twinkle = (x, y, isBig) => {
    r(x, y, 1, 1, PAPER);
    if (!isBig) return;
    r(x - 2, y, 2, 1, GOLD);
    r(x + 1, y, 2, 1, GOLD);
    r(x, y - 2, 1, 2, GOLD);
    r(x, y + 1, 1, 2, GOLD);
  };
  var FELT = "#4a4a52";
  var fedora = (x, y) => {
    r(x + 5, y - 7, 6, 1, FELT);
    r(x + 13, y - 7, 6, 1, FELT);
    r(x + 4, y - 6, 16, 5, FELT);
    r(x + 11, y - 6, 2, 1, INK);
    r(x + 4, y - 3, 16, 2, INK);
    r(x - 2, y - 1, 28, 2, FELT);
    put(x - 2, y - 1, 6, 0.5, GRAY);
    put(x + 20, y - 1, 6, 0.5, GRAY);
  };
  var moonwalk = (t, free) => {
    const dx = moonwalkAt(t, free);
    const [n, p] = crossing(t, free);
    const isOff = isIn(t, SETS_OFF, IS_BACK);
    const isGliding = isOff && p < GLIDES;
    const faces = n % 2 === 0 ? 1 : -1;
    const has = during(t, 2, 108, 5) * paint.into;
    const steps = Math.abs(dx) / (free > 0 ? 9 : 3);
    const slides = Math.floor(steps) % 2;
    const by = steps % 1 < 0.5 ? 1 : -1;
    const foot2 = (side) => isGliding ? faces * (side === slides ? by : -by) : 0;
    const onToe = (side) => isGliding && side !== slides ? 1 : 0;
    const pose = during(t, IS_BACK, 110, 6);
    const right = 9 * pose;
    const squash2 = -2 * pose;
    const lean = isGliding ? faces * during(p, 0, GLIDES, 0.12) : 0;
    const it = {
      dx,
      lean,
      right,
      squash: squash2,
      ex: isGliding ? 3 * faces : 0,
      ey: isIn(t, 3, 11) ? 3 : 0,
      look: pose > 0.35 ? "happy" : "open",
      feet: pose > 0.6 ? [1, 1, 1, 1] : [onToe(0), onToe(1), onToe(0), onToe(1)],
      slid: [foot2(0), foot2(1), foot2(0), foot2(1)],
      shoe: (x2, up) => {
        const high2 = Math.round(3 * has);
        if (high2 === 0) return;
        const toe = faces > 0 ? x2 : x2 - 1;
        if (high2 === 3) r(x2, 45 - up, 4, 1, PAPER);
        r(x2, 48 - Math.min(2, high2) - up, 4, 2, GRAY);
        r(toe, 47, 5, 1, INK);
        if (high2 === 3) r(faces > 0 ? x2 + 4 : x2 - 1, 46, 1, 1, PALE);
      }
    };
    const high = 30 * Math.max(0, 1 - (t - 1) / 10, (t - 96) / 10);
    const gone = Math.acos(2 * paint.into - 1) / Math.PI;
    const isBehind = gone > 0 && high <= 10;
    const wear2 = () => {
      if (dressed.hat !== void 0 || high >= 30) return;
      fedora(12 + Math.round((dx + lean) * paint.into), 28 + Math.round(squash2 * paint.into - high + (isBehind ? high + 9 : high - 30) * gone));
    };
    if (isBehind) wear2();
    const spin = isOff && free > 0 && p >= GLIDES ? (p - GLIDES) / (1 - GLIDES) : 0;
    if (spin > 0) turning((spin < 0.5 ? spin * 48 : (spin - 1) * 48) * faces * paint.into, it);
    else him2(it);
    if (!isBehind) wear2();
    const wide = Math.round(4 * has);
    if (wide === 0) return;
    const { into } = paint;
    const x = 41 - wide + Math.round((dx + lean) * into);
    const y = 36 - Math.round(right * into) + Math.round(squash2 * into);
    edge(x, y - 1, wide, 5);
    r(x, y - 1, wide, 5, PAPER);
    if (wide < 4) return;
    const glint = Math.floor(t / 2);
    r(x + pick([0, 2, 1, 3], glint), y + pick([0, 2, 3, 1], glint), 1, 1, BLUE);
    r(x + pick([3, 1, 2, 0], glint), y + pick([2, 0, 1, 3], glint), 1, 1, GOLD);
    if (into === 1 && (isIn(t, 8, 11) || isIn(t, 92, 96))) twinkle(x + 3, y - 3, isIn(t, 9, 10) || isIn(t, 93, 95));
  };
  var [TRIPS, LANDS, GETS_UP, GOES_HOME] = [23, 32, 43, 80];
  var tripsFrom = (free) => free > 0 ? 2 : 15;
  var tripAt = (t, free) => {
    const from = tripsFrom(free);
    const far = free > 0 ? Math.min(70, 1 + free) : 4;
    const lurch = (free > 0 ? 8 : 5) * (1 - (1 - Math.max(0, Math.min(1, (t - TRIPS) / 7))) ** 2);
    const walked = 1 - (1 - Math.min(1, Math.max(0, t - from) / (TRIPS - from))) ** 1.2;
    return -(far * walked + lurch) * (1 - ease(t, GOES_HOME, 107));
  };
  var flatAt = (t) => {
    const fall = Math.max(0, Math.min(1, (t - LANDS + 4) / 4)) ** 2;
    const bounce = isIn(t, LANDS, LANDS + 3) ? 0.2 * Math.sin((t - LANDS) / 3 * Math.PI) : 0;
    return (fall - bounce) * (1 - ease(t, GETS_UP, GETS_UP + 7));
  };
  var trip = (t, free) => {
    const dx = tripAt(t, free);
    const isStumbling = isIn(t, TRIPS, LANDS - 2);
    const over = ease(t, TRIPS - 1, TRIPS + 3) - ease(t, LANDS - 3, LANDS);
    const flail = isStumbling ? 3 * wave(t, 2.5) * over : 0;
    const ex = isIn(t, 1, TRIPS) ? -3 : isIn(t, 54, 60) ? -3 : isIn(t, 61, 67) ? 3 : isIn(t, 69, 75) ? 3 : isIn(t, GOES_HOME - 1, 107) ? 3 : 0;
    if (t >= GOES_HOME) {
      ;
      [80, 91].forEach((from, i) => {
        const u = t - from;
        if (u > 0 && u < 14 && paint.into > 0.5) note(41 + dx * paint.into + i * 2 + wave(u, 9), 29 - u * 0.7, u > 1.5 && u < 12.5 && paint.into === 1);
      });
    }
    him2({
      dx,
      ex,
      ey: isStumbling ? 2 : isIn(t, 69, 75) ? 3 : isIn(t, 81, 105) ? -1 : 0,
      // He lies there for a moment before he opens his eyes.
      look: isIn(t, LANDS - 1, GETS_UP - 4) || isIn(t, 60, 61) || isIn(t, 67, 69) ? "shut" : isIn(t, 75, 79) ? "happy" : "open",
      lean: -3 * over,
      squash: 4 * over - 2 * during(t, 49, 55, 2),
      left: 9 * over + flail,
      right: 9 * over - flail,
      slid: [0, 0, 0, isStumbling ? -1 : 0],
      feet: isStumbling ? [0, 0, 3 - Math.floor(t) % 2 * 2, 3] : walking(t, isIn(t, tripsFrom(free), TRIPS) || isIn(t, 81, 106)),
      flat: flatAt(t)
    });
    if (isIn(t, LANDS, LANDS + 6) && paint.into === 1) {
      const u = (t - LANDS) / 6;
      const size = u > 0.6 ? 1 : 2;
      [[-1, 5, 3], [-1, 9, 7], [1, 5, 4], [1, 9, 8]].forEach(([side, out, up]) => r(24 + dx + side * (19 + out * u * 0.4) - (side < 0 ? size : 0), 45 - up * Math.sin(u * 2.4), size, size, LINE));
    }
  };
  var IDLES = [
    { id: "around", name: "Looks around", lasts: 36, still: 8, draw: (t) => him2({ ex: isIn(t, 3, 13) ? -3 : isIn(t, 17, 30) ? 3 : 0, look: isIn(t, 14, 16) ? "shut" : "open" }) },
    { id: "box", name: "Looks at the message box", lasts: 30, draw: (t) => him2({ ey: 3 * during(t, 2, 26), look: isIn(t, 13, 15) ? "shut" : "open" }) },
    {
      id: "yawn",
      name: "Yawns",
      lasts: 34,
      draw: (t) => {
        const open = during(t, 4, 26, 7);
        him2({ look: open > 0.25 ? "shut" : "open", squash: -1.6 * open, left: 2 * open, right: 2 * open, mouth: [Math.round(open * paint.into * 5), 37 - open * 1.5] });
      }
    },
    {
      id: "stretch",
      name: "Stretches",
      lasts: 36,
      draw: (t) => {
        const up = during(t, 3, 30, 8);
        him2({ look: up > 0.4 ? "shut" : "open", squash: -2.6 * up, left: 9 * up, right: 9 * up, lean: isIn(t, 13, 21) ? wave(t - 13, 8) : 0 });
      }
    },
    { id: "tap", name: "Taps his foot", lasts: 40, still: 18, draw: (t) => him2({ feet: [0, 0, 0, isIn(t, 4, 36) && Math.floor(t / 2) % 2 === 1 ? 2 : 0], ex: isIn(t, 12, 28) ? 2 : 0 }) },
    { id: "sway", name: "Sways", lasts: 48, still: 18, draw: (t) => him2({ lean: 2 * wave(t, 24), look: isIn(t, 6, 42) ? "shut" : "open" }) },
    {
      id: "hum",
      name: "Hums a tune",
      lasts: 56,
      still: 24,
      draw: (t) => {
        him2({ look: isIn(t, 5, 50) ? "shut" : "open", squash: isIn(t, 4, 50) ? Math.max(0, wave(t, 6)) : 0 });
        [6, 20, 34].forEach((from, i) => {
          const u = t - from;
          if (u > 0 && u < 20 && paint.into > 0.5) note(41 + i * 3 + wave(u, 12), 30 - u * 0.65, u > 1.5 && u < 18.5 && paint.into === 1);
        });
      }
    },
    { id: "wave", name: "Waves", lasts: 30, still: 16, draw: (t) => him2({ look: isIn(t, 4, 26) ? "happy" : "open", right: 7 * during(t, 2, 27) + (isIn(t, 6, 23) ? 2 * wave(t, 5) : 0) }) },
    {
      id: "coffee",
      name: "Has a coffee",
      lasts: 80,
      draw: (t) => {
        const has = during(t, 0, 78, 5);
        const sip = during(t, 18, 34, 6) + during(t, 50, 64, 6);
        him2({ look: sip > 0.7 ? "shut" : "open", right: sip - has });
        const x = 38 - sip * 14;
        const y = 48 - has * 13 - sip;
        thing(() => {
          mug(x, y, t);
          hand(x + 5, y + 1);
        });
      }
    },
    {
      id: "book",
      name: "Reads a little book",
      lasts: 100,
      draw: (t) => {
        const y = 49 - 9 * during(t, 0, 98, 6);
        him2({ ey: isIn(t, 2, 96) ? 1 : 0, ex: isIn(t, 2, 96) ? Math.round(wave(t, 26) * 2) : 0 });
        thing(() => {
          r(15, y - 1, 18, 9, RED);
          r(16, y - 1, 7.6, 8, PAPER);
          r(25, y - 1, 8, 8, PAPER);
          times(3, (i) => {
            r(17, y + 1 + i * 2, 5, 1, LINE);
            r(26, y + 1 + i * 2, pick([5, 4, 5], i), 1, LINE);
          });
          [34, 68].forEach((from) => {
            const u = ease(t, from, from + 7);
            if (u > 0 && u < 1) r(24 + Math.min(0, 8 - u * 16), y - 2, Math.abs(8 - u * 16), 9, PALE);
          });
          hand(12, y + 2);
          hand(32, y + 2);
        });
      }
    },
    {
      id: "butterfly",
      name: "Meets a butterfly",
      lasts: 100,
      draw: (t) => {
        const come = ease(t, 0, 34);
        const go = ease(t, 66, 98);
        const flutter = 2 * (1 - during(t, 30, 70));
        const tall = dressed.hat?.over(9, 14) ?? 0;
        const x = 66 - come * 43 - go * 26 + wave(t, 13) * flutter;
        const y = -7 + come * (31 - tall) - go * (33 - tall) + wave(t, 9) * flutter;
        const isResting = come >= 1 && go <= 0 && paint.into === 1;
        him2({ ex: isIn(t, 1, 97) && x > 34 ? 3 : 0, ey: isIn(t, 1, 97) ? -2 : 0, look: isIn(t, 46, 60) ? "happy" : "open" });
        const wing = Math.floor((t + 9 * (1 - paint.into)) / (isResting ? 6 : 1.5)) % 2 === 0 ? 2 : 1;
        thing(() => {
          r(x - wing, y, wing, 3, BLUE);
          r(x + 1, y, wing, 3, BLUE);
          r(x, y, 1, 4, PALE);
        }, -30);
      }
    },
    {
      id: "sit",
      name: "Sits down for a bit",
      lasts: 96,
      draw: (t) => {
        const down = Math.round(4 * during(t, 2, 92, 7) * paint.into);
        if (down === 0) return him2();
        legs(12, 44);
        stub(8, 35 + down);
        stub(35, 35 + down, true);
        body(12, Math.min(31, 28 + down), down === 4 ? 17 : 16);
        if (down === 4) {
          r(14, 46, 5, 2, HAND);
          r(29, 46, 5, 2, HAND);
        }
        eyes(16 + (isIn(t, 30, 50) ? -2 : isIn(t, 58, 74) ? 2 : 0) * paint.into, Math.min(35, 32 + down), "open", 14);
      }
    },
    {
      id: "stroll",
      name: "Goes for a little stroll",
      lasts: 84,
      still: 16,
      draw: (t) => {
        const dx = -12 * ease(t, 2, 28) + 12 * ease(t, 48, 74);
        const isWalking = isIn(t, 3, 27) || isIn(t, 49, 73);
        const step2 = paint.into < 1 && dx !== 0 ? Math.floor(paint.into * 8) % 2 : isWalking ? Math.floor(t / 2) % 2 : -1;
        const up = (side) => step2 === side ? 2 : 0;
        him2({ dx, ex: isIn(t, 1, 30) ? -3 : isIn(t, 46, 75) ? 3 : 0, feet: [up(0), up(1), up(0), up(1)] });
      }
    },
    {
      id: "sneeze",
      name: "Sneezes",
      lasts: 40,
      still: 21,
      draw: (t) => {
        const breath = ease(t, 3, 17) - ease(t, 17.5, 18.5);
        const burst = ease(t, 17.5, 18.5) - ease(t, 19, 23);
        him2({ look: isIn(t, 7, 23) || isIn(t, 28, 30) ? "shut" : "open", squash: -1.6 * breath + 3 * burst, lean: -2 * breath + 2 * burst });
        if (isIn(t, 18, 27) && paint.into > 0.5 && dressed.isSealed !== true) times(4, (i) => r(40 + (t - 18) * (1 + i * 0.35), 36 + (i - 1.5) * (t - 17) * 0.4, 1, 1, PALE));
      }
    },
    {
      id: "balance",
      name: "Balances on one side",
      lasts: 56,
      draw: (t) => {
        const up = during(t, 3, 52, 6);
        him2({ feet: [3 * up, 3 * up, 0, 0], lean: 2 * up + during(t, 9, 46) * wave(t - 11, 11), left: 3 * up + up * wave(t, 11), right: 3 * up - up * wave(t, 11), ey: up > 0.5 ? 1 : 0 });
      }
    },
    {
      id: "ball",
      name: "Bounces a ball",
      lasts: 72,
      still: 39,
      draw: (t) => {
        const p = t % 9 / 9;
        const has = during(t, 0, 72, 4);
        const y = 45 - 13 * 4 * p * (1 - p) * has;
        const isAt = isIn(t, 1, 71);
        him2({ ex: isAt ? 3 : 0, ey: isAt && y > 38 ? 2 : 0, right: (isIn(p, 0.3, 0.7) ? 1 : -2) * has });
        thing(() => {
          const at2 = 3.5 * (1 - during(t, 0, 72, 2));
          r(42 + 14 * (1 - has), y + at2, 3, 3, RED);
          r(42 + 14 * (1 - has), y + at2, 1, 1, PINK);
        });
      }
    },
    {
      id: "sprout",
      name: "Watches a sprout grow",
      lasts: 110,
      still: 75,
      draw: (t) => {
        const tall = Math.round(9 * ease(t, 6, 60) * (1 - ease(t, 98, 109)) * paint.into);
        const isAt = isIn(t, 2, 108);
        const isGlad = isIn(t, 66, 90);
        him2({ ex: isGlad ? 2 : isAt ? 3 : 0, ey: isIn(t, 10, 60) ? 2 : isAt ? 1 : 0, look: isGlad ? "happy" : "open" });
        r(46, 48 - tall, 1, tall, GREEN);
        if (tall > 3) r(47, 48 - tall + 2, 2, 1, GREEN);
        if (tall > 5) r(44, 48 - tall + 4, 2, 1, GREEN);
        if (tall > 7) {
          r(45, 47 - tall, 3, 3, GOLD);
          r(46, 48 - tall, 1, 1, HAND);
        }
      }
    },
    {
      id: "music",
      name: "Listens to music",
      lasts: 84,
      draw: (t) => {
        const on = during(t, 0, 83, 8) * paint.into;
        const nod = isIn(t, 9, 74) ? Math.max(0, wave(t - 9, 7)) * 1.4 : 0;
        const y = 27 + Math.round(nod * paint.into) + 23 * (1 - on);
        const headphones = () => {
          r(12, y - 1, 24, 2, GRAY);
          r(10, y, 2, 4, GRAY);
          r(36, y, 2, 4, GRAY);
          r(9, y + 3, 4, 6, PALE);
          r(35, y + 3, 4, 6, PALE);
        };
        const { hat: hat3 } = dressed;
        const has = hat3?.isOnEars !== true;
        if (has && on < 1) headphones();
        him2({ look: isIn(t, 7, 77) ? "shut" : "open", squash: nod, feet: [0, 0, 0, nod > 0.7 ? 1 : 0] });
        if (!has || on < 1) return;
        headphones();
        hat3?.draw(hat3.x, hat3.y);
        dressed.over?.();
      }
    },
    {
      id: "leaf",
      name: "Catches a leaf on his head",
      lasts: 84,
      draw: (t) => {
        const fall = Math.min(1, t / 36);
        const slip = Math.max(ease(t, 58, 72), 1 - paint.into);
        const isDown = fall >= 1;
        const tall = dressed.hat?.over(11, 15) ?? 0;
        const side = dressed.hat === void 0 ? 1 : -1;
        him2({ ey: isIn(t, 1, 34) ? -2 : 0, ex: t < 34 ? Math.round(wave(t, 18) * 2) : isIn(t, 58, 80) ? 3 * side : 0, lean: isIn(t, 52, 60) ? wave(t, 4) : 0, look: isIn(t, 37, 40) ? "shut" : "open" });
        const x = 23 + slip * (side > 0 ? 18 : -20) + (isDown ? 0 : wave(t, 18) * 6 * (1 - slip));
        const high = -3 + fall * (29 - tall);
        const y = high + slip * slip * (46 - high) + 4 * Math.max(ease(t, 74, 82), ease(slip, 0.9, 1) * (paint.into < 1 ? 1 : 0));
        r(x, y, 4, 2, GOLD);
        r(x + 1, y - 1, 2, 1, GOLD);
      }
    },
    {
      id: "peek",
      name: "Hides, then peeks",
      lasts: 60,
      still: 36,
      draw: (t) => {
        const tall = dressed.hat?.tall ?? 0;
        const under = ((19 + tall) * during(t, 2, 56, 6) - (9 + tall) * during(t, 14, 46, 6)) * paint.into;
        paint.drop += under;
        him2({ ex: isIn(t, 18, 28) ? -3 : isIn(t, 31, 42) ? 3 : 0, look: isIn(t, 28, 31) ? "shut" : "open" });
        paint.drop -= under;
      }
    },
    {
      id: "scratch",
      name: "Scratches his head",
      lasts: 36,
      draw: (t) => him2({ right: 9 * during(t, 2, 32) + (isIn(t, 7, 27) ? 1.5 * wave(t, 3) : 0), ex: isIn(t, 5, 28) ? 2 : 0, ey: isIn(t, 5, 28) ? -2 : 0 })
    },
    {
      id: "turn",
      name: "Turns round",
      lasts: 60,
      draw: (t) => {
        const slide = (t < 8 ? ease(t, 2, 8) * 7 : t > 46 ? -7 * (1 - ease(t, 46, 53)) : 24) * paint.into;
        turning(slide, { lean: isIn(t, 14, 40) ? wave(t, 13) : 0 });
      }
    },
    {
      id: "bubble",
      name: "Blows a bubble",
      lasts: 60,
      still: 40,
      draw: (t) => {
        const size = Math.round((1 + 8 * ease(t, 8, 40)) * paint.into);
        const isPopped = t >= 42;
        const mouth = dressed.mouth === void 0 ? 40 : 26 + dressed.mouth;
        him2({ ey: isIn(t, 14, 42) ? 1 : 0, look: isIn(t, 42, 46) || isIn(t, 50, 52) ? "shut" : "open" });
        if (dressed.isSealed === true) return;
        if (isIn(t, 7, 42)) {
          r(24 - size / 2, mouth - size / 2, size, size, PINK);
          if (size > 4) r(24 - size / 2 + 1, mouth - size / 2 + 1, 1, 1, PAPER);
        } else if (isPopped && t < 47) times(4, (i) => r(23 + pick([-1, 1, -1, 1], i) * (t - 38), mouth - 1 + pick([-1, -1, 1, 1], i) * (t - 39) * 0.7, 1, 1, PINK));
      }
    },
    {
      id: "sweep",
      name: "Sweeps up",
      lasts: 80,
      draw: (t) => {
        const has = during(t, 0, 78, 6);
        const sweep2 = isIn(t, 10, 70) ? wave(t, 10) * 3 : 0;
        const y = 48 - 21 * has;
        const isAt = isIn(t, 2, 76);
        him2({ ex: isAt ? 3 : 0, ey: isAt ? 2 : 0, right: has });
        thing(() => {
          r(42 + sweep2 * 0.4, y, 1, 16, HAND);
          r(40 + sweep2, y + 16, 6, 2, GRAY);
          r(39 + sweep2, y + 18, 8, 3, GOLD);
          hand(39 + sweep2 * 0.3, y + 8);
        });
        if (isIn(t, 10, 66) && paint.into > 0.5) times(3, (i) => r(50 + i * 3 + (t + i * 5) % 10 * 0.6, 46 - (t + i * 3) % 10 * 0.3, 1, 1, LINE));
      }
    },
    { id: "moonwalk", name: "Moonwalks", lasts: 110, still: 94, draw: moonwalk, at: moonwalkAt },
    { id: "trip", name: "Trips over nothing", lasts: 110, still: 34, draw: trip, at: tripAt }
  ];
  var IDLE = { id: "idle", title: "Waiting for you", when: "Now and then, while there is nothing to do", mayBeNone: true, without: "He just stands there.", turns: IDLES };

  // src/art/minis.ts
  var COLLAR3 = 5;
  var hat2 = (low, ...rows) => {
    const draw2 = picture(...rows);
    return (x, top) => draw2(x - 1, top + low - rows.length);
  };
  var clothes2 = (...rows) => {
    const draw2 = picture(...rows);
    return (x, top) => draw2(x, top + COLLAR3);
  };
  var SMALL_HATS = {
    santa: hat2(1, ".......rrr....", ".....rrrrrr...", "....rrrrr.ww..", "....rrrrr.ww..", "..wwwwwwwwww.."),
    year: hat2(1, ...smallYearBand(YEAR)),
    // The bobble has to stay closer to it than his.
    nightcap: hat2(2, "...bbbbbb.....", "..bbbbbbbbb...", ".bbbbbbbbbbb..", "bbbbbbbbbbbb..", "bbWWWWWWWWWWWW", "ww............", "ww............"),
    clock: hat2(1, "...rr....rr...", "....oooooo....", "...oWWkkWWo...", "...oWWWkWWo...", "....oooooo....")
  };
  var SUIT = clothes2("nnnWWWWWWnnn", "nnnnWrrWnnnn", "nnnnnrrnnnnn", "nnnnnrrnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn");
  var OPEN_SUIT = clothes2("nnnWWWWWWnnn", "nnnnWWWWnnnn", "nnnnnWWnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn", "nnnnnnnnnnnn");
  var SMALL_SLEEVES = { suit: sleeve("n") };
  var SMALL_CLOTHES = {
    suit: (x, top) => (dressed.isTied === true ? OPEN_SUIT : SUIT)(x, top),
    hivis: clothes2("LLyLxxxxLyLL", "LLyLLLLLLyLL", "yyyyyyyyyyyy", "LLyLLLLLLyLL", "LLyLLLLLLyLL", "LLyLLLLLLyLL"),
    sheriff: clothes2("TTThhhhTToTT", "TTThhhhToooT", "TTThhhhToToT", "TTThhhhTTTTT", "TTThhhhTTTTT", "TTThhhhTTTTT"),
    hawaii: clothes2("qqqqxxxxqqqq", "qWqqqqqqqoqq", "qqqqoqqqqqqq", "qqqqqqqWqqqq", "qqqqqqqqqqqq", "qqWqqqqqqoqq"),
    breton: clothes2("WWWWWWWWWWWW", "nnnnnnnnnnnn", "WWWWWWWWWWWW", "nnnnnnnnnnnn", "WWWWWWWWWWWW", "nnnnnnnnnnnn"),
    christmas: clothes2("rrrrrrrrrrrr", "WrWrWrWrWrWr", "rrrrrrrrrrrr", "gggggggggggg", "rrrrrrrrrrrr", "rrrrrrrrrrrr"),
    football: clothes2("uuuuxxxxuuuu", "uuuWuWWWuuuu", "uuuWuWuWuuuu", "uuuWuWWWuuuu", "uuuuuuuuuuuu", "uuuuuuuuuuuu"),
    pyjamas: clothes2(...Array(6).fill("bpbpbppbpbpb"))
  };
  var COARSE_HATS = {
    year: (x, top) => {
      ;
      [0, 8].forEach((q) => r(x + q, top - 11, 4, 6, GOLD));
      r(x, top - 5, 12, 6, "#4d5162");
    },
    nightcap: (x, top) => {
      r(x + 2, top - 9, 8, 4, BLUE);
      r(x, top - 5, 12, 4, BLUE);
      r(x - 2, top - 5, 2, 8, BLUE);
      r(x - 2, top + 3, 2, 4, PAPER);
      r(x, top - 1, 12, 4, PAPER);
    },
    clock: (x, top) => {
      r(x, top - 5, 12, 6, GOLD);
      r(x + 4, top - 5, 4, 6, PAPER);
      [0, 8].forEach((q) => r(x + q, top - 9, 4, 4, RED));
    }
  };
  var wings = (...rows) => {
    const [left, right] = [picture(...rows), picture(...rows.map((row2) => [...row2].reverse().join("")))];
    return (x, top) => onMini(x, top, () => {
      left(-(rows[0]?.length ?? 0), 0);
      right(24, 0);
    });
  };
  var nose2 = (...rows) => {
    const draw2 = picture(...rows);
    return (eye, y) => draw2(eye + 4 - (rows[0]?.length ?? 0) / 2, y + 1);
  };
  var SMALL_ACCESSORIES = {
    wings: { body: wings("ww...", "wwww.", "wwwww", ".wwww", ".wwww", "..www") },
    bat: { body: wings("v.....", "vv..vv", "vvvvvv", "vvvvvv", "vvvvvv", "v.vv.v", "..v..v") },
    redNose: { face: nose2("rr", "rr") }
  };
  var HEAD = 24;
  var gistOf = (draw2) => {
    const pieces = drawnBy(() => onMini(0, HEAD, draw2));
    const areas = /* @__PURE__ */ new Map();
    pieces.forEach(([, , w, h, color2]) => areas.set(color2, (areas.get(color2) ?? 0) + w * h));
    const [color = PAPER, other2 = color] = [...areas].sort(([, a], [, b]) => b - a).map(([one]) => one);
    return { color, other: other2, isHood: pieces.some(([, y]) => y < HEAD) };
  };
  var find2 = (list, key2) => key2 !== void 0 && Object.hasOwn(list, key2) ? list[key2] : void 0;
  var worn = (look = {}) => {
    const [hatOf3, smallHat] = [find2(HATS, look.hat), find2(SMALL_HATS, look.hat)];
    const [clothesOf, smallClothes] = [find2(CLOTHES, look.clothes), find2(SMALL_CLOTHES, look.clothes)];
    const [thing2, smallThing] = [find2(ACCESSORIES, look.accessory), find2(SMALL_ACCESSORIES, look.accessory)];
    if ([hatOf3, smallHat, clothesOf, smallClothes, thing2, smallThing].every((one) => one === void 0)) return void 0;
    const arm = clothesOf?.arm ?? find2(SMALL_SLEEVES, look.clothes);
    const line = lineAround(look.accessory, look.clothes, look.hat);
    return {
      arm: (x, y, isRight) => onMini(isRight ? x - 0.5 : x - 1, y, () => arm?.(0, 0, isRight)),
      side: (x, from, shoulder, isRight) => {
        if (arm === void 0 || from >= shoulder) return;
        const [, , , , color = LINE] = drawnBy(() => arm(0, 0, isRight)).findLast(([, , w, h]) => w === 3 && h >= 3) ?? [];
        const long = shoulder - from;
        put(x, from, 1, long, color === PAPER ? LINE : color);
        if (color === PAPER) put(isRight ? x : x + 0.5, from - 0.5, 0.5, long + 0.5, PAPER);
      },
      body: (x, top, hem) => {
        const tall = (hem - top) * 2;
        if (paint.isCoarse) {
          const gist = clothesOf === void 0 && smallClothes === void 0 ? void 0 : gistOf(() => smallClothes === void 0 ? clothesOf?.body(0, 0, 18) : smallClothes(0, 0));
          if (gist?.isHood === true) {
            r(x, top - 3, 12, 5, gist.color);
            [0, 8].forEach((q) => r(x + q, top - 5, 4, 2, gist.color));
          }
          if (gist !== void 0) r(x + 4, top + COLLAR3, 4, 48 - top - COLLAR3, gist.isHood ? gist.other : gist.color);
          smallThing?.body?.(x, top);
          const coarseHat = find2(COARSE_HATS, look.hat) ?? smallHat;
          if (coarseHat !== void 0) coarseHat(x, top);
          else onMini(x, top, () => hatOf3?.draw(0, 0, 0));
          return;
        }
        const { isTied = false } = dressed;
        dressed.isTied = thing2?.isTied === true;
        if (smallClothes !== void 0) within(x, top, x + 12, hem, () => smallClothes(x, top));
        else onMini(x, top, () => clothesOf?.body(0, 0, tall));
        dressed.isTied = isTied;
        if (smallThing !== void 0) smallThing.body?.(x, top);
        else onMini(x, top, () => lined(() => thing2?.body?.(0, 0, tall), line));
        if (smallHat !== void 0) smallHat(x, top);
        else onMini(x, top, () => hatOf3?.draw(0, 0, 0));
        onMini(x, top, () => thing2?.over?.(0, 0, 8));
      },
      face: (eye, y) => {
        if (paint.isCoarse) return;
        if (smallThing !== void 0) smallThing.face?.(eye, y);
        else onMini(eye, y, () => lined(() => thing2?.face?.(0, 0, 14), line));
      }
    };
  };
  var miniLegs = (x, stride = 0) => {
    if (paint.isCoarse) [1, 9].forEach((q, i) => r(x + q, 45, 4, stride === i + 1 ? 1 : 3, CLAY));
    else [2, 9].forEach((q, i) => r(x + q, 45, 3, stride === i + 1 ? 2 : 3, CLAY));
  };
  var ownHat = (x, top, color) => {
    r(x + 4, top - 4, 4, 2, color);
    if (paint.isCoarse) r(x, top - 2, 12, 4, color);
    else r(x + 2, top - 2, 8, 2, color);
  };

  // src/art/spent.ts
  var SPENT = {
    id: "spent",
    title: "Out of usage",
    when: "While your account has no usage left",
    turns: [
      // Each has a moment at which nothing moves, for its picture in the window.
      { id: "slump", name: "Asleep on his keyboard", still: 62 },
      { id: "nightcap", name: "Nightcap and cocoa", still: 20 },
      { id: "bar", name: "At the bar", isExtra: true, still: 116, isInApp: true }
    ]
  };
  var GLYPHS = {
    0: [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    1: [".##.", "###.", ".##.", ".##.", ".##.", ".##.", "####"],
    2: [".##.", "#..#", "...#", "..#.", ".#..", "#...", "####"],
    3: ["###.", "...#", "...#", ".##.", "...#", "...#", "###."],
    4: ["#..#", "#..#", "#..#", "####", "...#", "...#", "...#"],
    5: ["####", "#...", "###.", "...#", "...#", "#..#", ".##."],
    6: [".##.", "#...", "#...", "###.", "#..#", "#..#", ".##."],
    7: ["####", "...#", "...#", "..#.", "..#.", ".#..", ".#.."],
    8: [".##.", "#..#", "#..#", ".##.", "#..#", "#..#", ".##."],
    9: [".##.", "#..#", "#..#", ".###", "...#", "...#", ".##."],
    ":": [".", ".", ".", "#", ".", "#", "."],
    A: [".##.", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    D: ["###.", "#..#", "#..#", "#..#", "#..#", "#..#", "###."],
    E: ["####", "#...", "#...", "###.", "#...", "#...", "####"],
    F: ["####", "#...", "#...", "###.", "#...", "#...", "#..."],
    H: ["#..#", "#..#", "#..#", "####", "#..#", "#..#", "#..#"],
    I: ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
    M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
    N: ["#..#", "##.#", "##.#", "#.##", "#.##", "#..#", "#..#"],
    O: [".##.", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    R: ["###.", "#..#", "#..#", "###.", "#.#.", "#..#", "#..#"],
    S: [".###", "#...", "#...", ".##.", "...#", "...#", "###."],
    T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    U: ["#..#", "#..#", "#..#", "#..#", "#..#", "#..#", ".##."],
    W: ["#...#", "#...#", "#...#", "#.#.#", "#.#.#", "##.##", "#...#"]
  };
  var piecesOf2 = (rows) => {
    const [wide, high] = [rows[0]?.length ?? 0, rows.length];
    const all2 = [];
    times(high, (y) => times(wide, (x) => times(high - y, (h) => times(wide - x, (w) => {
      if (rows.slice(y, y + h + 1).every((row2) => !row2.slice(x, x + w + 1).includes("."))) all2.push([x, y, w + 1, h + 1]);
    }))));
    const left = new Set(rows.flatMap((row2, y) => [...row2.matchAll(/#/g)].map(({ index }) => y * wide + index)));
    const its = ([x, y, w, h]) => [...left].filter((dot2) => dot2 % wide >= x && dot2 % wide < x + w && dot2 >= y * wide && dot2 < (y + h) * wide);
    const pieces = [];
    while (left.size > 0) {
      const best = all2.reduce((one, other2) => its(other2).length > its(one).length ? other2 : one);
      its(best).forEach((dot2) => left.delete(dot2));
      pieces.push(best);
    }
    return pieces;
  };
  var known = /* @__PURE__ */ new Map();
  var glyphOf = (letter2) => {
    const rows = GLYPHS[letter2] ?? [];
    const one = known.get(letter2) ?? { wide: rows[0]?.length ?? 0, pieces: piecesOf2(rows) };
    known.set(letter2, one);
    return one;
  };
  var TIME_WIDE = 21;
  var timeAt = (x, y, text, color) => {
    const glyphs = [...text].map(glyphOf);
    let left = x + Math.floor((TIME_WIDE - glyphs.reduce((sum, { wide }) => sum + wide + 1, -1)) / 2);
    glyphs.forEach(({ wide, pieces }) => {
      pieces.forEach(([a, b, w, h]) => put(left + a, y + b, w, h, color));
      left += wide + 1;
    });
  };
  var isTwelve = () => {
    try {
      return new Intl.DateTimeFormat(void 0, { hour: "numeric" }).resolvedOptions().hour12 === true;
    } catch {
      return false;
    }
  };
  var DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
  var HOUR = 36e5;
  var untilText = (until, now, isTwelve2) => {
    const when = new Date(until);
    const left = until - now;
    if (left > 6 * 24 * HOUR) return `${Math.ceil(left / (24 * HOUR))}D`;
    if (left > 20 * HOUR) return DAYS[when.getDay()] ?? "";
    const hour = isTwelve2 ? when.getHours() % 12 || 12 : when.getHours();
    return `${hour}:${String(when.getMinutes()).padStart(2, "0")}`;
  };
  var CLOCK = { wide: 25, tall: 12 };
  var RINGS = 8;
  var RINGS_EVERY = 13;
  var QUIET = RINGS_EVERY + RINGS;
  var isRinging = (rung) => rung !== void 0 && rung < QUIET && rung % RINGS_EVERY < RINGS;
  var DIM = "#3a4742";
  var clock = ({ text, gone, up, rung }, x = 58) => {
    const { wide, tall } = CLOCK;
    const high = Math.round(tall * up);
    if (high <= 0) return;
    const rings = isRinging(rung);
    const beat = Math.floor((rung ?? 0) * 1.5) % 2;
    const [left, top] = [x + (rings ? beat / 2 : 0), 48 - high];
    const long = Math.round(TIME_WIDE * gone);
    if (paint.isCoarse) {
      r(x + 2, top - 4, 4, 4, LINE);
      r(x + 18, top - 4, 4, 4, LINE);
      r(x, top, 24, tall, PALE);
      r(x + 2, top + 4, 20, 4, INK);
      return r(x + 2, top + 4, Math.max(2, 20 * gone & ~1), 4, GOLD);
    }
    ;
    [4, wide - 8].forEach((q, i) => put(left + q, top - 1 - (rings && beat === i ? 0.5 : 0), 4, 1.5, GRAY));
    put(left, top, wide, tall, GRAY);
    put(left + 1, top + 1, wide - 2, tall - 2, INK);
    timeAt(left + 2, top + 2, text, PALE);
    put(left + 2, top + 10, TIME_WIDE, 1, DIM);
    if (long > 0) put(left + 2, top + 10, long, 1, GOLD);
    if (!rings) return;
    const u = (rung ?? 0) % RINGS_EVERY / RINGS;
    [2, 5, wide - 6, wide - 3].forEach((q, i) => put(x + q + half(i % 2 === 0 ? -u : u), top - 4 - half(2 * u), 1, 2, LINE));
  };

  // src/art/bar.ts
  var WOOD = "#8f5d3b";
  var LIGHT_WOOD = "#cfa468";
  var BAR = 40;
  var BAR_WIDE = 71;
  var lowered = (down, draw2) => {
    const { drop } = paint;
    paint.drop += down;
    draw2();
    paint.drop = drop;
  };
  var popUp = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
  var ALL_THERE = 24;
  var LEAVES_BAR = 34;
  var LEAVES_IN = 44;
  var TOASTED = 25;
  var upBy = ({ t, rung = 0, leaving = 0 }, from, goes = LEAVES_BAR) => t < from ? 0 : popUp(Math.min(1, (t - from) / 5)) * (1 - ease(rung, goes, goes + 6)) * (1 - ease(leaving, 0, 0.7));
  var cocktail = (drink, wide) => (x, y) => {
    const deep = (wide - 1) / 2;
    times(deep, (j) => {
      r(x - deep + j, y - deep - 3 + j, wide - j * 2, 1, PALE);
      r(x - deep + j + 1, y - deep - 3 + j, wide - j * 2 - 2, 1, drink);
    });
    r(x, y - 3, 1, 2, PALE);
    r(x - 1, y - 1, 3, 1, PALE);
  };
  var umbrella = (x, y, color) => {
    put(x + 2, y - 9, 0.5, 3, WOOD);
    r(x, y - 9, 5, 1, color);
    r(x + 1, y - 10, 3, 1, color);
  };
  var beer = (x, y) => {
    edge(x - 2, y - 6, 4, 2);
    r(x + 2, y - 4, 1, 3, LINE);
    r(x - 2, y - 4, 4, 4, GOLD);
    r(x - 2, y - 6, 4, 2, PAPER);
  };
  var guest = ({ x, look, hat: hat3, ex, isShut: isShut2, isHappy, lift: lift2 }) => {
    const on = worn(look);
    const top = 33;
    const hem = top + 9;
    [2, 9].forEach((q) => r(x + q, hem - 1, 3, 3, CLAY));
    [[0, 0, 0], [12, 13, lift2]].forEach(([dx, sleeve3, up]) => {
      r(x + dx, top + 4 - up, 2, 2, CLAY);
      on?.arm(x + sleeve3, top + 4 - Math.round(up), dx > 0);
      on?.side(x + sleeve3, top + 6 - Math.round(up), top + 5, dx > 0);
    });
    miniCloud(x + 1, top, hem - top);
    if (on === void 0) ownHat(x + 1, top, hat3);
    else on.body(x + 1, top, hem);
    on?.face(x + 3 + ex, top + 2);
    [3, 10].forEach((q) => {
      const eye = x + q + ex;
      if (isHappy) [-1, 0, 1].forEach((dx) => r(eye + dx, top + 2 + Math.abs(dx), 1, 1, INK));
      else if (isShut2) r(eye - (ex > 0 ? 1 : 0), top + 3, 2, 1, INK);
      else r(eye, top + 2, 1, 2, INK);
    });
  };
  var ROUND = 240;
  var SIPS = [[8, 22], [32, 44], [54, 66]];
  var SIPS_END = 72;
  var inRound = (t) => t < ALL_THERE ? -1 : (t - ALL_THERE) % ROUND;
  var isAtDrinks = (t) => t < ALL_THERE || inRound(t) < SIPS_END;
  var STILL_BAR = ALL_THERE + SIPS_END + 20;
  var atTheBar = (moment, [first, second], shown) => {
    const { t, rung = 0, leaving = 0 } = moment;
    const p = inRound(t);
    const w = 1 - ease(leaving, 0, 1);
    const sip = (i) => during(p, SIPS[i]?.[0] ?? 0, SIPS[i]?.[1] ?? 1) * w * (1 - ease(rung, 0, 5));
    const cheers = during(rung, 6, 24, 4) * w;
    const [his, its, other2] = [sip(0), sip(1), sip(2)];
    const isHappy = cheers > 0.3;
    paint.into = w;
    him2({ look: his > 0.6 ? "shut" : isHappy ? "happy" : "open", ex: isIn(p, 34, 46) ? -2 : isIn(p, 56, 68) ? 2 : 0, right: Math.max(his, 4 * cheers) });
    paint.into = 1;
    [[-9, first, GOLD, its, 10], [43, second, GREEN, other2, 14]].forEach(([x, look, hat3, sips, from], i) => {
      const up2 = upBy(moment, from, LEAVES_BAR + 2 + i * 2);
      if (up2 <= 0) return;
      lowered(26 * (1 - up2), () => {
        r(x + 1, 44, 12, 4, LIGHT_WOOD);
        r(x + 1, 45, 12, 1, WOOD);
        guest({ x, look, hat: hat3, lift: Math.max(sips, 3 * cheers), isShut: sips > 0.6 || isIn(p, 20 + i * 27, 22 + i * 27), isHappy, ex: isIn(p, 10, 30) ? i === 0 ? 1 : -1 : 0 });
      });
    });
    const up = upBy(moment, 2);
    if (up <= 0) return;
    lowered(26 * (1 - up), () => {
      r(-12, BAR, BAR_WIDE, 1, LIGHT_WOOD);
      r(-12, BAR + 1, BAR_WIDE, 2, WOOD);
      [-10, 55].forEach((x) => r(x, BAR + 3, 2, 5, WOOD));
      const glass = (draw2, rests, mouth, sips, high) => draw2(Math.round(rests + (mouth - rests) * sips), Math.round(BAR - high * sips - 4 * cheers));
      glass((x, y) => {
        cocktail("#ee8fb4", 9)(x, y);
        umbrella(x, y, MINT);
        hand(x - 2, y - 3);
      }, 39, 25, his, 1);
      glass((x, y) => {
        beer(x, y);
        r(x + 1, y - 3, 2, 2, HAND);
      }, 5, -1, its, 0);
      glass((x, y) => {
        cocktail(BLUE, 5)(x, y);
        r(x + 1, y - 2, 2, 2, HAND);
      }, 56, 50, other2, 0);
    });
    if (shown !== void 0) board(shown, rung);
  };
  var board = ({ text, gone, up }, rung) => {
    const high = Math.min(up, 1 - ease(rung, LEAVES_BAR, LEAVES_BAR + 6));
    if (high <= 0) return;
    lowered(20 * (1 - high), () => {
      ;
      [61, 80].forEach((x) => r(x, 45, 2, 3, WOOD));
      r(59, 33, 25, 13, WOOD);
      r(60, 34, 23, 11, INK);
      timeAt(61, 35, text, PAPER);
      r(61, 43, TIME_WIDE, 1, DIM);
      if (gone > 0) r(61, 43, TIME_WIDE * gone, 1, GOLD);
    });
  };

  // src/art/cases.ts
  var BLACK = "#0c1930";
  var TERM_GREEN = "#60e5dd";
  var TERM_GRAY = "#94add5";
  var DIM2 = "#2f4468";
  var sign = (x, y, rows, color) => rows.forEach((row2, j) => {
    for (const run of row2.matchAll(/#+/g)) put(x + run.index, y + j, run[0].length, 1, color);
  });
  var CROSS = ["##..##", ".####.", "..##..", ".####.", "##..##"];
  var TICK = [".......##", "......##.", "##...##..", ".##.##...", "..###....", "...#....."];
  var FAN = [[0, 2.4], [5, 7.4], [9.6, 12], [14.2, 16.6]].map(([near2, far]) => {
    const runs = [];
    for (let y = -17; y <= 2; y++) {
      let from;
      for (let x = -14; x <= 14; x++) {
        const [a, b] = [x + 0.5, y + 0.5];
        const d = Math.hypot(a, b);
        const isOn = d >= near2 && d < far && (near2 === 0 || Math.abs(a) <= -b + 0.5);
        if (isOn) from ??= x;
        else if (from !== void 0) {
          runs.push([from, y, x - from]);
          from = void 0;
        }
      }
    }
    return runs;
  });
  var TRY = 35;
  var GOES_OUT = 18;
  var THROUGH = 1e6;
  var FULL = 12;
  var levelAt = (t) => {
    if (t >= THROUGH) return Math.min(4, 2 + Math.floor((t - THROUGH) / 3));
    const p = t % TRY;
    return p < 3 ? 1 : p < 9 ? 2 : p < GOES_OUT ? 3 : 1;
  };
  var signal = (x, y, w, h, t) => {
    r(x, y, w, h, INK);
    const [cx, cy] = [x + w / 2, y + Math.round(h / 2) + 7];
    FAN.forEach((runs, i) => runs.forEach(([a, b, c]) => r(cx + a, cy + b, c, 1, i < levelAt(t) ? BLUE : DIM2)));
    if (t < THROUGH) [[0, 0], [4, 0], [2, 2], [0, 4], [4, 4]].forEach(([a = 0, b = 0]) => r(cx + 7 + a, cy - 3 + b, 2, 2, RED));
  };
  var signalRest = (t) => t >= THROUGH ? THROUGH + FULL : Math.max(t, t - t % TRY + GOES_OUT);
  var LEANS = [18, 30];
  var SHRUGS = [53, 62];
  var isPeering = (t) => isIn(t % (4 * TRY), ...LEANS);
  var isAsking = (t) => isIn(t % (4 * TRY), ...SHRUGS);
  var trying = (t, screen, leaving) => ({
    lean: 2 * during(t % (4 * TRY), ...LEANS, 3) * (1 - leaving),
    shrug: 4 * during(t % (4 * TRY), ...SHRUGS, 2) * (1 - leaving),
    ex: isAsking(t) ? -1 : screen >= THROUGH ? 0 : 2,
    look: screen >= THROUGH + 8 ? "happy" : "open"
  });
  var SHAKES = 45;
  var STOPS_SHAKING = 8;
  var EACH_WAY = 19;
  var shakeAt = (t) => -Math.sin(t / EACH_WAY * Math.PI * 2) * ease(t, 0, 5) * (1 - 0.35 * ease(t, 10, 26)) * (1 - ease(t, SHAKES - 13, SHAKES));
  var shaking = (turned, isAtDesk) => paint.isCoarse ? { lean: 0, ex: Math.round(isAtDesk ? 4 * Math.min(0, turned) : 2 * turned) } : { lean: 1.2 * turned, ex: Math.round(2.6 * turned - (isAtDesk ? 1.2 * Math.abs(turned) : 0)) };
  var goesOff = (x, y, w, h, u) => {
    if (u >= 1) return r(x, y, w, h, INK);
    const shut = Math.round((h / 2 - 1) * Math.min(1, u * 1.4));
    r(x, y, w, shut, INK);
    r(x, y + h - shut, w, shut, INK);
    if (u <= 0.7) return;
    r(x, y + h / 2 - 1, w, 2, INK);
    r(x + w / 2 - 24 * (1 - u), y + h / 2 - 1, 48 * (1 - u), 1, PALE);
  };
  var nightcap = (y, on) => {
    if (on <= 0 || dressed.hasNightcap === true) return;
    nightcapOn(12, y - Math.round(34 * (1 - ease(on, 0, 1))));
    dressed.over?.();
  };
  var NIGHT = 240;
  var SIPS2 = [40, 54];
  var NODS = [120, 136, 141, 143];
  var WIDE_AWAKE = 150;
  var isStirring = (t) => isIn(t % NIGHT, ...SIPS2) || isIn(t % NIGHT, NODS[0], NODS[3]);
  var goodnight = (t, comes2, cocoa, leaving, isWoken = false) => {
    const cap = dressed.hasNightcap === true ? 1 : comes2;
    const p = t % NIGHT;
    const has = ease(cocoa, 0, 1);
    const sip = during(p, ...SIPS2, 5) * (1 - leaving);
    const nod = (ease(p, NODS[0], NODS[1]) - ease(p, NODS[2], NODS[3])) * (1 - leaving);
    const isSettling = leaving === 0 && cocoa > 0 && cocoa < 0.5;
    const squash2 = (isSettling ? 1 : 0) + 2.4 * nod;
    const isAwake = isWoken || cap < 1 || cocoa < 0.5 || leaving > 0 || isIn(p, NODS[3] - 1, WIDE_AWAKE);
    const isShut2 = sip > 0.7 || nod > 0.6;
    him2({ squash: squash2, right: sip - has, look: isShut2 ? "shut" : isAwake ? "open" : "none", ey: cap < 1 ? -2 * (1 - ease(cap, 0, 1)) : 0 });
    const y = 28 + Math.round(squash2);
    if (!isShut2 && !isAwake && clicked.him?.(16, y + 4, 14) !== true) {
      dressed.face?.(16, y + 4, 14);
      [16, 30].forEach((x) => paint.isBlinking ? r(x - 1, y + 6, 4, 1, INK) : r(x, y + 6, 2, 2, INK));
    }
    nightcap(y, cap);
    if (has <= 0) return;
    const [a, b] = [38 - sip * 14, 48 - has * 13 - sip + nod];
    mug(a, b, t);
    hand(a + 5, b + 1);
  };
  var isGesturing = (scene2, t) => scene2 === "stuck" ? isPeering(t) || isAsking(t) : scene2 === "spent" && isStirring(t);
  var GIVES_OUT = 21.5;
  var NOTICED = [5, 20];
  var gaveOut = (u, hasFailed, hat3, isBlinking, worn2) => {
    const nudge = isIn(u, 5.5, 7) || isIn(u, 8.5, 10) ? 1 : 0;
    const shrug = during(u, 11.5, 18, 2);
    const isReaching = isIn(u, 4, 11);
    const top = 37 + Math.round(u < 1.5 ? -1 : -shrug);
    const lid = Math.round(13 - 12 * ease(u, 17.5, 21));
    if (paint.isCoarse) {
      r(17 + nudge, 45 - lid, 16, lid + 3, lid === 13 && hasFailed ? RED : GRAY);
      if (lid > 3) r(19 + nudge, 47 - lid, 12, lid - 3, BLACK);
      if (lid === 13 && hasFailed && !paint.isCoarsest) [[22, 36], [26, 36], [24, 38], [22, 40], [26, 40]].forEach(([x = 0, y = 0]) => r(x + 1 + nudge, y, 2, 2, RED));
    } else {
      r(17 + nudge, 45 - lid, 16, lid, GRAY);
      if (lid > 2) r(18 + nudge, 46 - lid, 14, lid - 2, BLACK);
      if (lid === 13 && hasFailed) sign(22 + nudge, 36, CROSS, RED);
      r(14 + nudge, 45, 20, 2, PALE);
      r(14 + nudge, 47, 20, 1, GRAY);
    }
    if (hasFailed) [1, 4].forEach((from, i) => {
      const v = (u - from) / 9;
      const size = v > 0.6 ? 1 : 2;
      if (v > 0 && v < 1) r(27 + i * 2 + Math.sin(v * 5) * 1.5, 30 - v * 9, size, size, LINE);
    });
    miniLegs(nudge);
    [
      [0, top + 4 - 3 * shrug],
      [12, top + 4 - (isReaching ? 3 : 3 * shrug)]
    ].forEach(([x = 0, y = 0]) => {
      r(x + nudge, y, 2, 2, CLAY);
      worn2?.arm((x > 0 ? 13 : 0) + nudge, Math.round(y), x > 0);
      worn2?.side((x > 0 ? 13 : 0) + nudge, Math.round(y) + 2, top + 5, x > 0);
    });
    miniCloud(1 + nudge, top, 46 - top);
    if (worn2 === void 0) ownHat(1 + nudge, top, hat3);
    worn2?.body(1 + nudge, top, 46);
    if (u < 11) {
      const [x, y] = isReaching ? [14, 38] : [13, 41];
      r(x + nudge, y, 2, 2, HAND);
      worn2?.arm(x + nudge, y, true);
    }
    const ex = u < 11 ? 1 : 0;
    worn2?.face(3 + ex + nudge, top + 2);
    miniEyes().map((q) => paint.isCoarse ? q - ex : q - 1).forEach((q) => shrug > 0.5 || isBlinking ? r(q + ex - (ex > 0 ? 1 : 0) + nudge, top + 3, 2, 1, INK) : r(q + ex + nudge, top + 2, 1, 2, INK));
  };
  var callDrops = (x, y, w, h, hasFailed) => {
    r(x, y, w, h, BLACK);
    if (hasFailed) sign(x + Math.floor(w / 2) - 3, y + Math.floor(h / 2) - 3, CROSS, RED);
  };
  var showsEnd = (how) => how === "stopped" ? 6 : 11;
  var leftOn = ({ t, drop, over, how }) => {
    const { drop: his, isCoarse } = paint;
    paint.drop = drop;
    r(63, 23, 21, 17, GRAY);
    r(64, 24, 19, isCoarse ? 14 : 15, BLACK);
    r(71, 40, 5, 5, GRAY);
    r(67, 45, 13, 3, PALE);
    if (over === void 0 && isCoarse) {
      r(66, 26, 2, 2, TERM_GREEN);
      r(70, 26, 8, 2, PAPER);
      const last2 = Math.floor(t / 13);
      times(2, (j) => {
        const long = pick([12, 7, 10, 14, 6, 11, 8], last2 + j);
        r(66, 30 + j * 4, j === 1 ? Math.min(long, t % 13 * 1.6) : long, 2, (last2 + j) % 4 === 0 ? GOLD : TERM_GRAY);
      });
    } else if (over === void 0) {
      r(66, 26, 1, 1, TERM_GREEN);
      r(67, 27, 1, 1, TERM_GREEN);
      r(66, 28, 1, 1, TERM_GREEN);
      r(69, 27, 4, 1, PAPER);
      r(74, 27, 6, 1, PAPER);
      const last2 = Math.floor(t / 13);
      times(3, (j) => {
        const long = pick([12, 7, 10, 14, 6, 11, 8], last2 + j);
        const typed = j === 2 ? Math.min(long, t % 13 * 1.6) : long;
        r(66, 30 + j * 3, typed, 1, (last2 + j) % 4 === 0 ? GOLD : TERM_GRAY);
        if (j === 2) r(67 + typed, 29 + j * 3, 1, 2, TERM_GREEN);
      });
    } else if (how === "completed") sign(69, 29, TICK.map((row2) => row2.slice(0, Math.ceil(over * 4))), TERM_GREEN);
    else if (how === "failed") sign(70, 29, CROSS, RED);
    paint.drop = his;
  };
  var mix = (a, b, p) => a + (b - a) * p;
  var half2 = (n) => Math.round(n * 2) / 2;
  var bump = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var soft = (x, y, w, h, color) => put(half2(x), half2(y), half2(x + w) - half2(x), half2(y + h) - half2(y), color);
  var through = (v, from, to) => {
    const i = Math.max(1, from.findIndex((at2, j) => j === from.length - 1 || j > 0 && v <= at2));
    const [a = 0, b = 1, c = 0, d = 1] = [from[i - 1], from[i], to[i - 1], to[i]];
    return mix(c, d, (v - a) / (b - a));
  };
  var bend = (draw2, cuts, toX, toY) => drawnBy(draw2).forEach(([x, y, w, h, color]) => {
    const edges = [x, ...w > 7 ? cuts.filter((at2) => at2 > x + 0.01 && at2 < x + w - 0.01) : [], x + w];
    let last2;
    const lay2 = () => {
      if (last2 !== void 0) put(last2[0], last2[1], last2[2] - last2[0], last2[3] - last2[1], color);
    };
    edges.slice(1).forEach((to, i) => {
      const from = edges[i] ?? to;
      const middle = (from + to) / 2;
      const left = half2(toX(from));
      const right = Math.max(left + 0.5, half2(toX(to)));
      const top = half2(toY(y, middle));
      const bottom = Math.max(top + 0.5, half2(toY(y + h, middle)));
      if (last2 !== void 0 && last2[1] === top && last2[3] === bottom) last2[2] = right;
      else {
        lay2();
        last2 = [left, top, right, bottom];
      }
    });
    lay2();
  });
  var LID = { left: 4, top: 0, wide: 40, tall: 19 };
  var SCREEN = { left: 6, top: 2, wide: 36, tall: 15 };
  var LAPTOP_HEIGHT = 26;
  var HOLLOW = 1.5;
  var seatOn = (flat) => mix(24, 37, flat);
  var softLaptop = (flat, dent, drop, page3) => {
    const most = Math.max(0, Math.min(1, flat));
    const seat = seatOn(flat) + drop;
    const wide = mix(20, 26, flat);
    const base = mix(23, 28, flat);
    const low = 48 - mix(5, 4, most) + drop;
    soft(24 - base, low, base * 2, 3, PALE);
    soft(24 - base, 48 + drop - mix(2, 1.5, most), base * 2, 4, GRAY);
    times(11, (i) => soft(24 + (i - 5) * (base - 3) / 5 - 1, low + 1, 2, 1, GRAY));
    const was = [4, 6, 42, 44];
    const is = [24 - wide, 26 - wide, 22 + wide, 24 + wide];
    const toX = (x) => through(x, was, is);
    const cuts = [wide - 1, 17, 15, 13, -13, -15, -17, 1 - wide].map((a) => through(24 - a, is, was));
    const riseAt = (x) => {
      const a = Math.abs(toX(x) - 24);
      return a < 13 ? 0 : a < 15 ? 0.3 : a < 17 ? 0.7 : 1;
    };
    const edge2 = mix(2, 1.5, most);
    const toY = (y, top) => through(y, [0, 2, 17, 19], [top, top + edge2, low - edge2, low]);
    bend(() => {
      r(LID.left, LID.top, LID.wide, LID.tall, GRAY);
      r(SCREEN.left, SCREEN.top, SCREEN.wide, SCREEN.tall, BLACK);
    }, cuts, toX, (y, x) => toY(y, seat - dent * riseAt(x) + (Math.abs(toX(x) - 24) > wide - 1 ? 1 : 0)));
    const give = dent * ease(flat, 0.05, 0.6);
    bend(page3, cuts, toX, (y, x) => toY(y, Math.max(seat, seatOn(0) + drop) - give * riseAt(x)));
  };
  var perched = (top, sit, air, look, ex, ey, arms, give) => {
    const { drop } = paint;
    paint.drop = drop + top - 48 - air;
    if (sit < 1) him2({ look, ex, ey, left: arms, right: arms, squash: give });
    else {
      const down = Math.round(sit) + give;
      stub(8, 36 + down - arms);
      stub(35, 36 + down - arms, true);
      body(12, 28 + down, 20 - down);
      r(14, 47, 5, 2, HAND);
      r(29, 47, 5, 2, HAND);
      eyes(16 + ex, 32 + down + ey, look, 14);
    }
    paint.drop = drop;
  };
  var ROUND2 = 45;
  var LANDS2 = 10;
  var SPRINGS = [15, 21];
  var SLIDES = [23, 35];
  var RESTS = 36;
  var sitsStill = (p) => p >= RESTS;
  var canLookUp = (p) => p >= SLIDES[0] + 1 && p <= RESTS - 1;
  var canGetOff = (p) => p < 1.5 || p >= LANDS2 && p <= SPRINGS[0] || p >= SPRINGS[1];
  var LAST_PRESS = SLIDES[0];
  var belt = (draw2, dx) => drawnBy(draw2).forEach(([x, y, w, h, color]) => {
    const left = Math.max(SCREEN.left, x + half2(dx));
    const right = Math.min(SCREEN.left + SCREEN.wide, x + half2(dx) + w);
    if (right > left) put(left, y, right - left, h, color);
  });
  var batches = ({ n, p, isLast }, line) => {
    const [from, room] = [SCREEN.left + 2, SCREEN.wide - 4];
    const middle = SCREEN.top + SCREEN.tall / 2;
    const across = SCREEN.wide + 4;
    const batch = (which, pressed) => () => times(4, (j) => drawnBy(() => line(which, j, from, room)).forEach(([x, y, w, h, color]) => put(x, mix(SCREEN.top + 1 + j * 3.5 + y, middle, 0.92 * pressed), w, h, color)));
    if (p < LANDS2) return belt(batch(n, ease(p, 8.5, 10.5)), 0);
    const gone = isLast === true ? 0 : ease(p, ...SLIDES);
    const settled = ease(p, ...SPRINGS);
    const [long, thick] = [mix(room, 14, settled), mix(6, 2, settled)];
    belt(() => put(half2(from + (room - long) / 2), middle - thick / 2, half2(long), thick, CLAY), -across * gone);
    if (gone > 0) belt(batch(n + 1, 0), across * (1 - gone));
  };
  var compacting = (press2, line, isCalled) => {
    const { p, up, sat, isLast = false, isGlad = false, isLeaving = false } = press2;
    const isOn = up >= 1 && !isLeaving;
    const u = (p - 1.5) / 7;
    const arc3 = isOn && u > 0 && u < 1 ? 22 * u * (1 - u) : 0;
    const air = Math.max(0, arc3 - 3);
    const free = Math.min(1, air / 2);
    const settling = isLeaving ? 0 : 0.12 * bump(up, 0.6, 1) + 0.1 * bump(sat, 0, 1);
    const [upFrom, upTo] = SPRINGS;
    const flat = settling + (ease(p, 7.5, 10.5) + 0.06 * bump(p, 10, 13)) * (1 - ease(p, upFrom, upTo)) - 0.06 * bump(p, upTo - 1.5, upTo + 4) - 0.04 * free;
    const drop = LAPTOP_HEIGHT * (1 - ease(up, 0, 1));
    if (up > 0) softLaptop(flat, mix(HOLLOW, 4, Math.max(0, Math.min(1, flat))) * (1 - free), drop, () => batches(press2, line));
    const isBreath = isOn && !isLast && (isIn(p, 24, 27.5) || isIn(p, 31, 34.5));
    const isSmiling = isGlad && isLast && p > upFrom + 1;
    const [ex, ey] = isCalled ? [-3, 0] : !isLeaving && !isOn ? [0, 3] : isLeaving || isLast ? [0, 0] : [isIn(p, 25, 30.5) ? -3 : 0, isIn(p, 18, RESTS) ? 2 : 0];
    const arms = arc3 > 2 || !isLeaving && isIn(up, 0.3, 1) ? 2 : 0;
    const give = isBreath || isOn && sat >= 1 && p < 1.5 && p > 0 ? 1 : 0;
    perched(Math.min(48, seatOn(flat) + drop), 3 * ease(sat, 0, 1) - Math.min(3, arc3), air, isSmiling ? "happy" : isOn && isIn(p, 7.5, upFrom + 1) ? "shut" : "open", ex, ey, arms, give);
  };

  // src/art/mail.ts
  var isIn2 = (t, from, to) => t >= from && t < to;
  var mix2 = (from, to, p) => from + (to - from) * p;
  var during2 = (t, from, to, soft2) => ease(t, from, from + soft2) - ease(t, to - soft2, to);
  var isNodding = (t, from) => isIn2(t, from, from + 1.3) || isIn2(t, from + 2.6, from + 3.9);
  var WALL = "#223759";
  var half3 = (n) => Math.round(n * 2) / 2;
  var picture2 = (x, y, rows, inks) => rows.forEach((row2, j) => {
    for (const run of row2.matchAll(/([^.])\1*/g)) put(half3(x) + run.index, half3(y) + j, run[0].length, 1, inks[run[1] ?? ""] ?? INK);
  });
  var LEVEL = ["........##", ".....####.", "..#######.", "########..", "..lllllll.", ".....llll.", "........ll"];
  var CLIMB = ["##........", ".####.....", ".l######..", "..l#######", "..ll####..", "..llll....", "...ll.....", "...ll.....", "....l....."];
  var DIVE = ["....#.....", "...##.....", "...##.....", "..####....", "..####ll..", "..##llllll", ".###llll..", ".####.....", "##........"];
  var plane = (x, y, rows) => {
    rows.forEach((row2, j) => {
      for (const run of row2.matchAll(/[^.]+/g)) edge(half3(x) + run.index, half3(y) + j, run[0].length, 1);
    });
    picture2(x, y, rows, { "#": PAPER, l: LINE });
  };
  var LETS_GO = 4;
  var fliesFor = (place) => 7.5 + place * 1.2;
  var landsAt = ({ flies }) => LETS_GO + flies;
  var opensAt = (one) => landsAt(one) + (one.isDiving ? 2 : 1.5);
  var thrownFrom = ({ stub: [x, y] }, isRight) => [x + (isRight ? 8 : 0) - 9, y - 5];
  var flying = (one, place, room) => {
    const { t, from, isDiving, fallen = 0 } = one;
    const his = room * HELPER_WIDTH + LEFT;
    const start = [his + from[0], from[1]];
    const its = (room - 1 - place) * HELPER_WIDTH;
    const end = isDiving ? [its + INSET + 12, 50] : [its + INSET + 19, 25];
    const down = HEIGHT * fallen ** 2;
    if (t < LETS_GO) return plane(start[0] + ease(t, 2.6, 3.4), mix2(HEIGHT, start[1], ease(t, 0, 2.6)) + down, LEVEL);
    if (t >= landsAt(one)) return isDiving ? void 0 : plane(end[0], end[1] + down, LEVEL);
    const far = start[0] - end[0];
    const bend2 = Math.min(far / 2, 26);
    const drop = isDiving ? 24 : bend2;
    const spot = (p) => {
      const gone = p * far;
      const lift2 = 15 * ease(gone, 0, bend2) * ease(far - gone, 0, drop);
      return [start[0] - gone + (1 - ease(p, 0, 0.1)), start[1] + (end[1] - start[1]) * (far > 60 ? ease(gone, far - drop, far) : p) - lift2];
    };
    const s = (t - LETS_GO) / one.flies;
    const [x, y] = spot(s);
    const slope = (spot(Math.min(1, s + 0.06))[1] - y) / (0.06 * far);
    plane(x, Math.max(0.5, y) + down, fallen > 0 || slope > 0.7 ? DIVE : slope < -0.7 ? CLIMB : LEVEL);
  };
  var READS = { page: 13, face: 14, nod: 6 };
  var READING_STILL = 5;
  var PUTS_AWAY = 9.5;
  var isHolding = ({ how, t }) => how === "page" && isIn2(t, 0, 12);
  var attends = ({ how, t }) => ({
    ey: how !== "page" ? 0 : t < 1 ? -1 : isIn2(t, 2, 7) ? 1 : 0,
    isNodding: how === "page" ? isIn2(t, 7, 8.2) || isIn2(t, 9.4, 10.6) : isNodding(t, how === "face" ? 6 : 1)
  });
  var holdsAt = ({ t }) => 41 - 3 * ease(t, 0, 1) * (1 - ease(t, PUTS_AWAY, 12));
  var heldPage = ({ t }) => {
    const open = ease(t, 0, 2);
    const high = Math.round(4 + 7 * open);
    const x = half3(19 - 5 * open);
    const y = half3(27 + 2 * open + 18 * ease(t, PUTS_AWAY, 12));
    edge(x, y, 10, high);
    put(x, y, 10, high, PAPER);
    if (open > 0.6) times(3, (i) => put(x + 2, y + 2 + i * 2.5, i === 2 ? 4 : 6, 1, LINE));
  };
  var hisFace = (x, y, { t }, frame2) => {
    const top = y + Math.round(11 * ease(t, 12, READS.face));
    within(x, top, x + 14, y + Math.round(11 * ease(t, 0, 1.5)), () => {
      r(x, y, 14, 11, WALL);
      const slide = Math.round(12 * (1 - ease(t, 0.5, 2.5)));
      if (paint.isCoarse) {
        r(x, y, 14, 11, frame2);
        r(x + 1 + slide, y + 3, 12 - slide, 8, CLAY);
        return [3, 9].forEach((q) => r(x + q + slide, y + 7, 2, 2, frame2));
      }
      miniCloud(x + 1 + slide, y + 4, 8);
      r(x + 4 + slide, y + 6, 1, 2, INK);
      r(x + 9 + slide, y + 6, 1, 2, INK);
    });
  };
  var ARRIVES = 11.5;
  var TYPED = 9;
  var PUSHED = 10.5;
  var POPS = 17;
  var TAKEN = 15;
  var SENT = 16.5;
  var GOT = 21.5;
  var isLetter = ({ way }) => LETTER.turns.some(({ id }) => id === way);
  var messageOf = ({ way }) => MESSAGE.turns.find(({ id }) => id === way);
  var isThrown = (show2) => messageOf(show2)?.flies === true;
  var changesHands = ({ isGetting }) => isGetting ? POPS : PUSHED;
  var opens = ({ isGetting }) => isGetting ? GOT : SENT;
  var LEAST_READ = 10;
  var isReading = (show2) => isLetter(show2) && show2.age === opens(show2) && show2.away === void 0;
  var GOES = 5;
  var GONE = 7.7;
  var TUCKS = 3.4;
  var TUCKED = 7;
  var THINKS = 55;
  var THOUGHT = 2;
  var COMES = 4.2;
  var lastsFor = (show2) => messageOf(show2)?.lasts ?? opens(show2) + GONE;
  var stillAt = (show2) => messageOf(show2)?.holds ?? (show2.isGetting ? GOT : LETTER.turns.find(({ id }) => id === show2.way)?.holds ?? 0);
  var holdsWork = (show2) => isThrown(show2) ? 1 - ease(show2.t, lastsFor(show2) - 2, lastsFor(show2)) : show2.isOver === true ? show2.over : 1;
  var placeAt = (place, isRight) => isRight ? { ...place, middle: place.middle + 8, side: [37, place.side[1]] } : place;
  var OUT_OF_SIGHT = HEIGHT;
  var REAL = { "#": PAPER, "-": LINE, l: CLAY };
  var SEEN = { "#": "#a6bddb", "-": "#526e97", l: HAND };
  var LETTERS = [
    ["#########", "#-#####-#", "##-lll-##", "###lll###", "#########", "---------"],
    ["###########", "#-#######-#", "##-#####-##", "###-lll-###", "####lll####", "###########", "-----------"],
    ["#############", "#-#########-#", "##-#######-##", "###-#####-###", "####-lll-####", "#####lll#####", "#############", "-------------"],
    ["###############", "#-###########-#", "##-#########-##", "###--#####--###", "#####-lll-#####", "######lll######", "######lll######", "###############", "---------------"]
  ];
  var NOTE = ["##########", "#------###", "##########", "#----##ll#", "#######ll#", "----------"];
  var letter = (x, y) => {
    edge(half3(x), half3(y), 15, 9);
    picture2(x, y, LETTERS[3], REAL);
  };
  var behind = ([x, y, w, h], draw2) => within(x, y, x + w, y + h, draw2);
  var letterAt = (cx, cy, near2, [x, y, w, h]) => {
    const rows = LETTERS[near2 < 0.2 ? 0 : near2 < 0.5 ? 1 : near2 < 0.8 ? 2 : 3] ?? LETTERS[3];
    const [wide, high] = [rows[0]?.length ?? 0, rows.length];
    const [left, top] = [half3(cx - wide / 2), half3(cy - high / 2)];
    if (near2 >= 0.8) return letter(left, top);
    within(-LEFT, 0, x - 2, HEIGHT, () => {
      edge(left, top, wide, high);
      picture2(left, top, rows, REAL);
    });
    within(x - 2, 0, x + w, y + h, () => picture2(left, top, rows, SEEN));
  };
  var page = (x, y, wide, high) => {
    const [left, top, across, tall] = [half3(x), half3(y), Math.round(wide), Math.round(high)];
    edge(left, top, across, tall);
    put(left, top, across, tall, PAPER);
    put(left, top + tall - 1, across, 1, LINE);
    times(Math.floor((tall - 4) / 3), (i) => put(left + 2, top + 2 + i * 3, across - (i % 2 === 0 ? 6 : 8), 1, LINE));
    if (tall > 9) put(left + across - 6, top + tall - 5, 3, 3, CLAY);
  };
  var SMALL = { wide: 16, body: 11, high: 14 };
  var other = ([gx, gy, , gh], { x, down = 0, ex = 0, ey = 0, look = "open", step: step2 = -1, wave: wave3 = 0, busy = 0 }) => {
    const left = Math.round(gx + x);
    const top = Math.round(gy + gh - SMALL.high + down);
    [2, 11].forEach((q, i) => r(left + q, top + SMALL.body, 3, 3 - (step2 === i ? 1 : 0), HAND));
    if (busy < 1) r(left - 3, top + 5, 3, 3, CLAY);
    if (busy < 2) r(left + SMALL.wide, top + 5 - wave3, 3, 3, CLAY);
    r(left + 5, top, 6, 1, CLAY);
    r(left + 2, top + 1, 12, 1, CLAY);
    r(left, top + 2, SMALL.wide, SMALL.body - 3, CLAY);
    r(left + 2, top + SMALL.body - 1, 12, 1, HAND);
    if (!paint.isCoarse) promptMark(left + 6, top + 7, 0.5);
    [3, 12].forEach((q) => {
      const at2 = left + q + ex;
      if (look === "open") return r(at2, top + 3 + ey, 1, 3, INK);
      if (look === "shut") return r(at2 - 1, top + 4, 3, 1, INK);
      r(at2 - 1, top + 4, 1, 1, INK);
      r(at2, top + 3, 1, 1, INK);
      r(at2 + 1, top + 4, 1, 1, INK);
    });
  };
  var stepping = (u, ...walks) => walks.some(([from, to]) => isIn2(u, from, to)) ? Math.floor(u / 1.2) % 2 : -1;
  var reads = ([gx, gy, , gh], x, down, open) => {
    const top = gy + gh - 7 + down;
    const left = Math.round(gx + x) + 3;
    const fold = Math.round(top + NOTE.length * (1 - open));
    within(gx, 0, WIDTH, fold, () => picture2(left, top, LETTERS[0], SEEN));
    within(gx, fold, WIDTH, HEIGHT, () => picture2(left, top, NOTE, SEEN));
    [1, 13].forEach((q) => r(gx + x + q, top + 1, 2, 2, HAND));
  };
  var middleOf = ([, , w]) => Math.round((w - SMALL.wide) / 2) + 1;
  var asideOf = ([, , w]) => w - SMALL.wide - 5;
  var heldBy = ([gx, gy, , gh], x, down) => [gx + x - 4, gy + gh - 7 + down];
  var ALONG = 12;
  var BACK = 1.2;
  var LOOKS_UP = 11;
  var following = (read, wide, lines) => {
    const page3 = ALONG * lines;
    const p = read % (5 * page3 + 2 * LOOKS_UP);
    const looks = (from) => during2(p, from, from + LOOKS_UP, BACK);
    const up = looks(2 * page3) + looks(5 * page3 + LOOKS_UP);
    const q = p < 2 * page3 ? p : Math.min(5 * page3, Math.max(2 * page3, p - LOOKS_UP));
    const line = Math.floor(q / ALONG) % lines;
    const back = ease(q % ALONG, ALONG - BACK, ALONG);
    return { along: Math.min(wide, Math.floor(q % ALONG / (ALONG - BACK) * (wide + 1))) * (1 - back), down: mix2(line, (line + 1) % lines, back), up };
  };
  var BLINKS = [16, 40, 43, 96, 122, 166];
  var isShut = (read) => BLINKS.some((at2) => isIn2(read % 187, at2, at2 + 2));
  var waiting = (read) => {
    const p = read % 187;
    return { ex: -1, ey: isIn2(p, 64, 78) || isIn2(p, 140, 150) ? 1 : 0, look: isShut(read) ? "shut" : "open", step: stepping(p, [108, 112.8]) };
  };
  var studying = (read, g) => {
    const { along: along2, down, up } = following(read, 2, 2);
    const stays = 1 - ease(g, 0, 1);
    return { ex: mix2(along2 - 1, -2, up) * stays, ey: down * (1 - up) * stays, look: g > 0 ? "happy" : isShut(read) ? "shut" : "open", busy: 2 };
  };
  var watching = (u, from, g) => ({
    // A smile is wider than an open eye, and there is just room for it this far to the side.
    ex: 2 * ease(u, from, from + 1) - ease(g, 0, 0.6) - ease(g, GOES, GONE),
    ey: 0,
    isAside: false,
    look: isIn2(g, 0.6, GONE) ? "happy" : void 0,
    lift: 0
  });
  var says = (g) => ({ ex: -1, look: "happy", wave: (3 + Math.sin(g * 1.8)) * during2(g, 0, GOES + 1, 1) });
  var hops = (g) => 2 * Math.sin(Math.min(1, g / 3) * Math.PI);
  var thoughtOf = (read, g, away) => ({
    t: Math.max(0, read - THINKS),
    size: Math.max(0, Math.min(1, (read - THINKS) / THOUGHT, 1 - g / THOUGHT, 1 - away / 0.4))
  });
  var towards = (rest, [x, y], p) => {
    const from = rest ?? [x, OUT_OF_SIGHT];
    return p <= 0 ? rest === void 0 ? OUT_OF_SIGHT : 0 : [mix2(from[0], x, p), mix2(from[1], y, p)];
  };
  var lowOf = (one) => typeof one === "number" ? one : OUT_OF_SIGHT;
  var goesAway = (away) => ({
    drops: OUT_OF_SIGHT * Math.min(1, away / 0.55) ** 2,
    leaves: ease(away, 0, 0.6),
    slackens: 1 - ease(away, 0, 0.45),
    returns: ease(away, 0.5, 1)
  });
  var letsGo = (one, away) => {
    const { drops, returns } = goesAway(away);
    if (away === 0) return one;
    if (typeof one === "number") return one * (1 - returns);
    return drops < OUT_OF_SIGHT ? [one[0], one[1] + drops] : OUT_OF_SIGHT * (1 - returns);
  };
  var rounded = (i, tall) => Math.sqrt(Math.max(0, 1 - ((i + 0.5) / (tall / 2) - 1) ** 2));
  var TALL = 17;
  var bulge = ([x], y, far) => times(TALL, (i) => {
    const e = Math.round(far * rounded(i, TALL));
    if (e < 1) return;
    r(x - 2 - e, y - TALL / 2 + i, 2, 1, GRAY);
    r(x - e, y - TALL / 2 + i, e, 1, WALL);
  });
  var GIVES = "#48658f";
  var SHINES = "#b0c9ed";
  var pocket = ([x], y, far) => times(TALL, (i) => {
    const e = Math.round(far * rounded(i, TALL));
    if (e < 1) return;
    const top = y - TALL / 2 + i;
    r(x - 2, top, e + 1, 1, GIVES);
    r(x - 1 + e, top, 2, 1, GRAY);
    if (i < TALL / 2 && e > 2) r(x - 2 + e, top, 1, 1, SHINES);
  });
  var wobble = (since) => since < 0 || since > 4.5 ? 0 : 4 * Math.abs(Math.cos(since * 1.5)) * (1 - since / 4.5);
  var popping = (u, from, g) => {
    const p = Math.max(0, Math.min(1, (u - from) / 3)) - 1;
    return 16 * (ease(g, GOES, GONE) - (2.4 * p ** 3 + 1.4 * p ** 2));
  };
  var pushesIn = ({ u, g, read, away }, { glass, side, hands }) => {
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves, slackens } = goesAway(away);
    const push = ease(u, 6, PUSHED);
    const down = popping(u, 0.2, g) + 16 * leaves - hops(g);
    const x = asideOf(glass);
    const cy = side[1] + 4.5;
    const rises = (HEIGHT - side[1]) * (1 - ease(u, 3.2, 5.6));
    const cx = mix2(side[0], gx - 6, push) + 7.5;
    const holding = [Math.min(side[0] - 1, cx - 9.5), side[1] + 3 + rises];
    const right = u < 3.2 ? OUT_OF_SIGHT * ease(u, 1.4, 3.2) : u < PUSHED - 1 ? holding : towards(hands[1], holding, 1 - ease(u, PUSHED - 1, PUSHED + 1.5));
    return {
      ...watching(u, 5, g),
      thought: thoughtOf(read, g, away),
      low: [0, lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, { x, down, ...u < TAKEN ? { ex: -1, look: isIn2(u, 2.6, 5.6) ? "happy" : "open", busy: u > PUSHED + 2 ? 1 : 0 } : studying(read, g) });
        if (u >= TAKEN) reads(glass, x, down, ease(u, TAKEN, SENT));
      },
      front: () => {
        if (isIn2(u, 3.2, PUSHED)) {
          pocket(glass, cy, Math.max(0, cx + 9.5 - gx) * ease(u, 5.5, 8) * slackens);
          letterAt(cx, cy + rises + drops, 1, glass);
        } else if (u >= PUSHED) {
          bulge(glass, cy, wobble(u - PUSHED) * slackens);
          const takes = ease(u, PUSHED + 0.5, PUSHED + 3);
          const brings = ease(u, PUSHED + 3, TAKEN);
          const [hx, hy] = heldBy(glass, x, down);
          if (u < TAKEN) behind(glass, () => letterAt(mix2(mix2(gx + 5, hx, takes), gx + x + 7.5, brings), mix2(cy, hy, takes) + 3 * brings + 30 * leaves, 0.75 * (1 - takes), glass));
        }
        holds(letsGo(right, away));
      }
    };
  };
  var holds = (one) => {
    if (typeof one !== "number") hand(one[0], one[1]);
  };
  var tucked = (g) => (HEIGHT + 4) * ease(g, TUCKS, TUCKED);
  var comesUp = (g) => OUT_OF_SIGHT * (1 - ease(g, TUCKED, TUCKED + 2));
  var comesThrough = ({ u, read, g, away }, { glass, side, hands }) => {
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves, slackens } = goesAway(away);
    const down = popping(u, 6, g) + 16 * leaves - hops(g);
    const tries = 4 * during2(u, 11.6, 13, 0.7);
    const push = ease(u, 13, POPS);
    const x = mix2(asideOf(glass), 11, ease(u, 10.6, 11.8)) - 5 * push + (middleOf(glass) - 4) * ease(u, POPS + 0.5, POPS + 3);
    const cy = side[1] + 4.5;
    const [hx, hy] = heldBy(glass, x, down);
    const hop = ease(u, POPS, POPS + 1.8);
    const at2 = mix2(gx - 9, side[0], hop);
    const { along: along2, down: line, up } = following(read, 2, 3);
    const y = side[1] - 3 * Math.sin(hop * Math.PI) + 2 * up + tucked(g);
    const right = g < TUCKED ? towards(hands[1], [at2 - 2, y + 3], ease(u, POPS - 2.5, POPS)) : comesUp(g);
    const starts = ease(u, POPS + 3, GOT) * (1 - ease(g, 0, 1));
    return {
      ex: (ease(u, 8.6, 9.4) + ease(u, 11.2, 12)) * (1 - ease(g, GOES, GONE)) - (2 - along2) * (1 - up) * starts,
      ey: line * (1 - up) * starts,
      isAside: false,
      look: isIn2(u, 9.4, 11.2) ? "happy" : void 0,
      lift: 0,
      thought: thoughtOf(read, g, away),
      low: [0, lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, {
          x,
          down,
          ...u < GOT ? { ex: -1, look: isIn2(u, 8.8, 10.8) ? "happy" : "open", step: stepping(u, [10.6, 11.8], [13.5, 16.5], [POPS + 0.5, POPS + 3]) } : g === 0 ? waiting(read) : says(g)
        });
      },
      front: () => {
        if (u < POPS) {
          const cx = hx - tries * 0.5 - 7 * push;
          const mid = mix2(hy, cy, ease(u, 10.8, 12));
          const near2 = 0.75 * push;
          const from = cx - (near2 < 0.2 ? 4.5 : near2 < 0.5 ? 5.5 : 6.5);
          bulge(glass, cy, Math.max(tries * 0.7, push > 0 ? gx - from + 2 : 0) * slackens);
          within(gx - 40, gy, gx + gw, gy + gh, () => letterAt(cx + (push > 0 ? 24 * leaves : 0), mid + 24 * leaves, near2, [gx - 40, gy, gw + 40, gh]));
          behind(glass, () => r(cx + 3 * near2 + 3, mid + 24 * leaves, 3, 2, HAND));
        } else {
          bulge(glass, cy, wobble(u - POPS) * 1.5 * slackens);
          const open = ease(u, POPS + 2, POPS + 4);
          if (open === 0) letter(at2, y + drops);
          else if (g < TUCKED) page(at2, y - 3 * open + drops, 15, 9 + 6 * open);
        }
        holds(letsGo(right, away));
      }
    };
  };
  var lapOf = ({ middle, eyes: high }) => [middle - 8, high + 5];
  var reach2 = ([gx, , gw], x, at2, y) => within(-LEFT, 0, gx + gw, HEIGHT, () => {
    r(at2, y, Math.max(0, gx + x - at2), 3, CLAY);
    r(at2, y, 3, 3, HAND);
  });
  var frontOf = ({ glass, pass }) => Math.max(2, pass[0] + 17 - glass[0]);
  var walking2 = (glass, u, from, g) => mix2(glass[2] + (g === 0 ? 10 : 4), middleOf(glass), ease(u, from, from + 3.4) - ease(g, GOES, GONE + 0.5));
  var isTaken = ({ u, read, g, away }, place) => {
    const { glass, pass, hands } = place;
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves } = goesAway(away);
    const near2 = ease(u, 5.6, 8) - ease(u, PUSHED + 0.5, PUSHED + 4);
    const x = walking2(glass, u, 0, g) + (frontOf(place) - middleOf(glass)) * near2 + (gw + 12) * leaves;
    const isReaching = isIn2(u, 7.4, PUSHED + 2.6);
    const [lx, ly] = lapOf(place);
    const offer = ease(u, 5.5, 8);
    const at2 = mix2(lx, pass[0], offer);
    const y = mix2(ly, pass[1], offer) + (HEIGHT - ly) * (1 - ease(u, 3.4, 5.4));
    const stub2 = Math.min(gy + gh - 6, pass[1] + 1);
    const fetches = OUT_OF_SIGHT * ease(u, 1.6, 3.4);
    const left = u < 3.4 ? fetches : towards(hands[0], [at2 - 2, y + 3], 1 - ease(u, PUSHED, PUSHED + 2.5));
    const right = u < 3.4 ? fetches : towards(hands[1], [Math.min(at2, lx + 2) + 13, y + 3], 1 - ease(u, 6, 8.4));
    return {
      ...watching(u, 5.4, g),
      ey: isIn2(u, 3.6, 5.4) ? 1 : 0,
      thought: thoughtOf(read, g, away),
      low: [lowOf(letsGo(left, away)), lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, {
          x,
          down: -hops(g),
          ...u < TAKEN ? { ex: away === 0 ? -1 : 0, look: isIn2(u, 3.4, 5.6) ? "happy" : "open", busy: isReaching || u > PUSHED + 2 ? 1 : 0 } : studying(read, g),
          step: away > 0 ? Math.floor(away * 6) % 2 : g > 0 ? stepping(g, [GOES, GONE]) : stepping(u, [0, 3.2], [5.6, 8], [PUSHED + 0.5, PUSHED + 4])
        });
        if (u >= TAKEN) reads(glass, x, -hops(g), ease(u, TAKEN, SENT));
      },
      front: () => {
        if (isIn2(u, 3.4, PUSHED)) letter(at2, y + drops);
        if (isIn2(u, 7.4, PUSHED)) reach2(glass, x, mix2(gx + x - 3, pass[0] + 13, ease(u, 7.4, 9) * (1 - leaves)), stub2);
        if (isIn2(u, PUSHED, TAKEN)) {
          const back = ease(u, PUSHED, PUSHED + 3);
          const [hx, hy] = heldBy(glass, x, 0);
          const brings = ease(u, PUSHED + 3, TAKEN);
          const cx = mix2(mix2(pass[0] + 7.5, hx, Math.max(back, leaves)), gx + x + 7.5, brings);
          letterAt(cx, mix2(pass[1] + 4.5, hy, back) + 3 * brings, 1 - Math.max(back, leaves), glass);
          if (isReaching) reach2(glass, x, Math.min(cx + mix2(5.5, 2.5, back), gx + x - 3), mix2(stub2, gy + gh - 9, back));
        }
        holds(letsGo(left, away));
        holds(letsGo(right, away));
      }
    };
  };
  var leansOut = ({ u, read, g, away }, place) => {
    const { glass, pass, hands } = place;
    const [gx, gy, gw, gh] = glass;
    const { drops, leaves } = goesAway(away);
    const near2 = ease(u, 11, 13.6) - ease(u, POPS + 1.5, POPS + 4);
    const x = walking2(glass, u, 5.4, g) + (frontOf(place) - middleOf(glass)) * near2 + (gw + 12) * leaves;
    const out = ease(u, 12.6, 15.8);
    const isReaching = isIn2(u, 12.6, POPS + 2);
    const [lx, ly] = lapOf(place);
    const open = ease(u, POPS + 2.5, POPS + 4.5);
    const at2 = mix2(pass[0], lx, ease(u, POPS + 0.4, POPS + 2)) - open;
    const { along: along2, down: line, up } = following(read, 3, 2);
    const y = mix2(pass[1], ly, ease(u, POPS, POPS + 1)) + up + tucked(g);
    const wide = 15 + 2 * open;
    const takes = ease(u, POPS - 2.5, POPS);
    const [left, right] = g >= TUCKED ? [comesUp(g), comesUp(g)] : [towards(hands[0], [at2 - 2, y + 2], takes), towards(hands[1], [at2 + wide - 2, y + 2], takes)];
    const stub2 = Math.min(gy + gh - 6, pass[1] + 1);
    const starts = ease(u, POPS + 0.5, POPS + 1.5) * (1 - up) * (1 - ease(g, 0, 1));
    return {
      ex: mix2((ease(u, 8, 9) + ease(u, 11.2, 12)) * (1 - ease(g, GOES, GONE)), along2 - 2, starts),
      ey: line * starts,
      isAside: false,
      look: isIn2(u, 9.4, 11.2) ? "happy" : void 0,
      lift: 0,
      thought: thoughtOf(read, g, away),
      low: [lowOf(letsGo(left, away)), lowOf(letsGo(right, away))],
      screen: () => {
        r(gx, gy, gw, gh, WALL);
        other(glass, {
          x,
          down: -hops(g),
          ...u < GOT ? { ex: away > 0 ? 0 : -1, look: isIn2(u, 8.8, 11) ? "happy" : "open", busy: isReaching ? 1 : 0, step: stepping(u, [5.4, 8.6], [11, 13.6], [POPS + 1.5, POPS + 4]) } : g === 0 ? waiting(read) : { ...says(g), step: stepping(g, [GOES, GONE]) },
          ...away > 0 && { step: Math.floor(away * 6) % 2 }
        });
      },
      front: () => {
        const [hx, hy] = heldBy(glass, x, 0);
        if (u < POPS) {
          const cx = mix2(hx, pass[0] + 7.5, out * (1 - leaves));
          letterAt(cx, mix2(hy, pass[1] + 4.5, out), out * (1 - leaves), glass);
          if (isReaching) reach2(glass, x, Math.min(gx + x - 3, cx + mix2(3.5, 5.5, out)), mix2(gy + gh - 9, stub2, out));
          else behind(glass, () => r(cx + 3, hy, 3, 2, HAND));
        } else {
          const back = Math.max(ease(u, POPS, POPS + 2), leaves);
          if (isReaching) reach2(glass, x, mix2(pass[0] + 13, gx + x - 3, back), mix2(stub2, gy + gh - 9, back));
          if (open === 0) letter(at2, y + drops);
          else if (g < TUCKED) page(at2, y + drops, wide, 9 + 2 * open);
        }
        holds(letsGo(left, away));
        holds(letsGo(right, away));
      }
    };
  };
  var portrait = (x, floor, { color, worn: worn2 }, isShut2) => {
    miniCloud(x - 6, floor - 8, 8);
    if (worn2 === void 0) ownHat(x - 6, floor - 8, color);
    worn2?.body(x - 6, floor - 8, floor);
    worn2?.face(x - 4, floor - 6);
    [x - 4, x + 3].forEach((q) => r(q, floor - (isShut2 ? 5 : 6), 1, isShut2 ? 1 : 2, INK));
  };
  var calls = ({ to = 0, was, isSeen }, u, away, { glass }, known2) => {
    const { leaves } = goesAway(away);
    return {
      ex: 0,
      ey: 0,
      isAside: isSeen === true && u > TYPED + 1 && away === 0,
      lift: 0,
      low: [0, 0],
      screen: () => {
        const [x, y, w, h] = glass;
        r(x, y, w, h, WALL);
        const comes2 = was === void 0 ? ease(u, 0, 2) : ease(u, 1, 2.5);
        if (was !== void 0 && comes2 === 0) portrait(x + 9, y + h - 1 + 14 * ease(u, 0, 1), known2(was), false);
        else portrait(x + 9, y + h - 1 + 14 * Math.max(1 - comes2, leaves), known2(to), isSeen !== true && isNodding(u, ARRIVES - 0.5));
        const go = Math.max(ease(u, TYPED, ARRIVES), leaves);
        const left = x + 13 - go * 13;
        const wide = Math.round((w - 15) * (1 - go) * comes2);
        if (wide < 2) return;
        r(left + 1, y + 2, wide, 8, PAPER);
        r(left + 1, y + 10, 2, 2, PAPER);
        r(left + 3, y + 4, Math.min(wide - 4, u * 2), 2, CLAY);
        r(left + 3, y + 7, Math.min(wide - 7, Math.max(0, u - 5) * 2.4), 1, LINE);
      }
    };
  };
  var throws = (_, t, away) => ({ ex: 0, ey: 0, isAside: isIn2(t, 1, 9) && away === 0, lift: 5 * during2(t, 0.5, 7, 2.5) * (1 - ease(away, 0, 1)), low: [0, 0] });
  var MESSAGE = {
    id: "message",
    title: "Messaging a subagent",
    when: "When Codex writes to one of its own agents",
    turns: [
      { id: "plane", name: "A paper plane", flies: true, still: 7, lasts: 9, next: 7, holds: 0, pose: throws },
      { id: "call", name: "A call", still: 12, lasts: 15, next: 12.5, holds: 8, pose: calls }
    ]
  };
  var LETTER = {
    id: "letter",
    title: "Letters between sessions",
    when: "When Codex writes to another session, or hears from one",
    turns: [
      { id: "jelly", name: "Pushed through the screen", still: 9, holds: 5.6, gives: pushesIn, gets: comesThrough },
      { id: "walk", name: "Handed over", still: 9.5, holds: 5.4, gives: isTaken, gets: leansOut }
    ]
  };
  var stage = (show2, at2, isRight, known2) => {
    const { way, isGetting, t, away = 0 } = show2;
    const place = placeAt(at2, isRight);
    const message = messageOf(show2);
    if (message !== void 0) return message.pose(show2, t, away, place, known2);
    const { gives, gets } = LETTER.turns.find(({ id }) => id === way) ?? { gives: pushesIn, gets: comesThrough };
    return (isGetting ? gets : gives)({ u: Math.min(t, opens(show2)), read: show2.line ?? 0, g: Math.max(0, t - opens(show2)), away }, place);
  };

  // src/art/nap.ts
  var mix3 = (from, to, p) => from + (to - from) * p;
  var at = (from, to, p) => Math.round(mix3(from, to, p));
  var bump2 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var REPEATS = 3;
  var WAITS = 5;
  var MOST_ON_PAGE = 30;
  var TURNS = 3.5;
  var FILLS = (MOST_ON_PAGE - 1) / REPEATS;
  var FIRST_FILLS = WAITS + FILLS;
  var SPELLS = [[2, 130], [3, 180], [2, 110], [3, 150]];
  var typesFor = (pages) => TURNS + FIRST_FILLS + (pages - 1) * (TURNS + FILLS);
  var ALL_SPELLS = SPELLS.reduce((sum, [pages, rests]) => sum + typesFor(pages) + rests, 0);
  var typedAt = (t) => {
    if (t < 0) return { letters: 0, turned: 1, isBusy: false };
    let p = (t + TURNS) % ALL_SPELLS;
    for (const [pages, rests] of SPELLS) {
      const types = typesFor(pages);
      if (p >= types + rests) {
        p -= types + rests;
        continue;
      }
      if (p >= types) return { letters: MOST_ON_PAGE, turned: 1, isBusy: false };
      const isFirst = p < TURNS + FIRST_FILLS;
      const u = isFirst ? p : (p - TURNS - FIRST_FILLS) % (TURNS + FILLS);
      if (u < TURNS) return { letters: 0, turned: u / TURNS, isBusy: true };
      const since = u - TURNS - (isFirst ? WAITS : 0);
      return { letters: since < 0 ? 1 : 1 + Math.floor(since * REPEATS + 1e-3), turned: 1, isBusy: true };
    }
    return { letters: MOST_ON_PAGE, turned: 1, isBusy: false };
  };
  var isTyping = (t) => typedAt(t).isBusy;
  var BEFORE_KEY = -25;
  var FULL_PAGE = typesFor(SPELLS[0][0]) - TURNS + 1;
  var PITCH = 5;
  var letters = (x, y, across, many) => {
    const lines = Math.ceil(many / across);
    const inLine = (j) => Math.min(across, many - j * across);
    const deep = (i) => Math.ceil((many - i) / across) * PITCH - 1;
    times(Math.min(across, many), (i) => put(x + i * PITCH + 1, y, 1, deep(i), INK));
    times(lines, (j) => {
      const top = y + j * PITCH;
      put(x, top - (j === 0 ? -1 : 2), across * PITCH - 1, j === 0 ? 1 : 4, PAPER);
      if (j > 0) put(x, top - 2, inLine(j - 1) * PITCH - 1, 1, INK);
      put(x, top, inLine(j) * PITCH - 1, 1, INK);
      if (j === lines - 1) put(x, top + 3, inLine(j) * PITCH - 1, 1, INK);
    });
    times(Math.min(across, many) - 1, (i) => put(x + i * PITCH + 4, y, 1, deep(i + 1), PAPER));
    times(many, (i) => put(x + i % across * PITCH + 2, y + Math.floor(i / across) * PITCH + 1, 1, 1, INK));
  };
  var COARSE = ["####", "..#.", ".#..", "####"];
  var coarseLetters = (x, y, many) => {
    if (paint.isCoarsest) return times(Math.ceil(many / 10), (j) => r(x, y + j * 8, Math.min(28, (many - j * 10) * 3), 4, INK));
    times(Math.ceil(many / 5), (i) => COARSE.forEach((row2, j) => r(x + i % 3 * 10 + row2.indexOf("#") * 2, y + Math.floor(i / 3) * 10 + j * 2, (row2.lastIndexOf("#") - row2.indexOf("#") + 1) * 2, 2, INK)));
  };
  var zeds = (x, y, w, h, t) => {
    const { letters: many, turned } = typedAt(t);
    const [across, down] = [Math.floor((w - 2) / PITCH), Math.floor((h - 2) / PITCH)];
    const most = across * down;
    r(x, y, w, h, PAPER);
    if (paint.isCoarse) return coarseLetters(x + 2, y + (paint.isCoarsest ? 4 : 2), turned < 1 ? 0 : many);
    const gone = Math.round((h + 2) * ease(turned, 0, 1));
    within(x, y, x + w, y + h, () => {
      if (turned < 1) {
        within(x, 0, x + w, y + h - gone, () => letters(x + 2, y + 2 - gone, across, most));
        r(x, y + h - gone, w, 2, PALE);
      }
      const top = turned < 1 ? y + h + 2 - gone : y;
      const typed = Math.min(most, many);
      if (typed > 0) letters(x + 2, top + 2, across, typed);
      if (typed < most && (t >= 0 || Math.floor((t - BEFORE_KEY) / 5) % 2 === 0)) r(x + 2 + typed % across * PITCH, top + 2 + Math.floor(typed / across) * PITCH, 1, 4, INK);
    });
  };
  var [NODS2, JERKS, IS_AWAKE, BREATHES, DROPS, HITS, SETTLES] = [6, 12, 13.6, 20, 21.4, 24.2, 26.3];
  var LIES = 28;
  var CLOCK_COMES = 30;
  var BREATH = 34;
  var STILL_ASLEEP = LIES + BREATH;
  var [LIFTS, IS_UP, DROPS_KEY, LOOKS, LOOKED] = [QUIET + 1, QUIET + 9, QUIET + 14, QUIET + 18, QUIET + 32];
  var CLEARS = QUIET + 26;
  var WAKES = QUIET + 34;
  var WAKES_ON_BOX = QUIET + 20;
  var LOOKS_AGAIN = QUIET + 18;
  var downAt = (t) => {
    if (t < NODS2) return 0;
    if (t < JERKS) return 0.22 * ease(t, NODS2, JERKS);
    if (t < IS_AWAKE) return 0.22 * (1 - ease(t, JERKS, IS_AWAKE));
    if (t < DROPS) return -0.06 * bump2(t, BREATHES, DROPS);
    if (t < HITS) return ((t - DROPS) / (HITS - DROPS)) ** 2;
    return 1 + 0.12 * bump2(t, HITS, SETTLES);
  };
  var isShutAt = (t) => isIn(t, 9, JERKS) || t >= DROPS;
  var stillDown = ({ rung = 0, leaving = 0 }) => (1 - ease(rung, LIFTS, IS_UP)) * (1 - ease(leaving, 0, 1));
  var FLOPS = 0.7;
  var leftArm = (p, [x], up, down) => stub(x - at(4, 5, p), at(up, down, Math.max(0, p)));
  var rightArm = (p, [x, , w], up, down) => stub(x + w - at(1, 0, p), at(up, down, Math.max(0, p)), true);
  var reaches = (p, [x, , w], up, down, far, high) => {
    const y = at(up, down, p);
    stub(x + w - 1, y, true);
    if (Math.round(2 * p) > 0) stub(x + w - 1 + Math.round(2 * p), y, true);
    if (p < FLOPS) hand(x + w + at(far, 5, p), at(high, down, p));
    else if (!paint.isCoarse) r(x + w + at(far, 5, p), y, 4, 3, HAND);
  };
  var legsTo = ([x, y, , h], ground) => {
    const long = ground - y - h + 1;
    if (long > 1) [4, 16].forEach((q) => foot(x + q, y + h - 1, long));
  };
  var ON_LAPTOP = {
    up: [12, 27, 24, 17],
    down: [17, 30, 27, 14],
    face: [7, 12],
    line: 41,
    clock: -12,
    floor: 48,
    side: 3,
    lean: 2,
    behind: (p, box) => {
      legsTo(box, 48);
      leftArm(p, box, 35, 41);
      reaches(p, box, 35, 38, 3, 35);
    }
  };
  var onGiant = (isRight) => ({
    up: [isRight ? 14 : 6, 20, 24, 16],
    down: [isRight ? 11 : 5, 26, 27, 14],
    face: [7, 12],
    line: 40,
    clock: 58,
    behind: (p, box) => {
      legsTo(box, 40);
      leftArm(p, box, 28, 36);
      rightArm(p, box, 28, 36);
    }
  });
  var ON_BIG = {
    up: [12, 23, 24, 20],
    down: [14, 28, 28, 14],
    face: [7, 12],
    line: 42,
    clock: 58,
    perch: 40,
    behind: (p, box) => {
      if (p >= FLOPS) return;
      leftArm(p, box, 32, 39);
      rightArm(p, box, 32, 39);
    },
    over: (p, [x, , w]) => {
      if (p < FLOPS) return [x - 4, x + w].forEach((q) => hand(q, at(36, 39, p)));
      const y = paint.isCoarse ? 38 : 40;
      within(0, 0, 60, y + 3, () => [0, 2].forEach((q) => {
        stub(x - 5 + q, y);
        stub(x + w - 2 + q, y, true);
      }));
    }
  };
  var ON_SMALL = {
    up: [10, 28, 24, 18],
    down: [17, 33, 27, 14],
    face: [7, 12],
    line: 44,
    clock: 58,
    floor: 48,
    side: 3,
    lean: 2,
    behind: (p, box) => {
      if (!paint.isCoarse) [2, 17].forEach((q) => r(box[0] + q - 4 * Math.max(0, p), 46, 5, 2, HAND));
      leftArm(p, box, 36, 44);
      reaches(p, box, 36, 41, 2, 37);
    }
  };
  var LID2 = 32;
  var OVER_LID = {
    up: [10, 20, 24, 14],
    down: [11, 21, 27, 14],
    face: [5, 12],
    line: 30,
    clock: 54,
    floor: LID2,
    lid: LID2,
    behind: (p) => {
      const gone = 6 * Math.max(0, Math.min(1, (p - 0.25) / (FLOPS - 0.25)));
      hand(2 + gone, 41);
      hand(38 - gone, 41);
    },
    over: (p, [x, , w]) => {
      if (p < FLOPS) return;
      const long = Math.round(6 * Math.min(1, p));
      [x + 1, x + w - 6].forEach((q, i) => {
        r(q, LID2, 5, long, CLAY);
        within(q, LID2, q + 5, LID2 + long, () => dressed.hang?.(q, LID2, i === 1));
      });
    }
  };
  var BOX2 = {
    up: [12, 28, 24, 16],
    down: [11, 34, 27, 14],
    face: [4, 14],
    line: 48,
    clock: 58,
    behind: (p, box) => {
      legsTo(box, 48);
      leftArm(p, box, 36, 44);
      rightArm(p, box, 36, 44);
    }
  };
  var lying = ([x, y, w, h], lean) => {
    paint.wider = w - 24;
    cloud(x, y, w, h, lean, w === 24);
    paint.head = [x, y];
    dressed.body?.(x, y, h);
  };
  var stuckKey = (x, y, rung, floor) => {
    const u = Math.max(0, rung - DROPS_KEY);
    if (rung < LIFTS + 2 || paint.isCoarse) return;
    within(0, 0, 60, floor, () => {
      r(x, y + 1.6 * u * u, 4, 3, PALE);
      r(x + 1, y + 1 + 1.6 * u * u, 2, 1, GRAY);
    });
  };
  var sleeps = ({ up, down, face: [across, gap2], line, floor = line, side = 0, lean = 0, lid, perch, behind: behind2, over }, around2, moment, hasKey) => {
    const { t, rung, leaving = 0 } = moment;
    const isWaking2 = rung !== void 0;
    const p = downAt(t) * stillDown(moment);
    const q = Math.max(0, downAt(t - 0.7) * stillDown({ ...moment, rung: Math.max(0, (rung ?? 0) - 0.7) }));
    const breath = t > LIES && !isWaking2 && leaving === 0 ? Math.round((1 - Math.cos((t - LIES) / BREATH * Math.PI * 2)) / 2) : 0;
    const [x, y, w, h] = [0, 1, 2, 3].map((i) => at(up[i] ?? 0, down[i] ?? 0, p));
    const him3 = (from2, to2) => within(from2, -HEIGHT, to2, lid ?? HEIGHT, () => lying([x, y - breath, w, h + breath], p > FLOPS ? lean : 0));
    him3(Math.max(x + w, around2.edge), 2 * WIDTH);
    around2.behind();
    behind2(p, [x, y, w, h]);
    paint.lid = p >= FLOPS ? perch ?? lid : lid;
    him3(-WIDTH, around2.edge);
    delete paint.lid;
    paint.head = [x, y];
    const isAwake = (rung ?? 0) >= IS_UP - 2;
    const look = leaving > 0.6 ? "open" : isAwake ? isIn(rung ?? 0, LOOKS + 5, LOOKS + 7) ? "shut" : "open" : isShutAt(t) ? "shut" : "open";
    const rests = Math.max(down[1] + 1, line - Math.max(5, dressed.beard ?? 0));
    const [from, to] = [up[1] + 4, hasKey && paint.isCoarse ? Math.min(35, rests) : rests];
    const eye = x + Math.floor((w - 24) / 2) + at(across, gap2 === 12 ? 7 : across + 1, q) + Math.round((paint.isCoarse ? Math.min(1, side) : side) * q) + (hasKey && isIn(rung ?? 0, LOOKS, LOOKED) ? 2 : 0);
    eyes(eye, at(from, to, q), look, gap2);
    if (hasKey && isWaking2 && leaving === 0) stuckKey(eye + gap2 - 3, at(from, to, q) + 5, rung, floor);
    paint.wider = 0;
    around2.front();
    over?.(p, [x, y, w, h]);
  };
  var napping = (bed, desk, glass, screen, moment, shown) => {
    const behind2 = () => {
      desk.behind(screen);
      if (shown !== void 0) clock(shown, bed.clock);
    };
    sleeps(bed, { behind: behind2, front: desk.keys, edge: glass - 2 }, moment, true);
  };
  var flopped = (moment) => sleeps(BOX2, { behind: () => void 0, front: () => void 0, edge: WIDTH }, moment, false);

  // src/art/thoughts.ts
  var mix4 = (from, to, p) => from + (to - from) * p;
  var wave2 = (t, period) => Math.sin(t / period * Math.PI * 2);
  var arc2 = (t, from, to) => t <= from || t >= to ? 0 : Math.sin((t - from) / (to - from) * Math.PI);
  var risesFrom = (x) => {
    const { hat: hat3 } = dressed;
    let at2 = x + 22;
    while (hat3 !== void 0 && (hat3.over(at2 - hat3.x - 1, at2 - hat3.x + 3) > 2 || hat3.over(at2 - hat3.x + 1, at2 - hat3.x + 6) > 5)) at2 -= 1;
    return at2;
  };
  var trail = (x, y, size, color) => {
    const from = risesFrom(x);
    if (size > 0.3) r(from + 2, y - 8, 3, 3, color);
    if (size > 0 && !paint.isCoarse) r(from, y - 4, 2, 2, color);
  };
  var DOTS = [1, 2, 3, 2];
  var dot = (x, y, i) => r(x + 11 + i * 5, y - 16, 3, 3, INK);
  var bubble = (x, y, size, dots, color = PALE) => {
    const top = y - 20;
    if (size > 0.45) {
      const across = Math.round(12 * ease(size, 0, 1)) * 2;
      const tall = Math.round(10 * ease(size, 0, 1));
      const left = x + 6 + Math.round((24 - across) * 0.6);
      r(left, top + 11 - tall, across, tall - 2, color);
      r(left + 2, top + 10 - tall, across - 4, tall, color);
    }
    trail(x, y, size, color);
    if (size >= 1) dots();
  };
  var thought = (x, y, t, size) => bubble(x, y, size, () => times(pick(DOTS, Math.floor(t / 8)), (i) => dot(x, y, i)));
  var BONKS = [8, 21, 34];
  var bonks = {
    id: "bonk",
    name: "Bonks his forehead on the desk",
    lasts: 48,
    still: 35,
    isAtDesk: true,
    words: /^(Smooshing|Kneading|Crunching|Hashing|Befuddling|Puzzling|Flummoxing|Honking)$/i,
    pose: (t) => {
      const down = BONKS.reduce((sum, at2) => sum + ease(t, at2 - 5, at2) - ease(t, at2 + 3, at2 + 8) - 0.18 * arc2(t, at2, at2 + 2.5), 0);
      return { dip: 7 * down, ey: 1.5 * down, look: down > 0.5 ? "shut" : "open" };
    },
    // Every bonk knocks another dot into place.
    draw: (t, { x, y, size, into, plain }) => {
      if (into < 0.5) return thought(x, y, plain, size);
      const many = BONKS.filter((at2) => t >= at2).length;
      const hop = BONKS.reduce((sum, at2) => sum + arc2(t, at2, at2 + 4), 0);
      bubble(x, y, size, () => times(Math.max(1, many), (i) => r(x + 11 + i * 5, y - 16 - (i === many - 1 ? hop * 2 : 0), 3, 3, INK)));
    }
  };
  var TURNS2 = [[4, 30], [34, 60]];
  var turnedBy = (t) => TURNS2.reduce((sum, [from, to]) => sum + ease(t, from, to), 0);
  var spins = {
    id: "spin",
    name: "Spins slowly round",
    lasts: 64,
    still: 14,
    words: /^(Flibbertigibbeting|Spinning|Swirling|Whirring|Whirlpooling|Orbiting|Twisting|Whisking|Topsy-turvying|Churning)$/i,
    pose: (t) => {
      const p = turnedBy(t) % 1;
      const step2 = p > 0.03 && p < 0.97 ? Math.floor(t / 3) % 2 : -1;
      return { turned: p < 0.5 ? p * 48 : (p - 1) * 48, ex: 0, ey: 0, feet: [step2 === 0 ? 1 : 0, step2 === 1 ? 1 : 0], offKeys: during(t, 0, 64) };
    },
    // His dots go round with him.
    draw: (t, { x, y, size, into, plain }) => {
      if (into < 0.5) return thought(x, y, plain, size);
      const gone = turnedBy(t) * 18;
      bubble(x, y, size, () => within(x + 8, y - 20, x + 28, y - 10, () => times(4, (i) => r(x + 5 + (i * 6 + gone + 6) % 24, y - 16, 3, 3, INK))));
    }
  };
  var [FLIES, NEXT_ONE] = [9, 6];
  var juggles = {
    id: "juggle",
    name: "Juggles his three dots",
    lasts: 78,
    still: 34,
    words: /^(Juggling|Prestidigitating|Razzle-dazzling|Razzmatazzing|Orchestrating|Choreographing|Tomfoolering|Shenaniganing)$/i,
    pose: (t) => {
      const has = during(t, 2, 76, 5);
      const throws2 = (side) => 3 * has + 1.5 * has * wave2(t + side * FLIES - 3, FLIES * 2);
      return { arms: [throws2(0), throws2(1)], ex: 2.4 * has * wave2(t, FLIES * 2), ey: -1, offKeys: during(t, 0, 78) };
    },
    draw: (t, { x, y, size, into }) => {
      const has = during(t, 0, 78, 7) * into;
      bubble(x, y, size * (1 - has), () => times(3, (i) => dot(x, y, i)));
      if (has === 0) return;
      const [side, top] = paint.head;
      times(3, (i) => {
        const round = (t + i * NEXT_ONE) / FLIES;
        const u = round % 1;
        const isBack2 = Math.floor(round) % 2 === 1;
        const across = isBack2 ? 1 - u : u;
        const big = 3 * size;
        const [a, b] = [mix4(x + 11 + i * 5, side - 4 + across * 29, has), mix4(y - 16, top + 5 - 88 * u * (1 - u), has)];
        if (paint.isCoarse) r(2 * Math.round(a / 2), 2 * Math.round(b / 2), 4 * size, 4 * size, PALE);
        else r(a, b, big, big, PALE);
      });
    }
  };
  var THREAD = [
    [16, -11, 5, true],
    [16, -6, 8],
    [24, -6, 5, true],
    [18, -1, 7],
    [11, 0, 7],
    [4, 1, 7],
    [-2, 2, 6],
    [-3, 2, 6, true],
    [-3, 8, 8],
    [5, 9, 7],
    [12, 10, 7],
    [19, 11, 8],
    [26, 9, 2, true],
    [19, 9, 7],
    [12, 10, 7],
    [5, 11, 7],
    [-3, 12, 8],
    [-3, 13, 2, true],
    [-2, 14, 8],
    [6, 13, 7]
  ];
  var isLeftward = (i) => i >= 3 && i <= 6 || i >= 13 && i <= 16;
  var THICK_THREAD = [[16, -12, 6, true], [16, -6, 8], [24, -6, 8, true], [0, 0, 26], [-2, 0, 12, true], [-2, 10, 28]];
  var longOf = (thread) => thread.reduce((sum, [, , long]) => sum + long, 0);
  var tangles = {
    id: "tangle",
    name: "Gets tangled in his thought",
    lasts: 74,
    words: /^(Noodling|Bamboozling|Canoodling|Discombobulating|Unravell?ing|Reticulating|Wrangling|Finagling|Fiddle-faddling|Slithering)$/i,
    pose: (t) => ({ lean: 1.4 * during(t, 26, 50, 3) * wave2(t - 26, 8), ex: isIn(t, 4, 12) ? 3 : isIn(t, 12, 20) ? -3 : 2 * during(t, 24, 52, 3) * wave2(t - 26, 8), ey: isIn(t, 4, 24) ? 1 : 0, look: isIn(t, 30, 33) || isIn(t, 46, 50) ? "shut" : "open" }),
    draw: (t, { x, y, size, front, into, plain }) => {
      const out = (ease(t, 3, 26) - ease(t, 52, 70)) * into;
      if (out === 0) return thought(x, y, plain, size);
      bubble(x, y, size, () => times(Math.round(3 * (1 - Math.min(1, out * 1.6))), (i) => dot(x, y, i)));
      const [side, top] = paint.head;
      const [thread, thick] = paint.isCoarse ? [THICK_THREAD, 2] : [THREAD, 1];
      let left = longOf(thread) * out * size;
      within(-20, 0, 100, top + front, () => thread.forEach(([a, b, long, isDown], i) => {
        const some = Math.min(long, left);
        left -= long;
        if (some <= 0) return;
        if (isDown === true) r(side + a, top + b, thick, some, PALE);
        else r(side + a + ((paint.isCoarse ? i === 3 : isLeftward(i)) ? long - some : 0), top + b, some, thick, PALE);
      }));
    }
  };
  var PUFFS = [[4, 12], [15, 23], [26, 34]];
  var POPS2 = 42;
  var blows = {
    id: "blow",
    name: "Blows it up until it pops",
    lasts: 66,
    still: 24,
    words: /^(Percolating|Fermenting|Leavening|Proofing|Billowing|Bloviating|Pontificating|Incubating|Hullaballooing)$/i,
    pose: (t) => ({ dip: PUFFS.reduce((sum, [from, to]) => sum - 1.4 * arc2(t, from - 3, from + 1) + 1.6 * arc2(t, from, to), 0) + 2 * arc2(t, POPS2, POPS2 + 6), ex: 1, ey: isIn(t, 2, POPS2) ? -1 : 0, look: isIn(t, POPS2, POPS2 + 4) ? "shut" : "open" }),
    draw: (t, { x, y, size, into, plain }) => {
      if (t >= POPS2) {
        const late = t - POPS2;
        if (late < 7 && into > 0.5) {
          ;
          [[-20, -4], [-13, -9], [-2, -11], [10, -9], [18, -3], [-9, 4], [9, 5]].forEach(([dx, dy]) => {
            const [far, big] = [0.75 + 0.05 * late, late < 3 ? 3 : late < 5 ? 2 : 1];
            r(x + 18 + dx * far, Math.max(0, y - 11 + dy * far + late * 0.4), big, big, PALE);
          });
        }
        return thought(x, y, plain, size * mix4(1, ease(t, POPS2 + 7, POPS2 + 17), into));
      }
      const full = PUFFS.reduce((sum, [from, to]) => sum + ease(t, from, to), 0) / 3 * into * size;
      if (full === 0) return thought(x, y, plain, size);
      const there = ease(size, 0, 1);
      const quivers = t > PUFFS[2][1] ? 0.6 * wave2(t, 3) * into : 0;
      const across = 2 * Math.round(12 * there + 9 * full + quivers);
      const [top, low] = [Math.max(0, y - 10 - Math.round(10 * there + 5 * full)), y - 10 + Math.round(7 * full - quivers)];
      const left = x + 6 + Math.round(14.4 * (1 - there) - 9 * full - quivers);
      if (full < 0.6) trail(x, y, size, PALE);
      if (across < 7) return;
      r(left, top + 3, across, low - top - 6, PALE);
      r(left + 1, top + 1, across - 2, low - top - 2, PALE);
      r(left + 3, top, across - 6, low - top, PALE);
      const middle = Math.round((top + low) / 2) - 1;
      if (size >= 1) times(3, (i) => r(x + 16.5 + (i - 1) * (5 + 2 * full), middle, 3, 3, INK));
    }
  };
  var DROPS2 = [[9, 0], [25, 3], [15, 5], [5, 7], [21, 9], [29, 2], [11, 6]];
  var FALLS = 11;
  var SOAKS = [14, 58];
  var rains = {
    id: "rain",
    name: "Gets rained on",
    lasts: 80,
    still: 45,
    words: /^(Marinating|Drizzling|Precipitating|Misting|Infusing|Stewing|Simmering|Brewing|Thundering|Nebulizing)$/i,
    pose: (t) => ({ ex: isIn(t, 8, 20) ? 1 : 0, ey: isIn(t, 8, 20) ? -2 : isIn(t, 20, 60) ? 1 : 0, look: isIn(t, 22, 60) ? "shut" : "open", dip: 1.5 * during(t, 20, 62, 4), lean: 1.6 * during(t, 63, 74, 3) * wave2(t - 63, 4) }),
    draw: (t, { x, y, size, into, plain }) => {
      const dark = during(t, 2, 76, 12) * into;
      if (dark === 0) return thought(x, y, plain, size);
      const cloud2 = (color, dots) => {
        const hump = Math.min(y - 20, Math.round(3 * dark));
        if (size >= 1 && hump > 0) r(x + 12, y - 20 - hump, 9, hump, color);
        bubble(x, y, size, () => times(dots, (i) => dot(x, y, i)), color);
      };
      cloud2(PALE, Math.round(3 * (1 - Math.min(1, dark * 2))));
      within(x - LEFT, y - Math.round(24 * dark), x + 36, y, () => cloud2(GRAY, 0));
      const now = t + FALLS * (1 - into);
      const [side, top] = paint.head;
      DROPS2.forEach(([dx, after]) => {
        const u = (now - SOAKS[0] - after) % FALLS;
        const began = now - u;
        if (now < SOAKS[0] + after || began > Math.min(t, SOAKS[1])) return;
        const at2 = x + dx;
        const isOnHim = at2 > side - 2 && at2 < side + 25;
        const ground = isOnHim ? top - (dressed.hat?.over(at2 - side, at2 - side + 1) ?? 0) : top + 16;
        const fallen = y - 10 + 34 * (u / FALLS) ** 1.6;
        if (paint.isCoarse && fallen < y - 4) return;
        if (fallen + 3 <= ground) r(at2, fallen, 1, 3, BLUE);
        else if (isOnHim && fallen < ground + 3) [-1, 1].forEach((way) => r(at2 + way, ground - 1, 1, 1, BLUE));
      });
    }
  };
  var SILLIES = [bonks, spins, juggles, tangles, blows, rains];
  var SILLY = { id: "silly", title: "Lost in thought", when: "Now and then, in a long think", mayBeNone: true, without: "He only thinks.", turns: SILLIES };
  var SOMETIMES = 1 / 6;

  // src/art/tiny.ts
  var SEATS = 2;
  var EDGE = 32;
  var SEAT = [18, 26];
  var TINY_HEIGHT = 9;
  var TINY_SHRUGS = 6;
  var TINY_HOPS = 7;
  var tinyAt = ({ id, age, seat, drop = 0, leaving, cut, isBlinking }, color) => {
    if (seat === void 0 || drop >= TINY_HEIGHT) return;
    const t = age + id * 7;
    const isBusy = leaving === void 0;
    const isCut2 = cut !== void 0 && leaving !== void 0;
    const hop = leaving === void 0 || isCut2 || leaving >= TINY_HOPS ? 0 : 3 * Math.sin(leaving / TINY_HOPS * Math.PI);
    const x = SEAT[seat] ?? SEAT[0];
    const top = EDGE - 5 - Math.round(hop * 2) / 2 + Math.round(drop * 2) / 2 + (isBusy && t % 31 < 22 && Math.floor(t / 2) % 2 === 1 ? 0.5 : 0);
    within(x - 1, 0, x + 7, EDGE, () => {
      put(x + 2, top - 2, 2, 1, color);
      put(x + 1, top - 1, 4, 1, color);
      put(x + 1, top, 4, 1, CLAY);
      put(x, top + 1, 6, 3, CLAY);
      put(x + 0.5, top + 4, 5, 1, HAND);
      const arm = top + (isCut2 ? 1 : 2.5);
      put(x - 0.5, arm, 0.5, 1, CLAY);
      put(x + 6, arm, 0.5, 1, CLAY);
      [1, 4].forEach((q) => isBlinking === true || !isBusy ? put(x + q - 0.5, top + 2, 1.5, 0.5, INK) : put(x + q, top + 1.5, 1, 1.5, INK));
    });
    if (drop > 0) return;
    const swings = isBusy ? Math.floor(t / 9) % 3 : 0;
    times(2, (i) => put(x + 1 + i * 3, Math.min(top + 5, EDGE), 1, 1.5 - (swings === i + 1 ? 0.5 : 0), CLAY));
  };

  // src/art/scenes.ts
  var rowsIn = (h) => Math.floor((h - 1) / 4);
  var BLACK2 = "#0c1930";
  var TERM_GREEN2 = "#60e5dd";
  var TERM_GRAY2 = "#94add5";
  var COMMANDS = [[3, 4, 6], [4, 2, 7], [3, 3, 3, 5], [5, 8]];
  var OUTPUT = [[4, 7, 3, 6], [2, 5, 9, 4], [6, 3, 5], [3, 8, 2, 7], [5, 4, 4, 8], [2, 11, 3], [7, 5, 6]];
  var words = (x, y, room, lengths, first, rest) => {
    let at2 = 0;
    lengths.forEach((length, i) => {
      if (at2 < room) r(x + at2, y, Math.min(length, room - at2), 2, i === 0 ? first : rest);
      at2 += length + 1;
    });
    return x + Math.max(0, Math.min(at2, room));
  };
  var prompt = (x, y) => {
    if (paint.isCoarse) return r(x, y, 2, 2, TERM_GREEN2);
    r(x, y - 1, 1, 1, TERM_GREEN2);
    r(x + 1, y, 1, 1, TERM_GREEN2);
    r(x, y + 1, 1, 1, TERM_GREEN2);
  };
  var batchLine = (n, line, x, room) => {
    if (line > 0) return void words(x, 0, room, pick(OUTPUT, n * 3 + line), line === 3 ? TERM_GREEN2 : (n + line) % 3 === 0 ? GOLD : TERM_GRAY2, TERM_GRAY2);
    prompt(x, 1);
    words(x + 4, 0, room - 4, pick(COMMANDS, n), PAPER, PAPER);
  };
  var HATS2 = [GOLD, GREEN, BLUE, RED, "#ee8fb4", MINT, "#a89af0", PALE];
  var hatOf2 = (id) => pick(HATS2, id);
  var knownBy = ({ helpers }, id) => ({ color: hatOf2(id), worn: worn(helpers.find((one) => one.id === id)?.wears) });
  var isCut = ({ cut, leaving = -1, reads: reads2 }) => cut !== void 0 && leaving >= 0 && reads2 === void 0;
  var isLit = (t) => t % 10 < 6;
  var page2 = (x, y, w, rows, first, short, line) => within(x, y + 1, x + w, y + 1 + rows * 4, () => times(rows + 1, (j) => {
    const i = first - Math.ceil(short / 4) + j;
    line(i, y + 2 + (i - first) * 4 + short);
  }));
  var sweep = (x, y, w, by, before, after) => {
    const edge2 = x + Math.round(w * Math.max(0, Math.min(1, by)));
    within(x, y, edge2, y + 4, after);
    within(edge2, y, x + w, y + 4, before);
  };
  var SCREENS = {
    /** A terminal: a command is typed at the prompt, then its output prints line by line. */
    command(x, y, w, h, t, _, pause) {
      r(x, y, w, h, BLACK2);
      const rows = rowsIn(h);
      const p = t % 60;
      const isTyping2 = p < 32;
      const last2 = Math.floor(t / 60) * 5 + (isTyping2 ? 1 : 1 + Math.min(4, Math.floor((p - 32) / 4))) + 40;
      times(rows, (j) => {
        const i = last2 - rows + j;
        const top = y + 2 + j * 4;
        const room = w - 4;
        if (i % 5 !== 0) return words(x + 2, top, room, pick(OUTPUT, i), i % 5 === 4 ? TERM_GREEN2 : i % 3 === 0 ? GOLD : TERM_GRAY2, TERM_GRAY2);
        const isNow = i === last2 - 1;
        const typed = isNow && isTyping2 ? Math.floor(p * 0.75) : room - 4;
        prompt(x + 2, top);
        const end = words(x + 6, top, Math.min(room - 7, typed), pick(COMMANDS, i / 5), PAPER, PAPER);
        if (isNow && (pause === void 0 ? p < 26 || p % 6 < 3 : isLit(pause))) r(typed > 0 ? end + 1 : end, top - 1, 2, 3, TERM_GREEN2);
      });
    },
    /** A page filling with lines of writing. */
    reply(x, y, w, h, t, _, pause) {
      r(x, y, w, h, PAPER);
      const rows = rowsIn(h);
      const p = t % 12;
      const last2 = Math.floor(t / 12) + 1 + rows * 5;
      times(rows, (j) => {
        const i = last2 - rows + j;
        const isNow = j === rows - 1;
        const length = pick([0.5, 1, 0.9, 1, 0.6], i) * (w - 5);
        const typed = isNow ? Math.min(length, (p + 1) * length / 9) : length;
        r(x + 2, y + 2 + j * 4, typed, 2, i % 5 === 0 ? CLAY : LINE);
        if (isNow && (pause === void 0 || isLit(pause))) r(x + 3 + typed, y + 2 + j * 4, 1, 2, INK);
      });
    },
    /** An editor: one line is struck out and a new one typed in its place, then the next, on down an endless file. */
    code(x, y, w, h, t, _, pause) {
      r(x, y, w, h, "#162747");
      const rows = rowsIn(h);
      const edits = Math.max(1, rows - 2);
      const round = Math.floor(t / 56);
      const p = t % 56;
      const first = round - round % edits;
      const short = round > 0 && round === first ? Math.round(edits * 4 * Math.max(0, 1 - p / 5)) : 0;
      page2(x, y, w, rows, first, short, (i, top) => {
        const indent = pick([0, 3, 3, 6, 6, 3, 0, 3], i);
        const length = (w - 5 - indent) * pick([0.6, 0.8, 0.5, 0.75, 0.9, 0.6, 0.4, 0.8], i);
        const plain = (long) => {
          r(x + 2 + indent, top, long * 0.35, 2, pick([BLUE, GOLD, MINT], i));
          r(x + 3 + indent + long * 0.35, top, long * 0.6, 2, PALE);
        };
        const marked = (long, back, ink2) => {
          r(x + 1, top - 1, w - 2, 4, back);
          r(x + 2 + indent, top, long, 2, ink2);
        };
        const change2 = (by, before, after) => sweep(x + 1, top - 1, w - 2, by, before, after);
        const rewritten = () => plain((length * 1.1 - 1) / 0.95);
        const struck = () => marked(length * Math.min(1, (23 - p) / 7), "#5a2a2e", "#e0676f");
        const typed = Math.max(0, Math.min(length * 1.1, (p - 23) * 1.2));
        if (i > round + 1 || i < 1) return plain(length);
        if (i <= round) return rewritten();
        if (p < 23) return change2((p - 4) / 3, () => plain(length), struck);
        change2(p < 50 ? (p - 22) / 3 : (55 - p) / 3, p < 50 ? struck : rewritten, () => marked(typed, "#1f4a3a", MINT));
        if (pause === void 0 ? p < 46 : isLit(pause)) r(x + 3 + indent + typed, top, 1, 2, PAPER);
      });
    },
    /** A page being read, one highlighted line at a time. From its last line it scrolls on, until that line is the first. */
    read(x, y, w, h, t) {
      r(x, y, w, h, PAPER);
      const rows = rowsIn(h);
      const most = Math.max(1, rows - 1);
      const now = Math.floor(t / 7);
      const first = now - now % most;
      const short = now > 0 && now === first ? Math.round(most * 4 * (1 - t % 7 / 6)) : 0;
      page2(x, y, w, rows, first, short, (i, top) => {
        if (i === now) r(x + 1, top - 1, w - 2, 4, GOLD);
        if (i !== now || !paint.isCoarse) r(x + 2, top, pick([0.9, 1, 0.7, 0.95, 0.5, 1, 0.8], i) * (w - 5), 2, i === now ? INK : LINE);
      });
    },
    /** A browser: an address bar, then a page that loads, and scrolls on to more that loads. */
    web(x, y, w, h, t) {
      const p = t % 60;
      const round = Math.floor(t / 60);
      const rows = rowsIn(h - 14);
      const tall = h - 5;
      const short = round > 0 ? Math.round(tall * Math.max(0, 1 - p / 9)) : 0;
      const part = (top, n, loaded) => {
        within(x, top, x + w, top + 6 + (n > 0 ? 7 : Math.max(0, Math.min(7, (loaded - 8) * 2.4))), () => {
          r(x + 2, top + 6, w - 4, 7, BLUE);
          r(x + 4, top + 9, 6, 4, GREEN);
          r(x + w - 8, top + 7, 3, 3, GOLD);
        });
        times(rows, (j) => {
          if (loaded > 14 + j * 5) r(x + 2, top + 15 + j * 4, pick([1, 0.8, 0.95, 0.6], j + n) * (w - 5), 2, LINE);
        });
      };
      r(x, y, w, h, PAPER);
      within(x, y + 5, x + w, y + h, () => {
        if (short > 0) part(y + short - tall, round - 1, 60);
        part(y + short, round, p);
      });
      r(x, y, w, 4, PALE);
      r(x + 2, y + 1, w - 4, 2, PAPER);
      if (p < 30) r(x, y + 4, w * p / 30, 1, CLAY);
    },
    /** A bar for every agent, those that aren't beside him too. In a very narrow window, a call with up to two instead. */
    team(x, y, w, h, t, crew) {
      const { helpers, room, most: allowed = MOST_HELPERS } = crew;
      if (helpers.length === 0) return blank(x, y, w, h, t);
      r(x, y, w, h, INK);
      if (room > 0 || allowed < MOST_HELPERS) {
        const agents = everyAgent(crew);
        const easily = Math.floor((h - 1) / 4);
        const most = agents.length > 3 * easily && !paint.isCoarse ? Math.floor(h / 4) : easily;
        const across = Math.min(3, Math.ceil(agents.length / most));
        const down = Math.min(most, Math.ceil(agents.length / across));
        const gap2 = Math.max(4, Math.min(8, Math.floor((h - 1) / down)));
        const thick = gap2 > 5 ? 3 : 2;
        const wide = Math.floor((w - 3) / across);
        const first = y + Math.floor((h - down * gap2 + gap2 - thick) / 2);
        return agents.slice(0, across * down).forEach((helper, i) => {
          const left = x + 2 + Math.floor(i / down) * wide;
          const top = first + i % down * gap2;
          const from = across === 1 ? 5 : across === 2 ? 3 : 0;
          const long = wide - from - 1;
          const soFar = Math.min(0.92, 1 - 1 / (1 + helper.age / 300));
          const filled = helper.cut === void 0 ? soFar + (1 - soFar) * ease(helper.leaving ?? 0, 0, 5) : soFar;
          const ink2 = isCut(helper) ? GRAY : hatOf2(helper.id);
          if (from > 0) r(left, top, from - 2 + (across === 2 ? 1 : 0), thick, ink2);
          r(left + from, top, long, thick, "#2f4468");
          r(left + from, top, Math.max(1, filled * long), thick, ink2);
        });
      }
      const calls2 = helpers.slice(0, 2);
      const tile2 = Math.floor((w - 1 - calls2.length) / calls2.length);
      calls2.forEach((helper, i) => {
        const { id, isBlinking } = helper;
        const left = x + 1 + i * (tile2 + 1);
        if (isCut(helper)) return callDrops(left, y + 1, tile2, h - 2, helper.cut === "failed");
        const middle = left + Math.floor(tile2 / 2);
        const p = t + i * 13;
        const tap = p % 26 < 19 ? Math.floor(p / 2) % 2 : -1;
        const top = y + Math.floor(h / 2) - 4 + (tap === 1 ? 1 : 0);
        const desk = y + Math.floor(h / 2) + 2;
        const { color, worn: on } = knownBy(crew, id);
        r(left, y + 1, tile2, h - 2, "#223759");
        miniCloud(middle - 6, top, desk + 5 - top);
        if (on === void 0) ownHat(middle - 6, top, color);
        within(left, y + 1, left + tile2, desk + 5, () => on?.body(middle - 6, top, desk + 5));
        on?.face(middle - 4, top + 2);
        if (isBlinking === true) {
          r(middle - 4, top + 3, 2, 1, INK);
          r(middle + 2, top + 3, 2, 1, INK);
        } else {
          r(middle - 4, top + 2, 1, 2, INK);
          r(middle + 3, top + 2, 1, 2, INK);
        }
        r(middle - 5, desk, 10, 5, PALE);
        r(middle - 1, desk + 2, 2, 1, CLAY);
        r(middle - 7, desk + 5, 14, 1, GRAY);
        r(middle - 7, desk + (tap === 0 ? 3 : 2), 2, 2, HAND);
        r(middle + 5, desk + (tap === 1 ? 3 : 2), 2, 2, HAND);
      });
    },
    stuck: signal
  };
  var RESTS2 = {
    command: (t) => Math.ceil(t / 60) * 60,
    reply: (t) => Math.max(t, t - t % 12 + 8),
    code: (t) => Math.max(t, t - t % 56 + 46) + (t % 56 > 52 ? 102 - t % 56 : 0),
    read: (t) => t - t % 7 + 6,
    web: (t) => Math.max(t, t - t % 60 + 30),
    team: (t) => t,
    stuck: signalRest
  };
  var restOf2 = ({ act, t }) => act === "zeds" ? t : RESTS2[act](t);
  var blank = (x, y, w, h, t) => {
    r(x, y, w, h, BLACK2);
    prompt(x + 2, y + 2);
    if (t % 10 < 5) r(x + 6, y + 1, 2, 3, TERM_GREEN2);
  };
  var tapOf = ({ hands, beat, isPressing }) => {
    if (hands === "still") return isPressing === true ? 1 : -1;
    if (hands === "try") return beat % TRY < 3 ? 1 : -1;
    if (hands === "scroll") return beat % 14 < 2 ? 1 : -1;
    return beat % 30 < 24 ? Math.floor(beat / 2) % 2 : -1;
  };
  var HOPS = { type: [48, 60], scroll: [16, 64], try: [16, TRY] };
  var isFromRight = (beat) => Math.floor(beat / 8) % 2 === 1;
  var handsFor = (scene2) => scene2 === "command" || scene2 === "reply" || scene2 === "code" ? "type" : scene2 === "stuck" ? "try" : "scroll";
  var handsRest = (scene2, computer2, beat) => {
    const hands = handsFor(scene2);
    if (computer2 !== HOPPER && hands === "try") return beat % TRY < 3 ? void 0 : 0;
    if (computer2 !== HOPPER) return hands === "type" ? beat % 30 < 24 && beat % 2 === 1 ? void 0 : 0 : beat % 14 === 1 ? void 0 : 0;
    const [lasts, again] = HOPS[hands];
    const p = beat % again;
    if (p >= lasts) return 0;
    if (p % 8 > 0 && p % 8 < 6) return void 0;
    return isFromRight(p + 2) ? 8 : 0;
  };
  var watch = (left, y, pose) => {
    const [across, down] = [left + paint.lean + (pose.aside ? -3 : pose.ex ?? 0), y + Math.round(paint.dip) + (pose.ey ?? 0) - (pose.isThinking === true ? 1 : 0)];
    if (paint.turned === 0) eyes(across, down, pose.look ?? "open");
    else turnedFace(paint.head[0], Math.round(across), Math.round(down), 12);
  };
  var monitor = (screen) => {
    if (paint.isCoarse) r(60, 33, 8, 12, GRAY);
    else r(61, 33, 6, 12, GRAY);
    r(46, 4, 36, 30, GRAY);
    screen(48, 6, 32, 26);
    r(53, 44, 22, 4, PALE);
  };
  var computer = (about, draw2) => ({ ...about, draw: (pose) => draw2(pose, about.desk) });
  var COMPUTER_LIST = [
    // Right up against it, one stub on the keys.
    computer(
      {
        id: "laptop",
        name: "Laptop",
        head: 27,
        front: 16,
        place: { glass: [48, 14, 32, 25], middle: 24, eyes: 31, stub: [8, 35], side: [37, 25], pass: [31, 35], hands: [void 0, [39, 35]] },
        desk: {
          behind: (screen) => {
            r(46, 12, 36, 30, GRAY);
            screen(48, 14, 32, 25);
          },
          keys: () => {
            r(40, 41, 44, 4, PALE);
            r(40, 45, 44, 3, GRAY);
            keys(43, 42, 10, 4);
          }
        },
        bed: () => ON_LAPTOP
      },
      (pose, desk) => {
        const down = tapOf(pose) === 1 ? 1 : 0;
        const { lift: lift2 = 0, low } = pose;
        desk.behind(pose.screen);
        desk.keys();
        legs(12, 44);
        stub(8, 35 + down - lift2);
        stub(35, 35 + down, true);
        body(12, 27 + down, 17 - down);
        hand(39, (down ? 38 : 35) + (low?.[1] ?? 0));
        watch(19, 31 + down, pose);
      }
    ),
    // Too small to reach, so he hops from key to key.
    computer(
      {
        id: "giant",
        name: "Giant keyboard",
        head: 20,
        front: 16,
        place: { glass: [46, 8, 34, 28], middle: 18, eyes: 24, stub: [2, 28], side: [33, 21], pass: [29, 29], hands: [void 0, void 0] },
        desk: {
          // The screen stands on a foot of its own, clear of the keyboard.
          behind: (screen) => {
            r(44, 6, 38, 34, GRAY);
            screen(46, 8, 34, 28);
            r(60, 40, 6, 5, GRAY);
            r(53, 45, 20, 3, PALE);
          },
          keys: () => {
            r(2, 40, 39, 4, PALE);
            r(2, 44, 39, 4, GRAY);
            keys(5, 41, 9, 4);
          }
        },
        bed: onGiant
      },
      (pose, desk) => {
        const [lasts, again] = pose.hands === "still" ? [0, Infinity] : HOPS[pose.hands];
        const beat = pose.beat % again;
        const isHopping = beat < lasts;
        const u = isHopping ? beat % 8 / 8 : 0;
        const isLeft = isFromRight(beat) && (isHopping || pose.hands === "still");
        const height = u < 0.75 ? Math.round(Math.sin(u / 0.75 * Math.PI) * 5) : 0;
        const across = 8 * Math.min(1, u / 0.75);
        const x = isLeft ? 14 - across : 6 + across;
        const lift2 = height > 0 ? 2 : 0;
        desk.behind(pose.screen);
        desk.keys();
        if (u >= 0.75) r((isLeft ? 6 : 14) + 2, 40, 20, 2, GOLD);
        legs(x, 36 - height);
        stub(x - 4, 28 - height - lift2 - (pose.lift ?? 0));
        stub(x + 23, 28 - height - lift2, true);
        body(x, 20 - height);
        watch(x + 7, 24 - height, pose);
      }
    ),
    // Behind it, both stubs going, glancing across at the monitor.
    computer(
      {
        id: "big",
        name: "Big keyboard",
        head: 23,
        front: 16,
        place: { glass: [48, 6, 32, 26], middle: 24, eyes: 27, stub: [8, 32], side: [37, 20], pass: [35, 22], hands: [[8, 36], [36, 36]] },
        desk: {
          behind: monitor,
          keys: () => {
            r(4, 42, 40, 4, PALE);
            r(4, 46, 40, 2, GRAY);
            keys(7, 43, 9, 4);
          }
        },
        bed: () => ON_BIG
      },
      (pose, desk) => {
        const tap = tapOf(pose);
        const down = tap === 1 ? 1 : 0;
        const { lift: lift2 = 0, low } = pose;
        desk.behind(pose.screen);
        stub(8, 32 + down - lift2);
        stub(35, 32 + down, true);
        body(12, 23 + down, 20);
        watch(19, 27 + down, pose);
        desk.keys();
        hand(8 - lift2 / 3, (tap === 0 ? 39 : 36) - lift2 * 2 + (low?.[0] ?? 0));
        hand(36, (tap === 1 ? 39 : 36) + (low?.[1] ?? 0));
      }
    ),
    // Sitting on the floor with just his toes out, the keyboard pulled in close.
    computer(
      {
        id: "small",
        name: "Small keyboard",
        head: 28,
        front: 16,
        place: { glass: [48, 6, 32, 26], middle: 22, eyes: 32, stub: [6, 36], side: [36, 21], pass: [34, 22], hands: [void 0, [36, 37]] },
        desk: {
          behind: monitor,
          keys: () => {
            r(34, 44, 16, 4, PALE);
            keys(36, 45, 5, 3);
          }
        },
        bed: () => ON_SMALL
      },
      (pose, desk) => {
        const down = tapOf(pose) === 1 ? 1 : 0;
        desk.behind(pose.screen);
        stub(6, 36 + down - (pose.lift ?? 0));
        stub(33, 36 + down, true);
        body(10, 28 + down, 18 - down);
        r(12, 46, 5, 2, HAND);
        r(27, 46, 5, 2, HAND);
        watch(17, 32 + down, pose);
        desk.keys();
        hand(36, (down ? 40 : 37) + (pose.low?.[1] ?? 0));
      }
    ),
    // Facing out behind it, his work in a window beside him.
    computer(
      {
        id: "behind",
        name: "Behind the laptop",
        head: 20,
        front: 12,
        place: { glass: [44, 6, 36, 24], middle: 22, eyes: 24, stub: [3, 28], side: [35, 18], pass: [31, 20], hands: [[2, 41], [38, 41]] },
        desk: {
          behind: (screen) => {
            r(42, 2, 40, 30, GRAY);
            r(42, 2, 40, 4, PALE);
            r(44, 3, 2, 2, RED);
            r(47, 3, 2, 2, GOLD);
            r(50, 3, 2, 2, GREEN);
            screen(44, 6, 36, 24);
          },
          keys: () => {
            r(6, 32, 32, 14, PALE);
            if (paint.isCoarse) r(20, 32, 8, 8, TERMINAL_BADGE);
            else {
              r(17, 35, 10, 8, HAND);
              r(16, 36, 12, 6, HAND);
              promptMark(17.5, 36.5);
            }
            r(2, 45, 40, 3, GRAY);
          }
        },
        bed: () => OVER_LID
      },
      (pose, desk) => {
        const tap = tapOf(pose);
        const down = tap === 1 ? 1 : 0;
        const { lift: lift2 = 0, low } = pose;
        const look = pose.hands === "still" || pose.hands === "try" ? 0 : pick([0, 1, 1, 0], Math.floor(pose.t / 9));
        desk.behind(pose.screen);
        paint.lid = 32;
        body(10, 20 + down, 14);
        delete paint.lid;
        watch(15 + look, 24 + down, pose);
        desk.keys();
        hand(2 + lift2 * 0.8, (tap === 0 ? 38 : 41) - lift2 * 2.6 + (low?.[0] ?? 0));
        hand(38, (tap === 1 ? 38 : 41) + (low?.[1] ?? 0));
      }
    )
  ];
  var COMPUTER = { id: "computer", title: "At the computer", when: "One for each answer, until it is done", turns: COMPUTER_LIST };
  var COMPUTERS = COMPUTER_LIST.length;
  var computerAt = (place) => pick(COMPUTER_LIST, place);
  var HOPPER = COMPUTER_LIST.findIndex(({ id }) => id === "giant");
  var JUMP = 13;
  var SPARKS = [3, 11];
  var jumpAt = (t, high) => {
    const arc3 = (from, to) => t <= from || t >= to ? 0 : (t - from) / (to - from);
    const hop = (p) => 4 * p * (1 - p);
    const give = (p) => Math.sin(p * Math.PI);
    return {
      up: high * (hop(arc3(1.5, 7)) + 0.5 * hop(arc3(8, 11.7))),
      squash: high * (0.22 * give(arc3(0, 1.5)) + 0.22 * give(arc3(7, 8)) + 0.15 * give(arc3(11.7, JUMP)))
    };
  };
  var stand = (look, glance = 0, arms = 0, squash2 = 0) => {
    legs(12, 44);
    stub(8, 36 - arms + squash2);
    stub(35, 36 - arms + squash2, true);
    body(12, 28 + squash2, 16 - squash2);
    eyes(16 + glance, 32 + squash2, look, 14);
  };
  var smiles = (t, arms = 0, squash2 = 0) => stand(t < 23 ? "happy" : "open", 0, arms, squash2);
  var hopsTwice = (t) => {
    const { up, squash: squash2 } = jumpAt(t, 7);
    if (t >= SPARKS[0] && t < SPARKS[1]) {
      const u = (t - SPARKS[0]) / (SPARKS[1] - SPARKS[0]);
      const spread = 1 - (1 - u) ** 2;
      const sparks = [[-20, -8, GOLD], [-11, -15, GREEN], [0, -18, PALE], [11, -15, RED], [20, -8, GOLD]];
      sparks.forEach(([dx, dy, color]) => r(23 + dx * spread, 28 + dy * spread, u > 0.7 ? 1 : 2, u > 0.7 ? 1 : 2, color));
    }
    paint.drop -= up;
    smiles(t, Math.min(4, up), Math.round(squash2));
  };
  var CHEER = {
    id: "done",
    title: "Finished",
    when: "Once an answer is done",
    mayBeNone: true,
    without: "He only smiles.",
    turns: [{ id: "hops", name: "Hops twice", lasts: JUMP, still: 6, draw: hopsTwice }]
  };
  var letterZ = (x, y, isBig, first, last2) => {
    const rows = isBig ? ["####", "..#.", ".#..", "####"] : ["###", ".#.", "###"];
    rows.forEach((row2, j) => {
      if (j < first || j > last2) return;
      const from = row2.indexOf("#");
      r(x + from * 2, y + j * 2, (row2.lastIndexOf("#") - from + 1) * 2, 2, LINE);
    });
  };
  var littleScreen = (x, y, kind, t, frame2) => {
    const back = kind === 0 ? BLACK2 : kind === 1 ? PAPER : "#162747";
    const last2 = Math.floor(t / 14);
    const lines = (many, line) => times(many, (j) => {
      const i = last2 + j;
      const indent = kind === 0 && i % 3 === 0 ? 2 : kind === 2 ? pick([0, 2, 2, 4, 2], i) : 0;
      const whole = Math.min(12 - indent, pick([9, 6, 11, 4, 8, 10, 5], i));
      line(i, j, indent, j === many - 1 ? Math.min(whole, t % 14 * 1.1) : whole);
    });
    if (paint.isCoarse) {
      r(x + 1, y + 1, 12, 10, back);
      return paint.isCoarsest ? void 0 : lines(2, (_, j, indent, long) => r(x + 2 + indent, y + 3 + j * 4, Math.min(long, 9 - indent), 2, frame2));
    }
    r(x, y, 14, 11, back);
    lines(4, (i, j, indent, long) => {
      const color = kind === 0 ? TERM_GREEN2 : kind === 1 ? i % 4 === 0 ? CLAY : LINE : pick([BLUE, PALE, GOLD, MINT, PALE], i);
      if (kind === 0 && i % 3 === 0) r(x + 1, y + 1 + j * 2.5, 1, 1, GOLD);
      r(x + 1 + indent, y + 1 + j * 2.5, long, 1, color);
    });
  };
  var helperAt = (left, helper, { color, worn: on }, tiny) => {
    const { id, age, cut, drop: down = 0, stride = 0, isBlinking, reads: reads2 } = helper;
    const leaving = cut === void 0 && reads2 === void 0 ? helper.leaving : void 0;
    const { ey, isNodding: isNodding2 } = reads2 === void 0 ? { ey: 0, isNodding: false } : attends(reads2);
    const holds2 = reads2 !== void 0 && isHolding(reads2);
    paint.origin = left + INSET - (paint.isCoarse ? 1 : 0);
    paint.drop = down;
    const sitting = () => paint.isCoarse ? void 0 : tiny.forEach((one) => tinyAt(one, hatOf2(one.id)));
    if (isCut(helper)) {
      gaveOut(helper.leaving ?? 0, cut === "failed", color, isBlinking === true, on);
      return sitting();
    }
    const t = age + id * 13;
    const isDone = leaving !== void 0;
    const isDown = !isDone && reads2 === void 0 && t % 26 < 19 && Math.floor(t / 2) % 2 === 1;
    const { up, squash: squash2 } = jumpAt(leaving ?? 0, 4);
    const give = Math.round(squash2);
    const top = 37 + ((isDown || isNodding2) && !paint.isCoarse ? 1 : 0) + give;
    const frame2 = on === void 0 ? GRAY : color;
    r(17, 32, 16, paint.isCoarse ? 16 : 13, frame2);
    littleScreen(18, 33, id % 3, t, frame2);
    sitting();
    if (reads2?.how === "face") hisFace(18, 33, reads2, frame2);
    if (holds2) heldPage(reads2);
    if (!paint.isCoarse) {
      r(14, 45, 20, 2, PALE);
      r(14, 47, 20, 1, GRAY);
    }
    if (isDone && leaving >= SPARKS[0] && leaving < SPARKS[1] - 1) {
      const u = (leaving - SPARKS[0]) / (SPARKS[1] - 1 - SPARKS[0]);
      const spread = 1 - (1 - u) ** 2;
      const size = u > 0.6 ? 0.5 : 1;
      [[-6, -4], [0, -7], [6, -4]].forEach(([dx, dy]) => put(7 + Math.round(dx * spread * 2) / 2, 30 + Math.round(dy * spread * 2) / 2, size, size, GOLD));
    }
    paint.drop = down - up;
    miniLegs(0, stride);
    const pieces = (draw2) => {
      const { length } = paint.parts;
      draw2();
      return paint.parts.slice(length).map((_, i) => length + i);
    };
    const [leftAt, rightAt] = [top + (isDone ? 2 : 4), top + (isDone || holds2 ? 2 : 4)];
    r(0, leftAt, 2, 2, CLAY);
    on?.arm(0, leftAt, false);
    const arm = pieces(() => {
      r(12, rightAt, 2, 2, CLAY);
      on?.arm(13, rightAt, true);
    });
    on?.side(0, leftAt + 2, top + 5, false);
    on?.side(13, rightAt + 2, top + 5, true);
    miniCloud(1, top, 46 - top);
    if (on === void 0) ownHat(1, top, color);
    else on.body(1, top, 46);
    const grip = Math.round(isDown ? 43 : holds2 ? holdsAt(reads2) : 41);
    const hold = pieces(() => {
      if (isDone) return;
      r(13, grip, 2, 2, HAND);
      on?.arm(13, grip, true);
    });
    Object.assign(clicked, { arm: [...arm, ...hold], sew: (by) => on?.side(13, rightAt + 2 - by, top + 5, true), face: on?.face });
    if (clicked.mini?.(id) === true) return;
    on?.face(4, top + 2 + (isDone || isNodding2 ? 0 : ey));
    miniEyes().forEach((q) => {
      if (isDone && !paint.isCoarse) {
        r(q - 1, top + 3, 1, 1, INK);
        r(q, top + 2, 1, 1, INK);
        r(q + 1, top + 3, 1, 1, INK);
      } else if (isBlinking === true || isNodding2) r(q - 1, top + 3, 2, 1, INK);
      else r(q, top + 2 + ey, 1, 2, INK);
    });
  };
  var isScreenAct = (scene2) => Object.hasOwn(SCREENS, scene2);
  var everyAgent = ({ helpers, tiny = [] }) => {
    const others = tiny.filter((one) => !helpers.some(({ id }) => id === one.id));
    return [...helpers.flatMap((helper) => [helper, ...others.filter(({ of: of2 }) => of2 === helper.id)]), ...others.filter(({ of: of2 }) => !helpers.some(({ id }) => id === of2))];
  };
  var ALONE = { helpers: [], room: 0 };
  var WAKES_AT = 9;
  var frame = (scene2, t, computer2, shown, crew = ALONE, down = 0, idle2, isBlinking = false, between2 = {}) => {
    paint.isBlinking = isBlinking;
    paint.parts = [];
    const { helpers, room } = crew;
    const { cover, aloft = 1, isResting = false, leaving = 0, off = 0, cap = 1, cocoa = 1, show: show2, planes = [], rung, guests = [{}, {}] } = between2;
    const his = room * HELPER_WIDTH;
    const isBeside = ({ place, isHidden }) => place <= room - 1 && isHidden !== true;
    helpers.filter(isBeside).forEach((helper) => helperAt(his - (helper.place + 1) * HELPER_WIDTH, helper, knownBy(crew, helper.id), (crew.tiny ?? []).filter(({ of: of2 }) => of2 === helper.id)));
    paint.origin = his + LEFT;
    paint.drop = down;
    dress(between2.outfit, between2.cap);
    const resting = (x, y, w, h, what) => what === void 0 ? blank(x, y, w, h, t) : what.act === "zeds" ? zeds(x, y, w, h, what.t) : SCREENS[what.act](x, y, w, h, restOf2(what), crew, t);
    const covering = (now) => (x, y, w, h) => {
      if (cover === void 0) now(x, y, w, h);
      else {
        const edge2 = y + Math.round(h * cover.by);
        within(x, edge2, x + w, y + h, () => resting(x, y, w, h, cover.from));
        within(x, y, x + w, edge2, () => now(x, y, w, h));
      }
      if (show2 !== void 0 && staged?.screen !== void 0) {
        const edge2 = y + Math.round(h * (show2.isOver === true ? 1 - show2.over : show2.over));
        within(x, show2.isOver === true ? edge2 : y, x + w, show2.isOver === true ? y + h : edge2, staged.screen);
      }
      if (off > 0) goesOff(x, y, w, h, off);
    };
    const hisBeat = show2?.keys ?? between2.beat;
    const staged = show2 && stage(show2, computerAt(computer2).place, computer2 === HOPPER && isFromRight(hisBeat ?? 0), (id) => knownBy(crew, id));
    const attending = ({ ex, ey, isAside: aside, look, lift: lift2, low }) => ({ ex, ey, aside, look, lift: lift2, low, hands: show2?.keys === void 0 ? "still" : "type" });
    const isCalled = helpers.some((helper) => isCut(helper) && isBeside(helper) && isIn(helper.leaving ?? 0, ...NOTICED));
    const thoughtAt = (beat, at2, size) => thought(computer2 === HOPPER && isFromRight(beat) ? 8 : 0, computerAt(computer2).head, at2, size);
    const silly = between2.silly && SILLIES[between2.silly.which];
    const { t: into = 0, into: still = 1 } = between2.silly ?? {};
    const daft = (ex, ey) => {
      const { dip = 0, lean = 0, turned = 0, arms = [0, 0], feet = [0, 0], offKeys = 0, ex: x = ex, ey: y = ey, look = "open" } = silly?.pose(into) ?? {};
      const back = (from, to) => from + (to - from) * still;
      return { dip: dip * still, lean: lean * still, turned: turned * still, arms: [arms[0] * still, arms[1] * still], feet, offKeys: offKeys * still, ex: back(ex, x), ey: back(ey, y), look: still < 0.5 ? "open" : look };
    };
    const no = between2.shake === void 0 ? void 0 : shaking(between2.shake, scene2 !== "idle");
    const refusing = no && { aside: false, ex: no.ex };
    paint.lean = no?.lean ?? 0;
    if (scene2 === "think" || scene2 === "pause" || scene2 === "lost") {
      const beat = hisBeat ?? 0;
      const { dip, lean, turned, arms, offKeys, ex, ey, look } = daft(0, 0);
      if (silly !== void 0) Object.assign(paint, { dip, lean, turned: Math.round(turned), raised: arms });
      computerAt(computer2).draw({
        t,
        beat,
        hands: "still",
        // He sits turned a little toward his screen, so any further and an eye would be off his face.
        ...silly !== void 0 && { ex: Math.min(2, ex), ey, look, low: [14 * offKeys, 14 * offKeys] },
        aside: isCalled,
        isPressing: off > 0 && off < 0.4,
        isThinking: scene2 === "think",
        screen: covering((x, y, w, h) => resting(x, y, w, h, shown)),
        ...refusing,
        ...staged && attending(staged)
      });
      Object.assign(paint, { dip: 0, turned: 0, raised: [0, 0] });
      if (silly !== void 0) silly.draw(into, { x: computer2 === HOPPER && isFromRight(beat) ? 8 : 0, y: computerAt(computer2).head, size: aloft, front: computerAt(computer2).front, into: still, plain: t });
      else if (scene2 === "think") thoughtAt(beat, t, aloft);
    } else if (isScreenAct(scene2)) {
      const tries = scene2 === "stuck" ? trying(t, shown?.t ?? t, leaving) : void 0;
      paint.lean += tries?.lean ?? 0;
      paint.shrug = tries?.shrug ?? 0;
      computerAt(computer2).draw({
        t,
        beat: hisBeat ?? t,
        hands: isResting ? "still" : handsFor(scene2),
        isPressing: off > 0 && off < 0.4,
        ex: tries?.ex,
        look: tries?.look,
        aside: isCalled || scene2 === "team" && helpers.some(isBeside) && t % 70 > 44,
        screen: covering((x, y, w, h) => SCREENS[scene2](x, y, w, h, shown?.t ?? t, crew)),
        ...refusing,
        ...staged && attending(staged)
      });
      paint.shrug = 0;
    } else if (scene2 === "ponder") {
      const looks = t % 60 < 34 ? 2 : -1;
      if (silly === void 0) {
        him2({ ex: looks, ey: -1 });
        thought(0, 28, t, aloft);
      } else {
        const { dip, lean, turned, arms, feet, ex, ey, look } = daft(looks, -1);
        const pose = { squash: dip, lean, left: arms[0], right: arms[1], ex, ey, look, feet: [feet[0], feet[1], feet[0], feet[1]] };
        if (Math.round(turned) === 0) him2(pose);
        else turning(turned, pose);
        silly.draw(into, { x: 0, y: 28, size: aloft, front: 16, into: still, plain: t });
      }
    } else if (scene2 === "done") {
      ;
      (CHEER.turns[between2.cheer ?? 0]?.draw ?? smiles)(t);
    } else if (scene2 === "sleep") {
      const breath = t % 30 < 15 ? 0 : 1;
      legs(12, 44);
      stub(8, 36);
      stub(35, 36, true);
      body(12, 28 + breath, 16 - breath);
      eyes(16, 32 + breath, (rung ?? 0) > WAKES_AT ? "open" : "shut", 14);
      nightcap(28 + breath, between2.cap ?? 0);
      [0, 20, 40].forEach((offset) => {
        const u = (t + offset) % 60;
        const rows = u < 18 ? 3 : 4;
        if (u < 46 && u <= t) letterZ(42 + u * 0.46, 20 - u * 0.42, u >= 18, rows - Math.min(46 - u, Math.ceil(rows * aloft)), u);
      });
    } else if (scene2 === "spent") goodnight(t, cap, cocoa, leaving, (rung ?? 0) > WAKES_AT);
    else if (scene2 === "nap") {
      const page3 = shown?.act === "zeds" ? shown.t : FULL_PAGE;
      const { bed, desk, place } = computerAt(computer2);
      napping(bed(isFromRight(hisBeat ?? 0)), desk, place.glass[0], covering((x, y, w, h) => zeds(x, y, w, h, page3)), { t, rung, leaving }, between2.clock);
    } else if (scene2 === "flop") flopped({ t, rung, leaving });
    else if (scene2 === "bar") atTheBar({ t, rung, leaving }, guests, between2.clock);
    else if (between2.arriving !== void 0) arrive(between2.arriving.which, between2.arriving.t);
    else if (scene2 === "compact") compacting(between2.press ?? { n: Math.floor(t / ROUND2), p: t % ROUND2, up: 1, sat: 1 }, batchLine, isCalled);
    else {
      const passing = idle2 === void 0 ? void 0 : IDLES[idle2.which];
      const { over, how } = between2.leftOn ?? {};
      const isGlad = over !== void 0 && over > 5 && how === "completed";
      if (passing === void 0 || idle2 === void 0) stand(isGlad ? "happy" : "open", no !== void 0 ? no.ex + no.lean : isCalled ? -3 : isGlad ? 1 : over !== void 0 ? 3 : 0);
      else {
        paint.into = idle2.into ?? 1;
        passing.draw(idle2.t, Math.min(idle2.free ?? 0, his));
        paint.into = 1;
      }
    }
    paint.lean = 0;
    if (staged?.thought !== void 0) thoughtAt(hisBeat ?? 0, staged.thought.t, staged.thought.size);
    sew();
    if (between2.leftOn !== void 0) leftOn(between2.leftOn);
    if (between2.clock !== void 0 && (scene2 === "flop" || scene2 === "spent" || scene2 === "sleep")) clock(between2.clock);
    staged?.front?.();
    if (planes.length > 0) {
      paint.origin = paint.drop = 0;
      within(0, 0, his + WIDTH, HEIGHT, () => planes.forEach((plane2) => flying(plane2, plane2.place ?? helpers.find(({ id }) => id === plane2.to)?.place ?? 0, room)));
    }
    return paint.parts;
  };

  // src/art/motion.ts
  var FRAME_MS = 33;
  var FRAMES_PER_TICK = 3;
  var LEAST_THINKING = 8;
  var LEAST_WORKING = 15;
  var LEAST_DONE = 12;
  var DONE_FOR = 28;
  var LINGER = 10;
  var PAUSE_FOR = 300;
  var ASLEEP_AFTER = 3e3;
  var FIRST_IDLE = 40;
  var IDLE_GAP = 400;
  var FIRST_SILLY = 40;
  var SILLY_GAP = 200;
  var REMEMBERS = 12;
  var RISE = 13;
  var DUCK = 8;
  var WALK = 21;
  var FINISH = 15;
  var PUT_AWAY = 12;
  var ALOFT = 6;
  var COVER = 6;
  var HELPER_HEIGHT = 16;
  var DRESSED_HEIGHT = 28;
  var APART2 = 4;
  var TINY_RISE = 10;
  var SLOWLY = 0.55;
  var STAGGER = 2;
  var GETS_THROUGH = 24;
  var GOES_OFF = 15;
  var DON = 18;
  var DOFF = 14;
  var CLOCK_UP = 15;
  var CLOCK_GOES = 1.5;
  var TERMINAL_HEIGHT = 26;
  var LEAVES_ON = 7;
  var IS_NEWS = 100;
  var COMES_UP = 26;
  var SINKS = 30;
  var SINKS_FAST = 16;
  var SITS_DOWN = 9;
  var FROM_DESK = 39;
  var HURRIES = 1.5;
  var WINDING_DOWN = LINGER + Math.round((DUCK + RISE) / FRAMES_PER_TICK) + DONE_FOR;
  var BLINK = 2;
  var BLINK_GAP = [30, 70];
  var DOUBLE_GAP = 2;
  var DOUBLES = 0.2;
  var gap = () => BLINK_GAP[0] + Math.floor(Math.random() * (BLINK_GAP[1] - BLINK_GAP[0] + 1));
  var lids = () => ({ shut: 0, next: gap(), isSecond: false });
  var blink = (eyes2) => {
    if (eyes2.shut > 0) {
      eyes2.shut -= 1;
      return;
    }
    eyes2.next -= 1;
    if (eyes2.next > 0) return;
    const isDouble = !eyes2.isSecond && Math.random() < DOUBLES;
    Object.assign(eyes2, { shut: BLINK, next: isDouble ? DOUBLE_GAP : gap(), isSecond: isDouble });
  };
  var LOOKS2 = 5;
  var nextLook = (stays, leaves = [], had) => {
    const many = Array.from({ length: LOOKS2 }, (_, look) => [...stays, ...stays, ...leaves].filter((one) => one === look).length);
    const fewest = Math.min(...many);
    return had !== void 0 && many[had] === fewest ? had : many.indexOf(fewest);
  };
  var newMini = ({ doing, helpers, tiny, wants }, id) => {
    const place = helpers.length;
    const look = doing.looks?.find((one) => one.id === id)?.look ?? nextLook(helpers.filter(({ leaving }) => leaving === void 0).map(({ look: look2 }) => look2), helpers.filter(({ leaving }) => leaving !== void 0).map(({ look: look2 }) => look2));
    return { id, age: tiny.find((one) => one.id === id)?.age ?? 0, place, from: place, to: place, risen: 0, walked: WALK, ducked: 0, isHidden: true, lids: lids(), look, wears: wants.minis[look] ?? NOTHING };
  };
  var newSmall = ({ id, of: of2 }) => ({ id, of: of2, age: 0, risen: 0, ducked: 0, drop: TINY_HEIGHT, lids: lids() });
  var popUp2 = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
  var duck = (p) => p * p;
  var downAt2 = (frames) => frames < DUCK ? duck(frames / DUCK) : 1 - popUp2((frames - DUCK) / RISE);
  var stroll = (p) => (1 - Math.cos(p * Math.PI)) / 2;
  var cheersFor = ({ cheer }) => CHEER.turns[cheer ?? -1]?.lasts ?? 0;
  var leastFor = (scene2) => {
    if (scene2 === "think" || scene2 === "ponder") return LEAST_THINKING;
    if (scene2 === "done") return LEAST_DONE;
    return isScreenAct(scene2) ? LEAST_WORKING : 0;
  };
  var hasThought = (scene2) => scene2 === "think" || scene2 === "ponder";
  var hasAloft = (scene2) => hasThought(scene2) || scene2 === "sleep";
  var fullAloft = (scene2) => hasAloft(scene2) ? ALOFT : 0;
  var seatOf = (scene2, computer2) => scene2 === "think" || scene2 === "pause" || scene2 === "lost" || scene2 === "nap" || isScreenAct(scene2) ? computer2 : -1;
  var sceneOf = ({ act, spent }) => {
    if (act !== "spent" || spent === void 0) return act;
    if (spent.how === "slump") return spent.isAtDesk ? "nap" : "flop";
    return spent.how === "bar" ? "bar" : "spent";
  };
  var isSpent = (scene2) => scene2 === "spent" || scene2 === "nap" || scene2 === "flop" || scene2 === "bar";
  var isOutOfUsage = ({ scene: scene2, cap }) => isSpent(scene2) || scene2 === "sleep" && cap > 0;
  var isNapping = ({ scene: scene2 }) => scene2 === "nap" || scene2 === "flop";
  var isSameSeat = (live2) => seatOf(live2.scene, live2.computer) === seatOf(live2.wanted, live2.doing.computer);
  var STRETCHES = IDLES.findIndex(({ name }) => name === "Stretches");
  var isDressing = (live2) => live2.isChanging === true && live2.wanted === live2.scene && isSameSeat(live2);
  var isAway = ({ idle: idle2 }) => idle2 !== void 0 && idle2.away === void 0 && (IDLES[idle2.which]?.at?.(idle2.t, idle2.free ?? 0) ?? 0) < -OWN;
  var needsTheirPlace = ({ idle: idle2 }) => {
    const { at: at2, lasts } = IDLES[idle2?.which ?? -1] ?? { lasts: 0 };
    if (idle2 === void 0 || idle2.away !== void 0 || at2 === void 0) return false;
    return Array.from({ length: Math.max(0, lasts - idle2.t) }, (_, i) => at2(idle2.t + i, idle2.free ?? 0)).some((dx) => dx < -OWN);
  };
  var isOnFeet = (live2) => seatOf(live2.scene, 0) === -1 && (live2.swap === void 0 || live2.swap >= DUCK || isDressing(live2) || isSameSeat(live2) && isAway(live2));
  var isShowingEnd = ({ leftOn: leftOn2, scene: scene2, wanted }) => leftOn2?.over !== void 0 && leftOn2.over < showsEnd(leftOn2.how) && seatOf(scene2, 0) === -1 && seatOf(wanted, 0) !== -1;
  var isHeld = (live2) => live2.since + live2.mailed < leastFor(live2.scene) || live2.isMinding === true || live2.lingered > 0 && live2.lingered < LINGER || isShowingEnd(live2) || isShaking(live2) || live2.off !== void 0 && !isSpent(live2.wanted);
  var isThrough = ({ scene: scene2, wanted }) => scene2 === "stuck" && wanted !== "stuck" && (wanted === "think" || isScreenAct(wanted));
  var isShaking = ({ shake }) => shake !== void 0 && shake.t > 0;
  var isUnhurried = ({ wanted }) => wanted === "idle" || isSpent(wanted) || wanted === "pause" || wanted === "lost";
  var isOffLaptop = (live2) => {
    const { press: press2, wanted } = live2;
    if (press2 === void 0 || press2.up < 1) return press2 === void 0 || seatOf(wanted, 0) !== -1 || press2.up === 0 && press2.sat === 0;
    return seatOf(wanted, 0) !== -1 && (isUnhurried(live2) ? press2.isLast === true && press2.p >= LAST_PRESS : canGetOff(press2.p));
  };
  var isSeated = ({ scene: scene2, swap, finishing, press: press2 }) => scene2 === "compact" && swap === void 0 && finishing === void 0 && press2 !== void 0 && press2.up === 1 && press2.sat === 1;
  var hasMoment = (live2) => isSeated(live2) && canLookUp(live2.press?.p ?? 0);
  var isFinished = (live2) => {
    if (live2.cover !== void 0 || live2.idle !== void 0 || live2.silly !== void 0 || live2.cocoa > 0 || (live2.cap > 0 || live2.clock > 0) && live2.wanted !== "sleep") return false;
    if (live2.scene === "nap" || live2.scene === "flop" || live2.scene === "bar") return live2.rung !== void 0 && live2.rung >= wakesIn(live2) ? true : (live2.finishing ?? 0) >= PUT_AWAY;
    if (hasAloft(live2.scene)) return live2.aloft === 0;
    if (live2.scene === "done") return live2.since >= cheersFor(live2);
    return !isScreenAct(live2.scene) || live2.isResting === true && (live2.shown === void 0 || restOf2(live2.shown) === live2.shown.t);
  };
  var show = (live2, shown) => {
    live2.cover = { from: live2.shown, for: 0 };
    if (shown === void 0) delete live2.shown;
    else live2.shown = shown;
  };
  var recall = (live2) => {
    const { task } = live2.doing;
    if (live2.shown?.act !== (task ?? void 0)) show(live2, task === null ? void 0 : { act: task, t: 100 });
    if (live2.shown !== void 0) live2.shown.t = restOf2(live2.shown);
  };
  var guestsOf = ({ minis: [first, second] }) => [first, second];
  var change = (live2) => {
    live2.guests = guestsOf(live2.wants);
    const wasOut = isOutOfUsage(live2);
    const isWoken = live2.rung !== void 0 && live2.wanted === "idle" && live2.scene !== "bar";
    const took = live2.scene === "compact" ? 0 : Math.round((live2.finishing ?? 0) / FRAMES_PER_TICK);
    live2.untilIdle = Math.max(0, FIRST_IDLE - (live2.scene === "done" ? WINDING_DOWN : took));
    live2.beat = live2.computer === live2.doing.computer ? handsRest(live2.scene, live2.computer, live2.beat) ?? 0 : 0;
    live2.scene = live2.wanted;
    live2.computer = live2.doing.computer;
    live2.since = live2.scene === "pause" || live2.scene === "lost" || live2.scene === "idle" ? took : 0;
    live2.aloft = live2.mailed = 0;
    live2.untilSilly = Math.max(0, FIRST_SILLY - took);
    delete live2.idle;
    delete live2.silly;
    delete live2.finishing;
    delete live2.isResting;
    delete live2.cover;
    delete live2.off;
    delete live2.rung;
    delete live2.isAgain;
    if (!wasOut || !isOutOfUsage(live2)) live2.clock = 0;
    if (isWoken) live2.idle = { which: STRETCHES, t: 0, free: 0 };
    if (live2.scene === "nap") show(live2, { act: "zeds", t: BEFORE_KEY });
    if (live2.scene === "done") live2.cheer = pickPlace(CHEER, live2.chosen, CHEER.turns[live2.cheer ?? -1]?.id);
    if (isScreenAct(live2.scene) && live2.shown?.act !== live2.scene) show(live2, { act: live2.scene, t: 0 });
    if (live2.scene === "lost" && live2.shown?.act !== "stuck") show(live2, { act: "stuck", t: 0 });
    if (live2.scene === "compact") live2.press = { n: (live2.press?.n ?? -1) + 1, ...live2.swap === void 0 ? { p: 0, up: 0, sat: 0 } : { p: FROM_DESK, up: 1, sat: 1 } };
    if (live2.scene === "stuck" && live2.shown !== void 0) live2.shown.t = live2.beat;
    if (live2.scene === "think" || live2.scene === "pause") recall(live2);
    if (live2.swap !== void 0 || seatOf(live2.scene, 0) === -1) delete live2.cover;
  };
  var freeSeat = ({ tiny }, of2) => Array.from({ length: SEATS }, (_, seat) => seat).find((seat) => !tiny.some((one) => one.of === of2 && one.seat === seat));
  var lastOf = ({ turns }, many) => turns[(many + turns.length - 1) % turns.length]?.id ?? "";
  var begin = (doing, everyone = NOBODY, arrives, most = MOST_HELPERS, chosen = {}, now = doing.spent?.from ?? 0) => {
    const wanted = doing.act === "done" ? "idle" : sceneOf(doing);
    const isArriving = arrives !== void 0 && ARRIVALS[arrives] !== void 0;
    const scene2 = isArriving ? "idle" : wanted;
    const seen = doing.mail?.at(-1)?.id ?? 0;
    const post2 = { waiting: [], seen, last: { message: lastOf(MESSAGE, seen), letter: lastOf(LETTER, seen) } };
    const live2 = { doing, wanted: scene2, scene: scene2, since: 0, part: 0, beat: 0, aloft: 0, cap: 0, cocoa: 0, now, isTwelve: isTwelve(), clock: 0, lingered: 0, computer: doing.computer, helpers: [], tiny: [], most, chosen, lids: lids(), outfit: everyone.him, guests: guestsOf(everyone), wants: everyone, post: post2, refusals: doing.refusals ?? 0, mailed: 0, planes: [], untilSilly: FIRST_SILLY, untilIdle: FIRST_IDLE, lately: [] };
    change(live2);
    live2.wanted = wanted;
    if (isArriving) live2.arriving = { which: arrives, t: 0, held: 0 };
    delete live2.cover;
    live2.aloft = fullAloft(scene2);
    if (doing.spent !== void 0) live2.alarm = doing.spent;
    if (scene2 === "spent") live2.cap = live2.cocoa = 1;
    if (isSpent(scene2)) settle(live2);
    if (live2.press !== void 0) live2.press.up = live2.press.sat = 1;
    if (doing.shell === "running" && isOnFeet(live2) && scene2 !== "bar") live2.leftOn = { risen: RISE, ducked: 0, age: 0, how: doing.shell };
    doing.helpers.forEach((id, i) => live2.helpers.push({ ...newMini(live2, id), ...i < most && { risen: RISE, isHidden: false } }));
    doing.tiny?.forEach((one) => {
      const seat = freeSeat(live2, one.of);
      const isShown = live2.helpers.some(({ id, isHidden }) => id === one.of && isHidden === false);
      live2.tiny.push({ ...newSmall(one), ...isShown && seat !== void 0 && { seat, risen: TINY_RISE, drop: 0 } });
    });
    return live2;
  };
  var settle = (live2) => {
    if (isNapping(live2)) live2.since = STILL_ASLEEP;
    if (live2.scene === "bar") live2.since = STILL_BAR;
    if (live2.scene === "nap") live2.shown = { act: "zeds", t: FULL_PAGE };
    live2.clock = hasAlarm(live2) ? CLOCK_UP : 0;
  };
  var hasAlarm = ({ alarm }) => alarm?.until !== void 0;
  var setClock = (live2, spent) => {
    const { alarm, clock: clock2, now } = live2;
    if (live2.isAgain === true || JSON.stringify(spent) === JSON.stringify(alarm)) return;
    if (clock2 >= CLOCK_UP && isOutOfUsage(live2) && alarm?.until !== void 0 && now >= alarm.until && spent.until !== alarm.until) Object.assign(live2, { rung: 0, isAgain: true });
    else live2.alarm = spent;
  };
  var hear = (live2, doing) => {
    const next2 = sceneOf(doing);
    if (sceneOf(live2.doing) !== next2) live2.wanted = next2;
    if (doing.spent !== void 0) setClock(live2, doing.spent);
    if ((doing.refusals ?? 0) > live2.refusals) live2.shake = { age: 0, t: 0 };
    live2.refusals = doing.refusals ?? 0;
    const wasRunning = live2.doing.shell === "running";
    live2.doing = doing;
    let behind2 = 0;
    live2.helpers.forEach((helper) => {
      if (doing.helpers.includes(helper.id)) {
        if (helper.ducked > 0) return;
        delete helper.leaving;
        delete helper.cut;
      } else if (helper.leaving === void 0) {
        const how = doing.cut?.find(({ id }) => id === helper.id)?.how;
        helper.leaving = how === void 0 ? 0 : -STAGGER * behind2++;
        if (how !== void 0) helper.cut = how;
      }
    });
    if (live2.leftOn !== void 0 && live2.leftOn.ducked === 0) {
      const { leftOn: leftOn2 } = live2;
      leftOn2.how = doing.shell ?? "stopped";
      if (leftOn2.how === "running") delete leftOn2.over;
      else leftOn2.over ??= 0;
    } else if (wasRunning && (doing.shell === "completed" || doing.shell === "failed")) live2.ended = { how: doing.shell, age: 0 };
    if (doing.shell === "running") delete live2.ended;
    doing.helpers.forEach((id) => {
      if (!live2.helpers.some((helper) => helper.id === id)) live2.helpers.push(newMini(live2, id));
    });
  };
  var wake = (live2) => {
    live2.wanted = live2.cap > 0 ? "spent" : "idle";
    change(live2);
    live2.untilIdle = IDLE_GAP;
  };
  var passTime = (live2, isWatched, room) => {
    if (live2.idle !== void 0) {
      if (live2.idle.away !== void 0) return;
      live2.idle.t += 1;
      if (live2.idle.t < (IDLES[live2.idle.which]?.lasts ?? 0)) return;
      delete live2.idle;
      live2.untilIdle = IDLE_GAP;
    } else if (live2.untilIdle > 0) live2.untilIdle -= 1;
    else if (isWatched) {
      const { lately, chosen } = live2;
      const which = pickPlace(IDLE, chosen, void 0, (one) => !lately.includes(IDLES.indexOf(one))) ?? pickPlace(IDLE, chosen, IDLES[lately[0] ?? -1]?.id);
      if (which === void 0) return;
      live2.idle = { which, t: 0, free: live2.helpers.length === 0 ? room * HELPER_WIDTH : 0 };
      live2.lately = [which, ...lately].slice(0, Math.min(REMEMBERS, Math.floor(tickedOf(IDLE, chosen).length / 2)));
    }
  };
  var beSilly = (live2, isWatched) => {
    const { silly, doing, scene: scene2, wanted, untilSilly } = live2;
    if (silly !== void 0) {
      if (silly.away !== void 0) return;
      silly.t += 1;
      if (silly.t < (SILLIES[silly.which]?.lasts ?? 0)) return;
      delete live2.silly;
      live2.untilSilly = SILLY_GAP;
      return;
    }
    const one = SILLIES[doing.silly ?? -1];
    if (one === void 0 || !isTicked(SILLY, one, live2.chosen) || !hasThought(scene2) || wanted !== scene2 || !isSameSeat(live2) || one.isAtDesk === true && scene2 === "ponder") return;
    if (live2.finishing !== void 0 || live2.stop !== void 0 || live2.show !== void 0 || live2.isChanging === true) return;
    if (untilSilly > 0) live2.untilSilly -= 1;
    else if (isWatched) live2.silly = { which: doing.silly ?? 0, t: 0 };
  };
  var isHoldingStill = ({ isLookingUp: isLookingUp2, isChanging, shake }) => isLookingUp2 === true || isChanging === true || shake !== void 0;
  var moveHands = (live2, isWorking) => {
    if (isWorking && live2.isResting !== true) live2.beat += 1;
    const rest = live2.finishing === void 0 && live2.stop === void 0 && !isHoldingStill(live2) ? void 0 : handsRest(live2.scene, live2.computer, live2.beat);
    if (rest === void 0 || live2.isResting === true) return;
    live2.beat = rest;
    live2.isResting = true;
  };
  var wakesIn = ({ scene: scene2 }) => scene2 === "nap" ? WAKES : scene2 === "flop" ? WAKES_ON_BOX : scene2 === "bar" ? LEAVES_IN : QUIET + 2;
  var looksFor = (live2) => isNapping(live2) ? LOOKS_AGAIN : live2.scene === "bar" ? TOASTED : QUIET + 2;
  var isWaking = (live2) => {
    if (!isOutOfUsage(live2) || live2.swap !== void 0 || live2.finishing !== void 0) return false;
    if (live2.rung !== void 0 && live2.wanted === live2.scene) live2.isAgain = true;
    if (live2.isAgain === true) return live2.wanted === live2.scene || live2.wanted === "sleep";
    if (live2.wanted !== "idle") return false;
    if (live2.rung === void 0) {
      const isDeep = isNapping(live2) ? live2.since >= LIES : live2.scene === "bar" ? live2.since >= CLOCK_COMES : true;
      if (live2.clock >= CLOCK_UP) live2.rung = 0;
      else if (isDeep && live2.scene !== "spent" && live2.scene !== "sleep") live2.rung = live2.scene === "bar" ? 0 : QUIET;
    }
    return live2.rung !== void 0 && live2.rung < wakesIn(live2);
  };
  var moveOn = (live2) => {
    if (live2.stop !== void 0) return;
    if (isWaking(live2)) return;
    if (live2.wanted === live2.scene && isSameSeat(live2)) {
      delete live2.finishing;
      if (!isHoldingStill(live2)) delete live2.isResting;
      if (live2.scene === "stuck" && live2.shown !== void 0 && live2.shown.t >= THROUGH) live2.shown.t = live2.beat;
      if (live2.scene === "think" && live2.cover === void 0) recall(live2);
      return;
    }
    if (isAway(live2)) {
      if (!isHeld(live2)) live2.swap = 0;
      else passTime(live2, false, 0);
      return;
    }
    const early = isScreenAct(live2.scene) ? FINISH : hasAloft(live2.scene) ? ALOFT : 0;
    if (live2.finishing === void 0) {
      if (live2.since + live2.mailed < leastFor(live2.scene) - early / FRAMES_PER_TICK) return;
      live2.finishing = 0;
      if (isThrough(live2) && live2.shown !== void 0) live2.shown.t = THROUGH;
      if (live2.idle !== void 0 && live2.idle.away === void 0) Object.assign(live2.idle, { t: live2.idle.t + 1, away: 0 });
      moveHands(live2, false);
    }
    if (isHeld(live2) || (live2.scene === "compact" ? !isOffLaptop(live2) : isThrough(live2) ? live2.finishing < GETS_THROUGH : live2.finishing < FINISH && !isFinished(live2))) return;
    if (isSameSeat(live2)) change(live2);
    else if (isSpent(live2.wanted) && seatOf(live2.scene, 0) !== -1 && live2.scene !== "nap" && (live2.off ?? 0) < GOES_OFF) live2.off ??= 0;
    else live2.swap = 0;
  };
  var isExpecting = ({ post: post2, planes, show: show2 }, id) => post2.waiting.some(({ mail }) => mail.to === id) || planes.some(({ to, fallen }) => to === id && fallen === void 0) || show2?.to === id && show2.isSent !== true && show2.away === void 0;
  var isWithMessage = ({ awaits, reads: reads2 }) => awaits === true || reads2 !== void 0;
  var tick2 = (live2, isWatched = true, room = 0) => {
    live2.helpers.forEach((helper) => {
      if ((helper.cut === void 0 || (helper.leaving ?? 0) < 0) && !isWithMessage(helper)) helper.age += 1;
      blink(helper.lids);
      helper.isBlinking = helper.lids.shut > 0;
    });
    live2.tiny.forEach((one) => {
      if (one.leaving === void 0) one.age += 1;
      blink(one.lids);
      one.isBlinking = one.lids.shut > 0;
    });
    blink(live2.lids);
    if (live2.leftOn !== void 0) live2.leftOn.age += 1;
    else if (live2.ended !== void 0 && ++live2.ended.age > IS_NEWS) delete live2.ended;
    if (live2.swap !== void 0 || live2.arriving !== void 0) return;
    if (live2.show === void 0) live2.since += 1;
    else live2.mailed += 1;
    live2.part = 0;
    live2.isTicked = true;
    const isWorking = isScreenAct(live2.scene);
    if (isWorking && live2.finishing === void 0 && live2.stop === void 0 && live2.shown !== void 0) live2.shown.t += 1;
    moveHands(live2, isWorking && live2.show === void 0);
    beSilly(live2, isWatched);
    if (live2.scene === "done" && live2.wanted === "done" && live2.since >= Math.max(DONE_FOR, cheersFor(live2))) live2.wanted = "idle";
    if ((live2.scene === "pause" || live2.scene === "lost") && live2.wanted === live2.scene && live2.since >= PAUSE_FOR) live2.wanted = "idle";
    if (live2.scene === "spent" && live2.wanted === "spent" && live2.since >= ASLEEP_AFTER) live2.wanted = "sleep";
    if (live2.scene === "idle" && live2.wanted === "idle") {
      passTime(live2, isWatched, room);
      if (live2.since >= ASLEEP_AFTER && live2.idle === void 0) live2.wanted = "sleep";
    }
    const isLingering = live2.wanted === "done" && seatOf(live2.scene, live2.computer) !== -1;
    live2.lingered = isLingering ? live2.lingered + 1 : 0;
    moveOn(live2);
  };
  var finish = (live2) => {
    if (live2.idle?.away !== void 0) {
      live2.idle.away += 1;
      if (live2.idle.away >= PUT_AWAY) {
        delete live2.idle;
        live2.untilIdle = IDLE_GAP;
      }
    }
    const so = live2.finishing ?? live2.stop;
    if (live2.silly !== void 0 && (so !== void 0 || live2.isChanging === true)) live2.silly.away ??= 0;
    if (live2.silly?.away !== void 0 && ++live2.silly.away >= PUT_AWAY) {
      delete live2.silly;
      live2.untilSilly = SILLY_GAP;
    }
    if (so === void 0) return;
    const left = FINISH - so;
    if (live2.finishing === void 0) live2.stop = so + 1;
    else live2.finishing += 1;
    if (left <= 0 || !isScreenAct(live2.scene) || live2.shown === void 0) return;
    const togo = restOf2(live2.shown) - live2.shown.t;
    if (togo > 0) live2.shown.t += Math.ceil(togo / left);
  };
  var passOver = (live2) => {
    const isThere = hasAloft(live2.scene) && live2.finishing === void 0 && live2.stop === void 0 && (live2.swap === void 0 || live2.swap > DUCK + RISE - ALOFT);
    live2.aloft = Math.max(0, Math.min(ALOFT, live2.aloft + (isThere ? 1 : -1)));
    if (live2.cover !== void 0 && ++live2.cover.for >= COVER) delete live2.cover;
  };
  var knockOff = (live2, isStill) => {
    if (live2.off !== void 0 && isSpent(live2.wanted)) live2.off = Math.min(GOES_OFF, live2.off + 1);
    else if (live2.off !== void 0 && --live2.off <= 0) delete live2.off;
    const isKept = (scene2) => live2.scene === scene2 && (live2.wanted === scene2 || live2.wanted === "sleep" || live2.rung !== void 0 && live2.finishing === void 0);
    const towards2 = (at2, isWanted) => isStill ? Number(isWanted) : Math.max(0, Math.min(1, at2 + (isWanted ? 1 / DON : -1 / DOFF)));
    const hasCap = (live2.swap === void 0 || isDressing(live2)) && (isKept("spent") || live2.cap > 0 && isKept("sleep"));
    live2.cap = towards2(live2.cap, hasCap);
    live2.cocoa = towards2(live2.cocoa, hasCap && live2.cap === 1 && live2.isLookingUp !== true && live2.scene === "spent" && live2.wanted === "spent");
  };
  var clockComes = ({ scene: scene2, cocoa }) => scene2 === "spent" && cocoa < 1 ? Infinity : scene2 === "bar" ? CLOCK_COMES - 8 : isSpent(scene2) ? CLOCK_COMES : 0;
  var keepTime = (live2, isStill) => {
    const isOn = isOutOfUsage(live2) && (live2.wanted === live2.scene || live2.wanted === "sleep" || live2.wanted === "idle" && live2.finishing === void 0);
    if (isStill) {
      if (live2.rung !== void 0 && live2.wanted === "idle") live2.finishing ??= 0;
      delete live2.rung;
      delete live2.isAgain;
      if (live2.doing.spent !== void 0) live2.alarm = live2.doing.spent;
      live2.clock = isOn && hasAlarm(live2) ? CLOCK_UP : 0;
      return;
    }
    const isInHisWay = live2.scene === "nap" && computerAt(live2.computer).bed(false).clock < 0 && (live2.rung ?? 0) >= QUIET;
    const isUp = isOn && !isInHisWay && hasAlarm(live2) && (live2.clock > 0 || live2.since >= clockComes(live2));
    if (live2.swap === void 0 || isDressing(live2)) live2.clock = Math.max(0, Math.min(CLOCK_UP, live2.clock + (isUp ? 1 : -CLOCK_GOES)));
    if (live2.scene === "nap" && live2.swap === void 0 && live2.finishing === void 0 && live2.rung === void 0 && live2.shown?.act === "zeds" && (live2.shown.t < 0 || live2.since >= -BEFORE_KEY)) live2.shown.t += 1 / FRAMES_PER_TICK;
    if (live2.rung === void 0 || live2.finishing !== void 0 || live2.swap !== void 0) return;
    const was = live2.rung;
    live2.rung += 1 / FRAMES_PER_TICK;
    if (live2.isAgain !== true) {
      if (live2.scene === "nap" && was < CLEARS && live2.rung >= CLEARS) show(live2, { act: "zeds", t: BEFORE_KEY });
    } else if (live2.rung >= looksFor(live2)) {
      if (isNapping(live2)) live2.since = 0;
      if (live2.doing.spent !== void 0) live2.alarm = live2.doing.spent;
      delete live2.rung;
      delete live2.isAgain;
    }
  };
  var near = (at2, to, frames) => at2 < to ? Math.min(to, at2 + 1 / frames) : Math.max(to, at2 - 1 / frames);
  var pressOn = (live2, isStill) => {
    const { press: press2, scene: scene2, swap, wanted, doing } = live2;
    if (press2 === void 0 || scene2 !== "compact" || swap !== void 0) return;
    if (isStill) return void Object.assign(press2, { p: 0, up: 1, sat: 1 });
    const isGoing = wanted !== "compact";
    const isHurried = isGoing && !isUnhurried(live2);
    press2.isGlad = doing.isCompacted === true;
    if (!isGoing) press2.isLast = false;
    else if (!isHurried && press2.isLast !== true && press2.up === 1) {
      if (sitsStill(press2.p)) Object.assign(press2, { n: press2.n + 1, p: 0 });
      press2.isLast = press2.p < LAST_PRESS;
    }
    const isPressed = press2.isLast === true && press2.p >= LAST_PRESS;
    press2.isLeaving = isGoing && seatOf(wanted, 0) === -1 && (press2.up < 1 || press2.sat < 1 || (isHurried ? canGetOff(press2.p) : isPressed));
    if (press2.isLeaving) {
      press2.up = near(press2.up, 0, isHurried ? SINKS_FAST : SINKS);
      if (press2.up < 0.4) press2.sat = near(press2.sat, 0, SITS_DOWN);
      if (press2.isLast !== true && press2.p > LAST_PRESS) press2.p = Math.min(ROUND2 - 1, press2.p + 1 / FRAMES_PER_TICK);
    } else {
      press2.up = near(press2.up, 1, COMES_UP);
      if (press2.up > 0.9) press2.sat = near(press2.sat, 1, SITS_DOWN);
      if (press2.up < 1 || press2.sat < 1 || isPressed) return;
      press2.p += (isHurried ? HURRIES : 1) / FRAMES_PER_TICK;
    }
    if (press2.p >= ROUND2) Object.assign(press2, { n: press2.n + 1, p: press2.p - ROUND2 });
  };
  var leaveOn = (live2, isStill) => {
    const { leftOn: leftOn2, ended, doing, scene: scene2, since, swap } = live2;
    if (leftOn2 === void 0) {
      const isWanted = doing.shell === "running" || ended !== void 0;
      if (isWanted && isOnFeet(live2) && swap === void 0 && scene2 !== "ponder" && scene2 !== "compact" && scene2 !== "bar" && since >= LEAVES_ON) live2.leftOn = { risen: isStill ? RISE : 0, ducked: 0, age: 0, how: "running" };
      return;
    }
    if (leftOn2.risen < RISE) leftOn2.risen += 1;
    else if (ended !== void 0 && leftOn2.ducked === 0) {
      Object.assign(leftOn2, { how: ended.how, over: leftOn2.over ?? 0 });
      delete live2.ended;
    }
    if (leftOn2.over !== void 0) leftOn2.over += 1 / FRAMES_PER_TICK;
    if (leftOn2.ducked > 0 || !isOnFeet(live2) || scene2 === "bar" || (leftOn2.over ?? 0) >= showsEnd(leftOn2.how)) leftOn2.ducked += 1;
    if (leftOn2.ducked >= DUCK || isStill && leftOn2.ducked > 0) delete live2.leftOn;
  };
  var TOO_LATE = 30;
  var shakeHead = (live2, isStill) => {
    const { shake, wanted, scene: scene2 } = live2;
    if (shake === void 0) return;
    const isOn = wanted === "pause" || wanted === "idle" || wanted === "team";
    shake.age += 1;
    if (shake.t === 0) {
      if (!isOn || isStill || shake.age > TOO_LATE * FRAMES_PER_TICK) return void delete live2.shake;
      const isBusy = scene2 !== wanted || !isSameSeat(live2) || live2.swap !== void 0 || live2.show !== void 0 || live2.stop !== void 0 || live2.isLookingUp === true;
      if (isBusy || isScreenAct(scene2) && live2.isResting !== true) return;
    } else if (wanted !== scene2 && shake.t < SHAKES - STOPS_SHAKING) shake.stops ??= 0;
    shake.t += 1;
    if (shake.stops !== void 0) shake.stops += 1;
    if (isStill || shake.t >= SHAKES || (shake.stops ?? 0) >= STOPS_SHAKING) delete live2.shake;
  };
  var isDressed = ({ outfit, wants, scene: scene2, guests: [first, second] }) => isSameLook(outfit, wants.him) && (scene2 !== "bar" || isSameLook(first, wants.minis[0]) && isSameLook(second, wants.minis[1]));
  var getDressed = (live2) => {
    if (isDressed(live2)) return void delete live2.isChanging;
    live2.isChanging = true;
    const { scene: scene2, finishing, stop, show: show2, isResting } = live2;
    const isWithLetter = show2 !== void 0 && isReading(show2);
    if (finishing !== void 0 || !isWithLetter && (show2 !== void 0 || stop !== void 0) || isJumping(live2) || isShaking(live2) || live2.silly !== void 0) return;
    if (isWithLetter || (scene2 === "compact" ? hasMoment(live2) : !isScreenAct(scene2) || isResting === true)) live2.swap = 0;
  };
  var goOn = (live2) => {
    delete live2.finishing;
    delete live2.isResting;
    if (live2.idle !== void 0) {
      delete live2.idle;
      live2.untilIdle = IDLE_GAP;
    }
    if (live2.scene === "stuck" && live2.shown !== void 0) {
      live2.shown.t = live2.beat;
      live2.since = Math.ceil(live2.since / TRY) * TRY + live2.beat % TRY;
    }
  };
  var leavesIn = ({ cut }) => cut === void 0 ? JUMP : GIVES_OUT;
  var dressMini = (live2, helper, isStill) => {
    const wants = live2.wants.minis[helper.look] ?? NOTHING;
    if (isStill || helper.risen === 0) {
      helper.wears = wants;
      delete helper.changing;
      return;
    }
    if (helper.changing === void 0 && isSameLook(helper.wears, wants)) return;
    const isBusy = isWithMessage(helper) || isExpecting(live2, helper.id);
    if (helper.changing === void 0) {
      if (helper.risen < RISE || helper.ducked > 0 || helper.leaving !== void 0 || isBusy) return;
      helper.changing = 0;
    }
    helper.changing += 1;
    if (helper.changing === DUCK) {
      helper.wears = wants;
      if (helper.leaving !== void 0 && !isBusy) Object.assign(helper, { leaving: leavesIn(helper), ducked: DUCK });
    }
    if (helper.changing >= DUCK + RISE) delete helper.changing;
  };
  var besideHim = ({ most }, room) => Math.min(room, most);
  var isSentOff = ({ helpers, most }, helper, i) => {
    if (helper.leaving !== void 0 || isWithMessage(helper)) return false;
    if (helper.ducked > 0) return true;
    const next2 = helpers[i + 1];
    const isNextFirst = next2 !== void 0 && next2.risen > 0 && next2.ducked < APART2 && next2.leaving === void 0 && !isWithMessage(next2);
    return i >= most && helper.risen >= RISE && helper.changing === void 0 && !isNextFirst;
  };
  var moveTiny = (live2, isStill) => {
    const { doing, helpers } = live2;
    const miniOf = (of2) => helpers.find(({ id }) => id === of2);
    live2.tiny = live2.tiny.filter((one) => {
      const mini = miniOf(one.of);
      const isDown = mini === void 0 || mini.risen === 0;
      if (isDown) Object.assign(one, { seat: void 0, risen: 0 });
      const isAtWork = doing.tiny?.some(({ id, of: of2 }) => id === one.id && of2 === one.of) === true;
      if (one.leaving === void 0 && (!isAtWork || mini?.leaving !== void 0)) {
        const how = doing.cut?.find(({ id }) => id === one.id)?.how;
        Object.assign(one, { leaving: 0, ...how !== void 0 && { cut: how } });
      } else if (one.leaving !== void 0) one.leaving += 1 / FRAMES_PER_TICK;
      one.isSwept = one.leaving !== void 0 && (mini?.leaving !== void 0 || doing.helpers.includes(one.id) || one.isSwept === true);
      if (one.leaving === void 0) return true;
      const isOff = one.isSwept || one.leaving >= (one.cut === void 0 ? TINY_HOPS : TINY_SHRUGS);
      if (one.seat === void 0 || isStill) return !isOff;
      if (isOff) one.ducked += 1;
      return one.ducked < DUCK;
    });
    doing.tiny?.forEach((one) => {
      if (miniOf(one.of)?.leaving === void 0 && !live2.tiny.some(({ id }) => id === one.id)) live2.tiny.push(newSmall(one));
    });
    for (const one of live2.tiny) {
      const mini = miniOf(one.of);
      const isCalm = mini !== void 0 && mini.risen >= RISE && mini.ducked === 0 && mini.changing === void 0 && mini.isHidden === false;
      const isNext = !live2.tiny.some(({ of: of2, risen }) => of2 === one.of && risen > 0 && risen < APART2);
      if (one.seat === void 0 && isCalm && (isNext || isStill) && one.leaving === void 0) one.seat = freeSeat(live2, one.of);
      if (one.seat === void 0) continue;
      one.risen = isStill ? TINY_RISE : Math.min(TINY_RISE, one.risen + 1);
      one.drop = Math.max(TINY_HEIGHT * (1 - popUp2(one.risen / TINY_RISE)), 0) + TINY_HEIGHT * duck(one.ducked / DUCK);
    }
  };
  var move = (live2, room, isStill) => {
    if (live2.swap === void 0 && live2.arriving === void 0) live2.part += live2.isTicked === true ? 0 : 1 / FRAMES_PER_TICK;
    live2.isTicked = false;
    live2.helpers.forEach((helper) => {
      if (helper.leaving !== void 0 && !isWithMessage(helper)) helper.leaving += 1 / FRAMES_PER_TICK;
    });
    if (isStill) {
      if (live2.swap !== void 0 && !isDressing(live2) || live2.finishing !== void 0 && !isHeld(live2)) change(live2);
      delete live2.swap;
      delete live2.arriving;
      delete live2.cover;
      delete live2.isChanging;
      delete live2.silly;
      live2.outfit = live2.wants.him;
      live2.guests = guestsOf(live2.wants);
      live2.aloft = fullAloft(live2.scene);
    } else {
      if (live2.arriving !== void 0) {
        live2.arriving.t += 1;
        if (live2.arriving.t >= (ARRIVALS[live2.arriving.which]?.lasts ?? 0)) delete live2.arriving;
      } else if (live2.swap !== void 0) {
        live2.swap += 1;
        if (live2.swap === DUCK) {
          if (isDressing(live2)) goOn(live2);
          else {
            change(live2);
            delete live2.isChanging;
          }
          live2.outfit = live2.wants.him;
          live2.guests = guestsOf(live2.wants);
        }
        if (live2.swap >= DUCK + RISE) {
          delete live2.swap;
          delete live2.isChanging;
        }
      } else {
        finish(live2);
        if (live2.swap === void 0) getDressed(live2);
      }
      passOver(live2);
    }
    shakeHead(live2, isStill);
    knockOff(live2, isStill);
    keepTime(live2, isStill);
    leaveOn(live2, isStill);
    pressOn(live2, isStill);
    live2.helpers = live2.helpers.filter((helper) => (helper.leaving ?? 0) < leavesIn(helper) || helper.risen > 0 && helper.ducked < DUCK && !isStill);
    live2.helpers.forEach((helper, i) => {
      const before = live2.helpers[i - 1];
      if (helper.place > room - 1) helper.risen = 0;
      dressMini(live2, helper, isStill);
      const isWelcome = i < besideHim(live2, room);
      if (isStill) Object.assign(helper, { place: i, from: i, to: i, walked: WALK, risen: isWelcome ? RISE : 0, ...helper.leaving === void 0 && { ducked: 0 } });
      else if (helper.risen === 0) {
        Object.assign(helper, { place: i, from: i, to: i });
        if (isWelcome && !needsTheirPlace(live2) && (helper.leaving === void 0 || helper.reads !== void 0) && helper.awaits !== true && (before === void 0 || before.place <= i - 1 && before.risen >= APART2)) helper.risen = 1;
      } else {
        if (helper.risen < RISE) helper.risen += 1;
        if (helper.to !== i) Object.assign(helper, { from: helper.place, to: i, walked: 0 });
        if (helper.walked < WALK) {
          helper.walked += 1;
          helper.place = helper.walked === WALK ? i : helper.from + (i - helper.from) * stroll(helper.walked / WALK);
        }
        if ((helper.leaving ?? 0) >= leavesIn(helper)) helper.ducked += helper.cut === void 0 ? 1 : SLOWLY;
        else if (isSentOff(live2, helper, i)) helper.ducked += 1;
        if (helper.ducked >= DUCK && helper.leaving === void 0) Object.assign(helper, { risen: 0, ducked: 0 });
      }
      helper.isHidden = helper.risen === 0;
      if ((helper.drop ?? 0) === 0 || helper.risen <= 1 || helper.changing === DUCK) helper.isTall = !isSameLook(helper.wears, NOTHING) || live2.tiny.some(({ of: of2, seat }) => of2 === helper.id && seat !== void 0);
      const height = helper.isTall === true ? DRESSED_HEIGHT : HELPER_HEIGHT;
      helper.drop = height * (helper.ducked > 0 ? duck(Math.min(1, helper.ducked / DUCK)) : helper.changing !== void 0 ? downAt2(helper.changing) : 1 - popUp2(helper.risen / RISE));
      helper.stride = helper.walked < WALK ? 1 + Math.floor(helper.walked / 3) % 2 : 0;
    });
    moveTiny(live2, isStill);
  };
  var isJumping = (live2) => live2.scene === "done" && live2.cheer !== void 0 && live2.since <= cheersFor(live2);
  var isStirring2 = (live2) => {
    const { scene: scene2, since, clock: clock2, rung, shown } = live2;
    if (!isOutOfUsage(live2)) return false;
    if (rung !== void 0 || clock2 > 0 && clock2 < CLOCK_UP) return true;
    if (scene2 === "bar") return isAtDrinks(since);
    return isNapping(live2) && (since < CLOCK_COMES || scene2 === "nap" && shown?.act === "zeds" && isTyping(shown.t));
  };
  var idleOf = ({ idle: idle2, part }) => idle2 && (idle2.away === void 0 ? { which: idle2.which, t: idle2.t + part, free: idle2.free ?? 0 } : { which: idle2.which, t: idle2.t, free: idle2.free ?? 0, into: 1 - stroll(idle2.away / PUT_AWAY) });
  var sillyOf = ({ silly, part }) => silly && { which: silly.which, t: silly.t + (silly.away === void 0 ? part : 0), into: 1 - stroll((silly.away ?? 0) / PUT_AWAY) };
  var timeOf = (live2) => live2.since + (isJumping(live2) || isGesturing(live2.scene, live2.since) || isSpent(live2.scene) && isStirring2(live2) ? live2.part : 0);
  var stillTimeOf = ({ scene: scene2 }) => scene2 === "nap" || scene2 === "flop" ? STILL_ASLEEP : scene2 === "bar" ? STILL_BAR : 18;
  var terminalOf = ({ leftOn: leftOn2 }) => leftOn2 && { t: leftOn2.age, over: leftOn2.over, how: leftOn2.how, drop: TERMINAL_HEIGHT * (leftOn2.ducked > 0 ? duck(leftOn2.ducked / DUCK) : 1 - popUp2(leftOn2.risen / RISE)) };
  var clockOf = ({ alarm, clock: clock2, now, isTwelve: isTwelve2, rung, finishing }) => {
    if (alarm?.until === void 0 || clock2 <= 0) return void 0;
    const { from, until } = alarm;
    return { text: untilText(until, now, isTwelve2 && alarm.isTwelve === true), gone: Math.max(0, Math.min(1, (now - from) / Math.max(1, until - from))), up: popUp2(clock2 / CLOCK_UP), rung: finishing === void 0 ? rung : void 0 };
  };
  var betweenOf = (live2) => {
    const { beat, isResting, cover, aloft, finishing, stop = 0, show: show2, planes, off = 0, cap, cocoa, shake } = live2;
    return {
      beat,
      isResting: isResting === true,
      cover: cover && { from: cover.from, by: cover.for / COVER },
      aloft: aloft / ALOFT,
      leaving: show2 === void 0 ? Math.min(1, (finishing ?? stop) / PUT_AWAY) : holdsWork(show2),
      off: off / GOES_OFF,
      cap,
      cocoa,
      leftOn: terminalOf(live2),
      press: live2.press,
      show: show2,
      planes,
      silly: sillyOf(live2),
      shake: shake && shake.t > 0 ? shakeAt(shake.t) * (1 - (shake.stops ?? 0) / STOPS_SHAKING) : void 0,
      outfit: live2.outfit,
      arriving: live2.arriving,
      cheer: live2.cheer ?? -1,
      clock: clockOf(live2),
      rung: live2.rung,
      guests: live2.guests
    };
  };
  var stillOf = (live2) => {
    const { cap, cocoa, leftOn: leftOn2, show: show2, outfit, clock: clock2, guests } = betweenOf(live2);
    return { beat: 0, isResting: true, show: show2, cap, cocoa, outfit, clock: clock2, guests, cheer: -1, press: { n: 0, p: 0, up: 1, sat: 1 }, leftOn: leftOn2 && { ...leftOn2, t: 18, ...leftOn2.over !== void 0 && { over: 5 } } };
  };
  var dropOf = ({ swap }) => swap === void 0 ? 0 : HEIGHT * downAt2(swap);

  // src/art/clicks.ts
  var LONGEST_WAIT = 15;
  var TURN = 3;
  var SMILE = 30;
  var PEEK = 36;
  var LID3 = 3;
  var WAVE = 48;
  var RAISE = 9;
  var SWING = 15;
  var WAKING = 12;
  var LET_GO = 3;
  var all = /* @__PURE__ */ new WeakMap();
  var of = (live2) => {
    const clicks = all.get(live2) ?? { him: { rested: 0 }, minis: /* @__PURE__ */ new Map() };
    all.set(live2, clicks);
    return clicks;
  };
  var poseAt = (idle2) => {
    const pose = { pieces: [] };
    clicked.him = (left, y) => {
      if (y + 4 + paint.drop <= HEIGHT) pose.eyes = `${left} ${y}`;
      return false;
    };
    pose.pieces = frame("idle", 0, 0, void 0, { helpers: [], room: MOST_HELPERS }, 0, idle2).filter(([, , , , color]) => color === CLAY || color === HAND);
    delete clicked.him;
    return pose;
  };
  var soon = (now, isIt) => Array.from({ length: LONGEST_WAIT + 1 }, (_, i) => now + i / FRAMES_PER_TICK).find(isIt);
  var restInIdle = ({ which, free = 0 }, now) => {
    const pose = (t) => poseAt({ which, t, free });
    let from = now;
    while (pose(from).eyes === void 0 || pose(from + LONGEST_WAIT / FRAMES_PER_TICK).eyes === void 0) {
      from += 1;
      if (from >= (IDLES[which]?.lasts ?? 0)) return Number.POSITIVE_INFINITY;
    }
    const standing = JSON.stringify(poseAt());
    return soon(from, (t) => JSON.stringify(pose(t)) === standing) ?? from;
  };
  var restOfMini = (id, now) => {
    const top = (age) => frame("idle", 0, 0, void 0, { helpers: [{ id, age, place: 0 }], room: 1 }).find(isMiniBody)?.[1] ?? 0;
    const highest = Math.min(...Array.from({ length: LONGEST_WAIT }, (_, i) => top(now + i / FRAMES_PER_TICK)));
    return soon(now, (age) => top(age) === highest) ?? now;
  };
  var greetHim = (live2, parts, his) => {
    const { him: him3 } = of(live2);
    if (him3.hello !== void 0 || live2.arriving !== void 0 || live2.swap !== void 0 || live2.finishing !== void 0 || live2.rung !== void 0 || live2.shake !== void 0 || live2.scene === "done") return;
    const isAsleep = live2.scene === "sleep";
    if (isAsleep && live2.wanted !== "sleep") return;
    if (isAsleep) wake(live2);
    const { scene: scene2, computer: computer2, idle: idle2 } = live2;
    const now = timeOf(live2);
    if (isNapping(live2)) {
      if (live2.since >= LIES) him3.hello = { age: 0, frames: 0, lasts: PEEK, isWaving: false, isPeeking: true, at: now, scene: scene2, computer: computer2 };
      return;
    }
    const isStanding = (scene2 === "idle" || scene2 === "ponder" || isAsleep) && idle2 === void 0;
    if (isScreenAct(scene2) || isAsleep) live2.isLookingUp = true;
    if (live2.silly !== void 0) live2.silly.away ??= 0;
    live2.untilSilly = Math.max(live2.untilSilly, WAVE);
    const at2 = idle2 === void 0 ? now : restInIdle(idle2, idle2.t + live2.part);
    him3.hello = { age: 0, lasts: isStanding ? WAVE : SMILE, isWaving: isStanding, at: at2, scene: scene2, computer: computer2, idle: idle2 };
    if (isAsleep) him3.hello.zs = parts.filter(([x, , , , color]) => x >= his + LEFT + 42 && color === LINE).sort(([, a], [, b]) => a - b);
  };
  var greetMini = (live2, helper) => {
    const { minis } = of(live2);
    const mini = minis.get(helper.id) ?? { rested: 0 };
    if (mini.hello !== void 0 || helper.leaving !== void 0 || helper.reads !== void 0 || (helper.drop ?? 0) !== 0) return;
    const at2 = restOfMini(helper.id, helper.age - mini.rested);
    minis.set(helper.id, { ...mini, hello: { age: 0, lasts: WAVE, isWaving: true, at: at2, isStopping: true } });
  };
  var press = (live2, room, event, draw2, open = () => void 0) => {
    if (event.type !== "down" || event.button !== "left" && event.button !== "right") return;
    const parts = draw2();
    const x = (event.fine?.x ?? event.x + 0.5) * PER_COLUMN;
    const y = (event.fine?.y ?? event.y + 0.5) * PER_ROW;
    if (!parts.some(([left, top, w, h]) => x >= left && x < left + w && y >= top && y < top + h)) return;
    const his = isAway(live2) ? 0 : room * HELPER_WIDTH;
    if (event.button === "right") return x >= his ? open() : void 0;
    if (x >= his) return greetHim(live2, parts, his);
    const helper = live2.helpers.find(({ place, isHidden }) => isHidden !== true && x >= his - (place + 1) * HELPER_WIDTH);
    if (helper !== void 0) greetMini(live2, helper);
  };
  var ease2 = (p) => (1 - Math.cos(Math.max(0, Math.min(1, p)) * Math.PI)) / 2;
  var fading = (since) => Math.max(0, 1 - since / LET_GO);
  var armOf = ({ frames = -1, lasts, isWaving, letGo }) => {
    if (letGo !== void 0) return letGo.arm * fading(letGo.since);
    if (!isWaving || frames < 0) return 0;
    const swing = frames < RAISE ? 0 : Math.sin((frames - RAISE) / SWING * Math.PI * 2);
    return ease2(frames / RAISE) * ease2((lasts - frames) / RAISE) * (7 + 2 * swing);
  };
  var turnOf = ({ frames = -1, lasts, letGo }) => {
    if (letGo?.isAll === true) return letGo.turn * fading(letGo.since);
    return Math.max(0, Math.min(1, frames / TURN, (lasts - 1 - frames) / TURN));
  };
  var isPaused = ({ isStopping, frames, letGo }) => isStopping === true && frames !== void 0 && letGo?.isAll !== true;
  var advance = (one, now, isReady, mustGo2, isStill) => {
    const { hello } = one;
    if (hello === void 0) return;
    hello.age += 1;
    if (hello.letGo !== void 0) hello.letGo.since += 1;
    const isOver = hello.letGo?.isAll === true ? hello.letGo.since >= LET_GO : (hello.frames ?? 0) + 1 >= (isStill ? SMILE : hello.lasts);
    if (isOver || mustGo2 && hello.letGo?.isAll !== true) {
      if (isPaused(hello)) one.rested = now - hello.at;
      if (isOver || hello.frames === void 0) delete one.hello;
      else hello.letGo = { arm: armOf(hello), turn: turnOf(hello), since: 1, isAll: true };
    } else if (hello.frames !== void 0) hello.frames += 1;
    else if (isReady || isStill) hello.frames = hello.zs === void 0 ? 0 : -WAKING;
  };
  var step = (live2, isStill) => {
    const { him: him3, minis } = of(live2);
    const { hello } = him3;
    if (hello !== void 0) {
      const { scene: scene2, computer: computer2, idle: idle2, at: at2, age } = hello;
      if (live2.idle !== void 0 && live2.idle !== idle2) {
        const { frames = 0 } = hello;
        Object.assign(hello, { idle: live2.idle, at: 0, isWaving: false, lasts: Math.max(SMILE, frames + TURN), letGo: { arm: armOf(hello), turn: 1, since: 0, isAll: false } });
      }
      const own = idle2 === void 0 ? timeOf(live2) : live2.idle === void 0 ? Number.POSITIVE_INFINITY : live2.idle.t + live2.part;
      const isReady = own >= at2 && live2.silly === void 0 && live2.stop === void 0 && (!isScreenAct(scene2 ?? "idle") || live2.isResting === true) && (scene2 !== "compact" || hasMoment(live2)) && (live2.lids.shut === 0 || age >= LONGEST_WAIT);
      const isOff = live2.finishing !== void 0 || live2.swap !== void 0 || hello.isPeeking === true && live2.rung !== void 0 || live2.scene !== scene2 || live2.computer !== computer2;
      advance(him3, timeOf(live2), isReady, isOff, isStill);
      if (him3.hello === void 0 || isOff) delete live2.isLookingUp;
    }
    minis.forEach((mini, id) => {
      const helper = live2.helpers.find((one) => one.id === id);
      if (helper === void 0) return void minis.delete(id);
      const isCalm = helper.isBlinking !== true && (helper.stride ?? 0) === 0;
      const isReady = helper.age - mini.rested >= (mini.hello?.at ?? 0) && (isCalm || (mini.hello?.age ?? 0) >= LONGEST_WAIT);
      advance(mini, helper.age, isReady, helper.leaving !== void 0 || helper.reads !== void 0 || helper.changing !== void 0 || helper.ducked > 0, isStill);
    });
  };
  var isLookingUp = (live2) => of(live2).him.hello?.frames !== void 0;
  var isGreeting = (live2) => {
    const { him: him3, minis } = of(live2);
    return him3.hello !== void 0 || [...minis.values()].some(({ hello }) => hello !== void 0);
  };
  var typing = (live2) => live2.helpers.map((helper) => {
    const { hello, rested } = of(live2).minis.get(helper.id) ?? { rested: 0 };
    return { ...helper, age: hello !== void 0 && isPaused(hello) ? hello.at : helper.age - rested };
  });
  var half4 = (n) => Math.round(n * 2) / 2;
  var isMiniBody = ([, , w, , color]) => w === 12 && color === CLAY;
  var lift = (w, h, color, by) => {
    const at2 = paint.parts.findLastIndex((part) => part[2] === w && part[3] === h && part[4] === color);
    if (at2 === -1) return;
    const [x, y] = paint.parts[at2];
    if (by > 3 && w === 5) paint.parts.push([x, y + 3 - by, 2, by - 2, HAND]);
    const has = 1 + (w === 5 ? dressed.sleeve ?? 0 : 0);
    paint.parts.slice(at2, at2 + has).forEach(([x2, y2, ...rest], i) => paint.parts[at2 + i] = [x2, y2 - by, ...rest]);
  };
  var drawHim = (hello, isStill, left, y, gap2) => {
    const { frames = -1, letGo, zs = [], age } = hello;
    if (hello.isPeeking === true) {
      if (letGo !== void 0) return false;
      eyes(left, y, isStill || frames >= LID3 && frames < PEEK - LID3 ? "peek" : "stir", gap2);
      return true;
    }
    if (isStill) {
      if (frames >= 0) eyes(left, y, "happy", gap2);
      return frames >= 0;
    }
    lift(5, 4, CLAY, Math.round(armOf(hello)));
    paint.parts.push(...zs.slice(age));
    const turn = turnOf(hello);
    if (turn === 0) return false;
    const to = { left: paint.head[0] + 4, y: paint.head[1] + 4, gap: 14 };
    const isThere = turn === 1 || left === to.left && y === to.y;
    const mix5 = (from, end) => from + (end - from) * turn;
    eyes(mix5(left, to.left), mix5(y, to.y), isThere && letGo?.isAll !== true ? "happy" : "open", mix5(gap2, to.gap));
    return true;
  };
  var drawMini = (hello, isStill) => {
    const { frames = -1, letGo } = hello;
    const top = (paint.parts.findLast(isMiniBody)?.[1] ?? 2) - paint.drop - 2;
    const turn = isStill ? 0 : turnOf(hello);
    const smile = (by2) => miniEyes().forEach((eye) => {
      if (paint.isCoarse) return put(eye, top + 2, 1, 2, INK);
      const q = eye - by2;
      put(q - 1, top + 3, 1, 1, INK);
      put(q, top + 2, 1, 1, INK);
      put(q + 1, top + 3, 1, 1, INK);
    });
    if (isStill && frames >= 0) {
      clicked.face?.(4, top + 2);
      smile(0);
    }
    if (isStill) return frames >= 0;
    const by = half4(armOf(hello) / 2);
    clicked.arm?.forEach((at2) => {
      const piece = paint.parts[at2];
      if (piece !== void 0) paint.parts[at2] = [piece[0], piece[1] - by, piece[2], piece[3], piece[4]];
    });
    clicked.sew?.(by);
    if (turn === 0 || letGo?.isAll === true) return false;
    clicked.face?.(half4(4 - turn), top + 2);
    if (turn === 1) smile(1);
    else miniEyes().forEach((q) => put(half4(q - turn), top + 2, 1, 2, INK));
    return true;
  };
  var greet = (live2, isStill) => {
    const { him: him3, minis } = of(live2);
    delete clicked.him;
    delete clicked.mini;
    if (!isGreeting(live2)) return;
    const { hello } = him3;
    const his = (left, y, gap2) => {
      if (hello === void 0) return false;
      delete clicked.him;
      const isDrawn = drawHim(hello, isStill, left, y, gap2);
      clicked.him = his;
      return isDrawn;
    };
    clicked.him = his;
    clicked.mini = (id) => {
      const mini = minis.get(id)?.hello;
      return mini !== void 0 && drawMini(mini, isStill);
    };
  };

  // src/art/post.ts
  var FRAME = 1 / FRAMES_PER_TICK;
  var STALE = 60;
  var LATE = 8;
  var AWAY = 14;
  var FALL = 9;
  var GLIDE = 0.12;
  var STILL = 20;
  var setMoment = (show2, isStill) => {
    show2.t = isStill ? stillAt(show2) : show2.age;
    if (show2.read !== void 0) show2.line = isStill ? 0 : show2.read;
  };
  var mustGo = (live2) => seatOf(live2.wanted, 0) === -1 || live2.wanted === "nap" || !isSameSeat(live2) || live2.wanted === "pause" || live2.wanted === "lost";
  var isForSession = (mail) => mail.to === void 0;
  var helperOf = (live2, id) => live2.helpers.find((helper) => helper.id === id);
  var canSee = (live2, room, id) => {
    const at2 = live2.helpers.findIndex((helper) => helper.id === id);
    return at2 >= 0 && at2 < besideHim(live2, room);
  };
  var arrive2 = (live2, room, id, how, t = 0) => {
    const helper = helperOf(live2, id);
    if (helper === void 0 || !canSee(live2, room, id)) return;
    helper.reads ??= { how, age: 0, t };
    if (helper.leaving !== void 0 && helper.ducked === 0) helper.leaving = 0;
    delete helper.awaits;
  };
  var takeIn = (live2) => {
    const { post: post2, doing, show: show2 } = live2;
    for (const mail of doing.mail ?? []) {
      if (mail.id <= post2.seen) continue;
      post2.seen = mail.id;
      const isPlaying = mail.to === void 0 ? post2.waiting.some((one) => isForSession(one.mail)) || show2 !== void 0 && isLetter(show2) : isExpecting(live2, mail.to) || helperOf(live2, mail.to)?.reads !== void 0;
      if (isPlaying) continue;
      post2.waiting.push({ mail, age: 0 });
      if (isForSession(mail)) post2.letter = { act: live2.wanted, isBehind: false };
    }
  };
  var follow = ({ post: { letter: letter2 }, wanted }) => {
    if (letter2 === void 0 || letter2.act === wanted) return;
    letter2.act = wanted;
    letter2.isBehind ||= wanted !== "think";
  };
  var isAtLetter = ({ post: post2, wanted }, { isGetting }) => post2.letter?.isBehind !== true && post2.waiting.length === 0 && (wanted === "think" || !isGetting && wanted === "reply");
  var gather = (live2) => {
    const { post: post2, planes, show: show2, helpers, doing } = live2;
    for (const id of [...post2.waiting.map(({ mail }) => mail.to), ...planes.map(({ to }) => to), show2?.to]) {
      if (id === void 0 || !isExpecting(live2, id)) continue;
      const helper = helperOf(live2, id);
      if (helper === void 0) helpers.push({ ...newMini(live2, id), awaits: true, ...!doing.helpers.includes(id) && { leaving: 0 } });
      else if (helper.risen === 0 && helper.reads === void 0) helper.awaits = true;
    }
    live2.helpers = helpers.filter((helper) => {
      if (helper.awaits !== true || isExpecting(live2, helper.id)) return true;
      delete helper.awaits;
      return helper.leaving === void 0;
    });
  };
  var readOn = ({ helpers }, isStill) => helpers.forEach((helper) => {
    const { reads: reads2 } = helper;
    if (reads2 === void 0) return;
    reads2.age += FRAME;
    reads2.t = isStill ? READING_STILL : reads2.age;
    if (reads2.age >= (isStill ? STILL : READS[reads2.how])) delete helper.reads;
  });
  var flyOn = (live2, room) => {
    live2.planes = live2.planes.filter((plane2) => {
      plane2.t += FRAME;
      const at2 = helperOf(live2, plane2.to)?.place ?? plane2.place ?? 0;
      plane2.place = plane2.place === void 0 ? at2 : plane2.place + Math.max(-GLIDE, Math.min(GLIDE, at2 - plane2.place));
      if (plane2.fallen === void 0 && !canSee(live2, room, plane2.to)) plane2.fallen = 0;
      if (plane2.fallen !== void 0) return (plane2.fallen += 1 / FALL) < 1;
      if (!plane2.isDiving && plane2.t >= landsAt(plane2) - 1.5) {
        arrive2(live2, room, plane2.to, "page");
        const reads2 = helperOf(live2, plane2.to)?.reads;
        if (reads2?.how === "page" && reads2.age === 0) reads2.age = reads2.t = plane2.t - opensAt(plane2);
      }
      if (plane2.t < opensAt(plane2)) return true;
      arrive2(live2, room, plane2.to, "page");
      return false;
    });
  };
  var throwOne = (live2, show2, to) => {
    const { computer: computer2, beat } = live2;
    const helper = helperOf(live2, to);
    live2.post.waiting.shift();
    show2.age = 0;
    live2.planes.push({ to, t: 0, flies: fliesFor(helper?.place ?? 0), from: thrownFrom(computerAt(computer2).place, computer2 === HOPPER && isFromRight(beat)), isDiving: helper?.awaits === true || (helper?.ducked ?? 0) > 0 });
  };
  var callOne = (live2, room, show2, to) => {
    live2.post.waiting.shift();
    Object.assign(show2, { age: 0, t: 0, to, isSeen: canSee(live2, room, to), isSent: false, keys: live2.beat });
  };
  var beginShow = (live2, room, isStill, isComingUp) => {
    const { waiting: waiting2, last: last2 } = live2.post;
    const mail = waiting2[0]?.mail;
    if (mail === void 0) return;
    const isGetting = mail.way === "in";
    const age = isGetting ? COMES - (isComingUp ? 0 : 0.4) : isForSession(mail) ? -1.5 : 0;
    const show2 = { way: "", isGetting, age, t: age, over: isStill || isComingUp ? 1 : 0 };
    live2.show = show2;
    live2.stop = FINISH;
    if (mail.to === void 0) {
      last2.letter = show2.way = pick2(LETTER, live2.chosen, last2.letter)?.id ?? "";
      setMoment(show2, isStill);
      waiting2.shift();
      return;
    }
    last2.message = show2.way = pick2(MESSAGE, live2.chosen, last2.message, (one) => one.flies !== true || canSee(live2, room, mail.to))?.id ?? "";
    const isPlane = isThrown(show2);
    setMoment(show2, isStill);
    if (isStill) {
      waiting2.shift();
      Object.assign(show2, { to: mail.to, isSeen: canSee(live2, room, mail.to), isSent: true });
      arrive2(live2, room, mail.to, isPlane ? "page" : "face", READING_STILL);
    } else if (isPlane) throwOne(live2, show2, mail.to);
    else callOne(live2, room, show2, mail.to);
  };
  var endShow = (live2) => {
    delete live2.show;
    delete live2.stop;
  };
  var type = (live2, show2, by) => {
    if (show2.keys === void 0) return;
    show2.keys += by;
    if (show2.keys < live2.beat + 8) return;
    delete show2.keys;
    if (live2.computer === HOPPER) live2.beat = handsRest("reply", HOPPER, live2.beat + 8) ?? live2.beat;
  };
  var bringBack = (live2) => {
    if (live2.wanted === live2.scene || !isSameSeat(live2) || isThrough(live2)) return;
    change(live2);
    delete live2.cover;
  };
  var goOn2 = (live2, show2) => {
    const { age, read = 0 } = show2;
    if (!isLetter(show2) || age > opens(show2)) show2.age += FRAME;
    else if (age < opens(show2)) show2.age = Math.min(opens(show2), age + FRAME);
    else if (read < LEAST_READ || isAtLetter(live2, show2)) show2.read = read + FRAME;
    else show2.age += FRAME;
  };
  var playOn = (live2, room, show2, isStill) => {
    if (!isStill && isLetter(show2) && live2.post.letter?.isBehind === true && show2.age < changesHands(show2)) show2.away ??= 0;
    if (show2.away === void 0) goOn2(live2, show2);
    setMoment(show2, isStill);
    if (isStill) {
      const lasted = show2.age + (show2.read ?? 0) - (show2.isGetting ? COMES : 0);
      if (isLetter(show2)) show2.over = 1;
      if (show2.away !== void 0 || (isLetter(show2) ? lasted >= LEAST_READ && !isAtLetter(live2, show2) : lasted >= STILL)) endShow(live2);
      return;
    }
    if (show2.away !== void 0) {
      show2.away += 1 / AWAY;
      type(live2, show2, 2 * FRAME);
      const isBack2 = show2.away > 0.5;
      if (isBack2 && show2.isOver !== true && !mustGo(live2)) bringBack(live2);
      show2.isOver = isBack2;
      show2.over = show2.isOver ? 2 - 2 * show2.away : Math.min(1, show2.over + 1 / COVER);
      return show2.away >= 1 ? endShow(live2) : void 0;
    }
    const next2 = live2.post.waiting[0]?.mail.to;
    const isSoon = show2.age >= (messageOf(show2)?.next ?? 0);
    if (isThrown(show2)) {
      if (isSoon && next2 !== void 0 && canSee(live2, room, next2)) throwOne(live2, show2, next2);
      else if (show2.age >= lastsFor(show2)) endShow(live2);
      return;
    }
    if (show2.isOver === true) {
      show2.over -= 1 / COVER;
      return show2.over <= 0.01 ? endShow(live2) : void 0;
    }
    show2.over = Math.min(1, show2.over + 1 / COVER);
    if (!isLetter(show2)) {
      type(live2, show2, FRAME);
      if (show2.isSent !== true && show2.age >= ARRIVES) {
        show2.isSent = true;
        arrive2(live2, room, show2.to, "face");
      }
      if (isSoon && next2 !== void 0) {
        Object.assign(show2, { was: show2.to });
        return callOne(live2, room, show2, next2);
      }
    }
    if (show2.age < lastsFor(show2)) return;
    show2.isOver = true;
    bringBack(live2);
  };
  var cutShort = (live2) => {
    const { post: post2, show: show2, planes, wanted, lingered } = live2;
    const isDone = wanted === "done";
    const spare = LATE + (isDone ? Math.max(0, LINGER - lingered) : 0);
    if (show2 !== void 0 && show2.isOver !== true) {
      const lasts = isDone && !isLetter(show2) && !isThrown(show2) && show2.isSeen === true && show2.isSent !== true ? ARRIVES + READS.face : lastsFor(show2) + (isThrown(show2) ? 0 : COVER * FRAME);
      const isOpen = isLetter(show2) && show2.age >= opens(show2);
      const toRead = isLetter(show2) && show2.age <= opens(show2) ? Math.max(0, LEAST_READ - (show2.read ?? 0)) : 0;
      if (lasts - show2.age + toRead > spare && !(isDone && isOpen)) show2.away ??= 0;
    }
    planes.forEach((plane2) => {
      if (!isDone || opensAt(plane2) + READS.page - plane2.t > spare) plane2.fallen ??= 0;
    });
    post2.goingTo = wanted;
  };
  var deliver = (live2, room, isStill) => {
    const { post: post2 } = live2;
    takeIn(live2);
    follow(live2);
    gather(live2);
    const isGoing = mustGo(live2);
    if (!isGoing) delete post2.goingTo;
    else if (post2.goingTo !== live2.wanted) cutShort(live2);
    const willSit = live2.wanted === "think" || isScreenAct(live2.wanted);
    post2.waiting = post2.waiting.filter((one) => {
      one.age += FRAME;
      if (isForSession(one.mail) && post2.letter?.isBehind === true) return false;
      if (one.age <= STALE && (willSit || one.mail.way === "in")) return true;
      arrive2(live2, room, one.mail.to, "nod");
      return false;
    });
    if (isStill && isGoing && live2.show !== void 0) endShow(live2);
    if (isStill) live2.planes = [];
    readOn(live2, isStill);
    flyOn(live2, room);
    if (live2.show !== void 0) playOn(live2, room, live2.show, isStill);
    else if (post2.waiting.length === 0) delete live2.stop;
    else if (live2.swap === DUCK && seatOf(live2.scene, 0) !== -1 && live2.scene !== "nap" && post2.waiting[0]?.mail.way === "in") beginShow(live2, room, isStill, true);
    else if (live2.swap !== void 0 || live2.finishing !== void 0 || isGoing || seatOf(live2.scene, 0) === -1 || live2.scene === "nap" || live2.off !== void 0 || isLookingUp(live2)) delete live2.stop;
    else {
      if (live2.stop === void 0) {
        live2.stop = 0;
        moveHands(live2, false);
      }
      if (isStill || live2.stop >= FINISH || isFinished(live2)) beginShow(live2, room, isStill, false);
    }
    live2.isMinding = live2.wanted === "done" && (live2.planes.length > 0 || live2.helpers.some(({ reads: reads2 }) => reads2 !== void 0));
  };

  // src/engine.ts
  var idle = { act: "idle", task: null, computer: 0, helpers: [], born: 0 };
  var labels = {
    idle: "Standing by",
    ponder: "Thinking",
    think: "Thinking",
    pause: "Paused",
    lost: "Disconnected",
    spent: "Usage limit",
    compact: "Compacting",
    done: "Finished",
    command: "Running a command",
    code: "Editing",
    read: "Reading",
    web: "Browsing",
    reply: "Writing",
    team: "Coordinating",
    stuck: "Retrying"
  };
  var demoScenes = ["ponder", "command", "read", "code", "web", "team", "reply", "compact", "done", "idle"];
  function demoAt(i) {
    const act = demoScenes[i % demoScenes.length];
    const task = ["command", "read", "code", "web", "reply"].includes(act) ? act : null;
    const helpers = act === "team" ? [1, 2, 3] : [];
    return {
      ...idle,
      act,
      task,
      helpers,
      born: helpers.length,
      computer: (Math.floor(i / demoScenes.length) + 1) % 5,
      ...helpers.length && { tiny: [{ id: 4, of: 2 }], mail: [{ id: i + 1, way: "out", to: 3 }] }
    };
  }
  var Engine = class {
    live;
    steps = 0;
    limit = 5;
    still = false;
    silly;
    spent;
    constructor(everyone = NOBODY, choices = {}, arrive3 = true) {
      this.live = begin(idle, everyone, arrive3 ? nextArrival(void 0, choices) : void 0, 5, choices, Date.now());
    }
    update(doing) {
      const { chosen, doing: previous } = this.live;
      const allowed = tickedOf(COMPUTER, chosen);
      const computer2 = COMPUTER.turns.indexOf(allowed[doing.computer % allowed.length] ?? allowed[0]);
      if (previous.act !== doing.act || this.silly === void 0) {
        this.silly = pickPlace(SILLY, chosen, void 0, (one) => !one.isAtDesk || doing.act !== "ponder");
      }
      if (doing.spent && !previous.spent) this.spent = pick2(SPENT, chosen, this.spent)?.id;
      hear(this.live, { ...doing, computer: computer2, silly: this.silly, spent: doing.spent && { ...doing.spent, how: this.spent ?? doing.spent.how } });
    }
    get room() {
      const helpers = this.live.helpers;
      let places = helpers.length;
      for (const helper of helpers) {
        if (!helper.isHidden) places = Math.max(places, Math.ceil(helper.place) + 1);
      }
      return Math.min(this.limit, places);
    }
    get width() {
      return WIDTH + this.room * HELPER_WIDTH;
    }
    advance() {
      const { live: live2, still } = this;
      live2.most = this.limit;
      live2.now = Date.now();
      if (++this.steps % FRAMES_PER_TICK === 0) tick2(live2, !still, this.room);
      deliver(live2, this.room, still);
      move(live2, this.room, still);
      step(live2, still);
    }
    draw(terminal) {
      paint.isCoarse = !!terminal;
      paint.isCoarsest = terminal === "quarters";
      const { live: live2, still } = this;
      greet(live2, still);
      const shown = still && live2.shown ? { ...live2.shown, t: 18 } : live2.shown;
      return frame(
        live2.scene,
        still ? stillTimeOf(live2) : timeOf(live2),
        live2.computer,
        shown,
        { helpers: still ? live2.helpers.map((h) => ({ ...h, age: 60, isBlinking: false })) : typing(live2), room: this.room, most: this.limit, tiny: live2.tiny },
        dropOf(live2),
        still ? void 0 : idleOf(live2),
        !still && live2.lids.shut > 0,
        still ? stillOf(live2) : betweenOf(live2)
      );
    }
    click(x, y) {
      press(this.live, this.room, { type: "down", button: "left", x: 0, y: 0, fine: { x: x / PER_COLUMN, y: y / PER_ROW } }, () => this.draw());
    }
  };

  // src/zh.ts
  var zh = {
    "Wardrobe": "\u8863\u67DC",
    "Crews": "\u56E2\u961F",
    "Favorites": "\u6536\u85CF",
    "Schedule": "\u5B9A\u65F6\u6362\u88C5",
    "Motion": "\u52A8\u4F5C",
    "Preferences": "\u8BBE\u7F6E",
    "Done": "\u5B8C\u6210",
    "Animated Codex companion": "Codex \u52A8\u753B\u4F19\u4F34",
    "Standing by": "\u7B49\u4F60\u56DE\u6765",
    "Thinking": "\u6B63\u5728\u601D\u8003",
    "Paused": "\u5DF2\u6682\u505C",
    "Disconnected": "\u8FDE\u63A5\u4E2D\u65AD",
    "Usage limit": "\u5DF2\u8FBE\u7528\u91CF\u4E0A\u9650",
    "Compacting": "\u6B63\u5728\u538B\u7F29\u4E0A\u4E0B\u6587",
    "Finished": "\u4EFB\u52A1\u5B8C\u6210",
    "Running a command": "\u6B63\u5728\u8FD0\u884C\u547D\u4EE4",
    "Editing": "\u6B63\u5728\u4FEE\u6539\u6587\u4EF6",
    "Reading": "\u6B63\u5728\u9605\u8BFB",
    "Browsing": "\u6B63\u5728\u6D4F\u89C8\u7F51\u9875",
    "Writing": "\u6B63\u5728\u5199\u56DE\u590D",
    "Coordinating": "\u6B63\u5728\u534F\u8C03\u5B50\u4EE3\u7406",
    "Retrying": "\u6B63\u5728\u91CD\u8BD5",
    "Dress": "\u9009\u62E9\u6210\u5458",
    "Hats": "\u5E3D\u5B50",
    "Clothes": "\u8863\u670D",
    "Extras": "\u914D\u9970",
    "\u2605 Saved": "\u2605 \u5DF2\u6536\u85CF",
    "\u2606 Save crew": "\u2606 \u6536\u85CF\u56E2\u961F",
    "None": "\u65E0",
    "Original": "\u539F\u59CB\u88C5\u626E",
    "Save a crew in Wardrobe to keep its six outfits here.": "\u5728\u8863\u67DC\u4E2D\u6536\u85CF\u56E2\u961F\uFF0C\u5C31\u80FD\u628A\u516D\u4F4D\u6210\u5458\u7684\u88C5\u626E\u4E00\u8D77\u4FDD\u5B58\u5230\u8FD9\u91CC\u3002",
    "Choose a look for Codex and all five agents.": "\u4E3A Codex \u548C\u4E94\u4F4D\u5C0F\u52A9\u624B\u9009\u62E9\u4E00\u5957\u88C5\u626E\u3002",
    "Remove selected crew": "\u79FB\u9664\u5F53\u524D\u6536\u85CF",
    "Schedule the current outfits in local time. The first matching schedule wins.": "\u6309\u672C\u5730\u65F6\u95F4\u81EA\u52A8\u6362\u4E0A\u5F53\u524D\u88C5\u626E\u3002\u65F6\u6BB5\u91CD\u53E0\u65F6\u4F18\u5148\u4F7F\u7528\u6392\u5728\u524D\u9762\u7684\u65B9\u6848\u3002",
    "Days": "\u65E5\u671F",
    "Every day": "\u6BCF\u5929",
    "Weekdays": "\u5DE5\u4F5C\u65E5",
    "Weekends": "\u5468\u672B",
    "From": "\u5F00\u59CB",
    "To": "\u7ED3\u675F",
    "to": "\u81F3",
    "Add schedule": "\u6DFB\u52A0\u65F6\u6BB5",
    "On": "\u542F\u7528",
    "Off": "\u505C\u7528",
    "Move to top": "\u7F6E\u9876",
    "Remove": "\u79FB\u9664",
    "Animation": "\u52A8\u753B",
    "System motion": "\u8DDF\u968F\u7CFB\u7EDF",
    "Always animate": "\u59CB\u7EC8\u64AD\u653E",
    "Hold still": "\u9759\u6B62",
    "Agent limit": "\u5C0F\u52A9\u624B\u4E0A\u9650",
    "Hide agents": "\u9690\u85CF\u5C0F\u52A9\u624B",
    "Reset motion": "\u91CD\u7F6E\u52A8\u4F5C",
    "Turning up": "\u51FA\u573A\u65B9\u5F0F",
    "At the computer": "\u4F7F\u7528\u7535\u8111",
    "Lost in thought": "\u601D\u8003\u65F6\u7684\u5C0F\u52A8\u4F5C",
    "Waiting for you": "\u7B49\u5F85\u65F6\u7684\u5C0F\u52A8\u4F5C",
    "Messaging a subagent": "\u8054\u7CFB\u5B50\u4EE3\u7406",
    "Letters between sessions": "\u4F1A\u8BDD\u4E4B\u95F4\u4F20\u4FE1",
    "Out of usage": "\u7528\u91CF\u8017\u5C3D",
    "Color": "\u914D\u8272",
    "Blue cloud": "\u7ECF\u5178\u84DD\u4E91",
    "Peach cloud": "\u665A\u971E\u6A59\u4E91",
    "Agent 1": "\u52A9\u624B 1",
    "1 agent": "1 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 2": "\u52A9\u624B 2",
    "2 agents": "2 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 3": "\u52A9\u624B 3",
    "3 agents": "3 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 4": "\u52A9\u624B 4",
    "4 agents": "4 \u4F4D\u5C0F\u52A9\u624B",
    "Agent 5": "\u52A9\u624B 5",
    "5 agents": "5 \u4F4D\u5C0F\u52A9\u624B",
    "Santa hat": "\u5723\u8BDE\u5E3D",
    "Chef\u2019s hat": "\u53A8\u5E08\u5E3D",
    "Hard hat": "\u5B89\u5168\u5E3D",
    "Cowboy hat": "\u725B\u4ED4\u5E3D",
    "Wizard\u2019s hat": "\u5DEB\u5E08\u5E3D",
    "Space helmet": "\u592A\u7A7A\u5934\u76D4",
    "Crown": "\u738B\u51A0",
    "Graduation cap": "\u5B66\u58EB\u5E3D",
    "Headband": "\u53D1\u5E26",
    "Antennae": "\u89E6\u89D2",
    "Big bow": "\u5927\u8774\u8776\u7ED3",
    "Top hat": "\u9AD8\u9876\u793C\u5E3D",
    "Bowler hat": "\u5706\u9876\u793C\u5E3D",
    "Straw hat": "\u8349\u5E3D",
    "Frog hood": "\u9752\u86D9\u5934\u5957",
    "Rubber duck": "\u5C0F\u9EC4\u9E2D",
    "Beret": "\u8D1D\u96F7\u5E3D",
    "Pumpkin": "\u5357\u74DC",
    "Reindeer antlers": "\u9A6F\u9E7F\u89D2",
    "Christmas tree": "\u5723\u8BDE\u6811",
    "Beanie": "\u6BDB\u7EBF\u5E3D",
    "Cap": "\u9E2D\u820C\u5E3D",
    "Flower": "\u5C0F\u82B1",
    "Sprout": "\u5AE9\u82BD",
    "Bright idea": "\u7075\u611F\u706F\u6CE1",
    "Mushroom": "\u8611\u83C7",
    "Pirate hat": "\u6D77\u76D7\u5E3D",
    "Viking helmet": "\u7EF4\u4EAC\u5934\u76D4",
    "Party hat": "\u6D3E\u5BF9\u5E3D",
    "Propeller cap": "\u87BA\u65CB\u6868\u5E3D",
    "Headphones": "\u8033\u673A",
    "Halo": "\u5149\u73AF",
    "Bunny ears": "\u5154\u8033",
    "Cat ears": "\u732B\u8033",
    "Fried egg": "\u714E\u86CB",
    "Stack of books": "\u4E00\u645E\u4E66",
    "Traffic cone": "\u8DEF\u9525",
    "Umbrella hat": "\u96E8\u4F1E\u5E3D",
    "Sailor\u2019s cap": "\u6C34\u624B\u5E3D",
    "Headscarf": "\u5934\u5DFE",
    "Nurse\u2019s cap": "\u62A4\u58EB\u5E3D",
    "Doctor\u2019s mirror": "\u533B\u751F\u989D\u955C",
    "Jester\u2019s hat": "\u5C0F\u4E11\u5E3D",
    "Elf\u2019s hat": "\u7CBE\u7075\u5E3D",
    "Sheep\u2019s wool": "\u7F8A\u6BDB\u5377",
    "Cow\u2019s horns": "\u725B\u89D2",
    "Pig\u2019s ears": "\u732A\u8033",
    "Hen\u2019s comb": "\u9E21\u51A0",
    "Eggshell": "\u86CB\u58F3",
    "Football": "\u8DB3\u7403",
    "Clapperboard": "\u573A\u8BB0\u677F",
    "New Year headband": "\u65B0\u5E74\u5934\u5E26",
    "Alarm clock": "\u95F9\u949F",
    "Nightcap": "\u7761\u5E3D",
    "Hair curlers": "\u5377\u53D1\u7B52",
    "Sleep mask": "\u7761\u7720\u773C\u7F69",
    "Suit": "\u897F\u88C5",
    "Chef\u2019s jacket": "\u53A8\u5E08\u670D",
    "Hi-vis vest": "\u53CD\u5149\u80CC\u5FC3",
    "Sheriff": "\u8B66\u957F\u5236\u670D",
    "Wizard\u2019s robe": "\u5DEB\u5E08\u957F\u888D",
    "Space suit": "\u822A\u5929\u670D",
    "Royal robe": "\u738B\u5BA4\u957F\u888D",
    "Graduation gown": "\u5B66\u4F4D\u670D",
    "Karate suit": "\u7A7A\u624B\u9053\u670D",
    "Bee": "\u871C\u8702\u88C5",
    "Present": "\u793C\u7269\u76D2",
    "Tuxedo": "\u71D5\u5C3E\u670D",
    "Waistcoat and tie": "\u9A6C\u7532\u9886\u5E26",
    "Holiday shirt": "\u5EA6\u5047\u886C\u886B",
    "Raincoat": "\u96E8\u8863",
    "Bathrobe": "\u6D74\u888D",
    "Striped jumper": "\u6761\u7EB9\u6BDB\u8863",
    "Skeleton": "\u9AB7\u9AC5\u88C5",
    "Christmas jumper": "\u5723\u8BDE\u6BDB\u8863",
    "Santa suit": "\u5723\u8BDE\u8001\u4EBA\u88C5",
    "Glitter jacket": "\u4EAE\u7247\u5916\u5957",
    "Hoodie": "\u8FDE\u5E3D\u886B",
    "Varsity jacket": "\u68D2\u7403\u5939\u514B",
    "Heart T-shirt": "\u7231\u5FC3\u77ED\u8896",
    "Strawberry": "\u8349\u8393\u88C5",
    "Lab coat": "\u5B9E\u9A8C\u670D",
    "Scrubs": "\u624B\u672F\u670D",
    "Dungarees": "\u80CC\u5E26\u88E4",
    "Striped apron": "\u6761\u7EB9\u56F4\u88D9",
    "Football shirt": "\u8DB3\u7403\u886B",
    "Superhero": "\u8D85\u7EA7\u82F1\u96C4\u88C5",
    "Pyjamas": "\u7761\u8863",
    "Moon and stars pyjamas": "\u6708\u4EAE\u661F\u661F\u7761\u8863",
    "Bear onesie": "\u5C0F\u718A\u8FDE\u4F53\u670D",
    "Dinosaur onesie": "\u6050\u9F99\u8FDE\u4F53\u670D",
    "Watermelon": "\u897F\u74DC\u88C5",
    "Cardboard box": "\u7EB8\u7BB1",
    "Rubber ring": "\u6E38\u6CF3\u5708",
    "Snowman": "\u96EA\u4EBA\u88C5",
    "Ghost": "\u5E7D\u7075\u88C5",
    "Penguin": "\u4F01\u9E45\u88C5",
    "Duck suit": "\u9E2D\u5B50\u88C5",
    "Cow": "\u5976\u725B\u88C5",
    "Fleece": "\u7F8A\u7F94\u7ED2",
    "Monocle on a chain": "\u94FE\u5F0F\u5355\u7247\u955C",
    "Plain monocle": "\u5355\u7247\u955C\u6846",
    "Monocle with glass": "\u5355\u7247\u773C\u955C",
    "Round glasses": "\u5706\u6846\u773C\u955C",
    "Sunglasses": "\u58A8\u955C",
    "3D glasses": "\u7ACB\u4F53\u773C\u955C",
    "Heart glasses": "\u7231\u5FC3\u773C\u955C",
    "Eyepatch": "\u72EC\u773C\u773C\u7F69",
    "Hero mask": "\u82F1\u96C4\u9762\u7F69",
    "Snorkel": "\u547C\u5438\u7BA1",
    "Moustache": "\u5C0F\u80E1\u5B50",
    "White beard": "\u767D\u80E1\u5B50",
    "Red nose": "\u7EA2\u9F3B\u5B50",
    "Rosy cheeks": "\u816E\u7EA2",
    "Whiskers": "\u732B\u987B",
    "Face mask": "\u53E3\u7F69",
    "Pencil behind his ear": "\u8033\u540E\u94C5\u7B14",
    "Scarf": "\u56F4\u5DFE",
    "Bow tie": "\u9886\u7ED3",
    "Tie": "\u9886\u5E26",
    "Neckerchief": "\u65B9\u5DFE",
    "Gold medal": "\u91D1\u724C",
    "Work badge": "\u5DE5\u724C",
    "Collar with a bell": "\u94C3\u94DB\u9879\u5708",
    "Little bird": "\u5C0F\u9E1F",
    "Angel wings": "\u5929\u4F7F\u7FC5\u8180",
    "Bat wings": "\u8759\u8760\u7FC5\u8180",
    "Stethoscope": "\u542C\u8BCA\u5668",
    "Pig\u2019s snout": "\u732A\u9F3B\u5B50",
    "Beak": "\u9E1F\u5599",
    "Party horn": "\u6D3E\u5BF9\u5587\u53ED",
    "Teddy": "\u6CF0\u8FEA\u718A",
    "Sparkler": "\u4ED9\u5973\u68D2",
    "Gentlemen": "\u7EC5\u58EB\u56E2",
    "Pirates": "\u6D77\u76D7\u56E2",
    "Dr Codex": "\u533B\u7597\u5C0F\u961F",
    "Kitchen": "\u53A8\u623F",
    "Building site": "\u5EFA\u7B51\u5DE5\u5730",
    "Royal court": "\u738B\u5BA4",
    "Wizard school": "\u9B54\u6CD5\u5B66\u6821",
    "Santa\u2019s workshop": "\u5723\u8BDE\u5DE5\u574A",
    "Space mission": "\u592A\u7A7A\u63A2\u7D22",
    "Wild West": "\u897F\u90E8\u725B\u4ED4",
    "Beehive": "\u8702\u5DE2",
    "Farm": "\u519C\u573A",
    "Mother duck": "\u9E2D\u5988\u5988",
    "Halloween": "\u4E07\u5723\u8282",
    "New Year": "\u65B0\u5E74",
    "Snowman and penguins": "\u96EA\u4EBA\u548C\u4F01\u9E45",
    "Laboratory": "\u5B9E\u9A8C\u5BA4",
    "Football team": "\u8DB3\u7403\u961F",
    "Garden": "\u82B1\u56ED",
    "Film crew": "\u7535\u5F71\u5267\u7EC4",
    "Classic": "\u7ECF\u5178",
    "Sleepover": "\u7761\u8863\u6D3E\u5BF9",
    "Looks around": "\u4E1C\u5F20\u897F\u671B",
    "Looks at the message box": "\u770B\u5411\u8F93\u5165\u6846",
    "Yawns": "\u6253\u54C8\u6B20",
    "Stretches": "\u4F38\u61D2\u8170",
    "Taps his foot": "\u811A\u5C16\u6253\u62CD\u5B50",
    "Sways": "\u5DE6\u53F3\u6447\u6446",
    "Hums a tune": "\u54FC\u5C0F\u66F2",
    "Waves": "\u6325\u624B",
    "Has a coffee": "\u559D\u5496\u5561",
    "Reads a little book": "\u770B\u5C0F\u4E66",
    "Meets a butterfly": "\u9047\u89C1\u8774\u8776",
    "Sits down for a bit": "\u5750\u4E00\u4F1A\u513F",
    "Goes for a little stroll": "\u6563\u6B65",
    "Sneezes": "\u6253\u55B7\u568F",
    "Balances on one side": "\u5355\u811A\u7AD9\u7ACB",
    "Bounces a ball": "\u62CD\u7403",
    "Watches a sprout grow": "\u770B\u5AE9\u82BD\u957F\u5927",
    "Listens to music": "\u542C\u97F3\u4E50",
    "Catches a leaf on his head": "\u5934\u9876\u843D\u53F6",
    "Hides, then peeks": "\u8EB2\u8D77\u6765\u518D\u63A2\u5934",
    "Scratches his head": "\u6320\u5934",
    "Turns round": "\u8F6C\u4E2A\u8EAB",
    "Blows a bubble": "\u5439\u6CE1\u6CE1",
    "Sweeps up": "\u626B\u5730",
    "Moonwalks": "\u592A\u7A7A\u6B65",
    "Trips over nothing": "\u5E73\u5730\u7ECA\u4E00\u8DE4",
    "Laptop": "\u7B14\u8BB0\u672C\u7535\u8111",
    "Giant keyboard": "\u5DE8\u578B\u952E\u76D8",
    "Big keyboard": "\u5927\u952E\u76D8",
    "Small keyboard": "\u5C0F\u952E\u76D8",
    "Behind the laptop": "\u8EB2\u5728\u7535\u8111\u540E\u9762",
    "Hops twice": "\u8FDE\u8DF3\u4E24\u4E0B",
    "Climbs up": "\u722C\u4E0A\u6765",
    "Drops in": "\u4ECE\u5929\u800C\u964D",
    "Switches on": "\u5F00\u673A",
    "Comes up in a lift": "\u5750\u7535\u68AF",
    "Pops up and waves": "\u63A2\u5934\u6325\u624B",
    "Springs up": "\u5F39\u4E0A\u6765",
    "Sprouts": "\u53D1\u82BD",
    "Builds up": "\u62FC\u8D77\u6765",
    "Is delivered": "\u5FEB\u9012\u9001\u8FBE",
    "Bonks his forehead on the desk": "\u8111\u95E8\u78D5\u684C\u5B50",
    "Spins slowly round": "\u6162\u60A0\u60A0\u8F6C\u5708",
    "Juggles his three dots": "\u629B\u63A5\u4E09\u4E2A\u70B9",
    "Gets tangled in his thought": "\u88AB\u601D\u7EEA\u7F20\u4F4F",
    "Blows it up until it pops": "\u5439\u7834\u6C14\u6CE1",
    "Gets rained on": "\u5934\u9876\u4E0B\u96E8",
    "A paper plane": "\u7EB8\u98DE\u673A",
    "A call": "\u6253\u7535\u8BDD",
    "Pushed through the screen": "\u7A7F\u8FC7\u5C4F\u5E55",
    "Handed over": "\u4EB2\u624B\u9012\u4FE1",
    "Asleep on his keyboard": "\u8DB4\u5728\u952E\u76D8\u4E0A\u7761\u89C9",
    "Nightcap and cocoa": "\u7761\u5E3D\u4E0E\u70ED\u53EF\u53EF",
    "At the bar": "\u5750\u5728\u5427\u53F0\u65C1"
  };
  function chinese(value) {
    if (Object.hasOwn(zh, value)) return zh[value];
    return value.replace(/^Crew (\d+)$/, "\u56E2\u961F $1").replace(/^Every day,? /, "\u6BCF\u5929 ").replace(/^Weekdays,? /, "\u5DE5\u4F5C\u65E5 ").replace(/^Weekends,? /, "\u5468\u672B ").replace(/midnight/g, "00:00").replace("all day", "\u5168\u5929").replace(" to ", " \u81F3 ");
  }

  // src/art/crews.ts
  var CREWS = {
    gentlemen: {
      name: "Gentlemen",
      him: { hat: "top", clothes: "suit", accessory: "monocleGlass" },
      minis: [
        { hat: "bowler", clothes: "suit", accessory: "moustache" },
        { hat: "top", clothes: "waistcoat" },
        { hat: "bowler", clothes: "tuxedo", accessory: "monoclePlain" },
        { hat: "straw", clothes: "waistcoat", accessory: "moustache" },
        { hat: "top", clothes: "tuxedo" }
      ]
    },
    pirates: {
      name: "Pirates",
      him: { hat: "pirate", clothes: "breton", accessory: "patch" },
      minis: [
        { hat: "sailor", clothes: "breton" },
        { hat: "headscarf", clothes: "breton", accessory: "patch" },
        { hat: "sailor", clothes: "breton", accessory: "bandana" },
        { hat: "headscarf", clothes: "dungarees", accessory: "bird" },
        { hat: "sailor", clothes: "breton", accessory: "moustache" }
      ]
    },
    hospital: {
      name: "Dr Codex",
      him: { hat: "mirror", clothes: "lab", accessory: "stethoscope" },
      minis: [
        { hat: "nurse", clothes: "scrubs" },
        { clothes: "scrubs", accessory: "surgical" },
        { hat: "nurse", clothes: "scrubs", accessory: "glasses" },
        { clothes: "lab", accessory: "badge" },
        { hat: "nurse", clothes: "scrubs", accessory: "surgical" }
      ]
    },
    kitchen: {
      name: "Kitchen",
      him: { hat: "chef", clothes: "chef", accessory: "moustache" },
      minis: [
        { hat: "chef", clothes: "apron" },
        { hat: "egg", clothes: "chef" },
        { hat: "chef", clothes: "chef", accessory: "bandana" },
        { clothes: "tuxedo", accessory: "moustache" },
        { hat: "mushroom", clothes: "apron" }
      ]
    },
    site: {
      name: "Building site",
      him: { hat: "hard", clothes: "hivis", accessory: "pencil" },
      minis: [
        { hat: "hard", clothes: "dungarees" },
        { hat: "cone", clothes: "hivis" },
        { hat: "hard", clothes: "hivis", accessory: "shades" },
        { hat: "cap", clothes: "dungarees" },
        { hat: "hard", clothes: "dungarees", accessory: "moustache" }
      ]
    },
    court: {
      name: "Royal court",
      him: { hat: "crown", clothes: "robe", accessory: "monocleChain" },
      minis: [
        { hat: "jester", accessory: "bell" },
        { hat: "bow", clothes: "robe" },
        { clothes: "tuxedo", accessory: "monoclePlain" },
        { hat: "crown", accessory: "medal" },
        { hat: "beret", clothes: "waistcoat" }
      ]
    },
    wizards: {
      name: "Wizard school",
      him: { hat: "wizard", clothes: "wizard", accessory: "beard" },
      minis: [
        { hat: "wizard", clothes: "wizard" },
        { hat: "frog" },
        { hat: "wizard", clothes: "hoodie", accessory: "bird" },
        { hat: "cat", accessory: "whiskers" },
        { hat: "books", clothes: "wizard" }
      ]
    },
    workshop: {
      name: "Santa\u2019s workshop",
      him: { hat: "santa", clothes: "santa", accessory: "beard" },
      minis: [
        { hat: "elf", clothes: "christmas" },
        { hat: "antlers", accessory: "redNose" },
        { hat: "elf", clothes: "dungarees" },
        { hat: "bow", clothes: "gift" },
        { hat: "elf", clothes: "christmas", accessory: "glasses" }
      ]
    },
    space: {
      name: "Space mission",
      him: { hat: "space", clothes: "space", accessory: "medal" },
      minis: [
        { hat: "space", clothes: "space" },
        { hat: "antennae", clothes: "scrubs" },
        { hat: "headphones", clothes: "space" },
        { hat: "space", clothes: "space", accessory: "badge" },
        { hat: "headphones", clothes: "waistcoat", accessory: "glasses" }
      ]
    },
    sheriff: {
      name: "Wild West",
      him: { hat: "cowboy", clothes: "sheriff", accessory: "bandana" },
      minis: [
        { hat: "cowboy", clothes: "dungarees" },
        { hat: "cow", clothes: "cow" },
        { hat: "cowboy", clothes: "waistcoat", accessory: "moustache" },
        { hat: "cowboy", accessory: "bandana" },
        { hat: "straw", clothes: "dungarees", accessory: "moustache" }
      ]
    },
    bees: {
      name: "Beehive",
      him: { hat: "crown", clothes: "bee", accessory: "wings" },
      minis: [
        { hat: "antennae", clothes: "bee", accessory: "wings" },
        { hat: "hard", clothes: "bee", accessory: "wings" },
        { hat: "flower" },
        { hat: "antennae", clothes: "bee", accessory: "glasses" },
        { hat: "bow", clothes: "bee", accessory: "wings" }
      ]
    },
    farm: {
      name: "Farm",
      him: { hat: "straw", clothes: "dungarees", accessory: "bandana" },
      minis: [
        { hat: "cow", clothes: "cow" },
        { hat: "pig", accessory: "snout" },
        { hat: "sheep", clothes: "fleece" },
        { hat: "hen", clothes: "fleece", accessory: "beak" },
        { hat: "cat", accessory: "whiskers" }
      ]
    },
    ducks: {
      name: "Mother duck",
      him: { hat: "headscarf", clothes: "duckling", accessory: "beak" },
      minis: [
        { clothes: "duckling", accessory: "beak" },
        { hat: "shell", clothes: "duckling", accessory: "beak" },
        { hat: "bow", clothes: "duckling", accessory: "beak" },
        { hat: "propeller", clothes: "duckling", accessory: "beak" },
        { hat: "flower", clothes: "duckling", accessory: "beak" }
      ]
    },
    halloween: {
      name: "Halloween",
      him: { hat: "pumpkin", clothes: "skeleton", accessory: "bat" },
      minis: [
        { clothes: "ghost" },
        { hat: "wizard", clothes: "gown" },
        { hat: "cat", clothes: "skeleton", accessory: "whiskers" },
        { hat: "pumpkin", accessory: "bat" },
        { hat: "bow", clothes: "ghost" }
      ]
    },
    newYear: {
      name: "New Year",
      him: { hat: "year", clothes: "glitter", accessory: "sparkler" },
      minis: [
        { hat: "party", accessory: "horn" },
        { hat: "clock", clothes: "tuxedo" },
        { hat: "top", clothes: "glitter", accessory: "sparkler" },
        { hat: "year", clothes: "waistcoat", accessory: "bowTie" },
        { hat: "bow", clothes: "glitter", accessory: "hearts" }
      ]
    },
    snow: {
      name: "Snowman and penguins",
      him: { hat: "top", clothes: "snowman", accessory: "scarf" },
      minis: [
        { clothes: "penguin", accessory: "beak" },
        { hat: "beanie", clothes: "penguin", accessory: "beak" },
        { hat: "headphones", clothes: "penguin", accessory: "beak" },
        { clothes: "penguin", accessory: "scarf" },
        { hat: "bow", clothes: "penguin", accessory: "beak" }
      ]
    },
    lab: {
      name: "Laboratory",
      him: { hat: "bulb", clothes: "lab", accessory: "glasses" },
      minis: [
        { clothes: "lab", accessory: "glasses" },
        { hat: "graduate", clothes: "lab" },
        { clothes: "lab", accessory: "snorkel" },
        { hat: "sprout", clothes: "lab" },
        { clothes: "lab", accessory: "moustache" }
      ]
    },
    football: {
      name: "Football team",
      him: { hat: "cap", clothes: "varsity", accessory: "moustache" },
      minis: [
        { hat: "headband", clothes: "football" },
        { hat: "ball", clothes: "football" },
        { clothes: "football" },
        { hat: "cap", clothes: "raincoat" },
        { hat: "beanie", clothes: "football" }
      ]
    },
    garden: {
      name: "Garden",
      him: { hat: "straw", clothes: "apron", accessory: "bird" },
      minis: [
        { hat: "flower", accessory: "cheeks" },
        { hat: "sprout", clothes: "strawberry" },
        { hat: "mushroom" },
        { hat: "antennae", clothes: "bee", accessory: "wings" },
        { hat: "sprout", clothes: "box" }
      ]
    },
    film: {
      name: "Film crew",
      him: { hat: "beret", clothes: "breton", accessory: "shades" },
      minis: [
        { hat: "clapper", clothes: "hoodie" },
        { hat: "headphones", clothes: "hoodie", accessory: "badge" },
        { clothes: "tuxedo", accessory: "shades" },
        { hat: "bow", accessory: "hearts" },
        { hat: "cap", accessory: "cinema" }
      ]
    },
    classic: {
      name: "Classic",
      him: {},
      minis: [
        { hat: "headphones" },
        { hat: "sprout" },
        { hat: "wizard" },
        { hat: "crown" },
        { hat: "space" }
      ]
    },
    sleepover: {
      name: "Sleepover",
      him: { hat: "nightcap", clothes: "pyjamas", accessory: "cheeks" },
      minis: [
        { hat: "curlers", clothes: "bathrobe" },
        { clothes: "bear" },
        { hat: "sleepMask", clothes: "pyjamas" },
        { clothes: "dino", accessory: "teddy" },
        { hat: "nightcap", clothes: "night" }
      ]
    }
  };

  // src/art/schedule.ts
  var A_DAY = 864e5;
  var MIDNIGHT = 24 * 60;
  var dayOf = (year, month, date) => Date.UTC(year, month - 1, date) / A_DAY;
  var dateOf = (day) => {
    const at2 = new Date(day * A_DAY);
    return { year: at2.getUTCFullYear(), month: at2.getUTCMonth() + 1, date: at2.getUTCDate() };
  };
  var weekdayOf = (day) => ((day + 4) % 7 + 7) % 7;
  var HERE = {
    at: (ms) => {
      const at2 = new Date(ms);
      return { day: dayOf(at2.getFullYear(), at2.getMonth() + 1, at2.getDate()), minutes: at2.getHours() * 60 + at2.getMinutes() };
    },
    ms: (day, minutes) => {
      const { year, month, date } = dateOf(day);
      return new Date(year, month - 1, date, 0, minutes).getTime();
    }
  };
  var momentOf = (zone, day, minutes) => {
    const ms = zone.ms(day, minutes);
    const past = (at2) => {
      const wall = zone.at(at2);
      return (wall.day - day) * MIDNIGHT + wall.minutes - minutes;
    };
    let [before, after] = [-Math.max(0, past(ms)), 0];
    while (after - before > 1) {
      const middle = Math.floor((before + after) / 2);
      if (past(ms + middle * 6e4) < 0) before = middle;
      else after = middle;
    }
    return ms + after * 6e4;
  };
  var DAY_END = 48;
  var EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
  var daysIn = (month) => month === 2 ? 29 : [4, 6, 9, 11].includes(month) ? 30 : 31;
  var yearly = (year, [month, date]) => Math.min(dayOf(year, month, date), dayOf(year, month + 1, 1) - 1);
  var isAllDay = ({ from, to }) => from === 0 && to === DAY_END;
  var datesFrom = (year, [first, last2]) => {
    const isOver = first[0] > last2[0] || first[0] === last2[0] && first[1] > last2[1];
    return [yearly(year, first), yearly(year + (isOver ? 1 : 0), last2)];
  };
  var isDay = ({ days, dates }, day) => {
    if (dates === void 0) return days.includes(weekdayOf(day));
    const { year } = dateOf(day);
    return [year - 1, year].some((one) => {
      const [first, last2] = datesFrom(one, dates);
      return first <= day && day <= last2;
    });
  };
  var isLong = (when) => when.dates !== void 0 && isAllDay(when);
  var spanOf2 = (entry, day, zone) => ({
    entry,
    day,
    from: momentOf(zone, day, entry.from * 30),
    to: momentOf(zone, day + (entry.to <= entry.from ? 1 : 0), entry.to * 30)
  });
  var longSpanOf = (entry, year, dates, zone) => {
    const [first, last2] = datesFrom(year, dates);
    return { entry, day: first, from: momentOf(zone, first, 0), to: momentOf(zone, last2, MIDNIGHT) };
  };
  var spanAt = (entry, now, zone) => {
    if (!entry.isOn) return void 0;
    const { day } = zone.at(now);
    const { dates } = entry;
    const spans = dates !== void 0 && isLong(entry) ? [0, 1].map((ago) => longSpanOf(entry, dateOf(day).year - ago, dates, zone)) : [day, day - 1].filter((one) => isDay(entry, one)).map((one) => spanOf2(entry, one, zone));
    return spans.find(({ from, to }) => from <= now && now < to);
  };
  var skipOf = ({ entry, day }, now, zone = HERE) => ({ id: entry.id, day: isLong(entry) ? zone.at(now).day : day });
  var isSkipped = ({ skipped }, span, now, zone) => {
    const { id, day } = skipOf(span, now, zone);
    return skipped.some((one) => one.id === id && one.day === day);
  };
  var onNow = (table, now, zone) => {
    const all2 = table.entries.flatMap((entry) => spanAt(entry, now, zone) ?? []);
    return [...all2.filter(({ entry }) => entry.dates !== void 0), ...all2.filter(({ entry }) => entry.dates === void 0)];
  };
  var wearsAt = (table, now, zone = HERE) => {
    const all2 = onNow(table, now, zone);
    const { byHand } = table;
    const over = byHand && all2.find(({ entry, day }) => entry.id === byHand.id && day === byHand.day);
    if (byHand !== void 0 && over !== void 0) return { span: over, everyone: byHand.everyone, isByHand: true, waiting: [], skipped: [] };
    const skipped = all2.filter((span2) => isSkipped(table, span2, now, zone));
    const [span, ...waiting2] = all2.filter((one) => !skipped.includes(one));
    return { ...span !== void 0 && { span, everyone: span.entry.everyone }, isByHand: false, waiting: waiting2, skipped };
  };
  var MOST_ENTRIES = 12;
  var objectFrom = (kept) => typeof kept === "object" && kept !== null && !Array.isArray(kept) ? kept : {};
  var listFrom = (kept) => Array.isArray(kept) ? kept : [];
  var idIn = (kept) => objectFrom(kept).id;
  var stepped = (kept, step2) => {
    const before = objectFrom(kept);
    const entries = listFrom(before.entries);
    const skipped = listFrom(before.skipped);
    const { byHand, ...rest } = before;
    const without = (id, isNow = false) => ({ ...rest, ...byHand !== void 0 && !isNow && idIn(byHand) !== id && { byHand }, skipped: skipped.filter((one) => idIn(one) !== id) });
    const isThis = (id) => (one) => idIn(one) === id;
    if (step2.is === "put") {
      const { entry } = step2;
      const isNew = !entries.some(isThis(entry.id));
      return { ...without(entry.id, step2.isNow), entries: isNew ? [entry, ...entries] : entries.map((one) => isThis(entry.id)(one) ? entry : one) };
    }
    if (step2.is === "gone") return { ...without(step2.id), entries: entries.filter((one) => !isThis(step2.id)(one)) };
    if (step2.is === "first") return { ...before, entries: [...entries.filter(isThis(step2.id)), ...entries.filter((one) => !isThis(step2.id)(one))] };
    if (step2.is === "switched") return { ...without(step2.id, step2.isNow), entries: entries.map((one) => isThis(step2.id)(one) ? { ...objectFrom(one), isOn: step2.isOn } : one) };
    if (step2.is === "dressed") return { ...before, byHand: step2.byHand };
    if (step2.is === "undressed") return { ...rest };
    if (step2.is === "skipped") return { ...before, skipped: [...skipped.filter((one) => !isThis(step2.skip.id)(one)), step2.skip] };
    if (step2.is === "unskipped") return { ...before, skipped: skipped.filter((one) => !isThis(step2.skip.id)(one)) };
    return before;
  };
  var isWhole = (n, from, to) => Number.isInteger(n) && n >= from && n <= to;
  var dateFrom = (kept) => {
    const [month, date] = listFrom(kept);
    return isWhole(month, 1, 12) && isWhole(date, 1, daysIn(month)) ? [month, date] : void 0;
  };
  var entryFrom = (kept) => {
    const { id, isOn, everyone, crew, from, to, days, dates } = objectFrom(kept);
    const [first, last2] = listFrom(dates).map(dateFrom);
    if (typeof id !== "string" || id === "" || id.length > 40 || !isWhole(from, 0, DAY_END - 1) || !isWhole(to, 1, DAY_END)) return [];
    const weekdays = EVERY_DAY.filter((day) => listFrom(days).includes(day));
    if (dates !== void 0 ? first === void 0 || last2 === void 0 : weekdays.length === 0) return [];
    const team = typeof crew === "string" && Object.hasOwn(CREWS, crew) ? CREWS[crew] : void 0;
    return [
      {
        id,
        isOn: isOn !== false,
        everyone: everyoneFrom(team ?? everyone),
        ...team !== void 0 && { crew },
        from,
        to,
        days: weekdays,
        ...first !== void 0 && last2 !== void 0 && { dates: [first, last2] }
      }
    ];
  };
  var skipFrom = (kept) => {
    const { id, day } = objectFrom(kept);
    return typeof id === "string" && Number.isInteger(day) ? [{ id, day }] : [];
  };
  var timetableFrom = (kept) => {
    const { entries, byHand, skipped } = objectFrom(kept);
    const [hand2] = skipFrom(byHand);
    return {
      entries: listFrom(entries).flatMap(entryFrom).filter(({ id }, i, all2) => all2.findIndex((other2) => other2.id === id) === i).slice(0, MOST_ENTRIES * 2),
      ...hand2 !== void 0 && { byHand: { ...hand2, everyone: everyoneFrom(objectFrom(byHand).everyone) } },
      skipped: listFrom(skipped).flatMap(skipFrom)
    };
  };
  var DAYS2 = { every: EVERY_DAY, week: [1, 2, 3, 4, 5], weekend: [0, 6] };
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var WEEK = [1, 2, 3, 4, 5, 6, 0];
  var two = (n) => String(n).padStart(2, "0");
  var clockOf2 = (half5) => `${two(Math.floor(half5 / 2) % 24)}:${half5 % 2 === 0 ? "00" : "30"}`;
  var timeOf2 = (half5) => half5 % DAY_END === 0 ? "midnight" : clockOf2(half5);
  var hoursOf = (when) => isAllDay(when) ? "all day" : `${timeOf2(when.from)} to ${timeOf2(when.to)}`;
  var dateText = ([month, date]) => `${date} ${MONTHS[month - 1]}`;
  var isSet = (days, ...set) => days.length === set.length && set.every((day) => days.includes(day));
  var weekText = (days) => {
    if (days.length === 7) return "Every day";
    if (isSet(days, 1, 2, 3, 4, 5)) return "Weekdays";
    if (isSet(days, 0, 6)) return "Weekends";
    const week = WEEK.filter((day) => days.includes(day));
    return week.length === 1 ? `${WEEKDAYS[week[0] ?? 0]}s` : week.map((day) => WEEKDAYS[day]?.slice(0, 3)).join(", ");
  };
  var whenText = (when) => {
    const { days, dates } = when;
    if (dates === void 0) return `${weekText(days)}, ${hoursOf(when)}`;
    const [first, last2] = [dateText(dates[0]), dateText(dates[1])];
    return `${first === last2 ? first : `${first} to ${last2}`}${isAllDay(when) ? "" : `, ${hoursOf(when)}`}`;
  };

  // src/web.ts
  var get = (id) => document.getElementById(id);
  var canvas = get("actor");
  var native = !!window.webkit?.messageHandlers?.busy;
  var localise = (value) => native ? chinese(value) : value;
  if (native) {
    document.documentElement.lang = "zh-CN";
    get("close").textContent = "\u5B8C\u6210";
    get("status").textContent = chinese(labels.idle);
    get("actor").setAttribute("aria-label", "Codex \u52A8\u753B\u4F19\u4F34");
    document.querySelector("nav").setAttribute("aria-label", "\u8BBE\u7F6E");
  }
  var live = document.body.hasAttribute("data-live") && location.hostname === "127.0.0.1";
  var post = (value) => window.webkit?.messageHandlers.busy.postMessage(value);
  var key = "busy-codex";
  function readPrefs() {
    try {
      return JSON.parse(window.busyPrefs ?? localStorage.getItem(key) ?? "{}") ?? {};
    } catch {
      return {};
    }
  }
  var raw = readPrefs();
  var prefs = {
    everyone: everyoneFrom(raw.everyone ?? CREWS.classic),
    stars: favouritesFrom(raw.stars),
    limit: Number.isInteger(raw.limit) && raw.limit >= 0 && raw.limit <= 5 ? raw.limit : 5,
    choices: chosenFrom(raw.choices),
    table: timetableFrom(raw.table),
    peach: raw.peach === true,
    motion: ["always", "still"].includes(raw.motion) ? raw.motion : "system"
  };
  var current = () => wearsAt(prefs.table, Date.now()).everyone ?? prefs.everyone;
  var engine = new Engine(current(), prefs.choices, native || live);
  var reduced = matchMedia("(prefers-reduced-motion: reduce)");
  function apply() {
    engine.live.wants = current();
    engine.live.chosen = prefs.choices;
    engine.limit = prefs.limit;
    engine.still = prefs.motion === "still" || prefs.motion === "system" && reduced.matches;
  }
  reduced.addEventListener("change", apply);
  apply();
  setInterval(apply, 15e3);
  function save() {
    apply();
    const json = JSON.stringify(prefs);
    try {
      localStorage.setItem(key, json);
    } catch {
    }
    post({ prefs: json });
  }
  var sunset = {
    "#d4d8ff": "#ffe0ba",
    "#acaeff": "#ffbb8c",
    "#819fff": "#fa9867",
    "#607ff9": "#ef764b",
    "#4964f5": "#d65940",
    "#343fca": "#932d32",
    "#3d52df": "#a3372e",
    "#4155ff": "#a83a35"
  };
  function draw(c, parts, width2, height, dx = 0, dy = 0) {
    const scale = 4;
    if (c.width !== width2 * scale || c.height !== height * scale) {
      c.width = width2 * scale;
      c.height = height * scale;
    }
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    for (const [x, y, w, h, color] of parts) {
      ctx.fillStyle = prefs.peach ? sunset[color] ?? color : color;
      ctx.fillRect(Math.round((x + dx) * scale), Math.round((y + dy) * scale), Math.round(w * scale), Math.round(h * scale));
    }
  }
  var last = "";
  var bounds = "";
  var width = 0;
  function render() {
    engine.advance();
    const parts = engine.draw();
    const hash = JSON.stringify(parts);
    if (last === hash && width === engine.width) return;
    last = hash;
    draw(canvas, parts, engine.width, HEIGHT);
    if (width !== engine.width) {
      width = engine.width;
      post({ width });
    }
    if (native && parts.length) {
      const x = Math.min(...parts.map(([x2]) => x2)), y = Math.min(...parts.map(([, y2]) => y2));
      const hit = [x, y, Math.max(...parts.map(([x2, , w]) => x2 + w)) - x, Math.max(...parts.map(([, y2, , h]) => y2 + h)) - y];
      if (bounds !== String(hit)) {
        bounds = String(hit);
        post({ hit });
      }
    }
  }
  window.updateDoing = (d, hidden2 = false) => {
    engine.update(d);
    if (native && hidden2) {
      const expected = Math.min(engine.limit, d.helpers.length);
      for (let i = 0; i < 150 && engine.room !== expected; i++) engine.advance();
      render();
    }
    get("status").textContent = localise(labels[d.act]);
    canvas.setAttribute("aria-label", localise(labels[d.act]) + (native ? "\uFF0C\u70B9\u6309\u6325\u624B\u3002" : ". Click to wave."));
  };
  window.showSettings = (open) => {
    document.body.classList.toggle("floating", !open && native);
    if (open) panel();
    post({ settings: open });
  };
  document.body.classList.toggle("native", native);
  document.body.classList.toggle("floating", native);
  get("close").hidden = !native;
  get("close").onclick = () => window.showSettings(false);
  get("mode").textContent = native ? "\u8BBE\u7F6E" : live ? "Live" : "Preview";
  get("next").hidden = native || live;
  canvas.onclick = (e) => {
    const r2 = canvas.getBoundingClientRect();
    const scale = Math.min(r2.width / engine.width, r2.height / HEIGHT);
    engine.click((e.clientX - r2.left - r2.width / 2) / scale + engine.width / 2, (e.clientY - r2.bottom) / scale + HEIGHT);
  };
  canvas.onkeydown = (e) => {
    if (["Enter", " "].includes(e.key)) {
      e.preventDefault();
      const [x, y, w, h] = engine.draw().filter(([x2]) => x2 >= engine.width - 96).sort((a, b) => b[2] * b[3] - a[2] * a[3])[0] ?? [0, 0, 0, 0];
      engine.click(x + w / 2, y + h / 2);
    }
  };
  var scene = 1;
  var timer;
  function next() {
    clearTimeout(timer);
    const d = demoAt(scene++);
    window.updateDoing(d);
    timer = window.setTimeout(next, d.act === "team" ? 6600 : 3900);
  }
  async function follow2() {
    let previous = "", failures = 0;
    while (failures < 4) {
      try {
        const response = await fetch("./state", { cache: "no-store", signal: AbortSignal.timeout(4500) });
        if (!response.ok) throw Error("Disconnected");
        const frame2 = await response.text();
        if (frame2 !== previous) window.updateDoing(JSON.parse(frame2));
        previous = frame2;
        failures = 0;
      } catch {
        failures++;
      }
      await new Promise((resolve) => setTimeout(resolve, 400));
    }
    get("mode").textContent = "Offline";
    window.updateDoing({ act: "lost", task: null, computer: 0, helpers: [], born: 0 });
  }
  if (live) void follow2();
  else if (!native) {
    get("next").onclick = next;
    next();
  }
  render();
  setInterval(render, FRAME_MS);
  var tabs = ["Wardrobe", "Crews", "Favorites", "Schedule", "Motion"];
  var tab = tabs[0];
  var who = 0;
  var slot = "hat";
  var parent = get("panel");
  function add(to, tag, text = "", cls = "") {
    const el = document.createElement(tag);
    el.textContent = localise(text);
    el.className = cls;
    to.append(el);
    return el;
  }
  var row = () => add(parent, "div", "", "row");
  function button(to, text, click, active) {
    const b = add(to, "button", text);
    if (active !== void 0) b.setAttribute("aria-pressed", String(active));
    b.onclick = click;
    return b;
  }
  function select(to, name, options, value, change2) {
    const s = add(to, "select");
    s.setAttribute("aria-label", localise(name));
    options.forEach((label) => add(s, "option", label));
    s.selectedIndex = value;
    s.onchange = () => change2?.(s.selectedIndex);
    return s;
  }
  function plan(step2) {
    prefs.table = timetableFrom(stepped(prefs.table, step2));
    save();
    panel();
  }
  function wear(everyone) {
    prefs.everyone = everyoneFrom(everyone);
    const active = wearsAt(prefs.table, Date.now()).span;
    if (active) plan({ is: "dressed", byHand: { id: active.entry.id, day: active.day, everyone: prefs.everyone } });
    else {
      save();
      panel(true);
    }
  }
  function tile(to, title, look, click, active) {
    const b = button(to, "", click, active);
    b.className = "tile";
    const c = add(b, "canvas");
    draw(c, frame("idle", 0, 0, void 0, void 0, 0, void 0, false, { outfit: look }), 54, 36, -9, -12);
    add(b, "span", title);
  }
  function panel(keep = false) {
    const scroll = parent.scrollTop;
    const nav = document.querySelector("nav");
    nav.replaceChildren();
    for (const t of tabs) button(nav, t, () => {
      tab = t;
      panel();
    }, t === tab);
    parent.replaceChildren();
    const all2 = current();
    if (tab === "Wardrobe") {
      const top = row();
      select(top, "Dress", ["Codex", ...Array.from({ length: 5 }, (_, i) => "Agent " + (i + 1))], who, (i) => {
        who = i;
        panel();
      });
      if (native) select(top, "Color", ["Blue cloud", "Peach cloud"], Number(prefs.peach), (i) => {
        prefs.peach = !!i;
        last = "";
        save();
        panel(true);
      });
      const look = who === 0 ? all2.him : all2.minis[who - 1];
      for (const s of ["hat", "clothes", "accessory"]) button(top, { hat: "Hats", clothes: "Clothes", accessory: "Extras" }[s], () => {
        slot = s;
        panel();
      }, s === slot);
      const saved = prefs.stars.some((star) => isSameEveryone(star, all2));
      button(top, saved ? "\u2605 Saved" : "\u2606 Save crew", () => {
        prefs.stars = saved ? prefs.stars.filter((star) => !isSameEveryone(star, all2)) : favouritesFrom([all2, ...prefs.stars]);
        save();
        panel(true);
      }, saved).disabled = isSameEveryone(all2, NOBODY);
      const grid = add(parent, "div", "", "grid");
      for (const id of ["", ...Object.keys(WARDROBE[slot])]) {
        const next2 = { ...look, [slot]: id || void 0 };
        tile(grid, id ? WARDROBE[slot][id].name : "None", next2, () => {
          const team = everyoneFrom(all2);
          if (who) Object.assign(team.minis, { [who - 1]: next2 });
          else team.him = next2;
          wear(team);
        }, (look[slot] ?? "") === id);
      }
    } else if (tab === "Crews" || tab === "Favorites") {
      const fav = tab === "Favorites";
      add(parent, "p", fav ? "Save a crew in Wardrobe to keep its six outfits here." : "Choose a look for Codex and all five agents.");
      const grid = add(parent, "div", "", "grid");
      const teams = fav ? prefs.stars.map((s, i) => ({ ...s, name: "Crew " + (i + 1) })) : [{ ...NOBODY, name: "Original" }, ...Object.values(CREWS)];
      for (const team of teams) tile(grid, team.name, team.him, () => wear(team), isSameEveryone(team, all2));
      if (fav && prefs.stars.some((s) => isSameEveryone(s, all2))) button(parent, "Remove selected crew", () => {
        prefs.stars = prefs.stars.filter((s) => !isSameEveryone(s, all2));
        save();
        panel();
      });
    } else if (tab === "Schedule") {
      add(parent, "p", "Schedule the current outfits in local time. The first matching schedule wins.");
      const top = row(), days = select(top, "Days", ["Every day", "Weekdays", "Weekends"], 0);
      const hours = Array.from({ length: 49 }, (_, i) => clockOf2(i));
      const start = select(top, "From", hours.slice(0, -1), 18);
      add(top, "span", "to");
      const end = select(top, "To", hours.slice(1), 33);
      button(top, "Add schedule", () => plan({ is: "put", isNow: true, entry: { id: crypto.randomUUID(), from: start.selectedIndex, to: end.selectedIndex + 1, days: Object.values(DAYS2)[days.selectedIndex], everyone: all2, isOn: true } })).disabled = prefs.table.entries.length >= MOST_ENTRIES;
      for (const entry of prefs.table.entries) {
        const line = row();
        const c = add(line, "canvas");
        draw(c, frame("idle", 0, 0, void 0, void 0, 0, void 0, false, { outfit: entry.everyone.him }), 54, 36, -9, -12);
        c.className = "thumb";
        add(line, "span", whenText(entry));
        button(line, entry.isOn ? "On" : "Off", () => plan({ is: "switched", id: entry.id, isOn: !entry.isOn }), entry.isOn);
        button(line, "\u2191", () => plan({ is: "first", id: entry.id })).title = localise("Move to top");
        button(line, "Remove", () => plan({ is: "gone", id: entry.id }));
      }
    } else {
      const top = row();
      const modes = ["system", "always", "still"];
      select(top, "Animation", ["System motion", "Always animate", "Hold still"], modes.indexOf(prefs.motion), (i) => {
        prefs.motion = modes[i];
        save();
      });
      select(top, "Agent limit", ["Hide agents", "1 agent", "2 agents", "3 agents", "4 agents", "5 agents"], prefs.limit, (i) => {
        prefs.limit = i;
        save();
      });
      button(top, "Reset motion", () => {
        prefs.choices = {};
        prefs.limit = 5;
        prefs.motion = "system";
        save();
        panel();
      });
      for (const kind of [ARRIVE, COMPUTER, CHEER, SILLY, IDLE, MESSAGE, LETTER, SPENT]) {
        const fold = add(parent, "details");
        add(fold, "summary", kind.title);
        const list = add(fold, "div", "", "choices");
        for (const turn of kind.turns) {
          const label = add(list, "label"), check = add(label, "input");
          check.type = "checkbox";
          check.checked = isTicked(kind, turn, prefs.choices);
          add(label, "span", turn.name);
          check.onchange = () => {
            prefs.choices = tick(kind, turn, prefs.choices);
            check.checked = isTicked(kind, turn, prefs.choices);
            save();
          };
        }
      }
    }
    parent.scrollTop = keep ? scroll : 0;
  }
  if (!native) panel();
})();

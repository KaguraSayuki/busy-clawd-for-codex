/** One flat rectangle: x, y, width, height, color, in his own small pixels. */
export type Part = readonly [number, number, number, number, string]

/**
 * How many of those pixels make a column and a row, which sets how big everyone is drawn. These two come out square,
 * and at 150% scaling exactly two screen pixels each, so every edge is sharp.
 */
export const PER_COLUMN = 16 / 3
export const PER_ROW = 12
/** Codex's own space, and what each helper beside him adds. */
export const WIDTH = 96
export const HELPER_WIDTH = 38
/** Where a helper's own art begins in that, with room to its left for wings or a wide brim. */
export const INSET = 2
/** The most who stand beside him. Every agent still has its bar on his screen. */
export const MOST_HELPERS = 5
export const HEIGHT = 48

export const CLAY = '#819fff'
/** Two text cells reserved for a legible prompt on the back of the laptop. */
export const TERMINAL_BADGE = '#4155ff'
export const HAND = '#4964f5'
export const INK = '#081a43'
export const PAPER = '#f6faff'
export const LINE = '#95abc9'
export const GREEN = '#169f91'
export const MINT = '#5de3c2'
export const GOLD = '#ffc453'
export const RED = '#ed5369'
export const BLUE = '#69ceff'
export const PALE = '#d2e4fa'
export const GRAY = '#6883aa'

/** Room to the left of the art, for the sparks when he hops. */
export const LEFT = 12

/** All that shows of what is being drawn, for a page under the edges of its screen. */
type Window = { left: number; top: number; right: number; bottom: number }
/**
 * The drawing under way. `origin` is where the art's own left edge is: Codex's, or a helper's. `drop` is how far down
 * it has slipped behind the message box, which hides what is below its edge. `isBlinking` shuts eyes that are open.
 * `window` is all that shows of it for now, if not everything. `into` is how much he is still in the middle of
 * passing the time: 1 while he is, falling to 0 as he puts it away. `lean` is how far he leans toward his screen, off his
 * feet, `shrug` how far his arms are up, `raised` how much further each of them is, `dip` how far his head has gone down, and
 * `turned` how far his front has gone round to one side. `head` is where the top
 * left of him was last drawn, and `lid` the top of a laptop he sits behind. `fit` is there while something of his is drawn
 * on a mini, half as big: where on it his own left side and the top of his head come. `isCoarse` is for a drawing
 * with no room for anything finer than two of his pixels, and `isCoarsest` for one with no room for anything lower than four.
 * `wider` is how much wider he is than he stands, as he lies there: his clothes are cut for 24 pixels, and go along.
 */
export const paint: { parts: Part[]; origin: number; drop: number; isBlinking: boolean; window?: Window | undefined; into: number; lean: number; shrug: number; raised: readonly [left: number, right: number]; dip: number; turned: number; head: readonly [number, number]; lid?: number | undefined; fit?: readonly [number, number] | undefined; isCoarse: boolean; isCoarsest: boolean; wider: number } = {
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
  wider: 0,
}
/** Whether he has his back to us, and nothing on his front shows. */
export const isBack = (): boolean => Math.abs(paint.turned) > 12
/**
 * Set by `clicks.ts` before a frame in which someone answers a click: each draws a face its own way, his or a helper's, and
 * answers whether it did. `arm` has the pieces of the arm a helper would wave with, `sew` draws the rest of its sleeve once
 * that is so much higher, and `face` what is on its face, by its left eye.
 */
export const clicked: { him?: (left: number, y: number, gap: number) => boolean; mini?: (id: number) => boolean; arm?: readonly number[]; sew?: ((by: number) => void) | undefined; face?: ((eye: number, y: number) => void) | undefined } = {}
/** On the move, art may stop halfway between two of his pixels: still a whole one on a sharp screen. */
export const half = (n: number): number => Math.round(n * 2) / 2

/** Draws a rectangle where the art now is, leaving off whatever the message box hides. */
const lay = (x: number, y: number, width: number, h: number, color: string): void => {
  const left = x + half(paint.origin)
  const from = y + half(paint.drop)
  const top = Math.max(0, from)
  const height = Math.min(HEIGHT, from + h) - top

  if (width > 0 && height > 0) paint.parts.push([left, top, width, height, color])
}
/** The left, top, right and bottom of something. On a mini they are half as far apart, and on halves of a pixel, or it blurs. */
const fitted = (left: number, top: number, right: number, bottom: number): Window => {
  const { fit } = paint
  if (fit === undefined) return { left, top, right, bottom }
  const [x, y] = fit

  return { left: x + half(left / 2), top: y + half(top / 2), right: x + half(right / 2), bottom: y + half(bottom / 2) }
}
export const put = (x: number, y: number, w: number, h: number, color: string): void => {
  const { window, fit } = paint
  if (window === undefined && fit === undefined) return lay(x, y, w, h, color)
  const { left, top, right, bottom } = fitted(x, y, x + w, y + h)
  if (window === undefined) return lay(left, top, right - left, bottom - top, color)
  const from = Math.max(left, window.left)
  const high = Math.max(top, window.top)
  lay(from, high, Math.min(right, window.right) - from, Math.min(bottom, window.bottom) - high, color)
}
/** Draws only what falls inside a window, such as a page scrolling under the edges of its screen. */
export const within = (x: number, y: number, x2: number, y2: number, draw: () => void): void => {
  const { window: outer } = paint
  const { left, top, right, bottom } = fitted(x, y, x2, y2)
  paint.window =
    outer === undefined
      ? { left, top, right, bottom }
      : { left: Math.max(left, outer.left), top: Math.max(top, outer.top), right: Math.min(right, outer.right), bottom: Math.min(bottom, outer.bottom) }
  if (paint.window.left < paint.window.right && paint.window.top < paint.window.bottom) draw()
  paint.window = outer
}
export const r = (x: number, y: number, w: number, h: number, color: string): void =>
  put(Math.round(x), Math.round(y), Math.round(w), Math.round(h), color)
/** The most there may be to a drawing: the app takes up to 100,000 characters, which is a little more than these, and has him go if there are more. */
export const MOST_PARTS = 750
/**
 * What is drawn of a picture there is too much of, such as five minis in the finest of clothes with a letter coming in. First
 * all that is hidden behind the rest goes, which nobody can tell, and then the smallest pieces, if there still are too many.
 */
export const fitting = (parts: readonly Part[]): readonly Part[] => {
  if (parts.length <= MOST_PARTS) return parts
  const across = Math.ceil(Math.max(...parts.map(([x, , w]) => x + w)) * 2)
  const taken = new Uint8Array(across * HEIGHT * 2)
  // From the front to the back, by halves of his pixels. One that is only partly covered still lets something through.
  const seen = [...parts].reverse().filter(([x, y, w, h]) => {
    let shows = false
    for (let row = Math.floor(y * 2); row < (y + h) * 2; row++) {
      for (let at = Math.floor(x * 2); at < (x + w) * 2; at++) shows ||= taken[row * across + at] === 0
      if (row >= y * 2 && row + 1 <= (y + h) * 2) taken.fill(1, row * across + Math.ceil(x * 2), row * across + Math.max(Math.ceil(x * 2), Math.floor((x + w) * 2)))
    }
    return shows
  })
  const kept = new Set([...seen].sort((one, other) => other[2] * other[3] - one[2] * one[3]).slice(0, MOST_PARTS))

  return seen.reverse().filter(part => kept.has(part))
}
/** What something draws, on its own and where it stands before it is moved. */
export const drawnBy = (draw: () => void): Part[] => {
  const { parts, origin, drop, window, fit } = paint
  Object.assign(paint, { parts: [], origin: 0, drop: 0, window: undefined, fit: undefined })
  draw()
  const drawn = paint.parts
  Object.assign(paint, { parts, origin, drop, window, fit })

  return drawn
}
/** Where something that far from his left side is once he is wider: his two sides stay as they are, and his middle gives. */
export const widened = (q: number): number => (q < 8 ? q : q > 16 ? q + paint.wider : q + Math.round(paint.wider / 2))
/** Draws something of his that is cut for how he stands, by his left side at `x`, as wide as he is now. */
export const cutFor = (x: number, draw: () => void): void => {
  if (paint.wider === 0) return draw()
  drawnBy(draw).forEach(([left, y, w, h, color]) => put(x + widened(left - x), y, widened(left + w - x) - widened(left - x), h, color))
}
/** The thinnest line there is: half a pixel, on a mini as well, where that is a whole one of his. */
export const thin = (): number => (paint.fit === undefined ? 0.5 : 1)
/** A thin edge around something white, or it is lost on a white background. There is none before the thing itself comes up. */
export const edge = (x: number, y: number, w: number, h: number): void => {
  if (paint.isCoarse) return
  const by = thin()
  if (fitted(x, y, x, y).top + half(paint.drop) < HEIGHT) put(x - by, y - by, w + by * 2, h + by * 2, LINE)
}
/** Draws something of his half as big, with his own left side at `x` and the top of his head at `y`. */
export const onMini = (x: number, y: number, draw: () => void): void => {
  const { fit, turned } = paint
  Object.assign(paint, { fit: [x, y], turned: 0 })
  draw()
  Object.assign(paint, { fit, turned })
}
export const times = (n: number, fn: (i: number) => void): void => {
  for (let i = 0; i < n; i++) fn(i)
}
/** How far `t` has got from one moment to the next, eased, from 0 to 1. */
export const ease = (t: number, from: number, to: number): number => {
  const p = Math.max(0, Math.min(1, (t - from) / (to - from)))

  return (1 - Math.cos(p * Math.PI)) / 2
}
export const pick = <T,>(list: readonly [T, ...T[]], i: number): T => list[i % list.length] ?? list[0]

/**
 * A tiny picture spelled out in rows, a letter for each dot's color and `.` for none, drawn a run at a time. Its dots
 * are half the size of his pixels, which is still a whole one on a sharp screen.
 */
export const stamp = (x: number, y: number, rows: readonly string[], inks: Readonly<Record<string, string>>): void =>
  rows.forEach((row, j) => {
    for (const run of row.matchAll(/([^.])\1*/g)) put(x + run.index / 2, y + j / 2, run[0].length / 2, 0.5, inks[run[1] ?? ''] ?? INK)
  })

/** Where a helper's eyes are, from its own left edge. Drawn coarsely they are a little nearer to each other, or one would be on the very edge of its face. */
export const miniEyes = (): readonly [number, number] => (paint.isCoarse ? [3, 9] : [4, 11])

// ---- Codex's own pieces ----

/** With `peek` only his right eye is open, and with `stir` it is on its way there. */
export type Look = 'open' | 'shut' | 'happy' | 'peek' | 'stir'
/**
 * Set by `wardrobe.ts` before a frame in which he has something on. `body` and `arm` go over that part of him as soon as it
 * is drawn, and `face` comes just before his eyes, with where they really are, so that they are always in front of it.
 * `over` is what goes in front of everything on his head as well. `view` is where his eyes stay: how far from his left side
 * to either side, and how far under the top of his head at the lowest and the highest. The rest is a hood, a collar or a
 * brim. `mouth` is how far down there his mouth reaches, if not as far as it does with nothing on. It is `isCovered` if it
 * doesn't show even when it is open, and `isSealed` if nothing gets out of it. `sleeve` is how many pieces the arm drawn
 * last has on, and `isTied` is for his clothes: there is something around his neck, so they leave out a tie of their own.
 * With `hasNightcap` the hat he picked is his nightcap already. `hang` draws the sleeve on an arm that hangs straight down
 * from there, and `beard` is how far what is on his face reaches down from the top of his eyes.
 */
export const dressed: {
  body?: (x: number, y: number, h: number) => void
  arm?: (x: number, y: number, isRight: boolean) => void
  hang?: (x: number, y: number, isRight: boolean) => void
  face?: (left: number, y: number, gap: number) => void
  over?: () => void
  view?: View
  mouth?: number
  isCovered?: boolean
  isSealed?: boolean
  sleeve?: number
  beard?: number
  isTied?: boolean
  hasNightcap?: boolean
  hat?: Worn
} = {}
export type View = readonly [left: number, right: number, low: number, high?: number]
/**
 * What he has on his head, for whatever comes near it. It reaches `tall` above it, or `over` some of it as far as it does
 * there, counted from the left of his head. `x` and `y` are where his head was last drawn, and `draw` is his hat alone.
 * `isOnEars` is one that is where his headphones would go.
 */
export type Worn = { x: number; y: number; draw: (x: number, y: number) => void; tall: number; over: (from: number, to: number) => number; isOnEars: boolean }
// The cloud's silhouette has a high dome, two side lobes and a cobalt base.
// The simplified terminal palette keeps a whole eye in a single text cell.
const SKY = '#acaeff'
const GLEAM = '#d4d8ff'
const BASE = '#343fca'
const WHITE = '#ffffff'

/** White prompt on the shell and the lid, in a 9 by 5 grid. */
export const promptMark = (x: number, y: number, scale = 1): void => {
  for (const [dx, dy] of [[0, 0], [1, 1], [2, 2], [1, 3], [0, 4]] as const) {
    put(x + dx * scale, y + dy * scale, 2 * scale, scale, WHITE)
  }
  put(x + 5 * scale, y + 4 * scale, 4 * scale, scale, WHITE)
}

/** The same shell stretches as the bot settles down for a nap. */
export const cloud = (x: number, y: number, w: number, h: number, lean = 0, badge = true): void => {
  const bottom = y + h
  const flat = paint.isCoarse
  const side = Math.round(lean / 2)
  const wide = w - 24
  const frost = flat ? CLAY : GLEAM
  const lilac = flat ? CLAY : SKY
  const edge = flat ? CLAY : '#607ff9'

  // Staggered lobes at the crown. Keep the forehead straight under a hat.
  if (!flat && !dressed.hat && h >= 14) {
    r(x + 6 + lean, y - 2, 6 + wide, 1, frost)
    r(x + 4 + lean, y - 1, 10 + wide, 2, lilac)
    r(x + 5 + lean, y - 1, 3, 1, frost)
    r(x + 15 + wide, y - 1, 4, 1, frost)
    r(x + 14 + wide, y, 7, 2, lilac)
  } else r(x + 4 + side, y, w - 8 - side, 1, frost)
  r(x + 3 + side, y + 1, w - 6 - side, 3, lilac)
  r(x + 2, y + 3, w - 4, 1, lilac)
  r(x + 4 + side, y + 3, w - 8 - side, 1, CLAY)
  r(x + 1, y + 4, w - 2, h - 6, CLAY)
  r(x, y + 6, w, h - 10, CLAY)
  r(x + 1, bottom - 4, w - 2, 2, edge)
  r(x + 3, bottom - 3, w - 6, 2, edge)
  r(x + 3, bottom - 2, w - 6, 2, flat ? CLAY : HAND)
  if (flat) return

  // A single rim of light and a deeper blue ledge keep the face quiet at 1×.
  r(x + 2, y + 3, 2, 1, frost)
  r(x + 1, y + 4, 2, 1, lilac)
  r(x, y + 6, 1, Math.min(3, h - 8), lilac)
  r(x + w - 1, y + 6, 1, h - 10, edge)
  r(x + w - 2, bottom - 6, 1, 3, edge)
  r(x + 2, bottom - 3, 3, 1, HAND)
  r(x + w - 5, bottom - 3, 3, 1, HAND)
  if (badge && h >= 13 && !isBack() && paint.lid === undefined && !dressed.isCovered) {
    const at = x + 12 + paint.turned
    const pin = h >= 20 ? bottom - 2 : bottom
    within(x + 2, y, x + w - 2, bottom, () => {
      r(at - 5, pin - 6, 10, 6, '#3d52df')
      r(at - 6, pin - 5, 12, 4, '#3d52df')
      // The white command prompt is a pin on the front of the cloud.
      for (const [dx, dy] of [[0,0],[1,1],[2,2],[1,3],[0,4]]) {
        put(at - 4 + dx, pin - 5.5 + dy, 1.5, 1, WHITE)
      }
      put(at + 0.5, pin - 2, 3.5, 1.5, WHITE)
    })
  }
}

export const body = (x: number, y: number, h = 16, badge = true): void => {
  const dip = Math.round(paint.dip)
  paint.head = [Math.round(x + paint.lean), Math.round(y + dip)]
  const high = Math.round(h - dip)
  cloud(...paint.head, 24, high, 0, badge)
  dressed.body?.(...paint.head, high)
}
export const stub = (x: number, y: number, isRight = false): void => {
  const up = paint.shrug + paint.raised[isRight ? 1 : 0]
  const left = Math.round(x + paint.lean)
  const top = Math.round(y - up)
  r(left, top, 5, 4, CLAY)
  const { length } = paint.parts
  if (!paint.isCoarse) {
    r(left, top + 3, 5, 1, HAND)
    r(left + (isRight ? 1 : 0), top, 4, 1, SKY)
    r(left + (isRight ? 5 : -1), top + 1, 1, 2, CLAY)
  }
  dressed.arm?.(left, top, isRight)
  // The pointer handler raises every piece of an arm together.
  dressed.sleeve = paint.parts.length - length
}

export const foot = (x: number, y: number, high: number): void => {
  r(x, y, 4, high, HAND)
  if (high < 2 || paint.isCoarse) return
  r(x - 1, y + high - 2, 6, 2, BASE)
  r(x - 1, y + high - 2, 6, 1, HAND)
}
export const legs = (x: number, y: number): void => [4, 16].forEach(q => foot(x + q, y - 1, 5))
/** A helper's 12-pixel shell. Its full-width middle starts two pixels below its crown. */
export const miniCloud = (x: number, y: number, h: number): void => {
  r(x + 3, y, 6, 1, paint.isCoarse ? CLAY : SKY)
  r(x + 1, y + 1, 10, 1, CLAY)
  r(x, y + 2, 12, h - 3, CLAY)
  r(x + 1, y + h - 1, 10, 1, HAND)
  if (!paint.isCoarse && h >= 8) {
    r(x + 2, y + h - 2, 8, 1, HAND)
    promptMark(x + 4, y + h - 3.5, 0.5)
  }
}
export const hand = (x: number, y: number): void => r(x, y - paint.shrug, 4, 4, HAND)
export const keys = (x: number, y: number, n: number, gap: number): void => times(n, i => r(x + i * gap, y, gap > 3 ? 2 : 1, 1, GRAY))
/** How far each eye reaches from where it is counted from, to its left and its right. */
const REACH = { open: [0, 2], shut: [1, 3], happy: [2, 4], peek: [1, 3], stir: [1, 3] } as const
/** Where his eyes are, in as much of a view as he has. */
const inView = (left: number, y: number, look: Look, gap: number): readonly [number, number, number] => {
  const { view } = dressed
  if (view === undefined) return [left, y, gap]
  const [x, top] = paint.head
  const [before, after] = REACH[look]
  const [from, to] = [x + widened(view[0]) + before, x + widened(view[1]) - after]
  const wide = Math.min(gap, to - from)

  return [Math.max(from, Math.min(to - wide, left)), Math.max(top + (view[3] ?? 0), Math.min(y, top + view[2] - 4)), wide]
}
export const eyes = (ahead: number, high: number, look: Look, apart = 12): void => {
  // Whoever smiles at a click comes back here with where his eyes are then, and has everything drawn there instead.
  if (clicked.him?.(ahead, high, apart) === true) return
  // What is on his face stays where it is as he smiles or blinks.
  dressed.face?.(...inView(ahead, high, 'open', apart))
  const [left, y, gap] = inView(ahead, high, look === 'open' && paint.isBlinking ? 'shut' : look, apart)
  ;[left, left + gap].forEach((x, i) => {
    if ((look === 'open' && !paint.isBlinking) || (look === 'peek' && i === 1)) {
      if (paint.isCoarse || dressed.face || paint.turned !== 0 || paint.wider !== 0) return r(x, y, 2, 4, INK)
      const eye = Math.min(paint.head[0] + 19, Math.max(paint.head[0] + 2,
        Math.round(x + (gap > 12 ? 1 - 2 * i : 0) - i)))
      const top = Math.max(paint.head[1] + 3, Math.round(y))
      r(eye, top + 1, 3, 3, INK)
      put(eye + 0.5, top, 2, 5, INK)
      put(eye + 0.5, top + 0.5, 1, 1, WHITE)
      if (!dressed.view && !dressed.face && top <= paint.head[1] + 5) {
        put(eye + (i ? 1.5 : -1.5), top + 5, 3, 1, '#ffc0d8')
      }
      return
    }
    if (look === 'stir' && i === 1) return r(x, y + 2, 2, 2, INK)
    if (look !== 'happy') return r(x - 1, y + 2, 4, 1, INK)
    const smile = dressed.face || paint.isCoarse ? x : Math.max(paint.head[0]+4, Math.min(paint.head[0]+18, x))
    r(smile - 2, y + 2, 2, 2, INK)
    r(smile - 1, y + 1, 4, 2, INK)
    r(smile + 2, y + 2, 2, 2, INK)
  })
}

import { paint, r, half, ease, within, CLAY, HAND, INK } from '../vendor/busy-clawd/hooks/pixels'
import { him } from './gesture-art/props'

import type {Encounter, Provider} from './types'

// Peek and nuzzle adapted from M1yahanya-Yu's busy-clawd-for-antigravity #3.
// Original MIT terms in plugins/busy-clawd-for-codex/ANTIGRAVITY-LICENSE.txt.
export const accents:Record<Provider,string>={
  agy:'#8edab6',claude:'#ffac75',codex:'#87e5cb',dsh:'#659fff',opencode:'#e1d8ca',
  grok:'#bdc5d2',gemini:'#cda3ff',copilot:'#f1a5ce',cursor:'#f2cf76',agent:'#9fcad9'
}

const PI = Math.PI
const q = half
const mix = (a: number, b: number, p: number) => a + (b - a) * p
const bump = (t: number, a: number, b: number) => (t <= a || t >= b ? 0 : Math.sin(PI * (t - a) / (b - a)))
const win = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) * (1 - ease(t, c, d))

const slate='#435361',darkSlate='#26313b',lightSlate='#7c909e',screenBg='#11161d'
const mint='#60db9d', sun='#ffc75d', glow='#ffedaa', coral='#e67356', sky='#72cfee'

function box(x: number, y: number, w: number, h: number, color: string) {
  let a = q(x), b = q(y), z = q(x + w), last = Math.min(48, q(y + h))
  if (paint.window) {
    a = Math.max(a, paint.window.left)
    b = Math.max(b, paint.window.top)
    z = Math.min(z, paint.window.right)
    last = Math.min(last, paint.window.bottom)
  }
  if (z > a && last > b) paint.parts.push([a, b, z - a, last - b, color])
}

function sparkle(x: number, y: number, v: number, color: string) {
  if (v < 0.16) return
  const n = q(3 * v)
  box(x - n, y - 0.5, n * 2, 1, color)
  box(x - 0.5, y - n, 1, n * 2, color)
  if (v > 0.65) box(x - 1, y - 1, 2, 2, glow)
}

const HEART_SM = ['.#.#.', '#####', '#####', '.###.', '..#..'] as const
const HEART_LG = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'] as const

function pixelHeart(cx: number, cy: number, big: boolean, color: string, shine: string) {
  const rows = big ? HEART_LG : HEART_SM
  const x0 = q(cx - rows[0].length / 2)
  const y0 = q(cy - rows.length / 2)
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j]
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '#') box(x0 + i, y0 + j, 1, 1, color)
    }
  }
  box(x0 + 1, y0 + 1, 1, 1, shine)
}

function miniAllyClawd(x: number, y: number, lean: number, happy: boolean, blush: boolean, armLift: number) {
  const bx = q(x + lean)
  const by = q(y)
  // 4 mini feet grounded at y + 13
  box(bx + 1.5, by + 10, 1.5, 3, CLAY)
  box(bx + 4, by + 10, 1.5, 3, CLAY)
  box(bx + 9.5, by + 10, 1.5, 3, CLAY)
  box(bx + 12, by + 10, 1.5, 3, CLAY)
  // Stub arms
  box(bx - 2, by + 4.5 - armLift, 2.5, 2, HAND)
  box(bx + 14.5, by + 4.5 - armLift, 2.5, 2, HAND)
  // Body (15x10, 5/8 scale of main 24x16)
  box(bx, by, 15, 10, CLAY)
  // Eyes facing left toward main Clawd
  if (happy) {
    // Happy ^ ^ arcs
    box(bx + 2.5, by + 3.5, 1, 1, INK); box(bx + 3.5, by + 2.5, 1.5, 1, INK); box(bx + 5, by + 3.5, 1, 1, INK)
    box(bx + 8.5, by + 3.5, 1, 1, INK); box(bx + 9.5, by + 2.5, 1.5, 1, INK); box(bx + 11, by + 3.5, 1, 1, INK)
  } else {
    box(bx + 3, by + 3, 2, 2.5, INK)
    box(bx + 9, by + 3, 2, 2.5, INK)
  }
  if (blush) {
    box(bx + 1, by + 5.5, 2, 1.5, '#ff8fab')
    box(bx + 11.5, by + 5.5, 2, 1.5, '#ff8fab')
  }
}

function drawNuzzle(t:number, ink:string) {
  // 0.0..0.85: mini ally hops in from right; 0.85..2.65: cheek-to-cheek nuzzle with floating hearts;
  // 2.65..3.65: happy bounce and mini ally hops away; 3.65..4.0: main Clawd settles.
  const arrive = ease(t, 0.06, 0.82)
  const depart = ease(t, 2.82, 3.68)
  const cuddled = win(t, 0.78, 1.0, 2.55, 2.82)
  const sway = cuddled * Math.sin((t - 0.85) * 9)
  const hopIn = t < 0.85 ? Math.max(0, Math.sin(arrive * Math.PI * 2)) * 5 : 0
  const hopTogether = bump(t, 2.55, 2.9) * 3.5
  const hopOut = t > 2.82 && t < 3.7 ? Math.max(0, Math.sin(depart * Math.PI * 2)) * 5.5 : 0

  const mainLean = Math.round(cuddled * (2 + 0.6 * sway))
  const happy = t >= 0.75 && t <= 3.55
  const mainHop = Math.round(hopTogether)

  paint.drop = -mainHop
  paint.isBlinking = t > 3.65 && t < 3.8
  him({
    look: happy ? 'happy' : 'open',
    ex: 2,
    ey: cuddled > 0.2 ? 0 : -1,
    lean: mainLean,
    squash: Math.round(1.5 * bump(t, 0.78, 1.05)),
    left: hopTogether > 0.4 ? 4 : cuddled > 0.4 ? 1 : 0,
    right: hopTogether > 0.4 ? 5 : cuddled > 0.4 ? 2 : 0,
  })
  // Rosy cheek blush on main Clawd during nuzzle
  if (cuddled > 0.35) {
    box(15 + mainLean, 36.5 - mainHop, 2.5, 1.5, '#ff8fab')
    box(31 + mainLean, 36.5 - mainHop, 2.5, 1.5, '#ff8fab')
  }
  paint.drop = 0

  // Mini ally Clawd (clips cleanly inside [0, 82] so it never overflows desk width)
  if (t < 3.72) {
    const miniX = t < 2.82 ? mix(84, 39.5, arrive) : mix(39.5, 84, depart)
    const miniY = 35 - hopIn - hopTogether - hopOut
    const miniLean = -cuddled * (2.2 - 0.6 * sway)
    const armLift = hopTogether > 0.4 ? 2.5 : cuddled > 0.4 ? 1 : 0
    within(0, 0, 82, 48, () => {
      miniAllyClawd(miniX, miniY, miniLean, happy, cuddled > 0.35, armLift)
      badge(miniX+miniLean,miniY,ink)
    })
  }

  // Rising pixel hearts & warm sparkles above the nuzzle point
  const hearts: readonly [start: number, span: number, cx: number, big: boolean, col: string][] = [
    [0.95, 1.35, 39, false, '#ff5c8a'],
    [1.35, 1.45, 33, true, '#ff4d7d'],
    [1.78, 1.35, 45, false, '#ff8fab'],
    [2.45, 1.15, 38, true, '#ff5c8a'],
  ]
  for (const [start, span, hx, big, col] of hearts) {
    const p = (t - start) / span
    if (p <= 0 || p >= 1) continue
    const y = mix(24, 6, ease(p, 0, 1))
    const drift = Math.sin(p * Math.PI * 2) * 2
    within(6, 2, 80, 46, () => {
      pixelHeart(hx + 7 + drift, y, big, col, '#fff0f5')
    })
  }

  if (t > 1.0 && t < 3.3) {
    sparkle(27, 15, bump(t, 1.05, 1.85), sun)
    sparkle(51, 13, bump(t, 1.5, 2.3), glow)
    sparkle(42, 9, bump(t, 2.35, 3.15), sun)
  }
}

function drawPeek(t:number, ink:string, ally:boolean) {
  // 0.0..0.75: main Clawd sneaks/leans forward toward mini ally's glowing screen;
  // 0.75..2.55: peers curiously over the ally's shoulder; at 1.95 ally glances back with `!`;
  // 2.55..3.6: main Clawd hops back upright, looks away whistling innocently with a note; 3.6..4.0: settle.
  const leanIn = win(t, 0.08, 0.72, 2.5, 2.88)
  const noticed = win(t, 1.92, 2.08, 2.55, 2.82)
  const caughtHop = bump(t, 2.45, 2.78) * 3.5
  const innocent = win(t, 2.75, 2.95, 3.55, 3.85)
  const scan = leanIn > 0.5 ? Math.sin((t - 0.7) * 6) : 0

  // Compact glowing mini workstation on the right (x = 59..80, floor = 48)
  r(66, 40, 6, 4, slate)
  r(63, 44, 12, 4, darkSlate)
  r(59, 23, 21, 17, darkSlate)
  r(60, 24, 19, 15, screenBg)
  const scroll = Math.floor(t * 4) % 4
  within(61, 25, 78, 38, () => {
    box(62, 26 + scroll * 0.5, 9, 1.5, mint)
    box(62, 29.5 - scroll * 0.5, 13, 1.5, sky)
    box(62, 33 + (scroll % 2) * 0.5, 10, 1.5, lightSlate)
    if (Math.floor(t * 6) % 2 === 0) box(73, 33, 2, 2, sun)
  })

  // Mini ally Clawd busy at its mini screen (x = 44..59, floor = 48), briefly glancing left when noticing
  const typingBob = noticed > 0.3 ? 0 : (Math.floor(t * 10) % 2)
  const allyX = 44
  const allyY = 35
  const allyLean = noticed > 0.3 ? -1 : 1
  if(ally)within(0, 0, 82, 48, () => {
    const bx = q(allyX + allyLean)
    const by = q(allyY)
    box(bx + 1.5, by + 10, 1.5, 3, CLAY)
    box(bx + 4, by + 10, 1.5, 3, CLAY)
    box(bx + 9.5, by + 10, 1.5, 3, CLAY)
    box(bx + 12, by + 10, 1.5, 3, CLAY)
    box(bx - 2, by + 4.5, 2.5, 2, HAND)
    box(bx + 14.5, by + 4.5 - typingBob, 2.5, 2, HAND)
    box(bx, by, 15, 10, CLAY)
    badge(bx,by,ink)
    // Eyes: look right at monitor normally, dart left toward main Clawd when noticing
    const eyeShift = noticed > 0.3 ? -1 : 1.5
    box(bx + 3 + eyeShift, by + 3, 2, 2.5, INK)
    box(bx + 9 + eyeShift, by + 3, 2, 2.5, INK)
  })

  // Curiosity `?` while peeking cleanly, then `!` alert above mini ally when caught
  if (leanIn > 0.55 && noticed < 0.25) {
    const qy = 14 + Math.round(Math.sin(t * 6))
    within(6, 4, 80, 44, () => {
      box(40, qy, 4, 1.5, sun)
      box(43, qy + 1.5, 1.5, 2, sun)
      box(41.5, qy + 3.5, 2, 1.5, sun)
      box(41.5, qy + 6, 1.5, 1.5, glow)
    })
  }
  if (noticed > 0.25) {
    const ey = 21 - Math.round(noticed * 2)
    within(6, 4, 80, 44, () => {
      box(51, ey, 2, 5, coral)
      box(51, ey + 6.5, 2, 2, sun)
    })
  }

  // Innocent floating musical note while pretending nothing happened
  if (innocent > 0.2) {
    const ny = mix(22, 12, ease(t, 2.75, 3.6))
    within(0, 4, 80, 44, () => {
      box(3, ny + 4, 3, 2, sky)
      box(5, ny, 1.5, 5, sky)
      box(6.5, ny, 3, 1.5, glow)
    })
  }

  const mainLean = Math.round(leanIn * 4)
  paint.drop = -Math.round(caughtHop)
  paint.isBlinking = t > 3.68 && t < 3.82
  him({
    look: innocent > 0.3 ? 'happy' : 'open',
    ex: innocent > 0.2 ? -2 : 2,
    ey: leanIn > 0.4 ? Math.round(scan * 0.8) : 0,
    lean: mainLean,
    squash: Math.round(1.5 * bump(t, 2.38, 2.58)),
    left: caughtHop > 0.5 ? 3 : 0,
    right: caughtHop > 0.5 ? 4 : leanIn > 0.4 ? 2 : 0,
  })
  paint.drop = 0
}


// A small pin stays the same colour on the visitor, its desk and its ticket.
function badge(x:number,y:number,color:string){
  box(x+10,y-1,4,2,color)
  box(x+11,y-2,2,1,color)
}

function dispatch(t:number,ink:string){
  const send=ease(t,.22,1.25), lift=bump(t,.08,.63)
  const catchIt=bump(t,1.13,1.48)
  him({ex:2,ey:send<.7?-1:0,lean:q(2*lift),right:q(5*lift),squash:q(2*catchIt)})
  // The folded brief arcs from the short hand to the guest's inbox.
  const x=37+send*28, y=34-16*Math.sin(send*PI)+send*3
  box(59,42,17,5,slate)
  box(59,40,17,2,ink)
  within(33,4,81,42,()=>{
    const top=y+ease(t,1.29,1.62)*11
    box(x,top,10,8,'#ffefd0')
    box(x,top,10,2,ink)
    box(x+2,top+3,6,1,slate)
    box(x+2,top+5,4,1,slate)
    if(send>.05 && send<.92)box(x-5,top+4,3,1,ink)
  })
  sparkle(68,34,catchIt,sun)
}

function leave(t:number,ink:string){
  const wave=Math.max(0,Math.sin(t*PI*4))*win(t,0,.18,1.21,1.44)
  const go=ease(t,1.04,2.06), hop=Math.abs(Math.sin(go*2*PI))
  him({look:'open',ex:2,right:q(4*wave),lean:q(1.5*wave)})
  within(36,4,82,48,()=>{
    const x=48+36*go, y=35-hop*4
    miniAllyClawd(x,y,0,false,false,wave*2.4)
    badge(x,y,ink)
    if(go>.05 && go<.93){
      box(x-6,44,2,1,slate)
      box(x-10,46,3,1,lightSlate)
    }
  })
}

// Bring a first aid kit to the smoking terminal. A failed command keeps
// its original impact first, with this short scene as the follow-through.
function rescue(t:number,ink:string){
  const arrive=ease(t,0,.66), pat=bump(t,.74,1.28)
  const x=80-22*arrive, y=35-3*Math.sin(arrive*PI)
  const douse=ease(t,.8,1.5)
  him({ex:2,ey:1,lean:1,right:q(2*pat),squash:q(1.5*pat)})
  box(40,36,14,11,darkSlate)
  box(41,37,12,8,screenBg)
  for(let i=0;i<3;i++){
    const u=(t*1.25+i/3)%1
    const w=q(3*(1-u)*(1-douse))
    box(45+Math.sin(u*7+i)*2,34-u*13,w,w,lightSlate)
  }
  within(39,6,82,48,()=>{
    miniAllyClawd(x,y,-pat,false,false,pat*2)
    badge(x-pat,y,ink)
    const px=x-8-4*pat, py=y+4-3*pat
    box(px+2,py-1,5,2,slate)
    box(px,py,9,7,'#fff4dd')
    box(px+2,py+3,5,1,coral)
    box(px+4,py+1,1,5,coral)
    if(t>.94){box(44,40,6,1,ink);box(46.5,38,1,5,ink)}
  })
}

export function drawEncounter(kind:Encounter['kind'],t:number,provider?:Provider){
  const ink=provider?accents[provider]:sky
  switch(kind){
    case 'peek': return drawPeek(t,ink,!!provider)
    case 'nuzzle': return drawNuzzle(t,ink)
    case 'dispatch': return dispatch(t,ink)
    case 'depart': return leave(t,ink)
    case 'rescue': return rescue(t,ink)
  }
}

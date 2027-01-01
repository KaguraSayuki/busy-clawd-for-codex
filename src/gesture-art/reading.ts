import {box,panel,disc,line,glint,him,ease,hold,bump,arc,p,mix,PI,abs,round,sin,cos,sprite,screen,rows,
  ink,sky,blue,mint,teal,PALE,GRAY,PAPER,CLAY,INK,GOLD,cream,rust,red,pine,violet,lilac,plum} from './props'

export function book(t:number){
  const phase=(t*1.7)%1, lift=7*(1-hold(t,0,.32,2.24,2.6)), turn=ease(phase,.1,.82)
  const x=52,y=33+lift*.5
  him({ex:2,ey:round(phase*2)-1,lean:1,left:round(2*turn),right:5,look:phase>.93?'shut':'open'})
  box(x-19,y+3,38,13,plum)
  box(x-17,y+2,34,16,violet)
  for(const offset of [-17,1]){
    box(x+offset,y,16,16,PALE)
    box(x+offset,y,16,14,PAPER)
    rows(x+offset+2,y+2,4,11,offset<0?teal:rust)
  }
  box(x-1,y+1,2,18,plum)
  const edge=16*cos(turn*PI)
  // A sheet bends at its fixed spine while its outer edge turns over.
  for(let i=0;i<16;i++){
    const a=x+edge*i/16,b=x+edge*(i+1)/16
    const top=y-10*sin(PI*turn)*sin(i*PI/30)
    box(Math.min(a,b),top,abs(a-b)+.5,14,i===15?PALE:cream)
    if(i>1&&i<13)for(let j=0;j<3;j++)box(Math.min(a,b),top+3+3*j,abs(a-b)+.5,1.5,j===0?teal:GRAY)
  }
  box(x+9,y+12,3,6,rust)
}
export function lens(t:number){
  const inspect=hold(t,.74,1.36,1.91,2.58)
  // A fixed-radius pivot at the tip of the original stub. Rotate the handle
  // and glass together, including on the journey across the face.
  const scan=sin(6*t)
  // Lower the wrist as it crosses the brow. The glass stays clear of the halo.
  const up=round((5+2*scan)*(1-ease(inspect,0,.34))-4*sin(PI*inspect))
  const give=round(bump(t,1.19,1.62))
  const hx=39,hy=38-up+give
  const angle=mix(.64+.22*scan,2.68,inspect)
  const x=hx+13.5*cos(angle),y=hy-13.5*sin(angle)
  screen(42,9,35,30)
  rows(46,13,7,23,mint)
  box(47,24,20,3,teal)
  box(50,25,12,1,GOLD)
  him({ex:round(2-4*inspect),ey:-1,right:up,left:round(2*inspect),squash:give})
  line(hx,hy,x,y,pine,3)
  box(hx-1,hy-1,2,2,GOLD)
  disc(x,y,9,pine);disc(x,y,7,sky)
  if(inspect>.8){
    disc(x,y,6,CLAY)
    const blink=hold(t,1.56,1.62,1.69,1.76)
    box(x-2-blink,y-4+3*blink,4+2*blink,8-6*blink,INK)
  }else{
    disc(x,y,6,ink)
    box(x-4,y-3,8,2,mint)
    box(x-4,y+1,6,2,GOLD)
  }
  box(x-5,y-4,1.5,3,PAPER);box(x-4,y-5,3,1.5,PAPER)
  glint(x+6,y-6,bump(t,1.27,1.9),PAPER)
}
export function drawer(t:number){
  const slide=hold(t,0,.48,1.86,2.34)
  const x=48-10*slide
  panel(49,13,27,35,pine)
  box(50,13,24,33,GRAY)
  for(let j=0;j<3;j++){
    box(51,15+j*10,22,9,PALE)
    box(58,18+j*10,9,2,pine)
  }
  box(x+20,31,4+10*slide,12,pine)
  box(x+1,26,19+10*slide,15,ink)
  for(let j=2;j>=0;j--){
    const h=15*hold(t,.32+.1*j,.68+.1*j,1.51+.09*j,1.86+.09*j)+5*bump(t,.48+.1*j,.9+.1*j)
    const px=x+3*j+3*h*(j-1)/15, py=33-h-3*j
    const color=[GOLD,mint,lilac][j]
    box(px,py,17,39-py,color);box(px+1,py-2,7,3,color)
    box(px+2,py+2,12,3,PAPER)
  }
  box(x,34,22,12,GRAY);box(x,34,22,10,PALE);box(x+5,37,10,3,pine)
  him({ex:2,ey:round(2-4*slide),lean:round(2-3*slide),look:t>.6&&t<.71?'shut':'open',squash:round(2*bump(t,1.82,2.27))})
  box(x-1,36,6,4,pine)
}
const photoRows=[
  'wwwwwwwwwwwwwwwwwwww','wbbbbbbbbbbbbbbbbbbw','wbbbbbbbbbbbbyyybbbw',
  'wbbbbbbbbbbbbyyybbbw','wbbbbbwwbbbbbbybbbbw','wbbbbwwwwbbbbbbbbbbw',
  'wbbbaaaaaabbbbggbbbw','wbbaaaaaaaabbggggbbw','wbaaaaaaaaaaggggggbw',
  'waaaaaaaaggggggggggw','waaaaagggggggggggggw','wggggggggggggggggggw',
  'wggggggggggggggggggw','wwwwwwwwwwwwwwwwwwww','wwwwwwwwwwwwwwwwwwww',
  'wwwwwwwwwwwwwwwwwwww'
]
export function photo(t:number){
  const spin=p(t,1.22,1.92), settle=bump(t,1.92,2.16)
  const x=53+7*arc(spin)+7*(1-hold(t,0,.4,2.76,3.2)),y=27-11*arc(spin)+2*settle+9*(1-hold(t,0,.38,2.73,3.2))
  const angle=PI*(1-spin)+.09*sin(t*8)*(1-ease(t,.85,1.2))-.1*settle
  him({ex:2,ey:round(-2*arc(spin)),lean:round(2*bump(t,.25,1.1)),look:t>.74&&t<1.18?'peek':t>2.07?'happy':'open',
    right:round(4+3*arc(spin)),squash:round(2*settle)})
  sprite(x,y,photoRows,{w:PAPER,b:sky,g:teal,a:pine,y:GOLD},angle,1.42)
  glint(x+13,y-11,bump(t,2.01,2.64),cream)
}
export function globe(t:number) {
  const swat=bump(t,.21,.83),spin=p(t,.4,2.95),rotation=1.15+PI*2.2*(1-(1-spin)**2)
  const x=56,y=24
  box(x-2,y,4,26,GRAY);box(x-12,45,24,3,PALE)
  line(x-10,y+15,x+10,y-15,PALE,3)
  disc(x,y,15,pine);disc(x,y,13,blue)
  // Project tiny continents onto the visible hemisphere. Their horizontal
  // speed drops near each limb while the longitude keeps advancing.
  for(let i=-6;i<=6;i++){
    const latitude=i/6.5, r=Math.sqrt(1-latitude**2)
    for(let j=-6;j<=6;j++){
      if(abs(j/6.5)>=r)continue
      const lon=Math.asin(j/(6.5*r))+rotation
      const land=cos(lon*3+latitude*2)+.55*sin(lon*5-latitude*5)+.6*cos(latitude*8+lon)
      if(land>.48||abs(i)===6)box(x+2*j-1,y+2*i-1,2,2,abs(i)===6?PAPER:land>1?mint:teal)
    }
  }
  box(x-9,y-6,2,5,sky);box(x-7,y-8,4,2,sky)
  him({ex:2,ey:-2,lean:round(3*swat),squash:round(2*swat),right:round(10*swat),left:round(4*swat)})
  for(let i=0;i<3;i++)box(74,16+i*4,7*bump(t,.39+i*.07,2.4),1.5,sky)
}
const arrow=[
  'k.......','kk......','kwk.....','kwwk....','kwwwk...','kwwwwk..',
  'kwwwwwk.','kwwwkkkk','kwkwk...','kk.kwk..','k..kkk..'
]
const leftArrow=arrow.map(row=>[...row].reverse().join(''))
export function cursor(t:number){
  // Opposing cursors tug on a single rigid folder. The mouse and the body
  // share the same displacement. Nothing links the hand to the display.
  const heave=hold(t,.24,.56,.67,.94), slip=hold(t,.67,.94,1.02,1.32)
  const pull=hold(t,1.02,1.32,1.41,1.71),skid=hold(t,1.41,1.71,1.96,2.23)
  const win=ease(t,1.96,2.23), bounce=bump(t,2.23,2.49)
  const tug=-.61*heave+.6*slip-.52*pull+skid-win+.18*bounce
  const fly=p(t,2.04,2.79), relax=ease(t,2.74,3.34)
  const grip=hold(t,.05,.2,2.44,2.66)
  const shift=round(5*tug*(1-relax)),lean=round(2*tug*(1-relax))
  const press=round(grip+bounce)
  const x=60+shift,y=17-round(3*bounce)
  screen(41,4,39,34)
  box(44,7,33,3,pine)
  box(45,8,2,1,red);box(48,8,2,1,GOLD);box(51,8,2,1,mint)
  box(60,12,1,3,pine);box(60,29,1,4,pine)
  // Keep both grab points on the same gold folder until the last yank.
  box(x-6,y,5,3,GOLD);box(x-6,y+2,12,8,GOLD)
  box(x-5,y+3,10,3,PAPER)
  box(x-6,y+5,12,5,rust);box(x-6,y+4,12,5,GOLD)
  box(x-5,y+4,10,1,cream)
  sprite(x-8,y+8,leftArrow,{w:PAPER,k:INK},0)
  const r=mix(x+9,71,ease(fly,0,.76)*(1-relax))
  sprite(r,25-10*arc(fly)+3*fly*(1-relax),arrow,{w:blue,k:INK},PI*2*fly)
  if(skid>.8){
    for(let i=0;i<2;i++)box(51,18+4*i,5,1.5,sky)
  }
  glint(62,17,bump(t,2.07,2.58),PAPER)
  glint(66,23,bump(t,2.2,2.68),GOLD)
  // The button sinks with the short hand. Feet skid, then plant again.
  box(29,45,25,3,pine)
  const mouse=36+shift
  panel(mouse,39+press,11,6-press,PALE)
  box(mouse+1,39+press,8,2,PAPER)
  box(mouse+7,39+press,2,2,press?GOLD:GRAY)
  const step=round(2*sin(t*24)*skid)
  him({dx:shift-lean,lean,squash:press,ex:2,ey:-1,
    slid:[-step,step,-step,step],left:round(3*heave+4*pull+8*skid+5*bounce),
    look:t>1.85&&t<2.28?'shut':t>2.43&&t<3.17?'happy':'open'})
  if(skid>.2){
    box(9+shift,26+5*skid,2,3,sky)
    for(let i=0;i<2;i++)box(4+4*i,41+i*3,4*skid,1.5,PALE)
  }
}

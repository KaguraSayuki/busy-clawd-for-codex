// Small pixel lettering and a single panoramic scene. The pet itself is
// sampled from the installable spritesheet in pet.js.
(() => {
  const glyphs = {
    B: ['111110','110011','110011','111110','110011','110011','111110'],
    u: ['000000','000000','110011','110011','110011','110011','011111'],
    s: ['00000','00000','01111','11000','01110','00011','11110'],
    y: ['000000','000000','110011','110011','110011','110011','011111','000011','111110'],
    C: ['011110','110011','110000','110000','110000','110011','011110'],
    l: ['1110','0110','0110','0110','0110','0110','0011'],
    a: ['000000','000000','011110','000011','011111','110011','011111'],
    w: ['00000000','00000000','11000011','11011011','11011011','11011011','01111110'],
    f: ['00111','01100','11111','01100','01100','01100','01100'],
    r: ['00000','00000','11011','11100','11000','11000','11000'],
    o: ['000000','000000','011110','110011','110011','110011','011110'],
    d: ['000011','000011','011111','110011','110011','110011','011111'],
    e: ['000000','000000','011110','110011','111111','110000','011111'],
    x: ['000000','000000','110011','011110','001100','011110','110011']
  }
  const wordmark=document.getElementById('wordmark')
  const label=document.querySelector('h1 span')
  const words=label.textContent.trim().split(' ')
  const letters=[]
  let advance=0
  for(const word of words){
    const ink=word==='Clawd'?'#b94725':word==='for'?'#5c5182':'#17244c'
    for(const letter of word){
      const rows=glyphs[letter]
      letters.push({rows,ink,start:advance})
      advance+=rows[0].length+1
    }
    advance+=3
  }
  wordmark.width=advance-4
  wordmark.height=10
  wordmark.style.setProperty('--units',wordmark.width)
  const pen=wordmark.getContext('2d')
  for(const shadow of [true,false]){
    for(const {rows,ink,start} of letters){
      pen.fillStyle=shadow?'#fff8ef':ink
      rows.forEach((line,y)=>[...line].forEach((v,x)=>{if(v==='1')pen.fillRect(start+x,y+Number(shadow),1,1)}))
    }
  }
  label.parentElement.setAttribute('aria-label',label.textContent)
  label.hidden=true
  wordmark.hidden=false
  const land=document.getElementById('land')
  function draw(){
    const mobile=land.offsetWidth<680
    const size=mobile?3:4
    const w=land.width=Math.ceil(land.offsetWidth/size),h=land.height=Math.ceil(land.offsetHeight/size)
    const ctx=land.getContext('2d')
    const box=(x,y,wide,tall,color)=>{
      ctx.fillStyle=color
      ctx.fillRect(Math.round(x),Math.round(y),Math.round(wide),Math.round(tall))
    }
    let seed=123
    const rand=()=>((seed=(seed*16807)%2147483647)/2147483647)
    function cloud(x,y,a){
      ctx.globalAlpha=a
      const steps=[[0,4,42],[3,2,34],[6,0,26],[11,-4,12],[14,-6,7],[25,-2,5],[40,5,6]]
      for(const [dx,dy,wide] of steps)box(x+dx,y+dy,wide,7-dy,'#fff')
      box(x+7,y+7,26,1,'#dfeeff');box(x+37,y+7,7,1,'#dfeeff')
      box(x-6,y+6,4,1,'#fff');box(x+49,y+6,2,1,'#fff')
      ctx.globalAlpha=1
    }
    cloud(-14,h*.23,.67);cloud(w*.22-26,h*.53,.63)
    cloud(w*.84-15,h*.37,.7);cloud(w-24,h*.58,.73)
    if(!mobile){cloud(w*.23-8,h*.12,.33);cloud(w*.68,h*.1,.38)}
    const star=(x,y,c)=>{
      box(x-1,y,3,1,c); box(x,y-1,1,3,c)
    }
    for(const [x,y] of [[.07,.12],[.14,.49],[.28,.32],[.89,.19],[.76,.55],[.93,.53],[.33,.66],[.7,.27]]){
      star(w*x,h*y,'#fff')
    }
    // Two ridgelines, then low bushes, with a clear patch for the pet.
    for(let x=0;x<w;x++){
      const side=Math.abs(x-w/2)/(w/2)
      const wave=Math.sin(x*.076)+.4*Math.cos(x*.17)
      const high=(7+20*side+wave*3.1+Math.sin(x*.024)*4)
      box(x,h-high,1,high+1,'#bdcef9')
      const mid=5+16*side+Math.sin(x*.115+1)*2+Math.sin(x*.052+1)*3
      box(x,h-mid,1,mid+1,'#9eb9f5')
    }
    function pine(x,ground,n,color){
      box(x-1,ground-n,2,n,color)
      for(let i=0;i<3;i++){
        const top=ground-n+Math.floor(i*n*.21)
        for(let j=0;j<n*.4;j++){
          const half=Math.floor(j*.45)+Number(i===2)
          box(x-half,top+j,2*half+1,1,color)
        }
      }
    }
    for(let x=0;x<w;x+=5+Math.floor(5*rand())){
      const side=Math.abs(x-w/2)/(w/2)
      if(side>.46) pine(x,h-7,Math.floor((9+rand()*11)*side),'#88a5e7')
    }
    for(const x of [2,.075*w,.127*w,.86*w,.91*w,w-1]){
      const tall=Math.floor((mobile?16:24)+rand()*9)
      pine(x,h-5,tall,'#637fcf')
    }
    const grass=x=>h-6-Math.round(6*Math.pow(Math.abs(x-w/2)/(w/2),2)+1.2*Math.sin(x*.09))
    for(let x=0;x<w;x++){
      const y=grass(x)
      box(x,y,1,h-y,'#849efe')
      box(x,y,1,2,'#b0c3ff')
      if(rand()<.13)box(x,y-1,1,1,'#9fb4ff')
      if(rand()<.09)box(x,y+2,1,2,'#a4baff')
      if(rand()<.17)box(x,y+4+rand()*3,2,1,'#738fee')
    }
    for(let x=6;x<w;x+=6+Math.round(16*rand())){
      if(Math.abs(w/2-x)<26) continue
      const y=grass(x)-1
      box(x,y-2,1,4,'#5c77ce')
      box(x+1,y,1,1,'#5c77ce')
      star(x,y-3,rand()<.55?'#fff':'#ffdf99')
      box(x,y-3,1,1,'#ed9f47')
    }
  }
  draw()
  new ResizeObserver(draw).observe(land)
})()

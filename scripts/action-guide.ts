// Animated reference cards. Use only the shipped renderer, synthetic events
// and the released pet atlas. Frame bounds are shared across a whole clip.
import {mkdirSync} from 'node:fs'
import {Engine, idle} from '../src/engine'
import {compose, type Picture} from '../src/stage'
import {haloFrame} from '../src/halo'
import type {Part} from '../src/art/pixels'
import * as clawd from '../src/clawd'
import type * as cloud from '../src/cloud'
import type {Doing} from '../src/types'
import {blit, gif} from './raster'

const driver=clawd as unknown as typeof cloud
const paper=Buffer.from([23,26,35,255])
const width=320, height=196
const page=()=>Buffer.alloc(width*height*4,paper)
type Drawing=readonly Part[]
type Sample={actor:Engine;wait?:number;at?:(frame:number,actor:Engine)=>void;unread?:boolean}

function character(state:Partial<Doing>,choices:Record<string,boolean>={},arrive=false){
  const e=new Engine(clawd.NOBODY,{'silly/*':false,'idle/*':false,...choices},arrive,driver)
  e.update({...idle,...state})
  return e
}

function tick(e:Engine) {
  for(let i=0;i<clawd.FRAMES_PER_TICK;i++) e.advance()
  return e.draw(undefined,true)
}
function warm(e:Engine,n:number){
  for(let i=0;i<n;i++)tick(e)
  return e
}

async function clip(name:string,samples:Sample[],frames=42){
  const shots:Drawing[]=[]
  const layered=samples.length>1||samples.some(({actor,unread})=>actor.live.doing.persistent||unread)
  for(const {actor,wait=42} of samples)warm(actor,wait)
  for(let i=0;i<frames;i++){
    const pictures=samples.map(({actor,at,unread}):Picture=>{
      at?.(i,actor)
      const parts=tick(actor)
      const {scene,doing}=actor.live
      const sleeping=doing.act==='sleep'
      return {parts,room:actor.room,unread,sleeping,
        resting:scene==='idle'||scene==='sleep'?scene:undefined,
        haloFrame:doing.persistent?haloFrame(actor.steps,false,sleeping):undefined}
    })
    shots.push(layered?compose(pictures,{width:228,height:64,zoom:1,gap:0}).parts:pictures[0].parts)
  }
  // Keep the feet still even if a bubble rises or a helper exits.
  let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
  for(const shot of shots)for(const [x,y,w,h] of shot){
    left=Math.min(left,x)
    top=Math.min(top,y)
    right=Math.max(right,x+w)
    bottom=Math.max(bottom,y+h)
  }
  if(!(left<right&&top<bottom))throw new Error('Empty scene '+name)
  const scale=Math.min(3.5,(width-24)/(right-left),(height-24)/(bottom-top))
  const dx=(width-(left+right)*scale)/2
  const dy=(height-(top+bottom)*scale)/2
  const buffers=shots.map(shot=>{
    const b=page()
    blit(b,width,shot,scale,dx,dy)
    return b
  })
  await gif('actions/'+name,buffers,width,height,100)
}

export async function actionGuide(strip:Buffer,counts:number[]){
  mkdirSync('docs/actions',{recursive:true})
  for(const [row,slug] of ['idle','right','left','wave','jump','blocked','waiting','work','review'].entries()){
    const buffers:Buffer[]=[]
    for(let i=0;i<counts[row];i++){
      const b=page()
      // 192 × 208 native cells, drawn at their own scale without any smoothing.
      for(let y=6;y<202;y++)for(let x=0;x<192;x++){
        const off=((208*row+y)*1536+i*192+x)*4
        if(strip[off+3])strip.copy(b,((y-6)*width+64+x)*4,off,off+4)
      }
      buffers.push(b)
    }
    // Keep matching poses as separate frames to mirror the installable atlas.
    await gif('actions/pet-'+slug,buffers,width,height,[290,110,110,180,150,160,230,160,190][row],true)
  }
  const working=()=>character({act:'command',task:'command',computer:1})
  const seated=(act:'think'|'pause'|'stuck'|'lost')=>{
    const actor=warm(working(),36)
    if(act==='lost'){
      actor.update({...actor.live.doing,act:'stuck'})
      warm(actor,24)
    }
    actor.update({...actor.live.doing,act})
    return actor
  }
  await clip('ponder',[{actor:character({act:'ponder'})}])
  for(const act of ['think','pause','stuck','lost'] as const)
    await clip(act,[{actor:seated(act),wait:9}])
  await clip('parallel',[{actor:working()},{actor:character({act:'web',task:'web'})}])
  await clip('halo',[{actor:character({act:'ponder',persistent:true})}],40)
  await clip('timer',[{actor:character({act:'sleep',persistent:true})}],60)
  await clip('unread',[{actor:character({}),unread:true}],38)
  await clip('arrival',[{actor:character({},{'arrive/*':false,'arrive/climb':true},true),wait:6}],55)
  await clip('click',[{actor:character({}),wait:5,at:(i,e)=>{if(i===4)e.click(35,37,true)}}],31)

  const team=(n=1,choices:Record<string,boolean>={})=>character({
    act:'team',computer:0,helpers:Array.from({length:n},(_,i)=>i+1),born:n
  },choices)
  await clip('team',[{actor:team(2),wait:3}],46)
  const nested=team()
  nested.update({...nested.live.doing,tiny:[{id:2,of:1}],born:2})
  await clip('nested',[{actor:nested,wait:8}])
  const bars=team(7)
  bars.limit=1
  await clip('bars',[{actor:bars,at:(i,e)=>{
    if(i===23)e.update({...e.live.doing,helpers:[1,2,3,4,5,6]})
  }}])
  for(const style of ['plane','call']){
    const actor=team(2,{'message/*':false,['message/'+style]:true})
    await clip(style,[{actor,at:(i,e)=>{
      if(i===3)e.update({...e.live.doing,mail:[{id:1,way:'out',to:2}]})
    }}],34)
  }
  await clip('letter',[{actor:working(),at:(i,e)=>{
    if(i===3)e.update({...e.live.doing,mail:[{id:1,way:'in'}]})
  }}],34)
  for(const how of ['failed','stopped'] as const){
    await clip(how,[{actor:team(),at:(i,e)=>{
      if(i===6)e.update({...e.live.doing,helpers:[],cut:[{id:1,how}],act:'think'})
    }}],30)
  }
  // A separate terminal can only appear while the main character is on foot.
  const background=character({shell:'running'})
  await clip('background',[{actor:background,wait:8,at:(i,e)=>{
    if(i===32)e.update({...e.live.doing,shell:'completed'})
  }}],54)
  for(const how of ['slump','nightcap','bar']){
    const actor=character({act:'spent',spent:{from:0,how,isAtDesk:true}},
      {'spent/*':false,['spent/'+how]:true})
    await clip(how,[{actor,wait:how==='bar'?48:18}],52)
  }
}

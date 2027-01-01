import {test} from 'node:test'
import {createRequire} from 'node:module'
import assert from 'node:assert/strict'
import {Attachment, estimate, layout, measure, preferences, zoomLevels, type Sample, type Target} from '../src/windows-composer'
import {arrange} from '../src/stage'

test('Windows visibility resends just the latest snapshot once per transition',()=>{
  const activity=createRequire(import.meta.url)('../plugins/busy-clawd-for-codex/runtime/windows/activity.cjs')
  const log:[number,boolean][]=[]
  const feed=activity((state:{id:number},hidden:boolean)=>log.push([state.id,hidden]))
  feed.setVisible(false)
  feed.update({id:1})
  feed.setVisible(true)
  for(let i=0;i<20;i++)feed.setVisible(true)
  feed.setVisible(false)
  feed.setVisible(false)
  feed.update({id:2})
  feed.update({id:3})
  feed.setVisible(true)
  feed.update({id:4})
  assert.deepEqual(log,[[1,true],[1,false],[1,true],[2,true],[3,true],[3,false],[4,false]])
})

// Same input column, attachment and timer cases as verifyGeometry() in native/Composer.swift.
const window={x:0,y:0,width:2056,height:1290}
const prefs=preferences()
const plain:Sample={window:[0,0,2056,1290],field:[653,1191,711,40],groups:[[641,1176,736,98]],near:[]}

test('Windows uses the Mac estimates and zoom menu, with screen space above the feet',()=>{
  assert.deepEqual(zoomLevels,[1,1.5,2,3,4])
  assert.equal(preferences({zoom:7}).zoom,2)
  assert.equal(preferences(JSON.parse(JSON.stringify({...prefs,zoom:1.5}))).zoom,1.5)
  const one=estimate(window,prefs,false)
  const two=estimate(window,{...prefs,sidePanel:true},false)
  assert.deepEqual(one.box,{x:790,y:1230,width:736,height:44})
  assert.deepEqual(two.box,{x:329,y:1176,width:736,height:98})
  for(const zoom of zoomLevels){
    for(const form of [one,two]){
      const {bounds,viewport}=layout(window,form,zoom,false)!
      assert.equal(bounds.height,64*zoom)
      assert.equal(bounds.y+bounds.height,form.box.y)
      assert.equal(bounds.x+bounds.width,form.box.x+form.box.width)
      assert.deepEqual(viewport,{width:736,height:64*zoom,zoom,gap:192})
    }
    const card=layout(window,one,zoom,true)!
    assert.equal(card.bounds.y+card.bounds.height,1069)
    assert.equal(card.viewport.gap,0)
    const moved=layout({...window,x:-2056,y:65},one,zoom,false)!
    assert.equal(moved.bounds.x,790-2056)
    assert.equal(moved.bounds.y+moved.bounds.height,1230+65)
  }
  const narrow={x:0,y:0,width:410,height:320}
  const small=layout(narrow,estimate(narrow,prefs,true),4,true)!
  assert.equal(small.bounds.y,6)
  assert.ok(small.bounds.height<256)
})

test('multiline drafts and attachment rows lift the entire strip, while the status row does not',()=>{
  for(const delta of [0,22,130,152,260,326,0]){
    const y=1176-delta
    const box=[641,y,736,98+delta] as Sample['field']
    const sample:Sample={...plain,field:[653,y+15,711,40+delta],groups:[box,[641,y-32,736,130+delta]]}
    const result=measure(sample,1,false)!
    assert.equal(result.box.y,y)
    assert.equal(result.wrapped,true)
    assert.equal(layout(window,result,2,false)!.bounds.y,y-128)
  }
  const preview:Sample={...plain,near:[{role:'image',rect:[653,1058,122,122]}]}
  assert.equal(measure(preview,1,false)!.box.y,1046)
  assert.equal(measure({...plain,groups:[[641,1144,736,130]]},1,false)!.box.y,1176)
  assert.equal(measure({...plain,field:[653,1159,712,56],groups:[[641,1144,736,130]]},1,false)!.box.y,1144)
  assert.equal(measure({...plain,field:[1308,345,580,50]},1,false),undefined)
  assert.equal(measure({...plain,field:[1770,1160,262,114]},1,false),undefined)
})

test('timer and return control reserve the center, while only a linked action or pending question raises the baseline',()=>{
  const timer:Sample={...plain,near:[{role:'group',rect:[927,1134,164,34]}]}
  const back:Sample={...plain,near:[{role:'button',rect:[993,1120,32,32]}]}
  assert.equal(measure(timer,1,false)!.gap,180)
  assert.equal(measure(back,1,false)!.gap,48)
  const actions:Sample={...plain,near:[{role:'group',rect:[641,1140,736,32]}]}
  assert.equal(measure(actions,1,false)!.trailing,undefined)
  actions.near.push({role:'button',rect:[1343,1144,24,24]})
  const raised=layout(window,measure(actions,1,false)!,2,false)!
  assert.equal(raised.bounds.y+raised.bounds.height,1140)
  const question:Sample={...plain,near:[{role:'group',rect:[641,950,736,218]}],groups:[...plain.groups,[641,950,736,324]]}
  assert.equal(measure(question,1,false)!.card,undefined)
  const card=layout(window,measure(question,1,true)!,2,true)!
  assert.equal(card.bounds.y+card.bounds.height,950)
  assert.equal(card.viewport.gap,0)
})

test('fractional Windows DPI and zoom preserve the measured physical edges and keep timers clickable',()=>{
  for(const scale of [1,1.25,1.5,1.75,2]){
    const target:Target={...window,handle:'17',pid:123,scale,x:-3001,y:31,width:Math.round(window.width*scale),height:Math.round(window.height*scale)}
    const rect=(x:number,y:number,w:number,h:number):Sample['field']=>[
      Math.round(x*scale)+target.x,Math.round(y*scale)+target.y,Math.round(w*scale),Math.round(h*scale)]
    const s:Sample={window:rect(0,0,2056,1290),field:rect(653,1191,711,40),
      groups:[rect(641,1176,736.5,98),rect(641,1144,736.5,130)],
      near:[{role:'group',rect:rect(927,1134,164,34)}]}
    const a=new Attachment()
    a.follow(target,false,0)
    a.accept(a.generation,s,100)
    for(const zoom of zoomLevels){
      const scene=a.scene(window,{...prefs,zoom},101)!
      assert.equal(scene.placement,'measured')
      assert.ok('pixels' in scene)
      const {pixels,viewport}=scene
      assert.equal(pixels.x,s.groups[0][0])
      assert.equal(pixels.width,s.groups[0][2])
      assert.equal(pixels.y+pixels.height,s.groups[0][1])
      assert.equal(pixels.height,64*zoom*scale)
      const crew=arrange([{parts:[],room:1,resting:'idle'}],viewport)
      assert.equal(crew.scale,zoom)
      for(const p of crew.places){
        assert.ok(p.x>=viewport.width/2+viewport.gap/2 || p.x+p.units*crew.scale<=viewport.width/2-viewport.gap/2)
      }
    }
  }
})

test('a live window carries its measured corner, rejects stale replies and waits for three clear timer samples',()=>{
  const t:Target={...window,handle:'17',pid:332,scale:1}
  const a=new Attachment()
  a.follow(t,false,10)
  assert.equal(a.scene(window,prefs,50),undefined)
  assert.equal(a.scene(window,prefs,320)!.placement,'estimated')
  a.accept(a.generation,{...plain,near:[{role:'group',rect:[927,1134,164,34]}]},350)
  const epoch=a.generation
  for(const [i,gap] of [180,180,0].entries()){
    a.accept(epoch,plain,400+i*100)
    assert.equal(a.scene(window,prefs,405+i*100)!.viewport.gap,gap)
  }
  const moved={...t,x:-2000,y:30}
  a.follow(moved,false,700)
  a.accept(epoch,null,701)
  assert.equal(a.scene(moved,prefs,1350)!.placement,'holding')
  assert.equal(a.scene(moved,prefs,1350)!.bounds.x,641-2000)
  a.follow({...moved,handle:'18'},false,1400)
  a.accept(epoch,plain,1401)
  assert.equal(a.scene(window,prefs,1410),undefined)
  assert.equal(a.scene(window,prefs,1710)!.placement,'estimated')
  a.follow(undefined,false,1711)
  a.follow(t,false,1712)
  a.accept(a.generation,plain,1713)
  a.follow({...t,scale:1.5},false,1714)
  assert.equal(a.scene(window,prefs,1720),undefined)
})

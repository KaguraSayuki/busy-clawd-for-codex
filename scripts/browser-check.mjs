import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { readFileSync } from 'node:fs'
import frames from './windows-frames.cjs'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:760,height:680}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.goto(pathToFileURL(process.argv[2]||'dist/index.html').href)
  const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:3000})
  await page.locator('.tile').nth(2).click({timeout:3000})
  await click('☆ Save crew')
  await click('Crews')
  await click('Pirates')
  await click('Favorites')
  await click('Crew 1')
  await click('Schedule')
  await click('Add schedule')
  await click('On')
  await click('Remove')
  await click('Motion')
  await page.getByLabel('Agent limit').selectOption({index:2})
  await page.locator('summary').first().click()
  await page.locator('input[type=checkbox]').first().click()
  await click('Wardrobe')
  await page.reload()
  assert.equal(await page.locator('.tile[aria-pressed=true]').count(),1)
  assert.equal(await page.getByRole('button',{name:'★ Saved'}).count(),1)
  await click('Motion')
  assert.equal(await page.getByLabel('Agent limit').inputValue(),'2 agents')
  await click('Reset motion')
  await click('Wardrobe')
  await page.getByLabel('Dress',{exact:true}).selectOption({index:1})
  await page.locator('.tile').nth(3).click()
  await page.getByLabel('Dress',{exact:true}).selectOption({index:0})
  await page.waitForTimeout(2800)
  if(process.argv[3] && process.argv[3]!=='-')await page.screenshot({path:process.argv[3]})
  await page.setViewportSize({width:375,height:667})
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
  assert.deepEqual(errors,[])
  console.log('Preview, wardrobe, crew, favorites, schedule, motion, preferences and mobile width passed')
  // Open the shipped settings view against a local, synthetic Mac bridge.
  // The native-only selector must update both the saved choice and the art.
  const mac=await browser.newPage({viewport:{width:660,height:540},deviceScaleFactor:2,colorScheme:'dark',reducedMotion:'reduce'})
  mac.on('pageerror',e=>errors.push(e.message))
  await mac.addInitScript(()=>{
    window.webkit={messageHandlers:{busy:{postMessage:msg=>{
      if(msg.prefs)window.savedCharacter=JSON.parse(msg.prefs).character
      if(msg.hits)window.lastDesk=msg
    }}}}
  })
  await mac.goto(pathToFileURL('plugins/busy-clawd-for-codex/runtime/index.html').href)
  const character=mac.getByLabel('角色',{exact:true})
  const desk=()=>mac.evaluate(()=>{
    window.showSettings(true)
    window.resizeCrew({width:308,height:128,gap:0,zoom:2})
    window.updateDoing({act:'command',task:'command',computer:1,helpers:[1,2],born:2,persistent:true},true)
  })
  await desk()
  assert.equal(await character.inputValue(),'Clawd')
  assert.deepEqual(await character.locator('option').allTextContents(),['Clawd','经典蓝云','晚霞橙云'])
  for(const [label,id] of [['经典蓝云','cloud'],['晚霞橙云','peach'],['Clawd','clawd']]){
    await character.selectOption({label})
    await desk()
    assert.equal(await mac.evaluate(()=>window.savedCharacter),id)
    assert.equal(await character.inputValue(),label)
    const rgb=await mac.locator('#actor').evaluate(c=>{
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      const colors=new Set()
      for(let i=0;i<data.length;i+=4)if(data[i+3])colors.add((data[i]<<16)+(data[i+1]<<8)+data[i+2])
      return [...colors]
    })
    assert.ok(rgb.includes({cloud:0x819fff,peach:0xfa9867,clawd:0xd97757}[id]),label)
  }
  const poses=await mac.evaluate(()=>{
    window.showSettings(false)
    const c=document.getElementById('actor')
    const visible=rgb=>{
      const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data
      for(let i=0;i<data.length;i+=4)
        if(data[i+3] && ((data[i]<<16)+(data[i+1]<<8)+data[i+2])===rgb)return true
      return false
    }
    const state={act:'command',task:'command',persistent:true,computer:2,helpers:[],born:0}
    const step=(d,n)=>{ for(let i=0;i<n;i++)window.updateDoing(d) }
    step({...state,reactions:[{kind:'oops',mini:false,id:1}]},46)
    const miss=visible(0xf65b53)&&visible(0xbd97ed)
    step({...state,act:'compact',isCompacted:false},41)
    const fold=visible(0xfff8e6)&&!visible(0xf65b53)
    step({...state,act:'compact',isCompacted:true,reactions:[{kind:'summary',mini:false,id:2}]},44)
    const summary=visible(0xfff8e6)&&visible(0xbd97ed)
    return {miss,fold,summary}
  })
  assert.deepEqual(poses,{miss:true,fold:true,summary:true})
  await desk()
  if(process.argv[4])await mac.screenshot({path:process.argv[4],omitBackground:true})
  assert.deepEqual(errors,[])
  console.log('Mac wardrobe switched between Clawd, Blue cloud and Peach cloud with distinct rendered colours.')
  const motion=()=>mac.getByRole('button',{name:'动作',exact:true}).click({timeout:3000})
  const fold=mac.locator('details').filter({hasText:'Clawd 的桌边动作'})
  await motion()
  assert.equal(await fold.locator('input:checked').count(),26)
  await fold.locator('summary').click()
  assert.equal(await fold.getByLabel('MCP 接线员',{exact:true}).isChecked(),true)
  await fold.getByLabel('鼠标拔河',{exact:true}).uncheck()
  await mac.reload()
  await mac.evaluate(()=>window.showSettings(true))
  await motion()
  assert.equal(await fold.locator('input:checked').count(),25)
  assert.equal(await fold.getByLabel('鼠标拔河',{exact:true}).isChecked(),false)
  await fold.locator('summary').click()
  await fold.getByLabel('鼠标拔河',{exact:true}).check()
  await mac.emulateMedia({reducedMotion:'no-preference'})
  const counts=await mac.evaluate(()=>{
    const working={act:'web',focus:'cursor',task:'web',computer:1,helpers:[],born:0,seat:1}
    const other={act:'idle',task:null,computer:0,helpers:[],born:0,seat:2,unread:true}
    const send=(desks,readSeats)=>{
      window.updateDoing({...working,desks,readSeats})
      return window.lastDesk.mains
    }
    window.showSettings(false)
    window.resizeCrew({width:736,height:96,gap:176,zoom:1.5})
    const result=[send([working,other]),send([working]),send([working,other]),send([working],[2]),send([working])]
    const canvas=document.getElementById('actor')
    // The monitor rises behind the existing red dot. Require an unbroken
    // handoff to the candy and both pointers within the 16-frame move.
    let candy=true, cursor=false
    for(let i=0;i<12;i++){
      const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
      const colors=new Set()
      for(let j=0;j<data.length;j+=4)if(data[j+3])colors.add((data[j]<<16)+(data[j+1]<<8)+data[j+2])
      candy &&= colors.has(0xff4d52)
      cursor ||= colors.has(0x70b8f6) && colors.has(0xf4f1ea) && colors.has(0xf2bd4b)
      if(cursor)break
      send([working])
    }
    return {result,candy,cursor}
  })
  assert.deepEqual(counts,{result:[2,1,2,2,2],candy:true,cursor:true})
  await mac.waitForFunction(()=>window.lastDesk?.mains===1,undefined,{timeout:3000})
  assert.deepEqual(errors,[])
  const mcp=await mac.evaluate(()=>{
    const state={act:'command',task:'command',persistent:true,computer:4,helpers:[],born:0}
    const canvas=document.getElementById('actor')
    const run=(id,stateName,frames)=>{
      const d={...state,mcp:{id,state:stateName,count:3}}
      for(let i=0;i<frames;i++)window.updateDoing(d)
      const data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
      const colors=new Set()
      for(let j=0;j<data.length;j+=4)if(data[j+3])colors.add((data[j]<<16)+(data[j+1]<<8)+data[j+2])
      return [colors.has(0x49dfec),colors.has(0x6ff394),colors.has(0xff575e)]
    }
    return [run(1,'running',72),run(2,'completed',24),run(3,'failed',18)]
  })
  assert.deepEqual(mcp,[[true,false,false],[false,true,false],[false,false,true]])
  assert.deepEqual(errors,[])
  console.log('26 desktop gestures, saved choices, MCP signals, cursor tug, archive vs read and single-seat return passed.')
  // Execute the Windows preload with only Electron's two bridge methods
  // substituted. The Windows smoke test also runs this in real Electron.
  const win=await browser.newPage({viewport:{width:736,height:96},deviceScaleFactor:1.5})
  win.on('pageerror',e=>errors.push(e.message))
  const preload=readFileSync('plugins/busy-clawd-for-codex/runtime/windows/preload.cjs','utf8')
  await win.addInitScript({content:`(()=>{
    const require=()=>({
      contextBridge:{exposeInMainWorld:(name,value)=>{window[name]=value}},
      ipcRenderer:{send:(name,msg)=>{if(name==='crew' && msg.hits)window.report=msg}}
    })
    ${preload}
  })()`})
  await win.goto(pathToFileURL('plugins/busy-clawd-for-codex/runtime/index.html').href)
  await win.evaluate(state=>window.updateDoing(state),frames.initial)
  assert.equal(await win.evaluate(frames.script),true)
  assert.deepEqual(await win.evaluate(()=>[window.report.mains,window.report.halos]),[1,1])
  assert.deepEqual(errors,[])
  console.log('Windows preload in Chromium, 1.5x canvas, MCP reconnect, success, failure, hidden results and settings passed.')
  for(const host of [mac,win]){
    await host.evaluate(()=>{
      const check=(ok,why)=>{if(!ok)throw Error(why)}
      const canvas=document.getElementById('actor')
      const view={width:737,height:96,gap:180,zoom:1.5}
      const base={act:'think',computer:1,task:null,born:0,helpers:[],round:50}
      const members=Array.from({length:10},(_,i)=>({...base,id:101+i,at:1,state:'active',
        ...(i===0?{plan:true,persistent:true}:i===1?{act:'read',focus:'book'}:{act:'command'})}))
      const desk=(seat,crew)=>({...base,seat,act:'team',crew,helpers:crew.filter(m=>m.state==='active').map(m=>m.id)})
      const update=desks=>window.updateDoing({...base,desks})
      const status=()=>window.report??window.lastDesk
      const frames=(n=20)=>{for(let i=0;i<n;i++)window.resizeCrew(view)}
      const pixels=(seat)=>{
        const colors=new Set(),data=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
        for(let i=0;i<data.length;i+=4){
          if(!data[i+3])continue
          const x=i/4%canvas.width
          check(Math.abs(x+.5-canvas.width/2)>=view.gap,'a crew member covers the control')
          // The main desk can also draw purple progress bars. Inspect the
          // helper's seat alone when checking their halo and blue paper.
          if(seat && (x<2*seat[0]-3 || x>2*(seat[0]+38*view.zoom)))continue
          colors.add(data[i]<<16|data[i+1]<<8|data[i+2])
        }
        return colors
      }
      window.showSettings(false)
      window.setParallel(true)
      const clock=Date.now
      let now=clock()
      Date.now=()=>now
      try{
        window.resizeCrew(view)
        update([desk(60,members.slice(0,2))])
        frames(105)
        check(status().helpers===2 && status().hits.every(h=>h[0]>=458.5),'two assistants must stay with owner')
        const first=()=>pixels(status().hits[1])
        check(first().has(0x225783) && first().has(0xbd97ed),'missing helper Plan or local halo')
        update([desk(60,members)])
        frames()
        check(status().helpers===6,'automatic limit stopped before the sixth seat')
        const end=members.map((m,i)=>i===7?{...m,state:'finished',act:'done',planDelivered:123}:m)
        now+=2000
        update([desk(60,end)])
        now+=3000
        update([desk(60,end.filter(m=>m.state==='active'))])
        check(first().has(0x225783) && first().has(0xbd97ed),'a queued result interrupted the first member')
        now+=1000
        frames()
        now+=2200
        frames()
        check(!first().has(0xbd97ed) && first().has(0x225783),'lost the queued plan scroll')
        now+=1000
        frames()
        check(!first().has(0x225783),'a handed-in plan played twice')
        const four=[0,1,2,3].map(i=>desk(70+i,members.slice(2*i,2*i+2)))
        update(four)
        frames(106)
        check(status().mains===4 && status().helpers===4 && status().hits.length===4,'one screen per owner')
        check(pixels().has(0x225783),'missing in-screen plan')
        const exit=desk(70,[{...members[1],state:'failed',act:'lost'}])
        update([exit,...four.slice(1)])
        update(four.slice(1))
        frames(14)
        check(status().mains===4 && pixels().has(0xf4645f),'removed the owner before a confirmed result')
        now+=3400
        frames(30)
        check(status().mains===3,'finished desk never retired')
        const guest={provider:'dsh',id:1000029,act:'command'}
        update([{...base,seat:90,guests:[guest]}])
        frames(130)
        check(status().mains===1 && status().helpers===1 && pixels().has(0x659fff),'missing blue DSH desk')
        update([{...base,seat:90,act:'sleep',nap:true,shell:'running',guests:[guest]}])
        frames(90)
        check(status().halos===0 && !pixels().has(0xa5a5a5),'nap must not acquire a silver timer')
        update([{...base,seat:90,persistent:true,encounters:[{kind:'nuzzle',id:1000030,provider:'dsh'}]}])
        frames(51)
        check(status().helpers===0 && pixels().has(0xff8fab) && pixels().has(0xbd97ed),'guest handoff or halo missing')
      }finally{Date.now=clock}
    })
    await host.evaluate(()=>window.showSettings(true))
    await host.getByRole('button',{name:'动作',exact:true}).click({timeout:3000})
    const visitors=host.locator('#visitors')
    assert.equal(await visitors.isChecked(),true)
    await visitors.uncheck()
    const limit=host.getByLabel('小助手上限')
    assert.equal(await limit.inputValue(),'按可用宽度自动安排')
    await limit.selectOption({index:5})
    await host.reload()
    await host.evaluate(()=>window.showSettings(true))
    await host.getByRole('button',{name:'动作',exact:true}).click({timeout:3000})
    assert.equal(await limit.inputValue(),'5 位小助手')
    assert.equal(await visitors.isChecked(),false)
  }
  assert.deepEqual(errors,[])
  console.log('Both desktop bridges: adjacent helpers, Plan, deferred handoff, four screens, exit and saved manual ceiling passed.')
}finally{await browser.close()}

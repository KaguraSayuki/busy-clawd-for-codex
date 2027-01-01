import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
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
}finally{await browser.close()}

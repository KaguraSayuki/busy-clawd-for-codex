import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { readFileSync } from 'node:fs'

const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:1280,height:860}})
  const errors=[]
  const source='https://raw.githubusercontent.com/KaguraSayuki/busy-clawd-for-codex/main/docs/'
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.goto(process.argv[2]||pathToFileURL('docs/index.html').href)
  assert.equal(await page.title(),'Busy Clawd for Codex')
  assert.equal(await page.getByRole('heading',{level:1,name:'Busy Clawd for Codex'}).count(),1)
  assert.ok(await page.locator('#wordmark').isVisible())
  const capture=async name=>{if(process.argv[3])await page.screenshot({path:process.argv[3]+'/'+name+'.png',fullPage:true})}
  await page.waitForFunction(()=>document.querySelectorAll('.look canvas').length===8,{},{timeout:3500})
  await page.evaluate(()=>Promise.all([...document.querySelectorAll(".look")].map(button=>{const img=new Image();img.src="pets/"+button.textContent.toLowerCase()+".webp";return img.decode()})))
  assert.equal(await page.locator('.look[aria-pressed=true]').textContent(),'Clawd')
  assert.equal(await page.locator('#pet-name').textContent(),'Busy Clawd for Codex')
  assert.equal(await page.locator('#pet-icon').getAttribute('src'),'clawd.png')
  await capture('page')
  await page.locator('#play').click()
  for(const button of await page.locator('.look').all()){
    await button.click()
    const slug=(await button.textContent()).toLowerCase()
    const url=new URL(await page.locator('#install').getAttribute('href'))
    assert.equal(await page.locator('#prompt').textContent(),'Use the Busy Clawd for Codex plugin to add the '+await button.textContent()+' pet.')
    assert.equal(url.protocol,'codex:')
    assert.equal(url.host,'pets')
    assert.equal(url.searchParams.get('spriteVersionNumber'),'1')
    assert.ok((await page.locator('#request').textContent()).includes(new URL(await page.locator('#zip').getAttribute('href'),source).href))
    assert.equal(url.pathname,'/install')
    assert.equal(url.searchParams.get('imageUrl'),source+'pets/'+slug+'.webp')
    assert.equal(url.searchParams.get('name'),'Busy Clawd for Codex'+(slug==='clawd'?'':' · '+await button.textContent()))
    assert.equal(await page.locator('#zip').getAttribute('href'),'pets/busy-clawd-for-codex'+(slug==='clawd'?'':'-'+slug)+'.zip')
    assert.equal(await page.locator('.look[aria-pressed=true]').count(),1)
    const snapshot=await page.locator('#picture').screenshot()
    const {channels}=await sharp(snapshot).stats()
    assert.ok(channels[0].min<80 && channels[2].max>210)
    if(slug==='clawd'){
      assert.ok(url.searchParams.get('description').includes('Clawd'))
      // Read the captured preview. Local file URLs do not share a canvas origin.
      const rgb=await sharp(snapshot).removeAlpha().raw().toBuffer()
      let orange=0
      for(let i=0;i<rgb.length;i+=3)if(rgb[i]===217&&rgb[i+1]===119&&rgb[i+2]===87)orange++
      assert.ok(orange>1000,'the default preview must show Clawd')
    }
  }
  const poses=new Set()
  for(let i=0;i<9;i++){
    await page.locator('#forward').click()
    poses.add(await page.locator('#state').textContent())
  }
  assert.equal(poses.size,9)
  await page.locator('#pet').click()
  assert.equal(await page.locator('#state').textContent(),'Waving')
  await page.getByRole('button',{name:'Sprout'}).click()
  await page.setViewportSize({width:390,height:844})
  await capture('mobile')
  // Capture the URL a real click would hand to the OS without opening a chat.
  await page.evaluate(()=>document.addEventListener('click',event=>{
    const link=event.target.closest('a[href^="codex:"]')
    if(link){event.preventDefault();window.lastLaunch=link.href}
  }))
  const checkLaunch=async selector=>{
    await page.evaluate(()=>window.lastLaunch=null)
    await page.locator(selector).click()
    return new URL(await page.evaluate(()=>window.lastLaunch))
  }
  const draft=await checkLaunch('.actions .open-crew')
  assert.equal(draft.protocol,'codex:')
  assert.equal(draft.host,'new')
  assert.deepEqual([...draft.searchParams.keys()],['prompt'])
  const setup=await page.locator('#setup').textContent()
  assert.equal(draft.searchParams.get('prompt'),setup)
  assert.match(setup,/KaguraSayuki\/busy-clawd-for-codex/)
  assert.ok((await page.locator('#commands').textContent()).includes('codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex'))
  assert.match(setup,/busy-clawd-for-codex@clawd-pets/)
  assert.match(setup,/approvals unchanged/)
  assert.ok(readFileSync('README.md','utf8').replace(/\s+/g,' ').includes(setup))
  assert.ok(await page.locator('#how').isVisible())
  await page.locator('#crew-note a[href="#plugin"]').click()
  await page.waitForFunction(()=>document.querySelector('#plugin').getBoundingClientRect().top<120)
  assert.equal(await page.locator('.look[aria-pressed=true]').textContent(),'Sprout')
  await page.locator('.crew').evaluate(e=>e.decode())
  if(process.argv[3])await page.screenshot({path:process.argv[3]+'/install.png'})
  assert.equal((await checkLaunch('.plugin .open-crew')).href,draft.href)
  assert.equal((await checkLaunch('#open-plugin')).href,'codex://plugins/install/busy-clawd-for-codex?marketplace=clawd-pets')
  assert.ok(await page.locator('#commands').isVisible())
  assert.ok(await page.locator('#prompt').isVisible())
  await page.locator('summary').click()
  await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>window.pendingCopy=value}}))
  await page.locator('#copy-setup').click()
  assert.equal(await page.evaluate(()=>window.pendingCopy),await page.locator('#setup').textContent())
  const guide=await page.locator('.plugin').textContent()
  for(const phrase of ['UserPromptSubmit','Busy Clawd for Codex.cmd','runtime/windows','npm run setup','clawd-workbench.html']){
    assert.ok(guide.includes(phrase),phrase)
  }
  assert.equal(await page.locator('.plugin a[href$="ADVANCED.md#desk"]').count(),1)
  assert.equal(await page.locator('.plugin a[href$="busy-clawd-for-codex-desktop.zip"]').count(),1)
  await page.locator('#copy-request').click()
  assert.equal(await page.evaluate(()=>window.pendingCopy),await page.locator('#request').textContent())
  await page.locator('#copy-prompt').click()
  assert.equal(await page.evaluate(()=>window.pendingCopy),await page.locator('#prompt').textContent())
  await page.locator('#copy').click()
  assert.equal(await page.evaluate(()=>window.pendingCopy),await page.locator('#commands').textContent())
  for(const [width,height] of [[320,568],[375,667],[720,850],[1024,768],[1440,900]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    const [logo,link,tag,pet]=await Promise.all(['#wordmark','.github','.lead','#pet'].map(s=>page.locator(s).boundingBox()))
    assert.ok(logo.y>=link.y+link.height||logo.x+logo.width<=link.x,'wordmark overlaps GitHub link at '+width)
    assert.ok(tag.y+tag.height<=pet.y+pet.height*0.14,'tagline obscures art at '+width)
  }
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  assert.equal(await page.locator('#state').textContent(),'Idle')
  assert.equal(await page.locator('[aria-pressed=true]').textContent(),'Sprout')
  assert.deepEqual(errors,[])
  const direct=new URL(page.url())
  direct.searchParams.set('prompt','untrusted page input')
  direct.hash='plugin'
  await page.goto(direct.href)
  await page.waitForFunction(()=>document.querySelector('#plugin').getBoundingClientRect().top<120)
  assert.equal(await page.locator('.plugin .open-crew').getAttribute('href'),draft.href)
  assert.deepEqual(errors,[])
  console.log('Live crew setup, fixed prompt, marketplace link and fallback passed.')
  console.log('Eight installer links and ZIP links, pet previews, all nine states, responsive layout and reduced motion passed.')
}finally{await browser.close()}

import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {resolve} from 'node:path'
import {serveCrew} from '../src/live-view.ts'
import {idle} from '../src/engine.ts'

const browser=await chromium.launch({channel:'chrome',headless:true})
let server
try {
  let state={...idle,act:'team',helpers:[1,2,3],born:3}
  const url=await new Promise((ok,fail)=>{
    server=serveCrew(resolve('plugins/busy-clawd-for-codex/runtime'),()=>state,ok,()=>fail(Error('Local server stopped')))
  })
  const page=await browser.newPage({viewport:{width:840,height:710}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>assert.equal(new URL(r.url()).origin,new URL(url).origin))
  await page.goto(url)
  assert.equal(await page.locator('#mode').textContent(),'Live')
  assert.equal(await page.locator('#next').isVisible(),false)
  const waitFor=async (label,count)=>page.waitForFunction(([label,count])=>
    document.querySelector('#status').textContent===label &&
      document.querySelector('#actor').width===4*(96+38*count),[label,count],{timeout:7000})
  await waitFor('Coordinating',3)
  await page.getByRole('button',{name:'Crews',exact:true}).click()
  assert.equal(await page.locator('.tile[aria-pressed="true"]').textContent(),'Classic')
  await page.waitForTimeout(1800)
  if(process.argv[2])await page.screenshot({path:process.argv[2]})
  state={...idle,act:'code',task:'code'}
  await waitFor('Editing',0)
  assert.deepEqual(await (await fetch(new URL('state',url))).json(),state)
  for(const path of ['/state','../state','live.mjs','BusyClawdForCodex','../hooks/hooks.json','%2e%2e%2foutside']){
    assert.equal((await fetch(new URL(path,url))).status,404)
  }
  assert.equal((await fetch(new URL('state',url),{method:'POST'})).status,404)
  assert.deepEqual(errors,[])
  console.log('Browser crew passed. Live state, helpers, Classic wardrobe, no demo playback, local asset restrictions.')
} finally {
  server?.close()
  server?.closeAllConnections()
  await browser.close()
}

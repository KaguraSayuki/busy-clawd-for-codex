import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { mkdtempSync, readdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import sharp from 'sharp'
import {actions, gestures} from '../src/gestures'

const styles=['clawd','classic','sprout','wizard','crown','headphones','santa','space']
for(const slug of styles){
  test(slug+' has 57 animated frames and matches the plugin, website and archive',async()=>{
    const id=slug==='clawd'?'busy-clawd-for-codex':'busy-clawd-for-codex-'+slug
    const base='plugins/busy-clawd-for-codex/skills/busy-clawd-for-codex/assets/'+id+'/'
    const json=readFileSync(base+'pet.json')
    const manifest=JSON.parse(json.toString())
    assert.equal(manifest.id,id)
    assert.equal(manifest.spritesheetPath,'spritesheet.webp')
    const bytes=readFileSync(base+manifest.spritesheetPath)
    assert.deepEqual(bytes,readFileSync('docs/pets/'+slug+'.webp'))
    if(slug==='clawd'){
      assert.deepEqual(json,readFileSync('pet/pet.json'))
      assert.deepEqual(bytes,readFileSync('pet/spritesheet.webp'))
    }
    const archive=readFileSync('docs/pets/'+id+'.zip')
    const license=readFileSync('LICENSE')
    const end=archive.length-license.length-22
    assert.equal(archive.readUInt32LE(end),0x06054b50)
    assert.equal(archive.readUInt16LE(end+10),2)
    assert.equal(archive.readUInt16LE(end+20),license.length)
    assert.deepEqual(archive.subarray(end+22),license)
    let offset=0
    for(const [filename,content] of [['pet.json',json],['spritesheet.webp',bytes]] as const){
      assert.equal(archive.readUInt32LE(offset),0x04034b50)
      const start=offset+30
      const dataAt=start+archive.readUInt16LE(offset+26)
      assert.equal(archive.toString('utf8',start,dataAt),id+'/'+filename)
      offset=dataAt+archive.readUInt32LE(offset+18)
      assert.deepEqual(inflateRawSync(archive.subarray(dataAt,offset)),content)
    }
    assert.equal(archive.readUInt32LE(offset),0x02014b50)
    const {data,info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true})
    assert.deepEqual([info.width,info.height,info.channels],[1536,1872,4])
    for(const [row,count] of [6,8,8,4,5,8,6,6,6].entries()){
      const poses=new Set<string>()
      for(let col=0;col<8;col++){
        let area=0
        const pixels=[]
        for(let y=0;y<208;y++){
          const offset=((208*row+y)*1536+col*192)*4
          pixels.push(data.subarray(offset,offset+192*4))
          for(let x=0;x<192;x++){
            if(data[offset+x*4+3]===0)continue
            assert.ok(x>1&&x<190&&y>1&&y<206,'art crosses a frame boundary')
            area++
          }
        }
        if(col<count){
          assert.ok(area>5000)
          poses.add(Buffer.concat(pixels).toString('base64'))
        }else assert.equal(area,0)
      }
      assert.ok(poses.size>=3,'needs motion in row '+row)
    }
  })
}

test('gallery and companion GIFs loop with explicit timings for every frame',async()=>{
  for(const [name,duration] of Object.entries({pet:5280,looks:4000,agents:5400,response:17200})){
    const {pages,delay,loop}=await sharp('docs/'+name+'.gif',{animated:true}).metadata()
    assert.equal(loop,0)
    assert.ok(pages && pages>1)
    assert.equal(delay?.length,pages)
    // GIF encoders merge repeated frames. A hold can span several ticks.
    assert.ok(delay?.every(ms=>ms>=100),name)
    assert.equal(delay?.reduce((total,ms)=>total+ms,0),duration,name)
  }
})

test('Clawd is the default and all seven cloud looks can be installed alongside it', {skip:process.platform==='win32'},()=>{
  const dir=mkdtempSync(join(tmpdir(),'busy-clawd-for-codex-pets-'))
  const install=(...args:string[])=>spawnSync('/bin/sh',
    ['plugins/busy-clawd-for-codex/skills/busy-clawd-for-codex/scripts/install.sh',...args],
    {env:{...process.env,CODEX_HOME:dir},encoding:'utf8'})
  const pets=join(dir,'pets')
  const target=join(pets,'busy-clawd-for-codex')
  try {
    const first=install()
    assert.equal(first.status,0)
    assert.match(first.stdout,/choose Busy Clawd for Codex\./)
    assert.deepEqual(readdirSync(pets),['busy-clawd-for-codex'])
    assert.deepEqual(readdirSync(target).sort(),['pet.json','spritesheet.webp'])
    for(const file of readdirSync(target))assert.deepEqual(readFileSync(join(target,file)),readFileSync('pet/'+file))
    assert.match(install('clawd').stdout,/Already installed/)
    for(const style of styles.slice(1))assert.equal(install(style).status,0)
    assert.equal(readdirSync(pets).length,8)
    assert.equal(JSON.parse(readFileSync(join(pets,'busy-clawd-for-codex-classic','pet.json'),'utf8')).id,'busy-clawd-for-codex-classic')
    writeFileSync(join(target,'pet.json'),'local edits')
    assert.equal(install().status,1)
    assert.equal(readFileSync(join(target,'pet.json'),'utf8'),'local edits')
    assert.equal(install('unknown').status,2)
  } finally { rmSync(dir,{recursive:true,force:true}) }
})

test('the public guide presents Clawd, links all pet downloads and credits both sources',async()=>{
  const guide=readFileSync('README.md','utf8')
  assert.ok(guide.includes('docs/looks.gif'))
  assert.ok(guide.includes('docs/clawd-states.png'))
  assert.ok(guide.includes('设置 → 衣柜 → 角色'))
  for(const ref of ['RishiGitH/busy-codex','samyin999/busy-clawd'])assert.ok(guide.includes('https://github.com/'+ref))
  for(const style of styles){
    const id=style==='clawd'?'busy-clawd-for-codex':'busy-clawd-for-codex-'+style
    assert.ok(guide.includes('docs/pets/'+id+'.zip'))
  }
  assert.ok(guide.includes('codex plugin marketplace add KaguraSayuki/busy-clawd-for-codex\ncodex plugin add busy-clawd-for-codex@clawd-pets'))
  for(const [file,w,h] of [['looks.gif',1200,480],['social.png',1280,640],['clawd-states.png',1200,344]] as const){
    const {width,height}=await sharp('docs/'+file).metadata()
    assert.deepEqual([width,height],[w,h])
  }
  const license=readFileSync('LICENSE','utf8')
  assert.equal(license,readFileSync('plugins/busy-clawd-for-codex/LICENSE','utf8'))
  assert.ok(license.includes('Copyright (c) 2026 samyin999'))
  assert.ok(license.includes('Copyright (c) 2026 KaguraSayuki'))
})

test('optional original cloud demos keep their timing',async()=>{
  for(const variant of ['Classic','Santa','Space']){
    const path='docs/demos/Cloud-'+variant+'.gif'
    const {width,height,loop,pages,delay}=await sharp(path).metadata()
    assert.deepEqual([width,height,loop,pages],[1200,460,0,549])
    assert.equal(delay?.reduce((sum,ms)=>sum+ms,0),36600)
  }
})

test('both guides show the same desk gestures, live scenes and all nine native animations',async()=>{
  const desk=actions.map(id=>'docs/actions/desk-'+id+'.gif')
  const featured=['docs/actions/desk-mcp.gif','docs/actions/desk-cursor.gif']
  const tables=(file:string)=>{
    const source=readFileSync(file,'utf8')
    const rows=[...source.matchAll(/<tr>([\s\S]+?)<\/tr>/g)]
    return rows.flatMap(([,row])=>{
      const cards=[...row.matchAll(/<td[^>]*><img src="(docs\/[^"]+\.gif)" alt="[^"]+"[^>]*><br><b>[^<]+<\/b><br>[^<]+<\/td>/g)]
      const paths=cards.map(([,path])=>path)
      if(paths[0]===featured[0])assert.deepEqual(paths,featured,file)
      else assert.equal(cards.length,3,file)
      return paths
    })
  }
  const paths=tables('README.md')
  assert.deepEqual(paths,tables('ADVANCED.md'))
  assert.equal(new Set(paths).size,paths.length)
  assert.deepEqual(paths.slice(0,2),featured)
  assert.deepEqual(paths.filter(p=>p.includes('/desk-')).sort(),desk.slice().sort())
  const guide=readFileSync('README.md','utf8')
  for(const [i,id] of actions.entries()){
    const cell=guide.split('src="'+desk[i]+'"')[1].split('</td>')[0]
    assert.ok(cell.includes('<b>'+gestures[id].name+'</b>'),id)
  }
  const moves=['idle','right','left','wave','jump','blocked','waiting','work','review']
  const pets=moves.map(move=>'docs/actions/pet-'+move+'.gif')
  assert.deepEqual(paths.filter(p=>p.includes('/pet-')),pets)
  const scenes=['visit-dispatch','visit-nap','visit-peek','visit-nuzzle','visit-rescue','visit-depart','ponder','command','read','edit','web','think','reply','compact','done',
    'oops','shield','fixed','parallel','halo','timer','unread','idle','sleep','team','nested','bars','plane','call',
    'letter','failed','stopped','background','pause','stuck','lost','slump','nightcap','bar',
    'arrival','click','crew']
  const live=paths.filter(p=>!pets.includes(p)&&!desk.includes(p)).map(p=>p.slice(p.lastIndexOf('/')+1,-4))
  assert.deepEqual(live.sort(),scenes.sort())
  for(const path of paths){
    const {width,pageHeight,pages,delay,loop}=await sharp(path,{animated:true}).metadata()
    assert.deepEqual([width,pageHeight,loop],[320,196,0],path)
    assert.ok(pages&&pages>1&&delay?.length===pages,path)
    if(desk.includes(path)){
      assert.ok(pages>=8 && delay.every(ms=>ms>=50 && ms%50===0),path)
      const duration=delay.reduce((sum,n)=>sum+n,0)
      assert.ok(duration>=1100 && duration<=9000,path)
    }
    const row=pets.indexOf(path)
    if(row!==-1)assert.equal(pages,[6,8,8,4,5,8,6,6,6][row],path)
  }
})

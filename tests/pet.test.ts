import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inflateRawSync } from 'node:zlib'
import sharp from 'sharp'

for(const slug of ['classic','sprout','wizard','headphones','crown','space']){
  test(slug+' has 57 animated frames and matches the plugin, website and archive',async()=>{
    const id=slug==='classic'?'busy-codex':'busy-codex-'+slug
    const base='plugins/busy-codex/skills/busy-codex/assets/'+id+'/'
    const json=readFileSync(base+'pet.json')
    const manifest=JSON.parse(json.toString())
    assert.equal(manifest.id,id)
    assert.equal(manifest.spritesheetPath,'spritesheet.webp')
    const bytes=readFileSync(base+manifest.spritesheetPath)
    assert.deepEqual(bytes,readFileSync('docs/pets/'+slug+'.webp'))
    if(slug==='classic'){
      assert.deepEqual(json,readFileSync('pet/pet.json'))
      assert.deepEqual(bytes,readFileSync('pet/spritesheet.webp'))
    }
    const archive=readFileSync('docs/pets/'+id+'.zip')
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
  for(const [name,duration] of Object.entries({pet:5280,looks:5760,agents:5400,response:17200})){
    const {pages,delay,loop}=await sharp('docs/'+name+'.gif',{animated:true}).metadata()
    assert.equal(loop,0)
    assert.ok(pages && pages>1)
    assert.equal(delay?.length,pages)
    // GIF encoders merge repeated frames. A hold can span several ticks.
    assert.ok(delay?.every(ms=>ms>=100),name)
    assert.equal(delay?.reduce((total,ms)=>total+ms,0),duration,name)
  }
})

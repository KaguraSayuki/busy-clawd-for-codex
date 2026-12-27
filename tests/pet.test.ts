import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import sharp from 'sharp'

test('Codex atlas has exactly 57 occupied frames, transparent gutters and motion per row',async()=>{
  const manifest=JSON.parse(readFileSync('pet/pet.json','utf8'))
  assert.equal(manifest.id,'busy-codex')
  const {data,info}=await sharp('pet/'+manifest.spritesheetPath).raw().toBuffer({resolveWithObject:true})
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

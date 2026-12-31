import {readFileSync, readdirSync, writeFileSync, copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {deflateRawSync, crc32} from 'node:zlib'
import sharp from 'sharp'

// Keep the MIT notices in the ZIP comment so installing still takes just two files.
const license=readFileSync('LICENSE')

// Make a deterministic two-file archive for each native pet. An ordinary ZIP
// with a single top-level directory works in Finder and Windows Explorer.
function zip(folder,items) {
  const payload=[],directory=[]
  let offset=0
  for(const item of items){
    const name=Buffer.from(folder+'/'+item.file)
    const bytes=item.data, data=deflateRawSync(bytes)
    const info=Buffer.alloc(26)
    info.writeUInt16LE(20,0)
    info.writeUInt16LE(8,4)
    info.writeUInt16LE(33,8)
    info.writeUInt32LE(crc32(bytes),10)
    info.writeUInt32LE(data.length,14)
    info.writeUInt32LE(bytes.length,18)
    info.writeUInt16LE(name.length,22)
    payload.push(Buffer.from('504b0304','hex'),info,name,data)
    const central=Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50)
    central.writeUInt16LE(20,4)
    info.copy(central,6)
    central.writeUInt32LE(offset,42)
    directory.push(central,name)
    offset+=30+name.length+data.length
  }
  const end=Buffer.alloc(22),index=Buffer.concat(directory)
  end.writeUInt32LE(0x06054b50)
  end.writeUInt16LE(items.length,8)
  end.writeUInt16LE(items.length,10)
  end.writeUInt32LE(index.length,12)
  end.writeUInt32LE(offset,16)
  end.writeUInt16LE(license.length,20)
  return Buffer.concat([...payload,index,end,license])
}
const base='plugins/busy-clawd-for-codex/skills/busy-clawd-for-codex/assets'
for(const folder of readdirSync(base)){
  if(!folder.startsWith('busy-clawd-for-codex'))continue
  const files=['pet.json','spritesheet.webp'].map(file=>({file,data:readFileSync(join(base,folder,file))}))
  writeFileSync('docs/pets/'+folder+'.zip',zip(folder,files))
}
await sharp('src/mark.svg',{density:432}).resize(192,192,{kernel:'nearest'})
  .png().toFile('plugins/busy-clawd-for-codex/assets/clawd.png')
copyFileSync('src/mark.svg','docs/mark.svg')
copyFileSync('plugins/busy-clawd-for-codex/assets/clawd.png','docs/clawd.png')

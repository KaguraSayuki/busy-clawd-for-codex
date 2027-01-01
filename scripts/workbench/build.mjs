// An offline page, deliberately independent of the plugin and its data.
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
const output=resolve(process.argv[2]??'dist/clawd-workbench.html')
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8')
const result=await build({entryPoints:['scripts/workbench/player.ts'],bundle:true,platform:'browser',
  minify:true,write:false,target:'safari16',legalComments:'inline'})
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
mkdirSync(dirname(output),{recursive:true})
writeFileSync(output,html.replace('/* PLAYER */',()=>js))
console.log(output)
